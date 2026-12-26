// Λεξούλα — vérification des textes avant publication (décision du 26/12/2026)
//
// Utilisé par le worker (tâches « proofread ») et par le banc d'essai (.github/text-qa.mjs) : même code des deux côtés.
// Chaîne : contrôle technique (sans IA) + relecture phrase par phrase, corrections appliquées, puis nouvelle relecture
// du texte corrigé, sans dire au relecteur ce qui a changé. Un texte est validé quand une relecture complète ne trouve
// plus rien et que le contrôle technique est propre. Sinon : réécriture (une fois), puis texte retenu.

export const REVIEW_MODEL = "claude-opus-5-6";
export const REVIEW_EFFORT = "medium";
export const MAX_ROUNDS = 4; // relectures par version du texte

const TAG = /\[\[([^|\]]+)\|([^\]]+)\]\]/g;
const L = "\\p{L}\\p{M}";
export const untag = (s) => String(s ?? "").replace(TAG, "$1");
const bare = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ς/g, "σ");

// ───────────────────────────────────────────── contrôle technique
// redoublements voulus du grec courant
const REDUP = new Set(["σιγα", "καλα", "λιγο", "πρωτα", "μολισ", "καπου", "ακρη", "γυρω", "ποτε", "ισα", "χερι", "μερα", "νυχτα", "πρωι", "αργα",
  "γρηγορα", "κοντα", "πλαι", "διπλα", "μακρια", "απλα", "ωραια", "καθε", "πανω", "κατω", "αγκαλια", "ζευγαρια", "χωρια", "ενα", "δυο", "ναι", "οχι", "ελα", "πολυ", "μπροσ", "ποδι", "τοιχο", "γιαλο", "κρυφα", "ψιλα", "τελοσ", "μαζι"]);
const ARTICLES = new Set(["ο", "η", "το", "οι", "τα", "τον", "την", "τη", "του", "τησ", "των", "τουσ", "τισ"]);
const BEFORE_NOM = new Set([...ARTICLES, "μια", "μιασ", "ενα", "εναν", "ενασ", "ενοσ", "με", "σε", "απο", "για", "προσ", "χωρισ", "παρα", "στον", "στην", "στη", "στο", "στουσ", "στισ", "στα"]);

// paras : paragraphes avec balises [[forme|N]] (N quelconque) → liste de problèmes { p, type, msg, block }
export function lintText(paras, title = "") {
  const out = [];
  const add = (p, type, msg, block = true) => out.push({ p, type, msg, block });
  [title, ...paras].forEach((raw, p) => {
    if (p === 0 && !title) return;
    const s = String(raw ?? "");
    const plain = untag(s);
    if (!plain.trim()) { add(p, "empty", "empty paragraph"); return; }
    if (/[\uFFFD\u0000-\u0008\u000B-\u001F]/.test(s)) add(p, "char", `damaged character: "${around(plain, plain.search(/[\uFFFD\u0000-\u0008\u000B-\u001F]/))}"`);
    const poly = plain.search(/[\u1F00-\u1FFF]/); // accents anciens, apostrophe « ᾽ » : l'appli est en monotonique
    if (poly >= 0) add(p, "poly", `old polytonic character "${plain[poly]}" in "${around(plain, poly)}" (use the modern letter, or ' for an apostrophe)`);
    if (/\[\[|\]\]|\|/.test(plain)) add(p, "tag", `broken tag: "${around(plain, plain.search(/\[\[|\]\]|\|/))}"`);
    const glued = new RegExp(`[${L}]\\[\\[|\\]\\][${L}]`, "u").exec(s);
    if (glued) add(p, "glued", `tag stuck to a word: "${untagSafe(s.slice(Math.max(0, glued.index - 20), glued.index + 25))}"`);
    if ((plain.match(/«/g) ?? []).length !== (plain.match(/»/g) ?? []).length) add(p, "quotes", "unbalanced « »");
    if (/ {2,}| [,.;·!:](?!\.)|,,|\( | \)/.test(plain)) add(p, "space", `spacing: "${around(plain, plain.search(/ {2,}| [,.;·!:](?!\.)|,,|\( | \)/))}"`);
    const mixed = plain.match(new RegExp(`[${L}]*(?:[A-Za-z][\\u0370-\\u03FF\\u1F00-\\u1FFF]|[\\u0370-\\u03FF\\u1F00-\\u1FFF][A-Za-z])[${L}]*`, "u"));
    if (mixed) add(p, "script", `Latin and Greek letters mixed in "${mixed[0]}"`);

    // mots avec leur balise éventuelle
    const words = [];
    const scan = (txt, tag, offset) => { for (const m of txt.matchAll(new RegExp(`[${L}]+|[^\\s${L}]`, "gu"))) words.push({ w: m[0], b: bare(m[0]), tag, word: new RegExp(`^[${L}]`, "u").test(m[0]), at: offset + m.index }); };
    let last = 0, off = 0, k = 0;
    for (const m of s.matchAll(TAG)) {
      const before = s.slice(last, m.index);
      scan(before, 0, off); off += before.length;
      scan(m[1], ++k, off); off += m[1].length;
      last = m.index + m[0].length;
    }
    scan(s.slice(last), 0, off);

    // même suite de 1 à 4 mots écrite deux fois de suite, sans ponctuation entre les deux
    const seen = new Set();
    for (let i = 0; i < words.length; i++) for (let n = 4; n >= 1; n--) {
      const a = words.slice(i, i + n), b = words.slice(i + n, i + 2 * n);
      if (b.length < n || ![...a, ...b].every((x) => x.word)) continue;
      if (!a.every((x, j) => x.b === b[j].b)) continue;
      if (n === 1 && REDUP.has(a[0].b)) continue;
      if (n === 1 && a[0].w !== b[0].w && a[0].b.length <= 4) continue; // τής … της, πού … που
      if ([...a, ...b].some((x) => seen.has(x.at))) break;
      [...a, ...b].forEach((x) => seen.add(x.at));
      add(p, "double", `written twice: "${plain.slice(a[0].at, b[n - 1].at + b[n - 1].w.length)}"`);
      break;
    }
    // forme de dictionnaire laissée contre la forme fléchie : « αντανακλώ αντανακλά », « μουντός καιρός μουντό καιρό »
    const stem = (x) => x.slice(0, Math.max(4, Math.ceil(x.length * 0.6)));
    const byTag = new Map();
    words.forEach((x, i) => { if (x.tag && x.word) (byTag.get(x.tag) ?? byTag.set(x.tag, []).get(x.tag)).push(i); });
    for (const idx of byTag.values()) {
      let i0 = idx[0]; const i1 = idx.at(-1);
      if (ARTICLES.has(words[i0].b) && idx.length > 1) i0++;
      const n = i1 - i0 + 1;
      for (const j of [i1 + 1, idx[0] - n]) {
        const nb = words.slice(j, j + n);
        if (j < 0 || nb.length < n || !nb.every((x) => x.word)) continue;
        const pairs = nb.map((x, q) => [x, words[i0 + q]]).filter(([x, y]) => y.b.length >= 5 && x.b.length >= 5);
        if (pairs.length && pairs.every(([x, y]) => stem(x.b) === y.b.slice(0, stem(x.b).length) || stem(y.b) === x.b.slice(0, stem(y.b).length)) && !nb.every((x) => seen.has(x.at)))
          add(p, "lemma", `two forms of the same word side by side: "${plain.slice(Math.min(words[idx[0]].at, nb[0].at), Math.max(words[i1].at + words[i1].w.length, nb[n - 1].at + nb[n - 1].w.length))}"`);
      }
      // article au nominatif gardé après un déterminant ou une préposition : « μια η έπαυλη », « με ο μουντός καιρός »
      const f = words[idx[0]], prev = words[idx[0] - 1];
      if (idx.length > 1 && ["ο", "η", "οι"].includes(f.b) && prev?.word && BEFORE_NOM.has(prev.b)) add(p, "article", `dictionary article left in: "${prev.w} ${untagForm(words, idx)}"`);
      if (idx.length > 1 && ["το", "τα"].includes(f.b) && prev?.word && ARTICLES.has(prev.b)) add(p, "article", `dictionary article left in: "${prev.w} ${untagForm(words, idx)}"`);
    }
  });
  return out;
}
const around = (s, i) => s.slice(Math.max(0, i - 20), i + 25);
const untagSafe = (s) => s.replace(/\|[^\]]*(\]\])?/g, "$1");
const untagForm = (words, idx) => idx.map((i) => words[i].w).join(" ");

// mots accentués sur l'antépénultième suivis de μου, του, της… : second accent à vérifier (η άσκησή της), sauf si le
// petit mot est un article ou se rattache à la suite ; seul le relecteur peut trancher, on lui donne la liste
const DIPH = /ου|ού|αι|αί|ει|εί|οι|οί|υι|υί|αυ|αύ|ευ|εύ/g, ACUTE = /[άέήίόύώΐΰ]/;
export function encliticHints(paras) {
  const out = [];
  paras.forEach((raw, i) => {
    for (const m of untag(raw).matchAll(new RegExp(`([${L}]+) (μου|σου|του|της|μας|σας|τους)(?![${L}])`, "gu"))) {
      const v = [...m[1].toLowerCase().normalize("NFC").replace(DIPH, (d) => (ACUTE.test(d) ? "ά" : "α")).matchAll(/[αεηιουωάέήίόύώϊϋΐΰ]/g)].map((x) => ACUTE.test(x[0]));
      const marks = v.filter(Boolean).length, fromEnd = v.length - v.indexOf(true);
      if (marks === 1 && fromEnd === 3) out.push({ p: i + 1, w: m[0] });
    }
  });
  return out;
}

// ───────────────────────────────────────────── relecture phrase par phrase
// découpe d'un paragraphe balisé en phrases (balises jamais coupées)
export function sentences(p) {
  const hold = []; // les balises peuvent contenir un point ou des espaces
  const s = String(p).replace(TAG, (m) => { hold.push(m); return `\u0001${hold.length - 1}\u0002`; });
  // fin de phrase : ponctuation forte, guillemet fermant éventuel, espace, puis majuscule, chiffre, tiret ou guillemet
  // ouvrant (jamais avant une minuscule ou une virgule : « Πώς πάει;» τη ρώτησε)
  const parts = s.split(/(?<=[.!;…][»”")]*[.,]?)(?<!,)\s+(?=[\p{Lu}\d«“"(—–-]|\u0001\d+\u0002)/u).map((x) => x.trim()).filter(Boolean);
  return parts.map((x) => x.replace(/\u0001(\d+)\u0002/g, (_m, i) => hold[Number(i)]));
}

export const REVIEW_SYSTEM = `You are a native Greek copy editor and an experienced teacher of Modern Greek. Reading texts for adult learners reach you just before publication: learners trust every sentence as a model of correct Greek, so a mistake that gets through will be memorised. The text was drafted by a machine; it may contain several mistakes or none at all. Do not assume either.

Vocabulary from the class is tagged [[form in the text|N]], N being the number of the word in the list (dictionary forms). The drafter sometimes left the dictionary form instead of inflecting it, wrote a word twice (once plain, once tagged), or forced a word of the list into a sentence where it does not work.

Read the text once in full to follow the story. Then judge EVERY numbered sentence separately, reading it as if aloud, without the tags. A sentence fails if a careful native speaker would say it contains a mistake:
- agreement, case, gender, number; person of the verb; verb voice (active or passive) and who does what to whom;
- tense and aspect, and their consistency with the sentences around it (a story told in the past must not slip into the present for no reason);
- missing, extra, repeated or misplaced words; unfinished or broken constructions; missing article or pronoun; wrong preposition or collocation that a Greek would not use;
- accents (monotonic), the second accent before an enclitic (η αυστηρότητά του, η άσκησή της), spelling, final -ν, punctuation;
- a word used with a meaning it does not have, or a sentence that makes no sense or says the opposite of what the context requires;
- facts of the story that contradict each other: the gender of the narrator or of a character, who is speaking, who is related to whom, what has already happened.

What is NOT a mistake: style, register, a merely better word, a simple or repetitive sentence written for learners, a legitimate variant (αδελφός/αδερφός, μιλάει/μιλά, την/τη before a continuant for the pronoun, καθόντουσαν/κάθονταν), a masculine generic, a regional or colloquial form that is really used. If a careful Greek teacher would leave the sentence as it is, it passes. Changing correct Greek does harm: when you hesitate between two forms that both exist, the sentence passes.

For each sentence that fails, give one correction: the exact wrong snippet copied character for character from the text (tags included, long enough to be unique in its paragraph), and its replacement, as small as possible, which must be correct in the whole sentence. Read the corrected sentence again in full before you return it. In particular check that your correction does not change who does the action.
Tags: keep the tag with the same number around the corrected form. If the word of the list cannot be used correctly there (for example the sentence needs the active verb and the list gives the passive one), write the correct word and drop the tag. Never invent a tag or a number, and never tag a word that was not tagged.
If a whole sentence cannot be saved by a small correction, rewrite that sentence.`;

export const REVIEW_TOOL = {
  name: "save_review",
  description: "Save the verdict on every sentence and the corrections.",
  input_schema: {
    type: "object",
    properties: {
      verdicts: {
        type: "array",
        description: "one entry per numbered sentence, in order, none skipped",
        items: {
          type: "object",
          properties: { s: { type: "string", description: 'sentence number, e.g. "2.3"' }, ok: { type: "boolean" } },
          required: ["s", "ok"],
        },
      },
      corrections: {
        type: "array",
        description: "one entry per mistake; empty if every sentence passes",
        items: {
          type: "object",
          properties: {
            s: { type: "string", description: "sentence number" },
            wrong: { type: "string", description: "exact snippet as it appears in the text, tags included" },
            right: { type: "string", description: "replacement" },
            reason: { type: "string", description: "the mistake, in a few English words" },
          },
          required: ["s", "wrong", "right", "reason"],
        },
      },
    },
    required: ["verdicts", "corrections"],
  },
};

// paras : balises numérotées ; words : [{ gr, en }] (numéro = rang + 1)
export function reviewUser({ title, level, paras, words, lint }) {
  const flagged = (lint ?? []).filter((x) => x.block), hints = encliticHints(paras);
  return `Level of the class: ${level || "?"}

Word list (number. dictionary form — English meaning):
${words.map((w, i) => `${i + 1}. ${w.gr} — ${w.en}`).join("\n")}

Text (sentence numbers are not part of the text):

Title
0.1  ${title}

${paras.map((p, i) => `Paragraph ${i + 1}\n${sentences(p).map((s, j) => `${i + 1}.${j + 1}  ${s}`).join("\n")}`).join("\n\n")}${flagged.length ? `

An automatic check found these technical problems, which must all be corrected:
${flagged.map((x) => `- ${x.p ? `paragraph ${x.p}` : "title"}: ${x.msg}`).join("\n")}` : ""}${hints.length ? `

Second accent: decide for each of these whether the small word is a possessive attached to the word before it (then the second accent is missing) or an article or pronoun belonging to what follows (then it is correct):
${hints.map((x) => `- paragraph ${x.p}: ${x.w}`).join("\n")}` : ""}`;
}

const nums = (s) => [...s.matchAll(TAG)].map((m) => m[2]);
const nfc = (s) => String(s ?? "").normalize("NFC").trim();

// applique une relecture ; rend le texte corrigé, le détail et ce qui n'a pas pu l'être
export function applyReview({ title, paras }, out) {
  const next = { title, paras: paras.slice() };
  const applied = [], rejected = [];
  for (const c of Array.isArray(out?.corrections) ? out.corrections : []) {
    const p = Number(String(c.s ?? "").split(".")[0]);
    const wrong = nfc(c.wrong), right = nfc(c.right), rec = { p, wrong, right, reason: nfc(c.reason) };
    const no = (why) => rejected.push({ ...rec, why });
    if (!wrong || !right || wrong === right) { no("vide ou identique"); continue; }
    if (!(p >= 0 && p <= paras.length)) { no("paragraphe inconnu"); continue; }
    const cur = p === 0 ? next.title : next.paras[p - 1];
    const parts = cur.split(wrong);
    if (parts.length !== 2) { no(parts.length < 2 ? "introuvable" : "ambigu"); continue; }
    const had = nums(wrong), has = nums(right);
    if (has.some((n) => !had.includes(n)) || new Set(has).size !== has.length && has.length > had.length) { no("balise inventée"); continue; }
    if (/\[\[|\]\]|\|/.test(untag(right))) { no("balise cassée"); continue; }
    const val = parts.join(right);
    if (p === 0) next.title = untag(val); else next.paras[p - 1] = val;
    applied.push(rec);
  }
  const failed = (Array.isArray(out?.verdicts) ? out.verdicts : []).filter((v) => v && v.ok === false).map((v) => String(v.s));
  const expected = paras.reduce((n, p) => n + sentences(p).length, 1);
  const covered = new Set((Array.isArray(out?.verdicts) ? out.verdicts : []).map((v) => String(v?.s))).size;
  return { ...next, applied, rejected, failed, expected, covered };
}

// décision après une relecture : ok (validé), again (relire le texte corrigé), rewrite (à réécrire)
// round : 1, 2, 3… ; r : résultat de applyReview() ; lintAfter : contrôle technique du texte corrigé
export function decide(round, r, lintAfter) {
  const lintBad = lintAfter.some((x) => x.block);
  const clean = !r.applied.length && !r.rejected.length && !r.failed.length;
  if (clean && !lintBad && r.covered >= r.expected * 0.9) return "ok";
  return round >= MAX_ROUNDS ? "rewrite" : "again";
}
