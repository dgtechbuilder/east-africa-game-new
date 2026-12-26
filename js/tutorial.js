/* Mwananchi — guided first day for the Siku Kumi campaign.
   A small coach card walks a new player through Day 1: move, open the budget,
   fight at the market, protect youths at the bus stage, then sleep and read the
   Ripple Report. The day clock is held until the player reaches the first fight,
   so nobody loses the market while still reading the budget. */
(function () {
  'use strict';
  const G = window.G;
  const DONE_KEY = 'mwananchi_tutorial_done_v1';
  const touch = () => !(window.Pad && Pad.active) && ('ontouchstart' in window || navigator.maxTouchPoints > 0);

  const T = (G.Tutorial = { S: null });

  T.seen = function () { try { return localStorage.getItem(DONE_KEY) === '1'; } catch (e) { return false; } };
  T.markSeen = function () { try { localStorage.setItem(DONE_KEY, '1'); } catch (e) { /* storage unavailable */ } };
  T.active = function () { const S = G.S; return !!(S && S.tut && !S.tut.finished); };

  const door = (id) => { const b = G.World.buildings.find((x) => x.id === id); return b ? [b.door[0] + 0.5, b.door[1] + 0.5] : null; };
  const ev = (S, type) => S.events.find((e) => e.type === type);
  const evOver = (e) => !e || e.state === 'done' || e.state === 'failed';

  // Each step: text (HTML), optional world target, hold (freeze the day clock), enter() and done(S) checks.
  const STEPS = [
    {
      id: 'move', hold: true,
      text: () => touch()
        ? G.L('👋 Welcome to Mtaa! Drag the <b>joystick</b> (bottom left) to walk around.')
        : (window.Pad && Pad.active ? G.L('👋 Welcome to Mtaa! Walk around with the <b>left stick</b>.') : G.L('👋 Welcome to Mtaa! Walk around with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or the arrow keys.')),
      enter: (S, t) => { t.start = [S.player.x, S.player.y]; },
      done: (S, t) => Math.hypot(S.player.x - t.start[0], S.player.y - t.start[1]) > 1.6,
    },
    {
      id: 'ministry', hold: true, target: () => door('ministry'),
      text: () => G.L('🏛️ The <b>Ministry of Everything</b> holds the national budget. Follow the yellow arrow to its door and press {key}.', { key: touch() ? G.L('the <b>E</b> button') : '<kbd>E</kbd>' }),
      done: (S, t) => t.opened.ministry,
    },
    {
      id: 'budget', hold: true,
      text: (S, t) => t.budgetMoved
        ? G.L('✅ Nice. Your change takes effect <b>overnight</b>. Press <b>Done</b> to head back out.')
        : G.L('🎚️ Drag a slider: move some money out of <b>MPs\' Perks</b> into Health, Roads or Oversight. Then press <b>Done</b>.'),
      done: (S, t) => !G.UI.modalOpen,
    },
    {
      id: 'fight', hold: false, target: (S) => { const e = ev(S, 'raid'); return e && e.state === 'active' ? [e.x, e.y] : null; },
      text: () => (touch()
        ? G.L('📈 Inflation monsters are raiding the market! Follow the arrow and fight: 👊 punch, 🦵 kick, 💨 dodge.')
        : G.L('📈 Inflation monsters are raiding the market! Follow the arrow and fight: <kbd>J</kbd> punch (the 3rd hit is an uppercut), <kbd>K</kbd> kick, <kbd>Space</kbd> dodge.')),
      enter: (S) => { const e = ev(S, 'raid'); if (e && e.state === 'pending') S.time = Math.max(S.time, e.startAt); },
      done: (S) => evOver(ev(S, 'raid')),
    },
    {
      id: 'youths', hold: false, target: (S) => { const e = ev(S, 'recruit'); return e && e.state === 'active' ? [e.x, e.y] : null; },
      text: () => G.L('🛂 Fake-job agents are luring young people onto a van at the bus stage. Stand next to a youth and press {key} to warn them, or knock the agents down to free them.',
        { key: touch() ? '<b>E</b>' : '<kbd>E</kbd>' }),
      enter: (S) => { const e = ev(S, 'recruit'); if (e && e.state === 'pending') S.time = Math.max(S.time, e.startAt); },
      done: (S) => evOver(ev(S, 'recruit')),
    },
    {
      id: 'sleep', hold: false, target: () => door('home'),
      text: () => G.L('🏠 That\'s the day\'s trouble handled. Go home, press {key} at the door and choose <b>Sleep</b>. Tonight\'s <b>Ripple Report</b> shows how your budget reached your family.',
        { key: touch() ? '<b>E</b>' : '<kbd>E</kbd>' }),
      done: (S) => !!S.ending,
    },
  ];
  T.STEPS = STEPS;

  T.start = function (S) {
    S.tut = { i: -1, opened: {}, budgetMoved: false, finished: false };
    T.ensureCard();
    T.go(S, 0);
  };
  T.go = function (S, i) {
    const t = S.tut;
    t.i = i;
    const st = STEPS[i];
    if (!st) { T.finish(S, false); return; }
    if (st.enter) st.enter(S, t);
    T.render();
    if (i > 0) G.sfx('good');
  };
  T.finish = function (S, skipped) {
    if (!S.tut || S.tut.finished) return;
    S.tut.finished = true;
    S.tut.skipped = !!skipped;
    T.markSeen();
    const c = document.getElementById('coach');
    if (c) c.classList.add('hidden');
    if (skipped) G.UI.toast(G.L('Guide skipped. Tick "Guide me through Day 1" when you start a new campaign to see it again.'), 'info', 4);
  };
  T.skip = function () { const S = G.S; if (S && S.tut) T.finish(S, true); };

  // Hold the day clock while the player is still learning the basics.
  T.holdClock = function (S) { return !!(S.tut && !S.tut.finished && STEPS[S.tut.i] && STEPS[S.tut.i].hold); };

  T.update = function (S) {
    if (!S || !S.tut || S.tut.finished || S.mode !== 'campaign') return;
    const st = STEPS[S.tut.i];
    if (st && st.done(S, S.tut)) T.go(S, S.tut.i + 1);
  };

  // Hooks from the UI
  T.onPanel = function (id) {
    const S = G.S;
    if (!T.active()) return;
    S.tut.opened[id] = true;
    if (id === 'ministry' && STEPS[S.tut.i].id === 'ministry') T.go(S, S.tut.i + 1);
  };
  T.onBudgetMoved = function () {
    const S = G.S;
    if (!T.active() || S.tut.budgetMoved) return;
    S.tut.budgetMoved = true;
    T.render();
    const note = document.querySelector('.coach-in-panel');
    if (note) note.innerHTML = T.panelNoteHTML(S);
  };
  T.panelNoteHTML = function (S) {
    if (S.tut.budgetMoved) return G.L('✅ The money moves overnight. Watch tonight\'s Ripple Report to see where it lands. Press <b>Done</b> when you\'re ready.');
    const pct = Math.round(G.Sim.share(S.nation, 'perks') * 100), leak = Math.round(G.Sim.leak(S.nation) * 100);
    return G.L('🧭 <b>Your first budget.</b> MPs\' Perks take <b>{pct}%</b> and do nothing for your family, and corruption leaks <b>{leak}%</b> of the rest. Try moving some money from Perks to Health or Oversight. Careful: cut perks below 8% and angry MPs send goons and stall the budget.', { pct, leak });
  };
  T.panelNote = function (S, id) {
    if (!T.active() || id !== 'ministry' || STEPS[S.tut.i].id !== 'budget') return '';
    return '<div class="coach-in-panel">' + T.panelNoteHTML(S) + '</div>';
  };
  T.rippleNote = function (S) {
    if (!S.tut || S.tut.skipped || S.day !== 1) return '';
    return '<div class="coach-in-panel">' + G.L('🔁 <b>How to read this:</b> each row runs from a budget choice, to a service, to your family. Green means things improved today. Use it to decide what to change tomorrow. That\'s the end of the guide. Good luck, Citizen Advisor!') + '</div>';
  };

  // ---------- coach card ----------
  T.ensureCard = function () {
    let c = document.getElementById('coach');
    if (!c) {
      c = document.createElement('div');
      c.id = 'coach';
      c.innerHTML = '<div class="coach-step"></div><div class="coach-text"></div><button class="coach-skip" type="button">' + G.L('Skip guide') + '</button>';
      document.getElementById('hud').appendChild(c);
      c.querySelector('.coach-skip').addEventListener('click', () => { G.sfx('ui'); T.skip(); });
    }
    c.classList.remove('hidden');
    return c;
  };
  T.hide = function () { const c = document.getElementById('coach'); if (c) c.classList.add('hidden'); };
  T.render = function () {
    const S = G.S;
    if (!T.active()) return;
    const c = T.ensureCard();
    const st = STEPS[S.tut.i];
    c.querySelector('.coach-step').textContent = G.L('Day 1 guide · step {n} of {total}', { n: S.tut.i + 1, total: STEPS.length });
    c.querySelector('.coach-text').innerHTML = G.keyText(st.text(S, S.tut));
  };

  // ---------- world arrow pointing at the current target ----------
  T.draw = function (ctx, S) {
    if (!S || !S.tut || S.tut.finished || G.UI.modalOpen) return;
    const st = STEPS[S.tut.i];
    const tgt = st && st.target && st.target(S);
    if (!tgt) return;
    const v = G.view;
    const near = Math.hypot(S.player.x - tgt[0], S.player.y - tgt[1]) < 1.4;
    const s = G.w2s(tgt[0], tgt[1], 1.6);
    const pad = 34;
    const on = s[0] > pad && s[0] < v.w - pad && s[1] > pad && s[1] < v.h - pad;
    ctx.save();
    if (on) {
      if (near) { ctx.restore(); return; }
      const bob = Math.sin(S.t * 6) * 6;
      ctx.translate(s[0], s[1] + bob);
      arrow(ctx, Math.PI / 2);
    } else {
      // clamp to the screen edge, pointing towards the target
      const cx = v.w / 2, cy = v.h / 2, dx = s[0] - cx, dy = s[1] - cy;
      const k = Math.min((v.w / 2 - pad) / Math.abs(dx || 1e-6), (v.h / 2 - pad) / Math.abs(dy || 1e-6));
      ctx.translate(cx + dx * k, cy + dy * k);
      arrow(ctx, Math.atan2(dy, dx));
    }
    ctx.restore();
  };
  function arrow(ctx, ang) {
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(18, 0); ctx.lineTo(-10, -14); ctx.lineTo(-4, 0); ctx.lineTo(-10, 14); ctx.closePath();
    ctx.fillStyle = '#ffd43b'; ctx.strokeStyle = '#1f2430'; ctx.lineWidth = 3;
    ctx.fill(); ctx.stroke();
  }
})();
