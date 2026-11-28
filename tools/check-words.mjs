// Checks every language's word list: unknown characters, malformed units,
// duplicates, and how many words each difficulty tier can draw from.
// Run: node tools/check-words.mjs  (exits 1 if a word has a problem)
import { createScript, buildWordList, poolFor } from '../js/engine.js';
import kn from '../js/lang/kn.js';
import ta from '../js/lang/ta.js';
import ur from '../js/lang/ur.js';
import en from '../js/lang/en.js';
import hi from '../js/lang/hi.js';

let problems = 0;
for (const cfg of [en, hi, kn, ta, ur]) {
  const script = createScript(cfg.script);
  const seen = new Map();
  for (const [catId, cat] of Object.entries(cfg.categories)) {
    for (const raw of cat.words) {
      const [w, gloss] = raw.split('|');
      const word = script.normalize(w);
      const units = script.segment(word);
      const bad = units.filter((u) => !script.isWellFormedUnit(u));
      if (!gloss && !cfg.noGloss) report(cfg, `${w}: missing gloss`);
      if (bad.length) {
        const cps = Array.from(word).map((c) => `${c} U+${c.codePointAt(0).toString(16).toUpperCase()} ${script.kind(c)}`);
        report(cfg, `${w}: bad unit(s) ${bad.join(', ')}\n      ${cps.join('\n      ')}`);
      }
      if (seen.has(word)) report(cfg, `${w}: duplicate (also in ${seen.get(word)})`, false);
      else seen.set(word, catId);
    }
  }
  const entries = buildWordList(cfg, script);
  const byLen = {};
  for (const e of entries) byLen[e.units.length] = (byLen[e.units.length] || 0) + 1;
  console.log(`\n${cfg.name}: ${entries.length} words. By length: ${JSON.stringify(byLen)}`);
  for (const t of cfg.tiers) {
    console.log(`  level ${t.from}+: lengths ${t.lengths.join('/')}, ${t.tries} tries, pool ${poolFor(entries, t.lengths).length}`);
  }
  if (process.argv.includes('--list')) {
    for (const e of entries) console.log(`  ${e.units.length}  ${e.units.join(' · ')}  ${e.word}  (${e.gloss})`);
  }
}

function report(cfg, msg, fatal = true) {
  if (fatal) problems++;
  console.log(`[${cfg.id}] ${fatal ? 'ERROR' : 'warn'} ${msg}`);
}

if (problems) {
  console.log(`\n${problems} problem(s) found.`);
  process.exit(1);
}
