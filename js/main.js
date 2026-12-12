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
  const start = () => { G.Game.toTitle(); requestAnimationFrame(frame); };
  let started = false;
  const once = () => { if (!started) { started = true; start(); } };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(once, once);
  setTimeout(once, 1200);
})();
