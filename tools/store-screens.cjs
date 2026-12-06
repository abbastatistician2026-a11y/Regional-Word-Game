// Google Play phone screenshots (1080 × 1920) from the current app, with sample progress.
// Usage: python3 -m http.server 8765   (in another terminal), then:
//        node tools/store-screens.cjs play-store/images
const { chromium } = require('playwright');
const OUT = process.argv[2] || 'play-store/images';

async function phone(b, { lang = 'ta', theme = 'light', difficulty = 'medium' } = {}) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, colorScheme: theme });
  await ctx.addInitScript(([l, d]) => {
    if (localStorage.getItem('rwg:settings')) return;
    const now = new Date();
    const t = Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
    const key = (i) => new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - i)).toISOString().slice(0, 10);
    localStorage.setItem('rwg:settings', JSON.stringify({
      consentAsked: key(20), termsAccepted: 2, toured: true, lang: l, native: 'en', difficulty: d, name: 'Meena',
      scriptKnown: { [l]: true }, seen: { riddle: true, course: true, insights: true }, finished: 40, feedback: { sent: true }, remindAsked: true, goalDays: 9,
    }));
    localStorage.setItem('rwg:tutorials', JSON.stringify({ guess: true, 'guess-practice': true, search: true, connect: true, memory: true, lantern: true }));
    const days = {}; for (let i = 1; i <= 23; i++) days[t - i] = 'played';
    localStorage.setItem('rwg:streaks', JSON.stringify({ overall: { current: 23, best: 23, last: t - 1 }, freezes: 1, days, badges: [3, 7, 14], games: { search: { current: 9, best: 12, last: t - 1 } } }));
    for (const [g, lv] of [['guess', 37], ['search', 24], ['connect', 18], ['memory', 15], ['lantern', 12]]) {
      localStorage.setItem(`rwg:${l}:${g}:progress`, JSON.stringify({ level: lv, hints: 5, completed: lv - 1, used: [], found: [], revealed: [], bonus: [] }));
    }
    localStorage.setItem(`rwg:${l}:course`, JSON.stringify({ lesson: 6, stars: [3, 3, 2, 3, 3, 2], letters: {}, v: 2 }));
    const a = { v: 1, days: {}, sessions: [], levelTimes: { guess: [96, 90, 88, 84, 80, 76, 72, 70, 66, 62], search: [125, 118, 110, 104, 98, 92, 88, 84] } };
    for (let i = 1; i <= 13; i++) if (i % 4) a.days[key(i)] = { ms: (7 + (i * 5) % 12) * 60000, sessions: 1, levels: { guess: 2, search: 1 }, answers: 8, correct: 7, newWords: 6 };
    localStorage.setItem('rwg:analytics', JSON.stringify(a));
  }, [lang, difficulty]);
  const p = await ctx.newPage();
  await p.goto('http://localhost:8765/index.html');
  await p.waitForTimeout(2800);
  // Words met, so My Progress and achievements have something to show.
  await p.evaluate(async (l) => {
    const E = await import('./js/engine.js');
    const cfg = (await import(`./js/lang/${l}.js`)).default;
    const words = E.buildWordList(cfg, E.createScript(cfg.script)).slice(0, 70).map((e) => e.word);
    localStorage.setItem(`rwg:${l}:wordbook`, JSON.stringify(words));
    const now = Date.now() / 86400000; const mem = {};
    words.forEach((w, i) => { mem[w] = { s: 2 + (i % 5) * 2, last: now - (i % 6), n: 2 + (i % 3), ok: 2 }; });
    localStorage.setItem(`rwg:${l}:memory`, JSON.stringify(mem));
  }, lang);
  await p.reload(); await p.waitForTimeout(2800);
  for (const d of await p.$$('dialog[open]')) await d.evaluate((x) => x.close());
  return { ctx, p };
}
const closeDialogs = async (p) => { for (const d of await p.$$('dialog[open]')) await d.evaluate((x) => x.close()); };

(async () => {
  const b = await chromium.launch();
  // 1. Home
  let { ctx, p } = await phone(b, { lang: 'ta' });
  await p.screenshot({ path: `${OUT}/1-home.png` });
  // 2. Level window
  await p.click('.card[data-game="search"]'); await p.waitForTimeout(500);
  await p.screenshot({ path: `${OUT}/2-levels.png` });
  await closeDialogs(p);
  // 3. Lantern Words
  await p.evaluate(() => { location.hash = 'lantern'; }); await p.waitForTimeout(900); await closeDialogs(p);
  await p.screenshot({ path: `${OUT}/3-lantern-words.png` });
  // 4. Memory Match with a few cards turned
  await p.evaluate(() => { location.hash = 'memory'; }); await p.waitForTimeout(800); await closeDialogs(p);
  await p.$$eval('#m-grid [data-id]', (els) => els.slice(0, 5).forEach((e) => e.classList.add('up')));
  await p.screenshot({ path: `${OUT}/4-memory-match.png` });
  // 5. Script Course (Hindi) with an anchor word
  await ctx.close();
  ({ ctx, p } = await phone(b, { lang: 'hi' }));
  await p.evaluate(() => { location.hash = 'course'; }); await p.waitForTimeout(800); await closeDialogs(p);
  await p.click('#co-map .co-lesson.next'); await p.waitForTimeout(500);
  for (let i = 0; i < 4 && !(await p.$('#co-step .co-anchor')); i++) { const n = await p.$('#co-step [data-next]'); if (!n) break; await n.click(); await p.waitForTimeout(400); }
  await p.screenshot({ path: `${OUT}/5-script-course.png` });
  // 6. My Progress
  await p.evaluate(() => { location.hash = 'insights'; }); await p.waitForTimeout(900); await closeDialogs(p);
  await p.screenshot({ path: `${OUT}/6-my-progress.png` });
  await ctx.close();
  // 7. Word Connect in dark mode (Kannada)
  ({ ctx, p } = await phone(b, { lang: 'kn', theme: 'dark' }));
  await p.evaluate(() => { location.hash = 'connect'; }); await p.waitForTimeout(900); await closeDialogs(p);
  await p.screenshot({ path: `${OUT}/7-word-connect-dark.png` });
  // 8. Streak and share card
  await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(500);
  await p.click('#btn-streak-chip'); await p.waitForTimeout(700);
  await p.screenshot({ path: `${OUT}/8-streak.png` });
  await ctx.close();
  await b.close();
  console.log('Saved 8 screenshots to', OUT);
})();
