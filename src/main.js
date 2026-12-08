// Λεξούλα — point d'entrée
// © 2026 Φοίβος Λεπέρ (Fabien Lepère). Tous droits réservés.
import "./styles.css";
import { sb } from "./supabase.js";
import { S, loadAll, loadProfile, saveProfile, loadWords, loadTexts, loadLists, loadProgress, loadGroups, isStaff, hasAccess, useCode, streakCount, setWriteErrorHandler } from "./store.js";
import { t, setLang, getLang, initLang, rememberLang } from "./i18n.js";
import { $, esc, toast } from "./util.js";
import { onStarChange } from "./ui.js";
import { setSessionEnd } from "./session.js";
import { streakPill, pillLabel, openStreakSheet } from "./streak.js";
import { stopSpeech, loadAudioIndex } from "./tts.js";
import { readerStopped } from "./reader.js";
import { renderLogin } from "./views/login.js";
import { renderOnboarding } from "./views/onboarding.js";
import { renderGate } from "./views/gate.js";
import { renderHome, renderWords, renderTexts, renderProgress, setNavigator, refreshWordList } from "./views/student.js";
import { renderTeacher } from "./views/teacher.js";
import { startReminders, shouldOfferInstallStep, renderInstallStep, inAppBrowser } from "./install.js";
import { syncOnStart } from "./notify.js";
import { renderInApp } from "./views/inapp.js";
import { captureImport, runPendingImport } from "./importer.js";

const app = $("#app");
const VIEWS = ["today", "words", "read", "progress", "teacher"];

// langue de départ : celle déjà choisie sur cet appareil, sinon celle du téléphone (grec compris), sinon l'anglais
initLang();

// code d'invitation dans l'adresse (?join=CODE) : mémorisé le temps de la connexion
(() => {
  const u = new URL(location.href);
  const code = u.searchParams.get("join");
  if (code) {
    try { localStorage.setItem("lx_join", code.trim().toUpperCase()); } catch { /* */ }
    u.searchParams.delete("join");
    history.replaceState(null, "", u.pathname + (u.search || "") + u.hash);
  }
})();
// texte à ouvrir : « #read/<id> » (page publique d'un texte partagé, pour un élève de la classe) ou bouton
// « Ouvrir dans Λεξούλα » de cette page ({ id, s }). Mis de côté le temps de la connexion (la redirection Google ou
// Microsoft perd le « # »), puis ouvert dès que l'appli est prête.
// « ?open=<id> » fait de même : c'est la forme du lien qui sort du navigateur intégré d'Instagram (le « # » d'une
// adresse Android intent:// est déjà pris).
(() => {
  const u = new URL(location.href);
  const id = /^#read\/([0-9a-f-]{36})$/.exec(location.hash)?.[1] || /^[0-9a-f-]{36}$/.exec(u.searchParams.get("open") || "")?.[0];
  if (!id) return;
  try { localStorage.setItem("lx_open", JSON.stringify({ id, at: Date.now() })); } catch { /* */ }
  u.searchParams.delete("open");
  history.replaceState(null, "", u.pathname + u.search);
})();
const pendingText = () => {
  try {
    const v = JSON.parse(localStorage.getItem("lx_open") || "null");
    if (v?.id && Date.now() - (v.at || 0) < 7 * 86400_000) return v;
    localStorage.removeItem("lx_open");
  } catch { /* */ }
  return null;
};
captureImport(); // lien d'import de progression (#import=…) : mis de côté le temps de la connexion
const pendingJoin = () => { try { return localStorage.getItem("lx_join") || ""; } catch { return ""; } };

setWriteErrorHandler(() => toast(t("error_generic")));

// ───────────────────────────────── navigateur intégré d'une appli (Instagram, Facebook…)
// Écran « Ouvre Λεξούλα dans Safari / Chrome » avant tout le reste (connecté ou non). « Continuer ici quand même »
// vaut le temps de l'onglet. L'écran parle la langue du téléphone quand l'élève n'en a pas encore choisi (il arrive
// presque toujours là avant l'onboarding).
const inAppSkipped = () => { try { return sessionStorage.getItem("lx_inapp") === "1"; } catch { return false; } };
// adresse à ouvrir dans Safari ou Chrome : ce que ce navigateur a mis de côté n'y sera pas
function externalUrl() {
  const u = new URL(location.origin + location.pathname);
  const code = pendingJoin();
  if (code) u.searchParams.set("join", code);
  const p = pendingText();
  if (p?.id) u.searchParams.set("open", p.id);
  return u.href;
}
function inAppFirst(invite, next) {
  if (!inAppBrowser() || inAppSkipped()) return false;
  const draw = () => renderInApp(app, {
    url: externalUrl(), invite,
    onStay: () => { try { sessionStorage.setItem("lx_inapp", "1"); } catch { /* */ } next(); },
    onLang: async (l) => { await pickLang(l); draw(); },
  });
  draw();
  return true;
}

// ───────────────────────────────── langue choisie dans la pastille des premiers écrans
// Avant la connexion (ou avant la fin de l'onboarding) : gardée sur l'appareil seulement. Une fois l'onboarding
// fait : enregistrée aussi dans le profil (Ελληνικά → interface en grec ; une autre langue → langue maternelle
// et interface dans cette langue).
async function pickLang(l) {
  setLang(l);
  rememberLang();
  if (!S.user || !S.profile?.onboarded) return;
  try {
    if (l === "el") await saveProfile({ settings: { ...S.settings, uiLang: "el" } });
    else await saveProfile({ native_lang: l, settings: { ...S.settings, uiLang: "native" } });
  } catch (e) { console.warn(e); }
}
// langues du profil : traductions dans la langue maternelle, interface en grec si l'élève l'a choisi
function applyProfileLang() {
  if (!S.profile?.onboarded || !S.profile.native_lang) return;
  setLang(S.profile.native_lang);
  if (S.settings?.uiLang === "el") setLang("el");
  rememberLang();
}

// ───────────────────────────────── coque de l'appli
function shell() {
  const tabs = [
    ["today", "Σήμερα", t("tab_today")],
    ["words", "Λέξεις", t("tab_words")],
    ["read", "Κείμενα", t("tab_read")],
    ["progress", "Πρόοδος", t("tab_progress")],
    ...(isStaff() ? [["teacher", "Τάξεις", t("tab_teacher")]] : []),
  ];
  app.innerHTML = `
    <header class="top"><div class="wrap">
      <div class="brand" lang="el">Λεξούλα</div>
      <button type="button" class="streak" id="streak" hidden></button>
    </div></header>
    <main class="wrap" id="main">${VIEWS.map((v) => `<section data-view="${v}" id="v-${v}" hidden></section>`).join("")}</main>
    <nav class="tabs" aria-label="Λεξούλα"><div class="wrap" style="grid-template-columns:repeat(${tabs.length},1fr)">
      ${tabs.map(([k, g, l]) => `<button class="tab" data-tab="${k}"><span class="g" lang="el">${g}</span>${getLang() === "el" ? "" : esc(l)}</button>`).join("")}
    </div></nav>`;
  // un bouton d'onglet ramène toujours à la vue de départ de l'onglet, même s'il est déjà affiché
  app.querySelector(".tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) go(b.dataset.tab, { root: true }); });
}

// Pages internes des onglets : chaque onglet qui a une sous-page (texte ouvert, fiche d'une classe…) dit ici comment
// revenir à sa vue de départ. Toucher le bouton de l'onglet appelle cette remise à zéro ; une nouvelle sous-page
// doit y être ajoutée pour que le comportement reste le même partout. Renvoie true si une sous-page était ouverte.
const TAB_ROOTS = {
  read: () => { const was = !!S.reading; S.reading = null; return was; },
  teacher: () => { const was = !!S.teacher.groupId; S.teacher.groupId = null; return was; },
};

function go(v, { root = false } = {}) {
  if (!VIEWS.includes(v) || (v === "teacher" && !isStaff())) v = "today";
  const leftSub = root && TAB_ROOTS[v] ? TAB_ROOTS[v]() : false;
  if (v !== S.view || leftSub) { stopSpeech(); readerStopped(); }
  if (v !== "read") S.reading = null;
  S.view = v;
  document.querySelectorAll("[data-view]").forEach((s) => (s.hidden = s.dataset.view !== v));
  document.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-current", b.dataset.tab === v ? "page" : "false"));
  render();
  window.scrollTo(0, 0);
}
setNavigator(go);
// changement de langue dans les réglages : redessiner aussi les onglets
window.addEventListener("lx:lang", () => { if (!S.ready) return; const v = S.view; shell(); go(v); });

function render() {
  // série de jours : flamme dans l'en-tête (grise tant qu'il n'y a pas eu de réponse aujourd'hui)
  const st = $("#streak");
  if (st) {
    st.hidden = !S.words.length && !streakCount();
    st.innerHTML = streakPill();
    st.setAttribute("aria-label", pillLabel());
    st.onclick = openStreakSheet;
  }
  const el = $(`#v-${S.view}`);
  if (!el) return;
  if (S.view === "today") renderHome(el);
  else if (S.view === "words") renderWords(el);
  else if (S.view === "read") renderTexts(el);
  else if (S.view === "progress") renderProgress(el);
  else if (S.view === "teacher") renderTeacher(el);
}

setSessionEnd(() => render());
onStarChange(() => {
  if (S.session) return;
  if (S.view === "today") render();
  if (S.view === "words" && S.lex.filter === "star") refreshWordList();
  if (S.view === "read" && S.reading) render();
});

// ───────────────────────────────── démarrage
function showLoading() {
  app.innerHTML = `<div class="boot"><div class="logo" lang="el">Λεξούλα</div><p class="muted">${esc(t("loading"))}</p></div>`;
}

let justOnboarded = false;
async function startApp() {
  if (inAppFirst(null, startApp)) return;
  showLoading();
  try {
    await loadProfile();
    applyProfileLang();
    const code = pendingJoin();
    if (!S.profile?.onboarded) {
      return renderOnboarding(app, { code, onDone: () => { justOnboarded = true; startApp(); } });
    }
    if (code) {
      try {
        const r = await useCode(code);
        toast(r.kind === "free" ? t("free_on") : t("joined", { name: r.name }));
      } catch (error) { toast(/invalid_code/.test(error?.message || "") ? t("code_wrong") : t("error_generic")); }
      try { localStorage.removeItem("lx_join"); } catch { /* */ }
    }
    await loadAll();
    loadAudioIndex(true); // fichiers audio prêts ; en attendant, voix de l'appareil
    rememberLang();
    // appli réservée aux élèves d'une classe, aux comptes en accès libre et aux professeurs : sinon, l'écran du code
    if (!hasAccess()) {
      const p = pendingText();
      const gate = () => renderGate(app, {
        onJoined: (r) => { toast(r.kind === "free" ? t("free_on") : t("joined", { name: r.name })); startApp(); },
        sharedUrl: p?.s ? `t/?s=${encodeURIComponent(p.s)}` : "",
        onLang: async (l) => { await pickLang(l); gate(); },
      });
      return gate();
    }
    const open = () => {
      shell();
      const p = pendingText();
      try { localStorage.removeItem("lx_open"); } catch { /* */ }
      if (p && S.texts.some((x) => x.id === p.id && x.status === "ready")) { go("read"); S.reading = p.id; render(); return; }
      const h = location.hash.slice(1);
      go(VIEWS.includes(h) ? h : "today");
    };
    if (justOnboarded && shouldOfferInstallStep()) { justOnboarded = false; return renderInstallStep(app, { onDone: open }); }
    startReminders(); // comptes déjà inscrits : le calendrier des rappels d'installation part d'aujourd'hui
    open();
    syncOnStart(); // notifications : abonnement de l'appareil et fuseau horaire à jour
    runPendingImport().then((ok) => { if (ok) render(); }).catch((e) => console.warn(e));
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="boot"><div class="logo" lang="el">Λεξούλα</div><p class="err">${esc(t("error_generic"))}</p>
      <button class="btn" onclick="location.reload()">↻</button></div>`;
  }
}

async function showLogin() {
  const code = pendingJoin();
  let invite = null;
  if (code) {
    const { data } = await sb.rpc("peek_code", { p_code: code });
    invite = data?.[0] || null;
  }
  const login = () => renderLogin(app, { invite, onLang: async (l) => { await pickLang(l); login(); } });
  if (inAppFirst(invite, login)) return;
  login();
}

let started = false;
sb.auth.onAuthStateChange((event, session) => {
  if (session?.user && !started) {
    started = true;
    S.user = session.user;
    setTimeout(startApp, 0); // hors du callback d'auth (recommandé par supabase-js)
  } else if (!session && event === "SIGNED_OUT") {
    started = false;
    S.user = null;
    showLogin();
  }
});
sb.auth.getSession().then(({ data }) => { if (!data.session && !started) showLogin(); });

// rafraîchir quand on revient sur l'appli (et tant que des mots ou des textes sont en préparation)
let lastRefresh = Date.now();
async function refresh(force) {
  if (!S.ready || S.session || !S.user) return;
  if (!force && Date.now() - lastRefresh < 60_000) return;
  lastRefresh = Date.now();
  try {
    const wasStaff = isStaff();
    await loadProfile();
    await Promise.all([loadWords(), loadTexts(), loadLists(), loadProgress(), loadGroups(), loadAudioIndex()]);
    if (S.session) return;
    if (isStaff() !== wasStaff) { const v = S.view; shell(); go(v); } // rôle professeur accordé ou retiré
    else render();
  } catch (e) { console.warn(e); }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refresh(); });
setInterval(() => {
  const busy = S.pending > 0 || S.texts.some((x) => x.status === "translating") || S.lists.some((l) => l.ready + l.failed < l.total);
  if (busy && document.visibilityState === "visible") refresh(true);
}, 45_000);

// appli installable (hors ligne minimal)
if ("serviceWorker" in navigator && location.protocol === "https:") {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
