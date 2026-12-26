// Checks for installing to the home screen and offline play: the manifest and its icons,
// that sw.js saves every file the page loads, and that the service worker serves the
// saved game when the phone is offline. Runs sw.js in a sandbox with fake caches.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failed++; };

// ---------- manifest and icons ----------
const pngSize = (f) => { const b = fs.readFileSync(path.join(ROOT, f)); return b.toString('ascii', 1, 4) === 'PNG' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null; };
let man = null;
try { man = JSON.parse(read('manifest.webmanifest')); } catch (e) { /* reported below */ }
check(!!man, 'manifest.webmanifest is valid JSON');
if (man) {
  check(man.name && man.short_name && man.start_url && man.display, 'manifest has name, short_name, start_url and display');
  for (const ic of man.icons || []) {
    const exists = fs.existsSync(path.join(ROOT, ic.src));
    const size = exists && pngSize(ic.src);
    check(size && size.join('x') === ic.sizes, 'icon ' + ic.src + ' is a ' + ic.sizes + ' PNG');
  }
  check((man.icons || []).some((i) => i.sizes === '512x512' && i.purpose === 'maskable'), 'manifest has a 512px maskable icon for Android');
  check((man.icons || []).some((i) => i.sizes === '192x192'), 'manifest has a 192px icon');
}

// ---------- every file the page loads is saved for offline play ----------
const sw = read('sw.js');
const APP_FILES = vm.runInNewContext('(' + sw.match(/const APP_FILES = (\[[\s\S]*?\]);/)[1] + ')');
const missing = APP_FILES.filter((f) => f !== './' && !fs.existsSync(path.join(ROOT, f)));
check(missing.length === 0, 'every file in sw.js APP_FILES exists' + (missing.length ? ' (missing: ' + missing.join(', ') + ')' : ''));
const html = read('index.html');
const local = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((u) => !/^(https?:)?\/\//.test(u) && !u.startsWith('#'));
const unsaved = local.filter((u) => !APP_FILES.includes(u));
check(unsaved.length === 0, 'every local file index.html loads is in sw.js APP_FILES' + (unsaved.length ? ' (add: ' + unsaved.join(', ') + ')' : ''));
const lazy = [...read('js/crash-reports.js').matchAll(/['"](js\/[^'"]+\.js)['"]/g)].map((m) => m[1]);
const lazyUnsaved = lazy.filter((u) => !APP_FILES.includes(u));
check(lazyUnsaved.length === 0, 'files loaded later by crash-reports.js are saved too' + (lazyUnsaved.length ? ' (add: ' + lazyUnsaved.join(', ') + ')' : ''));

// ---------- the service worker itself, with fake caches and network ----------
(async () => {
  const ORIGIN = 'https://game.example';
  const stores = new Map();
  const keyOf = (r, ignoreSearch) => { const u = new URL(typeof r === 'string' ? r : r.url, ORIGIN + '/'); if (ignoreSearch) u.search = ''; return u.href; };
  const openCache = (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name);
    return {
      addAll: async (reqs) => { for (const r of reqs) { const res = await net(r); if (!res.ok) throw new Error('addAll failed ' + r.url); m.set(keyOf(r), res); } },
      put: async (r, res) => { m.set(keyOf(r), res); },
      match: async (r, o) => { const k = keyOf(r, o && o.ignoreSearch); const hit = m.get(k) || (o && o.ignoreSearch ? [...m.entries()].find(([kk]) => kk.split('?')[0] === k)?.[1] : null); return hit ? hit.clone() : undefined; },
    };
  };
  let online = true;
  const net = async (r) => {
    if (!online) throw new TypeError('Failed to fetch');
    const u = new URL(typeof r === 'string' ? r : r.url, ORIGIN + '/');
    let f = u.pathname === '/' ? 'index.html' : u.pathname.slice(1);
    if (u.origin !== ORIGIN) return new Response('font', { status: 200 });
    return fs.existsSync(path.join(ROOT, f)) ? new Response(fs.readFileSync(path.join(ROOT, f)), { status: 200 }) : new Response('', { status: 404 });
  };
  const listeners = {};
  const self = { location: new URL(ORIGIN + '/sw.js'), addEventListener: (t, fn) => { listeners[t] = fn; }, skipWaiting: async () => {}, clients: { claim: async () => {} } };
  const caches = { open: async (n) => openCache(n), keys: async () => [...stores.keys(), 'mwananchi-old'], delete: async (n) => stores.delete(n) };
  const RequestAt = class extends Request { constructor(u, o) { super(new URL(u, ORIGIN + '/').href, o); } };
  vm.runInNewContext(sw, { self, caches, fetch: net, Request: RequestAt, Response, URL, setTimeout, clearTimeout, Promise, console });

  const run = async (type, ev) => { let p = null; ev.waitUntil = (x) => { p = x; }; ev.respondWith = (x) => { p = x; }; listeners[type](ev); return p && p.then ? await p : p; };
  await run('install', {});
  const saved = stores.get(sw.match(/mwananchi-v\d+/)[0]);
  check(saved && saved.size >= APP_FILES.length - 1, 'installing saves the whole game (' + (saved ? saved.size : 0) + ' files)');
  await run('activate', {});

  online = false;
  const page = await run('fetch', { request: Object.assign(new RequestAt('/?nosentry'), {}), get mode() { return 'navigate'; } });
  const pageText = page && page.ok ? await page.text() : '';
  check(/<title>Mwananchi/.test(pageText), 'offline: opening the game serves the saved page');
  const js = await run('fetch', { request: new RequestAt('/js/game.js') });
  check(js && js.ok && (await js.text()).length > 1000, 'offline: game scripts come from the saved copy');

  online = true;
  const fresh = await run('fetch', { request: new RequestAt('/style.css') });
  check(fresh && fresh.ok, 'online: files come from the network');
  const post = listeners.fetch({ request: new RequestAt('/x', { method: 'POST' }), respondWith: () => { throw new Error('should not handle POST'); } });
  check(post === undefined, 'requests other than GET are left alone');

  process.exitCode = failed ? 1 : 0;
})().catch((e) => { console.log('FAIL service worker test crashed: ' + (e.stack || e)); process.exitCode = 1; });
