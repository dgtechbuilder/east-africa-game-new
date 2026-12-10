// ============================================================================
//  CRASH REPORTS (Sentry): errors from players' devices reach the team, with
//  the device's connection, and nothing about the player.
//
//  Off until js/sentry-config.js names a Sentry project (its DSN). Off in
//  automated browsers (the tests), and with ?nosentry in the address.
//
//  This file is tiny. The Sentry SDK (js/vendor/sentry.min.js, built from
//  tools/sentry-sdk.mjs) downloads on its own after the game has loaded, so it
//  never slows the start. Errors before then wait here and are sent once it is
//  ready. Errors the game catches and logs with console.error are reported too.
// ============================================================================

(function () {
  var cfg = window.SENTRY_SETTINGS;
  if (!cfg || !cfg.dsn || navigator.webdriver) return;
  if (/[?&]nosentry\b/.test(location.search)) return;

  var queue = [];
  var send = null;

  function report(error, handled) {
    if (send) send(error, handled);
    else if (queue.length < 10) queue.push([error, handled]);
  }

  // until the SDK arrives (it then catches these itself)
  function onError(e) { report(e.error || e.message, false); }
  function onRejection(e) { report(e.reason, false); }
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);

  // errors the game catches and logs, so they are not lost
  var consoleError = console.error;
  console.error = function () {
    for (var i = 0; i < arguments.length; i++) {
      if (arguments[i] instanceof Error) { report(arguments[i], true); break; }
    }
    return consoleError.apply(console, arguments);
  };

  function load() {
    var s = document.createElement('script');
    s.src = 'js/vendor/sentry.min.js';
    s.async = true;
    s.onload = function () {
      if (!window.SentrySDK) return;
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
      send = window.SentrySDK.start(cfg);
      var waiting = queue;
      queue = [];
      waiting.forEach(function (q) { send(q[0], q[1]); });
    };
    // no signal: try again when it comes back (the waiting errors stay here)
    s.onerror = function () {
      s.remove();
      window.addEventListener('online', load, { once: true });
    };
    document.head.appendChild(s);
  }
  function later() { setTimeout(load, 1500); }
  if (document.readyState === 'complete') later();
  else window.addEventListener('load', later, { once: true });
})();
