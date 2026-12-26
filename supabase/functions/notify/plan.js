// Λεξούλα — qui reçoit quoi, maintenant ? Logique pure (sans base ni réseau), testée dans Node.
// Règles (décision du 02/12/2026) :
//  * Rappel quotidien à l'heure choisie (17:00 par défaut, heure locale de l'élève), envoyé dans les 3 h qui suivent :
//    session du jour finie → rien ; commencée → « plus que N réponses » ; rien fait → selon le nombre de jours depuis
//    la dernière activité : J1 (actif hier : rappel normal, ou série), J2, J3, J5, J7, J10, J14 (le dernier annonce
//    qu'on arrête), puis plus rien jusqu'au retour de l'élève.
//  * Nouveaux mots du cours : quand tous les mots d'une liste de la classe sont prêts.
//  * Nouveaux textes : quand un texte de la classe est prêt, si l'élève a été actif dans les 14 derniers jours ;
//    s'il y en a plusieurs à la fois, seul le plus récent est annoncé.
//  * Nouveaux mots et textes : seulement entre 9 h et 21 h (heure de l'élève), créés dans les 3 derniers jours,
//    après l'arrivée dans la classe et après l'activation des notifications.
// © 2026 Φοίβος Λεπέρ (Fabien Lepère). Tous droits réservés.

export const SCHEDULE = { 1: "daily", 2: "miss", 3: "miss", 5: "j5", 7: "week", 10: "j10", 14: "bye" };
export const LAST_DAY = 14;
export const DEFAULT_TIME = "17:00";
export const DEFAULT_TZ = "Europe/Paris";
export const DAILY_WINDOW_MIN = 180;
export const QUIET = { from: 21 * 60, to: 9 * 60 };
export const FRESH_MS = 3 * 86400_000;

const fmtCache = new Map();
export function localNow(now, tz) {
  let f = fmtCache.get(tz);
  if (!f) {
    try {
      f = new Intl.DateTimeFormat("en-CA", { timeZone: tz || DEFAULT_TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    } catch { f = localNow.fallback ??= new Intl.DateTimeFormat("en-CA", { timeZone: DEFAULT_TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }); }
    fmtCache.set(tz, f);
  }
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}
export const dayDiff = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400_000);
export const addDays = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 86400_000).toISOString().slice(0, 10);
export function parseTime(s) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || ""));
  if (!m || +m[1] > 23 || +m[2] > 59) return parseTime(DEFAULT_TIME);
  return +m[1] * 60 + +m[2];
}
export function hash(s) {
  let h = 2166136261;
  for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// dernière journée active avant `date` (exclue), en remontant au plus `max` jours
function lastActiveBefore(activity, date, max = 30) {
  for (let i = 1; i <= max; i++) { const d = addDays(date, -i); if ((activity.get(d) || 0) > 0) return d; }
  return null;
}
function streakEndingAt(activity, day) {
  let n = 0;
  while ((activity.get(addDays(day, -n)) || 0) > 0) n++;
  return n;
}

// u : { id, lang, notif, size, activity: Map(jour → réponses), groups: Map(group_id → joined_at ISO), logged: Set("kind|ref") }
// ctx : { now: Date, lists: [{ id, group_id, title, created_at, n, pending }], texts: [{ id, group_id, owner_id, title, created_at }] }
//   (texte personnel : owner_id renseigné, group_id nul ; notifié à son seul propriétaire)
export function planUser(u, ctx) {
  const out = [];
  const notif = u.notif || {};
  if (!notif.on) return out;
  const now = ctx.now;
  const local = localNow(now, notif.tz || DEFAULT_TZ);
  const since = notif.since ? Date.parse(notif.since) : 0;
  const sinceDay = notif.since ? localNow(new Date(since), notif.tz || DEFAULT_TZ).date : null;
  const seed = hash(u.id + local.date);

  // ── rappel quotidien
  const t = parseTime(notif.time);
  if (local.min >= t && local.min < t + DAILY_WINDOW_MIN && !u.logged.has(`daily|${local.date}`)) {
    const n = u.activity.get(local.date) || 0, goal = u.size || 15;
    let key = null, vars = {};
    if (n >= goal) key = null;
    else if (n > 0) { key = "left"; vars = { n: goal - n }; }
    else {
      const last = lastActiveBefore(u.activity, local.date);
      const k = last ? dayDiff(last, local.date) : sinceDay ? dayDiff(sinceDay, local.date) : null;
      key = k != null ? SCHEDULE[k] || null : null;
      if (key === "daily" && last) {
        const s = streakEndingAt(u.activity, last);
        if (s >= 2) { key = "streak"; vars = { days: s }; }
      }
    }
    if (key) out.push({ kind: "daily", ref: local.date, key, vars, seed, url: "./", tag: "lexoula-daily", ttl: 4 * 3600 });
  }

  // ── nouveautés de la classe (jamais la nuit)
  const awake = local.min >= QUIET.to && local.min < QUIET.from;
  if (!awake) return out;
  const fresh = (iso, gid) => {
    const c = Date.parse(iso), joined = u.groups.get(gid);
    return joined != null && c > Date.parse(joined) && c > since && now - c < FRESH_MS;
  };
  // texte retenu par la vérification automatique (administrateur seulement)
  for (const x of u.admin ? ctx.held || [] : []) {
    if (u.logged.has(`held|${x.id}`)) continue;
    out.push({ kind: "held", ref: x.id, key: "held", vars: { t: x.title }, seed, url: "./", tag: `lexoula-held-${x.id}`, ttl: 24 * 3600 });
  }
  if (notif.words !== false) {
    for (const l of ctx.lists) {
      if (!fresh(l.created_at, l.group_id) || !(l.n > 0) || l.pending > 0 || u.logged.has(`words|${l.id}`)) continue;
      out.push({ kind: "words", ref: l.id, key: "words", vars: { t: l.title, n: l.n }, seed, url: "./", tag: `lexoula-words-${l.id}`, ttl: 24 * 3600 });
    }
  }
  if (notif.texts !== false) {
    const lastAny = (u.activity.get(local.date) || 0) > 0 ? local.date : lastActiveBefore(u.activity, local.date);
    const ref = [lastAny, sinceDay].filter(Boolean).sort().pop();
    if (ref && dayDiff(ref, local.date) <= LAST_DAY) {
      const freshText = (x) => x.owner_id
        ? x.owner_id === u.id && Date.parse(x.created_at) > since && now - Date.parse(x.created_at) < FRESH_MS
        : fresh(x.created_at, x.group_id);
      const cands = ctx.texts.filter((x) => freshText(x) && !u.logged.has(`texts|${x.id}`))
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
      if (cands.length) {
        const x = cands[0];
        out.push({ kind: "texts", ref: x.id, alsoLog: cands.slice(1).map((c) => c.id), key: "text", vars: { t: x.title }, seed,
          url: `./?open=${x.id}`, tag: `lexoula-text-${x.id}`, ttl: 24 * 3600 });
      }
    }
  }
  return out;
}
