// Meanings in the player's own language (first language), linked through the English
// meaning every word list shares. Example: Hindi कुत्ता (dog) -> Tamil நாய் (dog).
// No extra translation data is needed; when a language has no matching word, English is kept.

const norm = (s) => String(s).toLowerCase().replace(/\s*\(.*?\)\s*/g, ' ').trim();

/** English meaning used to link languages (English words are their own meaning). */
export const linkKey = (entry, cfg) => (entry.gloss ? norm(entry.gloss) : cfg.id === 'en' ? norm(entry.word) : null);

/** Index of a language's words by English meaning (the first word wins). */
export function meaningIndex(entries, cfg) {
  const idx = new Map();
  for (const e of entries) {
    const k = linkKey(e, cfg);
    if (k && !idx.has(k)) idx.set(k, cfg.id === 'en' ? e.word.toLowerCase() : e.word);
  }
  return idx;
}

/**
 * Entries of the language being learned, with `gloss` replaced by the meaning in the player's
 * first language where one exists. The English meaning is kept as `glossEn`.
 */
export function withNativeMeanings(entries, cfg, nativeCfg, nativeEntries) {
  if (!nativeCfg || nativeCfg.id === cfg.id) return entries.map((e) => ({ ...e, glossEn: e.gloss }));
  const idx = nativeCfg.id === 'en' ? null : meaningIndex(nativeEntries, nativeCfg);
  return entries.map((e) => {
    const k = linkKey(e, cfg);
    let gloss = e.gloss;
    if (nativeCfg.id === 'en') gloss = e.gloss; // English meanings, as before
    else if (k && idx.has(k)) gloss = idx.get(k);
    return { ...e, glossEn: e.gloss, gloss, glossNative: gloss !== e.gloss };
  });
}

/** Share of words that get a meaning in the player's language (for tests and messages). */
export function coverage(entries) {
  const withMeaning = entries.filter((e) => e.gloss);
  return withMeaning.length ? withMeaning.filter((e) => e.glossNative).length / withMeaning.length : 0;
}
