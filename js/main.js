/* Mwananchi — boot & main loop */
(function () {
  'use strict';
  const G = window.G;
  G.i18nApplyData(); // Kiswahili: swap translated text into the game data before anything is drawn
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  }
  window.addEventListener('resize', resize);
  resize();

  G.zoomMul = 1;
  G.Game.toTitle = function () {
    G.UI.closeAll();
    G.Game.newSession('attract', G.UI.avatar);
    G.UI.showTitle();
  };

  function globalKeys() {
    const S = G.S;
    if (G.hit('m')) { G.Audio.init(); G.UI.toast(G.Audio.toggleMute() ? '🔇 Sound off (M)' : '🔊 Sound on (M)', 'info', 1.5); }
    if (G.hit('=') || G.hit('+')) G.zoomMul = G.clamp(G.zoomMul * 1.12, 0.6, 1.8);
    if (G.hit('-') || G.hit('_')) G.zoomMul = G.clamp(G.zoomMul / 1.12, 0.6, 1.8);
    if (!S || S.passive) return;
    if (G.hit('escape') || G.hit('p')) {
      if (G.UI.modalOpen) { const top = G.UI.stack[G.UI.stack.length - 1]; if (top && top._esc) { G.UI.close(top); if (top._onClose) top._onClose(); } }
      else G.UI.showPause();
    }
    if (G.hit('n') && !G.UI.modalOpen) G.UI.showCodex();
  }

  let last = performance.now();
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.05) dt = 0.05;
    requestAnimationFrame(frame);
    try {
      globalKeys();
      const S = G.S;
      if (S && (!G.UI.modalOpen || S.passive)) G.Game.update(dt);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      G.Game.render(ctx, W, H, now);
      G.UI.updateHUD(dt);
    } catch (err) {
      if (!frame.warned) { frame.warned = true; console.error(err); }
    }
    G.endInput();
  }

  window.addEventListener('pointerdown', () => G.Audio.init(), { once: true });
  window.addEventListener('keydown', () => G.Audio.init(), { once: true });

  // wheel zoom
  canvas.addEventListener('wheel', (e) => { G.zoomMul = G.clamp(G.zoomMul * (e.deltaY < 0 ? 1.08 : 1 / 1.08), 0.6, 1.8); e.preventDefault(); }, { passive: false });

  G.UI.initHUD();
  G.UI.initTouch();

  // ---------- controllers (pad.js) ----------
  const el = (id) => document.getElementById(id), shown = (id) => !el(id).classList.contains('hidden');
  const topModal = () => G.UI.stack[G.UI.stack.length - 1] || null;
  const hudHelp = document.querySelector('.hud-bl'), HELP = hudHelp.textContent;
  let padStick = false;
  const letGo = () => { if (padStick) { padStick = false; G.stick.active = false; G.stick.x = G.stick.y = 0; } };
  const pauseGame = () => { letGo(); if (G.S && !G.S.passive && !G.UI.modalOpen) G.UI.showPause(); };
  Pad.init({
    menu: () => topModal() || (shown('sandbox') ? el('sandbox') : null),
    first: ['.btn.big', '.mode', '[data-adv]', '.btn:not(.ghost)', 'button:not(.x)'],
    onback(root) { const c = root.querySelector('[data-close]'); if (c) c.click(); },
    onstart(root) { const c = root.querySelector('.x[data-close]'); if (c) c.click(); else Pad.nav.go(root); },
    onlost() { pauseGame(); G.UI.touchVisible(shown('hud')); },
    onpanel(open) { if (open) pauseGame(); },
    onmode(on) {
      letGo(); if (on) G.Audio.init();
      G.UI.touchVisible(shown('hud'));
      hudHelp.textContent = on ? G.L('{j} punch · {k} kick · {l} special · {sp} dodge · {e} interact · {n} notebook · {esc} menu', { j: G.key('J'), k: G.key('K'), l: G.key('L'), sp: G.key('Space'), e: G.key('E'), n: G.key('N'), esc: G.key('Esc') }) : HELP;
      document.querySelector('.bar b.sp').textContent = G.key('L');
    },
    rows: [[G.L('Move'), G.L('Left stick or d-pad'), G.L('WASD or arrows')], [G.L('Punch combo'), '{2}', 'J'], [G.L('Mtaa Kick'), '{3}', 'K'], [G.L('Special when HOPE is full'), G.L('{5} or {7}'), 'L'], [G.L('Dodge roll'), '{1}', G.L('Space')], [G.L('Interact, warn, enter'), '{0}', 'E'],
      [G.L('Civic Notebook'), '{4}', 'N'], [G.L('Zoom'), G.L('Right stick up / down'), '+ / -'], [G.L('Menus'), G.L('Stick, {ok} choose, {back} close'), G.L('Arrows and Enter, Esc close')], [G.L('Pause'), '{9}', G.L('Esc')], [G.L('Sound'), '{11}', 'M'], [G.L('Skip the guided first day'), '{10}', G.L('Click Skip guide')], [G.L('This list'), '{8}', 'F2']],
    frame(list, dt, root) {
      if (!list.length) return;
      if (root || !G.S || G.S.passive) { letGo(); return; }
      let x = 0, y = 0, z = 0; for (const p of list) { x += p.x; y += p.y; z += p.ry; }
      if (Math.hypot(x, y) > 0.05) { padStick = true; G.stick.active = true; const m = Math.max(1, Math.hypot(x, y)); G.stick.x = x / m; G.stick.y = y / m; } else letGo();
      if (Math.abs(z) > 0.3) G.zoomMul = G.clamp(G.zoomMul * (1 - z * dt * 0.9), 0.6, 1.8);
      const tap = { 2: 'j', 3: 'k', 5: 'l', 7: 'l', 1: ' ', 0: 'e', 4: 'n', 9: 'escape', 11: 'm' };
      if (G.Tutorial && G.Tutorial.active() && list.some((p) => p.hit[10])) G.Tutorial.skip();
      for (const i in tap) if (list.some((p) => p.hit[i])) G.pressed[tap[i]] = true;
    },
  });
  const start = () => { G.Game.toTitle(); requestAnimationFrame(frame); };
  let started = false;
  const once = () => { if (!started) { started = true; start(); } };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(once, once);
  setTimeout(once, 1200);
})();
