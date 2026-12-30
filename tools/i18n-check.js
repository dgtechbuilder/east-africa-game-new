#!/usr/bin/env node
/* Checks the Kiswahili translation.
   1. Every G.L('literal') in js/*.js has a translation in js/lang/sw-*.js.
   2. Each translation keeps the same {placeholders} and the same HTML tags as its English.
   Usage: node tools/i18n-check.js [file.js ...]   (default: every js/*.js)
   Exit code 1 when something is missing or broken. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');

function loadDict() {
  const G = {};
  G.swAdd = (pairs) => { for (const k in pairs) { if (k in dict) dupes.push(k); dict[k] = pairs[k]; } };
  const dict = Object.create(null);
  const dupes = [];
  const dir = path.join(ROOT, 'js', 'lang');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^sw-.*\.js$/.test(f)).sort() : [];
  for (const f of files) vm.runInNewContext(fs.readFileSync(path.join(dir, f), 'utf8'), { window: { G }, G }, { filename: f });
  return { dict, dupes, files };
}

function literals(src) {
  const out = [];
  const re = /\bG\.L\(\s*('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")/g;
  let m;
  while ((m = re.exec(src))) out.push(vm.runInNewContext(m[1]));
  return out;
}

const tags = (s) => (String(s).match(/<\/?[a-z]+/gi) || []).map((t) => t.toLowerCase()).sort().join(',');
const holes = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join(',');

// Game data that js/i18n.js swaps in place at boot: every prose string in it needs a translation.
function dataStrings() {
  const G = { clamp: (v, a, b) => Math.max(a, Math.min(b, v)), pick: (a) => a[0], fmt: String };
  const ctx = { console, Math, G, localStorage: { getItem: () => 'en', setItem() {} } };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of ['i18n.js', 'data.js', 'sim.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), ctx, { filename: f });
  const SKIP = { id: 1, key: 1, type: 1, icon: 1, kind: 1, color: 1, sprite: 1, codex: 1, fx: 1 };
  const out = [];
  const walk = (o, where, depth) => {
    if (!o || typeof o !== 'object' || depth > 8) return;
    for (const k of Object.keys(o)) {
      if (SKIP[k]) continue;
      const v = o[k];
      if (typeof v === 'string') out.push([where + '.' + k, v]);
      else if (v && typeof v === 'object') walk(v, where + '.' + k, depth + 1);
    }
  };
  for (const name of G.I18N_DATA) {
    if (typeof G[name] === 'string') out.push([name, G[name]]);
    else walk(G[name], name, 0);
  }
  // prose only: has a letter, is not a colour, a face/hat style id or a lone symbol
  return out.filter(([, v]) => /[A-Za-z]{2}/.test(v) && !/^#[0-9a-f]{3,8}$/i.test(v) && !/^[a-z]+$/.test(v));
}

function check(files) {
  const { dict, dupes } = loadDict();
  const problems = [];
  for (const [where, v] of dataStrings()) if (!(v in dict)) problems.push('data ' + where + ': no translation for ' + JSON.stringify(v));
  let used = 0;
  for (const f of files) {
    for (const s of literals(fs.readFileSync(f, 'utf8'))) {
      used++;
      if (!(s in dict)) problems.push(path.relative(ROOT, f) + ': no translation for ' + JSON.stringify(s));
    }
  }
  for (const k in dict) {
    if (typeof dict[k] !== 'string' || !dict[k].trim()) problems.push('empty translation for ' + JSON.stringify(k));
    else {
      if (holes(k) !== holes(dict[k])) problems.push('placeholders differ: ' + JSON.stringify(k) + ' -> ' + JSON.stringify(dict[k]));
      if (tags(k) !== tags(dict[k])) problems.push('HTML tags differ: ' + JSON.stringify(k) + ' -> ' + JSON.stringify(dict[k]));
    }
  }
  return { problems, used, size: Object.keys(dict).length, dupes };
}

module.exports = { loadDict, literals, check, dataStrings };

if (require.main === module) {
  const args = process.argv.slice(2);
  const files = args.length ? args.map((a) => path.resolve(a)) : fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js')).map((f) => path.join(ROOT, 'js', f));
  const r = check(files);
  r.problems.forEach((p) => console.log('✗ ' + p));
  console.log((r.problems.length ? '✗ ' : '✓ ') + r.used + ' G.L calls checked, ' + r.size + ' translations, ' + r.problems.length + ' problems' + (r.dupes.length ? ', ' + r.dupes.length + ' keys defined twice' : ''));
  process.exit(r.problems.length ? 1 : 0);
}
