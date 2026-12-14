// Vues élève : aujourd'hui, vocabulaire, lecture, progrès et réglages
import { sb } from "../supabase.js";
import { S, level, isStar, dueInfo, markKnown, streakCount, bestStreak, latestAdded, latestWords, lastOnlyToday, customToday, lessonOn, isNewLesson, wordsOfLessons, scopeWords, saveProfile, loadWords, loadLists, loadGroups, loadProfile, isStaff, hasAccess, freeOnly, useCode, OWN_LEVELS, ownLevel, readableTexts } from "../store.js";
import { t, pick, LANGS, LANG_LABELS, LOCALES, getLang, setLang, setTrLang, getTrLang, rememberLang } from "../i18n.js";
import { THEME_IDS, themeName, themeGr } from "../themes.js";
import { $, esc, today, addDays, stripAcc, toast, confirmBox, parseWordLines, creditHtml, nameCase } from "../util.js";
import { costBox, wireCost } from "../cost.js";
import { TTS, stopSpeech } from "../tts.js";
import { renderReaderView, readerStopped, openShareSheet } from "../reader.js";
import { showKbHelp } from "../keyboard.js";
import { headword, meaning, speakForm, sayBtn, starBtn } from "../ui.js";
import { startSession } from "../session.js";
import { streakCard, streakFlame, daysLabel, openStreakSheet, colon } from "../streak.js";
import { installCard, bindInstallCard, installSettingsCard, bindInstallSettings } from "../install.js";
import { notifCard, bindNotifCard, notifSettingsCard, bindNotifSettings } from "../notify.js";

const LEVELS = [
  { k: "new", key: "lv_new", c: "var(--lv-new)" },
  { k: "weak", key: "lv_weak", c: "var(--lv-weak)" },
  { k: "mid", key: "lv_mid", c: "var(--lv-mid)" },
  { k: "ok", key: "lv_ok", c: "var(--lv-ok)" },
];
const fmtDate = (d, opts = { day: "numeric", month: "short" }) =>
  d ? new Date(String(d).slice(0, 10) + "T12:00:00").toLocaleDateString(LOCALES[getLang()], opts) : "";

let nav = () => {};
export const setNavigator = (fn) => (nav = fn);

// ───────────────────────────────── aujourd'hui
export function renderHome(el) {
  const h = new Date().getHours();
  // pas de prénom : il faudrait le vocatif grec (Φοίβος → Φοίβο), impossible à déduire de façon fiable
  const hello = h < 12 ? "Καλημέρα!" : h < 18 ? "Γεια σου!" : "Καλησπέρα!";
  const last = latestAdded();
  const newest = latestWords();
  const custom = customToday();
  const lastOnly = !custom && lastOnlyToday() && newest.length > 0;
  const { due, fresh } = dueInfo(scopeWords());
  const chosen = custom ? S.lessons.filter((l) => lessonOn(l.id)) : [];
  const size = S.settings.size || 15;
  const done = S.activity.get(today());
  const starred = S.words.filter((w) => isStar(w.id));
  const txt = readableTexts().find((x) => x.status === "ready");
  const noGroup = !S.memberOf?.size && !isStaff();
  const free = freeOnly(); // accès libre sans classe : l'élève ajoute lui-même ses mots (08/12/2026)

  el.innerHTML = `
    <div><span class="eyebrow">${esc(new Date().toLocaleDateString(LOCALES[getLang()], { weekday: "long", day: "numeric", month: "long" }))}</span>
    <p class="hello" lang="el">${esc(hello)}</p></div>
    ${installCard() || notifCard()}
    ${S.pending ? `<p class="notice">${esc(t("preparing", { n: S.pending }))}</p>` : ""}
    ${S.words.length ? `
    ${streakCard()}
    <div class="card today">
      <span class="eyebrow">${esc(t("session_card"))} · ${esc(t("n_questions", { n: size, m: Math.round(size * 0.7) }))}</span>
      <div class="nums">
        <div class="num"><b>${due}</b><span>${esc(t("to_review"))}</span></div>
        <div class="num"><b>${fresh}</b><span>${esc(t("never_seen"))}</span></div>
        <div class="num"><b>${done ? done.n : 0}</b><span>${esc(t("answers_today"))}</span></div>
      </div>
      <button class="btn" id="start">${esc(done && done.n >= size ? t("again") : t("start"))}</button>
      ${custom ? `<div class="lchosen">${SLIDERS}
        <span class="lc-txt"><b>${esc(nb(t("lessons_chosen", { a: chosen.length, b: S.lessons.length })).replace(/(\d+) (\S+) (\d+)/, "$1\u00a0$2\u00a0$3"))}</b><span>${esc(t("lessons_chosen_sub", { n: wordsOfLessons(chosen).length }))}</span></span>
        <button type="button" class="lc-edit" id="lcedit">${esc(t("modify"))}</button>
        <button type="button" class="lc-x" id="lcx" aria-label="${esc(t("back_all_lessons"))}">${XICON}</button>
      </div>` : newest.length ? `<div class="lsw">
        <span class="${lastOnly ? "" : "on"}" data-v="0">${esc(t("all_lessons"))}</span>
        <button class="switch" id="lastonly" role="switch" aria-checked="${lastOnly}" aria-label="${esc(t("last_lesson"))}"><i></i></button>
        <span class="${lastOnly ? "on" : ""}" data-v="1">${esc(t("last_lesson"))}</span>
      </div>
      ${lastOnly ? `<p class="lsw-hint">${esc(t("last_only_hint", { d: fmtDate(last), n: newest.length }))}</p>` : ""}
      ${S.lessons.length > 1 ? `<button type="button" class="lc-open" id="lcopen">${SLIDERS}${esc(t("choose_lessons"))}</button>` : ""}` : ""}
    </div>
    <div class="card stack">
      <div class="toolbar"><span class="eyebrow">${esc(t("latest_list"))} · ${esc(fmtDate(last))} · ${newest.length}</span></div>
      <div class="wordchips">${newest.slice(0, 14).map((w) => `<span lang="el">${esc(headword(w))}</span>`).join("")}${newest.length > 14 ? `<span class="muted">+${newest.length - 14}</span>` : ""}</div>
      <div class="btnrow"><button class="btn" id="lastsess">${esc(t("review_these"))}</button><button class="btn ghost" id="see-new">${esc(t("see_list"))}</button></div>
    </div>
    <div class="card stack starcard">
      <span class="eyebrow">${esc(t("star_title"))} · ${starred.length}</span>
      ${starred.length ? `<div class="wordchips">${starred.slice(0, 12).map((w) => `<span lang="el">${esc(headword(w))}</span>`).join("")}${starred.length > 12 ? `<span class="muted">+${starred.length - 12}</span>` : ""}</div>
      <div class="btnrow"><button class="btn" id="starsess">${esc(t("review_these"))}</button><button class="btn ghost" id="starlist">${esc(t("see_list"))}</button></div>`
      : `<p class="muted small">${esc(t("star_empty"))}</p>`}
    </div>
    ${txt ? textCard(txt, "open-last") : ""}` : free ? freeStartCard() : (noGroup ? "" : `<div class="card"><p class="muted">${esc(t("no_words"))}</p></div>`)}`;

  $("#start")?.addEventListener("click", () => startSession());
  $("#skcard")?.addEventListener("click", openStreakSheet);
  $("#see-new")?.addEventListener("click", () => { S.lex.filter = "week"; nav("words"); });
  $("#lastsess")?.addEventListener("click", () => startSession({ last: true }));
  const setLastOnly = async (on) => {
    if (on === lastOnly) return;
    const prev = S.settings;
    S.settings = { ...prev, lastOnlyDay: on ? today() : null, lessonsDay: null }; // affichage immédiat, enregistrement ensuite
    renderHome(el);
    try { await saveProfile({ settings: S.settings }); } catch (e) { console.warn(e); }
  };
  $("#lastonly")?.addEventListener("click", () => setLastOnly(!lastOnly));
  el.querySelectorAll(".lsw span[data-v]").forEach((x) => x.addEventListener("click", () => setLastOnly(x.dataset.v === "1")));
  $("#lcopen")?.addEventListener("click", () => openLessonsSheet(el));
  $("#lcedit")?.addEventListener("click", () => openLessonsSheet(el));
  $("#lcx")?.addEventListener("click", async () => {
    S.settings = { ...S.settings, lessonsDay: null };
    renderHome(el);
    try { await saveProfile({ settings: S.settings }); } catch (e) { console.warn(e); }
  });
  $("#starsess")?.addEventListener("click", () => startSession({ star: true }));
  $("#starlist")?.addEventListener("click", () => { S.lex.filter = "star"; nav("words"); });
  $("#open-last")?.addEventListener("click", () => { S.reading = txt.id; nav("read"); });
  $("#addfirst")?.addEventListener("click", () => { S.lex.openAdd = true; nav("words"); });
  bindOwnLevel(el);
  bindJoin(el);
  bindInstallCard(el);
  bindNotifCard(el);
}

// ───────────────────────────────── choisir les leçons à réviser (09/11/2026)
const SLIDERS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h10"/><path d="M4 12h16"/><path d="M4 18h7"/><circle cx="17" cy="6" r="2"/><circle cx="14" cy="18" r="2"/></svg>`;
const XICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
const GROUPICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.9.4 5 2.8 5 5.8"/></svg>`;
const PENICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>`;
const nb = (x) => x.replace(/ ([:;?!])/g, "\u00a0$1");

// Fiche des leçons : une partie par classe, puis « Mes listes ». Les leçons décochées sont retenues dans le profil
// (une leçon arrivée ensuite est donc cochée, avec l'étiquette « nouveau »). Valider ramène à l'accueil, où le bandeau
// « Leçons choisies » remplace l'interrupteur ; la session se lance ensuite depuis « Commencer la session ».
function openLessonsSheet(el) {
  const root = document.getElementById("sheet-root");
  if (!root) return;
  const off = new Set((S.settings.lessonsOff || []).filter((id) => S.lessons.some((l) => l.id === id)));
  const parts = [];
  for (const l of S.lessons) {
    const k = l.personal ? "me" : l.groupId || "?";
    let part = parts.find((x) => x.k === k);
    if (!part) parts.push((part = { k, l0: l, items: [] }));
    part.items.push(l);
  }
  parts.sort((a, b) => (a.k === "me") - (b.k === "me"));
  const close = () => { root.innerHTML = ""; document.removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  const head = (p) => p.k === "me"
    ? `<div class="lh"><span class="lh-ico">${PENICON}</span><span><b>${esc(t("my_lists_title"))}</b><span>${esc(t("my_lists_sub"))}</span></span></div>`
    : `<div class="lh"><span class="lh-ico">${GROUPICON}</span><span><b lang="el">${esc(p.l0.groupName || "")}</b><span>${p.l0.teacher ? esc(t("lessons_by", { name: p.l0.teacher })) : ""}${p.l0.level ? `${p.l0.teacher ? " · " : ""}${esc(p.l0.level)}` : ""}</span></span></div>`;
  const row = (l) => `<label class="lrow"><input type="checkbox" data-id="${l.id}" ${off.has(l.id) ? "" : "checked"}>
      <span><span class="lr-name">${esc(l.title)}${isNewLesson(l) ? `<span class="newtag">${esc(t("new_badge"))}</span>` : ""}</span>
      <span class="lr-sub">${esc(fmtDate(l.date, { weekday: "short", day: "numeric", month: "short" }))} · ${esc(t("words_count", { n: l.ids.length }))}</span></span></label>`;
  const count = () => wordsOfLessons(S.lessons.filter((l) => !off.has(l.id))).length;
  root.innerHTML = `<div class="sheet-bg" id="lsbg"></div><div class="sheet lsheet" role="dialog" aria-label="${esc(t("lessons_title"))}">
    <div class="ls-head wrap stack">
      <h2>${esc(t("lessons_title"))}</h2>
      <p class="muted small">${esc(t("lessons_help"))}</p>
      <div class="ls-all"><button type="button" class="link-btn" data-all="1">${esc(t("check_all"))}</button><button type="button" class="link-btn" data-all="0">${esc(t("uncheck_all"))}</button></div>
    </div>
    <div class="ls-list wrap">${parts.map((p) => head(p) + p.items.map(row).join("")).join("")}</div>
    <div class="ls-foot wrap stack">
      <button type="button" class="btn" id="lsgo"></button>
      <button type="button" class="ls-cancel" id="lscancel">${esc(t("cancel"))}</button>
    </div>
  </div>`;
  const go = root.querySelector("#lsgo");
  const refresh = () => { const n = count(); go.textContent = t("lessons_ok", { n }); go.disabled = n === 0; };
  refresh();
  root.querySelectorAll("input[data-id]").forEach((c) => c.addEventListener("change", () => {
    if (c.checked) off.delete(c.dataset.id); else off.add(c.dataset.id);
    refresh();
  }));
  root.querySelectorAll("[data-all]").forEach((b) => b.addEventListener("click", () => {
    const on = b.dataset.all === "1";
    root.querySelectorAll("input[data-id]").forEach((c) => { c.checked = on; if (on) off.delete(c.dataset.id); else off.add(c.dataset.id); });
    refresh();
  }));
  root.querySelector("#lsbg").onclick = close;
  root.querySelector("#lscancel").onclick = close;
  document.addEventListener("keydown", onKey);
  go.onclick = async () => {
    S.settings = { ...S.settings, lessonsOff: [...off], lessonsSeen: S.lessons.map((l) => l.id), lessonsDay: today(), lastOnlyDay: null };
    close();
    renderHome(el);
    saveProfile({ settings: S.settings }).catch((e) => console.warn(e));
  };
}

// Accès libre, sans classe ni mot (08/12/2026) : comment commencer, et le niveau des phrases d'exemple
function freeStartCard() {
  return `<div class="card stack">
    <span class="eyebrow">${esc(t("free_title"))}</span>
    <p>${esc(t("free_start"))}</p>
    ${ownLevelRow()}
    <button class="btn" id="addfirst">${esc(t("add_my_words"))}</button>
  </div>`;
}
// niveau de l'élève en accès libre (settings.level) : sert à écrire les phrases d'exemple de ses mots
function ownLevelRow() {
  return `<div class="setting"><label for="olv">${esc(t("own_level"))}<br><span class="muted small">${esc(t("own_level_help"))}</span></label>
    <select id="olv">${OWN_LEVELS.map((l) => `<option ${l === ownLevel() ? "selected" : ""}>${l}</option>`).join("")}</select></div>`;
}
function bindOwnLevel(el) {
  const sel = el.querySelector("#olv");
  if (!sel) return;
  sel.onchange = async () => {
    try { await saveProfile({ settings: { ...S.settings, level: sel.value } }); } catch (e) { console.warn(e); return toast(t("error_generic")); }
    await loadWords(); // palier des phrases d'exemple ; les phrases manquantes sont écrites ensuite côté serveur
    toast(t("saved"));
  };
}

function bindJoin(el) {
  const f = el.querySelector("#jf");
  if (!f) return;
  f.onsubmit = async (e) => {
    e.preventDefault();
    const code = f.querySelector("#jc").value.trim();
    const err = el.querySelector("#jerr");
    const showErr = (m) => { err.textContent = m; err.hidden = false; };
    if (!code) { showErr(t("code_empty")); return f.querySelector("#jc").focus(); }
    let r;
    try { r = await useCode(code); }
    catch (error) { return showErr(/invalid_code/.test(error?.message || "") ? t("code_wrong") : t("error_generic")); }
    toast(r.kind === "free" ? t("free_on") : t("joined", { name: r.name }));
    await loadProfile();
    await Promise.all([loadGroups(), loadWords(), loadLists()]);
    nav(S.view);
  };
}

function textCard(x, id) {
  return `<button class="card tcard" ${id ? `id="${id}"` : `data-t="${esc(x.id)}"`}>
    <div class="meta"><span class="badge ${x.kind === "long" ? "long" : ""}">${esc(x.kind === "long" ? t("long_text") : t("short_text"))}</span>${x.owner_id ? `<span class="badge">${esc(t("my_words_text"))}</span>` : ""}${esc(fmtDate(x.created_at))} · ${esc(t("n_lesson_words", { n: x.word_ids?.length || 0 }))}</div>
    <span class="t" lang="el">${esc(x.title)}</span><span class="muted">${esc(pick(x.title_tr))}</span></button>`;
}

// ───────────────────────────────── vocabulaire
export function renderWords(el) {
  const counts = {
    all: S.words.length,
    star: S.words.filter((w) => isStar(w.id)).length,
    week: latestWords().length,
    weak: S.words.filter((w) => level(w.id) === "weak").length,
  };
  const used = new Set(S.words.map((w) => w.th));
  const chips = [["all", t("all")], ["star", t("starred")], ["week", t("latest_list")], ["weak", t("weak")],
    ...THEME_IDS.filter((id) => used.has(id)).map((id) => [id, themeName(id)])];
  // « Ajouter mes propres mots » en tête de l'onglet : en bas de la liste, personne ne le voyait (2.0.2).
  // Ouvert d'emblée depuis la carte d'accueil de l'accès libre, ou tant qu'un compte en accès libre n'a aucun mot.
  const openAdd = S.lex.openAdd || (freeOnly() && !S.words.length && !S.pending);
  S.lex.openAdd = false;
  el.innerHTML = `
    <details class="card addwords" id="addw" ${openAdd ? "open" : ""}><summary>${esc(t("add_my_words"))}</summary>
      <form id="pf" class="stack" novalidate>
        <label for="pt">${esc(t("list_title"))}</label><input id="pt" maxlength="80" value="${esc(fmtDate(today(), { day: "numeric", month: "long" }))}">
        <label for="pw">${esc(t("words_input"))}</label><textarea id="pw" rows="7" lang="el" spellcheck="false"></textarea>
        <span class="muted small">${esc(t("words_help"))}</span>
        <label class="setting switch"><span>${esc(t("list_texts"))}<small class="muted">${esc(t("list_texts_help"))}</small></span><input type="checkbox" id="ptx" checked></label>
        ${costBox()}
        <div class="toolbar"><span class="muted small" id="pn"></span><button class="btn small" type="submit">${esc(t("submit_list"))}</button></div>
      </form></details>
    <div class="stack">
      <input id="lexq" class="search" type="search" placeholder="${esc(t("search"))}" value="${esc(S.lex.q)}" autocomplete="off" autocapitalize="off" spellcheck="false">
      <div class="chips" role="group">${chips.map(([k, l]) => `<button class="chip" data-f="${esc(k)}" aria-pressed="${S.lex.filter === k}">${esc(l)}${counts[k] != null ? `<span class="c">${counts[k]}</span>` : ""}</button>`).join("")}</div>
      <div class="toolbar"><span class="muted small" id="lexcount"></span>
        <label class="toggle"><input type="checkbox" id="lexex" ${S.lex.examples ? "checked" : ""}> ${esc(t("show_examples"))}</label></div>
    </div>
    <div id="lexlist"></div>`;
  $("#lexq").addEventListener("input", (e) => { S.lex.q = e.target.value; drawList(); });
  el.querySelector(".chips").addEventListener("click", (e) => { const c = e.target.closest("[data-f]"); if (!c) return; S.lex.filter = c.dataset.f; renderWords(el); });
  $("#lexex").addEventListener("change", (e) => { S.lex.examples = e.target.checked; drawList(); });
  const pw = $("#pw"), pn = $("#pn");
  pw.addEventListener("input", () => { pn.textContent = t("n_lines", { n: parseWordLines(pw.value).length }); });
  const wantsFast = wireCost(pw, null);
  $("#pf").onsubmit = async (e) => {
    e.preventDefault();
    const items = parseWordLines(pw.value);
    if (!items.length) return;
    const { error } = await sb.rpc("submit_list", { p_group: null, p_title: $("#pt").value.trim() || "—", p_date: today(), p_items: items, p_fast: wantsFast(), p_texts: $("#ptx").checked });
    if (error) return toast(/weekly_limit/.test(error.message) ? t("weekly_limit") : t("error_generic"));
    toast(t("list_sent"));
    pw.value = ""; pn.textContent = "";
    await loadWords();
    renderWords(el);
  };
  drawList();
}

function drawList() {
  const latest = (LATEST = new Set(latestWords().map((w) => w.id))), f = S.lex.filter, q = stripAcc(S.lex.q.trim().toLocaleLowerCase());
  const list = S.words.filter((w) => {
    if (f === "week" && !latest.has(w.id)) return false;
    if (f === "weak" && level(w.id) !== "weak") return false;
    if (f === "star" && !isStar(w.id)) return false;
    if (!["all", "week", "weak", "star"].includes(f) && w.th !== f) return false;
    if (q) {
      const hay = stripAcc(`${w.gr} ${meaning(w)} ${w.forms || ""} ${(w.ans || []).join(" ")}`.toLocaleLowerCase());
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  $("#lexcount").textContent = t("n_words", { n: list.length });
  const groups = THEME_IDS.map((id) => ({ id, ws: list.filter((w) => (THEME_IDS.includes(w.th) ? w.th : "ideas") === id) }))
    .filter((g) => g.ws.length);
  const html = groups.map((g) => `<div class="group">
      <div class="ghead"><div><h3>${esc(themeName(g.id))}</h3>${getLang() === "el" ? "" : `<span class="g" lang="el">${esc(themeGr(g.id))}</span>`}</div><span class="n">${g.ws.length}</span></div>
      ${g.ws.sort((a, b) => headword(a).localeCompare(headword(b), "el")).map(rowHTML).join("")}</div>`).join("");
  const box = $("#lexlist");
  box.innerHTML = html || `<p class="muted pad">${esc(f === "star" && !q ? t("star_empty") : t("none_match"))}</p>`;
  box.onclick = (e) => {
    const a = e.target.closest("[data-act]");
    if (a) { markKnown(a.dataset.id, a.dataset.act === "known"); toast(a.dataset.act === "known" ? t("removed_from_review") : t("back_in_review")); drawList(); return; }
    const r = e.target.closest(".row");
    if (!r || e.target.closest("button")) return;
    S.lex.open = S.lex.open === r.dataset.id ? null : r.dataset.id;
    drawList();
  };
}

let LATEST = new Set(); // mots du dernier cours (étiquette « nouveau »), recalculé à chaque dessin de la liste
function rowHTML(w) {
  const lv = LEVELS.find((l) => l.k === level(w.id));
  const p = S.progress.get(w.id);
  const open = S.lex.examples || S.lex.open === w.id;
  const note = pick(w.note);
  return `<div class="row" data-id="${esc(w.id)}" tabindex="0">
    <span class="dot" style="background:${lv.c}" title="${esc(t(lv.key))}"></span>
    <div class="main">
      <div class="hw" lang="el">${esc(w.gr)}${LATEST.has(w.id) ? `<span class="newtag">${esc(t("new_badge"))}</span>` : ""}${w.personal ? `<span class="newtag soft">${esc(t("personal_badge"))}</span>` : ""}</div>
      <div class="fr">${esc(meaning(w))}</div>
      ${w.forms ? `<div class="forms" lang="el">${esc(w.forms)}</div>` : ""}
      ${note ? `<div class="note">${esc(note)}</div>` : ""}
    </div>
    <div class="ra">${sayBtn(speakForm(w))}${starBtn(w.id)}</div>
    ${open ? `<div class="more">
      ${w.ex ? `<div class="exrow"><div><div class="ex" lang="el">${esc(w.ex)}</div><div class="exfr">${esc(pick(w.exTr))}</div></div>${sayBtn(w.ex)}</div>` : ""}
      <div class="acts">${p?.known ? `<button class="btn ghost small" data-act="unknown" data-id="${esc(w.id)}">${esc(t("back_to_review"))}</button>` : `<button class="btn ghost small" data-act="known" data-id="${esc(w.id)}">${esc(t("i_know"))}</button>`}</div>
    </div>` : ""}
  </div>`;
}

export function refreshWordList() { if ($("#lexlist")) drawList(); }

// ───────────────────────────────── lecture
export function renderTexts(el) {
  const x = S.reading && S.texts.find((tx) => tx.id === S.reading);
  if (x) return renderReader(el, x);
  const ready = readableTexts().filter((tx) => tx.status === "ready");
  if (!ready.length) { el.innerHTML = `<div class="card"><p class="muted">${esc(t(freeOnly() ? "no_texts_free" : "no_texts"))}</p></div>`; return; }
  el.innerHTML = `<div><h2>${esc(t("texts_title"))}</h2><p class="muted">${esc(t("texts_help"))}</p></div>
    ${ready.map((tx) => textCard(tx)).join("")}`;
  el.onclick = (e) => { const b = e.target.closest("[data-t]"); if (b) { S.reading = b.dataset.t; renderTexts(el); window.scrollTo(0, 0); } };
}

// texte ouvert : lecteur partagé avec la page publique (src/reader.js)
function renderReader(el, x) {
  const g = S.groups.find((gr) => gr.id === x.group_id);
  // texte personnel : pas de lien de partage (le partage passe par la classe)
  const canShare = !x.owner_id && (!g || g.sharing_enabled !== false);
  renderReaderView(el, x, {
    top: `<button class="link" id="rback">${esc(t("all_texts"))}</button>`,
    wordOf: (id) => S.byId.get(id),
    starred: isStar,
    onWord: openSheet,
    audioKnown: true,
    share: canShare ? () => shareText(x) : null,
    album: x.owner_id ? t("my_words_text") : g?.name,
  });
  $("#rback").onclick = () => { stopSpeech(); readerStopped(); S.reading = null; renderTexts(el); window.scrollTo(0, 0); };
  if (canShare) prefetchShare(x);
}

// Partager un texte : lien public app.lexoula.gr/t/?s=<code> (décision du 03/11/2026).
const shareTokens = new Map();
// code demandé dès l'ouverture du texte : la fiche de partage s'affiche sans attente
function prefetchShare(x) {
  if (shareTokens.has(x.id) || x.status !== "ready") return;
  shareTokens.set(x.id, null);
  sb.rpc("share_text", { p_text: x.id }).then(({ data, error }) => {
    if (error || !data) shareTokens.delete(x.id); else shareTokens.set(x.id, data);
  }, () => shareTokens.delete(x.id));
}
const shareUrl = (token) => new URL(`t/?s=${encodeURIComponent(token)}`, location.origin + location.pathname).href;
// « Partager » : d'abord la fiche de l'appli (lien seul à copier), puis, avec son bouton « Partager », la feuille de
// partage du téléphone (message + titre + lien). Le code est demandé à l'ouverture du texte pour que la fiche
// s'affiche aussitôt.
async function shareText(x) {
  let token = shareTokens.get(x.id);
  if (!token) {
    const { data, error } = await sb.rpc("share_text", { p_text: x.id });
    if (error || !data) return toast(/sharing_disabled/.test(error?.message || "") ? t("share_off") : t("error_generic"));
    token = data;
    shareTokens.set(x.id, token);
  }
  openShareSheet(x, shareUrl(token), toast);
}
function openSheet(id) {
  const w = S.byId.get(id);
  if (!w) return;
  const root = $("#sheet-root");
  const note = pick(w.note);
  root.innerHTML = `<div class="sheet-bg" id="sbg"></div><div class="sheet" role="dialog" aria-label="${esc(w.gr)}"><div class="wrap stack">
    <div class="sheethead"><span class="hw" lang="el">${esc(w.gr)}</span>${sayBtn(speakForm(w))}${starBtn(w.id)}</div>
    <span class="fr">${esc(meaning(w))}</span>
    ${w.forms ? `<span class="muted small" lang="el">${esc(w.forms)}</span>` : ""}
    ${note ? `<span class="muted small">${esc(note)}</span>` : ""}
    <button class="btn ghost" id="sclose">${esc(t("close"))}</button></div></div>`;
  const close = () => (root.innerHTML = "");
  $("#sbg").onclick = close;
  $("#sclose").onclick = close;
}

// ───────────────────────────────── progrès et réglages
let themesOpen = false;
export function renderProgress(el) {
  const n = S.words.length || 1;
  const c = { new: 0, weak: 0, mid: 0, ok: 0 };
  S.words.forEach((w) => c[level(w.id)]++);
  const d30 = Array.from({ length: 30 }, (_, i) => S.activity.get(addDays(today(), -i))).filter(Boolean);
  const ans = d30.reduce((a, d) => a + (d.n || 0), 0), ok = d30.reduce((a, d) => a + (d.ok || 0), 0);
  const used = THEME_IDS.filter((id) => S.words.some((w) => w.th === id));
  const myGroups = S.groups.filter((g) => S.memberOf?.has(g.id));
  el.innerHTML = `
    <div><span class="eyebrow">${esc(t("n_in_notebook", { n: S.words.length }))}</span><h2>${esc(t("progress_title"))}</h2></div>
    <button type="button" class="card streakmini" id="skmini">${streakFlame(40)}<span class="sk-txt"><span class="sk-num"><b>${streakCount()}</b><span>${esc(daysLabel(streakCount()))}</span></span><span class="muted small">${esc(t("streak_best"))}${colon()}${Math.max(bestStreak(), streakCount())}</span></span><span class="sk-chev" aria-hidden="true">›</span></button>
    <div class="card stack">
      <div class="levels" role="img">${LEVELS.map((l) => `<i style="width:${(c[l.k] / n) * 100}%;background:${l.c}"></i>`).join("")}</div>
      <div class="legend">${LEVELS.map((l) => `<span><i style="background:${l.c}"></i>${esc(t(l.key))}<b>${c[l.k]}</b></span>`).join("")}</div>
      <p class="muted small">${esc(t("acquired_help"))}</p>
    </div>
    <div class="card stack"><span class="eyebrow">${esc(t("last30"))}</span>
      <div class="nums">
        <div class="num"><b>${d30.length}</b><span>${esc(t("active_days"))}</span></div>
        <div class="num"><b>${ans}</b><span>${esc(t("answers"))}</span></div>
        <div class="num"><b>${ans ? Math.round((ok / ans) * 100) : 0} %</b><span>${esc(t("success"))}</span></div>
      </div></div>
    ${used.length ? `<details class="card fold" id="bytheme" ${themesOpen ? "open" : ""}><summary><span class="eyebrow">${esc(t("by_theme"))}</span><span class="fold-chev" aria-hidden="true">›</span></summary>
      ${used.map((id) => { const ws = S.words.filter((w) => w.th === id); const k = { new: 0, weak: 0, mid: 0, ok: 0 }; ws.forEach((w) => k[level(w.id)]++);
        return `<div class="trow"><span>${esc(themeName(id))}</span><div class="levels bar">${LEVELS.map((l) => `<i style="width:${(k[l.k] / ws.length) * 100}%;background:${l.c}"></i>`).join("")}</div><b>${k.ok}/${ws.length}</b></div>`; }).join("")}</details>` : ""}

    <h2 class="sect">${esc(t("settings"))}</h2>
    <div class="card stack">
      <div class="setting"><label for="sl">${esc(t(S.profile?.role === "teacher" ? "tr_language" : "native_language"))}</label>
        <select id="sl">${LANGS.map((l) => `<option value="${l}" ${l === getTrLang() ? "selected" : ""}>${LANG_LABELS[l]}</option>`).join("")}</select></div>
      <div class="setting"><span>${esc(t("ui_language"))}<br><span class="muted small">${esc(t("ui_language_help"))}</span></span>
        <div class="seg" id="segui"><button data-v="el" lang="el" aria-pressed="${getLang() === "el"}">${LANG_LABELS.el}</button><button data-v="native" lang="${getTrLang()}" aria-pressed="${getLang() !== "el"}">${esc(LANG_LABELS[getTrLang()])}</button></div></div>
      <div class="setting"><label for="sn">${esc(t("name_label"))}</label>
        <span class="inline"><input id="sn" maxlength="60" autocomplete="name" autocapitalize="words" value="${esc(S.profile?.display_name || "")}"><button class="btn small ghost" id="snsave">${esc(t("save"))}</button></span></div>
      ${freeOnly() ? ownLevelRow() : ""}
      <div class="setting"><span>${esc(t("questions_per_session"))}</span><div class="seg" id="segsize">${[10, 15, 20].map((v) => `<button data-v="${v}" aria-pressed="${(S.settings.size || 15) === v}">${v}</button>`).join("")}</div></div>
      <div class="setting"><span>${esc(t("audio_auto"))}</span><div class="seg" id="segaudio"><button data-v="1" aria-pressed="${!!S.settings.audioAuto}">${esc(t("yes"))}</button><button data-v="0" aria-pressed="${!S.settings.audioAuto}">${esc(t("no"))}</button></div></div>
      ${TTS.ok ? "" : `<p class="muted small">${esc(t("tts_unavailable"))}</p>`}
      <div class="setting"><span>${esc(t("writing_ex"))}<br><button class="link small" type="button" id="kbhelp">${esc(t("kb_howto"))}</button></span><div class="seg" id="segtype"><button data-v="1" aria-pressed="${!S.settings.noTyping}">${esc(t("yes"))}</button><button data-v="0" aria-pressed="${!!S.settings.noTyping}">${esc(t("no"))}</button></div></div>
      ${freeOnly() ? "" : `<label class="setting switch"><span><b>${esc(t("share_progress"))}</b><br><span class="muted small">${esc(t("share_help"))}</span></span>
        <input type="checkbox" id="share" ${S.profile?.share_progress ? "checked" : ""}></label>`}
    </div>
    ${notifSettingsCard()}
    <div class="card stack"><span class="eyebrow">${esc(t("my_classes"))}</span>
      ${myGroups.map((g) => `<div class="setting"><span>${esc(g.name)}${g.level ? ` · ${esc(g.level)}` : ""}</span><button class="btn small ghost" data-leave="${esc(g.id)}">${esc(t("leave"))}</button></div>`).join("") || `<p class="muted small">${esc(t("no_class"))}</p>`}
      ${S.profile?.free_access && !isStaff() ? `<p class="muted small">${esc(t("free_note"))}</p>` : ""}
      <form id="jf" class="inline" novalidate><label class="sr" for="jc">${esc(t("class_code"))}</label>
        <input id="jc" class="code" autocapitalize="characters" maxlength="12" placeholder="${esc(t("class_code"))}">
        <button class="btn small" type="submit">${esc(t("join"))}</button></form>
      <p class="err small" id="jerr" role="alert" hidden></p>
    </div>
    ${installSettingsCard()}
    <div class="card stack"><span class="eyebrow">${esc(t("about"))}</span><p class="small">${esc(t("about_text"))}</p>
      <p class="small"><a href="privacy.html${getLang() === "el" ? "#el" : ""}">${esc(t("privacy_link"))}</a></p>
      <div class="setting"><span class="muted small">${esc(t("version"))}</span><span class="muted small mono">${esc(__APP_VERSION__)}</span></div>
      ${creditHtml("credit left")}
      <div class="btnrow"><button class="btn ghost" id="so">${esc(t("sign_out"))}</button><button class="btn ghost dangertext" id="del">${esc(t("delete_account"))}</button></div>
    </div>`;

  $("#skmini").onclick = openStreakSheet;
  // « Ανά θέμα » repliée par défaut ; dépliée, elle le reste jusqu'au rechargement de l'appli (03/12/2026)
  const bt = $("#bytheme");
  if (bt) bt.ontoggle = () => (themesOpen = bt.open);
  // langue maternelle (traductions) : l'interface suit, sauf si elle est en grec
  $("#sl").onchange = async (e) => {
    if (getLang() === "el") setTrLang(e.target.value); else setLang(e.target.value);
    rememberLang();
    window.dispatchEvent(new Event("lx:lang")); // la coque (onglets) et la page se redessinent dans la nouvelle langue
    await saveProfile({ native_lang: e.target.value });
    toast(t("saved"));
  };
  // langue de l'interface : grec ou langue maternelle (09/11/2026)
  $("#segui").onclick = async (e) => {
    const b = e.target.closest("[data-v]");
    if (!b || b.getAttribute("aria-pressed") === "true") return;
    setLang(b.dataset.v === "el" ? "el" : getTrLang());
    rememberLang();
    window.dispatchEvent(new Event("lx:lang"));
    await saveProfile({ settings: { ...S.settings, uiLang: b.dataset.v } });
    toast(t("saved"));
  };
  $("#snsave").onclick = async () => { const v = nameCase($("#sn").value); $("#sn").value = v; await saveProfile({ display_name: v || null }); toast(t("saved")); };
  $("#segsize").onclick = async (e) => { const b = e.target.closest("[data-v]"); if (!b) return; await saveProfile({ settings: { ...S.settings, size: +b.dataset.v } }); renderProgress(el); };
  $("#segaudio").onclick = async (e) => { const b = e.target.closest("[data-v]"); if (!b) return; await saveProfile({ settings: { ...S.settings, audioAuto: b.dataset.v === "1" } }); renderProgress(el); };
  $("#segtype").onclick = async (e) => { const b = e.target.closest("[data-v]"); if (!b) return; await saveProfile({ settings: { ...S.settings, noTyping: b.dataset.v === "0" } }); renderProgress(el); };
  $("#kbhelp").onclick = () => showKbHelp();
  bindInstallSettings(el);
  bindOwnLevel(el);
  bindNotifSettings(el, () => renderProgress(el));
  if ($("#share")) $("#share").onchange = async (e) => { await saveProfile({ share_progress: e.target.checked }); toast(t("saved")); };
  el.querySelectorAll("[data-leave]").forEach((b) => b.onclick = async () => {
    if (!(await confirmBox(t("leave_confirm"), t("leave"), t("cancel")))) return;
    const { error } = await sb.from("group_members").delete().eq("group_id", b.dataset.leave).eq("user_id", S.user.id);
    if (error) return toast(t("error_generic"));
    await Promise.all([loadGroups(), loadWords(), loadLists()]);
    if (!hasAccess()) return location.reload(); // plus aucune classe ni accès libre : écran du code
    renderProgress(el);
  });
  bindJoin(el);
  $("#so").onclick = async () => { await sb.auth.signOut(); location.reload(); };
  $("#del").onclick = async () => {
    if (!(await confirmBox(t("delete_confirm"), t("delete"), t("cancel")))) return;
    const { error } = await sb.rpc("delete_my_account");
    if (error) return toast(t("error_generic"));
    await sb.auth.signOut();
    location.reload();
  };
}
