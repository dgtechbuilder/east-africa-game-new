/* Mwananchi — UI: HUD, menus, building panels, memos, ripple report, quizzes, notebook */
(function () {
  'use strict';
  const G = window.G, Sim = G.Sim;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = G.esc;
  const fmt = G.fmt;

  const UI = (G.UI = { stack: [] });
  const isTouch = () => 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  Object.defineProperty(UI, 'modalOpen', { get: () => UI.stack.length > 0 });

  // =====================================================================
  // modal plumbing
  // =====================================================================
  UI.modal = function (html, o) {
    o = o || {};
    const root = $('#modal-root');
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap' + (o.cls ? ' ' + o.cls : '');
    wrap.innerHTML = '<div class="modal ' + (o.size || '') + '">' + (o.closable ? '<button class="x" data-close aria-label="Close">✕</button>' : '') + G.keyText(html) + '</div>';
    root.appendChild(wrap);
    UI.stack.push(wrap);
    wrap.addEventListener('click', (ev) => {
      const t = ev.target.closest('[data-close]');
      if (t) { G.sfx('ui'); UI.close(wrap); if (o.onClose) o.onClose(); }
    });
    wrap._onClose = o.onClose;
    wrap._esc = o.closable;
    requestAnimationFrame(() => wrap.classList.add('in'));
    return wrap;
  };
  UI.close = function (wrap) {
    wrap = wrap || UI.stack[UI.stack.length - 1];
    if (!wrap) return;
    UI.stack = UI.stack.filter((w) => w !== wrap);
    wrap.classList.remove('in');
    wrap.classList.add('out');
    setTimeout(() => wrap.remove(), 180);
  };
  UI.closeAll = function () { UI.stack.slice().forEach((w) => UI.close(w)); };
  const on = (wrap, sel, fn) => wrap.querySelectorAll(sel).forEach((el) => el.addEventListener('click', (e) => { G.sfx('ui'); fn(el, e); }));

  // =====================================================================
  // toasts, banners, fades
  // =====================================================================
  UI.toast = function (msg, type, dur) {
    const box = $('#toasts');
    if (!box) return;
    const t = document.createElement('div');
    t.className = 'toast ' + (type || 'info');
    t.textContent = G.keyText(msg);
    box.appendChild(t);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, (dur || 3) * 1000);
  };
  UI.dayBanner = function (S) {
    const b = document.createElement('div');
    b.className = 'banner';
    b.innerHTML = '<div>' + G.L('DAY {d}', { d: S.day }) + '</div><small>' + S.events.map((e) => e.icon + ' ' + esc(e.title)).join('  ·  ') + '</small>';
    document.body.appendChild(b);
    setTimeout(() => b.classList.add('out'), 2600);
    setTimeout(() => b.remove(), 3200);
  };
  UI.fadeOut = function (cb) {
    const f = $('#fader');
    f.classList.add('on');
    setTimeout(() => { cb(); setTimeout(() => f.classList.remove('on'), 120); }, 520);
  };

  // =====================================================================
  // HUD
  // =====================================================================
  UI.showHUD = function (show) { $('#hud').classList.toggle('hidden', !show); UI.touchVisible(show); };
  let hudT = 0;
  UI.updateHUD = function (dt) {
    const S = G.S;
    if (!S || S.passive) return;
    hudT -= dt;
    // boss bar every frame (smooth)
    const boss = S.enemies.find((e) => e.boss && !e.dead);
    const bb = $('#h-boss');
    if (boss) {
      bb.classList.remove('hidden');
      $('#hb-name').textContent = '👑 ' + boss.B.name;
      $('#hb-fill').style.width = (100 * Math.max(0, boss.hp) / boss.maxHp) + '%';
      $('#hb-imp').style.width = (boss.impunity * 100) + '%';
      $('#hb-impt').textContent = G.L('Impunity armour {imp}% — your hits do {hit}%', { imp: Math.round(boss.impunity * 100), hit: Math.round((1 - boss.impunity) * 100) });
      const ch = boss.state === 'extend';
      $('#hb-ch').classList.toggle('hidden', !ch);
      if (ch) $('#hb-ch').textContent = G.L('⚠️ TERM EXTENSION — hit him {n}x to send it to court!', { n: 3 - (boss.chHits || 0) });
    } else bb.classList.add('hidden');
    if (hudT > 0) return;
    hudT = 0.1;
    const p = S.player, n = S.nation, hh = S.household;
    p.maxHp = Math.max(p.maxHp, 1);
    $('#h-hp').style.width = (100 * p.hp / p.maxHp) + '%';
    $('#h-hpt').textContent = Math.ceil(p.hp) + '/' + p.maxHp;
    $('#h-hope').style.width = p.hope + '%';
    $('#h-hope').parentElement.classList.toggle('full', p.hope >= 100);
    $('#h-wallet').classList.toggle('hidden', S.mode !== 'campaign' && S.mode !== 'defence');
    $('.hud-bl').classList.toggle('hidden', S.t > 15 || (isTouch() && !(window.Pad && Pad.active)));
    $('#h-wallet').innerHTML = '💰 Sh ' + fmt(hh.wallet) + (hh.debt > 0 ? ' <em>' + G.L('debt {amt}', { amt: fmt(hh.debt) }) + '</em>' : '');
    let clock = '';
    if (S.mode === 'campaign') {
      const hrs = 6 + (S.time / S.dayLen) * 16;
      const hh2 = Math.floor(hrs), mm = Math.floor((hrs - hh2) * 60);
      clock = G.L('Day {d}/{n}', { d: S.day, n: G.Game.CAMPAIGN_DAYS }) + ' · ' + String(hh2).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + (S.night > 0.3 ? ' 🌙' : ' ☀️');
    } else if (S.mode === 'boss') clock = G.L('⚔️ Showdown {i}/4', { i: S.bossIdx + 1 }) + ' · ' + Math.floor(S.rushT / 60) + ':' + String(Math.floor(S.rushT % 60)).padStart(2, '0');
    else if (S.mode === 'defence') clock = G.L('🔥 Swarm {w}/{n}', { w: S.def.wave, n: G.Game.DEF_WAVES });
    else if (S.mode === 'rescue') clock = G.L('🛂 Wave {w} · Saved {s} · Lost {l}/{max}', { w: S.wave, s: S.stats.saved, l: S.stats.lost, max: S.maxLost });
    $('#h-day').textContent = clock;
    // objectives
    const obj = S.events.filter((e) => e.state !== 'pending').map((e) => {
      const st = e.state === 'done' ? '✅' : e.state === 'failed' ? '❌' : '▶';
      let extra = '';
      if (e.type === 'recruit' && e.state === 'active') { const mine = S.youths.filter((y) => y.ev === e); extra = ' <small>(' + G.L('{n} being lured', { n: mine.filter((y) => y.state === 'lured').length }) + ')</small>'; }
      if (e.result) extra = ' <small>' + esc(e.result) + '</small>';
      return '<div class="obj ' + e.state + '">' + st + ' ' + e.icon + ' ' + esc(e.title) + extra + '</div>';
    });
    const pend = S.events.filter((e) => e.state === 'pending').length;
    if (pend) obj.push('<div class="obj pending">' + (pend > 1 ? G.L('⏳ {n} more events later today', { n: pend }) : G.L('⏳ {n} more event later today', { n: pend })) + '</div>');
    if (S.mode === 'campaign' && S.events.length && S.events.every((e) => e.state === 'done' || e.state === 'failed')) obj.push('<div class="obj hint">' + G.L('🏠 Go home & press {key} to sleep', { key: G.key('E') }) + '</div>');
    if (S.def) {
      const D = S.def, left = D.queue.length + S.enemies.filter((e) => !e.dead && !e.boss).length;
      const fires = D.bldgs.filter((b) => b.fire > 0 && !b.ruined);
      const dl = [];
      if (D.active) dl.push('<div class="obj active">' + (left === 1 ? G.L('▶ {n} goon left', { n: left }) : G.L('▶ {n} goons left', { n: left })) + '</div>');
      fires.slice(0, 2).forEach((b) => dl.push('<div class="obj fire">' + G.L('🔥 {name} burning', { name: esc(b.defName) }) + ' <small>' + Math.round(b.hp) + '%</small></div>'));
      obj.unshift(...dl);
    }
    $('#h-obj').innerHTML = obj.slice(0, 4).join('');
    // chips
    const chip = (label, val, bad) => '<div class="chip ' + (bad ? 'bad' : '') + '"><small>' + label + '</small> <b>' + val + '</b></div>';
    const C = {
      corruption: () => chip(G.L('Corruption'), Math.round(n.corruption), n.corruption > 55),
      cost: () => chip(G.L('Prices'), '×' + n.costIndex.toFixed(2), n.costIndex > 1.08),
      trust: () => chip(G.L('Trust'), Math.round(n.trust) + '%', n.trust < 30),
      recruiters: () => chip(G.L('Recruiters'), Math.round(n.recruiterHeat), n.recruiterHeat > 50),
      stability: () => chip(G.L('Stability'), Math.round(S.def.stability), S.def.stability < 35),
      standing: () => { const up = S.def.bldgs.filter((b) => !b.ruined).length; return chip(G.L('Standing'), up + '/' + S.def.bldgs.length, up < S.def.bldgs.length); },
    };
    const pick = { campaign: ['corruption', 'cost', 'trust'], boss: ['corruption'], rescue: ['recruiters'], defence: ['stability', 'standing'] }[S.mode] || [];
    $('#h-chips').innerHTML = pick.map((k) => C[k]()).join('');
    UI.drawMinimap(S);
  };

  UI.drawMinimap = function (S) {
    const c = $('#minimap');
    if (!c) return;
    const ctx = c.getContext('2d');
    const W = G.World, N = W.N;
    const s = c.width / 68;
    const P = (x, y) => [c.width / 2 + (x - y) * s, 6 + (x + y) * s / 2];
    ctx.clearRect(0, 0, c.width, c.height);
    const cols = { 0: '#5aa83f', 1: '#3a3d44', 2: '#b8b0a2', 3: '#b0844f', 4: '#6cc048', 5: '#7a7f88' };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const t = W.tiles[y][x];
      ctx.fillStyle = W.solid[y][x] === 1 ? '#e8e0d0' : cols[t];
      const a = P(x, y), b = P(x + 1, y), d = P(x + 1, y + 1), e = P(x, y + 1);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(d[0], d[1]); ctx.lineTo(e[0], e[1]); ctx.fill();
    }
    if (S.def) for (const b of S.def.bldgs) {
      const q = P(b.x + b.w / 2, b.y + b.h / 2);
      if (b.ruined) { ctx.fillStyle = '#2d3436'; ctx.fillRect(q[0] - 3, q[1] - 3, 6, 6); }
      else if (b.fire > 0) { ctx.fillStyle = '#e67e22'; ctx.beginPath(); ctx.arc(q[0], q[1], 4 + Math.sin(S.t * 8) * 1.5, 0, Math.PI * 2); ctx.fill(); }
    }
    for (const ev of S.events) if (ev.state === 'active') { const q = P(ev.x, ev.y); ctx.fillStyle = ev.type === 'boss' ? '#f1c40f' : '#e74c3c'; ctx.beginPath(); ctx.arc(q[0], q[1], 5 + Math.sin(S.t * 6) * 1.5, 0, Math.PI * 2); ctx.fill(); }
    for (const y of S.youths) { const q = P(y.x, y.y); ctx.fillStyle = y.state === 'lured' ? '#ff7675' : '#ffeaa7'; ctx.fillRect(q[0] - 1.5, q[1] - 1.5, 3, 3); }
    for (const e of S.enemies) if (!e.dead) { const q = P(e.x, e.y); ctx.fillStyle = e.boss ? '#f1c40f' : '#c0392b'; ctx.fillRect(q[0] - 1.5, q[1] - 1.5, 3, 3); }
    const q = P(S.player.x, S.player.y); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2d3436'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(q[0], q[1], 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  };

  // =====================================================================
  // title, creator, help, pause
  // =====================================================================
  UI.showTitle = function () {
    UI.closeAll();
    UI.showHUD(false);
    $('#sandbox').classList.add('hidden');
    document.body.classList.remove('sandbox-on');
    const sv = G.Game.loadCampaign();
    const cont = sv ? `<button class="mode continue" data-continue><span>💾</span><b>${G.L('Continue Siku Kumi')}</b><small>${G.L('{name} · Day {d} of {n} · saved {ago}', { name: esc(sv.avatar.name || 'Juma'), d: sv.day, n: G.Game.CAMPAIGN_DAYS, ago: esc(ago(sv.savedAt)) })}</small></button>` : '';
    const w = UI.modal(`
      <div class="title">
        <div class="logo">MWANANCHI</div>
        <div class="sub">${G.L('Brawl for the Republic')}</div>
        <p class="tag">${G.L('Fight for your mtaa in the (fictional) <b>{country}</b>, and see every political decision land on your family\'s table.', { country: G.COUNTRY })}</p>
        <div class="modes">
          ${cont}
          <button class="mode" data-mode="campaign"><span>🏙️</span><b>${sv ? G.L('New Siku Kumi') : 'Siku Kumi'}</b><small>${sv ? G.L('10-day campaign: fight and manage (replaces your save)') : G.L('10-day campaign: fight and manage')}</small></button>
          <button class="mode featured" data-mode="defence"><span>🔥</span><b>Linda Mtaa</b><small>${G.L('Goon swarms, fires, rebuild between waves')}</small></button>
          <button class="mode" data-mode="boss"><span>👑</span><b>${G.L('Political Showdown')}</b><small>${G.L('Boss rush vs. 4 politicians')}</small></button>
          <button class="mode" data-mode="rescue"><span>🛂</span><b>${G.L('Not For Sale')}</b><small>${G.L('Stop fake-job recruiters')}</small></button>
          <button class="mode" data-mode="sandbox"><span>🏛️</span><b>${G.L('Treasury Tycoon')}</b><small>${G.L('Policy sandbox, no fighting')}</small></button>
        </div>
        <div class="links">
          <button class="link" data-help>${G.L('How to play')}</button><span class="install-link hidden"> · <button class="link" data-install>${G.L('📲 Install (plays offline)')}</button></span> · <button class="link" data-codex>${G.L('Civic Notebook ({have}/{all})', { have: G.Game.codex.size, all: Object.keys(G.CODEX).length })}</button> · <button class="link" data-lang>🌍 ${G.lang === 'sw' ? 'English' : 'Kiswahili'}</button>
        </div>
        <p class="fine">${G.L('Satire. All characters and the country are fictional; the problems are real. Press M to mute.')}</p>
      </div>`, { size: 'wide', cls: 'title-wrap' });
    on(w, '[data-mode]', (el) => { G.Audio.init(); UI.close(w); UI.showCreator(el.dataset.mode); });
    on(w, '[data-continue]', () => { G.Audio.init(); UI.close(w); if (!G.Game.resumeCampaign()) { UI.toast(G.L('That save could not be loaded. Starting fresh.'), 'bad', 4); UI.showTitle(); } });
    on(w, '[data-help]', () => UI.showHelp());
    on(w, '[data-codex]', () => UI.showCodex());
    on(w, '[data-install]', () => { if (G.pwa) G.pwa.install(); });
    on(w, '[data-lang]', () => G.setLang(G.lang === 'sw' ? 'en' : 'sw'));
    UI.refreshInstall();
  };
  UI.refreshInstall = function () {
    const show = !!(G.pwa && G.pwa.canInstall());
    document.querySelectorAll('.install-link').forEach((el) => el.classList.toggle('hidden', !show));
  };

  function ago(t) {
    const m = Math.max(0, Math.round((Date.now() - (t || 0)) / 60000));
    if (m < 1) return G.L('just now');
    if (m < 60) return G.L('{m} min ago', { m });
    const h = Math.round(m / 60);
    if (h < 24) return G.L('{h} h ago', { h });
    return G.L('{d} d ago', { d: Math.round(h / 24) });
  }

  const HATS = [[null, G.L('None')], ['cap', G.L('Cap')], ['afro', G.L('Afro')], ['headwrap', G.L('Headwrap')], ['bucket', G.L('Bucket hat')], ['beanie', G.L('Beanie')]];
  const SLOGANS = ['', 'MWANANCHI', 'HUSTLER', 'AUDIT\nTHEM', '#OPEN\nBOOKS', 'BODA\nLIFE'];
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem('mwananchi_avatar') || 'null'); } catch (e) { saved = null; }
  UI.avatar = saved || { name: 'Juma', skin: G.SKINS[2], shirt: '#e74c3c', pants: '#2c3e50', hat: 'cap', hatColor: '#f1c40f', slogan: 'MWANANCHI' };
  UI.showCreator = function (mode) {
    const A = UI.avatar;
    const sw = (key, list) => list.map((c) => `<button class="sw ${A[key] === c ? 'on' : ''}" data-k="${key}" data-v="${c}" style="background:${c}"></button>`).join('');
    const w = UI.modal(`
      <h2>${G.L('Create your Mwananchi')}</h2>
      <div class="creator">
        <canvas id="preview" width="220" height="260"></canvas>
        <div class="opts">
          <label class="field">${G.L('Name')} <input id="cr-name" maxlength="14" value="${esc(A.name)}"></label>
          <div class="field">${G.L('Skin')} <div class="sws">${sw('skin', G.SKINS)}</div></div>
          <div class="field">${G.L('Shirt')} <div class="sws">${sw('shirt', G.SHIRTS)}</div></div>
          <div class="field">${G.L('Trousers')} <div class="sws">${sw('pants', G.PANTS)}</div></div>
          <div class="field">${G.L('Hat')} <div class="chips-sel">${HATS.map(([v, l]) => `<button class="opt ${A.hat === v ? 'on' : ''}" data-hat="${v}">${l}</button>`).join('')}</div></div>
          <div class="field">${G.L('Hat colour')} <div class="sws">${sw('hatColor', G.SHIRTS)}</div></div>
          <div class="field">${G.L('Shirt slogan')} <div class="chips-sel">${SLOGANS.map((v) => `<button class="opt ${A.slogan === v ? 'on' : ''}" data-slogan="${esc(v)}">${v ? esc(v.replace('\n', ' ')) : G.L('Plain')}</button>`).join('')}</div></div>
        </div>
      </div>
      <div class="row right"><button class="btn ghost" data-back>${G.L('← Back')}</button><button class="btn big" data-go>${G.L('Start ▶')}</button></div>`, { size: 'wide' });
    const refresh = () => {
      w.querySelectorAll('.sw').forEach((b) => b.classList.toggle('on', A[b.dataset.k] === b.dataset.v));
      w.querySelectorAll('[data-hat]').forEach((b) => b.classList.toggle('on', String(A.hat) === b.dataset.hat));
      w.querySelectorAll('[data-slogan]').forEach((b) => b.classList.toggle('on', A.slogan === b.dataset.slogan));
    };
    on(w, '.sw', (el) => { A[el.dataset.k] = el.dataset.v; refresh(); });
    on(w, '[data-hat]', (el) => { A.hat = el.dataset.hat === 'null' ? null : el.dataset.hat; refresh(); });
    on(w, '[data-slogan]', (el) => { A.slogan = el.dataset.slogan; refresh(); });
    $('#cr-name', w).addEventListener('input', (e) => (A.name = e.target.value.trim() || 'Juma'));
    UI.previewLoop($('#preview', w), () => ({ skin: A.skin, shirt: A.shirt, pants: A.pants, hat: A.hat, hatColor: A.hatColor, face: 'smile', shirtText: A.slogan }), w);
    on(w, '[data-back]', () => { UI.close(w); UI.showTitle(); });
    on(w, '[data-go]', () => {
      try { localStorage.setItem('mwananchi_avatar', JSON.stringify(A)); } catch (e) { /* ignore */ }
      UI.close(w);
      G.Game.newSession(mode, Object.assign({}, A));
    });
  };

  // spinning character preview on a small canvas
  UI.previewLoop = function (cv, lookFn, wrap) {
    const ctx = cv.getContext('2d');
    const ch = { x: 0, y: 0, z: 0, yaw: 0.6, look: lookFn(), pose: {}, walkPh: 0 };
    let t = 0;
    const loop = () => {
      if (!wrap.isConnected) return;
      t += 0.016;
      ch.look = lookFn(); ch.yaw = 0.7 + Math.sin(t * 0.8) * 0.9;
      G.walkPose(ch, 0.016, false);
      ch.pose.aR = Math.sin(t * 2) * 0.2 - 0.2;
      const saveV = Object.assign({}, G.view);
      G.view.zoom = 2.6; G.view.ox = 0; G.view.oy = G.isoY(0, 0, 0.9); G.view.cx = cv.width / 2; G.view.cy = cv.height / 2 + 10;
      ctx.clearRect(0, 0, cv.width, cv.height);
      G.drawShadow(ctx, 0, 0, 0.45, 0.25);
      G.drawChar(ctx, ch);
      Object.assign(G.view, saveV);
      requestAnimationFrame(loop);
    };
    loop();
  };

  UI.showHelp = function () {
    UI.modal(`
      <h2>${G.L('How to play')}</h2>
      <div class="cols2">
        <div>
          <h3>${G.L('🥊 Fight (keyboard)')}</h3>
          <ul class="keys">
            <li>${G.L('<kbd>WASD</kbd>/<kbd>Arrows</kbd> move')}</li>
            <li>${G.L('<kbd>J</kbd> punch combo (×3 → uppercut)')}</li>
            <li>${G.L('<kbd>K</kbd> Mtaa Kick (heavy, knocks down)')}</li>
            <li>${G.L('<kbd>L</kbd> <b>Sauti ya Mwananchi</b> — special shockwave when HOPE is full')}</li>
            <li>${G.L('<kbd>Space</kbd> dodge roll (invincible)')}</li>
            <li>${G.L('<kbd>E</kbd> interact · warn youths · enter buildings')}</li>
            <li>${G.L('<kbd>N</kbd> Civic Notebook · <kbd>Esc</kbd> menu · <kbd>M</kbd> mute · <kbd>+</kbd>/<kbd>-</kbd> zoom')}</li>
          </ul>
          <p>${G.L('On a phone: left thumb = move, buttons on the right. Controllers work too: connect one and press any button.')}</p>
        </div>
        <div>
          <h3>${G.L('🏛️ Govern')}</h3>
          <p>${G.L('Walk to a building\'s glowing doormat and press <kbd>E</kbd>:')}</p>
          <ul>
            <li>${G.L('<b>Ministry</b> — split the national budget, set VAT & borrowing, pass policies.')}</li>
            <li>${G.L('<b>Hospital</b> — split funds between staff, medicine, equipment; set fees.')}</li>
            <li>${G.L('<b>School</b> — teachers, books, meals, fees.')}</li>
            <li>${G.L('<b>Home</b> — your family\'s finances. Sleep to end the day.')}</li>
            <li>${G.L('<b>Market</b> — buy power-ups at today\'s prices. <b>Jobs Bureau</b> — expose fake job ads.')}</li>
          </ul>
        </div>
      </div>
      <h3>🔥 Linda Mtaa</h3>
      <p>${G.L('Politicians send swarms of paid goons. Arsonists set buildings alight: stand next to a burning building and press <kbd>E</kbd> to throw water. Between swarms, repair, add defences and pass policies that cut the chaos at its source.')}</p>
      <h3>${G.L('🔁 The ripple')}</h3>
      <p>${G.L('Every night the simulation runs: your budget becomes clinics and classrooms (minus what leaks to corruption), prices move, recruiters respond to unemployment. The <b>Ripple Report</b> shows how each decision reached your family. The fights change too: more potholes slow you, corruption gives bosses <b>Impunity armour</b>, unemployment fills the bus stage with recruiters, and hospital quality sets your max HP.')}</p>
      <div class="row right"><button class="btn" data-close>${G.L('Got it')}</button></div>`, { size: 'wide', closable: true });
  };

  UI.showPause = function () {
    const S = G.S;
    const w = UI.modal(`
      <h2>${G.L('Paused')}</h2>
      <div class="stack">
        <button class="btn big" data-close>${G.L('▶ Resume')}</button>
        <button class="btn" data-help>${G.L('How to play')}</button>
        <button class="btn" data-codex>${G.L('Civic Notebook')}</button>
        <button class="btn" data-mute>${G.Audio.muted ? G.L('Sound: off') : G.L('Sound: on')}</button>
        <button class="btn" data-light title="${G.L('Flat, Key light, Fill + rim, Glow + fog')}">${G.L('Lighting: {look}', { look: esc(G.L(G.Lighting.label(G.Lighting.getLighting()))) })}</button>
        <button class="btn" data-fx title="${G.L('Screen shake and flashes')}">${G.L(Feel.label)}</button>
        <button class="btn" data-lang>🌍 ${G.lang === 'sw' ? 'English' : 'Kiswahili'}</button>
        <button class="btn ghost" data-quit>${G.L('Quit to title')}</button>
      </div>
      ${S && S.mode === 'campaign' ? '<p class="fine">' + G.L('Progress saves every morning. Quitting now resumes from the start of Day {d}.', { d: S.day }) + '</p>' : ''}`, { closable: true });
    on(w, '[data-help]', () => UI.showHelp());
    on(w, '[data-codex]', () => UI.showCodex());
    on(w, '[data-mute]', (el) => { G.Audio.init(); el.textContent = G.Audio.toggleMute() ? G.L('Sound: off') : G.L('Sound: on'); });
    on(w, '[data-lang]', () => G.setLang(G.lang === 'sw' ? 'en' : 'sw'));
    on(w, '[data-light]', (el) => { el.textContent = G.L('Lighting: {look}', { look: G.L(G.Lighting.label(G.Lighting.cycle())) }); });
    on(w, '[data-fx]', (el) => { Feel.cycle(); el.textContent = G.L(Feel.label); });
    on(w, '[data-quit]', () => { G.Game.toTitle(); });
  };

  UI.showCodex = function () {
    const ids = Object.keys(G.CODEX);
    const have = G.Game.codex;
    const list = ids.map((id) => {
      const c = G.CODEX[id];
      if (!have.has(id)) return `<div class="cx locked"><span>❔</span><div><b>???</b><small>${G.L('Keep playing to unlock')}</small></div></div>`;
      const isNew = G.Game.newCodex.has(id);
      return `<details class="cx" ${isNew ? 'open' : ''}><summary><span>${c.icon}</span><b>${esc(c.t)}</b>${isNew ? '<i class="new">' + G.L('NEW') + '</i>' : ''}</summary><p>${esc(c.b)}</p><p class="tip">${esc(c.d)}</p></details>`;
    }).join('');
    G.Game.newCodex.clear();
    UI.modal(`<h2>${G.L('📓 Civic Notebook')} <small>${have.size}/${ids.length}</small></h2><p class="muted">${G.L('The real issues behind the game. Unlocked by fighting, choosing and exploring.')}</p><div class="codex">${list}</div><div class="row right"><button class="btn" data-close>${G.L('Close')}</button></div>`, { size: 'wide', closable: true });
  };

  // =====================================================================
  // campaign: intro, newspaper, memos, ripple, final
  // =====================================================================
  UI.showIntro = function (S, cb) {
    const hh = S.household;
    const w = UI.modal(`
      <div class="paper">
        <div class="mast">${G.L('THE DAILY MWANANCHI')} <small>${G.L('Mtaa Edition · Price: Sh 60 (was Sh 40)')}</small></div>
        <h1>${G.L('LOCAL BODA RIDER FILLS POTHOLE WITH OWN HANDS; GOES VIRAL; GOVERNMENT PANICS')}</h1>
        <p>${G.L('<b>{name}</b> — boda boda rider, parent of little <b>{kid}</b> (Class 4) — became a national sensation after filling a pothole on Mtaa Road with a jembe and pure frustration.', { name: esc(hh.name), kid: esc(hh.kid) })}</p>
        <p>${G.L('In a desperate PR move, the government has appointed {name} as <b>"Citizen Advisor"</b> with keys to the <b>Ministry of Everything</b>, <b>Mtaa Hospital</b> and <b>Mtaa Primary School</b> for the next <b>10 days</b>.', { name: esc(hh.name) })}</p>
        <p>${G.L('Sources say prices are up, the hospital is low on drugs, MPs\' perks eat a huge slice of the budget, and strangers at the bus stage are promising "jobs in Europe". "How hard can it be?" {name} reportedly said.', { name: esc(hh.name) })}</p>
      </div>
      <div class="howto">
        <div>${G.L('<b>🥊 Each day</b> trouble breaks out around Mtaa — fight it. <kbd>J</kbd> punch, <kbd>K</kbd> kick, <kbd>Space</kbd> dodge, <kbd>L</kbd> special.')}</div>
        <div>${G.L('<b>🏛️ Any time</b> walk to a building\'s doormat and press <kbd>E</kbd> to manage it. Changes take effect overnight.')}</div>
        <div>${G.L('<b>🔁 Each night</b> the Ripple Report shows how your choices reached your family\'s table — and how they\'ll change tomorrow\'s fights.')}</div>
      </div>
      <div class="row right"><label class="tut-opt"><input type="checkbox" data-tut ${G.Tutorial && G.Tutorial.seen() ? '' : 'checked'}> ${G.L('Guide me through Day 1')}</label><button class="btn big" data-go>${G.L('Start Day 1 ▶')}</button></div>`, { size: 'wide' });
    on(w, '[data-go]', () => { const t = w.querySelector('[data-tut]'); S.wantTutorial = !!(t && t.checked); UI.close(w); cb(); });
  };

  UI.showNewspaper = function (S, report, cb) {
    if (!report) { cb(); return; }
    const notes = (report.msgs || []).map((m) => `<li>${m.icon} ${esc(m.text)}</li>`).join('');
    const w = UI.modal(`
      <div class="paper">
        <div class="mast">${G.L('THE DAILY MWANANCHI')} <small>${G.L('Day {d} · Sh {p}', { d: S.day, p: Math.round(60 * S.nation.costIndex) })}</small></div>
        <h1>${esc(report.headline)}</h1>
        ${report.extraHeads.map((h) => `<h3>${esc(h)}</h3>`).join('')}
        ${notes ? `<div class="later"><b>${G.L('Consequences arriving today:')}</b><ul>${notes}</ul></div>` : ''}
        <p class="weather">${G.L('Weather: {w}', { w: G.pick([G.L('Hot. Like the prices.'), G.L('Cloudy with a chance of Finance Bill.'), G.L('Sunny. Potholes full of rain anyway.'), G.L('Windy. Promises blowing everywhere.')]) })}</p>
      </div>
      <div class="row right"><button class="btn big" data-go>${G.L('Read today\'s memos ▶')}</button></div>`, { size: 'mid' });
    on(w, '[data-go]', () => { UI.close(w); cb(); });
  };

  UI.showMemo = function (S, memo, cb) {
    const w = UI.modal(`
      <div class="memo">
        <div class="memo-from">${memo.icon} ${G.L('MEMO · from <b>{from}</b>', { from: esc(memo.from) })}</div>
        <h2>${esc(memo.title)}</h2>
        <p>${esc(memo.text)}</p>
        <div class="opts">${memo.options.map((o, i) => `<button class="choice" data-i="${i}"><b>${esc(o.label)}</b><small>${esc(o.hint || '')}</small></button>`).join('')}</div>
        <details class="fact"><summary>${G.L('📓 Why this matters (the real-world bit)')}</summary><p>${esc(memo.fact)}</p></details>
      </div>`, { size: 'mid' });
    on(w, '[data-i]', (el) => {
      const opt = memo.options[+el.dataset.i];
      UI.close(w);
      UI.toast(G.L('📝 Decision: {label}', { label: opt.label }), 'info', 3);
      cb(opt);
    });
  };

  const deltaChip = (label, a, b, goodUp, fmtF) => {
    const d = b - a;
    const f = fmtF || ((v) => Math.round(v));
    const cls = Math.abs(d) < 0.5 && !fmtF ? 'flat' : (d > 0) === goodUp ? 'good' : 'bad';
    const arrow = Math.abs(d) < (fmtF ? 0.005 : 0.5) ? '→' : d > 0 ? '▲' : '▼';
    return `<div class="dchip ${Math.abs(d) < (fmtF ? 0.005 : 0.5) ? 'flat' : cls}"><small>${label}</small><b>${f(b)}</b><i>${arrow}</i></div>`;
  };

  UI.showRipple = function (S, R, cb) {
    const hh = S.household;
    const cur = S.history[S.history.length - 1];
    const prev = S.history.length > 1 ? S.history[S.history.length - 2] : cur;
    const ledger = R.ledger.map((l) => `<tr class="${l.amt < 0 ? 'neg' : 'pos'}"><td>${l.icon}</td><td>${esc(l.label)}</td><td>${l.amt < 0 ? '−' : '+'}Sh ${fmt(Math.abs(l.amt))}${l.debt ? ' <small>(' + G.L('debt') + ')</small>' : ''}</td></tr>`).join('');
    const chains = R.chains.map((c) => `<div class="chain ${c.tone}"><span class="ci">${c.icon}</span><div class="steps">${c.steps.map((s, i) => `<div class="step">${esc(s)}</div>${i < c.steps.length - 1 ? '<div class="arr">➜</div>' : ''}`).join('')}</div></div>`).join('');
    const notes = [...(R.notes || []).map((n) => `<li>${esc(n)}</li>`), ...(R.msgs || []).map((m) => `<li>${m.icon} ${esc(m.text)}</li>`)].join('');
    const p = prev;
    const w = UI.modal(`
      <h2>${G.L('🌙 Night {d} — The Ripple Report', { d: S.day })}</h2>
      <p class="muted">${G.L('How today\'s governance reached {name}\'s family. Policies change slowly — watch the arrows over several days.', { name: esc(hh.name) })}</p>
      ${G.Tutorial ? G.Tutorial.rippleNote(S) : ''}
      <div class="dchips">
        ${deltaChip(G.L('Corruption'), p.corruption, cur.corruption, false)}
        ${deltaChip(G.L('Public trust'), p.trust, cur.trust, true)}
        ${deltaChip(G.L('Hospital'), p.hospital, cur.hospital, true)}
        ${deltaChip(G.L('School'), p.school, cur.school, true)}
        ${deltaChip(G.L('Roads'), p.roads, cur.roads, true)}
        ${deltaChip(G.L('Youth jobless %'), p.unemployment, cur.unemployment, false)}
        ${deltaChip(G.L('Recruiters'), p.recruiters, cur.recruiters, false)}
        ${deltaChip(G.L('Cost ×'), p.cost / 50, cur.cost / 50, false, (v) => v.toFixed(2))}
      </div>
      <div class="ripple">
        <div class="ledger">
          <h3>${G.L('🏠 Household ledger')}</h3>
          <table>${ledger}</table>
          <div class="tot">${G.L('Wallet: <b>Sh {amt}</b>', { amt: fmt(hh.wallet) })}${hh.debt > 0 ? ' · ' + G.L('Debt: <b class="neg">Sh {amt}</b>', { amt: fmt(hh.debt) }) : ''}</div>
          <div class="fam">${G.L('❤️ Family health {fh} · 📚 {kid}\'s learning {kl} · 🙂 Morale {m}', { fh: Math.round(hh.familyHealth), kid: esc(hh.kid), kl: Math.round(hh.kidLearning), m: Math.round(hh.morale) })}</div>
          ${notes ? `<h3>${G.L('📰 Overnight')}</h3><ul class="notes">${notes}</ul>` : ''}
        </div>
        <div class="chains"><h3>${G.L('🔁 Cause → effect → your life')}</h3>${chains}</div>
      </div>
      <div class="row right">
        ${S.mode === 'sandbox' ? '' : '<button class="btn ghost" data-codex>' + G.L('📓 Notebook') + '</button>'}
        <button class="btn big" data-go>${S.mode === 'campaign' && S.day >= G.Game.CAMPAIGN_DAYS ? G.L('See final report ▶') : G.L('Sleep → Day {d} ▶', { d: S.day + 1 })}</button>
      </div>`, { size: 'wide' });
    on(w, '[data-codex]', () => UI.showCodex());
    on(w, '[data-go]', () => { UI.close(w); cb(); });
  };

  UI.showFinal = function (S, reason) {
    if (S.mode === 'campaign') G.Game.clearCampaign();
    const n = S.nation, h = S.hospital, s = S.school, hh = S.household, st = S.stats;
    const first = S.history[0] || {};
    const totalY = st.saved + st.lost;
    const score = Math.round(
      (100 - n.corruption) * 0.15 + n.trust * 0.15 + h.quality * 0.12 + s.quality * 0.12 + n.roadQuality * 0.06 + (100 - n.unemployment) * 0.08 +
      (totalY ? (st.saved / totalY) * 100 : 70) * 0.12 + hh.familyHealth * 0.08 + hh.kidLearning * 0.07 + Math.min(100, st.bosses * 25) * 0.05);
    const grade = score >= 80 ? 'A' : score >= 68 ? 'B' : score >= 55 ? 'C' : score >= 42 ? 'D' : 'E';
    const epi = [];
    epi.push(n.corruption < 35 ? G.L('🔍 Auditors are busy and budgets mostly reach their targets. Leakage is down to {p}%.', { p: Math.round(Sim.leak(n) * 100) }) : G.L('🔍 Corruption is still eating {p}% of every shilling. The tenderpreneurs are planning a party.', { p: Math.round(Sim.leak(n) * 100) }));
    epi.push(h.quality > 60 ? G.L('🏥 Mtaa Hospital has nurses AND medicine at the same time. Locals are suspicious but grateful.') : G.L('🏥 The hospital still sends patients to private chemists. Families pay twice: in taxes and out of pocket.'));
    epi.push(s.quality > 60 ? G.L('📚 {kid} is reading chapter books and correcting adults.', { kid: hh.kid }) : G.L('📚 {kid}\'s classroom is still crowded. Learning: {l}/100.', { kid: hh.kid, l: Math.round(hh.kidLearning) }));
    epi.push(totalY ? G.L('🛂 Youths kept safe from fake-job traffickers: {saved} of {total}.', { saved: st.saved, total: totalY }) + ' ' + (st.lost ? G.L('{n} families are still waiting for a phone call.', { n: st.lost }) : G.L('Every one came home.')) : G.L('🛂 The bus stage stayed quiet.'));
    epi.push(hh.debt > 0 ? G.L('📱 Your family owes Sh {amt} to Haraka Loans. The SMSes have started.', { amt: fmt(hh.debt) }) : G.L('💰 Your family ends debt-free with Sh {amt} saved.', { amt: fmt(hh.wallet) }));
    epi.push(n.trust > 55 ? G.L('🤝 Public trust is {t}% — people are paying taxes and showing up to budget meetings.', { t: Math.round(n.trust) }) : G.L('🤝 Public trust sits at {t}%. People believe it when they see it.', { t: Math.round(n.trust) }));
    const choices = (S.choices || []).map((c) => `<li><b>${G.L('Day {d}', { d: c.day })}</b> · ${esc(c.title)} → <i>${esc(c.choice)}</i></li>`).join('');
    const row = (l, a, b, goodUp, f) => { f = f || ((v) => Math.round(v)); const good = (b > a) === goodUp; return `<tr><td>${l}</td><td>${f(a)}</td><td class="${Math.abs(b - a) < 0.5 ? '' : good ? 'pos' : 'neg'}">${f(b)}</td></tr>`; };
    const w = UI.modal(`
      <h2>${reason === 'collapse' ? G.L('📢 The people have taken to the streets') : G.L('🏁 Your 10 days are up')}</h2>
      ${reason === 'collapse' ? '<p>' + G.L('Public trust collapsed. Massive peaceful protests demand accountability — and your Citizen Advisor badge. Maybe next time, keep an eye on perks, prices and corruption.') + '</p>' : ''}
      <div class="final">
        <div class="grade g${grade}">${grade}<small>${score}/100</small></div>
        <div>
          <table class="cmp"><tr><th></th><th>${G.L('Day 1')}</th><th>${G.L('Now')}</th></tr>
            ${row(G.L('Corruption'), first.corruption || 62, n.corruption, false)}
            ${row(G.L('Public trust'), first.trust || 36, n.trust, true)}
            ${row(G.L('Hospital quality'), first.hospital || 39, h.quality, true)}
            ${row(G.L('School quality'), first.school || 38, s.quality, true)}
            ${row(G.L('Road quality'), first.roads || 38, n.roadQuality, true)}
            ${row(G.L('Youth unemployment %'), first.unemployment || 38, n.unemployment, false)}
            ${row(G.L('National debt (Bn)'), first.debt || 120, n.debt, false)}
          </table>
          <p class="muted">${G.L('Bosses beaten {b}/4 · Enemies {e} · Knock-outs {k}', { b: st.bosses, e: st.beaten, k: st.kos })}</p>
        </div>
      </div>
      <h3>${G.L('Epilogue')}</h3><ul class="epi">${epi.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>
      <details><summary>${G.L('Your decisions ({n})', { n: (S.choices || []).length })}</summary><ul class="choices">${choices}</ul></details>
      <p class="fine">${G.L('Real governance is slower, messier and more human than this game — but the links are real: budgets that leak become empty pharmacies; joblessness feeds traffickers; informed, organised citizens change outcomes.')}</p>
      <div class="row right"><button class="btn ghost" data-codex>${G.L('📓 Notebook')}</button><button class="btn big" data-title>${G.L('Back to title')}</button></div>`, { size: 'wide' });
    on(w, '[data-codex]', () => UI.showCodex());
    on(w, '[data-title]', () => G.Game.toTitle());
  };

  // =====================================================================
  // bosses
  // =====================================================================
  UI.showBossIntro = function (S, e) {
    const B = e.B;
    const imp = Math.round(e.impunity * 100);
    const w = UI.modal(`
      <div class="bossintro">
        <div class="bi-top"><span>👑</span><div><h2>${esc(B.name)}</h2><small>${esc(B.title)}</small></div></div>
        <p class="quote">${esc(B.intro)}</p>
        <p>${G.L('<b>Moves:</b> {moves}', { moves: esc(B.moves) })}</p>
        <div class="imp"><div class="imp-bar"><i style="width:${imp}%"></i></div><p>${G.L('<b>Impunity armour: {imp}%</b> — set by national corruption ({c}). Your hits do {hit}% damage.', { imp, c: Math.round(S.nation.corruption), hit: 100 - imp })} ${imp > 40 ? G.L('Pick up 📁 <b>evidence</b> dropped by minions to strip it, and fund oversight to weaken future bosses.') : G.L('Good governance has weakened him!')}</p></div>
        <details class="fact"><summary>${G.L('📓 The real-world bit')}</summary><p>${esc(B.fact)}</p></details>
      </div>
      <div class="row right"><button class="btn big danger" data-go>${G.L('FIGHT! ▶')}</button></div>`, { size: 'mid' });
    on(w, '[data-go]', () => UI.close(w));
  };
  UI.showBossDefeat = function (S, e, cb) {
    const B = e.B;
    const w = UI.modal(`
      <div class="bossintro win">
        <div class="bi-top"><span>🏆</span><div><h2>${G.L('{name} defeated!', { name: esc(B.name) })}</h2></div></div>
        <p class="quote">${esc(B.defeat)}</p>
        <p class="fact-plain">📓 ${esc(B.fact)}</p>
        ${S.mode === 'campaign' ? '<p class="muted">' + G.L('Public trust +5 · Corruption −3') + '</p>' : ''}
      </div>
      <div class="row right"><button class="btn big" data-go>${G.L('Continue ▶')}</button></div>`, { size: 'mid' });
    on(w, '[data-go]', () => { UI.close(w); if (cb) cb(); });
  };
  UI.showBossRetry = function () {
    const w = UI.modal(`<h2>K.O.!</h2><p>${G.L('The system hit back. Try again — and consider picking reforms that cut Impunity armour.')}</p>
      <div class="row right"><button class="btn ghost" data-quit>${G.L('Quit')}</button><button class="btn big" data-retry>${G.L('Retry fight')}</button></div>`, {});
    on(w, '[data-retry]', () => { UI.close(w); G.Game.retryBoss(); });
    on(w, '[data-quit]', () => G.Game.toTitle());
  };
  UI.showReforms = function (S, pool, cb) {
    const id = G.BOSS_ORDER[S.bossIdx], B = G.BOSSES[id];
    const w = UI.modal(`
      <h2>${G.L('Round {r}/4: {name}', { r: S.bossIdx + 1, name: esc(B.name) })}</h2>
      <p class="muted">${G.L('{title}. Current Impunity armour: <b>{imp}%</b> (corruption {c}). Pass ONE reform before the fight:', { title: esc(B.title), imp: Math.round(Sim.impunity(S.nation) * 100), c: Math.round(S.nation.corruption) })}</p>
      <div class="reforms">${pool.map((r, i) => `<button class="reform" data-i="${i}"><span>${r.icon}</span><b>${esc(r.name)}</b><small>${esc(r.desc)}</small></button>`).join('')}</div>`, { size: 'mid' });
    on(w, '[data-i]', (el) => { UI.close(w); cb(pool[+el.dataset.i]); });
  };
  UI.showRushWin = function (S) {
    const t = S.rushT;
    const w = UI.modal(`<h2>${G.L('🏆 The Republic is (a bit) cleaner!')}</h2>
      <p>${G.L('You beat all four bosses in <b>{m}m {s}s</b> with {k} knock-out(s).', { m: Math.floor(t / 60), s: Math.floor(t % 60), k: S.stats.kos })}</p>
      <p>${G.L('Reforms passed: {list}.', { list: S.usedReforms.map(esc).join(', ') })}</p>
      <p class="fine">${G.L('In real life, no single hero does this. Auditors, journalists, courts, whistleblowers and voters all chip away at impunity — together.')}</p>
      <div class="row right"><button class="btn big" data-title>${G.L('Back to title')}</button></div>`, {});
    on(w, '[data-title]', () => G.Game.toTitle());
  };

  // =====================================================================
  // rescue mode & quiz
  // =====================================================================
  UI.showRescueIntro = function (S, cb) {
    const w = UI.modal(`
      <h2>${G.L('🛂 Not For Sale')}</h2>
      <p>${G.L('"Agents" from the Overseas Jobs Bureau are luring young people with promises of jobs abroad — security guards, drivers, warehouse work. The van at the end of Airport Road is one-way.')}</p>
      <ul>
        <li>${G.L('Hit an agent dragging a youth to <b>free</b> them.')}</li>
        <li>${G.L('Reach a youth <i>before</i> the agent and press <kbd>E</kbd> to <b>warn</b> them about red flags.')}</li>
        <li>${G.L('Between waves, spot the red flags in a job ad to raise public awareness (agents slow down; more youths say no on their own).')}</li>
        <li>${G.L('If {n} youths board the van, it\'s over.', { n: S.maxLost })}</li>
      </ul>
      <details class="fact" open><summary>${G.L('📓 The real-world bit')}</summary><p>${esc(G.CODEX.trafficking.b)}</p></details>
      <div class="row right"><button class="btn big" data-go>${G.L('Start ▶')}</button></div>`, { size: 'mid' });
    on(w, '[data-go]', () => { UI.close(w); G.Game.unlock('trafficking'); cb(); });
  };
  UI.showRescueOver = function (S) {
    const w = UI.modal(`<h2>${G.L('The van left full.')}</h2>
      <p>${G.L('You survived <b>{w}</b> wave(s), kept <b>{s}</b> young people safe, and {l} boarded the van.', { w: S.wave - 1, s: S.stats.saved, l: S.stats.lost })}</p>
      <p class="fact-plain">📓 ${esc(G.CODEX.trafficking.d)}</p>
      <div class="row right"><button class="btn ghost" data-title>${G.L('Title')}</button><button class="btn big" data-again>${G.L('Play again')}</button></div>`, {});
    on(w, '[data-title]', () => G.Game.toTitle());
    on(w, '[data-again]', () => { UI.close(w); G.Game.newSession('rescue', G.S.avatar); });
  };

  // =====================================================================
  // defence mode: intro, between-swarm prep, end screen
  // =====================================================================
  UI.showDefenceIntro = function (S, cb) {
    const w = UI.modal(`
      <h2>🔥 Linda Mtaa</h2>
      <p>${G.L('Politicians are paying gangs of goons to wreck the neighbourhood and blame each other. {n} swarms are coming. Keep the hospital, school, Ministry, the salon and your home standing.', { n: G.Game.DEF_WAVES })}</p>
      <ul>
        <li>${G.L('<b>Goons</b> come straight for you. <b>Arsonists</b> 🔥 run to buildings and set them alight. <b>Vandals</b> smash walls.')}</li>
        <li>${G.L('Buildings on fire burn down fast: stand next to one and press <kbd>E</kbd> to throw water.')}</li>
        <li>${G.L('Between swarms, spend what you earn: repair, add defences, and pass policies that cut the chaos at its source.')}</li>
        <li>${G.L('If <b>stability</b> hits zero, or every building falls, it\'s over.')}</li>
      </ul>
      <details class="fact"><summary>${G.L('📓 The real-world bit')}</summary><p>${esc(G.CODEX.unrest.b)}</p></details>
      <div class="row right"><button class="btn big" data-go>${G.L('Start ▶')}</button></div>`, { size: 'mid' });
    on(w, '[data-go]', () => { UI.close(w); cb(); });
  };

  UI.showDefencePrep = function (S, cb) {
    const D = S.def, Gm = G.Game;
    const w = UI.modal('<div class="dp"></div>', { size: 'wide' });
    const box = $('.dp', w);
    const hpCol = (v) => (v > 60 ? '#22a861' : v > 30 ? '#f29d12' : '#e5484d');
    const render = () => {
      const money = S.household.wallet, next = D.wave + 1;
      const boss = { 4: 'tumbo', 8: 'kiti' }[next];
      box.innerHTML = `
        <h2>${G.L('Swarm {w} beaten. Rebuild and get ready.', { w: D.wave })}</h2>
        <p class="muted">${boss ? G.L('You earned <b>Sh {amt}</b>. Swarm {next} of {n} is next, and <b>{boss}</b> is coming in person.', { amt: fmt(D.lastPay), next, n: Gm.DEF_WAVES, boss: esc(G.BOSSES[boss].name) }) : G.L('You earned <b>Sh {amt}</b>. Swarm {next} of {n} is next.', { amt: fmt(D.lastPay), next, n: Gm.DEF_WAVES })}</p>
        <div class="dp-top"><span class="pill money">💰 Sh ${fmt(money)}</span><div class="sbar"><span>${G.L('Stability')}</span><div><i style="width:${Math.round(D.stability)}%;background:${hpCol(D.stability)}"></i></div><b>${Math.round(D.stability)}</b></div></div>
        <h3>${G.L('Buildings')}</h3>
        <div class="dp-bldgs">${D.bldgs.map((b, i) => {
          const rc = Gm.defRepairCost(b), f = Gm.FORTIFY[b.tier];
          return `<div class="dp-b ${b.ruined ? 'ruined' : ''}">
            <div class="dp-bh"><b>${b.ruined ? '💀' : b.defIcon} ${esc(b.defName)}</b><span>${b.ruined ? G.L('Ruined') : Math.round(b.hp) + '%'}</span></div>
            <div class="dp-hp"><i style="width:${Math.max(0, b.hp)}%;background:${hpCol(b.hp)}"></i></div>
            <div class="dp-tier">${b.tier ? Gm.FORTIFY.slice(0, b.tier).map((x) => '<span title="' + esc(x.desc) + '">' + x.icon + ' ' + esc(x.name) + '</span>').join('') : '<span class="muted">' + G.L('No defences yet') + '</span>'}</div>
            <div class="dp-btns">
              ${rc ? `<button class="btn small" data-rep="${i}" ${money < rc ? 'disabled' : ''}>${b.ruined ? G.L('Rebuild') : G.L('Repair')} · Sh ${fmt(rc)}</button>` : ''}
              ${f && !b.ruined ? `<button class="btn small ghost" data-fort="${i}" title="${esc(f.desc)}" ${money < f.cost ? 'disabled' : ''}>+ ${f.icon} ${esc(f.name)} · Sh ${fmt(f.cost)}</button>` : ''}
            </div>
          </div>`;
        }).join('')}</div>
        <h3>${G.L('Policies')} <small>${G.L('pass as many as you can afford')}</small></h3>
        <div class="dp-pols">${D.offer.map((p) => {
          const done = D.passed.includes(p.id);
          return `<button class="dp-pol ${done ? 'on' : ''}" data-pol="${p.id}" ${done || money < p.cost ? 'disabled' : ''}><b>${p.icon} ${esc(p.name)}</b><small>${esc(p.desc)}</small><i>${done ? G.L('Passed ✔') : 'Sh ' + fmt(p.cost)}</i></button>`;
        }).join('')}</div>
        <div class="row right"><button class="btn big" data-go>${G.L('Start swarm {n} ▶', { n: next })}</button></div>`;
    };
    box.addEventListener('click', (ev) => {
      const t = ev.target.closest('button');
      if (!t || t.disabled) return;
      G.sfx('ui');
      if (t.dataset.go != null) { UI.close(w); cb(); return; }
      let ok = false;
      if (t.dataset.rep != null) ok = Gm.defRepair(D.bldgs[+t.dataset.rep]);
      else if (t.dataset.fort != null) ok = Gm.defFortify(D.bldgs[+t.dataset.fort]);
      else if (t.dataset.pol != null) ok = Gm.defPolicy(t.dataset.pol);
      if (ok) G.sfx('coin');
      render();
    });
    render();
  };

  UI.showDefenceOver = function (S, win) {
    const D = S.def;
    const standing = D.bldgs.filter((b) => !b.ruined).length;
    const pol = D.passed.map((id) => G.Game.DEF_POLICIES.find((p) => p.id === id).name);
    const w = UI.modal(`
      <h2>${win ? G.L('🏆 Mtaa still stands!') : G.L('🔥 The mtaa fell into chaos.')}</h2>
      <p>${win ? G.L('You held off all {n} swarms.', { n: G.Game.DEF_WAVES }) : G.L('You lasted until swarm {w} of {n}.', { w: D.wave, n: G.Game.DEF_WAVES })} ${G.L('Buildings standing: <b>{s}/{t}</b> · goons stopped: <b>{g}</b> · fires put out: <b>{f}</b> · stability: <b>{st}</b>.', { s: standing, t: D.bldgs.length, g: S.stats.beaten, f: D.doused, st: Math.round(D.stability) })}</p>
      <p>${G.L('Policies passed: {list}.', { list: pol.length ? pol.map(esc).join(', ') : G.L('none') })}</p>
      <p class="fact-plain">📓 ${esc(G.CODEX.unrest.d)}</p>
      <div class="row right"><button class="btn ghost" data-title>${G.L('Title')}</button><button class="btn big" data-again>${G.L('Play again')}</button></div>`, { size: 'mid' });
    on(w, '[data-title]', () => G.Game.toTitle());
    on(w, '[data-again]', () => { UI.close(w); G.Game.newSession('defence', G.S.avatar); });
  };

  UI.showQuiz = function (S, intro, cb) {
    const q = G.makeQuiz();
    const sel = new Set();
    const w = UI.modal(`
      <p class="muted">${esc(intro)}</p>
      <div class="jobad">
        <div class="ad-head">✈️ ${esc(q.title)}</div>
        <div class="ad-items">${q.items.map((it, i) => `<button class="ad-item" data-i="${i}">${esc(it.t)}</button>`).join('')}</div>
        <div class="ad-foot">${G.L('Tap every <b style="color:#e74c3c">RED FLAG 🚩</b>, then submit.')}</div>
      </div>
      <div class="row right"><button class="btn big" data-submit>${G.L('Submit')}</button></div>`, { size: 'mid' });
    on(w, '.ad-item', (el) => { const i = +el.dataset.i; if (sel.has(i)) sel.delete(i); else sel.add(i); el.classList.toggle('on', sel.has(i)); });
    on(w, '[data-submit]', (btn) => {
      let correct = 0;
      w.querySelectorAll('.ad-item').forEach((el) => {
        const i = +el.dataset.i, it = q.items[i], picked = sel.has(i);
        const ok = picked === it.flag;
        if (ok) correct++;
        el.classList.remove('on');
        el.classList.add(ok ? 'right' : 'wrong');
        el.innerHTML = (it.flag ? '🚩 ' : '✅ ') + esc(it.t) + '<small>' + (it.flag ? G.L('Red flag') : G.L('Safe sign')) + ' — ' + (ok ? G.L('you got it') : picked ? G.L('this one is actually OK') : G.L('you missed this one')) + '</small>';
        el.disabled = true;
      });
      S.stats.quizzes++; S.stats.quizCorrect += correct;
      G.sfx(correct >= 4 ? 'good' : 'bad');
      btn.outerHTML = `<div class="quizres">${G.L('{n}/5 correct', { n: correct })}</div><button class="btn big" data-done>${G.L('Continue ▶')}</button>`;
      on(w, '[data-done]', () => { UI.close(w); cb(correct); });
      G.Game.unlock('trafficking');
    });
  };

  // =====================================================================
  // building panels (campaign + sandbox)
  // =====================================================================
  const bar = (label, v, col, tip) => `<div class="sbar" title="${esc(tip || '')}"><span>${label}</span><div><i style="width:${Math.round(v)}%;background:${col || (v < 30 ? '#e74c3c' : v < 55 ? '#f39c12' : '#2ecc71')}"></i></div><b>${Math.round(v)}</b></div>`;

  function sliderRows(obj, keys, info, cls) {
    return keys.map((k) => `<div class="srow ${cls || ''}"><span class="sl">${info[k].icon || ''} ${info[k].name}</span><input type="range" min="0" max="50" step="1" value="${obj[k]}" data-k="${k}"><span class="sv" data-v="${k}"></span></div>`).join('');
  }

  // ---- Ministry ----
  UI.ministryHTML = function (S) {
    const n = S.nation;
    return `
      <div class="panel-head"><span>🏛️</span><div><h2>${G.L('Ministry of Everything')}</h2><small>${G.L('Split the national budget. Every shilling you move changes someone\'s day.')}</small></div></div>
      <div class="cols2">
        <div>
          <h3>${G.L('Budget split')} <small>${G.L('(drag — shares auto-balance to 100%)')}</small></h3>
          <div id="m-budget">${sliderRows(n.budget, G.BUDGET_KEYS, G.BUDGET_INFO)}</div>
          <h3>${G.L('Taxes & borrowing')}</h3>
          <div class="srow"><span class="sl">${G.L('🧾 VAT rate')}</span><input type="range" min="8" max="26" step="1" value="${n.taxRate}" id="m-tax"><span class="sv" id="m-taxv"></span></div>
          <div class="srow"><span class="sl">${G.L('💸 Borrow / day')}</span><input type="range" min="0" max="8" step="0.5" value="${n.borrow}" id="m-borrow"><span class="sv" id="m-borrowv"></span></div>
          <p class="hint">${G.L('Higher VAT = more revenue but higher food prices. Borrowing = cash now, interest forever.')}</p>
        </div>
        <div>
          <h3>${G.L('Where the money goes (per day)')}</h3>
          <div id="m-nums"></div>
          <h3>${G.L('Policies')}</h3>
          <div class="pols">${G.POLICIES.map((p) => `<button class="pol ${n.policies[p.id] ? 'on' : ''}" data-pol="${p.id}"><b>${esc(p.name)}</b><small>${esc(p.desc)} · ${G.L('−{cost} Bn/day', { cost: p.cost })}</small></button>`).join('')}</div>
        </div>
      </div>
      <p class="hint center">${G.L('⏳ Changes take effect <b>overnight</b> and ripple over several days.')}</p>`;
  };
  UI.bindMinistry = function (w, S) {
    const n = S.nation;
    const upd = () => {
      const tot = G.BUDGET_KEYS.reduce((a, k) => a + n.budget[k], 0) || 1;
      const avail = Sim.available(n, S.hospital), leak = Sim.leak(n);
      G.BUDGET_KEYS.forEach((k) => {
        const el = w.querySelector('[data-v="' + k + '"]');
        if (el) el.innerHTML = Math.round(100 * n.budget[k] / tot) + '% <small>' + (avail * n.budget[k] / tot * (1 - leak)).toFixed(1) + ' Bn</small>';
      });
      const t = w.querySelector('#m-taxv'); if (t) t.textContent = n.taxRate + '%';
      const b = w.querySelector('#m-borrowv'); if (b) b.textContent = n.borrow.toFixed(1) + ' Bn';
      const rev = Sim.revenue(n), ds = Sim.debtService(n), pc = Sim.policyCost(n);
      const nums = w.querySelector('#m-nums');
      if (nums) nums.innerHTML = `
        <table class="nums">
          <tr><td>${G.L('Tax revenue')}</td><td>+${rev.toFixed(1)} Bn</td></tr>
          <tr><td>${G.L('New borrowing')}</td><td>+${n.borrow.toFixed(1)} Bn</td></tr>
          <tr><td>${G.L('Interest on Sh {debt} Bn debt', { debt: fmt(n.debt) })}</td><td class="neg">−${ds.toFixed(1)} Bn</td></tr>
          <tr><td>${S.hospital.leased ? G.L('Policies + machine lease') : G.L('Policies')}</td><td class="neg">−${(pc + (S.hospital.leased ? 0.6 : 0)).toFixed(1)} Bn</td></tr>
          ${Sim.stall(n) > 0 ? `<tr><td>${G.L('Held back by MPs stalling the vote')}</td><td class="neg">−${Math.round(Sim.stall(n) * 100)}%</td></tr>` : ''}
          <tr class="tot"><td>${G.L('Budget to spend')}</td><td>${avail.toFixed(1)} Bn</td></tr>
          <tr><td>${G.L('Lost to corruption ("leakage")')}</td><td class="neg">${Math.round(leak * 100)}% = ${(avail * leak).toFixed(1)} Bn</td></tr>
          <tr><td>${G.L('Treasury reserve')}</td><td>${n.treasury.toFixed(1)} Bn</td></tr>
        </table>
        <div class="mini">${bar(G.L('Corruption'), n.corruption, '#e74c3c')}${bar(G.L('Trust'), n.trust)}${bar(G.L('Roads'), n.roadQuality)}${bar(G.L('Jobless %'), n.unemployment, '#e67e22')}</div>
        ${Sim.share(n, 'perks') < 0.08 ? '<p class="warn">' + G.L('⚠️ MPs\' perks below 8% — expect hired goons, and soon a stalled budget vote!') + '</p>' : ''}`;
    };
    w.querySelectorAll('#m-budget input').forEach((inp) => inp.addEventListener('input', () => { n.budget[inp.dataset.k] = +inp.value; upd(); if (G.Tutorial) G.Tutorial.onBudgetMoved(); }));
    const tax = w.querySelector('#m-tax'); if (tax) tax.addEventListener('input', () => { n.taxRate = +tax.value; upd(); });
    const bor = w.querySelector('#m-borrow'); if (bor) bor.addEventListener('input', () => { n.borrow = +bor.value; upd(); });
    on(w, '[data-pol]', (el) => { const id = el.dataset.pol; n.policies[id] = !n.policies[id]; el.classList.toggle('on', !!n.policies[id]); if (n.policies[id]) G.Game.unlock(id === 'agencyCrackdown' ? 'trafficking' : id === 'lenderRules' ? 'loanapps' : id === 'fuelSubsidy' ? 'inflation' : 'oversight'); upd(); });
    upd();
    G.Game.unlock('oversight');
  };

  // ---- Hospital ----
  const HOSP_INFO = { staff: { icon: '🧑‍⚕️', name: G.L('Staff pay') }, medicine: { icon: '💊', name: G.L('Medicine') }, equipment: { icon: '🩻', name: G.L('Equipment') }, maintenance: { icon: '🔧', name: G.L('Maintenance') } };
  UI.hospitalHTML = function (S, inWorld) {
    const h = S.hospital;
    const fee = G.HOSP_FEES[h.fee];
    return `
      <div class="panel-head"><span>🏥</span><div><h2>${G.L('Mtaa Hospital')}</h2><small>${G.L('Quality <b>{q}</b>/100 · sets your max HP ({hp}) and how your family is treated', { q: Math.round(h.quality), hp: Sim.playerMaxHp(S) })}</small></div></div>
      <div class="cols2">
        <div>
          <h3>${G.L('Status')}</h3>
          ${bar(G.L('Staff'), h.staff)}${bar(G.L('Medicine'), h.medicine)}${bar(G.L('Equipment'), h.equipment)}${bar(G.L('Maintenance'), h.maintenance)}
          ${h.staff < 25 ? '<p class="warn">' + G.L('⚠️ NURSES ON STRIKE — patients are being turned away.') + '</p>' : ''}
          <p class="hint">${G.L('Supplier: <b>{s}</b>', { s: h.supplier === 'cousin' ? G.L('Cousin Pharma Ltd 🤨 (cheap, ~half fake)') : G.L('Central Medical Store ✔') })}${h.leased ? ' · ' + G.L('7-year machine lease (−0.6 Bn/day)') : ''}</p>
          ${h.supplier === 'cousin' ? '<button class="btn small" data-central>' + G.L('Switch back to Central Medical Store') + '</button>' : ''}
          ${inWorld ? `<h3>${G.L('Get treated')}</h3><button class="btn" data-treat>${G.L('🩹 See a nurse (Sh {fee})', { fee })}</button><p class="hint">${G.L('Heals more when medicine is in stock.')}</p>` : ''}
        </div>
        <div>
          <h3>${G.L('Split the hospital\'s budget')}</h3>
          <div id="h-split">${sliderRows(h.split, Object.keys(HOSP_INFO), HOSP_INFO)}</div>
          <p class="hint">${G.L('Rough ideal: Staff 40% · Medicine 30% · Equipment 15% · Maintenance 15%. Shiny machines don\'t help without nurses.')}</p>
          <h3>${G.L('Patient fees')}</h3>
          <div class="chips-sel">${G.HOSP_FEES.map((f, i) => `<button class="opt ${h.fee === i ? 'on' : ''}" data-fee="${i}">${f ? 'Sh ' + f : G.L('Free')}</button>`).join('')}</div>
          <p class="hint">${G.L('Fees add funding, but poor families skip care when they can\'t pay. Including yours.')}</p>
        </div>
      </div>`;
  };
  UI.bindHospital = function (w, S, inWorld) {
    const h = S.hospital;
    const upd = () => { const tot = Object.values(h.split).reduce((a, b) => a + b, 0) || 1; Object.keys(h.split).forEach((k) => { const el = w.querySelector('#h-split [data-v="' + k + '"]'); if (el) el.textContent = Math.round(100 * h.split[k] / tot) + '%'; }); };
    w.querySelectorAll('#h-split input').forEach((inp) => inp.addEventListener('input', () => { h.split[inp.dataset.k] = +inp.value; upd(); }));
    on(w, '[data-fee]', (el) => { h.fee = +el.dataset.fee; w.querySelectorAll('[data-fee]').forEach((b) => b.classList.toggle('on', +b.dataset.fee === h.fee)); });
    on(w, '[data-central]', (el) => { h.supplier = 'central'; el.remove(); UI.toast(G.L('💊 Back to the Central Medical Store.'), 'good', 3); });
    on(w, '[data-treat]', () => {
      const p = S.player, hh = S.household, fee = G.HOSP_FEES[h.fee];
      if (h.staff < 25) { UI.toast(G.L('🚫 Nurses are on strike. Nobody to treat you.'), 'bad', 3); return; }
      if (p.hp >= p.maxHp) { UI.toast(G.L('You\'re already healthy!'), 'info', 2); return; }
      if (hh.wallet < fee) { UI.toast(G.L('💸 You can\'t afford the Sh {fee} fee.', { fee }), 'bad', 3); return; }
      hh.wallet -= fee;
      const heal = Math.round((p.maxHp - p.hp) * (0.35 + h.medicine / 100 * 0.65));
      p.hp += heal; G.sfx('heal');
      UI.toast(h.medicine < 40 ? G.L('🩹 Treated: +{n} HP (no proper drugs — just a bandage)', { n: heal }) : G.L('🩹 Treated: +{n} HP', { n: heal }), h.medicine < 40 ? 'warn' : 'good', 3);
    });
    upd();
    G.Game.unlock('health');
  };

  // ---- School ----
  const SCH_INFO = { teachers: { icon: '🧑‍🏫', name: G.L('Teachers') }, books: { icon: '📚', name: G.L('Books') }, feeding: { icon: '🍲', name: G.L('Meals') }, buildings: { icon: '🏫', name: G.L('Buildings') } };
  UI.schoolHTML = function (S, inWorld) {
    const s = S.school, hh = S.household;
    return `
      <div class="panel-head"><span>🏫</span><div><h2>${G.L('Mtaa Primary School')}</h2><small>${G.L('Quality <b>{q}</b>/100 · {kid} is in Class 4', { q: Math.round(s.quality), kid: esc(hh.kid) })}</small></div></div>
      <div class="cols2">
        <div>
          <h3>${G.L('Status')}</h3>
          ${bar(G.L('Teachers'), s.teachers)}${bar(G.L('Books'), s.books)}${bar(G.L('Meals'), s.feeding)}${bar(G.L('Buildings'), s.buildings)}
          ${s.chaos > 5 ? '<p class="warn">' + G.L('🐐 Curriculum chaos: −{n} quality', { n: Math.round(s.chaos) }) + '</p>' : ''}
          ${s.teachers < 22 ? '<p class="warn">' + G.L('⚠️ TEACHERS ON STRIKE') + '</p>' : ''}
          <h3>${esc(hh.kid)}</h3>
          ${bar(G.L('Learning'), hh.kidLearning, '#3498db')}
          <p class="hint">${hh.kidInSchool ? G.L('Attending class.') : G.L('Sent home — couldn\'t pay the levy.')}</p>
          ${inWorld ? `<button class="btn" data-hw>${G.L('📖 Help {kid} with homework', { kid: esc(hh.kid) })}</button>` : ''}
        </div>
        <div>
          <h3>${G.L('Split the school\'s budget')}</h3>
          <div id="s-split">${sliderRows(s.split, Object.keys(SCH_INFO), SCH_INFO)}</div>
          <p class="hint">${G.L('Rough ideal: Teachers 45% · Books 20% · Meals 15% · Buildings 20%. Hungry kids can\'t learn.')}</p>
          <h3>${G.L('School levy (per day)')}</h3>
          <div class="chips-sel">${G.SCHOOL_FEES.map((f, i) => `<button class="opt ${s.fee === i ? 'on' : ''}" data-fee="${i}">${f ? 'Sh ' + f : G.L('Free')}</button>`).join('')}</div>
          <p class="hint">${G.L('Levies fund the school — but kids are sent home when parents can\'t pay.')}</p>
        </div>
      </div>`;
  };
  UI.bindSchool = function (w, S) {
    const s = S.school;
    const upd = () => { const tot = Object.values(s.split).reduce((a, b) => a + b, 0) || 1; Object.keys(s.split).forEach((k) => { const el = w.querySelector('#s-split [data-v="' + k + '"]'); if (el) el.textContent = Math.round(100 * s.split[k] / tot) + '%'; }); };
    w.querySelectorAll('#s-split input').forEach((inp) => inp.addEventListener('input', () => { s.split[inp.dataset.k] = +inp.value; upd(); }));
    on(w, '[data-fee]', (el) => { s.fee = +el.dataset.fee; w.querySelectorAll('[data-fee]').forEach((b) => b.classList.toggle('on', +b.dataset.fee === s.fee)); });
    on(w, '[data-hw]', (el) => {
      if (S.homeworkDay === S.day) { UI.toast(G.L('You already helped today. {kid} is asleep on the textbook.', { kid: S.household.kid }), 'info', 3); return; }
      S.homeworkDay = S.day; S.household.kidLearning = Math.min(100, S.household.kidLearning + 2); S.player.hope = Math.min(100, S.player.hope + 20);
      UI.toast(G.L('📖 You helped with fractions. Learning +2, HOPE +20.'), 'good', 3); G.sfx('good'); el.disabled = true;
    });
    upd();
    G.Game.unlock('education');
  };

  // ---- Home ----
  UI.homeHTML = function (S, inWorld) {
    const hh = S.household;
    const led = (hh.lastLedger || []).map((l) => `<tr class="${l.amt < 0 ? 'neg' : 'pos'}"><td>${l.icon}</td><td>${esc(l.label)}</td><td>${l.amt < 0 ? '−' : '+'}${fmt(Math.abs(l.amt))}</td></tr>`).join('');
    const active = S.events.filter((e) => e.state === 'active' || e.state === 'pending').length;
    return `
      <div class="panel-head"><span>🏠</span><div><h2>${G.L('Home')}</h2><small>${G.L('{name}, {kid}, Grandma and a very opinionated chicken', { name: esc(hh.name), kid: esc(hh.kid) })}</small></div></div>
      <div class="cols2">
        <div>
          <div class="bigmoney">💰 Sh ${fmt(hh.wallet)}</div>
          ${hh.debt > 0 ? `<div class="debt">${G.L('📱 Haraka Loans debt: <b>Sh {amt}</b>', { amt: fmt(hh.debt) })} <small>(${G.L('{r}%/day', { r: S.nation.policies.lenderRules ? '3' : '8' })})</small></div>
          <div class="row"><button class="btn small" data-repay="500">${G.L('Repay Sh 500')}</button><button class="btn small" data-repay="all">${G.L('Repay all')}</button></div>` : ''}
          ${bar(G.L('Family health'), hh.familyHealth)}${bar(G.L('{kid}\'s learning', { kid: esc(hh.kid) }), hh.kidLearning, '#3498db')}${bar(G.L('Morale'), hh.morale, '#9b59b6')}
          <p class="hint">${G.L('Food today costs ~Sh {f} (cost index ×{c}).', { f: fmt(Sim.foodCost(S)), c: S.nation.costIndex.toFixed(2) })}</p>
        </div>
        <div>
          <h3>${G.L('Last night\'s ledger')}</h3>
          ${led ? `<table class="led">${led}</table>` : '<p class="muted">' + G.L('Nothing yet — check back after your first night.') + '</p>'}
        </div>
      </div>
      ${inWorld ? `<div class="row right">${active ? `<span class="warn small">${G.L('⚠️ {n} event(s) still active — sleeping now means they go unhandled.', { n: active })}</span>` : ''}<button class="btn big" data-sleep>${G.L('🛏️ Sleep (end Day {d})', { d: S.day })}</button></div>` : ''}`;
  };
  UI.bindHome = function (w, S) {
    const hh = S.household;
    on(w, '[data-repay]', (el) => {
      const amt = el.dataset.repay === 'all' ? Math.min(hh.debt, hh.wallet) : Math.min(500, hh.debt, hh.wallet);
      if (amt <= 0) { UI.toast(G.L('Not enough cash.'), 'bad', 2); return; }
      hh.wallet -= amt; hh.debt -= amt; G.sfx('coin');
      UI.toast(G.L('📱 Repaid Sh {amt}.', { amt: fmt(amt) }), 'good', 2);
      UI.close(w); UI.openPanel('home');
    });
    on(w, '[data-sleep]', () => { UI.close(w); G.Game.endDay(); });
  };

  // ---- Market ----
  const SHOP = [
    { id: 'ugali', icon: '🍲', name: G.L('Ugali & sukuma plate'), base: 90, desc: G.L('+40 HP'), buy: (S) => { S.player.hp = Math.min(S.player.maxHp, S.player.hp + 40); } },
    { id: 'chai', icon: '☕', name: G.L('Chai & mandazi'), base: 45, desc: G.L('Speed ↑ for 15s'), buy: (S) => { S.player.speedBuff = 15; } },
    { id: 'chapati', icon: '🫓', name: G.L('Chapati Power'), base: 70, desc: G.L('Damage +40% for 25s'), buy: (S) => { S.player.dmgBuff = 25; } },
    { id: 'radio', icon: '📻', name: G.L('Community radio airtime'), base: 120, desc: G.L('HOPE +35 (rally your neighbours)'), buy: (S) => { S.player.hope = Math.min(100, S.player.hope + 35); } },
    { id: 'book', icon: '📘', name: G.L('Storybook for the kid'), base: 300, desc: G.L('Learning +3'), buy: (S) => { S.household.kidLearning = Math.min(100, S.household.kidLearning + 3); } },
  ];
  UI.marketHTML = function (S) {
    const n = S.nation;
    return `
      <div class="panel-head"><span>🧺</span><div><h2>${G.L('Mama Mboga\'s Market')}</h2><small>${G.L('Today\'s prices ×{c} — VAT {v}%, borrowing, potholes & the economy all show up here.', { c: n.costIndex.toFixed(2), v: n.taxRate })}</small></div></div>
      <div class="shop">${SHOP.map((it) => `<button class="item" data-buy="${it.id}"><span>${it.icon}</span><b>${esc(it.name)}</b><small>${esc(it.desc)}</small><i>Sh ${Sim.price(S, it.base)}</i></button>`).join('')}</div>
      <p class="hint center">${G.L('"Eh, prices? Ask the Finance Bill, not me." — Mama Mboga')}</p>`;
  };
  UI.bindMarket = function (w, S) {
    on(w, '[data-buy]', (el) => {
      const it = SHOP.find((s) => s.id === el.dataset.buy), price = Sim.price(S, it.base);
      if (S.household.wallet < price) { UI.toast(G.L('💸 Not enough cash (Sh {p}).', { p: price }), 'bad', 2); G.sfx('bad'); return; }
      S.household.wallet -= price; it.buy(S); G.sfx('coin');
      UI.toast(it.icon + ' ' + G.L('Bought {name} for Sh {p}', { name: it.name, p: price }), 'good', 2);
    });
    G.Game.unlock('inflation');
  };

  // ---- Agency ----
  UI.agencyHTML = function (S) {
    const used = S.agencyUsedDay === S.day;
    return `
      <div class="panel-head"><span>✈️</span><div><h2>${G.L('Overseas Jobs Bureau')}</h2><small>${G.L('"Your future is ABROAD!* (*terms not provided)"')}</small></div></div>
      <p>${G.L('The walls are covered in glossy posters: <i>Security Guards — Europe — $3,000/month — NO EXPERIENCE</i>. A man in sunglasses (indoors) offers you tea and a form.')}</p>
      <p>${G.L('Go undercover: inspect today\'s job ad and spot the red flags. Get 4/5 right and you can file a report with the labour authority.')}</p>
      <div class="row right">${used ? '<span class="muted">' + G.L('You already filed a report today.') + '</span>' : '<button class="btn big" data-inspect>' + G.L('🔎 Inspect a job ad') + '</button>'}</div>
      <details class="fact"><summary>${G.L('📓 The real-world bit')}</summary><p>${esc(G.CODEX.trafficking.b)}</p><p class="tip">${esc(G.CODEX.trafficking.d)}</p></details>`;
  };
  UI.bindAgency = function (w, S) {
    on(w, '[data-inspect]', () => {
      UI.close(w);
      UI.showQuiz(S, G.L('Undercover at the Overseas Jobs Bureau. Which parts of this ad are red flags?'), (score) => {
        S.agencyUsedDay = S.day;
        if (score >= 4) {
          S.nation.recruiterHeat = Math.max(0, S.nation.recruiterHeat - 10); S.nation.awareness += 8; Sim.clampAll(S);
          S.recruiterSpeedMul = 0.8;
          UI.toast(G.L('📝 Report filed! Labour authority raids the Bureau. Recruiters −10, awareness +8, agents slowed today.'), 'good', 5);
          S.player.hope = Math.min(100, S.player.hope + 30);
        } else UI.toast(G.L('📝 Your report was too vague to act on. Study the red flags in the Notebook (N).'), 'warn', 4);
      });
    });
    G.Game.unlock('trafficking');
  };

  UI.openPanel = function (id) {
    const S = G.S;
    const map = {
      ministry: [UI.ministryHTML, UI.bindMinistry], hospital: [UI.hospitalHTML, UI.bindHospital], school: [UI.schoolHTML, UI.bindSchool],
      home: [UI.homeHTML, UI.bindHome], market: [UI.marketHTML, UI.bindMarket], agency: [UI.agencyHTML, UI.bindAgency],
    };
    const [h, b] = map[id];
    if (G.Tutorial) G.Tutorial.onPanel(id);
    const note = G.Tutorial ? G.Tutorial.panelNote(S, id) : '';
    const w = UI.modal(note + h(S, true) + '<div class="row right"><button class="btn" data-close>' + G.L('Done') + '</button></div>', { size: 'wide', closable: true });
    b(w, S, true);
  };

  // =====================================================================
  // Sandbox dashboard (non-modal side panel)
  // =====================================================================
  UI.showSandbox = function (S) {
    const box = $('#sandbox');
    box.classList.remove('hidden');
    document.body.classList.add('sandbox-on');
    let tab = 'ministry';
    const render = () => {
      const tabs = [['ministry', G.L('🏛️ Ministry')], ['hospital', G.L('🏥 Hospital')], ['school', G.L('🏫 School')], ['home', G.L('🏠 Family')], ['charts', G.L('📈 Trends')]];
      let body = '';
      if (tab === 'ministry') body = UI.ministryHTML(S);
      if (tab === 'hospital') body = UI.hospitalHTML(S, false);
      if (tab === 'school') body = UI.schoolHTML(S, false);
      if (tab === 'home') body = UI.homeHTML(S, false);
      if (tab === 'charts') body = '<div class="panel-head"><span>📈</span><div><h2>' + G.L('Trends') + '</h2><small>' + G.L('Day by day. Decisions take days to show.') + '</small></div></div><canvas id="chart" width="760" height="300"></canvas><div id="legend" class="legend"></div>';
      box.innerHTML = `
        <div class="sb-top"><b>🏛️ ${G.L('Treasury Tycoon')}</b><span>${G.L('Day {d}', { d: S.day })}</span><button class="btn small ghost" data-quit>${G.L('Quit')}</button></div>
        <div class="tabs">${tabs.map(([k, l]) => `<button class="tab ${tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>
        <div class="sb-body">${body}</div>
        <div class="sb-foot"><button class="btn big" data-adv>${G.L('Advance day ▶')}</button></div>`;
      on(box, '[data-tab]', (el) => { tab = el.dataset.tab; render(); });
      on(box, '[data-quit]', () => G.Game.toTitle());
      on(box, '[data-adv]', () => { G.Game.sandboxAdvance(() => render()); });
      if (tab === 'ministry') UI.bindMinistry(box, S);
      if (tab === 'hospital') UI.bindHospital(box, S, false);
      if (tab === 'school') UI.bindSchool(box, S);
      if (tab === 'home') UI.bindHome(box, S);
      if (tab === 'charts') UI.drawChart($('#chart', box), $('#legend', box), S);
    };
    render();
  };

  UI.drawChart = function (cv, legend, S) {
    const ctx = cv.getContext('2d');
    const H = S.history;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    const series = [['corruption', G.L('Corruption'), '#e74c3c'], ['trust', G.L('Trust'), '#2ecc71'], ['hospital', G.L('Hospital'), '#3498db'], ['school', G.L('School'), '#f1c40f'], ['unemployment', G.L('Jobless %'), '#e67e22'], ['recruiters', G.L('Recruiters'), '#8e44ad'], ['roads', G.L('Roads'), '#7f8c8d']];
    const pad = 34, w = cv.width - pad * 2, h = cv.height - pad * 2;
    ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1; ctx.fillStyle = '#888'; ctx.font = '11px sans-serif';
    for (let v = 0; v <= 100; v += 25) { const y = pad + h - v / 100 * h; ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(pad + w, y); ctx.stroke(); ctx.fillText(v, 6, y + 4); }
    if (H.length < 2) { ctx.fillStyle = '#555'; ctx.font = '15px sans-serif'; ctx.fillText(G.L('Advance a couple of days to see trends.'), pad + 20, pad + h / 2); legend.innerHTML = ''; return; }
    series.forEach(([k, , col]) => {
      ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath();
      H.forEach((d, i) => { const x = pad + i / (H.length - 1) * w, y = pad + h - G.clamp(d[k], 0, 100) / 100 * h; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.stroke();
    });
    legend.innerHTML = series.map(([, l, c]) => `<span><i style="background:${c}"></i>${l}</span>`).join('');
  };

  // =====================================================================
  // touch controls
  // =====================================================================
  UI.touchVisible = function (show) {
    const t = $('#touch');
    if (!t) return;
    t.classList.toggle('hidden', !(show && isTouch() && !(window.Pad && Pad.active)));
  };
  UI.initTouch = function () {
    const t = $('#touch');
    const stick = $('#stick'), knob = $('#knob');
    let sid = null, cx = 0, cy = 0;
    stick.addEventListener('touchstart', (e) => { const touch = e.changedTouches[0]; sid = touch.identifier; const r = stick.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; G.stick.active = true; move(touch); e.preventDefault(); G.Audio.init(); }, { passive: false });
    const move = (touch) => { let dx = touch.clientX - cx, dy = touch.clientY - cy; const l = Math.hypot(dx, dy), m = 50; if (l > m) { dx = dx / l * m; dy = dy / l * m; } knob.style.transform = `translate(${dx}px,${dy}px)`; G.stick.x = dx / m; G.stick.y = dy / m; };
    stick.addEventListener('touchmove', (e) => { for (const touch of e.changedTouches) if (touch.identifier === sid) move(touch); e.preventDefault(); }, { passive: false });
    const end = (e) => { for (const touch of e.changedTouches) if (touch.identifier === sid) { sid = null; G.stick.active = false; G.stick.x = 0; G.stick.y = 0; knob.style.transform = ''; } };
    stick.addEventListener('touchend', end); stick.addEventListener('touchcancel', end);
    t.querySelectorAll('[data-key]').forEach((b) => b.addEventListener('touchstart', (e) => { G.pressed[b.dataset.key] = true; e.preventDefault(); G.Audio.init(); }, { passive: false }));
  };

  // HUD buttons
  UI.initHUD = function () {
    $('#btn-menu').addEventListener('click', () => { if (!UI.modalOpen) UI.showPause(); });
  };
})();
