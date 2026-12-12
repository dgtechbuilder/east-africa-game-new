// Headless playtest: loads index.html in jsdom with a no-op canvas, then drives the
// game through the guided Day 1, the Skip button and a short run of every mode.
// Checks game logic and UI wiring, not how things look.
// `node tests/playtest.test.js sw` runs the same playtest in Kiswahili and also checks that every
// text the game asked for has a translation and that no {placeholder} is left unfilled on screen.
'use strict';
const LANG = process.argv[2] === 'sw' ? 'sw' : 'en';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const p = decodeURIComponent(req.url.split('?')[0]);
      const file = path.join(ROOT, p === '/' ? 'index.html' : p);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve(srv));
  });
}
const errors = [];
const vc = new VirtualConsole();
vc.on('error', (...a) => errors.push(a.map(String).join(' ')));
vc.on('jsdomError', (e) => errors.push('jsdomError ' + (e.stack || e.message)));
function fakeCtx(canvas) {
  const grad = { addColorStop() {} };
  const target = { canvas, measureText: (t) => ({ width: String(t).length * 7 }), createRadialGradient: () => grad, createLinearGradient: () => grad, createPattern: () => ({}), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), isPointInPath: () => false };
  return new Proxy(target, { get(t, k) { if (k in t) return t[k]; return typeof k === 'string' && /^[a-z]/.test(k) && !['fillStyle','strokeStyle','font','lineWidth','globalAlpha','globalCompositeOperation','textAlign','textBaseline','lineCap','lineJoin','shadowColor','shadowBlur','filter','imageSmoothingEnabled'].includes(k) ? () => {} : t[k]; }, set(t, k, v) { t[k] = v; return true; } });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await serve();
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const dom = await JSDOM.fromURL(url, { runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) { w.localStorage.setItem('mwananchi_lang_v1', LANG); w.HTMLCanvasElement.prototype.getContext = function () { return this._c || (this._c = fakeCtx(this)); }; w.HTMLCanvasElement.prototype.toDataURL = () => ''; w.AudioContext = undefined; w.webkitAudioContext = undefined; w.matchMedia = () => ({ matches: false, addListener() {}, addEventListener() {} }); } });
  const w = dom.window;
  await sleep(2500);
  const G = w.G, $ = (s) => w.document.querySelector(s);
  const check = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + (LANG === 'sw' ? '[sw] ' : '') + msg); if (!cond) process.exitCode = 1; };
  const holesLeft = []; // text on screen that still shows a {placeholder}
  const scan = () => { const t = w.document.body.textContent; const m = t.match(/\{[a-zA-Z]+\}/g); if (m) holesLeft.push(...m); };

  // ---------- language ----------
  check(G.lang === LANG, 'game starts in ' + (LANG === 'sw' ? 'Kiswahili' : 'English'));
  const langBtn = w.document.querySelector('[data-lang]');
  check(!!langBtn && langBtn.textContent.includes(LANG === 'sw' ? 'English' : 'Kiswahili'), 'title screen offers the other language');
  if (LANG === 'sw') {
    check(G.COUNTRY === 'Jamhuri ya Mzalendia', 'country name is in Kiswahili');
    check(G.MEMOS.every((m) => G.SW[m.title] === undefined), 'every memo title was swapped to Kiswahili at boot');
    check(w.document.documentElement.lang === 'sw' && w.document.title !== 'Mwananchi: Brawl for the Republic', 'page language and title are Kiswahili');
    check(w.document.querySelector('.hud-bl').textContent.includes('ngumi'), 'HUD controls line is in Kiswahili');
  }
  const step = (sec) => { for (let i = 0; i < sec * 30; i++) { if (!G.UI.modalOpen) G.Game.update(1 / 30); G.Game.render(G.__ctx, 1280, 720, i * 33); G.UI.updateHUD(1 / 30); } };
  G.__ctx = w.document.getElementById('game').getContext('2d');
  const click = (sel, root) => { const el = (root || w.document).querySelector(sel); if (!el) throw new Error('missing ' + sel); el.click(); };
  const modal = () => G.UI.stack[G.UI.stack.length - 1];

  // ---------- title screen: install link ----------
  check(!!G.pwa, 'install and offline helper loaded');
  const inst = w.document.querySelector('.install-link');
  check(inst && inst.classList.contains('hidden'), 'install link stays hidden when the browser offers no install');
  const fakePrompt = new w.Event('beforeinstallprompt'); let prompted = false;
  fakePrompt.prompt = () => { prompted = true; }; fakePrompt.userChoice = Promise.resolve({ outcome: 'accepted' });
  w.dispatchEvent(fakePrompt);
  check(!inst.classList.contains('hidden'), 'install link appears once the browser offers install');
  w.document.querySelector('[data-install]').click();
  check(prompted, 'tapping Install opens the browser install prompt');

  // ---------- campaign with the guide ----------
  w.localStorage.clear();
  G.UI.closeAll(); G.Game.newSession('campaign', G.UI.avatar);
  await sleep(100);
  const tut = modal().querySelector('[data-tut]');
  check(tut && tut.checked, 'intro shows the guide toggle, ticked for a new player');
  click('[data-go]', modal());
  await sleep(100);
  while (G.UI.modalOpen) { const m = modal(); const b = m.querySelector('[data-i]') || m.querySelector('[data-go]'); if (!b) break; b.click(); await sleep(50); }
  const S = G.S;
  check(S.tut && S.tut.i === 0, 'guide starts on step 1 (move)');
  check($('#coach') && !$('#coach').classList.contains('hidden'), 'coach card visible');
  step(8);
  check(S.time === 0, 'clock held while learning to move (S.time=' + S.time + ')');
  check(S.events.every((e) => e.state === 'pending'), 'no fight starts while clock is held');
  S.player.x += 2; step(0.2);
  check(S.tut.i === 1, 'moving advances to the Ministry step');
  step(1);
  G.UI.openPanel('ministry');
  check(S.tut.i === 2, 'opening the Ministry advances to the budget step');
  check(!!modal().querySelector('.coach-in-panel'), 'budget panel shows the coach note');
  check((LANG === 'sw' ? /Marupurupu ya Wabunge yanachukua <b>\d+%<\/b>/ : /Perks take <b>\d+%<\/b>/).test(modal().querySelector('.coach-in-panel').innerHTML), 'note quotes the live perks share');
  const sl = modal().querySelector('#m-budget input[data-k="perks"]');
  sl.value = 6; sl.dispatchEvent(new w.Event('input'));
  check(S.tut.budgetMoved, 'moving a slider is noticed');
  check(/✅/.test(modal().querySelector('.coach-in-panel').innerHTML), 'note updates after the slider moves');
  check(!!modal().querySelector('#m-nums') && (LANG === 'sw' ? /kwam/i : /stall/i).test(modal().innerHTML) === (G.Sim.stall(S.nation) > 0), 'stall row only shows when MPs are stalling');
  click('[data-close]', modal());
  step(0.2);
  check(S.tut.i === 3, 'closing the panel moves to the fight step');
  const raid = S.events.find((e) => e.type === 'raid');
  step(1);
  check(raid.state === 'active', 'raid starts right away on the fight step');
  check(S.time >= raid.startAt, 'clock runs again on the fight step');
  G.Game.completeEvent ? G.Game.completeEvent(raid) : (raid.state = 'done');
  if (raid.state !== 'done') raid.state = 'done';
  step(0.3);
  check(S.tut.i === 4, 'clearing the raid moves to the bus stage step');
  const rec = S.events.find((e) => e.type === 'recruit');
  step(1);
  check(rec.state === 'active', 'recruiters show up right away on the bus stage step');
  rec.state = 'done'; step(0.3);
  check(S.tut.i === 5, 'bus stage done moves to the sleep step');
  step(2);
  G.UI.openPanel('home');
  click('[data-sleep]', modal());
  check(S.tut.finished && !S.tut.skipped, 'sleeping finishes the guide');
  check($('#coach').classList.contains('hidden'), 'coach card hides');
  check(w.localStorage.getItem('mwananchi_tutorial_done_v1') === '1', 'guide is remembered as seen');
  await sleep(1500);
  const rip = modal();
  check(rip && rip.innerHTML.includes(LANG === 'sw' ? 'Ripoti ya Mawimbi' : 'Ripple Report') && !!rip.querySelector('.coach-in-panel'), 'Ripple Report shows the how-to-read note on night 1');
  click('[data-go]', rip); await sleep(200);
  while (G.UI.modalOpen) { const m = modal(); const b = m.querySelector('[data-i]') || m.querySelector('[data-go]'); if (!b) break; b.click(); await sleep(50); }
  check(S.day === 2 && S.tut.finished, 'day 2 starts with no guide');
  step(3);

  // ---------- second campaign: toggle off by default; skip works ----------
  G.UI.closeAll(); G.Game.newSession('campaign', G.UI.avatar); await sleep(100);
  check(!modal().querySelector('[data-tut]').checked, 'returning player gets the toggle unticked');
  modal().querySelector('[data-tut]').checked = true;
  click('[data-go]', modal()); await sleep(100);
  while (G.UI.modalOpen) { const m = modal(); const b = m.querySelector('[data-i]') || m.querySelector('[data-go]'); if (!b) break; b.click(); await sleep(50); }
  check(G.S.tut && !G.S.tut.finished, 'guide can be turned back on');
  click('.coach-skip');
  check(G.S.tut.finished && G.S.tut.skipped, 'Skip ends the guide');
  step(6);
  check(G.S.time > 5, 'clock runs after skipping');

  // ---------- smoke test every mode ----------
  for (const mode of ['campaign', 'defence', 'boss', 'rescue', 'sandbox']) {
    try {
      G.UI.closeAll(); G.Game.newSession(mode, G.UI.avatar); await sleep(80);
      let guard = 0;
      while (G.UI.modalOpen && guard++ < 10) { const m = modal(); const b = m.querySelector('[data-tut]'); if (b) b.checked = false; const g = m.querySelector('[data-i]') || m.querySelector('[data-go]'); if (!g) break; g.click(); await sleep(50); }
      step(20); scan();
      check(true, 'mode ' + mode + ' runs 20s');
    } catch (e) { check(false, 'mode ' + mode + ': ' + e.message); }
  }
  // ---------- lighting looks: the pause menu row, saving, and a few seconds of play in each ----------
  try {
    G.UI.closeAll(); G.Game.newSession('defence', G.UI.avatar); await sleep(80);
    let guard = 0;
    while (G.UI.modalOpen && guard++ < 10) { const m = modal(); const g = m.querySelector('[data-i]') || m.querySelector('[data-go]'); if (!g) break; g.click(); await sleep(50); }
    check(G.Lighting && G.Lighting.getLighting() === 'key', 'lighting starts on Key light');
    G.UI.showPause();
    const btn = modal().querySelector('[data-light]');
    check(btn && btn.textContent === G.L('Lighting: {look}', { look: G.L('Key light') }), 'pause menu shows a Lighting row (' + (btn && btn.textContent) + ')');
    const seen = [];
    for (let i = 0; i < 4; i++) {
      btn.click();
      seen.push(G.Lighting.getLighting() + '=' + btn.textContent);
      check(w.localStorage.getItem('mwananchi_lighting') === G.Lighting.getLighting(), 'look ' + G.Lighting.getLighting() + ' is saved');
      step(1);
    }
    check(seen.join(',') === [['rim', 'Fill + rim'], ['glow', 'Glow + fog'], ['flat', 'Flat'], ['key', 'Key light']].map(([id, l]) => id + '=' + G.L('Lighting: {look}', { look: G.L(l) })).join(','), 'the Lighting row cycles Fill + rim, Glow + fog, Flat, Key light (' + seen.join(',') + ')');
    G.UI.closeAll();
    for (const id of ['flat', 'rim', 'glow']) { G.Lighting.setLighting(id); step(4); check(true, 'Linda Mtaa plays 4s in ' + G.Lighting.label(id)); }
    G.Lighting.setLighting('key');
  } catch (e) { check(false, 'lighting looks: ' + (e.stack || e.message)); }
  // ---------- every building panel, the notebook, help and pause menu ----------
  G.UI.closeAll(); G.Game.newSession('campaign', G.UI.avatar); await sleep(80);
  while (G.UI.modalOpen) { const m = modal(); const t = m.querySelector('[data-tut]'); if (t) t.checked = false; const g = m.querySelector('[data-i]') || m.querySelector('[data-go]'); if (!g) break; g.click(); await sleep(50); }
  for (const id of ['ministry', 'hospital', 'school', 'home', 'agency', 'market']) {
    try { G.UI.closeAll(); await sleep(20); G.UI.openPanel(id); scan(); check(G.UI.modalOpen, 'panel ' + id + ' opens'); }
    catch (e) { check(false, 'panel ' + id + ': ' + e.message); }
  }
  for (const [name, fn] of [['notebook', () => G.UI.showCodex()], ['pause menu', () => G.UI.showPause()]]) {
    try { G.UI.closeAll(); await sleep(20); fn(); scan(); check(G.UI.modalOpen, name + ' opens'); }
    catch (e) { check(false, name + ': ' + e.message); }
  }
  check(holesLeft.length === 0, 'no unfilled {placeholder} on screen' + (holesLeft.length ? ': ' + [...new Set(holesLeft)].join(' ') : ''));
  if (LANG === 'sw') {
    const miss = [...G.i18nMissing];
    check(miss.length === 0, 'every text shown has a Kiswahili translation' + (miss.length ? ' (' + miss.length + ' missing): ' + miss.slice(0, 8).map((x) => JSON.stringify(x)).join(' | ') : ''));
  }
  check(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  w.close(); srv.close(); process.exit();
})().catch((e) => { console.log('FAIL harness ' + (e.stack || e)); process.exit(1); });
