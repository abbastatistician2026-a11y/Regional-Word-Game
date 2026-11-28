// Usage: python3 -m http.server 8765  (in another terminal), then: node tools/store-images.cjs play-store/images
// Needs Playwright: npm install --no-save playwright && npx playwright install chromium
// Makes Google Play listing images from the real app: feature graphic and phone screenshots.
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2];
const URL = 'http://localhost:8765/index.html';
const center = async (el) => { const b = await el.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };

function seed({ lang, theme = 'light', streak = 12 }) {
  const d = new Date();
  const today = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  const days = {};
  for (let i = 1; i <= streak; i++) days[today - i] = 'played';
  return { lang, theme, today, days, streak };
}

async function phone(b, s) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: false });
  const p = await ctx.newPage();
  await p.goto(URL);
  await p.evaluate((s) => {
    localStorage.setItem('rwg:settings', JSON.stringify({ lang: s.lang, theme: s.theme, seen: { riddle: true, guess: true, search: true, connect: true }, finished: 40, feedback: { sent: true }, remindAsked: true }));
    localStorage.setItem('rwg:streaks', JSON.stringify({ overall: { current: s.streak, best: 21, last: s.today - 1 }, freezes: 1, days: s.days, badges: [3, 7], games: { guess: { current: s.streak, best: 21, last: s.today - 1 } } }));
    for (const g of ['guess', 'search', 'connect']) localStorage.setItem(`rwg:${s.lang}:${g}:progress`, JSON.stringify({ level: { guess: 37, search: 24, connect: 18 }[g], hints: 5, used: [], badges: [10, 25], stats: { played: 41, won: 36, streak: 6, best: 11, dist: { 2: 4, 3: 12, 4: 11, 5: 6, 6: 3 } } }));
  }, s);
  await p.reload();
  await p.waitForTimeout(400);
  return { ctx, p };
}

async function caption(p, text) {
  await p.evaluate((t) => {
    const c = document.createElement('div');
    c.textContent = t;
    c.style.cssText = 'position:fixed;left:12px;right:12px;top:8px;z-index:99;pointer-events:none;padding:10px 14px;border-radius:14px;background:linear-gradient(110deg,#3b2a8a,#e8590c);color:#fff;font:700 15px system-ui;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.25)';
    document.body.appendChild(c);
  }, text);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();

  // Feature graphic 1024x500
  const fg = await b.newPage({ viewport: { width: 1024, height: 500 } });
  const logo = fs.readFileSync('icons/icon.svg', 'utf8').replace('<svg ', '<svg width="300" height="300" ');
  await fg.setContent(`<body style="margin:0;width:1024px;height:500px;overflow:hidden;font-family:system-ui;background:linear-gradient(120deg,#2a1d6e 0%,#5b1a5a 55%,#e8590c 100%);display:flex;align-items:center;gap:56px;padding:0 70px;box-sizing:border-box;color:#fff">
    <div style="flex:none;filter:drop-shadow(0 18px 30px rgba(0,0,0,.35))">${logo}</div>
    <div><div style="font-size:66px;font-weight:900;line-height:1.02;letter-spacing:-1px">Word Games<br><span style="color:#ffd166">India</span></div>
    <div style="font-size:27px;margin-top:20px;opacity:.95;line-height:1.35">Play &amp; learn words in<br><b>हिन्दी · ಕನ್ನಡ · தமிழ் · اردو · English</b></div>
    <div style="font-size:19px;margin-top:18px;opacity:.85">4 calm games · Daily riddle · Learn as you play</div></div></body>`);
  await fg.screenshot({ path: `${OUT}/feature-graphic-1024x500.png` });

  // 1. Home
  let { ctx, p } = await phone(b, seed({ lang: 'hi' }));
  await caption(p, '4 relaxing word games in 5 languages');
  await p.screenshot({ path: `${OUT}/1-home.png` });
  await ctx.close();

  // 2. Daily riddle answered (Hindi)
  ({ ctx, p } = await phone(b, seed({ lang: 'hi' })));
  await p.click('.card[data-game="riddle"]');
  await p.waitForSelector('#view-riddle:not([hidden])');
  await p.waitForTimeout(300);
  const ans = await p.evaluate(async () => {
    const E = await import('./js/engine.js'); const R = await import('./js/riddles.js');
    const cfg = (await import('./js/lang/hi.js')).default;
    return R.makeRiddle(cfg, E.buildWordList(cfg, E.createScript(cfg.script)), E.localDateKey()).answer;
  });
  await p.click(`#r-options button[data-i="${ans}"]`);
  await p.waitForTimeout(2800);
  await caption(p, 'A new riddle every day');
  await p.screenshot({ path: `${OUT}/2-daily-riddle.png` });
  await ctx.close();

  // 3. Guess the Word in progress (Kannada) with result
  ({ ctx, p } = await phone(b, seed({ lang: 'kn' })));
  await p.click('.card[data-game="guess"]');
  await p.waitForSelector('#view-guess:not([hidden])');
  await p.waitForTimeout(300);
  const g = await p.evaluate(() => JSON.parse(localStorage.getItem('rwg:kn:guess:level')));
  const type = async (w) => {
    for (const ch of Array.from(w)) {
      let k = await p.$(`#keyboard .key[data-key="${ch}"]`);
      if (!k) { await p.click('#keyboard .key[data-key="ALT"]'); k = await p.$(`#keyboard .key[data-key="${ch}"]`); }
      await k.click();
    }
    await p.click('#keyboard .key[data-key="ENTER"]');
    await p.waitForTimeout(1800);
  };
  const other = await p.evaluate(async (n) => {
    const E = await import('./js/engine.js');
    const cfg = (await import('./js/lang/kn.js')).default;
    return E.buildWordList(cfg, E.createScript(cfg.script)).filter((e) => e.units.length === n).map((e) => e.word).slice(5, 7);
  }, Array.from(g.units).length);
  for (const w of other) if (w !== g.word) await type(w);
  await caption(p, 'Colour clues for every guess');
  await p.screenshot({ path: `${OUT}/3-guess-the-word.png` });
  await type(g.word);
  await p.waitForSelector('#dlg-result[open]');
  await p.waitForTimeout(500);
  await caption(p, 'Learn the meaning and pronunciation');
  await p.screenshot({ path: `${OUT}/4-learn.png` });
  await ctx.close();

  // 5. Word search (Tamil) with some words found
  ({ ctx, p } = await phone(b, seed({ lang: 'ta' })));
  await p.click('.card[data-game="search"]');
  await p.waitForSelector('#view-search:not([hidden])');
  await p.waitForTimeout(300);
  const cells = await p.evaluate(async () => {
    const E = await import('./js/engine.js'); const Z = await import('./js/puzzles.js');
    const cfg = (await import('./js/lang/ta.js')).default;
    return Z.makeWordSearch(cfg, E.buildWordList(cfg, E.createScript(cfg.script)), 24).words.map((w) => w.cells);
  });
  const size = await p.evaluate(() => Math.sqrt(document.querySelectorAll('#s-grid .cell').length));
  for (const cs of cells.slice(0, Math.max(2, cells.length - 3))) {
    const all = await p.$$('#s-grid .cell');
    await p.mouse.move(...(await center(all[cs[0][0] * size + cs[0][1]])));
    await p.mouse.down();
    const z = cs[cs.length - 1];
    await p.mouse.move(...(await center(all[z[0] * size + z[1]])), { steps: 4 });
    await p.mouse.up();
  }
  await p.waitForTimeout(1800);
  await caption(p, 'Find hidden words, hundreds of levels');
  await p.screenshot({ path: `${OUT}/5-word-search.png` });
  await ctx.close();

  // 6. Word connect (English), dark mode
  ({ ctx, p } = await phone(b, seed({ lang: 'en', theme: 'dark' })));
  await p.click('.card[data-game="connect"]');
  await p.waitForSelector('#view-connect:not([hidden])');
  await p.waitForTimeout(300);
  const cw = await p.evaluate(async () => {
    const E = await import('./js/engine.js'); const Z = await import('./js/puzzles.js');
    const cfg = (await import('./js/lang/en.js')).default;
    return Z.makeConnect(cfg, E.buildWordList(cfg, E.createScript(cfg.script)), 18).words.map((w) => w.units);
  });
  for (const word of cw.slice(0, cw.length - 1)) {
    const letters = await p.$$('#c-wheel .wletter');
    const texts = await Promise.all(letters.map((l) => l.textContent()));
    const used = new Set(); const pts = [];
    for (const u of word) { const i = texts.findIndex((t, j) => t === u && !used.has(j)); used.add(i); pts.push(await center(letters[i])); }
    const wb = await (await p.$('#c-wheel')).boundingBox();
    const mid = [wb.x + wb.width / 2, wb.y + wb.height / 2];
    await p.mouse.move(...pts[0]); await p.mouse.down();
    for (const pt of pts.slice(1)) { await p.mouse.move(...mid, { steps: 2 }); await p.mouse.move(...pt, { steps: 2 }); }
    await p.mouse.up();
    await p.waitForTimeout(150);
  }
  await p.waitForTimeout(1800);
  await caption(p, 'Calm dark mode for evening play');
  await p.screenshot({ path: `${OUT}/6-word-connect-dark.png` });
  await ctx.close();

  // 7. Streak card dialog
  ({ ctx, p } = await phone(b, seed({ lang: 'hi' })));
  await p.click('#home-streak');
  await p.fill('#st-name', 'Priya');
  await p.waitForTimeout(400);
  await caption(p, 'Daily streaks to share with friends');
  await p.screenshot({ path: `${OUT}/7-streaks.png` });
  await ctx.close();

  await b.close();
})();
