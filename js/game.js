/* Mwananchi — game controller: modes, days, missions, bosses, interactions, rendering */
(function () {
  'use strict';
  const G = window.G, W = G.World, FX = G.FX, Sim = G.Sim;

  const Game = (G.Game = {});
  const LOC = W.LOC;

  // ---------- civic notebook persistence ----------
  let codex = new Set();
  try { codex = new Set(JSON.parse(localStorage.getItem('mwananchi_codex') || '[]')); } catch (e) { /* storage unavailable */ }
  Game.codex = codex;
  Game.newCodex = new Set();
  Game.unlock = function (id) {
    if (!id || !G.CODEX[id] || codex.has(id)) return;
    codex.add(id); Game.newCodex.add(id);
    try { localStorage.setItem('mwananchi_codex', JSON.stringify([...codex])); } catch (e) { /* ignore */ }
    G.UI.toast('📓 Civic Notebook: "' + G.CODEX[id].t + '" unlocked (press N)', 'info', 4);
  };

  // ---------- campaign save (checkpoint each morning) ----------
  const SAVE_KEY = 'mwananchi_campaign_v1';
  const SAVE_FIELDS = ['day', 'nation', 'hospital', 'school', 'household', 'stats', 'pending', 'usedMemos', 'history', 'choices', 'carryBoss',
    'bonusHp', 'hopeMul', 'dmgMul', 'evidenceMul', 'enemyDmgMul', 'takenMul', 'agencyUsedDay', 'homeworkDay', 'lastReport', 'todayMemos'];
  Game.saveCampaign = function (S) {
    if (!S || S.mode !== 'campaign') return;
    const data = { v: 1, savedAt: Date.now(), avatar: S.avatar, hope: S.player ? S.player.hope : 0 };
    SAVE_FIELDS.forEach((k) => { if (S[k] !== undefined) data[k] = S[k]; });
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { /* storage unavailable */ }
  };
  Game.loadCampaign = function () {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!d || d.v !== 1 || !d.nation || !d.household || !d.avatar || !(d.day >= 1 && d.day <= Game.CAMPAIGN_DAYS)) return null;
      return d;
    } catch (e) { return null; }
  };
  Game.clearCampaign = function () { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } };
  Game.resumeCampaign = function () {
    const d = Game.loadCampaign();
    if (!d) return false;
    Game.newSession('campaign', d.avatar, d);
    return true;
  };

  // ---------- session ----------
  Game.newSession = function (mode, avatar, save) {
    FX.reset();
    const tb = document.getElementById('toasts'); if (tb) tb.innerHTML = '';
    W.build();
    const S = (G.S = {
      mode, day: 1, time: 0, dayLen: 240, night: 0,
      nation: Sim.newNation(), hospital: Sim.newHospital(), school: Sim.newSchool(), household: Sim.newHousehold(avatar.name),
      avatar, enemies: [], youths: [], projectiles: [], pickups: [], barricades: [], events: [],
      stats: { beaten: 0, saved: 0, lost: 0, bosses: 0, kos: 0, evidence: 0, quizzes: 0, quizCorrect: 0 },
      pending: [], usedMemos: [], history: [], t: 0, agencyUsedDay: 0, homeworkDay: 0, bonusHp: 0,
      hopeMul: 1, dmgMul: 1, evidenceMul: 1, enemyDmgMul: 1, takenMul: 1,
      passive: mode === 'sandbox' || mode === 'attract',
    });
    const look = { skin: avatar.skin, shirt: avatar.shirt, pants: avatar.pants, hat: avatar.hat, hatColor: avatar.hatColor, face: 'smile', shirtText: avatar.slogan || '' };
    S.player = G.makePlayer(look, LOC.home[0] + 0.5, LOC.home[1]);
    S.player.maxHp = Sim.playerMaxHp(S); S.player.hp = S.player.maxHp;
    S.history.push(Sim.snapshot(S));
    W.placePotholes(Sim.potholes(S.nation));
    Game.camSnap = true;
    if (mode === 'campaign' && save) {
      SAVE_FIELDS.forEach((k) => { if (save[k] !== undefined) S[k] = save[k]; });
      S.player.hope = save.hope || 0;
      Sim.clampAll(S);
      W.placePotholes(Sim.potholes(S.nation));
      Game.morning(S.lastReport || null, true);
    } else if (mode === 'campaign') Game.campaignStart();
    if (mode === 'boss') Game.bossRushStart();
    if (mode === 'rescue') Game.rescueStart();
    if (mode === 'sandbox') Game.sandboxStart();
    if (mode === 'attract') Game.attractStart();
    G.UI.showHUD(!S.passive);
    return S;
  };

  // =====================================================================
  // CAMPAIGN — 10 days in Mtaa
  // =====================================================================
  const PLAN = [null, ['raid', 'recruit'], ['recruit', 'sharks', 'raid'], ['goons', 'boss:tumbo'], ['raid', 'recruit', 'ghosts'], ['ghosts', 'recruit', 'sharks'],
    ['boss:tenda', 'goons'], ['goons', 'recruit', 'raid'], ['boss:sijui', 'ghosts'], ['recruit', 'raid', 'sharks'], ['boss:kiti', 'recruit']];
  Game.CAMPAIGN_DAYS = 10;

  Game.campaignStart = function () {
    const S = G.S;
    G.UI.showIntro(S, () => Game.morning(null));
  };

  Game.morning = function (report, resumed) {
    const S = G.S;
    W.placePotholes(Sim.potholes(S.nation));
    S.time = 0; S.night = 0; S.recruiterSpeedMul = 1;
    const p = S.player;
    p.maxHp = Sim.playerMaxHp(S);
    p.hp = Math.round(p.maxHp * (0.55 + S.household.familyHealth / 220));
    p.x = LOC.home[0] + 0.4; p.y = LOC.home[1]; p.state = 'idle'; p.tilt = 0; p.down = false; p.stunT = 0;
    Game.camSnap = true;
    S.enemies = []; S.youths = []; S.projectiles = []; S.pickups = []; S.events = []; Game.clearBarricades();
    // pick memos for today (a resumed save keeps the memos it already drew, so reloading can't reroll them)
    let memos = resumed && S.todayMemos ? S.todayMemos.map((id) => G.MEMOS.find((m) => m.id === id)).filter(Boolean) : null;
    if (!memos || !memos.length) memos = Game.pickMemos(S, S.day === 1 ? 1 : 2);
    S.todayMemos = memos.map((m) => m.id);
    S.lastReport = report || null;
    Game.saveCampaign(S);
    if (resumed) G.UI.toast('💾 Welcome back, ' + S.household.name + '. Picking up on Day ' + S.day + ' of ' + Game.CAMPAIGN_DAYS + '.', 'info', 4);
    G.UI.showNewspaper(S, report, () => {
      Game.runMemos(memos, () => { Game.planDay(); G.UI.dayBanner(S); });
    });
  };

  Game.pickMemos = function (S, n) {
    let pool = G.MEMOS.filter((m) => !S.usedMemos.includes(m.id));
    if (pool.length < n) { S.usedMemos = []; pool = G.MEMOS.slice(); }
    // nudge relevance
    const n0 = S.nation, h = S.hospital;
    const weight = (m) => 1 + (m.id === 'nurse_strike' && h.staff < 40 ? 3 : 0) + (m.id === 'overseas_deal' && n0.recruiterHeat > 50 ? 2 : 0) + (m.id === 'loan_apps' && S.household.debt > 0 ? 2 : 0) + (m.id === 'ghost_audit' && S.day >= 4 ? 1 : 0) + (m.id === 'wheelbarrows' && S.day <= 2 ? 3 : 0);
    const out = [];
    for (let k = 0; k < n && pool.length; k++) {
      const tot = pool.reduce((a, m) => a + weight(m), 0);
      let r = Math.random() * tot, chosen = pool[0];
      for (const m of pool) { r -= weight(m); if (r <= 0) { chosen = m; break; } }
      out.push(chosen); pool = pool.filter((m) => m !== chosen); S.usedMemos.push(chosen.id);
    }
    return out;
  };
  Game.runMemos = function (memos, done) {
    const S = G.S;
    const next = (i) => {
      if (i >= memos.length) return done();
      G.UI.showMemo(S, memos[i], (opt) => {
        Game.applyChoice(S, memos[i], opt);
        next(i + 1);
      });
    };
    next(0);
  };
  Game.applyChoice = function (S, memo, opt) {
    Sim.applyFx(S, opt.fx);
    if (opt.later) opt.later.forEach((l) => S.pending.push({ in: l.in, fx: l.fx, msg: l.msg }));
    if (memo.codex) Game.unlock(memo.codex);
    S.choices = S.choices || [];
    S.choices.push({ day: S.day, title: memo.title, choice: opt.label });
  };

  Game.planDay = function () {
    const S = G.S, n = S.nation;
    let plan = (PLAN[S.day] || ['raid', 'recruit']).slice();
    if (S.carryBoss) { plan.unshift('boss:' + S.carryBoss); S.carryBoss = null; }
    if (S.household.debt > 300 && !plan.includes('sharks')) plan.push('sharks');
    if (n.mpAnger >= 2 && !plan.includes('goons')) plan.push('goons');
    if (n.recruiterHeat > 68 && !plan.includes('recruit')) plan.push('recruit');
    plan = [...new Set(plan)].slice(0, 4);
    S.events = plan.map((id, i) => Game.makeEvent(id, 3 + i * 38));
  };

  // ---------- events ----------
  const EV = {
    raid: { title: 'Inflation Raid at the Market', icon: '📈', loc: 'market', desc: 'Price-hike monsters are terrorising Mama Mboga\'s stalls. Clear them out!', codex: 'inflation' },
    sharks: { title: 'Loan Sharks at the Kiosk', icon: '📱', loc: 'kiosk', desc: 'Haraka Loans agents are hounding debtors (maybe you). Chase them off!', codex: 'loanapps' },
    recruit: { title: 'Recruitment Drive at the Bus Stage', icon: '🛂', loc: 'stage', desc: 'Fake-job agents are luring youths onto the "Overseas Jobs Express". Hit agents to free youths — or press E near a youth to warn them first.', codex: 'trafficking' },
    goons: { title: 'Hired Goons at the Ministry', icon: '📢', loc: 'plaza', desc: 'An MP has paid a crowd to "express displeasure". Break it up!', codex: 'handouts' },
    ghosts: { title: 'Ghost Workers at the Hospital', icon: '👻', loc: 'hospital', desc: 'Payroll phantoms are haunting the hospital — collecting salaries, treating nobody.', codex: 'ghostworkers' },
  };
  const BOSS_LOC = { tumbo: 'market', tenda: 'hospital', sijui: 'plaza', kiti: 'cross' };

  Game.makeEvent = function (id, startAt) {
    if (id.startsWith('boss:')) {
      const b = id.split(':')[1], B = G.BOSSES[b], l = LOC[BOSS_LOC[b]];
      return { id, type: 'boss', bossId: b, title: 'BOSS: ' + B.name, icon: '👑', desc: B.title + ' — ' + B.moves, x: l[0], y: l[1], state: 'pending', startAt, enemies: [] };
    }
    const d = EV[id], l = LOC[d.loc];
    return { id, type: id, title: d.title, icon: d.icon, desc: d.desc, codex: d.codex, x: l[0], y: l[1], state: 'pending', startAt, enemies: [], queue: [] };
  };

  Game.freeSpot = function (x, y, rad) {
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * rad;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (!W.isSolid(px, py) && !W.isSolid(px + 0.3, py) && !W.isSolid(px, py + 0.3) && !W.isSolid(px - 0.3, py) && !W.isSolid(px, py - 0.3)) return [px, py];
    }
    return [x, y];
  };
  Game.spawnEnemy = function (type, x, y, ev, extra) {
    const S = G.S;
    const [px, py] = Game.freeSpot(x, y, 2.5);
    const e = G.makeEnemy(type, px, py, extra);
    S.enemies.push(e);
    if (ev) ev.enemies.push(e);
    FX.burst(px, py, 0.3, 6, ['#ecf0f1', '#bdc3c7'], 2);
    return e;
  };
  const YOUTH_SOURCES = [[1.5, 15.5], [15.5, 1.5], [15.5, 30.5], [30.5, 15.5], [6.5, 26.5], [10.5, 17.5], [26.5, 13.5]];
  Game.spawnYouth = function (ev) {
    const S = G.S;
    const src = G.pick(YOUTH_SOURCES);
    const dest = Game.freeSpot(LOC.stage[0], LOC.stage[1] + 1, 2.2);
    const y = G.makeYouth(src[0] + G.rand(-0.3, 0.3), src[1] + G.rand(-0.3, 0.3), dest);
    if (ev) { y.ev = ev; ev.youths = (ev.youths || 0) + 1; }
    S.youths.push(y);
    // informed youths already know the red flags
    if (Math.random() < S.nation.awareness / 160) { y.state = 'walk'; y.preAware = true; }
    return y;
  };

  Game.activate = function (ev) {
    const S = G.S, n = S.nation;
    ev.state = 'active';
    G.sfx('alert');
    if (ev.type !== 'boss') G.UI.toast(ev.icon + ' ' + ev.title, 'warn', 4);
    else G.UI.toast('👑 A boss has appeared: ' + G.BOSSES[ev.bossId].name + '. Head to the marker!', 'warn', 5);
    const d = S.day;
    switch (ev.type) {
      case 'raid': {
        const cnt = G.clamp(4 + Math.round((n.costIndex - 1) * 12) + Math.floor(d / 3), 4, 10);
        for (let i = 0; i < cnt; i++) Game.spawnEnemy('imp', ev.x, ev.y, ev);
        if (n.costIndex > 1.05 || d >= 4) Game.spawnEnemy('golem', ev.x, ev.y, ev);
        break;
      }
      case 'sharks': {
        const cnt = G.clamp(2 + Math.round(S.household.debt / 900) + (n.policies.lenderRules ? -1 : 1), 2, 5);
        for (let i = 0; i < cnt; i++) Game.spawnEnemy('shark', ev.x, ev.y, ev);
        Game.spawnEnemy('imp', ev.x, ev.y, ev);
        break;
      }
      case 'goons': {
        const cnt = G.clamp(3 + Math.round(n.mpAnger) + Math.floor(d / 4), 3, 8);
        for (let i = 0; i < cnt; i++) Game.spawnEnemy('goon', ev.x, ev.y, ev);
        break;
      }
      case 'ghosts': {
        const cnt = G.clamp(Math.round(2 + n.corruption / 20) - (n.policies.payrollAudit ? 2 : 0), 2, 7);
        for (let i = 0; i < cnt; i++) Game.spawnEnemy('ghost', ev.x, ev.y, ev);
        break;
      }
      case 'recruit': {
        const ny = G.clamp(3 + Math.floor(n.recruiterHeat / 18), 3, 8), nr = G.clamp(1 + Math.floor(n.recruiterHeat / 28), 1, 4);
        ev.queue = [];
        for (let i = 0; i < ny; i++) ev.queue.push({ at: S.time + i * 2.6, kind: 'youth' });
        for (let i = 0; i < nr; i++) ev.queue.push({ at: S.time + 3 + i * 5, kind: 'rec' });
        ev.youths = 0;
        break;
      }
    }
  };

  Game.updateEvents = function (dt) {
    const S = G.S, p = S.player;
    for (const ev of S.events) {
      if (ev.state === 'pending' && S.time >= ev.startAt) Game.activate(ev);
      if (ev.state !== 'active') continue;
      if (ev.queue && ev.queue.length) {
        ev.queue = ev.queue.filter((q) => {
          if (S.time < q.at) return true;
          if (q.kind === 'youth') Game.spawnYouth(ev);
          else { const r = Game.spawnEnemy('recruiter', 27, 22.6, ev); r.aggro = true; }
          return false;
        });
      }
      if (ev.type === 'boss') {
        if (!ev.spawned && Math.hypot(p.x - ev.x, p.y - ev.y) < 7.5 && p.state !== 'ko') Game.spawnBoss(ev);
        if (ev.spawned && ev.enemies[0] && ev.enemies[0].dead) Game.completeEvent(ev);
        continue;
      }
      if (ev.type === 'recruit') {
        const mine = S.youths.filter((y) => y.ev === ev);
        const unresolved = mine.filter((y) => y.state === 'walk' || y.state === 'wait' || y.state === 'lured');
        if (!ev.queue.length && unresolved.length === 0) {
          ev.enemies.forEach((e) => { if (!e.dead) { e.dead = true; e.deadT = 0.6; e.alpha = 0; FX.burst(e.x, e.y, 0.5, 8, ['#555', '#888'], 2); } });
          Game.completeEvent(ev);
        }
        continue;
      }
      if (ev.enemies.length && ev.enemies.every((e) => e.dead)) Game.completeEvent(ev);
    }
  };

  Game.completeEvent = function (ev) {
    const S = G.S, p = S.player;
    ev.state = 'done';
    let reward = 120 + S.day * 15;
    if (ev.type === 'recruit') {
      const mine = S.youths.filter((y) => y.ev === ev);
      const lost = mine.filter((y) => y.state === 'lost').length;
      ev.result = (ev.youths - lost) + '/' + ev.youths + ' safe';
      if (lost === 0) { G.UI.toast('🛂 Every youth made it home safe. Recruiters gave up for today.', 'good', 4); reward += 150; S.nation.awareness += 4; }
      else G.UI.toast('🛂 Drive over: ' + ev.result + '. ' + lost + ' boarded the van.', 'bad', 5);
    } else if (ev.type !== 'boss') G.UI.toast('✅ ' + ev.title + ' — cleared!', 'good', 3);
    for (let i = 0; i < 4; i++) G.spawnPickup(S, 'coin', p.x + G.rand(-1, 1), p.y + G.rand(-1, 1), Math.round(reward / 4));
    p.hope = Math.min(100, p.hope + 15);
    G.sfx('good');
    if (ev.codex) Game.unlock(ev.codex);
    if (S.mode === 'campaign' && S.events.every((e) => e.state === 'done' || e.state === 'failed'))
      setTimeout(() => G.UI.toast('🌙 All clear for today. Head HOME (E at the door) to sleep — or explore & manage buildings.', 'info', 6), 1500);
  };

  // ---------- day end ----------
  Game.endDay = function () {
    const S = G.S;
    if (S.ending) return;
    S.ending = true;
    const notes = [];
    for (const ev of S.events) {
      if (ev.state === 'done') continue;
      if (ev.state === 'pending') continue;
      ev.state = 'failed';
      if (ev.type === 'recruit') {
        const lured = S.youths.filter((y) => y.ev === ev && y.state === 'lured');
        lured.forEach((y) => { S.stats.lost++; });
        if (lured.length) notes.push('😔 ' + lured.length + ' youth(s) were driven off in the van overnight.');
        S.nation.recruiterHeat += 4;
      } else if (ev.type === 'boss') {
        if (ev.spawned && ev.enemies[0] && !ev.enemies[0].dead) { notes.push('👑 ' + G.BOSSES[ev.bossId].name + ' got away. He\'ll be back tomorrow.'); S.carryBoss = ev.bossId; S.nation.trust -= 3; }
        else if (!ev.spawned) { notes.push('👑 You skipped ' + G.BOSSES[ev.bossId].name + '. He\'ll be back tomorrow.'); S.carryBoss = ev.bossId; }
      } else if (ev.type === 'raid') { notes.push('📈 The market raid went unchecked — vendors raised prices.'); S.nation.costIndex += 0.02; }
      else if (ev.type === 'goons') { notes.push('📢 The hired goons scared shoppers away.'); S.nation.trust -= 2; }
      else if (ev.type === 'ghosts') { notes.push('👻 Ghost workers collected another day\'s pay.'); S.nation.treasury -= 0.5; }
      else if (ev.type === 'sharks') { notes.push('📱 The loan sharks kept texting everyone\'s mothers.'); }
    }
    Sim.clampAll(S);
    G.UI.fadeOut(() => {
      const report = Sim.tick(S);
      report.notes = notes;
      S.lastReport = report;
      S.enemies = []; S.youths = []; S.projectiles = []; S.pickups = []; Game.clearBarricades();
      S.ending = false;
      const finished = S.day >= Game.CAMPAIGN_DAYS;
      G.UI.showRipple(S, report, () => {
        if (finished) { G.UI.showFinal(S); return; }
        S.day++;
        if (S.nation.trust < 8) { G.UI.showFinal(S, 'collapse'); return; }
        Game.morning(report);
      });
    });
  };

  // ---------- KO ----------
  Game.onPlayerKO = function () {
    const S = G.S;
    S.stats.kos++;
    G.sfx('bad');
    FX.text(S.player.x, S.player.y, 2.6, 'K.O.!', '#e74c3c', 30, { life: 1.5, max: 1.5 });
    if (S.mode === 'boss') { setTimeout(() => G.UI.showBossRetry(), 1300); return; }
    if (S.mode === 'rescue') {
      setTimeout(() => { const p = S.player; p.hp = p.maxHp; p.state = 'idle'; p.tilt = 0; p.down = false; p.inv = 2; p.x = 21.5; p.y = 24.5; Game.camSnap = true; G.UI.toast('Back on your feet! Youths still need you.', 'info', 3); }, 1800);
      return;
    }
    setTimeout(() => {
      const p = S.player, hh = S.household, h = S.hospital;
      const fee = G.HOSP_FEES[h.fee];
      const pick = Math.round(hh.wallet * 0.1);
      hh.wallet -= pick;
      let msg = '🏥 Knocked out! Someone carried you to Mtaa Hospital.';
      if (pick > 0) msg += ' (−Sh ' + pick + ' "lost" while you were out.)';
      if (h.staff < 25) msg += ' Nurses on strike — you patched yourself up.';
      else if (fee) { if (hh.wallet >= fee) { hh.wallet -= fee; msg += ' Fee: Sh ' + fee + '.'; } else { hh.debt += fee; msg += ' You couldn\'t pay the Sh ' + fee + ' fee — Haraka Loans "helped".'; } }
      const heal = h.staff < 25 ? 0.35 : 0.35 + h.quality / 160;
      p.hp = Math.round(p.maxHp * heal); p.state = 'idle'; p.tilt = 0; p.down = false; p.inv = 2;
      const d = W.buildings.find((b) => b.id === 'hospital').door;
      p.x = d[0] + 0.5; p.y = d[1] + 0.8; Game.camSnap = true;
      S.time = Math.min(S.dayLen - 5, S.time + 15);
      G.UI.toast(msg + ' Healed to ' + Math.round(heal * 100) + '% (hospital quality ' + Math.round(h.quality) + ').', 'bad', 7);
      Game.unlock('health');
    }, 1600);
  };

  // =====================================================================
  // BOSSES
  // =====================================================================
  Game.spawnBoss = function (ev) {
    const S = G.S;
    ev.spawned = true;
    const B = G.BOSSES[ev.bossId];
    const [bx, by] = Game.freeSpot(ev.x, ev.y, 1.5);
    const look = Object.assign({}, G.LOOKS[B.look]);
    const hpMul = S.mode === 'boss' ? 1 : 0.9 + S.day * 0.02;
    const e = { kind: 'enemy', boss: true, bossId: ev.bossId, B, def: { coins: [120, 220], codex: B.codex, quips: [] }, look, x: bx, y: by, z: 0, vx: 0, vy: 0,
      yaw: Math.atan2(S.player.y - by, S.player.x - bx), r: 0.32 * look.scale, hp: Math.round(B.hp * hpMul), maxHp: Math.round(B.hp * hpMul), state: 'idle', st: 0,
      flash: 0, aggro: true, heavy: true, impunity: Sim.impunity(S.nation), seed: Math.random() * 6, atkCd: 1.6, hitCount: 0, arena: [ev.x, ev.y], quipT: 5 };
    S.enemies.push(e); ev.enemies.push(e);
    S.boss = e;
    FX.burst(bx, by, 0.5, 20, ['#f1c40f', '#fff', '#e74c3c'], 4);
    G.sfx('boss');
    G.UI.showBossIntro(S, e);
    Game.unlock(B.codex);
    Game.unlock('impunity');
  };

  Game.onBossDefeated = function (e) {
    const S = G.S;
    S.stats.bosses++;
    S.boss = null;
    FX.shake = 18;
    FX.text(e.x, e.y, 3, 'DEFEATED!', '#f1c40f', 34, { life: 2, max: 2 });
    G.sfx('good');
    S.enemies.forEach((o) => { if (!o.dead && (o.type === 'goon' || o.type === 'commission' || o.type === 'ghost')) { o.dead = true; o.deadT = 0; FX.burst(o.x, o.y, 1, 6, ['#fff'], 2); } });
    if (S.mode === 'campaign') { S.nation.trust += 5; S.nation.corruption -= 3; Sim.clampAll(S); }
    setTimeout(() => G.UI.showBossDefeat(S, e, () => { if (S.mode === 'boss') Game.bossRushNext(); }), 1400);
  };

  Game.clearBarricades = function () {
    const S = G.S;
    if (!S || !S.barricades) return;
    S.barricades.forEach((b) => { if (W.solid[b.y] && W.solid[b.y][b.x] === 2) W.solid[b.y][b.x] = 0; });
    S.barricades = [];
  };

  function bossMove(e, tx, ty, spd, dt) {
    const dx = tx - e.x, dy = ty - e.y, l = Math.hypot(dx, dy);
    if (l < 0.05) return 0;
    G.World.move(e, dx / l * spd * dt, dy / l * spd * dt);
    e.yaw += G.angDiff(e.yaw, Math.atan2(dy, dx)) * Math.min(1, dt * 8);
    return l;
  }
  function aliveCount(S, type) { return S.enemies.filter((o) => !o.dead && o.type === type).length; }
  function addMinion(S, type, x, y) {
    const ev = S.events.find((v) => v.type === 'boss' && v.state === 'active');
    const m = Game.spawnEnemy(type, x, y, null); m.aggro = true; m.minion = true;
    return m;
  }

  G.updateBoss = function (e, dt, S) {
    const p = S.player, B = e.B;
    const dP = G.dist(e, p), toP = Math.atan2(p.y - e.y, p.x - e.x);
    const enraged = e.hp < e.maxHp * 0.5;
    e.st -= dt; e.atkCd -= dt * (enraged ? 1.35 : 1);
    e.quipT -= dt;
    if (e.quipT <= 0 && e.state === 'idle') { e.quipT = G.rand(6, 10); G.say(e, G.pick(QUIPS[e.bossId]), 2.5); }
    if (S.cinematic) { G.walkPose(e, dt, false); return; }
    if (p.state === 'ko') { G.walkPose(e, dt, false); e.pose.aL = -2.9; e.pose.aR = -2.9; e.expr = 'grin'; return; }
    const AI = BOSS_AI[e.bossId];
    if (e.state === 'idle') {
      const keep = AI.keep || 2.0;
      if (dP > keep) { bossMove(e, p.x, p.y, B.speed * (enraged ? 1.2 : 1), dt); G.walkPose(e, dt, true, B.speed); }
      else { e.yaw += G.angDiff(e.yaw, toP) * Math.min(1, dt * 6); G.walkPose(e, dt, false); }
      if (e.atkCd <= 0) { AI.choose(e, S, dP, enraged); }
      return;
    }
    AI.run(e, S, dt, dP, toP, enraged);
  };

  const QUIPS = {
    tumbo: ['Vote for me and I will... vote for me!', 'Development is COMING!™', 'I have donated 1,000 wheelbarrows!', 'Who is this mwananchi?!'],
    tenda: ['Invoice attached!', 'That road? It\'s... spiritual.', 'My cousin approved it.', 'Prices are "market rate"'],
    sijui: ['Not my docket!', 'We have formed a committee.', 'I was on leave.', 'Ask the other ministry.'],
    kiti: ['The chair is mine!', 'Term limits are a suggestion.', 'I am the system!', 'Elections? Postponed!'],
  };

  const BOSS_AI = {
    tumbo: {
      keep: 2.2,
      choose(e, S, dP, en) {
        const r = Math.random();
        if (aliveCount(S, 'goon') < 2 && r < 0.3) { e.state = 'handout'; e.st = 0.7; G.say(e, 'Hired crowd, ASSEMBLE!', 1.6); }
        else if (dP > 3 || r < 0.55) { e.state = 'bumpWind'; e.st = 0.7; e.dir = Math.atan2(S.player.y - e.y, S.player.x - e.x); G.say(e, 'BELLY OF DEVELOPMENT!', 1.4); FX.mark(e.x + Math.cos(e.dir) * 2.5, e.y + Math.sin(e.dir) * 2.5, 1.2, 0.7); }
        else { e.state = 'promise'; e.st = 0.45; G.say(e, 'I PROMISE YOU...', 1.2); }
      },
      run(e, S, dt, dP, toP, en) {
        G.walkPose(e, dt, false);
        if (e.state === 'bumpWind') { e.tilt = -0.25; e.yaw = e.dir; e.x += Math.sin(S.t * 60) * 0.01; if (e.st <= 0) { e.state = 'bump'; e.st = 0.5; e.hitDone = false; } return; }
        if (e.state === 'bump') {
          e.tilt = 0.35; e.yaw = e.dir; e.pose.aL = 0.6; e.pose.aR = 0.6;
          const ox = e.x, oy = e.y;
          G.World.move(e, Math.cos(e.dir) * 9.5 * dt, Math.sin(e.dir) * 9.5 * dt);
          if (Math.random() < 0.5) FX.burst(e.x, e.y, 0.1, 2, ['#d5c4a1'], 1.5);
          if (!e.hitDone && G.dist(e, S.player) < 1.3) { e.hitDone = true; G.Combat.damagePlayer(S.player, 16, e, { kb: 9, down: true }); }
          if (e.st <= 0 || (Math.abs(e.x - ox) + Math.abs(e.y - oy) < 0.001)) { e.state = 'rec'; e.st = 0.8; e.tilt = 0; if (e.st > 0) FX.shake = 6; }
          return;
        }
        if (e.state === 'promise') {
          e.pose.aR = -2.6;
          if (e.st <= 0) {
            const n = en ? 5 : 3;
            for (let i = 0; i < n; i++) { const a = toP + (i - (n - 1) / 2) * 0.32; const pr = G.shoot(S, e, a, 'bubble'); pr.text = G.pick(B_PROM()); }
            G.sfx('swing'); e.state = 'rec'; e.st = 0.7;
          }
          return;
        }
        if (e.state === 'handout') {
          e.pose.aL = -2.9; e.pose.aR = -2.9;
          if (e.st <= 0) {
            for (let i = 0; i < 2; i++) {
              const tx = S.player.x + G.rand(-2.5, 2.5), ty = S.player.y + G.rand(-2.5, 2.5);
              const a = Math.atan2(ty - e.y, tx - e.x), d = Math.hypot(tx - e.x, ty - e.y);
              G.shoot(S, e, a, 'cash', { spd: d / 0.8, life: 1.0, land: 0.2, dmg: 0, onLand: (pr) => { const m = addMinion(S, 'goon', pr.x, pr.y); G.say(m, 'Sh 200? I\'m in!', 1.5); } });
            }
            e.state = 'rec'; e.st = 0.6;
          }
          return;
        }
        if (e.state === 'rec') { e.tilt = 0; if (e.st <= 0) { e.state = 'idle'; e.atkCd = G.rand(1.2, 2.0); } }
      },
    },
    tenda: {
      keep: 3.5,
      choose(e, S, dP, en) {
        const r = Math.random();
        if (r < 0.4) { e.state = 'invoice'; e.st = 0.45; e.shots = en ? 3 : 2; G.say(e, 'Please find attached invoice', 1.4); }
        else if (r < 0.65 && S.barricades.length < 6) { e.state = 'road'; e.st = 0.6; G.say(e, 'GHOST ROAD: 100% paid, 0% built!', 2); }
        else { e.state = 'vanish'; e.st = 0.35; G.say(e, 'Kitu kidogo...', 1.2); }
      },
      run(e, S, dt, dP, toP, en) {
        G.walkPose(e, dt, false);
        const p = S.player;
        if (e.state === 'invoice') {
          e.yaw = toP; e.pose.aR = -1.8 * (1 - Math.max(0, e.st) / 0.45);
          if (e.st <= 0) { const pr = G.shoot(S, e, toP, 'invoice'); pr.split = pr.life - 0.45; G.sfx('paper'); e.shots--; if (e.shots > 0) e.st = 0.35; else { e.state = 'rec'; e.st = 0.5; } }
          return;
        }
        if (e.state === 'road') {
          e.pose.aL = -2.6;
          if (e.st <= 0) {
            const base = Math.atan2(e.y - p.y, e.x - p.x);
            for (let k = -2; k <= 2; k++) {
              const a = base + k * 0.5;
              const bx = Math.floor(p.x + Math.cos(a) * 1.8), by = Math.floor(p.y + Math.sin(a) * 1.8);
              if (bx < 1 || by < 1 || bx > 30 || by > 30 || W.solid[by][bx]) continue;
              if (Math.floor(p.x) === bx && Math.floor(p.y) === by) continue;
              if (Math.floor(e.x) === bx && Math.floor(e.y) === by) continue;
              W.solid[by][bx] = 2; S.barricades.push({ x: bx, y: by, life: 6, hp: 3 });
              FX.burst(bx + 0.5, by + 0.5, 0.5, 6, ['#e67e22', '#fff'], 2);
            }
            Game.unlock('tenders');
            e.state = 'rec'; e.st = 0.5;
          }
          return;
        }
        if (e.state === 'vanish') {
          e.alpha = Math.max(0, e.st / 0.35);
          if (e.st <= 0) {
            const a = p.yaw + Math.PI;
            const [nx, ny] = Game.freeSpot(p.x + Math.cos(a) * 1.3, p.y + Math.sin(a) * 1.3, 0.5);
            FX.burst(e.x, e.y, 1, 10, ['#8e44ad', '#f1c40f'], 3);
            e.x = nx; e.y = ny; e.alpha = 1; e.yaw = Math.atan2(p.y - ny, p.x - nx);
            FX.burst(e.x, e.y, 1, 10, ['#8e44ad', '#f1c40f'], 3);
            e.state = 'stab'; e.st = 0.4; FX.text(e.x, e.y, 2.8, '!', '#e74c3c', 26, { life: 0.4, max: 0.4, vz: 0 });
          }
          return;
        }
        if (e.state === 'stab') {
          e.yaw = Math.atan2(p.y - e.y, p.x - e.x); e.pose.aR = 0.6;
          if (e.st <= 0) { e.pose.aR = -1.7; if (G.dist(e, p) < 1.9) G.Combat.damagePlayer(p, 14, e, { kb: 5 }); e.state = 'rec'; e.st = 0.55; }
          return;
        }
        if (e.state === 'rec') { e.alpha = 1; if (e.st <= 0) { e.state = 'idle'; e.atkCd = G.rand(1.0, 1.8); } }
      },
    },
    sijui: {
      keep: 2.6,
      choose(e, S, dP, en) {
        const r = Math.random();
        if (aliveCount(S, 'commission') < 2 && r < 0.35) { e.state = 'commission'; e.st = 0.7; G.say(e, 'I hereby form a COMMISSION OF INQUIRY!', 2); }
        else if (r < 0.7) { e.state = 'presser'; e.st = 0.85; G.say(e, 'PRESS CONFERENCE!', 1.4); FX.mark(e.x, e.y, 3.2, 0.85, 'rgba(241,196,15,'); }
        else if (dP < 2.4) { e.state = 'slap'; e.st = 0.45; }
        else { e.state = 'idle'; e.atkCd = 0.6; }
      },
      run(e, S, dt, dP, toP, en) {
        G.walkPose(e, dt, false);
        if (e.state === 'commission') {
          e.pose.aL = -2.7; e.pose.aR = -2.7;
          if (e.st <= 0) { for (let i = 0; i < (en ? 3 : 2); i++) { const m = addMinion(S, 'commission', e.x + G.rand(-2, 2), e.y + G.rand(-2, 2)); G.say(m, 'We shall look into it', 1.6); } Game.unlock('commissions'); e.state = 'rec'; e.st = 0.5; }
          return;
        }
        if (e.state === 'presser') {
          e.pose.aR = -2.9; e.pose.aL = -0.4;
          if (e.st <= 0) { const n = en ? 14 : 10; for (let i = 0; i < n; i++) G.shoot(S, e, (i / n) * Math.PI * 2 + S.t, 'mic'); G.sfx('special'); e.state = 'rec'; e.st = 0.8; }
          return;
        }
        if (e.state === 'slap') {
          e.yaw = toP; e.pose.aR = 0.8;
          if (e.st <= 0) { e.pose.aR = -1.6; if (dP < 2.0) G.Combat.damagePlayer(S.player, 11, e, { kb: 4 }); e.state = 'rec'; e.st = 0.5; }
          return;
        }
        if (e.state === 'rec') { if (e.st <= 0) { e.state = 'idle'; e.atkCd = G.rand(1.0, 1.8); } }
      },
    },
    kiti: {
      keep: 2.4,
      choose(e, S, dP, en) {
        const r = Math.random();
        if (e.hp < e.maxHp * 0.7 && (e.extends || 0) < 3 && r < 0.3) { e.state = 'extend'; e.st = 3.0; e.chHits = 0; e.extends = (e.extends || 0) + 1; G.say(e, 'TERM EXTENSION IN PROGRESS...', 3); G.UI.toast('⚠️ Mzee Kiti is extending his term! Hit him 3 times to send it to court!', 'warn', 3); }
        else if (r < 0.5) { e.state = 'jump'; e.st = 0.9; e.from = [e.x, e.y]; e.to = [S.player.x, S.player.y]; e.markRef = FX.mark(S.player.x, S.player.y, 2.2, 0.9); G.say(e, 'THE CHAIR DESCENDS!', 1.2); }
        else if (r < 0.7 && aliveCount(S, 'ghost') + aliveCount(S, 'goon') < 4) { e.state = 'summon'; e.st = 0.7; G.say(e, 'SYSTEM, ARISE!', 1.5); }
        else { e.state = 'spin'; e.st = 1.6; e.tick = 0; G.say(e, 'Musical chairs!', 1.2); }
      },
      run(e, S, dt, dP, toP, en) {
        G.walkPose(e, dt, false);
        const p = S.player;
        if (e.state === 'jump') {
          const k = 1 - Math.max(0, e.st) / 0.9;
          e.x = G.lerp(e.from[0], e.to[0], k); e.y = G.lerp(e.from[1], e.to[1], k); e.z = Math.sin(k * Math.PI) * 3;
          e.pose.aL = -2.8; e.pose.aR = -2.8;
          if (e.st <= 0) {
            e.z = 0;
            if (W.isSolid(e.x, e.y)) { const [fx, fy] = Game.freeSpot(e.x, e.y, 2); e.x = fx; e.y = fy; }
            FX.ring(e.x, e.y, 0.3, 2.4, 0.4, '#f1c40f'); FX.shake = 16; G.sfx('heavy');
            if (G.dist(e, p) < 2.3) G.Combat.damagePlayer(p, 22, e, { kb: 8, down: true });
            e.state = 'rec'; e.st = 0.9;
          }
          return;
        }
        if (e.state === 'extend') {
          e.pose.aL = -3; e.pose.aR = -3; e.pose.sL = 0.6; e.pose.sR = -0.6;
          e.healT = (e.healT || 0) + dt;
          if (e.healT > 0.3) { e.healT = 0; const h = Math.round(e.maxHp * 0.03); e.hp = Math.min(e.maxHp, e.hp + h); FX.text(e.x, e.y, 3.2, '+' + h + ' TERM', '#2ecc71', 14); }
          if (e.st <= 0) { e.state = 'rec'; e.st = 0.4; G.say(e, 'Another 5 years!', 2); }
          return;
        }
        if (e.state === 'summon') {
          e.pose.aL = -2.8; e.pose.aR = -2.8;
          if (e.st <= 0) { addMinion(S, 'ghost', e.x + 1.5, e.y); addMinion(S, 'ghost', e.x - 1.5, e.y); addMinion(S, 'goon', e.x, e.y + 1.5); e.state = 'rec'; e.st = 0.5; }
          return;
        }
        if (e.state === 'spin') {
          e.yaw += dt * 18; e.pose.sL = 1.4; e.pose.sR = -1.4;
          bossMove(e, p.x, p.y, 3.0, dt); e.yaw += dt * 18;
          e.tick -= dt;
          if (e.tick <= 0 && G.dist(e, p) < 1.6) { e.tick = 0.4; G.Combat.damagePlayer(p, 9, e, { kb: 5 }); }
          if (e.st <= 0) { e.state = 'rec'; e.st = 0.8; }
          return;
        }
        if (e.state === 'stunned') { e.expr = 'ko'; e.tilt = -0.4; if (e.st <= 0) { e.tilt = 0; e.state = 'idle'; e.atkCd = 1; } return; }
        if (e.state === 'rec') { if (e.st <= 0) { e.state = 'idle'; e.atkCd = G.rand(1.0, 1.7); } }
      },
    },
  };
  function B_PROM() { return G.BOSSES.tumbo.promises; }

  // boss on-hit hooks (docket teleport, term-extension interruption)
  G.bossOnHit = function (e, S) {
    if (e.bossId === 'sijui') {
      e.hitCount++;
      if (e.hitCount >= 5 && e.state !== 'presser') {
        e.hitCount = 0;
        FX.burst(e.x, e.y, 1, 12, ['#95a5a6', '#fff'], 3);
        const [nx, ny] = Game.freeSpot(e.arena[0] + G.rand(-4, 4), e.arena[1] + G.rand(-3, 3), 1);
        e.x = nx; e.y = ny; e.state = 'rec'; e.st = 0.6;
        FX.text(e.x, e.y, 3.2, 'NOT MY DOCKET!', '#f39c12', 22, { life: 1.4, max: 1.4 });
        G.sfx('dodge');
      }
    }
    if (e.bossId === 'kiti' && e.state === 'extend') {
      e.chHits = (e.chHits || 0) + 1;
      if (e.chHits >= 3) {
        e.state = 'stunned'; e.st = 1.8;
        FX.text(e.x, e.y, 3.4, 'COURT: UNCONSTITUTIONAL!', '#2ecc71', 22, { life: 1.6, max: 1.6 });
        G.sfx('good'); FX.shake = 10;
      }
    }
  };

  // =====================================================================
  // BOSS RUSH — Political Showdown
  // =====================================================================
  const REFORMS = [
    { icon: '🔍', name: 'Fund the Auditor-General', desc: 'Corruption −15 → bosses\' Impunity armour drops.', fx: (S) => { S.nation.corruption -= 15; } },
    { icon: '🌐', name: 'Open Contracting Portal', desc: 'Publish every tender. Impunity −8%, corruption −5.', fx: (S) => { S.nation.policies.openContracting = true; S.nation.corruption -= 5; } },
    { icon: '🏠', name: 'Lifestyle Audits', desc: 'Big houses on small salaries get questions. Impunity −6%, corruption −6.', fx: (S) => { S.nation.policies.lifestyleAudit = true; S.nation.corruption -= 6; } },
    { icon: '📰', name: 'Free Press Act', desc: 'Journalists dig deeper: minions drop EVIDENCE twice as often.', fx: (S) => { S.evidenceMul *= 2; } },
    { icon: '🏥', name: 'Universal Health Cover', desc: '+35 max HP and a full heal.', fx: (S) => { S.bonusHp += 35; S.player.maxHp = Sim.playerMaxHp(S); S.player.hp = S.player.maxHp; } },
    { icon: '📚', name: 'Civic Education', desc: 'An informed public: HOPE fills 50% faster.', fx: (S) => { S.hopeMul *= 1.5; } },
    { icon: '📣', name: 'Whistleblower Protection', desc: 'Insiders speak up. Impunity −4%, corruption −6.', fx: (S) => { S.nation.policies.whistleblower = true; S.nation.corruption -= 6; } },
    { icon: '🧰', name: 'Youth Jobs Programme', desc: 'Fewer desperate youths for hire: minions hit 25% softer.', fx: (S) => { S.enemyDmgMul *= 0.75; } },
    { icon: '⚖️', name: 'Independent Courts', desc: 'Justice with teeth: your hits +20%.', fx: (S) => { S.dmgMul *= 1.2; } },
  ];
  Game.bossRushStart = function () {
    const S = G.S;
    S.nation.corruption = 66; S.bossIdx = 0; S.rushT = 0; S.dayLen = 1e9;
    S.player.x = 13; S.player.y = 15.5; S.player.hope = 50;
    S.usedReforms = [];
    Game.bossRushPrep();
  };
  Game.bossRushPrep = function () {
    const S = G.S;
    const pool = G.shuffle(REFORMS.filter((r) => !S.usedReforms.includes(r.name))).slice(0, 3);
    G.UI.showReforms(S, pool, (r) => {
      S.usedReforms.push(r.name); r.fx(S); Sim.clampAll(S);
      S.player.maxHp = Sim.playerMaxHp(S);
      S.player.hp = Math.min(S.player.maxHp, S.player.hp + S.player.maxHp * 0.5);
      const id = G.BOSS_ORDER[S.bossIdx];
      const ev = Game.makeEvent('boss:' + id, 0);
      ev.x = LOC.cross[0]; ev.y = LOC.cross[1] - 2.5;
      S.events = [ev]; Game.activate(ev);
      S.player.x = ev.x - 4; S.player.y = ev.y + 3; Game.camSnap = true;
    });
  };
  Game.bossRushNext = function () {
    const S = G.S;
    S.bossIdx++;
    S.enemies = []; S.projectiles = []; Game.clearBarricades();
    if (S.bossIdx >= G.BOSS_ORDER.length) { G.UI.showRushWin(S); return; }
    Game.bossRushPrep();
  };
  Game.retryBoss = function () {
    const S = G.S;
    S.enemies = []; S.projectiles = []; Game.clearBarricades();
    const p = S.player; p.hp = p.maxHp; p.state = 'idle'; p.tilt = 0; p.down = false; p.hope = 50;
    const id = G.BOSS_ORDER[S.bossIdx];
    const ev = Game.makeEvent('boss:' + id, 0);
    ev.x = LOC.cross[0]; ev.y = LOC.cross[1] - 2.5;
    S.events = [ev]; Game.activate(ev);
    p.x = ev.x - 4; p.y = ev.y + 3; Game.camSnap = true;
  };

  // =====================================================================
  // RESCUE RUN — Not For Sale
  // =====================================================================
  Game.rescueStart = function () {
    const S = G.S;
    S.wave = 0; S.dayLen = 1e9; S.maxLost = 6;
    S.nation.recruiterHeat = 60; S.nation.awareness = 10;
    S.player.x = 21.5; S.player.y = 24.5; S.player.hope = 40;
    Game.camSnap = true;
    G.UI.showRescueIntro(S, () => Game.rescueWave());
  };
  Game.rescueWave = function () {
    const S = G.S;
    S.wave++;
    const w = S.wave;
    const ev = { id: 'wave', type: 'recruit', title: 'Wave ' + w + ': Recruitment Drive', icon: '🛂', desc: 'Stop the agents. Warn the youths (E).', x: LOC.stage[0], y: LOC.stage[1], state: 'active', enemies: [], queue: [], youths: 0 };
    const ny = 3 + w, nr = 1 + Math.floor(w / 2);
    for (let i = 0; i < ny; i++) ev.queue.push({ at: S.time + 1 + i * Math.max(1.4, 2.8 - w * 0.15), kind: 'youth' });
    for (let i = 0; i < nr; i++) ev.queue.push({ at: S.time + 2 + i * 3.5, kind: 'rec' });
    if (w >= 3) for (let i = 0; i < Math.floor((w - 1) / 2); i++) Game.spawnEnemy('goon', 19 + i, 21, ev).aggro = true;
    S.events = [ev];
    G.sfx('alert');
    G.UI.toast('🛂 Wave ' + w + ' — ' + ny + ' youths heading to the stage, ' + nr + ' agent(s) waiting.', 'warn', 4);
    S.onYouthLost = () => { if (S.stats.lost >= S.maxLost && !S.over) { S.over = true; setTimeout(() => G.UI.showRescueOver(S), 1200); } };
  };
  Game.rescueUpdate = function () {
    const S = G.S;
    const ev = S.events[0];
    if (ev && ev.state === 'done' && !S.over && !S.betweenWaves) {
      S.betweenWaves = true;
      setTimeout(() => {
        G.UI.showQuiz(S, 'Between waves: spot the red flags in this job ad to raise public awareness.', (score) => {
          S.betweenWaves = false;
          S.nation.awareness = G.clamp(S.nation.awareness + score * 6, 0, 100);
          S.recruiterSpeedMul = Math.max(0.6, 1 - S.nation.awareness / 200);
          S.player.hp = Math.min(S.player.maxHp, S.player.hp + 30);
          Game.rescueWave();
        });
      }, 1500);
    }
  };

  // =====================================================================
  // SANDBOX — Treasury Tycoon
  // =====================================================================
  Game.sandboxStart = function () {
    const S = G.S;
    S.dayLen = 1e9;
    S.camPan = 0;
    for (let i = 0; i < 6; i++) { const y = Game.spawnYouth(null); y.state = 'walk'; y.dest = Game.freeSpot(G.rand(4, 28), G.rand(4, 28), 3); y.wander = true; }
    G.UI.showSandbox(S);
  };
  Game.attractStart = function () {
    const S = G.S;
    S.dayLen = 1e9; S.camPan = Math.random() * 6;
    for (let i = 0; i < 7; i++) { const y = Game.spawnYouth(null); y.dest = Game.freeSpot(G.rand(4, 28), G.rand(4, 28), 3); y.wander = true; }
    const r = Game.spawnEnemy('recruiter', 21, 21, null); r.aggro = false;
    Game.spawnEnemy('imp', 10, 22, null); Game.spawnEnemy('goon', 8, 13.5, null);
  };
  Game.sandboxAdvance = function (done) {
    const S = G.S;
    const memos = Game.pickMemos(S, 1);
    Game.runMemos(memos, () => {
      const report = Sim.tick(S);
      report.notes = [];
      S.lastReport = report;
      S.day++;
      W.placePotholes(Sim.potholes(S.nation));
      G.UI.showRipple(S, report, done);
    });
  };

  // =====================================================================
  // INTERACTIONS
  // =====================================================================
  Game.nearestInteract = function () {
    const S = G.S, p = S.player;
    if (!p || p.state === 'ko') return null;
    // youths to warn
    let best = null, bd = 1.6;
    for (const y of S.youths) {
      if ((y.state === 'walk' || y.state === 'wait') && !y.wander) { const d = G.dist(p, y); if (d < bd) { bd = d; best = { type: 'youth', y, label: 'Warn ' + y.name + ' about fake-job red flags' }; } }
    }
    if (best) return best;
    if (S.mode !== 'campaign') return null;
    for (const b of W.buildings) {
      if (!b.door || b.deco || b.noInteract) continue;
      const dx = b.door[0] + 0.5 - p.x, dy = b.door[1] + 0.5 - p.y;
      if (dx * dx + dy * dy < 1.0) return { type: 'building', id: b.id, label: 'Enter ' + b.name };
    }
    const m = W.INTERACT.market;
    if (Math.hypot(m.x - p.x, m.y - p.y) < 1.2) return { type: 'building', id: 'market', label: 'Shop at ' + m.name };
    return null;
  };
  Game.interact = function (it) {
    const S = G.S;
    if (it.type === 'youth') {
      const y = it.y;
      G.say(S.player, G.pick(['Upfront fee? No contract? That\'s a trap!', 'Check if the agency is licensed first!', 'Never hand over your passport!']), 2.4);
      G.freeYouth(y, S, 'aware');
      S.nation.awareness = Math.min(100, S.nation.awareness + 1.5);
      Game.unlock('trafficking');
      return;
    }
    if (it.type === 'building') G.UI.openPanel(it.id);
  };

  // =====================================================================
  // UPDATE
  // =====================================================================
  Game.update = function (dt) {
    const S = G.S;
    if (!S) return;
    S.t += dt;
    if (FX.hitstop > 0) { FX.hitstop -= dt; FX.update(dt * 0.2); return; }
    const p = S.player;
    if (!S.passive) {
      S.time += dt;
      if (S.mode === 'campaign') {
        S.night = G.clamp((S.time / S.dayLen - 0.72) / 0.22, 0, 1);
        if (S.time >= S.dayLen) Game.endDay();
      }
      if (S.mode === 'boss') S.rushT += dt;
      G.updatePlayer(p, dt, S);
      const it = Game.nearestInteract();
      Game.curInteract = it;
      if (it && (G.hit('e') || G.hit('enter'))) Game.interact(it);
      Game.updateEvents(dt);
      if (S.mode === 'rescue') Game.rescueUpdate();
    } else {
      // sandbox: youths wander around town
      for (const y of S.youths) if (y.state === 'wait') { y.state = 'walk'; y.dest = Game.freeSpot(G.rand(3, 29), G.rand(3, 29), 3); }
    }
    for (const e of S.enemies) G.updateEnemy(e, dt, S);
    // separation
    const ents = S.enemies.filter((e) => !e.dead);
    for (let i = 0; i < ents.length; i++) for (let j = i + 1; j < ents.length; j++) {
      const a = ents[i], b = ents[j];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = (a.r + b.r) * 1.1;
      if (d < m && d > 0.001) { const push = (m - d) * 0.5; W.move(a, -dx / d * push, -dy / d * push); W.move(b, dx / d * push, dy / d * push); }
    }
    if (p && p.state !== 'ko') for (const e of ents) {
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy), m = (e.r + p.r);
      if (d < m && d > 0.001) W.move(p, dx / d * (m - d) * 0.6, dy / d * (m - d) * 0.6);
    }
    S.enemies = S.enemies.filter((e) => !(e.dead && e.deadT > 1.3));
    for (const y of S.youths) G.updateYouth(y, dt, S);
    S.youths = S.youths.filter((y) => !y.gone);
    G.updateProjectiles(S, dt);
    G.updatePickups(S, dt);
    // barricades
    for (const b of S.barricades) { b.life -= dt; if (b.life <= 0 || b.hp <= 0) { if (W.solid[b.y][b.x] === 2) W.solid[b.y][b.x] = 0; FX.burst(b.x + 0.5, b.y + 0.5, 0.5, 6, ['#e67e22', '#fff'], 2); b.dead = true; } }
    S.barricades = S.barricades.filter((b) => !b.dead);
    // boss onHit wiring
    for (const e of S.enemies) if (e.boss && !e.onHit) e.onHit = G.bossOnHit;
    FX.update(dt);
  };

  // =====================================================================
  // RENDER
  // =====================================================================
  let lightCanvas = null;
  Game.render = function (ctx, w, h, now) {
    const S = G.S;
    const v = G.view;
    v.w = w; v.h = h; v.cx = w / 2; v.cy = h / 2;
    // sky
    const night = S ? S.night : 0;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, night > 0 ? mix('#8fd3ff', '#0b1030', night) : '#8fd3ff');
    g.addColorStop(1, night > 0 ? mix('#d6f0ff', '#1a1f45', night) : '#d6f0ff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if (!S || !W.floor) return;
    // camera
    let tx, ty;
    if (S.passive) { S.camPan += 0.0015; tx = 16 + Math.cos(S.camPan) * 7; ty = 16 + Math.sin(S.camPan) * 7; }
    else if (S.cinematic && S.boss) { tx = (S.boss.x + S.player.x) / 2; ty = (S.boss.y + S.player.y) / 2; }
    else { tx = S.player.x; ty = S.player.y; }
    const tox = G.isoX(tx, ty), toy = G.isoY(tx, ty, 0.9);
    if (Game.camSnap) { v.ox = tox; v.oy = toy; Game.camSnap = false; }
    v.ox += (tox - v.ox) * 0.12; v.oy += (toy - v.oy) * 0.12;
    const baseZoom = G.clamp(Math.min(w / 1000, h / 640) * 1.08, 0.6, 1.6) * (G.zoomMul || 1);
    v.zoom = baseZoom;
    const sh = FX.shake;
    const sx = sh ? (Math.random() - 0.5) * sh : 0, sy = sh ? (Math.random() - 0.5) * sh : 0;
    v.cx += sx; v.cy += sy;

    W.drawFloor(ctx);
    FX.drawGround(ctx);
    // event markers on ground
    for (const ev of S.events) if (ev.state === 'active' || (ev.type === 'boss' && ev.state === 'active' && !ev.spawned)) {
      const s = G.w2s(ev.x, ev.y, 0), z = v.zoom, pulse = 1 + Math.sin(S.t * 4) * 0.08;
      ctx.strokeStyle = ev.type === 'boss' ? 'rgba(241,196,15,0.8)' : 'rgba(231,76,60,0.6)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(s[0], s[1], 2.6 * 45 * z * pulse, 2.6 * 22.6 * z * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // shadows
    const p = S.player;
    const chars = [];
    if (!S.passive) chars.push(p);
    S.enemies.forEach((e) => chars.push(e));
    S.youths.forEach((y) => chars.push(y));
    for (const c of chars) G.drawShadow(ctx, c.x, c.y, 0.42 * (c.look.scale || 1) * (c.z > 0.5 ? 0.7 : 1), (c.alpha == null ? 1 : c.alpha) * 0.25);
    for (const k of S.pickups) G.drawShadow(ctx, k.x, k.y, 0.18, 0.2);
    // sorted world
    const list = [];
    W.collectDrawables(list, !S.passive ? p : null, S.t);
    for (const c of chars) list.push({ k: c.x + c.y + 0.02, f: (cx) => G.drawChar(cx, c) });
    for (const k of S.pickups) list.push({ k: k.x + k.y, f: (cx) => G.drawPickup(cx, k) });
    for (const pr of S.projectiles) list.push({ k: pr.x + pr.y + 0.1, f: (cx) => G.drawProjectile(cx, pr) });
    for (const b of S.barricades) list.push({ k: b.x + b.y + 1, f: (cx) => drawBarricade(cx, b) });
    list.sort((a, b) => a.k - b.k);
    for (const d of list) d.f(ctx);
    FX.drawTop(ctx);

    // overlays: hp bars, bubbles, tags
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const e of S.enemies) {
      if (e.dead || e.boss) continue;
      if (e.hp < e.maxHp) {
        const s = G.w2s(e.x, e.y, 2.1 * (e.look.scale || 1) + 0.15), z = v.zoom, bw = 34 * z;
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(s[0] - bw / 2 - 1, s[1] - 1, bw + 2, 6 * z + 2);
        ctx.fillStyle = '#e74c3c'; ctx.fillRect(s[0] - bw / 2, s[1], bw * Math.max(0, e.hp / e.maxHp), 6 * z);
      }
      if (e.carrying) { const s = G.w2s(e.x, e.y, 2.9); ctx.font = '700 ' + Math.round(12 * v.zoom) + 'px Fredoka, sans-serif'; ctx.fillStyle = '#e74c3c'; ctx.fillText('⚠ HIT HIM TO FREE ' + e.carrying.name.toUpperCase(), s[0], s[1]); }
    }
    for (const c of chars) if (c.bubbleT > 0 && c.bubble && !c.dead) G.drawBubble(ctx, c, c.bubble, c.kind === 'player' ? '#fef9e7' : null);
    for (const y of S.youths) {
      if (y.wander) continue;
      const s = G.w2s(y.x, y.y, 2.25);
      ctx.font = '700 ' + Math.round(11 * Math.max(0.8, v.zoom)) + 'px Fredoka, sans-serif';
      const lab = y.state === 'lured' ? '❗ ' + y.name : y.state === 'home' ? '✔ ' + y.name : y.name;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.strokeText(lab, s[0], s[1]);
      ctx.fillStyle = y.state === 'lured' ? '#ff7675' : y.state === 'home' ? '#55efc4' : '#ffeaa7'; ctx.fillText(lab, s[0], s[1]);
    }
    // interaction prompt marker
    const it = Game.curInteract;
    if (it && !S.passive) {
      const s = G.w2s(p.x, p.y, 2.6 + Math.sin(S.t * 5) * 0.05);
      ctx.font = '800 ' + Math.round(13 * Math.max(0.85, v.zoom)) + 'px Fredoka, sans-serif';
      const txt = '[E] ' + it.label;
      const tw = ctx.measureText(txt).width + 16;
      ctx.fillStyle = 'rgba(20,20,30,0.85)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(s[0] - tw / 2, s[1] - 13, tw, 26, 13) : ctx.rect(s[0] - tw / 2, s[1] - 13, tw, 26); ctx.fill();
      ctx.fillStyle = '#ffd93d'; ctx.fillText(txt, s[0], s[1] + 1);
    }
    // building labels
    ctx.font = '700 ' + Math.round(12 * Math.max(0.8, v.zoom)) + 'px Fredoka, sans-serif';
    for (const b of W.buildings) {
      if (b.deco || !b.name) continue;
      const s = G.w2s(b.x + b.w / 2, b.y + b.h / 2, b.ht + (b.id === 'ministry' ? 2.2 : 0.9));
      const txt = b.icon + ' ' + b.name;
      const tw = ctx.measureText(txt).width + 14;
      ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(s[0] - tw / 2, s[1] - 11, tw, 22, 11) : ctx.rect(s[0] - tw / 2, s[1] - 11, tw, 22); ctx.fill();
      ctx.fillStyle = '#2d3436'; ctx.fillText(txt, s[0], s[1] + 1);
    }
    // night lighting
    if (night > 0.01) drawNight(ctx, w, h, night, S);
    // off-screen event arrows
    if (!S.passive) for (const ev of S.events) {
      if (ev.state !== 'active') continue;
      const s = G.w2s(ev.x, ev.y, 0.5);
      const m = 40;
      const on = s[0] > m && s[0] < w - m && s[1] > m + 60 && s[1] < h - m;
      const bob = Math.sin(S.t * 5) * 4;
      if (on) { if (Math.hypot(p.x - ev.x, p.y - ev.y) > 5) { ctx.font = Math.round(26 * Math.max(0.8, v.zoom)) + 'px sans-serif'; ctx.fillText(ev.icon, s[0], s[1] - 120 * v.zoom + bob); } continue; }
      const cx = w / 2, cy = h / 2, a = Math.atan2(s[1] - cy, s[0] - cx);
      const ex = G.clamp(cx + Math.cos(a) * w, m, w - m), ey = G.clamp(cy + Math.sin(a) * h, m + 70, h - m - 40);
      ctx.save(); ctx.translate(ex, ey);
      ctx.fillStyle = ev.type === 'boss' ? '#f1c40f' : '#e74c3c';
      ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(a); ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(18, -9); ctx.lineTo(18, 9); ctx.fill(); ctx.rotate(-a);
      ctx.font = '20px sans-serif'; ctx.fillText(ev.icon, 0, 1);
      ctx.restore();
    }
    v.cx -= sx; v.cy -= sy;
  };

  function drawBarricade(ctx, b) {
    const I = G.M.id();
    const x = b.x + 0.5, y = b.y + 0.5;
    G.drawBox(ctx, I, [x, y, 0.45], [0.45, 0.45, 0.45], ['#e67e22', '#e67e22', '#e67e22', '#e67e22', '#f5f5f5', '#e67e22'], { edge: true,
      decal: (c, f, q) => { if (f === 2) G.faceText(c, q, '100% PAID\n0% BUILT', { color: '#fff', size: 18, bg: 'rgba(0,0,0,0.35)' }); if (f === 0) { c.fillStyle = '#fff'; for (let k = 0; k < 3; k++) { const a = G.quv(q, k * 0.33, 0.6), bb = G.quv(q, k * 0.33 + 0.16, 0.6), cc = G.quv(q, k * 0.33 + 0.16, 0.8), d = G.quv(q, k * 0.33, 0.8); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(bb[0], bb[1]); c.lineTo(cc[0], cc[1]); c.lineTo(d[0], d[1]); c.fill(); } } } });
  }

  function mix(a, b, t) {
    const A = G.rgb(a), B = G.rgb(b);
    return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' + Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')';
  }

  function drawNight(ctx, w, h, night, S) {
    if (!lightCanvas) lightCanvas = document.createElement('canvas');
    if (lightCanvas.width !== w || lightCanvas.height !== h) { lightCanvas.width = w; lightCanvas.height = h; }
    const l = lightCanvas.getContext('2d');
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0, 0, w, h);
    l.fillStyle = 'rgba(8,12,40,' + (night * 0.62) + ')';
    l.fillRect(0, 0, w, h);
    l.globalCompositeOperation = 'destination-out';
    const z = G.view.zoom;
    const working = S.nation.roadQuality / 100; // broken streetlights when the roads/works budget is starved
    const lamps = W.props.filter((p) => p.type === 'lamp');
    lamps.forEach((lp, i) => {
      if ((i * 0.37) % 1 > working + 0.1) return;
      const s = G.w2s(lp.x, lp.y, 0);
      const r = 150 * z;
      const gr = l.createRadialGradient(s[0], s[1], 0, s[0], s[1], r);
      gr.addColorStop(0, 'rgba(0,0,0,0.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      l.fillStyle = gr; l.beginPath(); l.ellipse(s[0], s[1], r, r * 0.6, 0, 0, Math.PI * 2); l.fill();
    });
    const ps = G.w2s(S.player.x, S.player.y, 0.8);
    const gr = l.createRadialGradient(ps[0], ps[1], 0, ps[0], ps[1], 120 * z);
    gr.addColorStop(0, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    l.fillStyle = gr; l.beginPath(); l.arc(ps[0], ps[1], 120 * z, 0, Math.PI * 2); l.fill();
    ctx.drawImage(lightCanvas, 0, 0);
  }
})();
