// Série de jours (« streak ») : flamme, carte de l'accueil, fiche « Ma série », célébration de fin de session.
// © 2026 Φοίβος Λεπέρ (Fabien Lepère). Tous droits réservés.
//
// Règle (décision du 30/11/2026) : un jour compte dès la première réponse (activity.n > 0), mais l'interface
// ne le dit jamais. Ce qu'on montre à l'élève, c'est la session du jour complète (S.settings.size réponses,
// 15 par défaut) : barre de progression, messages et célébration portent sur elle. La flamme s'allume dès la
// première réponse, sans explication. À partir de 7 jours, la flamme a des étincelles.
import { S, streakCount, bestStreak } from "./store.js";
import { t, LOCALES, getLang } from "./i18n.js";
import { esc, today, addDays } from "./util.js";

export const SPARK_DAYS = 7;
export const goal = () => S.settings.size || 15;
export const answersToday = () => S.activity.get(today())?.n || 0;
const activeOn = (d) => S.activity.get(d)?.n > 0;
// typographie française : espace insécable avant « ! » et « : »
const nb = (x) => x.replace(/ ([:;?!])/g, "\u00a0$1");
export const colon = () => (getLang() === "fr" ? "\u00a0: " : ": ");

// Flamme « vivante » en trois couches ; couleurs dans styles.css (.flame, .flame.off pour la flamme grise)
export function flame(size, { lit = true, sparks = false } = {}) {
  return `<svg class="flame${lit ? "" : " off"}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
    <path class="f1" d="M12.6 1.8c.4 3.1 2.6 5 4.4 7.2 1.6 2 2.6 4.1 2.6 6.4 0 4.2-3.4 7.1-7.6 7.1S4.4 19.6 4.4 15.4c0-2.7 1.3-4.9 3-6.5.3 1.5 1 2.6 2.1 3.2-.3-4.2.9-7.7 3.1-10.3z"/>
    <path class="f2" d="M12.4 9.2c.5 2 2 3.2 3.1 4.6.8 1 1.3 2.1 1.3 3.3 0 2.6-2.1 4.4-4.8 4.4s-4.8-1.8-4.8-4.4c0-1.6.8-2.9 1.9-3.8.2.9.7 1.6 1.4 2 0-2.4.6-4.3 1.9-6.1z"/>
    <path class="f3" d="M12.2 14.6c.4 1 1.1 1.7 1.7 2.4.4.5.7 1.1.7 1.7 0 1.4-1.1 2.3-2.5 2.3s-2.5-.9-2.5-2.3c0-.8.4-1.5 1-2 .1.4.4.8.7 1 .1-1.2.4-2.2.9-3.1z"/>
    ${sparks ? `<path class="fs" d="M20.2 3.2l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5z"/><path class="fs" d="M4.2 5.6l.35 1 1 .35-1 .35-.35 1-.35-1-1-.35 1-.35z"/>` : ""}
  </svg>`;
}
// état courant : n jours, allumée aujourd'hui ?, étincelles ?
export function streakState() {
  const n = streakCount(), lit = activeOn(today());
  return { n, lit, sparks: n >= SPARK_DAYS };
}
export const streakFlame = (size) => { const s = streakState(); return flame(size, { lit: s.lit, sparks: s.sparks }); };

// « jours d'affilée » selon le nombre (pluriels du russe et du polonais compris)
export function daysLabel(n) {
  const cat = new Intl.PluralRules(LOCALES[getLang()] || "en").select(n);
  const k = `streak_days_${cat}`;
  const v = t(k);
  return v === k ? t("streak_days_other") : v;
}

// pastille de l'en-tête
export function streakPill() {
  const s = streakState();
  return `${flame(24, s)}<b>${s.n}</b>`;
}
export const pillLabel = () => { const s = streakState(); return `${t("my_streak")}${colon()}${s.n} ${daysLabel(s.n)}`; };

// carte de l'accueil
export function streakCard() {
  const s = streakState(), done = answersToday(), g = goal();
  const left = Math.max(0, g - done);
  const msg = done >= g ? `<span class="sk-msg ok">${CHECK}${esc(nb(t("streak_done")))}</span>`
    : done > 0 ? `<span class="sk-msg">${esc(nb(t(left === 1 ? "streak_left_one" : "streak_left", { n: left })))}</span>`
    : `<span class="sk-msg">${esc(nb(t(s.n ? "streak_keep" : "streak_begin")))}</span>`;
  return `<button type="button" class="card streakcard${s.lit ? " lit" : ""}" id="skcard" aria-label="${esc(pillLabel())}">
    <span class="sk-top">${flame(52, s)}
      <span class="sk-txt"><span class="sk-num"><b>${s.n}</b><span>${esc(daysLabel(s.n))}</span></span>${msg}</span></span>
    ${goalBar(done, g)}
  </button>`;
}
function goalBar(done, g) {
  return `<span class="sk-goal"><span class="sk-gl"><span>${esc(t("session_card"))}</span><b>${Math.min(done, g)} / ${g}</b></span>
    <span class="sk-bar${done >= g ? " full" : ""}"><i style="width:${Math.min(100, (done / g) * 100)}%"></i></span></span>`;
}
const CHECK = `<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// les 7 derniers jours, aujourd'hui à droite, avec le nom du jour
export function weekStrip() {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today(), i - 6));
  const fmt = (d) => new Date(d + "T12:00:00").toLocaleDateString(LOCALES[getLang()], { weekday: "short" }).replace(/\.$/, "");
  return `<div class="sk-week" role="list" aria-label="${esc(t("last7"))}">${days.map((d) => {
    const on = activeOn(d), now = d === today();
    return `<span class="sk-day${now ? " now" : ""}" role="listitem"><span class="sk-dn">${esc(fmt(d))}</span><span class="sk-dot${on ? " on" : ""}" aria-label="${esc(on ? t("day_done") : t("day_missed"))}">${on ? CHECK : ""}</span></span>`;
  }).join("")}</div>`;
}

// fiche « Ma série » (toucher la flamme ou la carte)
export function openStreakSheet() {
  const root = document.getElementById("sheet-root");
  if (!root) return;
  const s = streakState(), done = answersToday(), g = goal(), best = Math.max(bestStreak(), s.n);
  const active30 = Array.from({ length: 30 }, (_, i) => addDays(today(), -i)).filter(activeOn).length;
  const status = done >= g ? `<span class="sk-msg ok">${CHECK}${esc(nb(t("streak_done_short")))}</span>`
    : `<span class="sk-msg">${esc(t("session_card"))}${colon()}${Math.min(done, g)} / ${g}</span>`;
  const close = () => { root.innerHTML = ""; document.removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  root.innerHTML = `<div class="sheet-bg" id="skbg"></div><div class="sheet sksheet" role="dialog" aria-label="${esc(t("my_streak"))}"><div class="wrap stack">
    <div class="sheethead"><h2>${esc(t("my_streak"))}</h2><button type="button" class="close" id="skx" aria-label="${esc(t("close"))}">×</button></div>
    <div class="sk-top">${flame(64, s)}<span class="sk-txt"><span class="sk-num big"><b>${s.n}</b><span>${esc(daysLabel(s.n))}</span></span>${status}</span></div>
    ${weekStrip()}
    <div class="nums two">
      <div class="num"><b>${best}</b><span>${esc(t("streak_best"))}</span></div>
      <div class="num"><b>${active30}</b><span>${esc(t("active_days_30"))}</span></div>
    </div>
    <p class="muted small">${esc(nb(t("streak_rule")))}</p>
    <button type="button" class="btn" id="skok">${esc(t("close"))}</button>
  </div></div>`;
  root.querySelector("#skbg").onclick = close;
  root.querySelector("#skx").onclick = close;
  root.querySelector("#skok").onclick = close;
  document.addEventListener("keydown", onKey);
}

// fin de session : célébration si cette session a complété la session du jour
export function celebration(before) {
  const g = goal();
  if (!(before < g && answersToday() >= g)) return "";
  const s = streakState(), best = bestStreak();
  const rec = s.n > 1 && s.n >= best ? t("streak_record_new") : best > 1 ? t("streak_record", { n: best }) : "";
  return `<div class="skcele">${flame(112, s)}
    <b class="sk-big">${s.n}</b><span class="sk-unit">${esc(daysLabel(s.n))}</span>
    <span class="muted">${esc(nb(t(s.n === 1 ? "streak_cele_first" : "streak_cele")))}${rec ? ` ${esc(nb(rec))}` : ""}</span>
    ${weekStrip()}
  </div>`;
}
