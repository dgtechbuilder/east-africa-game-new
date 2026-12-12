// Checks for the lighting looks (js/lighting.js), with no browser: the four looks in order,
// saving and restoring the choice, falling back to Key light, the face shading each look gives
// the box renderer, re-baking the ground shadows only when the look changes, and drawing every
// look (glows, fog, rim) into a recording fake canvas without errors.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');

let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failed++; };

// a 2D context that accepts everything and records what was drawn
function fakeCtx(log) {
  const grad = { addColorStop() {} };
  const t = {
    globalAlpha: 1, fillStyle: '#000', strokeStyle: '#000', filter: 'none', lineWidth: 1,
    createRadialGradient: () => grad, createLinearGradient: () => grad, createPattern: () => ({}),
    measureText: (s) => ({ width: String(s).length * 7 }),
    fill() { log.push(['fill', t.fillStyle, t.globalAlpha]); },
    stroke() { log.push(['stroke', t.strokeStyle, t.globalAlpha]); },
    drawImage(img) { log.push(['drawImage', img && img.isCanvas ? 'canvas' : 'img', t.globalAlpha, t.globalCompositeOperation]); },
    fillRect() { log.push(['fillRect', t.fillStyle, t.globalAlpha]); },
  };
  return new Proxy(t, { get(o, k) { if (k in o) return o[k]; return typeof k === 'string' ? () => {} : undefined; }, set(o, k, v) { o[k] = v; return true; } });
}
function fakeCanvas(log) { const c = { isCanvas: true, width: 0, height: 0, getContext: () => c._ctx || (c._ctx = fakeCtx(log)) }; return c; }

function boot(stored, opts) {
  opts = opts || {};
  const store = new Map();
  if (stored !== undefined) store.set('mwananchi_lighting', stored);
  const log = [];
  const localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const body = { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
  const made = { canvases: 0 };
  const document = { body, createElement: () => { made.canvases++; return fakeCanvas(log); } };
  const ctx = { console, Math, localStorage, document, navigator: opts.navigator || {}, location: { search: '' }, addEventListener() {}, devicePixelRatio: 1 };
  ctx.window = ctx;
  vm.createContext(ctx);
  const files = ['i18n.js', 'engine.js', 'lighting.js'].concat(opts.world ? ['world.js'] : []);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), ctx, { filename: f });
  return { G: ctx.G, store, log, body, made };
}

// ---------- the four looks ----------
{
  const { G } = boot();
  const L = G.Lighting;
  check(!!L, 'G.Lighting is defined');
  check(JSON.stringify(L.LOOKS.map((l) => l.id)) === JSON.stringify(['flat', 'key', 'rim', 'glow']), 'looks are flat, key, rim, glow in that order');
  check(JSON.stringify(L.LOOKS.map((l) => l.label)) === JSON.stringify(['Flat', 'Key light', 'Fill + rim', 'Glow + fog']), 'labels are Flat, Key light, Fill + rim, Glow + fog');
  check(L.LOOKS.every((l) => typeof l.ambient === 'number' && l.key && 'intensity' in l.key && 'dir' in l.key && 'fill' in l && 'rim' in l && l.glow && 'strength' in l.glow && 'fog' in l), 'every look has ambient, key, fill, rim, glow and fog');
  check(typeof L.getLighting === 'function' && typeof L.setLighting === 'function' && typeof L.apply === 'function', 'module exports getLighting, setLighting and apply');
  check(L.getLighting() === 'key', 'with nothing saved the default is Key light');
}

// ---------- saving and restoring ----------
for (const id of ['flat', 'key', 'rim', 'glow']) {
  const a = boot();
  a.G.Lighting.setLighting(id);
  check(a.store.get('mwananchi_lighting') === id, 'setLighting("' + id + '") saves under mwananchi_lighting');
  const b = boot(a.store.get('mwananchi_lighting'));
  check(b.G.Lighting.getLighting() === id, 'a fresh load restores "' + id + '"');
  check(b.body.attrs['data-lighting'] === id, 'the page is tagged data-lighting="' + id + '" for the CSS vignette');
}
check(boot('disco').G.Lighting.getLighting() === 'key', 'an unknown saved value falls back to Key light');
check(boot('').G.Lighting.getLighting() === 'key', 'an empty saved value falls back to Key light');
{
  const a = boot('rim');
  check(a.G.Lighting.setLighting('nope') === 'key' && a.store.get('mwananchi_lighting') === 'key', 'setLighting with an unknown id picks Key light');
  const seen = [];
  for (let i = 0; i < 4; i++) seen.push(a.G.Lighting.cycle());
  check(seen.join(',') === 'rim,glow,flat,key', 'cycling steps through the looks in order and wraps (' + seen.join(',') + ')');
}

// ---------- face shading in the box renderer ----------
function faceFills(G, opts) {
  const log = [];
  const ctx = fakeCtx(log);
  G.view.zoom = 1; G.view.cx = 400; G.view.cy = 300;
  G.drawBox(ctx, G.M.id(), [5, 5, 0.5], [0.5, 0.5, 0.5], '#808080', opts || {});
  return log;
}
{
  const { G } = boot();
  const L = G.Lighting;
  // the Key look must shade exactly like the game did before the looks were added
  L.setLighting('key');
  const keyFills = faceFills(G).filter((e) => e[0] === 'fill').map((e) => e[1]);
  const LL = Math.hypot(0.3, 0.6, 1);
  const old = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((n) => G.shade('#808080', 0.56 + 0.44 * Math.max(0, (n[0] * 0.3 + n[1] * 0.6 + n[2]) / LL)));
  check(keyFills.length === 3 && old.every((c) => keyFills.includes(c)), 'Key light shades faces exactly as before (' + keyFills.join(' ') + ')');
  const keyChar = faceFills(G, { contrast: true }).filter((e) => e[0] === 'fill').map((e) => e[1]);
  const oldChar = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((n) => G.shade('#808080', 0.48 + 0.58 * Math.max(0, (n[0] * 0.3 + n[1] * 0.6 + n[2]) / LL)));
  check(oldChar.every((c) => keyChar.includes(c)), 'Key light shades characters exactly as before');

  L.setLighting('flat');
  const flatFills = new Set(faceFills(G).filter((e) => e[0] === 'fill').map((e) => e[1]));
  check(flatFills.size === 1, 'Flat gives every face the same brightness');
  const strokes = (o) => faceFills(G, o).filter((e) => e[0] === 'stroke').length;
  check(strokes({ bevel: true }) === strokes({}), 'Flat draws no catch-light bevel');
  L.setLighting('key');
  check(strokes({ bevel: true }) === strokes({}) + 1, 'Key light keeps the catch-light bevel');

  L.setLighting('rim');
  const rimLog = faceFills(G);
  const rimStrokes = rimLog.filter((e) => e[0] === 'stroke' && /^rgba\(255,231,176,/.test(e[1]));
  check(rimStrokes.length >= 2, 'Fill + rim strokes a warm rim along the back edges (' + rimStrokes.length + ' edges)');
  check(faceFills(G, { rimMask: 0 }).every((e) => !(e[0] === 'stroke' && /^rgba\(255,231,176,/.test(e[1]))), 'rimMask 0 turns the rim off for inner building columns');
  const rimF = rimLog.filter((e) => e[0] === 'fill').map((e) => +e[1].match(/rgb\((\d+)/)[1]);
  const keyF = keyFills.map((c) => +c.match(/rgb\((\d+)/)[1]);
  check(Math.min(...rimF) > Math.min(...keyF), 'Fill + rim lifts the darkest face (fill light): ' + Math.min(...rimF) + ' > ' + Math.min(...keyF));

  L.setLighting('glow');
  check(faceFills(G).filter((e) => e[0] === 'fill').map((e) => e[1]).join() === keyFills.join(), 'Glow + fog keeps the Key light face shading');
}

// ---------- the ground bake and every look drawn ----------
{
  const { G, log, made } = boot(undefined, { world: true });
  const L = G.Lighting, W = G.World;
  L.setLighting('key');
  W.build();
  let bakes = 0;
  const real = W.renderFloor;
  W.renderFloor = function () { bakes++; return real.apply(this, arguments); };
  const shadowLayers = () => { log.length = 0; real.call(W); return log.filter((e) => e[0] === 'drawImage' && e[1] === 'canvas').map((e) => e[2]); };
  check(JSON.stringify(shadowLayers()) === JSON.stringify([0.3, 0.28]), 'Key light bakes sun shadows at 0.3 and wall occlusion at 0.28, as before');
  L.setLighting('key');
  check(bakes === 0, 'choosing the same look again does not re-bake the ground');
  L.setLighting('glow');
  check(bakes === 0, 'Glow + fog reuses the Key light ground (no re-bake)');
  L.setLighting('flat');
  check(bakes === 1, 'switching to Flat re-bakes the ground once');
  check(shadowLayers().length === 0, 'Flat bakes no ground shadows');
  L.setLighting('rim');
  check(bakes === 2, 'switching to Fill + rim re-bakes the ground once');
  const rimLayers = shadowLayers();
  check(rimLayers.length === 2 && rimLayers[0] < 0.3 && rimLayers[1] < 0.28, 'Fill + rim bakes softer ground shadows (' + rimLayers.join(', ') + ')');

  // draw a frame's worth of town, characters' shadows, glows and fog in every look
  G.view.zoom = 1; G.view.cx = 640; G.view.cy = 360; G.view.ox = 0; G.view.oy = 400;
  G.FX = { parts: [{ x: 10, y: 10, z: 1, life: 0.5, size: 4, col: '#ffffff', glow: true }, { x: 10, y: 10, z: 0.05, life: 0.3, size: 3, col: '#d8b98a' }] };
  const S = { night: 0.5, nation: { roadQuality: 80 }, pickups: [{ kind: 'coin', x: 12, y: 12, z: 0.3, life: 10 }], def: { bldgs: [{ fire: 0.6, ruined: false, ht: 3, flames: [[5, 5, 1], [6, 5, 2], [5, 6, 3]] }] } };
  const chars = [{ x: 8, y: 8, flash: 0.1, look: { scale: 1 } }, { x: 9, y: 9, type: 'arsonist', yaw: 0, look: { scale: 1 } }];
  for (const id of ['flat', 'key', 'rim', 'glow']) {
    L.setLighting(id);
    const out = [];
    const ctx = fakeCtx(out);
    let err = null;
    try {
      const list = [];
      W.collectDrawables(list, { x: 16, y: 16 }, 1.5);
      list.sort((a, b) => a.k - b.k).forEach((d) => d.f(ctx));
      W.drawFloor(ctx);
      if (L.cur.fog) L.drawFog(ctx, 1280, 720, S.night);
      if (L.cur.glow.strength) L.drawGlows(ctx, S, chars);
    } catch (e) { err = e; }
    check(!err, 'the town draws in ' + L.label(id) + (err ? ': ' + err.stack : ''));
    const glows = out.filter((e) => e[0] === 'drawImage' && e[3] === 'lighter').length;
    if (id === 'glow') {
      check(glows >= 8, 'Glow + fog adds glows for lamps, headlights, pickups, hits, the torch, fires and sparks (' + glows + ')');
      check(out.some((e) => e[0] === 'fillRect'), 'Glow + fog draws the haze');
    } else check(glows === 0, L.label(id) + ' draws no glows');
  }
  L.setLighting('glow');
  const ctx2 = fakeCtx([]);
  L.drawGlows(ctx2, S, chars); L.drawFog(ctx2, 1280, 720, S.night);
  const n0 = made.canvases;
  for (let i = 0; i < 30; i++) { L.drawGlows(ctx2, S, chars); L.drawFog(ctx2, 1280, 720, S.night); }
  check(made.canvases === n0, 'glow sprites and fog are made once and reused (no new canvases over 30 frames)');
}

// ---------- slow phones ----------
{
  const { G } = boot(undefined, { navigator: { deviceMemory: 1 } });
  check(G.Lighting.lowEnd === true, 'a phone with 1 GB of memory is treated as low-end (cheaper Glow + fog)');
  check(boot(undefined, { navigator: { deviceMemory: 8, hardwareConcurrency: 8 } }).G.Lighting.lowEnd === false, 'a normal device is not low-end');
}

process.exitCode = failed ? 1 : 0;
