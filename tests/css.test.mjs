import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('no two CSS animations share a name (a later one would silently replace the first)', () => {
  const css = fs.readFileSync('css/style.css', 'utf8');
  const names = [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]);
  const dupes = names.filter((n, i) => names.indexOf(n) !== i);
  assert.deepEqual(dupes, []);
});

test('every animation used is defined', () => {
  const css = fs.readFileSync('css/style.css', 'utf8');
  const defined = new Set([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]));
  const keywords = new Set(['none', 'ease', 'ease-in', 'ease-out', 'ease-in-out', 'linear', 'infinite', 'forwards', 'backwards', 'both', 'alternate', 'var']);
  for (const m of css.matchAll(/animation:\s*([^;]+);/g)) {
    const first = m[1].trim().split(/\s+/)[0];
    if (keywords.has(first) || /^[\d.]+m?s$/.test(first)) continue;
    assert.ok(defined.has(first), `animation "${first}" is not defined`);
  }
});
