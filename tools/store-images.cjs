// Makes the Google Play listing images from the real app: a feature graphic and 8 phone screenshots.
// Usage: python3 -m http.server 8765   (in another terminal), then:
//        node tools/store-images.cjs play-store/images
// Needs Playwright: npm install --no-save playwright && npx playwright install chromium
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'play-store/images';
const URL = 'http://localhost:8765/index.html';
const BRAND = 'linear-gradient(115deg,#12305c 0%,#1e4f91 55%,#5f7fa6 100%)';
const center = async (el) => { const b = await el.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };

/** A phone with some realistic progress already saved (no real person's data). */
async function phone(b, { lang, theme = 'light', streak = 12, course = 3, scriptKnown = false }) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true });
  const p = await ctx.newPage();
  await p.goto('http://localhost:8765/robots.txt');
  await p.evaluate(({ lang, theme, streak, course, scriptKnown }) => {
    const d = new Date();
    const today = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    const key = (i) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
    const days = {};
    for (let i = 1; i <= streak; i++) days[today - i] = 'played';
    localStorage.setItem('rwg:settings', JSON.stringify({ lang, theme, seen: { riddle: true, guess: true, search: true, connect: true, course: true, insights: true }, finished: 40, feedback: { sent: true }, remindAsked: true, scriptKnown: scriptKnown ? { [lang]: true } : {} }));
    localStorage.setItem('rwg:streaks', JSON.stringify({ overall: { current: streak, best: 21, last: today - 1 }, freezes: 1, days, badges: [3, 7], games: { guess: { current: streak, best: 21, last: today - 1 } } }));
    for (const g of ['guess', 'search', 'connect']) localStorage.setItem(`rwg:${lang}:${g}:progress`, JSON.stringify({ level: { guess: 37, search: 24, connect: 18 }[g], hints: 5, used: [], badges: [10, 25], stats: { played: 41, won: 36, streak: 6, best: 11, dist: { 2: 4, 3: 12, 4: 11, 5: 6, 6: 3 } } }));
    localStorage.setItem(`rwg:${lang}:course`, JSON.stringify({ lesson: course, stars: [3, 3, 2], letters: {}, started: key(5) }));
    const a = { v: 1, days: {}, sessions: [], levelTimes: {} };
    for (let i = 1; i <= 13; i++) {
      if (i % 4 === 0) continue;
      a.days[key(i)] = { ms: (7 + (i * 5) % 12) * 60000, sessions: 1 + (i % 2), levels: { guess: 2, search: 1 }, answers: 8, correct: 7, newWords: 5 + (i % 4) };
    }
    a.levelTimes = { guess: [96, 90, 92, 84, 80, 78, 72, 70, 66, 63, 60, 58], search: [125, 118, 116, 104, 100, 96, 91, 88] };
    a.sessions = [{ ms: 540000, levels: 3 }, { ms: 420000, levels: 2 }, { ms: 780000, levels: 4 }, { ms: 360000, levels: 2 }];
    localStorage.setItem('rwg:analytics', JSON.stringify(a));
  }, { lang, theme, streak, course, scriptKnown });
  await p.goto(URL);
  // Fill the memory model with the first 60 real words of the language.
  await p.evaluate(async (lang) => {
    const E = await import('./js/engine.js');
    const cfg = (await import(`./js/lang/${lang}.js`)).default;
    const words = E.buildWordList(cfg, E.createScript(cfg.script)).slice(0, 60).map((e) => e.word);
    const t = Date.now() / 86400000;
    const mem = {};
    words.forEach((w, i) => { mem[w] = { s: 1 + (i % 12), last: t - (i % 7), n: 2 + (i % 3), ok: 2 }; });
    localStorage.setItem(`rwg:${lang}:memory`, JSON.stringify(mem));
    localStorage.setItem(`rwg:${lang}:wordbook`, JSON.stringify(words));
  }, lang);
  await p.reload();
  await p.waitForTimeout(500);
  return { ctx, p };
}

async function caption(p, text) {
  await p.evaluate(({ t, bg }) => {
    const c = document.createElement('div');
    c.textContent = t;
    c.style.cssText = `position:fixed;left:12px;right:12px;top:8px;z-index:99;pointer-events:none;padding:10px 14px;border-radius:14px;background:${bg};color:#fff;font:700 15px system-ui;text-align:center;box-shadow:0 6px 20px rgba(18,48,92,.3)`;
    document.body.appendChild(c);
  }, { t: text, bg: BRAND });
}

async function open(p, game) {
  await p.click(`.card[data-game="${game}"]`);
  await p.waitForSelector(`#view-${game}:not([hidden])`);
  await p.waitForTimeout(400);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();

  // Feature graphic 1024 x 500
  const fg = await b.newPage({ viewport: { width: 1024, height: 500 } });
  const logo = fs.readFileSync('icons/icon.svg', 'utf8').replace('<svg ', '<svg width="300" height="300" ');
  await fg.setContent(`<body style="margin:0;width:1024px;height:500px;overflow:hidden;font-family:system-ui;background:linear-gradient(120deg,#0c2246 0%,#1e4f91 60%,#8ea3bf 100%);display:flex;align-items:center;gap:56px;padding:0 70px;box-sizing:border-box;color:#fff">
    <div style="flex:none;filter:drop-shadow(0 18px 30px rgba(0,0,0,.35))">${logo}</div>
    <div><div style="font-size:64px;font-weight:900;line-height:1.02;letter-spacing:-1px">Word Games<br><span style="color:#cfe2ff">India</span></div>
    <div style="font-size:27px;margin-top:20px;opacity:.95;line-height:1.35">Learn to read &amp; play in<br><b>தமிழ் · हिन्दी · ಕನ್ನಡ · اردو · English</b></div>
    <div style="font-size:19px;margin-top:18px;opacity:.85">Script course · Word games · Progress charts</div></div></body>`);
  await fg.screenshot({ path: `${OUT}/feature-graphic-1024x500.png` });

  // 1. Home (Tamil)
  let { ctx, p } = await phone(b, { lang: 'ta' });
  await caption(p, 'Learn Tamil, Hindi, Kannada & Urdu by playing');
  await p.screenshot({ path: `${OUT}/1-home.png` });
  await ctx.close();

  // 2. Script course: pop the letter (Tamil, lesson 4)
  ({ ctx, p } = await phone(b, { lang: 'ta' }));
  await open(p, 'course');
  await p.click('.co-lesson[data-lesson="3"]');
  for (let i = 0; i < 12 && await p.$('#co-step [data-next]'); i++) await p.click('#co-step [data-next]');
  await p.waitForTimeout(500);
  await caption(p, 'Never read the script? Start from zero');
  await p.screenshot({ path: `${OUT}/2-script-course.png` });
  await ctx.close();

  // 3. My Progress summary, 4. What-if planner
  ({ ctx, p } = await phone(b, { lang: 'hi', scriptKnown: true, course: 10 }));
  await open(p, 'insights');
  await caption(p, 'See your progress in simple words');
  await p.screenshot({ path: `${OUT}/3-my-progress.png` });
  await p.evaluate(() => document.querySelector('#in-time').closest('.in-panel').scrollIntoView({ block: 'start' }));
  await p.evaluate(() => document.querySelector('.in-wrap').scrollBy(0, -50));
  await caption(p, 'Real playing time and speed');
  await p.screenshot({ path: `${OUT}/4-charts.png` });
  await p.evaluate(() => document.querySelector('#in-sim').scrollIntoView({ block: 'center' }));
  await caption(p, '“What if” planner with likely ranges');
  await p.screenshot({ path: `${OUT}/5-what-if.png` });
  await ctx.close();

  // 6. Guess the Word result with meaning and pronunciation (Kannada)
  ({ ctx, p } = await phone(b, { lang: 'kn', scriptKnown: true, course: 10 }));
  await open(p, 'guess');
  const g = await p.evaluate(() => JSON.parse(localStorage.getItem('rwg:kn:guess:level')));
  for (const ch of Array.from(g.word)) {
    let k = await p.$(`#keyboard .key[data-key="${ch}"]`);
    if (!k) { await p.click('#keyboard .key[data-key="ALT"]'); k = await p.$(`#keyboard .key[data-key="${ch}"]`); }
    await k.click();
  }
  await p.click('#keyboard .key[data-key="ENTER"]');
  await p.waitForSelector('#dlg-result[open]');
  await p.waitForTimeout(600);
  await caption(p, 'Every word with meaning and pronunciation');
  await p.screenshot({ path: `${OUT}/6-learn-words.png` });
  await ctx.close();

  // 7. Word search (Tamil)
  ({ ctx, p } = await phone(b, { lang: 'ta', scriptKnown: true, course: 9 }));
  await open(p, 'search');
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
  await caption(p, 'Calm puzzles, hundreds of levels');
  await p.screenshot({ path: `${OUT}/7-word-search.png` });
  await ctx.close();

  // 8. Word connect (English), dark mode
  ({ ctx, p } = await phone(b, { lang: 'en', theme: 'dark' }));
  await open(p, 'connect');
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
  await caption(p, 'Relaxing dark mode for evenings');
  await p.screenshot({ path: `${OUT}/8-word-connect-dark.png` });
  await ctx.close();
  await b.close();
})();
