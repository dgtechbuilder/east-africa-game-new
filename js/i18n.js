/* Mwananchi — language: English (default) or Kiswahili.
   G.L(text, params) returns the Kiswahili text when Kiswahili is on,
   and falls back to the English text when no translation exists.
   Placeholders are written {name} and filled from the second argument.
   Translations live in js/lang/sw-*.js as plain 'English': 'Kiswahili' pairs. */
(function () {
  'use strict';
  const G = (window.G = window.G || {});
  const KEY = 'mwananchi_lang_v1';
  let lang = 'en';
  try { lang = localStorage.getItem(KEY) || 'en'; } catch (e) { /* storage blocked */ }
  if (lang !== 'sw') lang = 'en';
  G.lang = lang;

  const DICT = Object.create(null);
  G.SW = DICT;
  G.swAdd = function (pairs) { for (const k in pairs) DICT[k] = pairs[k]; };
  G.i18nMissing = new Set(); // English strings asked for in Kiswahili mode with no translation

  const fill = (s, p) => (p ? String(s).replace(/\{(\w+)\}/g, (m, k) => (Object.prototype.hasOwnProperty.call(p, k) ? p[k] : m)) : s);
  G.L = function (s, p) {
    if (lang === 'sw' && typeof s === 'string') {
      if (s in DICT) return fill(DICT[s], p);
      if (s.trim()) G.i18nMissing.add(s);
    }
    return fill(s, p);
  };
  G.setLang = function (l) {
    try { localStorage.setItem(KEY, l === 'sw' ? 'sw' : 'en'); } catch (e) { /* storage blocked */ }
    location.reload();
  };

  // Game data (memos, notebook, bosses …) is written in English in data.js and sim.js.
  // In Kiswahili mode, every string value in it that has a translation is swapped in place, once, at boot.
  const SKIP = { id: 1, key: 1, type: 1, icon: 1, kind: 1, color: 1, sprite: 1, codex: 1, fx: 1 };
  function walk(o, depth) {
    if (!o || typeof o !== 'object' || depth > 8) return;
    for (const k of Object.keys(o)) {
      if (SKIP[k]) continue;
      const v = o[k];
      if (typeof v === 'string') { if (v in DICT) o[k] = DICT[v]; }
      else if (v && typeof v === 'object') walk(v, depth + 1);
    }
  }
  G.I18N_DATA = ['COUNTRY', 'LOOKS', 'ENEMY', 'BOSSES', 'MEMOS', 'POLICIES', 'CODEX', 'QUIZ_FLAGS', 'QUIZ_SAFE', 'BUDGET_INFO'];
  G.i18nApplyData = function () {
    document.documentElement.lang = lang;
    if (lang !== 'sw') return;
    G.I18N_DATA.forEach((name) => { if (typeof G[name] === 'string') G[name] = G.L(G[name]); else walk(G[name], 0); });
    document.querySelectorAll('[data-l]').forEach((el) => { el.textContent = G.L(el.textContent.trim()); });
    document.querySelectorAll('[data-lt]').forEach((el) => { el.title = G.L(el.title); });
    document.title = G.L(document.title);
  };
})();
