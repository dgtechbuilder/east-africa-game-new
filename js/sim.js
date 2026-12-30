/* Mwananchi — governance simulation: budget -> services -> the citizen's day-to-day life */
(function () {
  'use strict';
  const G = window.G;
  const C = G.clamp;

  const BUDGET_KEYS = ['health', 'education', 'roads', 'jobs', 'security', 'oversight', 'perks'];
  const BUDGET_INFO = {
    health: { name: 'Health', icon: '🏥', ideal: 3.2, tip: 'Funds the hospital: staff, medicine, equipment.' },
    education: { name: 'Education', icon: '📚', ideal: 3.6, tip: 'Funds the school: teachers, books, meals.' },
    roads: { name: 'Roads & Works', icon: '🛣️', ideal: 2.0, tip: 'Fewer potholes → faster you, cheaper transport.' },
    jobs: { name: 'Youth Jobs', icon: '🧰', ideal: 1.6, tip: 'Lower youth unemployment → fewer recruiters.' },
    security: { name: 'Anti-Trafficking', icon: '🛂', ideal: 1.0, tip: 'Vetting agencies & patrols → recruiters weaker.' },
    oversight: { name: 'Oversight & Audit', icon: '🔍', ideal: 0.8, tip: 'Cuts corruption, leakage & boss Impunity.' },
    perks: { name: 'MPs\' Perks', icon: '🚙', ideal: 0, tip: 'Keeps MPs calm. Does nothing for you. Below 8%, angry MPs start stalling the budget.' },
  };
  G.BUDGET_KEYS = BUDGET_KEYS;
  G.BUDGET_INFO = BUDGET_INFO;

  const HOSP_IDEAL = { staff: 0.4, medicine: 0.3, equipment: 0.15, maintenance: 0.15 };
  const SCHOOL_IDEAL = { teachers: 0.45, books: 0.2, feeding: 0.15, buildings: 0.2 };
  G.HOSP_IDEAL = HOSP_IDEAL;
  G.SCHOOL_IDEAL = SCHOOL_IDEAL;

  const Sim = (G.Sim = {});

  Sim.newNation = () => ({
    treasury: 12, debt: 120, taxRate: 16, borrow: 2,
    budget: { health: 15, education: 18, roads: 12, jobs: 7, security: 5, oversight: 4, perks: 39 },
    corruption: 62, trust: 36, costIndex: 1.0, unemployment: 38, recruiterHeat: 55, awareness: 15,
    roadQuality: 38, economy: 100, policies: {}, mpAnger: 0, last: {},
  });
  Sim.newHospital = () => ({ split: { staff: 30, medicine: 25, equipment: 30, maintenance: 15 }, fee: 2, supplier: 'central', leased: false,
    staff: 42, medicine: 34, equipment: 40, maintenance: 38, quality: 39 });
  Sim.newSchool = () => ({ split: { teachers: 40, books: 20, feeding: 10, buildings: 30 }, fee: 2, chaos: 0,
    teachers: 44, books: 32, feeding: 18, buildings: 40, quality: 38 });
  Sim.newHousehold = (name) => ({ name: name || 'Juma', kid: 'Amani', wallet: 2500, debt: 0, familyHealth: 80, kidLearning: 30,
    kidInSchool: true, morale: 60, dayEarnings: 0, lastLedger: [], streak: 0 });

  Sim.leak = (n) => C(n.corruption / 100 * 0.5 - (n.policies.openContracting ? 0.05 : 0) - (n.policies.whistleblower ? 0.03 : 0), 0.04, 0.5);
  Sim.share = (n, k) => { const s = BUDGET_KEYS.reduce((a, b) => a + n.budget[b], 0) || 1; return n.budget[k] / s; };
  Sim.policyCost = (n) => G.POLICIES.reduce((a, p) => a + (n.policies[p.id] ? p.cost : 0), 0);
  Sim.revenue = (n) => n.economy * n.taxRate / 100 * 0.8;
  Sim.debtService = (n) => n.debt * 0.012;
  // Angry MPs (perks starved, audits) boycott budget votes: part of each day's money never gets released.
  Sim.stall = (n) => (n.mpAnger >= 2 ? C((n.mpAnger - 1) * 0.08, 0, 0.3) : 0);
  Sim.available = (n, h) => Math.max(0, (Sim.revenue(n) + n.borrow - Sim.debtService(n) - Sim.policyCost(n) - (h && h.leased ? 0.6 : 0)) * (1 - Sim.stall(n)));
  Sim.effective = (n, h, k) => Sim.available(n, h) * Sim.share(n, k) * (1 - Sim.leak(n));
  Sim.impunity = (n) => C(n.corruption * 0.82 - (n.policies.openContracting ? 8 : 0) - (n.policies.lifestyleAudit ? 6 : 0) - (n.policies.whistleblower ? 4 : 0), 0, 75) / 100;
  Sim.potholes = (n) => Math.round(C((100 - n.roadQuality) / 4.5, 0, 22));
  Sim.foodCost = (S) => Math.round(420 * S.nation.costIndex - (S.household.kidInSchool && S.school.feeding > 40 ? 60 : 0));
  Sim.playerMaxHp = (S) => Math.round(80 + S.hospital.quality * 0.4 + (S.bonusHp || 0));
  Sim.price = (S, base) => Math.round(base * S.nation.costIndex);

  // ---------- apply effects ----------
  Sim.applyFx = function (S, fx) {
    if (!fx) return;
    for (const key in fx) {
      const v = fx[key];
      if (key === 'mpAnger') { S.nation.mpAnger = C(S.nation.mpAnger + v, -2, 6); continue; }
      if (key === 'flag') { S.nation.policies[v] = true; continue; }
      const [scope, field] = key.split('.');
      const obj = scope === 'n' ? S.nation : scope === 'h' ? S.hospital : scope === 's' ? S.school : S.household;
      if (typeof v === 'number' && typeof obj[field] === 'number') obj[field] += v;
      else obj[field] = v;
    }
    Sim.clampAll(S);
  };
  Sim.clampAll = function (S) {
    const n = S.nation, h = S.hospital, s = S.school;
    ['corruption', 'trust', 'unemployment', 'recruiterHeat', 'awareness', 'roadQuality'].forEach((k) => (n[k] = C(n[k], 0, 100)));
    n.costIndex = C(n.costIndex, 0.7, 2.5);
    n.taxRate = C(n.taxRate, 8, 30);
    n.economy = C(n.economy, 50, 150);
    ['staff', 'medicine', 'equipment', 'maintenance', 'quality'].forEach((k) => (h[k] = C(h[k], 0, 100)));
    ['teachers', 'books', 'feeding', 'buildings', 'quality'].forEach((k) => (s[k] = C(s[k], 0, 100)));
    s.chaos = C(s.chaos, 0, 40);
  };

  const sm = (cur, target, k) => cur + (target - cur) * k;
  function compTargets(split, ideal, fund) {
    const tot = Object.values(split).reduce((a, b) => a + b, 0) || 1;
    const out = {};
    for (const k in ideal) out[k] = C(100 * fund * (split[k] / tot) / ideal[k], 0, 100);
    return out;
  }

  Sim.snapshot = function (S) {
    const n = S.nation, h = S.hospital, s = S.school, hh = S.household;
    return { day: S.day, corruption: n.corruption, trust: n.trust, cost: n.costIndex * 50, unemployment: n.unemployment, recruiters: n.recruiterHeat,
      hospital: h.quality, school: s.quality, roads: n.roadQuality, wallet: hh.wallet, debt: n.debt };
  };

  // ---------- the daily tick ----------
  Sim.tick = function (S) {
    const n = S.nation, h = S.hospital, s = S.school, hh = S.household;
    const before = {
      corruption: n.corruption, trust: n.trust, costIndex: n.costIndex, unemployment: n.unemployment, recruiterHeat: n.recruiterHeat,
      roadQuality: n.roadQuality, hq: h.quality, sq: s.quality, medicine: h.medicine, staff: h.staff, teachers: s.teachers, feeding: s.feeding,
      debt: n.debt, kidLearning: hh.kidLearning, familyHealth: hh.familyHealth,
    };
    const msgs = [];

    // delayed consequences scheduled by memos
    S.pending = (S.pending || []).filter((p) => {
      p.in -= 1;
      if (p.in <= 0) { Sim.applyFx(S, p.fx); if (p.msg) msgs.push({ icon: '⏳', text: p.msg }); return false; }
      return true;
    });

    const leak = Sim.leak(n);
    const revenue = Sim.revenue(n), debtSvc = Sim.debtService(n), pcost = Sim.policyCost(n);
    const avail = Sim.available(n, h);
    if (Sim.stall(n) > 0) msgs.push({ icon: '🏛️', text: G.L('Angry MPs stalled the budget vote: {pct}% of today\'s money was never released.', { pct: Math.round(Sim.stall(n) * 100) }) });
    n.debt += n.borrow;
    if (n.treasury < 0) { n.debt += -n.treasury * 1.1; msgs.push({ icon: '🚨', text: G.L('Treasury went negative — an emergency loan was taken (with extra interest).') }); n.treasury = 0; }
    const eff = {};
    BUDGET_KEYS.forEach((k) => (eff[k] = avail * Sim.share(n, k) * (1 - leak)));
    const perkShare = Sim.share(n, 'perks');

    // hospital
    const feeBoost = [0, 0.15, 0.35, 0.6][h.fee];
    const fH = (eff.health + feeBoost) / BUDGET_INFO.health.ideal;
    const ht = compTargets(h.split, HOSP_IDEAL, fH);
    if (h.supplier === 'cousin') { ht.medicine = Math.min(100, ht.medicine * 1.35) * 0.55; n.corruption += 0.6; }
    if (h.leased) ht.equipment = Math.min(100, ht.equipment + 30);
    h.staff = sm(h.staff, ht.staff, 0.35); h.medicine = sm(h.medicine, ht.medicine, 0.45);
    h.equipment = sm(h.equipment, ht.equipment, 0.3); h.maintenance = sm(h.maintenance, ht.maintenance, 0.3);
    const strike = h.staff < 25;
    h.quality = C(0.4 * h.staff + 0.35 * h.medicine + 0.12 * h.equipment + 0.13 * h.maintenance - (strike ? 15 : 0), 0, 100);

    // school
    const sBoost = [0, 0.15, 0.35, 0.6][s.fee];
    const fE = (eff.education + sBoost) / BUDGET_INFO.education.ideal;
    const st = compTargets(s.split, SCHOOL_IDEAL, fE);
    s.teachers = sm(s.teachers, st.teachers, 0.3); s.books = sm(s.books, st.books, 0.4);
    s.feeding = sm(s.feeding, st.feeding, 0.45); s.buildings = sm(s.buildings, st.buildings, 0.25);
    s.chaos = Math.max(0, s.chaos - 3);
    s.quality = C(0.45 * s.teachers + 0.2 * s.books + 0.15 * s.feeding + 0.2 * s.buildings - s.chaos, 0, 100);

    // nation
    n.roadQuality = sm(n.roadQuality, C(100 * eff.roads / BUDGET_INFO.roads.ideal, 0, 100), 0.3);
    const econT = 100 + (n.roadQuality - 50) * 0.25 - (n.unemployment - 30) * 0.3 - (n.costIndex - 1) * 30 + (n.trust - 50) * 0.1;
    n.economy = sm(n.economy, econT, 0.3);
    const unT = 47 - 15 * Math.min(1.5, eff.jobs / BUDGET_INFO.jobs.ideal) - (n.economy - 100) * 0.2 - (s.quality - 50) * 0.05;
    n.unemployment = sm(n.unemployment, C(unT, 6, 65), 0.25);
    const corrT = 74 - 32 * Math.min(1.5, eff.oversight / BUDGET_INFO.oversight.ideal) + perkShare * 35
      - (n.policies.openContracting ? 8 : 0) - (n.policies.whistleblower ? 6 : 0) - (n.policies.lifestyleAudit ? 8 : 0) - (n.policies.payrollAudit ? 4 : 0);
    n.corruption = sm(n.corruption, C(corrT, 3, 95), 0.22);
    const costT = 1 + (n.taxRate - 16) * 0.025 + n.borrow * 0.012 + (100 - n.economy) * 0.004 + (100 - n.roadQuality) * 0.0012 - (n.policies.fuelSubsidy ? 0.1 : 0);
    n.costIndex = sm(n.costIndex, C(costT, 0.75, 2.2), 0.3);
    const heatT = n.unemployment * 1.3 + 12 - 28 * Math.min(1.5, eff.security / BUDGET_INFO.security.ideal) - n.awareness * 0.35 - (n.policies.agencyCrackdown ? 22 : 0);
    n.recruiterHeat = sm(n.recruiterHeat, C(heatT, 0, 100), 0.3);
    n.awareness = Math.max(0, n.awareness * 0.97);
    const trustT = 24 + 0.25 * h.quality + 0.2 * s.quality + 0.1 * n.roadQuality - 0.3 * (n.corruption - 40) - (n.costIndex - 1) * 60 - perkShare * 40
      + (n.policies.openContracting ? 4 : 0) + (n.policies.lifestyleAudit ? 3 : 0);
    n.trust = sm(n.trust, C(trustT, 0, 100), 0.3);
    // MP mood: starving perks or audits makes them send goons
    if (perkShare < 0.08) n.mpAnger = Math.min(6, n.mpAnger + 1);
    if (n.policies.lifestyleAudit) n.mpAnger = Math.min(6, n.mpAnger + 0.5);
    n.mpAnger = Math.max(-2, n.mpAnger - 0.5);
    n.treasury += 0.4; // small daily carry-over from fees & fines
    Sim.clampAll(S);

    // ---------- household: the day-to-day ----------
    const ledger = [];
    const add = (label, amt, icon) => { ledger.push({ label, amt: Math.round(amt), icon }); hh.wallet += Math.round(amt); };
    if (hh.dayEarnings) ledger.push({ label: G.L('Cash picked up on the streets today (already in wallet)'), amt: Math.round(hh.dayEarnings), icon: '🪙' });
    const boda = 900 * (n.economy / 100) * (0.55 + n.roadQuality / 220);
    add(G.L('Boda boda earnings'), boda, '🏍️');
    const repairs = Math.round((100 - n.roadQuality) * 3.2);
    if (repairs > 20) add(G.L('Bike repairs (potholes!)'), -repairs, '🔧');
    const food = Sim.foodCost(S);
    add(G.L('Family food (cost index ×{x})', { x: n.costIndex.toFixed(2) }), -food, '🍚');
    // school
    const fee = G.SCHOOL_FEES[s.fee];
    let schoolNote = '';
    if (fee > 0) {
      if (hh.wallet >= fee) { add(G.L('{kid}\'s school levy', { kid: hh.kid }), -fee, '🏫'); hh.kidInSchool = true; }
      else { hh.kidInSchool = false; schoolNote = G.L('sent home — you couldn\'t pay the levy'); }
    } else hh.kidInSchool = true;
    if (s.teachers < 22 && hh.kidInSchool) schoolNote = G.L('went to school, but teachers are on strike');
    if (hh.kidInSchool && s.teachers >= 22) hh.kidLearning = C(hh.kidLearning + (s.quality - 25) / 14, 0, 100);
    else hh.kidLearning = C(hh.kidLearning - 1.5, 0, 100);
    // sickness
    let sick = null;
    const pSick = 0.14 + (100 - h.quality) * 0.0015 + (hh.familyHealth < 50 ? 0.1 : 0);
    if (Math.random() < pSick) {
      const who = G.pick([hh.kid, G.L('Grandma'), G.L('your partner'), hh.kid]);
      const ill = G.pick([G.L('malaria'), G.L('a bad cough'), G.L('typhoid'), G.L('a broken arm')]);
      const hfee = G.HOSP_FEES[h.fee];
      const hasMeds = Math.random() * 100 < h.medicine;
      sick = { who, ill };
      if (strike) {
        const c = Sim.price(S, 1300);
        if (hh.wallet >= c) { add(G.L('{who} ({ill}): hospital on strike → private clinic', { who, ill }), -c, '🤒'); sick.out = 'private'; }
        else { hh.familyHealth -= 18; sick.out = 'untreated'; }
      } else {
        if (hh.wallet >= hfee) {
          if (hfee) add(G.L('{who} ({ill}): hospital fee', { who, ill }), -hfee, '🏥');
          if (hasMeds) { sick.out = 'treated'; hh.familyHealth += 4; }
          else {
            const c = Sim.price(S, 850);
            if (hh.wallet >= c) { add(G.L('No drugs in stock → bought at private chemist'), -c, '💊'); sick.out = 'chemist'; }
            else { hh.familyHealth -= 12; sick.out = 'nodrugs'; }
          }
        } else { hh.familyHealth -= 15; sick.out = 'untreated'; }
      }
    }
    hh.familyHealth = C(hh.familyHealth + 3, 0, 100);
    // debt
    if (hh.debt > 0) {
      const rate = n.policies.lenderRules ? 0.03 : 0.08;
      const intr = hh.debt * rate;
      hh.debt += intr;
      ledger.push({ label: G.L('Loan-app interest ({rate}%/day)', { rate: Math.round(rate * 100) }), amt: -Math.round(intr), icon: '📱', debt: true });
      if (hh.wallet > 400) { const pay = Math.min(hh.debt, hh.wallet - 400); hh.debt -= pay; add(G.L('Loan repayment'), -pay, '📱'); }
    }
    if (hh.wallet < 0) {
      hh.debt += -hh.wallet;
      ledger.push({ label: G.L('Haraka Loans app covered the gap. (Terms apply. Many terms.)'), amt: -hh.wallet, icon: '📲', debt: true });
      hh.wallet = 0;
    }
    hh.morale = C(sm(hh.morale, 30 + n.trust * 0.3 + hh.familyHealth * 0.2 + (hh.debt > 0 ? -12 : 5), 0.3), 0, 100);
    hh.dayEarnings = 0;
    hh.lastLedger = ledger;

    // ---------- ripple chains ----------
    const arrow = (a, b, goodUp, eps) => { const d = b - a; if (Math.abs(d) < (eps || 0.6)) return '→'; return d > 0 ? (goodUp ? '▲' : '▲') : '▼'; };
    const tone = (a, b, goodUp, eps) => { const d = b - a; if (Math.abs(d) < (eps || 0.6)) return 'flat'; return (d > 0) === goodUp ? 'good' : 'bad'; };
    const pct = (k) => Math.round(Sim.share(n, k) * 100);
    const chains = [];
    const sickP = sick ? { who: sick.who, ill: sick.ill } : null;
    const sickLine = sick ? ({
      treated: () => G.L('{who} had {ill} — treated at the hospital, medicine in stock ✔', sickP),
      chemist: () => G.L('{who} had {ill} — hospital had no drugs, so you paid a private chemist', sickP),
      nodrugs: () => G.L('{who} had {ill} — no drugs and no cash. Family health ▼', sickP),
      private: () => G.L('{who} had {ill} — nurses on strike, so you paid a private clinic', sickP),
      untreated: () => G.L('{who} had {ill} — you couldn\'t afford care. Family health ▼', sickP),
    })[sick.out]() : G.L('Clinic quality {q} → your max HP is {hp}', { q: Math.round(h.quality), hp: Sim.playerMaxHp(S) });
    chains.push({ icon: '🏥', tone: tone(before.hq, h.quality, true), steps: [
      G.L('Health gets {pct}% of budget → Sh {amt} Bn reaches the hospital ({leak}% leaked)', { pct: pct('health'), amt: eff.health.toFixed(1), leak: Math.round(leak * 100) }),
      G.L('Staff {staff}% {a1} · Medicine {med}% {a2}', { staff: Math.round(h.staff), a1: arrow(before.staff, h.staff), med: Math.round(h.medicine), a2: arrow(before.medicine, h.medicine) }) + (strike ? G.L(' · ⚠️ STRIKE') : ''),
      sickLine] });
    chains.push({ icon: '📚', tone: tone(before.sq, s.quality, true), steps: [
      G.L('Education gets {pct}% → Sh {amt} Bn reaches schools', { pct: pct('education'), amt: eff.education.toFixed(1) }),
      G.L('Teachers {t}% · Meals {m}%{chaos} → school quality {q}', { t: Math.round(s.teachers), m: Math.round(s.feeding), chaos: s.chaos > 5 ? G.L(' · Curriculum chaos!') : '', q: Math.round(s.quality) }),
      G.L('{kid} {note} · learning {n}/100 {a}', { kid: hh.kid, note: schoolNote || G.L('attended class'), n: Math.round(hh.kidLearning), a: arrow(before.kidLearning, hh.kidLearning, true, 0.3) })] });
    chains.push({ icon: '🛣️', tone: tone(before.roadQuality, n.roadQuality, true), steps: [
      G.L('Roads get {pct}% → road quality {q} {a}', { pct: pct('roads'), q: Math.round(n.roadQuality), a: arrow(before.roadQuality, n.roadQuality) }),
      G.L('{n} potholes on your streets (they slow you down in fights!)', { n: Sim.potholes(n) }),
      G.L('Boda income Sh {income}, repairs −Sh {repairs}', { income: G.fmt(boda), repairs: G.fmt(repairs) })] });
    chains.push({ icon: '🍚', tone: tone(before.costIndex, n.costIndex, false, 0.01), steps: [
      G.L('VAT {vat}% · borrowing Sh {borrow} Bn/day · debt Sh {debt} Bn', { vat: n.taxRate.toFixed(0), borrow: n.borrow.toFixed(1), debt: G.fmt(n.debt) }),
      G.L('Cost-of-living index ×{x} {a}', { x: n.costIndex.toFixed(2), a: arrow(before.costIndex * 100, n.costIndex * 100) }),
      G.L('Your family\'s food bill: Sh {food}/day · Market prices follow', { food: G.fmt(food) })] });
    chains.push({ icon: '🛂', tone: tone(before.recruiterHeat, n.recruiterHeat, false), steps: [
      G.L('Youth Jobs {jobs}% + Anti-Trafficking {sec}% → youth unemployment {u}% {a}', { jobs: pct('jobs'), sec: pct('security'), u: Math.round(n.unemployment), a: arrow(before.unemployment, n.unemployment) }),
      G.L('Recruiter activity {r}/100 · Public awareness {aw}/100', { r: Math.round(n.recruiterHeat), aw: Math.round(n.awareness) }),
      n.recruiterHeat > 50 ? G.L('Expect fake-job agents prowling the bus stage tomorrow') : G.L('Fewer young people being lured by fake job offers')] });
    chains.push({ icon: '🔍', tone: tone(before.corruption, n.corruption, false), steps: [
      G.L('Oversight gets {o}% · MPs\' perks {p}%', { o: pct('oversight'), p: pct('perks') }),
      G.L('Corruption {c} {a} → {leak}% of every shilling leaks', { c: Math.round(n.corruption), a: arrow(before.corruption, n.corruption), leak: Math.round(Sim.leak(n) * 100) }),
      G.L('Bosses\' Impunity armour: {imp}% (your punches do {dmg}% damage)', { imp: Math.round(Sim.impunity(n) * 100), dmg: Math.round((1 - Sim.impunity(n)) * 100) })] });

    // newspaper headline (wacky, driven by biggest change)
    const heads = [];
    if (strike) heads.push(G.L('NURSES DOWN TOOLS — PATIENTS TOLD TO "PRAY HARDER"'));
    if (n.costIndex - before.costIndex > 0.03) heads.push(G.L('UNGA PRICES HIT NEW HIGH; FAMILIES NOW EATING "AIR SANDWICHES"'));
    if (n.costIndex - before.costIndex < -0.03) heads.push(G.L('PRICES EASE! MAMA MBOGA DOES A LITTLE DANCE'));
    if (n.corruption - before.corruption > 2) heads.push(G.L('MINISTRY OF STUFF BUYS Sh 9 M PEN; "IT WRITES IN GOLD," SAYS PS'));
    if (n.corruption - before.corruption < -2) heads.push(G.L('AUDITORS ON FIRE: OFFICIALS SUDDENLY "FIND" MISSING BILLIONS'));
    if (n.recruiterHeat > 60) heads.push(G.L('"JOBS IN EUROPE" POSTERS MULTIPLY AT BUS STAGES; FAMILIES WORRIED'));
    if (n.roadQuality - before.roadQuality > 3) heads.push(G.L('POTHOLE FILLED ON MTAA ROAD; RESIDENTS HOLD VIGIL IN DISBELIEF'));
    if (n.roadQuality < 30) heads.push(G.L('POTHOLE ON MTAA ROAD DECLARED A LAKE; FISHING LICENCES ISSUED'));
    if (s.quality - before.sq > 3) heads.push(G.L('KIDS ACTUALLY LEARNING; TEACHERS SUSPICIOUS'));
    if (n.trust < 25) heads.push(G.L('PUBLIC TRUST AT RECORD LOW; GOVERNMENT BLAMES "THE WEATHER"'));
    if (n.mpAnger >= 3) heads.push(G.L('MPs THREATEN TO "MOBILISE THE YOUTH" OVER PERK CUTS'));
    if (!heads.length) heads.push(G.pick([G.L('MTAA QUIET AS CITIZENS GO ABOUT THEIR HUSTLE'), G.L('LOCAL GOAT ELECTED CHAIR OF ROADS COMMITTEE (UNOPPOSED)'), G.L('MATATU PLAYS MUSIC SO LOUD IT ACHIEVES ORBIT')]));

    S.history = S.history || [];
    S.history.push(Sim.snapshot(S));

    return { ledger, chains, msgs, headline: heads[0], extraHeads: heads.slice(1, 3), sick, strike, revenue, debtSvc, pcost, avail, leak, eff };
  };
})();
