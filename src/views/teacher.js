// Espace professeur et administration
import QRCode from "qrcode";
import { sb } from "../supabase.js";
import { S, isAdmin, loadGroups, loadLists, loadTexts, loadWords } from "../store.js";
import { t, LOCALES, getLang } from "../i18n.js";
import { $, esc, today, toast, confirmBox, parseWordLines, nameCase } from "../util.js";
import { costBox, wireCost } from "../cost.js";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const fmtDate = (d) => (d ? new Date(String(d).slice(0, 10) + "T12:00:00").toLocaleDateString(LOCALES[getLang()], { day: "numeric", month: "short", year: "numeric" }) : "—");
const inviteUrl = (code) => `${location.origin}${location.pathname}?join=${encodeURIComponent(code)}`;
const errMsg = (e) => (/forbidden/.test(e?.message || "") ? t("forbidden") : /already_running/.test(e?.message || "") ? t("already_running") : t("error_generic"));

// ligne d'état sous l'interrupteur « Textes automatiques » d'une classe
const autoTextsHelp = (g) => t(S.textsPaused ? "texts_auto_paused_all" : g.texts_enabled ? "texts_auto_on" : "texts_auto_off");

export async function renderTeacher(el) {
  const gid = S.teacher.groupId;
  const g = gid && S.groups.find((x) => x.id === gid);
  if (g) return renderGroup(el, g);
  const mine = S.groups.filter((x) => x.teacher_id === S.user.id || isAdmin());
  el.innerHTML = `
    <div><h2>${esc(t("my_groups"))}</h2></div>
    ${mine.map((x) => `<button class="card tcard" data-g="${esc(x.id)}">
      <div class="meta"><span class="badge">${esc(x.level || "—")}</span>${esc(x.kind === "individual" ? t("kind_individual") : t("kind_group"))}${x.archived ? " · 🗄" : ""}</div>
      <span class="t">${esc(x.name)}</span>
      <span class="muted small">${esc(t("class_code"))} : <b class="mono">${esc(x.invite_code)}</b></span></button>`).join("")}
    <details class="card" ${mine.length ? "" : "open"}><summary>${esc(t("new_group"))}</summary>
      <form id="ng" class="stack" novalidate>
        <label for="gn">${esc(t("group_name"))}</label><input id="gn" maxlength="120" placeholder="π.χ. Ομαδικό Τρίτης" lang="el" required>
        <div class="grid2">
          <div class="stack"><label for="gl">${esc(t("level"))}</label><select id="gl">${LEVELS.map((l) => `<option ${l === "B1" ? "selected" : ""}>${l}</option>`).join("")}</select></div>
          <div class="stack"><label for="gk">${esc(t("kind_group"))} / ${esc(t("kind_individual"))}</label><select id="gk"><option value="group">${esc(t("kind_group"))}</option><option value="individual">${esc(t("kind_individual"))}</option></select></div>
        </div>
        <button class="btn" type="submit">${esc(t("create"))}</button>
      </form></details>
    ${isAdmin() ? `<div id="adm"></div>` : ""}`;
  el.onclick = (e) => { const b = e.target.closest("[data-g]"); if (b) { S.teacher.groupId = b.dataset.g; renderTeacher(el); window.scrollTo(0, 0); } };
  $("#ng").onsubmit = async (e) => {
    e.preventDefault();
    const name = $("#gn").value.trim();
    if (!name) return $("#gn").focus();
    const { data, error } = await sb.rpc("create_group", { p_name: name, p_level: $("#gl").value, p_kind: $("#gk").value });
    if (error) return toast(errMsg(error));
    await loadGroups();
    S.teacher.groupId = data;
    renderTeacher(el);
  };
  if (isAdmin()) renderAdmin($("#adm"));
}

async function renderGroup(el, g) {
  const lists = S.lists.filter((l) => l.group_id === g.id);
  const texts = S.texts.filter((x) => x.group_id === g.id);
  const url = inviteUrl(g.invite_code);
  el.innerHTML = `
    <button class="link" id="gback">${esc(t("back"))}</button>
    <div><span class="eyebrow">${esc(g.level || "")} · ${esc(g.kind === "individual" ? t("kind_individual") : t("kind_group"))}</span><h2>${esc(g.name)}</h2></div>

    <div class="card stack">
      <span class="eyebrow">${esc(t("invite_link"))}</span>
      <div class="invite-row"><code class="mono" id="iurl">${esc(url)}</code><button class="btn small" id="copy">${esc(t("copy"))}</button></div>
      <div class="invite-codes">
        <div class="stack-s"><div class="qr" id="qr" aria-label="QR"></div><span class="muted small">${esc(t("qr_help"))}</span></div>
        <div class="class-code"><span class="eyebrow">${esc(t("class_code"))}</span><b class="mono">${esc(g.invite_code)}</b></div>
      </div>
      <div><button class="btn ghost small" id="regen">${esc(t("new_code"))}</button></div>
    </div>

    <div class="card stack">
      <span class="eyebrow">${esc(t("add_list"))}</span>
      <form id="lf" class="stack" novalidate>
        <div class="grid2">
          <div class="stack"><label for="lt">${esc(t("lesson_title"))}</label><input id="lt" maxlength="80" value="Μάθημα ${lists.length + 1}"></div>
          <div class="stack"><label for="ld">${esc(t("lesson_date"))}</label><input id="ld" type="date" value="${today()}"></div>
        </div>
        <label for="lw">${esc(t("words_input"))}</label>
        <textarea id="lw" rows="9" lang="el" spellcheck="false" placeholder="ο πατριός\nη μητριά - stepmother\nυιοθετώ"></textarea>
        <span class="muted small">${esc(t("words_help"))}</span>
        ${costBox()}
        <div class="toolbar"><span class="muted small" id="ln"></span><button class="btn" type="submit">${esc(t("send"))}</button></div>
      </form>
    </div>

    <div class="card stack"><span class="eyebrow">${esc(t("lists"))}</span>
      ${lists.map((l) => `<div class="setting"><span><b>${esc(l.title)}</b> · ${esc(fmtDate(l.lesson_date))}<br>
        <span class="muted small">${l.ready}/${l.total} ${esc(l.ready + l.failed >= l.total ? t("status_ready") : t("status_preparing"))}${l.failed ? ` · <span class="errtext">${esc(t("status_errors", { n: l.failed }))}</span>` : ""}</span></span>
        <span class="inline">${l.failed ? `<button class="btn small ghost" data-retry="${esc(l.id)}">${esc(t("retry"))}</button>` : ""}<button class="btn small ghost dangertext" data-dellist="${esc(l.id)}">${esc(t("delete"))}</button></span></div>`).join("") || `<p class="muted small">—</p>`}
    </div>

    <div class="card stack"><span class="eyebrow">${esc(t("texts_tab"))}</span>
      <label class="setting switch"><span>${esc(t("texts_auto"))}<small class="muted" id="stah">${esc(autoTextsHelp(g))}</small></span><input type="checkbox" id="sta" ${g.texts_enabled ? "checked" : ""}></label>
      <div class="btnrow"><button class="btn ghost small" data-gen="short">${esc(t("gen_short"))}</button><button class="btn ghost small" data-gen="long">${esc(t("gen_long"))}</button></div>
      ${texts.map((x) => `<div class="setting"><span><b lang="el">${esc(x.title)}</b><br><span class="muted small">${esc(x.kind === "long" ? t("long_text") : t("short_text"))} · ${esc(fmtDate(x.created_at))}${x.status !== "ready" ? " · " + esc(t(x.status === "translating" ? "text_preparing" : "text_held")) : ""}</span></span>
        <button class="btn small ghost dangertext" data-deltext="${esc(x.id)}">${esc(t("delete"))}</button></div>`).join("")}
    </div>

    <div class="card stack"><span class="eyebrow">${esc(t("students"))}</span><div id="studs" class="muted small">${esc(t("loading"))}</div></div>
    <div class="card stack"><span class="eyebrow">${esc(t("hard_words"))}</span><div id="hard" class="muted small">${esc(t("loading"))}</div></div>

    <details class="card"><summary>${esc(t("group_settings"))}</summary>
      <form id="gs" class="stack" novalidate>
        <label for="sn">${esc(t("group_name"))}</label><input id="sn" maxlength="120" value="${esc(g.name)}">
        ${isAdmin() ? `<label for="stc">${esc(t("group_teacher"))}</label><select id="stc"><option>${esc(t("loading"))}</option></select>` : ""}
        <label for="sl">${esc(t("level"))}</label><select id="sl">${LEVELS.map((l) => `<option ${l === g.level ? "selected" : ""}>${l}</option>`).join("")}</select>
        <label class="setting switch"><span>${esc(t("sharing_setting"))}<small class="muted">${esc(t("sharing_setting_help"))}</small></span><input type="checkbox" id="ssh" ${g.sharing_enabled !== false ? "checked" : ""}></label>
        <label class="setting switch"><span>${esc(t("archive"))}</span><input type="checkbox" id="sar" ${g.archived ? "checked" : ""}></label>
        <button class="btn" type="submit">${esc(t("save"))}</button>
      </form></details>`;

  $("#gback").onclick = () => { S.teacher.groupId = null; renderTeacher(el); window.scrollTo(0, 0); };
  if (isAdmin()) fillTeacherSelect(g);
  QRCode.toString(url, { type: "svg", margin: 1, color: { dark: "#1B231E", light: "#FFFFFF" } }).then((svg) => { const q = $("#qr"); if (q) q.innerHTML = svg; }).catch(() => {});
  $("#copy").onclick = async () => {
    try { await navigator.clipboard.writeText(url); toast(t("copied")); }
    catch { const r = document.createRange(); r.selectNodeContents($("#iurl")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  };
  $("#regen").onclick = async () => {
    if (!(await confirmBox(t("new_code_confirm"), t("new_code"), t("cancel")))) return;
    const { error } = await sb.rpc("regenerate_invite", { p_group: g.id });
    if (error) return toast(errMsg(error));
    await loadGroups();
    renderTeacher(el);
  };
  const lw = $("#lw"), ln = $("#ln");
  lw.addEventListener("input", () => (ln.textContent = t("n_lines", { n: parseWordLines(lw.value).length })));
  const wantsFast = wireCost(lw, g.id);
  $("#lf").onsubmit = async (e) => {
    e.preventDefault();
    const items = parseWordLines(lw.value);
    if (!items.length) return lw.focus();
    const btn = e.submitter; if (btn) btn.disabled = true;
    const { error } = await sb.rpc("submit_list", { p_group: g.id, p_title: $("#lt").value.trim() || "Μάθημα", p_date: $("#ld").value || today(), p_items: items, p_fast: wantsFast() });
    if (btn) btn.disabled = false;
    if (error) return toast(errMsg(error));
    toast(t("list_added"));
    await Promise.all([loadLists(), loadWords()]);
    renderTeacher(el);
  };
  el.querySelectorAll("[data-retry]").forEach((b) => (b.onclick = async () => {
    const { error } = await sb.rpc("retry_list", { p_list: b.dataset.retry });
    if (error) return toast(errMsg(error));
    await loadLists(); renderTeacher(el);
  }));
  el.querySelectorAll("[data-dellist]").forEach((b) => (b.onclick = async () => {
    if (!(await confirmBox(t("delete") + " ?", t("delete"), t("cancel")))) return;
    const { error } = await sb.from("lists").delete().eq("id", b.dataset.dellist);
    if (error) return toast(errMsg(error));
    await Promise.all([loadLists(), loadWords()]); renderTeacher(el);
  }));
  $("#sta").onchange = async (e) => {
    const on = e.target.checked;
    const { error } = await sb.from("groups").update({ texts_enabled: on }).eq("id", g.id);
    if (error) { e.target.checked = !on; return toast(errMsg(error)); }
    g.texts_enabled = on;
    $("#stah").textContent = autoTextsHelp(g);
    toast(t("saved"));
    loadGroups();
  };
  // pause générale décidée par l'admin : relue à chaque ouverture de la classe
  sb.rpc("texts_paused").then(({ data, error }) => {
    if (error) return;
    S.textsPaused = data === true;
    const h = $("#stah"); if (h) h.textContent = autoTextsHelp(g);
  });
  el.querySelectorAll("[data-gen]").forEach((b) => (b.onclick = async () => {
    const { error } = await sb.rpc("request_text", { p_group: g.id, p_kind: b.dataset.gen });
    toast(error ? errMsg(error) : t("text_requested"));
  }));
  el.querySelectorAll("[data-deltext]").forEach((b) => (b.onclick = async () => {
    if (!(await confirmBox(t("delete") + " ?", t("delete"), t("cancel")))) return;
    const { error } = await sb.from("texts").delete().eq("id", b.dataset.deltext);
    if (error) return toast(errMsg(error));
    await loadTexts(); renderTeacher(el);
  }));
  $("#gs").onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await sb.from("groups").update({
      name: $("#sn").value.trim() || g.name, level: $("#sl").value, sharing_enabled: $("#ssh").checked, archived: $("#sar").checked,
    }).eq("id", g.id);
    if (error) return toast(errMsg(error));
    toast(t("saved")); await loadGroups(); renderTeacher(el);
  };

  // élèves et mots difficiles
  const [{ data: studs, error: e1 }, { data: hard, error: e2 }] = await Promise.all([
    sb.rpc("group_overview", { p_group: g.id }),
    sb.rpc("group_hard_words", { p_group: g.id, p_limit: 15 }),
  ]);
  const sbox = $("#studs"), hbox = $("#hard");
  if (!sbox) return;
  sbox.innerHTML = e1 ? esc(t("error_generic")) : !studs?.length ? esc(t("no_students")) : `<div class="tablewrap"><table class="tbl">
    <thead><tr><th>${esc(t("name_label"))}</th><th>${esc(t("seen"))}</th><th>${esc(t("acquired"))}</th><th>★</th><th>${esc(t("last30"))}</th><th>${esc(t("last_active"))}</th><th></th></tr></thead>
    <tbody>${studs.map((s) => `<tr><td>${esc(s.display_name || s.email || "—")}</td>${s.shares
      ? `<td>${s.words_seen}</td><td>${s.words_acquired}</td><td>${s.starred}</td><td>${s.answers_30d ? Math.round((s.success_30d / s.answers_30d) * 100) + " %" : "—"} <span class="muted">(${s.answers_30d})</span></td><td>${esc(fmtDate(s.last_active))}</td>`
      : `<td colspan="5" class="muted">${esc(t("not_shared"))}</td>`}<td><button class="btn small ghost" data-edstud="${esc(s.user_id)}">${esc(t("edit"))}</button></td></tr>`).join("")}</tbody></table></div>`;
  sbox.querySelectorAll("[data-edstud]").forEach((b) => (b.onclick = async () => {
    const { data: list, error } = await sb.rpc("staff_list_students");
    if (error) return toast(errMsg(error));
    const u = (list || []).find((x) => x.id === b.dataset.edstud);
    if (u) editUser(u, async () => { await loadGroups(); renderTeacher(el); });
  }));
  hbox.innerHTML = e2 ? esc(t("error_generic")) : !hard?.length ? "—" : `<div class="wordchips">${hard.map((h) => `<span lang="el" title="★ ${h.stars} · ✗ ${h.errors}">${esc(h.data?.gr || "")} <small class="muted">★${h.stars} ✗${h.errors}</small></span>`).join("")}</div>`;
}

// administrateur : choisir le professeur responsable de la classe
async function fillTeacherSelect(g) {
  const sel = $("#stc");
  if (!sel) return;
  const { data, error } = await sb.rpc("admin_list_users");
  if (error) { sel.innerHTML = `<option>${esc(t("error_generic"))}</option>`; return; }
  const staff = (data || []).filter((u) => u.role === "teacher" || u.role === "admin");
  sel.innerHTML = staff.map((u) => `<option value="${esc(u.id)}" ${u.id === g.teacher_id ? "selected" : ""}>${esc((u.display_name || "—") + " · " + (u.email || ""))}</option>`).join("");
  sel.onchange = async () => {
    const { error: err } = await sb.rpc("admin_set_teacher", { p_group: g.id, p_user: sel.value });
    if (err) return toast(errMsg(err));
    g.teacher_id = sel.value;
    await loadGroups();
    toast(t("saved"));
  };
}

async function renderAdmin(box) {
  // pause générale des textes : réglage rarement utilisé, tout en bas de l'onglet (demande de Fabien, 13/11/2026)
  box.innerHTML = `<div class="card stack" id="freebox"><span class="eyebrow">${esc(t("admin"))} · ${esc(t("free_title"))}</span>
      <p class="small">${esc(t("free_admin_help"))}</p><div id="freec" class="muted small">${esc(t("loading"))}</div></div>
    <div id="heldbox"></div>
    <div class="card stack"><span class="eyebrow">${esc(t("admin"))} · ${esc(t("users"))}</span><div id="ul" class="muted small">${esc(t("loading"))}</div></div>
    <div class="card stack"><span class="eyebrow">${esc(t("admin"))} · ${esc(t("texts_tab"))}</span>
      <label class="setting switch"><span>${esc(t("texts_auto_all"))}<small class="muted" id="tpah">${esc(t("loading"))}</small></span><input type="checkbox" id="tpa" disabled></label></div>`;
  wireTextsPause(box);
  wireFreeCode(box);
  wireHeldTexts(box.querySelector("#heldbox"));
  const { data, error } = await sb.rpc("admin_list_users");
  const ul = box.querySelector("#ul");
  if (error) { ul.textContent = t("error_generic"); return; }
  const users = data || [];
  // une carte par compte : rien ne déborde, même sur téléphone
  ul.className = "ulist";
  ul.innerHTML = users.map((u) => `<div class="urow">
      <div class="uinfo">
        <div class="uname">${esc(u.display_name || "—")}${u.id === S.user.id ? ` <span class="muted small">(${esc(t("you"))})</span>` : ""}</div>
        <div class="mono small umail">${esc(u.email || "")}</div>
        <div class="small muted"><span class="badge${u.role === "student" ? "" : " long"}">${esc(t("role_" + u.role))}</span>${u.free_access ? ` <span class="badge long">${esc(t("free_title"))}</span>` : ""} ${esc(u.groups || t("no_class_short"))}</div>
      </div>
      <button class="btn small ghost" data-edit="${esc(u.id)}">${esc(t("edit"))}</button>
    </div>`).join("");
  ul.querySelectorAll("[data-edit]").forEach((b) => (b.onclick = () => {
    const u = users.find((x) => x.id === b.dataset.edit);
    if (u) editUser(u, () => renderAdmin(box));
  }));
}

// administrateur : code d'accès libre (08/12/2026), à donner aux proches qui apprennent le grec sans cours.
// Même présentation que l'invitation d'une classe : lien, QR, code, « Nouveau code ».
async function wireFreeCode(box) {
  const c = box.querySelector("#freec");
  const draw = (code) => {
    const url = inviteUrl(code);
    c.className = "stack";
    c.innerHTML = `<div class="invite-row"><code class="mono" id="furl">${esc(url)}</code><button class="btn small" id="fcopy">${esc(t("copy"))}</button></div>
      <div class="invite-codes">
        <div class="stack-s"><div class="qr" id="fqr" aria-label="QR"></div><span class="muted small">${esc(t("qr_help"))}</span></div>
        <div class="class-code"><span class="eyebrow">${esc(t("access_code"))}</span><b class="mono">${esc(code)}</b></div>
      </div>
      <div><button class="btn ghost small" id="fregen">${esc(t("new_code"))}</button></div>`;
    QRCode.toString(url, { type: "svg", margin: 1, color: { dark: "#1B231E", light: "#FFFFFF" } }).then((svg) => { const q = box.querySelector("#fqr"); if (q) q.innerHTML = svg; }).catch(() => {});
    box.querySelector("#fcopy").onclick = async () => {
      try { await navigator.clipboard.writeText(url); toast(t("copied")); }
      catch { const r = document.createRange(); r.selectNodeContents(box.querySelector("#furl")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    };
    box.querySelector("#fregen").onclick = async () => {
      if (!(await confirmBox(t("free_new_confirm"), t("new_code"), t("cancel")))) return;
      const { data, error } = await sb.rpc("admin_new_free_code");
      if (error) return toast(errMsg(error));
      draw(data);
    };
  };
  const { data, error } = await sb.rpc("admin_free_code");
  if (error || !data) { c.textContent = t("error_generic"); return; }
  draw(data);
}

// administrateur : textes retenus par la vérification automatique (carte affichée seulement s'il y en a)
async function wireHeldTexts(box) {
  const { data, error } = await sb.rpc("admin_held_texts");
  if (error || !data?.length) { box.innerHTML = ""; return; }
  const plain = (s) => String(s || "").replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g, "$1");
  box.innerHTML = `<div class="card stack"><span class="eyebrow">${esc(t("admin"))} · ${esc(t("held_title"))}</span>
    <p class="small">${esc(t("held_help"))}</p>
    ${data.map((x) => `<details class="stack"><summary><b lang="el">${esc(x.title)}</b><br><span class="muted small">${esc(x.group_name || t("my_words_text"))} · ${esc(fmtDate(x.created_at))}${x.status === "ready" ? " · " + esc(t("held_online")) : ""}</span></summary>
      ${x.qa?.reason ? `<p class="small errtext" lang="fr">${esc(x.qa.reason)}</p>` : ""}
      ${(x.qa?.issues || []).length ? `<ul class="small">${x.qa.issues.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : ""}
      ${(x.paragraphs || []).map((p) => `<p lang="el">${esc(plain(p))}</p>`).join("")}
      <div class="btnrow"><button class="btn small" data-held="recheck" data-id="${esc(x.id)}">${esc(t("held_recheck"))}</button>
        <button class="btn small ghost" data-held="publish" data-id="${esc(x.id)}">${esc(t(x.status === "ready" ? "held_keep" : "held_publish"))}</button>
        <button class="btn small ghost dangertext" data-held="delete" data-id="${esc(x.id)}">${esc(t("delete"))}</button></div></details>`).join("")}</div>`;
  box.querySelectorAll("[data-held]").forEach((b) => (b.onclick = async () => {
    const act = b.dataset.held;
    if (act !== "recheck" && !(await confirmBox(b.textContent + " ?", b.textContent, t("cancel")))) return;
    b.disabled = true;
    const { error: err } = await sb.rpc("admin_text_action", { p_text: b.dataset.id, p_action: act });
    if (err) { b.disabled = false; return toast(errMsg(err)); }
    toast(t("saved"));
    await loadTexts();
    wireHeldTexts(box);
  }));
}

// administrateur : pause des textes automatiques dans toutes les classes (case cochée = textes actifs)
async function wireTextsPause(box) {
  const sw = box.querySelector("#tpa"), help = box.querySelector("#tpah");
  const show = () => { sw.checked = !S.textsPaused; help.textContent = t(S.textsPaused ? "texts_auto_all_off" : "texts_auto_all_on"); };
  const { data, error } = await sb.rpc("texts_paused");
  if (error) { help.textContent = t("error_generic"); return; }
  S.textsPaused = data === true;
  sw.disabled = false;
  show();
  sw.onchange = async () => {
    const paused = !sw.checked;
    sw.disabled = true;
    const { error: err } = await sb.rpc("admin_set_texts_paused", { p_paused: paused });
    sw.disabled = false;
    if (err) { show(); return toast(errMsg(err)); }
    S.textsPaused = paused;
    show();
    toast(t("saved"));
  };
}

// administrateur : suppression définitive d'un compte, avec case « je comprends » à cocher
function confirmDeleteUser(u) {
  const owned = S.groups.filter((g) => g.teacher_id === u.id).length;
  return new Promise((resolve) => {
    const root = document.createElement("div");
    root.className = "modal-bg";
    root.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true">
      <h3 class="kbt dangertext">${esc(t("delete_user_title"))}</h3>
      <p><b>${esc(u.display_name || "—")}</b><br><span class="mono small">${esc(u.email || "")}</span></p>
      <p class="small">${esc(t("delete_user_warn"))}</p>
      ${owned ? `<p class="small">${esc(t("delete_user_classes", { n: owned }))}</p>` : ""}
      <label class="toggle"><input type="checkbox" id="dcheck"> ${esc(t("delete_user_check"))}</label>
      <div class="btnrow"><button class="btn ghost" data-a="0">${esc(t("cancel"))}</button><button class="btn danger" data-a="1" disabled>${esc(t("delete_user_btn"))}</button></div>
    </div>`;
    const ok = root.querySelector('[data-a="1"]');
    root.querySelector("#dcheck").onchange = (e) => (ok.disabled = !e.target.checked);
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-a]");
      if (!b && e.target !== root) return;
      if (b && b.disabled) return;
      root.remove();
      resolve(b ? b.dataset.a === "1" : false);
    });
    document.body.appendChild(root);
    root.querySelector('[data-a="0"]').focus();
  });
}

// professeur ou administrateur : nom et classes d'un élève
// (un professeur ne voit et ne coche que ses propres classes ; le serveur applique la même règle)
function editUser(u, after) {
  const root = $("#sheet-root");
  const mine = new Set(u.group_ids || []);
  const groups = S.groups.filter((g) => isAdmin() || g.teacher_id === S.user.id).sort((a, b) => a.name.localeCompare(b.name));
  // rôle et suppression : administrateur seulement, depuis la liste des utilisateurs (u.role connu), jamais sur son propre compte
  const adminEdit = isAdmin() && !!u.role;
  const self = u.id === S.user.id;
  let role = u.role;
  const ROLES = ["student", "teacher", "admin"];
  root.innerHTML = `<div class="sheet-bg" id="ubg"></div><div class="sheet" role="dialog" aria-label="${esc(t("edit"))}"><form class="wrap stack" id="uf" novalidate>
    <span class="eyebrow">${esc(u.email || "")}</span>
    <label for="un">${esc(t("name_label"))}</label>
    <input id="un" maxlength="60" autocapitalize="words" value="${esc(u.display_name || "")}">
    ${adminEdit ? `<span class="eyebrow">${esc(t("role_label"))}</span>
    <div class="seg" id="urole">${ROLES.map((r) => `<button type="button" data-r="${r}" aria-pressed="${r === role}" ${self ? "disabled" : ""}>${esc(t("role_" + r))}</button>`).join("")}</div>
    ${self ? `<p class="muted small">${esc(t("role_self"))}</p>` : ""}
    <label class="setting switch"><span>${esc(t("free_title"))}<small class="muted">${esc(t("free_user_help"))}</small></span><input type="checkbox" id="ufree" ${u.free_access ? "checked" : ""}></label>` : ""}
    <span class="eyebrow">${esc(t("classes"))}</span>
    ${groups.length ? groups.map((g) => `<label class="setting switch"><span>${esc(g.name)}${g.level ? ` · ${esc(g.level)}` : ""}${g.archived ? " · 🗄" : ""}</span>
      <input type="checkbox" data-cls value="${esc(g.id)}" ${mine.has(g.id) ? "checked" : ""}></label>`).join("") : `<p class="muted small">${esc(t("no_groups_yet"))}</p>`}
    <div class="btnrow"><button class="btn" type="submit">${esc(t("save"))}</button><button class="btn ghost" type="button" id="ucancel">${esc(t("cancel"))}</button></div>
    ${adminEdit && !self ? `<div class="udanger"><button class="btn ghost dangertext" type="button" id="udel">${esc(t("delete_user_title"))}</button></div>` : ""}
  </form></div>`;
  const close = () => (root.innerHTML = "");
  root.querySelectorAll("#urole [data-r]").forEach((b) => (b.onclick = () => {
    role = b.dataset.r;
    root.querySelectorAll("#urole [data-r]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  }));
  const del = $("#udel");
  if (del) del.onclick = async () => {
    if (!(await confirmDeleteUser(u))) return;
    const { error } = await sb.rpc("admin_delete_user", { p_user: u.id });
    if (error) return toast(errMsg(error));
    close();
    toast(t("delete_user_done"));
    await loadGroups();
    after();
  };
  $("#ubg").onclick = close;
  $("#ucancel").onclick = close;
  $("#uf").onsubmit = async (e) => {
    e.preventDefault();
    const name = nameCase($("#un").value);
    const ids = [...root.querySelectorAll("input[data-cls]:checked")].map((c) => c.value);
    const free = adminEdit ? root.querySelector("#ufree").checked : !!u.free_access;
    const [r1, r2, r3, r4] = await Promise.all([
      name !== (u.display_name || "") ? sb.rpc("set_student_name", { p_user: u.id, p_name: name }) : { error: null },
      sb.rpc("set_student_groups", { p_user: u.id, p_groups: ids }),
      adminEdit && !self && role !== u.role ? sb.rpc("admin_set_role", { p_user: u.id, p_role: role }) : { error: null },
      free !== !!u.free_access ? sb.rpc("admin_set_free_access", { p_user: u.id, p_on: free }) : { error: null },
    ]);
    if (r1.error || r2.error || r3.error || r4.error) return toast(errMsg(r1.error || r2.error || r3.error || r4.error));
    close();
    toast(t("saved"));
    if (u.id === S.user.id) await Promise.all([loadGroups(), loadWords(), loadLists()]);
    after();
  };
}

