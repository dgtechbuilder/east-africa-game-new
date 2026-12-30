/* Mwananchi — street skills, goon types and close finishes.
   - Between waves in Not For Sale and Linda Mtaa you pick one of three street skills. They change how you fight and
     work together, because an effect on one move carries over to every other move that lands.
   - From the second wave some goons need a different answer: kick shields, punch runners, close in on stone throwers.
   - A landed punch or kick can be cut short with a dodge.
   Loaded after ui.js and before main.js. It wraps the game's own functions, so the fight code stays in entities.js. */
(function () {
  'use strict';
  const G = window.G, C = G.Combat, FX = G.FX, UI = G.UI, Game = G.Game, Feel = window.Feel;
  const Up = (G.Up = {});

  // ---------- the skills. `lv` is 1 or 2: a second pick of the same skill makes it stronger. ----------
  Up.LIST = [
    { id: 'pili', icon: '🌶️', name: G.L('Pili Pili'), tag: G.L('Spice'), desc: G.L('Every hit burns for 3 seconds.'), two: G.L('Burns twice as hard.'), pairs: ['ring', 'slide', 'loud'] },
    { id: 'spill', icon: '🍲', name: G.L('Pot Spill'), tag: G.L('Spice'), need: 'pili', desc: G.L('A burning goon who goes down splashes pili on everyone close by.'), two: G.L('Bigger splash.'), pairs: ['pili'] },
    { id: 'ring', icon: '👊', name: G.L('Chapati Slam'), tag: G.L('Fists'), desc: G.L('The uppercut at the end of a combo knocks down everyone around the target.'), two: G.L('Wider and harder.'), pairs: ['pili', 'chat'] },
    { id: 'bowl', icon: '🚐', name: G.L('Matatu Kick'), tag: G.L('Fists'), desc: G.L('Your kick sends its target into the goons behind.'), two: G.L('Hits harder.'), pairs: ['pili', 'turbo'] },
    { id: 'slide', icon: '🛵', name: G.L('Boda Slide'), tag: G.L('Boda'), desc: G.L('Dodge through goons to knock them over.'), two: G.L('More damage.'), pairs: ['pili', 'turbo'] },
    { id: 'turbo', icon: '⚡', name: G.L('Turbo'), tag: G.L('Boda'), desc: G.L('Your next hit after a dodge does double damage.'), two: G.L('Triple damage.'), pairs: ['bowl', 'slide'] },
    { id: 'loud', icon: '📢', name: G.L('Loudspeaker'), tag: G.L('Sauti'), desc: G.L('Your shockwave reaches 40% further and keeps goons down longer.'), two: G.L('Even further.'), pairs: ['chat', 'hash'] },
    { id: 'chat', icon: '💬', name: G.L('Group Chat'), tag: G.L('Sauti'), desc: G.L('Goons hit by your shockwave take 50% more from everything for 6 seconds.'), two: G.L('90% more.'), pairs: ['loud', 'ring'] },
    { id: 'hash', icon: '#️⃣', name: G.L('Trending'), tag: G.L('Sauti'), desc: G.L('HOPE fills 50% faster, so shockwaves come sooner.'), two: G.L('Faster still.'), pairs: ['loud', 'chat'] },
    { id: 'thermos', icon: '☕', name: G.L("Mama's Thermos"), tag: G.L('Care'), desc: G.L('Get 3 health back for every goon you beat.'), two: G.L('6 health each.'), pairs: ['spill', 'ring'] },
  ];
  const byId = (id) => Up.LIST.find((u) => u.id === id);
  const lv = (S, id) => (S && S.up && S.up[id]) || 0;
  const RADIUS = G.ATK.special.radius;

  // three choices, never three of the same kind; a skill that works with one you own is more likely
  Up.offer = function (S) {
    const own = S.up || {}, pool = Up.LIST.filter((u) => (own[u.id] || 0) < 2 && (!u.need || own[u.need]));
    const out = [];
    while (out.length < 3 && pool.length) {
      const wt = (u) => (own[u.id] ? 0.6 : 1) * (u.pairs.some((p) => own[p]) ? 1.8 : 1) * (out.filter((o) => o.tag === u.tag).length ? 0.35 : 1);
      let r = Math.random() * pool.reduce((a, u) => a + wt(u), 0), i = 0;
      while (i < pool.length - 1 && (r -= wt(pool[i])) > 0) i++;
      const u = pool.splice(i, 1)[0];
      if (out.length === 2 && out[0].tag === u.tag && out[1].tag === u.tag && pool.some((o) => o.tag !== u.tag)) continue;
      out.push(u);
    }
    return out;
  };
  Up.take = function (S, id) {
    S.up = S.up || {}; S.up[id] = Math.min(2, (S.up[id] || 0) + 1);
    if (id === 'hash') S.hopeMul = (S.hopeMul || 1) * 1.5;
    Up.fit(S); Up.hud(S);
  };
  Up.fit = (S) => { G.ATK.special.radius = RADIUS * (1 + 0.4 * lv(S, 'loud')); };

  Up.pick = function (S, cb) {
    const offer = Up.offer(S);
    if (!offer.length) { cb(); return; }
    const w = UI.modal(`<h2>${G.L('Pick a street skill')}</h2><p class="muted">${G.L('It lasts until this run ends. Skills carry over to every move that lands.')}</p>
      <div class="up-row">${offer.map((u) => {
        const has = lv(S, u.id), mate = u.pairs.map(byId).filter((o) => lv(S, o.id));
        return `<button class="up-card" data-up="${u.id}"><span>${u.icon}</span><b>${u.name}${has ? ' II' : ''}</b><em>${u.tag}</em><small>${has ? u.two : u.desc}</small>${mate.length ? `<i>${G.L('Works with {names}', { names: mate.map((o) => o.name).join(G.L(' and ')) })}</i>` : ''}</button>`;
      }).join('')}</div>`, { size: 'wide', cls: 'up-pick' });
    let done = false;
    w.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-up]');
      if (!b || done) return;
      done = true; G.sfx('good'); Up.take(S, b.dataset.up); UI.close(w); cb();
    });
  };

  // a small row of what you have, under the health bar
  Up.hud = function (S) {
    let el = document.getElementById('up-hud');
    const box = document.querySelector('.hud-tl');
    if (!el && box) { el = document.createElement('div'); el.id = 'up-hud'; box.appendChild(el); }
    if (el) el.innerHTML = Object.keys((S && S.up) || {}).map((id) => `<span title="${byId(id).name}">${byId(id).icon}${S.up[id] > 1 ? '<b>II</b>' : ''}</span>`).join('');
  };

  // ---------- goon types ----------
  Up.KINDS = {
    shield: { icon: '🛡️', tell: G.L('Shield goon: punches bounce off. Kick him!'), look: { shirt: '#5d6d7e', hatColor: '#34495e', hat: 'cap', shirtText: G.L('NO\nPUNCH') } },
    quick: { icon: '💨', tell: G.L('Runner: he slips under kicks. Punch him!'), look: { shirt: '#2ecc71', hatColor: '#1e8449', hat: 'beanie', shirtText: G.L('FAST') } },
    stone: { icon: '🪨', tell: G.L('Stone thrower: weak up close. Dodge in!'), look: { shirt: '#a0673a', hatColor: '#6e4422', hat: 'cap', shirtText: G.L('MAWE') } },
  };
  function makeKind(e, kind) {
    const K = Up.KINDS[kind];
    e.kind2 = kind; e.look = Object.assign({}, e.look, K.look); e.def = Object.assign({}, e.def);
    if (kind === 'shield') { e.def.speed *= 0.85; e.guard = true; }
    if (kind === 'quick') { e.def.speed *= 1.25; e.hp = e.maxHp = Math.round(e.maxHp * 0.8); }
    if (kind === 'stone') { e.def.ranged = { proj: 'stone', cd: 2.4, range: 6 }; e.shootCd = 1.2; e.hp = e.maxHp = Math.round(e.maxHp * 0.65); }
  }
  const spawn = Game.spawnEnemy;
  Game.spawnEnemy = function (type, x, y, ev, extra) {
    const e = spawn(type, x, y, ev, extra), S = G.S;
    if (type === 'goon' && (S.mode === 'rescue' || S.mode === 'defence') && S.wave >= 2) {
      const kinds = S.wave >= 4 ? ['shield', 'quick', 'stone'] : S.wave === 3 ? ['shield', 'quick'] : ['shield'];
      S.kindN = (S.kindN || 0) + 1;
      if (S.kindN % 3 !== 0) { // one in three stays an ordinary goon
        const kind = kinds[S.kindN % kinds.length]; makeKind(e, kind);
        S.met = S.met || {};
        if (!S.met[kind]) { S.met[kind] = true; UI.toast(Up.KINDS[kind].icon + ' ' + Up.KINDS[kind].tell, 'warn', 5); }
      }
    }
    return e;
  };

  const shoot = G.shoot;
  G.shoot = (S, from, ang, kind, o) => shoot(S, from, ang, kind, kind === 'stone' ? Object.assign({ dmg: 6, spd: 6.5, life: 1.3, stone: true }, o) : o);
  const drawChar = G.drawChar;
  G.drawChar = function (ctx, e) {
    drawChar(ctx, e);
    if (!e.kind2 && !(e.burnT > 0)) return;
    if (e.dead) return;
    const z = G.view.zoom, top = 2.15 * (e.look.scale || 1), s = G.w2s(e.x, e.y, top);
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = Math.round(17 * z) + 'px system-ui, sans-serif';
    const t = (e.kind2 && (e.kind2 !== 'shield' || e.guard) ? Up.KINDS[e.kind2].icon : '') + (e.burnT > 0 ? '🌶️' : '');
    if (t) { ctx.lineWidth = 3; ctx.fillText(t, s[0], s[1] - 6 * z); }
    ctx.restore();
  };

  // ---------- hits ----------
  const damage = C.damageEnemy;
  const near = (S, e, r, f) => { for (const o of S.enemies.slice()) if (o !== e && !o.dead && !o.intangible && G.dist(o, e) < r + (o.r || 0.3)) f(o); };
  const extra = (o, dmg, src, S, kb) => C.damageEnemy(o, dmg, src, { kb: kb || 4, down: true, sec: true }, S);

  C.damageEnemy = function (e, dmg, src, a, S) {
    if (e.dead) return;
    const kick = src && src.atk === 'kick', special = src && src.atk === 'special' && !a.sec;
    if (!a.sec && src) src.landed = S.t;
    if (src && src.turboT > 0 && !a.sec) { dmg *= 1 + lv(S, 'turbo'); src.turboT = 0; FX.text(src.x, src.y, 2.5, G.L('TURBO!'), '#f1c40f', 16); }
    if (e.markT > S.t) dmg *= 1 + 0.1 + 0.4 * lv(S, 'chat');
    // the wrong answer still lands, but only just
    if (!a.sec && !special && e.kind2 === 'shield' && e.guard) {
      const front = Math.abs(G.angDiff(e.yaw, Math.atan2(src.y - e.y, src.x - e.x))) < 1.7;
      if (kick) { e.guard = false; FX.text(e.x, e.y, 2.5, G.L('SHIELD BROKEN!'), '#f1c40f', 17); FX.burst(e.x, e.y, 1.1, 14, ['#bdc3c7', '#7f8c8d', '#fff'], 5); }
      else if (front) {
        const h = e.heavy; e.heavy = true; // no stagger: he walks through it
        damage(e, dmg * 0.2, src, Object.assign({}, a, { down: false, kb: 1 }), S); e.heavy = h;
        FX.text(e.x, e.y, 2.5, G.L('BLOCKED! KICK'), '#bdc3c7', 14); return;
      }
    }
    if (!a.sec && kick && e.kind2 === 'quick' && e.state !== 'down') {
      damage(e, dmg * 0.25, src, Object.assign({}, a, { down: false, heavy: false, kb: 2 }), S);
      FX.text(e.x, e.y, 2.5, G.L('TOO SLOW! PUNCH'), '#2ecc71', 14); return;
    }
    if (e.kind2 === 'stone' && !a.sec) dmg *= 1.3;
    damage(e, dmg, src, a, S);

    if (lv(S, 'pili') && !e.dead) { e.burnT = 3; e.burnTick = e.burnTick || 0.5; }
    if (e.dead) return; // the splash on knock-out is in C.kill
    if (special) { if (lv(S, 'loud') && !e.boss && e.state === 'down') e.st = 1 + 0.8 * lv(S, 'loud'); if (lv(S, 'chat')) { e.markT = S.t + 6; FX.text(e.x, e.y, 2.6, G.L('SEEN ✓✓'), '#3498db', 13); } }
  };
  // moves with an area effect do it once per swing, from the first goon they hit
  const attack = C.playerAttack;
  C.playerAttack = function (p, a, S) {
    const foes = S.enemies.filter((e) => !e.dead), hp = foes.map((e) => e.hp), hits = attack(p, a, S);
    const first = hits ? foes.find((e, i) => e.hp < hp[i]) : null;
    if (!first) return hits;
    const r = lv(S, 'ring'), b = lv(S, 'bowl');
    if (r && p.atk === 'upper') {
      FX.ring(first.x, first.y, 0.3, 1.5 + 0.5 * r, 0.35, '#f5b041'); G.sfx('heavy');
      near(S, first, 1.3 + 0.5 * r, (o) => extra(o, 6 + 6 * r, p, S, 5));
    }
    if (b && p.atk === 'kick') {
      const fx = Math.cos(p.yaw), fy = Math.sin(p.yaw);
      near(S, first, 2.4, (o) => { const dx = o.x - first.x, dy = o.y - first.y, d = Math.hypot(dx, dy) || 1; if ((dx * fx + dy * fy) / d > 0.4) extra(o, 8 + 8 * b, p, S, 7); });
    }
    return hits;
  };
  const kill = C.kill;
  C.kill = function (e, S) {
    const burning = e.burnT > 0; e.burnT = 0;
    kill(e, S);
    const p = S.player, th = lv(S, 'thermos'), sp = lv(S, 'spill');
    if (th && p.state !== 'ko') p.hp = Math.min(p.maxHp, p.hp + 3 * th);
    if (sp && burning) {
      FX.ring(e.x, e.y, 0.2, 1.4 + 0.5 * sp, 0.4, '#e74c3c'); FX.burst(e.x, e.y, 0.8, 12, ['#e74c3c', '#f39c12', '#f1c40f'], 4);
      near(S, e, 1.3 + 0.5 * sp, (o) => { o.burnT = 3; o.burnTick = 0.3; extra(o, 5 * sp, p, S, 2); });
    }
    // the last boss of a run goes down slowly
    if (e.boss && Feel.slowmo && ((S.mode === 'boss' && S.bossIdx >= G.BOSS_ORDER.length - 1) || (S.mode === 'defence' && S.wave >= Game.DEF_WAVES))) S.slowT = 1.1;
  };

  // ---------- movement: dodge out of a landed hit, and the dodge skills ----------
  const updatePlayer = G.updatePlayer;
  G.updatePlayer = function (p, dt, S) {
    p.turboT = Math.max(0, (p.turboT || 0) - dt);
    if (p.state === 'atk' && p.atkHit && p.landed >= S.t - 0.3 && p.atk !== 'special' && p.dodgeCd <= 0 && (G.hit(' ') || G.hit('shift'))) { p.state = 'idle'; p.atk = null; p.queued = null; p.z = 0; }
    const was = p.state;
    updatePlayer(p, dt, S);
    if (p.state === 'dodge') {
      if (was !== 'dodge') { p.slid = new Set(); if (lv(S, 'turbo')) p.turboT = 1.6; }
      const sl = lv(S, 'slide');
      if (sl) for (const e of S.enemies.slice()) if (!e.dead && !e.intangible && !p.slid.has(e) && G.dist(e, p) < 0.55 + (e.r || 0.3)) { p.slid.add(e); extra(e, 3 + 6 * sl, p, S, 4); }
    }
  };
  const update = Game.update;
  Game.update = function (dt) {
    const S = G.S;
    if (!S) return;
    Feel.update(dt);
    if (S.slowT > 0) { S.slowT -= dt; dt *= 0.3; }
    const pili = lv(S, 'pili');
    if (pili && !(FX.hitstop > 0)) for (const e of S.enemies) {
      if (e.dead || !(e.burnT > 0)) continue;
      e.burnT -= dt; e.burnTick -= dt;
      if (e.burnTick <= 0) {
        e.burnTick = 0.5; const d = Math.max(1, Math.round(1.6 * pili * (e.markT > S.t ? 1.5 : 1)));
        e.hp -= d; FX.text(e.x + G.rand(-0.2, 0.2), e.y, 1.8, '-' + d, '#e74c3c', 12);
        if (e.hp <= 0) { e.burnT = 0.01; C.kill(e, S); }
      }
    }
    update(dt);
  };

  // ---------- when you choose ----------
  const session = Game.newSession;
  Game.newSession = function () { G.ATK.special.radius = RADIUS; Up.hud(null); return session.apply(this, arguments); };
  for (const name of ['rescueWave', 'defenceWave']) {
    const next = Game[name];
    if (next) Game[name] = function () { const S = G.S; if (!S.wave) { next(); return; } Up.pick(S, () => { if (G.S === S) next(); }); };
  }

  // ---------- close finishes: true progress on the losing screens ----------
  function addBar(o) {
    const w = UI.stack[UI.stack.length - 1], row = w && w.querySelector('.row.right');
    if (row) row.insertAdjacentHTML('beforebegin', Feel.barHTML(Object.assign({ color: '#e67e22', back: 'rgba(0,0,0,.12)' }, o)));
  }
  const over = UI.showRescueOver;
  UI.showRescueOver = function (S) {
    over(S);
    const n = S.wave - 1, r = Feel.best('mwananchi-rescue', n), goal = Math.max(r.before || 0, n);
    addBar({ value: goal ? n / goal : 0, best: r.before ? r.before / Math.max(goal, 1) : null,
      label: r.isNew && r.before !== null ? (n === 1 ? G.L('New best: {n} wave!', { n: n }) : G.L('New best: {n} waves!', { n: n })) : r.before > n ? (r.before - n === 1 ? G.L('{n} wave short of your best', { n: r.before - n }) : G.L('{n} waves short of your best', { n: r.before - n })) : n ? (n === 1 ? G.L('Level with your best: {n} wave', { n: n }) : G.L('Level with your best: {n} waves', { n: n })) : G.L('Beat the first wave to set a best') });
  };
  const dover = UI.showDefenceOver;
  if (dover) UI.showDefenceOver = function (S, win) {
    dover(S, win);
    const N = Game.DEF_WAVES, n = win ? N : S.def.wave - 1, r = Feel.best('mwananchi-defence', n);
    if (!win) addBar({ value: n / N, best: r.before !== null ? r.before / N : null, label: (N - n === 1 ? G.L('{n} swarm left to beat', { n: N - n }) : G.L('{n} swarms left to beat', { n: N - n })) });
  };
  const retry = UI.showBossRetry;
  UI.showBossRetry = function () {
    const S = G.S, b = S.boss || S.enemies.find((e) => e.boss);
    retry();
    if (b) { const left = Math.max(0, b.hp / b.maxHp); addBar({ value: 1 - left, label: G.L('{name} had {pct}% left', { name: b.def && b.def.name ? b.def.name : G.L('The boss'), pct: Math.ceil(left * 100) }) }); }
  };
})();
