// Banc d'essai de la vérification des textes (ne modifie rien dans la base).
// Rejoue la chaîne de _shared/textqa.js sur les textes tels que l'IA les avait écrits, avant la relecture du 25/12/2026
// (paragraphes d'origine repris de la migration 20261225000000), par lots (−50 %).
import fs from "node:fs";
import * as QA from "../supabase/functions/_shared/textqa.js";
const [, , inFile, outDir] = process.argv;
const cfg = JSON.parse(fs.readFileSync(new URL("./text-qa.json", import.meta.url)));
const MODEL = cfg.model || QA.REVIEW_MODEL, EFFORT = cfg.effort || QA.REVIEW_EFFORT;
const PRICE = { "claude-opus-5-6": [4, 20], "claude-opus-5-5": [4, 20], "claude-sonnet-5-6": [2, 10], "claude-sonnet-5-5": [2, 10] }[MODEL];
const H = { "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const db = JSON.parse(fs.readFileSync(inFile, "utf8"));
const mig = fs.readFileSync(new URL("../supabase/migrations/20261225000000_proofread_all_texts.sql", import.meta.url), "utf8");
const fixes = JSON.parse(mig.split("$fix$")[1]);
const before = new Map(fixes.map((f) => [f.gr, f.old]));
const lex = new Map(db.lex.map((l) => [l.id, l]));
const seen = new Set(), items = [];
for (const t of db.texts) {
  const now = t.paragraphs.map((p) => p.gr), k = now.join("\n");
  if (seen.has(k)) continue; seen.add(k);
  for (const v of cfg.variants) { // "origin" : tel qu'écrit par l'IA ; "fixed" : après ma relecture (mesure des corrections à tort)
    const paras = v === "origin" ? now.map((g) => before.get(g) ?? g) : now;
    const changed = now.map((g, i) => (before.has(g) ? i + 1 : 0)).filter(Boolean);
    if (cfg.only && !cfg.only.includes(t.id.slice(0, 8))) continue;
    if (v === "fixed" && !changed.length) continue;
    const ids = [...new Set(paras.join(" ").match(/\|([^\]]+)\]\]/g)?.map((m) => m.slice(1, -2)) ?? [])];
    const num = new Map(ids.map((id, i) => [id, i + 1]));
    const n = (s) => s.replace(/\|([^\]]+)\]\]/g, (_m, id) => `|${num.get(id)}]]`);
    items.push({ key: `${t.id.slice(0, 8)}-${v}`, id: t.id, v, title: t.title, level: t.level, changed, words: ids.map((id) => ({ gr: lex.get(id)?.gr ?? "?", en: lex.get(id)?.en ?? "" })),
      start: paras.map(n), target: now.map(n), title0: t.title, paras: paras.map(n), rounds: [], state: "again" });
  }
}
console.log(`${items.length} textes, ${MODEL}, ${EFFORT}`);
const total = { in: 0, out: 0, usd: 0, calls: 0 };

function params(it) {
  return {
    model: MODEL, max_tokens: 24000, output_config: { effort: EFFORT },
    system: [{ type: "text", text: QA.REVIEW_SYSTEM }], tools: [QA.REVIEW_TOOL], tool_choice: { type: "auto" },
    messages: [{ role: "user", content: `${QA.reviewUser({ title: it.title, level: it.level, paras: it.paras, words: it.words, lint: QA.lintText(it.paras, it.title) })}\n\nReply only by calling the tool \`save_review\` once, with the complete data. Do not write any other text.` }],
  };
}
async function batch(reqs) {
  let r = await fetch("https://api.anthropic.com/v1/messages/batches", { method: "POST", headers: H, body: JSON.stringify({ requests: reqs }) });
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 600)}`);
  let b = await r.json();
  for (let i = 0; b.processing_status !== "ended"; i++) { await sleep(15000); r = await fetch(`https://api.anthropic.com/v1/messages/batches/${b.id}`, { headers: H }); if (r.ok) b = await r.json(); if (i > 800) throw new Error("lot trop long"); }
  return (await (await fetch(b.results_url, { headers: H })).text()).split("\n").filter(Boolean).map((l) => JSON.parse(l));
}

const save = () => { fs.mkdirSync(outDir, { recursive: true }); fs.writeFileSync(`${outDir}/result.json`, JSON.stringify({ model: MODEL, effort: EFFORT, total, items }, null, 1)); };
const maxRounds = cfg.rounds || QA.MAX_ROUNDS;
for (let round = 1; round <= maxRounds; round++) {
  const todo = items.filter((x) => x.state === "again");
  if (!todo.length) break;
  const t0 = Date.now();
  const res = await batch(todo.map((x) => ({ custom_id: x.key, params: params(x) })));
  for (const r of res) {
    const it = items.find((x) => x.key === r.custom_id);
    const msg = r.result?.message;
    if (r.result?.type !== "succeeded") { it.rounds.push({ round, error: JSON.stringify(r.result).slice(0, 400) }); it.state = "error"; continue; }
    const u = msg.usage; total.calls++; total.in += u.input_tokens; total.out += u.output_tokens; total.usd += (u.input_tokens * PRICE[0] + u.output_tokens * PRICE[1]) / 2e6;
    const out = msg.content.find((c) => c.type === "tool_use")?.input;
    if (!out) { it.rounds.push({ round, error: `sans outil (${msg.stop_reason})` }); it.state = "error"; continue; }
    const a = QA.applyReview({ title: it.title, paras: it.paras }, out);
    const lint = QA.lintText(a.paras, a.title);
    it.title = a.title; it.paras = a.paras;
    it.state = QA.decide(round, a, lint);
    it.rounds.push({ round, applied: a.applied, rejected: a.rejected, failed: a.failed, covered: `${a.covered}/${a.expected}`, lint: lint.map((x) => x.msg), usage: [u.input_tokens, u.output_tokens], state: it.state });
  }
  console.log(`relecture ${round} : ${todo.length} textes, ${Math.round((Date.now() - t0) / 1000)} s, total ${total.usd.toFixed(3)} $`);
  save();
}
save();
