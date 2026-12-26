// Λεξούλα — fonction « notify » : notifications Web Push (rappel quotidien, nouveaux mots, nouveaux textes)
// © 2026 Φοίβος Λεπέρ (Fabien Lepère). Tous droits réservés.
//
// Deux façons de l'appeler :
//  * pg_cron (public.kick_notify, toutes les 5 minutes, en-tête x-cron-secret) : calcule et envoie ce qui est dû
//    (règles dans plan.js, textes dans texts.js) ;
//  * l'appli, avec la session de l'élève : { action: "key" } rend la clé publique VAPID (créée au premier appel),
//    { action: "test" } envoie une notification de test sur les appareils de l'élève.
// Aucune clé à gérer : la paire VAPID est créée une seule fois et gardée dans la base (private.secrets).
// Abonnement refusé par le service du navigateur (404, 410) : supprimé ; autres échecs : compteur `fails`.

import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2.45.4";
import { generateVapid, sendPush } from "./webpush.js";
import { planUser } from "./plan.js";
import { msg, NOTIF_LANGS } from "./texts.js";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const TITLE = "Λεξούλα";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type Vapid = { publicKey: string; privateJwk: string };
type Sub = { endpoint: string; user_id: string; p256dh: string; auth: string; fails: number };
type Note = { kind: string; ref: string; alsoLog?: string[]; key: string; vars: Record<string, unknown>; seed: number; url: string; tag: string; ttl: number };

let vapidCache: Vapid | null = null;
async function getVapid(db: SupabaseClient): Promise<Vapid> {
  if (vapidCache) return vapidCache;
  const { data, error } = await db.rpc("notify_vapid");
  if (error) throw new Error(JSON.stringify(error));
  if (data?.publicKey && data?.privateJwk) return (vapidCache = data as Vapid);
  const fresh = await generateVapid();
  const { data: kept, error: e2 } = await db.rpc("notify_set_vapid", { p_public: fresh.publicKey, p_private: fresh.privateJwk });
  if (e2) throw new Error(JSON.stringify(e2));
  return (vapidCache = kept as Vapid);
}

const uiLang = (p: { native_lang?: string; settings?: Record<string, unknown> }) =>
  p.settings?.uiLang === "el" ? "el" : NOTIF_LANGS.includes(p.native_lang ?? "") ? p.native_lang! : "en";

async function inChunks<T>(ids: string[], q: (chunk: string[]) => PromiseLike<{ data: unknown; error: unknown }>) {
  const out: T[] = [];
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await q(ids.slice(i, i + 200));
    if (error) throw new Error(JSON.stringify(error));
    out.push(...((data as T[] | null) ?? []));
  }
  return out;
}

// envoie à tous les appareils d'un élève ; renvoie un résumé court pour le journal
async function deliver(db: SupabaseClient, vapid: Vapid, subs: Sub[], payload: Record<string, unknown>, opts: { ttl: number; urgency?: string }) {
  let ok = 0, ko = 0, gone = 0;
  const errs: string[] = [];
  for (const s of subs) {
    try {
      const r = await sendPush(s, payload, vapid, { ttl: opts.ttl, urgency: opts.urgency ?? "normal" });
      if (r.ok) { ok++; await db.from("push_subs").update({ last_ok_at: new Date().toISOString(), fails: 0 }).eq("endpoint", s.endpoint); }
      else if (r.gone) { gone++; await db.from("push_subs").delete().eq("endpoint", s.endpoint); }
      else { ko++; errs.push(`${r.status} ${r.text}`.slice(0, 120)); await db.from("push_subs").update({ fails: (s.fails || 0) + 1 }).eq("endpoint", s.endpoint); }
    } catch (e) {
      ko++; errs.push(String(e).slice(0, 120));
    }
  }
  return { ok, ko, gone, summary: `ok=${ok} ko=${ko} gone=${gone}${errs.length ? " " + errs.join(" | ") : ""}`.slice(0, 500) };
}

// ───────────────────────────── passage planifié
async function run(db: SupabaseClient) {
  const now = new Date();
  const vapid = await getVapid(db); // crée la paire de clés au tout premier passage
  const { data: subs, error } = await db.from("push_subs").select("endpoint, user_id, p256dh, auth, fails");
  if (error) throw new Error(JSON.stringify(error));
  if (!subs?.length) return { users: 0, sent: 0 };
  const byUser = new Map<string, Sub[]>();
  for (const s of subs as Sub[]) byUser.set(s.user_id, [...(byUser.get(s.user_id) ?? []), s]);

  const profiles = (await inChunks<{ id: string; role: string; native_lang: string; settings: Record<string, unknown> }>([...byUser.keys()],
    (c) => db.from("profiles").select("id, role, native_lang, settings").in("id", c)))
    .filter((p) => (p.settings?.notif as { on?: boolean } | undefined)?.on);
  if (!profiles.length) return { users: 0, sent: 0 };
  const ids = profiles.map((p) => p.id);

  const from = new Date(now.getTime() - 32 * 86400_000).toISOString().slice(0, 10);
  const activity = await inChunks<{ user_id: string; day: string; n: number }>(ids,
    (c) => db.from("activity").select("user_id, day, n").in("user_id", c).gte("day", from));
  const members = await inChunks<{ user_id: string; group_id: string; joined_at: string }>(ids,
    (c) => db.from("group_members").select("user_id, group_id, joined_at").in("user_id", c));
  const logs = await inChunks<{ user_id: string; kind: string; ref: string }>(ids,
    (c) => db.from("notif_log").select("user_id, kind, ref").in("user_id", c).gte("sent_at", new Date(now.getTime() - 25 * 86400_000).toISOString()));

  const groupIds = [...new Set(members.map((m) => m.group_id))];
  const freshFrom = new Date(now.getTime() - 3 * 86400_000).toISOString();
  const listRows = await inChunks<{ id: string; group_id: string; title: string; created_at: string }>(groupIds,
    (c) => db.from("lists").select("id, group_id, title, created_at").in("group_id", c).gte("created_at", freshFrom));
  const items = await inChunks<{ list_id: string; lexemes: { status: string } | { status: string }[] | null }>(listRows.map((l) => l.id),
    (c) => db.from("list_items").select("list_id, lexemes(status)").in("list_id", c));
  const lists = listRows.map((l) => {
    const mine = items.filter((i) => i.list_id === l.id);
    return { ...l, n: mine.length, pending: mine.filter((i) => [i.lexemes].flat().some((x) => x?.status === "pending")).length };
  });
  const texts = [
    ...await inChunks<{ id: string; group_id: string | null; owner_id: string | null; title: string; created_at: string }>(groupIds,
      (c) => db.from("texts").select("id, group_id, owner_id, title, created_at").eq("status", "ready").in("group_id", c).gte("created_at", freshFrom)),
    // textes personnels (écrits avec les mots ajoutés par l'élève)
    ...await inChunks<{ id: string; group_id: string | null; owner_id: string | null; title: string; created_at: string }>(ids,
      (c) => db.from("texts").select("id, group_id, owner_id, title, created_at").eq("status", "ready").in("owner_id", c).gte("created_at", freshFrom)),
  ];

  // textes retenus ou en échec depuis moins de 3 jours : signalés à l'admin
  const { data: held } = profiles.some((p) => p.role === "admin")
    ? await db.from("texts").select("id, title").in("status", ["held", "error"]).gte("created_at", freshFrom) : { data: [] };

  let sent = 0;
  for (const p of profiles) {
    const u = {
      id: p.id,
      admin: p.role === "admin",
      notif: p.settings.notif,
      size: Number(p.settings.size) || 15,
      activity: new Map(activity.filter((a) => a.user_id === p.id).map((a) => [a.day, a.n] as [string, number])),
      groups: new Map(members.filter((m) => m.user_id === p.id).map((m) => [m.group_id, m.joined_at] as [string, string])),
      logged: new Set(logs.filter((l) => l.user_id === p.id).map((l) => `${l.kind}|${l.ref}`)),
    };
    const lang = uiLang(p);
    for (const n of planUser(u, { now, lists, texts, held: held ?? [] }) as Note[]) {
      // réserver l'envoi d'abord : deux passages simultanés ne peuvent pas envoyer deux fois
      const { data: took, error: e } = await db.from("notif_log")
        .upsert({ user_id: p.id, kind: n.kind, ref: n.ref }, { onConflict: "user_id,kind,ref", ignoreDuplicates: true }).select("ref");
      if (e) { console.error("log", e); continue; }
      if (!took?.length) continue;
      if (n.alsoLog?.length) await db.from("notif_log").upsert(n.alsoLog.map((ref) => ({ user_id: p.id, kind: n.kind, ref, result: "skipped" })), { onConflict: "user_id,kind,ref", ignoreDuplicates: true });
      const body = msg(lang, n.key, n.vars, n.seed);
      const r = await deliver(db, vapid, byUser.get(p.id)!, { title: TITLE, body, url: n.url, tag: n.tag }, { ttl: n.ttl });
      await db.from("notif_log").update({ result: `${n.key}: ${r.summary}` }).match({ user_id: p.id, kind: n.kind, ref: n.ref });
      if (r.ok) sent++;
    }
  }
  return { users: profiles.length, sent };
}

// ───────────────────────────── appels de l'appli (session de l'élève)
async function userCall(db: SupabaseClient, req: Request) {
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: u } = await db.auth.getUser(jwt);
  if (!u?.user) return json({ error: "not signed in" }, 401);
  const body = await req.json().catch(() => ({}));
  const vapid = await getVapid(db);
  if (body.action === "key") return json({ publicKey: vapid.publicKey });
  if (body.action === "test") {
    const { data: subs } = await db.from("push_subs").select("endpoint, user_id, p256dh, auth, fails").eq("user_id", u.user.id);
    if (!subs?.length) return json({ subs: 0, ok: 0 });
    const ref = String(Math.floor(Date.now() / 15_000));
    const { data: took } = await db.from("notif_log").upsert({ user_id: u.user.id, kind: "test", ref }, { onConflict: "user_id,kind,ref", ignoreDuplicates: true }).select("ref");
    if (!took?.length) return json({ error: "too soon" }, 429);
    const { data: prof } = await db.from("profiles").select("native_lang, settings").eq("id", u.user.id).single();
    const r = await deliver(db, vapid, subs as Sub[], { title: TITLE, body: msg(uiLang(prof ?? {}), "test"), url: "./", tag: "lexoula-test" }, { ttl: 600, urgency: "high" });
    await db.from("notif_log").update({ result: r.summary }).match({ user_id: u.user.id, kind: "test", ref });
    return json({ subs: subs.length, ok: r.ok, ko: r.ko, gone: r.gone });
  }
  return json({ error: "unknown action" }, 400);
}

const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  try {
    const secret = req.headers.get("x-cron-secret");
    if (secret != null) {
      const { data: ok } = await db.rpc("worker_secret_ok", { p_secret: secret });
      if (!ok) return new Response("forbidden", { status: 403 });
      const r = await run(db);
      return json(r);
    }
    return await userCall(db, req);
  } catch (e) {
    console.error("notify", e);
    return json({ error: String(e).slice(0, 300) }, 500);
  }
});
