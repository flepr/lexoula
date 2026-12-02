// Notifications (décision du 02/12/2026) : rappel quotidien à l'heure choisie (17:00 par défaut), nouveaux mots du
// cours, nouveaux textes. L'envoi se fait côté serveur (fonction Supabase « notify ») ; ici : l'abonnement Web Push
// de l'appareil, les préférences (profiles.settings.notif), l'écran proposé après la première session complète,
// la carte de l'accueil pour les élèves déjà inscrits et la carte des réglages.
// Sur iPhone, Web Push n'existe que dans l'appli installée sur l'écran d'accueil (iOS 16.4 ou plus).
// © 2026 Φοίβος Λεπέρ (Fabien Lepère). Tous droits réservés.
import { sb } from "./supabase.js";
import { S, saveProfile } from "./store.js";
import { t } from "./i18n.js";
import { esc, toast, today } from "./util.js";
import { isIOS, isStandalone, showInstallSheet } from "./install.js";

export const DEFAULT_TIME = "17:00";
const nb = (s) => s.replace(/« /g, "« ").replace(/ »/g, " »").replace(/ ([:;?!])/g, " $1");
const tx = (k) => esc(nb(t(k)));
const prefs = () => S.settings.notif || {};
const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Paris"; } catch { return "Europe/Paris"; } };

// « ok » | « ios-install » (iPhone hors appli installée) | « unsupported » | « denied »
export function support() {
  if (isIOS() && !isStandalone()) return "ios-install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  return "ok";
}

// clé publique VAPID, préparée à l'avance : sur iPhone, l'abonnement doit partir du toucher sans attente réseau
let keyP = null;
function publicKey() {
  if (!keyP) keyP = (async () => {
    const { data } = await sb.rpc("vapid_public_key");
    if (data) return data;
    const r = await sb.functions.invoke("notify", { body: { action: "key" } });
    if (r.error || !r.data?.publicKey) throw r.error || new Error("no key");
    return r.data.publicKey;
  })().catch((e) => { keyP = null; throw e; });
  return keyP;
}
// le service worker est d'habitude enregistré par main.js ; sinon (ou s'il tarde) on l'enregistre ici
const regP = () => navigator.serviceWorker.getRegistration()
  .then((r) => r || navigator.serviceWorker.register("sw.js"))
  .then(() => navigator.serviceWorker.ready);
export function warmUp() {
  if (support() !== "ok") return;
  publicKey().catch(() => {});
  regP().catch(() => {});
}
const toBytes = (b64) => {
  const s = b64.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(s + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
};

async function saveSub(sub) {
  const j = sub.toJSON();
  const { error } = await sb.rpc("save_push_sub", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_ua: navigator.userAgent });
  if (error) throw error;
  try { localStorage.setItem("lx_push", JSON.stringify({ e: j.endpoint, d: today() })); } catch { /* */ }
}

// abonne cet appareil : à appeler directement depuis un toucher (iOS exige le geste pour la demande d'autorisation)
async function subscribe() {
  const [key, reg] = await Promise.all([publicKey(), regP()]);
  let sub = await reg.pushManager.getSubscription();
  if (sub && sub.options?.applicationServerKey) {
    const cur = new Uint8Array(sub.options.applicationServerKey), want = toBytes(key);
    if (cur.length !== want.length || cur.some((b, i) => b !== want[i])) { await sub.unsubscribe().catch(() => {}); sub = null; }
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(key) });
  await saveSub(sub);
  return sub;
}

// active les notifications (heure choisie) ; renvoie true si c'est fait
export async function enable(time = prefs().time || DEFAULT_TIME) {
  try {
    await subscribe();
  } catch (e) {
    console.warn("notify", e);
    toast(t(support() === "denied" ? "notif_denied" : "notif_error"));
    return false;
  }
  const p = prefs();
  await saveProfile({ settings: { ...S.settings, notif: { words: true, texts: true, ...p, on: true, time, tz: tz(), since: p.since || new Date().toISOString(), asked: p.asked || today() } } });
  return true;
}
export async function setPrefs(patch) {
  await saveProfile({ settings: { ...S.settings, notif: { ...prefs(), ...patch } } });
}

// au démarrage : garder l'abonnement de l'appareil et le fuseau horaire à jour (une fois par jour au plus)
export async function syncOnStart() {
  try {
    const p = prefs();
    if (!p.on || support() !== "ok" || Notification.permission !== "granted") return;
    if (p.tz !== tz()) await setPrefs({ tz: tz() });
    let last = {};
    try { last = JSON.parse(localStorage.getItem("lx_push") || "{}"); } catch { /* */ }
    if (last.d === today()) return;
    const reg = await regP();
    const sub = (await reg.pushManager.getSubscription()) || (await subscribe().catch(() => null));
    if (sub) await saveSub(sub);
  } catch (e) { console.warn("notify sync", e); }
}

// cet appareil reçoit-il les notifications ?
async function thisDeviceOn() {
  if (support() !== "ok" || Notification.permission !== "granted") return false;
  try { return !!(await (await regP()).pushManager.getSubscription()); } catch { return false; }
}

async function sendTest(btn) {
  btn.disabled = true;
  const r = await sb.functions.invoke("notify", { body: { action: "test" } });
  btn.disabled = false;
  if (r.error || !r.data?.ok) return toast(t("notif_error"));
  toast(t("notif_test_sent"));
}

const timeInput = (id, v) => `<input type="time" id="${id}" class="ntime" step="900" value="${esc(v || DEFAULT_TIME)}">`;
function blockedNote(state) {
  if (state === "ios-install") return `<p class="small">${tx("notif_ios")}</p><div><button class="btn small" data-nf-inst>${esc(t("inst_how"))}</button></div>`;
  return `<p class="small muted">${tx(state === "denied" ? "notif_denied" : "notif_unsupported")}</p>`;
}
const bindBlocked = (root) => root.querySelectorAll("[data-nf-inst]").forEach((b) => (b.onclick = () => showInstallSheet()));

// ───────────────────────────────── écran proposé après la première session complète (une seule fois)
export const shouldOffer = () => !prefs().on && !prefs().asked && support() === "ok";

export function showNotifStep(onDone) {
  warmUp();
  let root = document.getElementById("nf-root");
  if (!root) { root = document.createElement("div"); root.id = "nf-root"; document.body.appendChild(root); }
  const state = support();
  root.innerHTML = `<div class="sheet-bg kb"></div><div class="sheet kb" role="dialog" aria-label="${esc(t("notif_step_title"))}"><div class="wrap stack nfstep">
    <div class="nfbell" aria-hidden="true">${BELL}</div>
    <h3 class="kbt center">${tx("notif_step_title")}</h3>
    <p class="small center">${tx("notif_step_text")}</p>
    ${state === "ok" ? `<label class="setting"><span>${esc(t("notif_time"))}</span>${timeInput("nf-st", DEFAULT_TIME)}</label>
      <button class="btn" id="nf-go">${esc(t("notif_enable"))}</button>` : blockedNote(state)}
    <button class="btn ghost" id="nf-later">${esc(t("notif_later"))}</button>
    <p class="muted small center">${tx("notif_later_help")}</p>
  </div></div>`;
  const close = () => { root.innerHTML = ""; onDone?.(); };
  bindBlocked(root);
  root.querySelector("#nf-later").onclick = async () => { await setPrefs({ asked: today() }).catch(() => {}); close(); };
  const go = root.querySelector("#nf-go");
  if (go) go.onclick = async () => {
    go.disabled = true;
    const ok = await enable(root.querySelector("#nf-st").value || DEFAULT_TIME);
    go.disabled = false;
    if (ok) { toast(t("notif_on_ok")); close(); }
  };
}

// ───────────────────────────────── carte de l'accueil (élèves inscrits avant les notifications)
export function notifCard() {
  if (!shouldOffer() || !(S.activity?.size > 0)) return "";
  return `<div class="card stack nfcard" id="nfcard">
    <div class="toolbar"><span class="eyebrow">${esc(t("notif"))}</span><button class="iclose" id="nf-x" aria-label="${esc(t("close"))}">×</button></div>
    <div class="nfrow"><span class="nfbell small" aria-hidden="true">${BELL}</span><p class="small">${tx("notif_card")}</p></div>
    <div><button class="btn small" id="nf-open">${esc(t("notif_card_btn"))}</button></div>
  </div>`;
}
export function bindNotifCard(el) {
  const card = el.querySelector("#nfcard");
  if (!card) return;
  warmUp();
  el.querySelector("#nf-x").onclick = async () => { card.remove(); await setPrefs({ asked: today() }).catch(() => {}); };
  el.querySelector("#nf-open").onclick = () => showNotifStep(() => { if (prefs().on || prefs().asked) card.remove(); });
}

// ───────────────────────────────── carte des réglages
export function notifSettingsCard() {
  const state = support(), p = prefs();
  const sw = (id, label, on, help = "") => `<label class="setting switch"><span>${esc(label)}${help ? `<small class="muted">${esc(nb(help))}</small>` : ""}</span><input type="checkbox" id="${id}" ${on ? "checked" : ""}></label>`;
  let body;
  if (state !== "ok" && !p.on) body = blockedNote(state);
  else {
    body = `${sw("nf-on", t("notif_daily"), !!p.on, t("notif_daily_help"))}
      ${p.on ? `<div class="setting"><label for="nf-time">${esc(t("notif_time"))}</label>${timeInput("nf-time", p.time)}</div>
        ${sw("nf-words", t("notif_words"), p.words !== false)}
        ${sw("nf-texts", t("notif_texts"), p.texts !== false)}
        <div id="nf-dev"></div>` : ""}`;
  }
  return `<div class="card stack" id="nfset"><span class="eyebrow">${esc(t("notif"))}</span>${body}</div>`;
}

export function bindNotifSettings(el, rerender) {
  const box = el.querySelector("#nfset");
  if (!box) return;
  bindBlocked(box);
  warmUp();
  const on = box.querySelector("#nf-on");
  if (on) on.onchange = async () => {
    if (on.checked) {
      on.disabled = true;
      const ok = await enable();
      on.disabled = false;
      if (!ok) { on.checked = false; return; }
      toast(t("notif_on_ok"));
    } else await setPrefs({ on: false });
    rerender();
  };
  const time = box.querySelector("#nf-time");
  if (time) time.onchange = async () => { if (/^\d{2}:\d{2}$/.test(time.value)) { await setPrefs({ time: time.value, tz: tz() }); toast(t("saved")); } };
  for (const k of ["words", "texts"]) {
    const c = box.querySelector(`#nf-${k}`);
    if (c) c.onchange = async () => { await setPrefs({ [k]: c.checked }); toast(t("saved")); };
  }
  // état de cet appareil : bouton de test, ou « activer sur cet appareil »
  const dev = box.querySelector("#nf-dev");
  if (dev) thisDeviceOn().then((mine) => {
    const state = support();
    if (mine) {
      dev.innerHTML = `<button class="btn small ghost" id="nf-test">${esc(t("notif_test"))}</button>`;
      dev.querySelector("#nf-test").onclick = (e) => sendTest(e.currentTarget);
    } else if (state === "ok") {
      dev.innerHTML = `<p class="muted small">${tx("notif_other_device")}</p><div><button class="btn small" id="nf-here">${esc(t("notif_this_device"))}</button></div>`;
      dev.querySelector("#nf-here").onclick = async () => { if (await enable()) { toast(t("notif_on_ok")); rerender(); } };
    } else {
      dev.innerHTML = `<p class="muted small">${tx("notif_other_device")}</p>${blockedNote(state)}`;
      bindBlocked(dev);
    }
  });
}

const BELL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`;

