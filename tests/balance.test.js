// Balance check for the governance sim (js/sim.js), with no browser.
// Plays 10 campaign days for 40 seeds per strategy, with fights counted as neutral,
// and checks that careful play wins and doing nothing loses without collapsing.
// The score below mirrors UI.showFinal in js/ui.js; keep the two in step.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');

function loadSim(seed) {
  let s = seed;
  const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  const M = Object.create(Math); M.random = rnd;
  const ctx = { console, Math: M };
  ctx.window = ctx;
  ctx.G = { clamp: (v, a, b) => Math.max(a, Math.min(b, v)), pick: (a) => a[Math.floor(rnd() * a.length)], fmt: (x) => String(Math.round(x)) };
  vm.createContext(ctx);
  for (const f of ['i18n.js', 'data.js', 'sim.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), ctx, { filename: f });
  return ctx.G;
}

const careful = { health: 22, education: 22, roads: 14, jobs: 12, security: 7, oversight: 11, perks: 12 };
const reforms = (n) => { n.policies.whistleblower = true; n.policies.openContracting = true; n.policies.lenderRules = true; };
const STRATEGIES = {
  handsOff: () => {},
  perksZero: (n) => { n.budget.perks = 0; },
  careful: (n) => { Object.assign(n.budget, careful); },
  carefulReforms: (n) => { Object.assign(n.budget, careful); reforms(n); },
};

function play(fn, seed) {
  const G = loadSim(seed), Sim = G.Sim;
  const S = { day: 1, nation: Sim.newNation(), hospital: Sim.newHospital(), school: Sim.newSchool(), household: Sim.newHousehold(), stats: { saved: 0, lost: 0, bosses: 0 }, pending: [], history: [] };
  fn(S.nation);
  let collapsed = false;
  for (let d = 1; d <= 10; d++) { Sim.tick(S); if (d < 10 && S.nation.trust < 8) { collapsed = true; break; } }
  const n = S.nation, h = S.hospital, sc = S.school, hh = S.household, st = S.stats, totalY = st.saved + st.lost;
  const score = Math.round((100 - n.corruption) * 0.15 + n.trust * 0.15 + h.quality * 0.12 + sc.quality * 0.12 + n.roadQuality * 0.06 + (100 - n.unemployment) * 0.08
    + (totalY ? st.saved / totalY * 100 : 70) * 0.12 + hh.familyHealth * 0.08 + hh.kidLearning * 0.07 + Math.min(100, st.bosses * 25) * 0.05);
  for (const [k, v] of Object.entries(n)) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('nation.' + k + ' is ' + v);
  return { score, collapsed, trust: n.trust };
}

const results = {};
for (const [name, fn] of Object.entries(STRATEGIES)) {
  const runs = [];
  for (let seed = 1; seed <= 40; seed++) runs.push(play(fn, seed));
  const avg = (k) => runs.reduce((a, r) => a + r[k], 0) / runs.length;
  results[name] = { score: +avg('score').toFixed(1), trust: +avg('trust').toFixed(1), collapsed: runs.filter((r) => r.collapsed).length };
}
console.table(results);

let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failed++; };
const R = results;
check(R.handsOff.collapsed === 0, 'doing nothing never collapses the country before day 10');
check(R.handsOff.score >= 42 && R.handsOff.score < 55, 'doing nothing ends around a D (score ' + R.handsOff.score + ')');
check(R.careful.score >= 55, 'a careful budget reaches at least a C (score ' + R.careful.score + ')');
check(R.carefulReforms.score >= 68, 'a careful budget plus reforms reaches a B (score ' + R.carefulReforms.score + ')');
check(R.carefulReforms.score > R.perksZero.score, 'careful play with reforms beats just cutting MPs\' perks');
check(R.careful.score > R.handsOff.score, 'a careful budget beats doing nothing');
process.exitCode = failed ? 1 : 0;
