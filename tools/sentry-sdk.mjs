// ============================================================================
//  The Sentry SDK for crash reports, built into js/vendor/sentry.min.js, which
//  js/crash-reports.js downloads after the game has loaded. Rebuild it after changing this file (README › Crash reports).
//  Errors only: no performance tracing, no session replay.
//
//  What a report holds, and what it never holds (some players are children):
//  - kept: the error and where in the code it happened, the game version (if set),
//    whether the device is online, its connection type and memory (rough), the
//    browser, whether the game is installed to the home screen.
//  - never: a name, cookies, headers, request bodies, the IP address (the
//    Sentry project's settings drop it, see the README), the page's query
//    string or #address, console messages.
//  - offline: reports wait on the device (up to 30) and go when the signal
//    comes back.
//  - quiet: the same error is sent once in a row, at most 25 per visit.
// ============================================================================

import {
  init,
  captureException,
  makeBrowserOfflineTransport,
  makeFetchTransport,
  withScope,
} from '@sentry/browser';

const MAX_PER_VISIT = 25;
let sent = 0;
const bare = u => (typeof u === 'string' ? u.split(/[?#]/)[0] : u);

function tags() {
  const nav = navigator;
  return {
    online: nav.onLine === false ? 'no' : 'yes',
    connection: (nav.connection && nav.connection.effectiveType) || 'unknown',
    device_memory_gb: nav.deviceMemory ? String(nav.deviceMemory) : 'unknown',
    installed: window.matchMedia && matchMedia('(display-mode: standalone)').matches ? 'yes' : 'no',
    service_worker: nav.serviceWorker && nav.serviceWorker.controller ? 'yes' : 'no',
  };
}

function beforeBreadcrumb(b) {
  if (b.category === 'console') return null;
  if (b.data) for (const k of ['url', 'from', 'to']) if (typeof b.data[k] === 'string') b.data[k] = bare(b.data[k]);
  return b;
}

function beforeSend(event) {
  if (sent >= MAX_PER_VISIT) return null;
  sent++;
  delete event.user;
  if (event.request) {
    event.request.url = bare(event.request.url);
    delete event.request.query_string;
    delete event.request.cookies;
    delete event.request.headers;
  }
  if (event.breadcrumbs) event.breadcrumbs = event.breadcrumbs.map(beforeBreadcrumb).filter(Boolean);
  event.tags = { ...event.tags, ...tags() };
  return event;
}

window.SentrySDK = {
  start(cfg) {
    init({
      dsn: cfg.dsn,
      release: cfg.release,
      environment: 'production',
      transport: makeBrowserOfflineTransport(makeFetchTransport),
      transportOptions: { flushAtStartup: true },
      // nothing about the player: no user, cookies, headers, bodies or query strings
      dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
      tracesSampleRate: 0,
      // no session tracking: one less request on every visit for players on a data bundle
      integrations: all => all.filter(i => i.name !== 'BrowserSession'),
      maxBreadcrumbs: 30,
      ignoreErrors: ['ResizeObserver loop', 'Non-Error promise rejection captured'],
      denyUrls: [/^chrome-extension:\/\//, /^moz-extension:\/\//, /^safari-(web-)?extension:\/\//],
      beforeSend,
      beforeBreadcrumb,
    });
    return (error, handled) =>
      withScope(scope => {
        scope.setTag('handled', handled ? 'yes' : 'no');
        captureException(error, { mechanism: { handled, type: 'generic' } });
      });
  },
};
