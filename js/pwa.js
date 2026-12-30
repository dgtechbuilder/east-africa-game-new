/* Mwananchi: install to home screen + offline play.
   Registers sw.js (not from file://, where browsers don't allow it) and keeps the browser's
   install prompt so the title screen can offer an "Install" link. iPhones have no prompt,
   so there the link explains Share → Add to Home Screen. */
(function () {
  'use strict';
  const G = window.G;
  const P = (G.pwa = { prompt: null });
  const nav = window.navigator;

  P.standalone = function () {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches) || nav.standalone === true;
  };
  P.isIOS = /iphone|ipad|ipod/i.test(nav.userAgent || '') || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  P.canInstall = function () { return !P.standalone() && (!!P.prompt || P.isIOS); };

  P.install = function () {
    if (P.prompt) {
      const ev = P.prompt;
      P.prompt = null;
      ev.prompt();
      if (ev.userChoice) ev.userChoice.then(() => { if (G.UI && G.UI.refreshInstall) G.UI.refreshInstall(); });
      return;
    }
    if (P.isIOS && G.UI) G.UI.toast(G.L('📲 Tap the Share button, then "Add to Home Screen". The game then plays offline too.'), 'info', 7);
  };

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    P.prompt = e;
    if (G.UI && G.UI.refreshInstall) G.UI.refreshInstall();
  });
  window.addEventListener('appinstalled', () => {
    P.prompt = null;
    if (G.UI) { G.UI.toast(G.L('📲 Installed! Mwananchi is on your home screen and plays offline.'), 'good', 5); if (G.UI.refreshInstall) G.UI.refreshInstall(); }
  });

  if ('serviceWorker' in nav && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => { nav.serviceWorker.register('sw.js').catch(() => { /* offline play just won't be available */ }); });
  }
})();
