/* Mwananchi — engine: math, isometric box renderer, input, audio */
(function () {
  'use strict';
  const G = (window.G = window.G || {});

  // ---------- constants ----------
  G.TW = 64; // tile width (px at zoom 1)
  G.TH = 32; // tile height
  G.ZS = 34; // px per world unit of height
  const VD = [1, 1, G.TH / G.ZS]; // direction toward the viewer (for back-face culling)
  const L0 = [0.3, 0.6, 1.0];
  const LL = Math.hypot(L0[0], L0[1], L0[2]);
  const LIGHT = [L0[0] / LL, L0[1] / LL, L0[2] / LL];
  // ground offset of a cast shadow per world unit of height. The sun sits over the front-left (+y) side,
  // like the face shading, but swung round so shadows fall to the right of things where you can see them
  // instead of hiding behind them.
  G.SUN = [0.12, -0.82];

  // ---------- utils ----------
  G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.rand = (a, b) => a + Math.random() * (b - a);
  G.randi = (a, b) => Math.floor(G.rand(a, b + 1));
  G.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  G.shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  G.dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  G.angDiff = (a, b) => {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  };
  G.fmt = (n) => Math.round(n).toLocaleString('en-US');
  G.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // seeded rng for stable world decoration
  G.seeded = function (seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // ---------- view / projection ----------
  G.view = { zoom: 1, ox: 0, oy: 0, cx: 0, cy: 0, w: 0, h: 0 };
  G.isoX = (x, y) => (x - y) * (G.TW / 2);
  G.isoY = (x, y, z) => (x + y) * (G.TH / 2) - (z || 0) * G.ZS;
  G.w2s = function (x, y, z) {
    const v = G.view;
    return [((x - y) * 32 - v.ox) * v.zoom + v.cx, ((x + y) * 16 - z * 34 - v.oy) * v.zoom + v.cy];
  };
  G.s2w = function (sx, sy) {
    const v = G.view;
    const ix = (sx - v.cx) / v.zoom + v.ox;
    const iy = (sy - v.cy) / v.zoom + v.oy;
    const a = ix / 32, b = iy / 16;
    return { x: (a + b) / 2, y: (b - a) / 2 };
  };

  // ---------- 3x4 affine matrices ----------
  const M = (G.M = {
    id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
    mul(A, B) {
      return [
        A[0] * B[0] + A[1] * B[4] + A[2] * B[8], A[0] * B[1] + A[1] * B[5] + A[2] * B[9], A[0] * B[2] + A[1] * B[6] + A[2] * B[10], A[0] * B[3] + A[1] * B[7] + A[2] * B[11] + A[3],
        A[4] * B[0] + A[5] * B[4] + A[6] * B[8], A[4] * B[1] + A[5] * B[5] + A[6] * B[9], A[4] * B[2] + A[5] * B[6] + A[6] * B[10], A[4] * B[3] + A[5] * B[7] + A[6] * B[11] + A[7],
        A[8] * B[0] + A[9] * B[4] + A[10] * B[8], A[8] * B[1] + A[9] * B[5] + A[10] * B[9], A[8] * B[2] + A[9] * B[6] + A[10] * B[10], A[8] * B[3] + A[9] * B[7] + A[10] * B[11] + A[11],
      ];
    },
    T: (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z],
    S: (s) => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0],
    RZ(a) { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; },
    RY(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; },
    RX(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; },
    ap(m, x, y, z) { return [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]]; },
    rot(m, x, y, z) { return [m[0] * x + m[1] * y + m[2] * z, m[4] * x + m[5] * y + m[6] * z, m[8] * x + m[9] * y + m[10] * z]; },
  });

  // ---------- colours ----------
  const cache = {};
  function rgb(hex) {
    if (cache[hex]) return cache[hex];
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return (cache[hex] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]);
  }
  G.rgb = rgb;
  // hex in, hex out: darken (f<1) or lighten (f>1) a colour so it can feed drawBox
  G.hexShade = function (hex, f) {
    const c = rgb(hex);
    return '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, '0')).join('');
  };
  G.shade = function (hex, f, mix, mixCol) {
    const c = rgb(hex);
    let r = c[0] * f, g = c[1] * f, b = c[2] * f;
    if (mix) {
      const m = mixCol ? rgb(mixCol) : [255, 255, 255];
      r += (m[0] - r) * mix; g += (m[1] - g) * mix; b += (m[2] - b) * mix;
    }
    return 'rgb(' + (r > 255 ? 255 : r | 0) + ',' + (g > 255 ? 255 : g | 0) + ',' + (b > 255 ? 255 : b | 0) + ')';
  };

  // ---------- box renderer ----------
  // corner index bits: 1 = +x, 2 = +y, 4 = +z. Each face lists corners as [u0v0, u1v0, u1v1, u0v1].
  const FACES = [
    { i: [1, 3, 7, 5], n: [1, 0, 0] },
    { i: [0, 2, 6, 4], n: [-1, 0, 0] },
    { i: [2, 3, 7, 6], n: [0, 1, 0] },
    { i: [0, 1, 5, 4], n: [0, -1, 0] },
    { i: [4, 5, 7, 6], n: [0, 0, 1] },
    { i: [0, 1, 3, 2], n: [0, 0, -1] },
  ];
  G.FACES = FACES;

  // point on a projected face quad, u across, v up (0..1)
  G.quv = function (q, u, v) {
    const ax = q[0][0] + (q[1][0] - q[0][0]) * u, ay = q[0][1] + (q[1][1] - q[0][1]) * u;
    const bx = q[3][0] + (q[2][0] - q[3][0]) * u, by = q[3][1] + (q[2][1] - q[3][1]) * u;
    return [ax + (bx - ax) * v, ay + (by - ay) * v];
  };

  // draw text mapped onto a (parallelogram) face quad. flip mirrors horizontally.
  G.faceText = function (ctx, q, text, o) {
    o = o || {};
    const flip = !!o.flip;
    const p0 = flip ? q[1] : q[0], p1 = flip ? q[0] : q[1], p3 = flip ? q[2] : q[3];
    const ex = p1[0] - p0[0], ey = p1[1] - p0[1];
    const fx = p0[0] - p3[0], fy = p0[1] - p3[1];
    if (Math.abs(ex * fy - ey * fx) < 4) return;
    ctx.save();
    ctx.transform(ex / 100, ey / 100, fx / 100, fy / 100, p3[0], p3[1]);
    if (o.bg) { ctx.fillStyle = o.bg; ctx.fillRect(o.bx || 4, o.by || 18, 100 - 2 * (o.bx || 4), 100 - 2 * (o.by || 18)); }
    ctx.fillStyle = o.color || '#fff';
    ctx.font = (o.weight || '700') + ' ' + (o.size || 34) + 'px Fredoka, "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lines = String(text).split('\n');
    const lh = (o.size || 34) * 1.05;
    const y0 = (o.cy || 50) - ((lines.length - 1) * lh) / 2;
    lines.forEach((ln, k) => ctx.fillText(ln, 50, y0 + k * lh, 94));
    ctx.restore();
  };

  /**
   * Draw a box. mx: 3x4 matrix (local -> world). c: local centre, h: half extents.
   * col: hex string, or array of 6 face colours [+x,-x,+y,-y,+z,-z]. o: {alpha, flash, decal(ctx, faceIndex, quad), edge}
   */
  // top-face edge k (corners TOP[k] -> TOP[k+1]) borders side face TOP_SIDE[k]
  const TOP = [4, 5, 7, 6, 4], TOP_SIDE = [3, 0, 2, 1];
  const vis = new Array(6);
  // which faces share each edge (corner pair), for rim light along silhouette edges
  const EDGE_FACES = {};
  FACES.forEach((F, f) => { for (let k = 0; k < 4; k++) { const a = F.i[k], b = F.i[(k + 1) & 3], key = a < b ? a * 8 + b : b * 8 + a; (EDGE_FACES[key] = EDGE_FACES[key] || []).push(f); } });
  const EDGE_OTHER = FACES.map((F, f) => F.i.map((a, k) => { const b = F.i[(k + 1) & 3]; const fs = EDGE_FACES[a < b ? a * 8 + b : b * 8 + a]; return fs[0] === f ? fs[1] : fs[0]; }));
  const nrm = new Array(6), nlen = new Array(6);
  // Face shading, set by js/lighting.js (G.setShading). Defaults are the Key light look:
  // brightness = amb + key * max(0, n·sun) + fill * max(0, -n·sun); "c" values are for characters.
  const SH = { amb: 0.56, key: 0.44, fill: 0, cAmb: 0.48, cKey: 0.58, cFill: 0, bevel: true, rim: null, rimDir: [0, 0, 1], rimStyles: null, rimWidth: 1 };
  G.setShading = function (o) { Object.assign(SH, o); };
  G.shading = SH;
  G.drawBox = function (ctx, mx, c, h, col, o) {
    const S = new Array(8);
    for (let i = 0; i < 8; i++) {
      const p = M.ap(mx, c[0] + (i & 1 ? h[0] : -h[0]), c[1] + (i & 2 ? h[1] : -h[1]), c[2] + (i & 4 ? h[2] : -h[2]));
      S[i] = G.w2s(p[0], p[1], p[2]);
    }
    const flash = o && o.flash;
    const edge = o && o.edge;
    const sil = o && o.sil; // silhouette pass: fill + fat stroke in one dark colour (outline behind the real draw)
    const bevel = o && o.bevel;
    const contrast = o && o.contrast; // extra shading range for characters
    const amb = contrast ? SH.cAmb : SH.amb, kl = contrast ? SH.cKey : SH.key, fl = contrast ? SH.cFill : SH.fill;
    for (let f = 0; f < 6; f++) {
      const F = FACES[f];
      const n = M.rot(mx, F.n[0], F.n[1], F.n[2]);
      const nl = Math.hypot(n[0], n[1], n[2]) || 1;
      nrm[f] = n; nlen[f] = nl;
      const dv = (n[0] * VD[0] + n[1] * VD[1] + n[2] * VD[2]) / nl;
      vis[f] = dv > 0.0001;
    }
    for (let f = 0; f < 6; f++) {
      if (!vis[f]) continue;
      const F = FACES[f], n = nrm[f], nl = nlen[f];
      ctx.beginPath();
      const a = S[F.i[0]];
      ctx.moveTo(a[0], a[1]);
      for (let k = 1; k < 4; k++) { const p = S[F.i[k]]; ctx.lineTo(p[0], p[1]); }
      ctx.closePath();
      if (sil) { ctx.fillStyle = sil; ctx.strokeStyle = sil; ctx.fill(); ctx.stroke(); continue; }
      const lt = (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / nl;
      const b = amb + kl * (lt > 0 ? lt : 0) + (fl && lt < 0 ? -fl * lt : 0);
      const fc = typeof col === 'string' ? col : col[f];
      const fill = G.shade(fc, b, flash ? 0.75 : 0);
      ctx.fillStyle = fill;
      ctx.fill();
      if (edge) { ctx.strokeStyle = G.shade(fc, b * 0.62); ctx.lineWidth = Math.max(0.6, 0.9 * G.view.zoom); }
      else { ctx.strokeStyle = fill; ctx.lineWidth = 0.7; }
      ctx.stroke();
      if (o && o.decal) o.decal(ctx, f, F.i.map((k) => S[k]));
    }
    // rim light (Fill + rim look): bright edge where a visible face meets a hidden face that faces the rim light
    if (SH.rim && !sil && !(o && o.rimMask === 0)) {
      const R = SH.rimDir, rimMask = o && o.rimMask != null ? o.rimMask : 63;
      ctx.lineWidth = Math.max(0.8, SH.rimWidth * G.view.zoom);
      for (let f = 0; f < 6; f++) {
        if (!vis[f]) continue;
        const F = FACES[f], other = EDGE_OTHER[f];
        for (let k = 0; k < 4; k++) {
          const g = other[k];
          if (vis[g] || !(rimMask & (1 << g))) continue;
          const ng = nrm[g], d = (ng[0] * R[0] + ng[1] * R[1] + ng[2] * R[2]) / nlen[g];
          if (d < 0.15) continue;
          const p0 = S[F.i[k]], p1 = S[F.i[(k + 1) & 3]];
          ctx.strokeStyle = SH.rimStyles[d > 0.95 ? 10 : Math.round(d * 10)];
          ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
        }
      }
    }
    // bevel: a thin catch-light along the top edges that face the viewer, so boxes read as solid blocks
    if (bevel && SH.bevel && !sil && vis[4]) {
      const fc = typeof col === 'string' ? col : col[4];
      ctx.strokeStyle = flash ? '#fff' : G.shade(fc, 1.2, 0.38);
      ctx.lineWidth = Math.max(0.8, (bevel === true ? 1.1 : bevel) * G.view.zoom);
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        if (!vis[TOP_SIDE[k]]) continue;
        const p0 = S[TOP[k]], p1 = S[TOP[k + 1]];
        ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]);
      }
      ctx.stroke();
    }
  };

  // depth of a world point along the view direction (for painter's sort)
  G.depth = (p) => p[0] + p[1] + p[2] * 0.01;

  // ---------- input ----------
  G.keys = {};
  G.pressed = {};
  const isField = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
  addEventListener('keydown', (e) => {
    if (isField(e.target)) return;
    const k = e.key.toLowerCase();
    if (!G.keys[k]) G.pressed[k] = true;
    G.keys[k] = true;
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) e.preventDefault();
  });
  addEventListener('keyup', (e) => { G.keys[e.key.toLowerCase()] = false; });
  addEventListener('blur', () => { G.keys = {}; });
  G.hit = (k) => !!G.pressed[k];
  G.endInput = () => { G.pressed = {}; };

  // Name of the button for a keyboard key on whatever the player is holding, and the same swap inside a sentence
  const PADKEY = { j: 2, k: 3, l: 5, ' ': 1, space: 1, e: 0, n: 4, esc: 9 };
  const padOn = () => !!(window.Pad && Pad.active);
  G.key = (k) => { const i = PADKEY[k.toLowerCase()]; return padOn() && i !== undefined ? Pad.name(i) : k; };
  // (also matches the Kiswahili wording: Mishale = arrows, bonyeza = press, Pigana (kibodi) = Fight (keyboard))
  const L = (t) => (G.L ? G.L(t) : t);
  G.keyText = (s) => !padOn() ? s : String(s).replace(/<kbd>WASD<\/kbd>\/<kbd>(Arrows|Mishale)<\/kbd>/g, () => '<kbd>' + L('Left stick') + '</kbd>').replace(/<kbd>(\w+)<\/kbd>/g, (m, k) => '<kbd>' + G.key(k) + '</kbd>').replace(/\b(press|bonyeza) ([EN])\b/gi, (m, p, k) => p + ' ' + G.key(k)).replace('Fight (keyboard)', 'Fight (controller)').replace('Pigana (kibodi)', 'Pigana (kidhibiti)');

  // touch joystick state (filled by ui.js)
  G.stick = { x: 0, y: 0, active: false };

  // ---------- audio (WebAudio synth, no files) ----------
  const A = (G.Audio = {
    ctx: null, master: null, musicGain: null, muted: false, musicOn: true, step: 0, nextT: 0, timer: null,
    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.45;
        this.master.connect(this.ctx.destination);
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.22;
        this.musicGain.connect(this.master);
        const len = this.ctx.sampleRate * 0.5;
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        this.startMusic();
      } catch (e) { this.ctx = null; }
    },
    toggleMute() {
      this.muted = !this.muted;
      if (this.master) this.master.gain.value = this.muted ? 0 : 0.45;
      return this.muted;
    },
    tone(freq, dur, type, vol, slide, when, dest) {
      if (!this.ctx) return;
      const t = when || this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + dur);
      g.gain.setValueAtTime(vol || 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(g); g.connect(dest || this.master);
      o.start(t); o.stop(t + dur + 0.02);
    },
    noise(dur, vol, freq, when, dest) {
      if (!this.ctx) return;
      const t = when || this.ctx.currentTime;
      const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = 0.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol || 0.3, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      s.connect(f); f.connect(g); g.connect(dest || this.master);
      s.start(t); s.stop(t + dur + 0.02);
    },
    sfx(n) {
      if (!this.ctx || this.muted) return;
      switch (n) {
        case 'swing': this.noise(0.08, 0.12, 2500); break;
        case 'hit': this.noise(0.1, 0.35, 900); this.tone(140, 0.1, 'square', 0.12, 60); break;
        case 'heavy': this.noise(0.18, 0.45, 500); this.tone(90, 0.25, 'sawtooth', 0.15, 40); break;
        case 'hurt': this.tone(300, 0.15, 'sawtooth', 0.12, 120); break;
        case 'coin': this.tone(988, 0.07, 'square', 0.08); this.tone(1319, 0.12, 'square', 0.08, null, this.ctx.currentTime + 0.06); break;
        case 'heal': [523, 659, 784].forEach((f, i) => this.tone(f, 0.15, 'triangle', 0.12, null, this.ctx.currentTime + i * 0.07)); break;
        case 'special': this.tone(200, 0.6, 'sawtooth', 0.18, 900); this.noise(0.5, 0.3, 300); break;
        case 'dodge': this.noise(0.12, 0.1, 4000); break;
        case 'ui': this.tone(660, 0.05, 'square', 0.06); break;
        case 'good': [523, 784, 1047].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.12, null, this.ctx.currentTime + i * 0.09)); break;
        case 'bad': [392, 311, 233].forEach((f, i) => this.tone(f, 0.22, 'sawtooth', 0.09, null, this.ctx.currentTime + i * 0.12)); break;
        case 'honk': this.tone(330, 0.25, 'square', 0.12); this.tone(415, 0.25, 'square', 0.1); break;
        case 'boss': this.tone(80, 0.9, 'sawtooth', 0.2, 50); this.tone(120, 0.9, 'square', 0.1, 70); break;
        case 'alert': this.tone(880, 0.08, 'square', 0.08); this.tone(880, 0.08, 'square', 0.08, null, this.ctx.currentTime + 0.12); break;
        case 'paper': this.noise(0.15, 0.15, 3000); break;
      }
    },
    // tiny benga-flavoured loop: bass + plucky guitar + shaker
    startMusic() {
      if (!this.ctx || this.timer) return;
      this.nextT = this.ctx.currentTime + 0.1;
      const bpm = 118, st = 60 / bpm / 4;
      const prog = [[48, 52, 55], [53, 57, 60], [55, 59, 62], [53, 57, 60]]; // C F G F
      const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
      const pat = [0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2, 2, 1, 0, 1];
      this.timer = setInterval(() => {
        if (!this.ctx) return;
        while (this.nextT < this.ctx.currentTime + 0.25) {
          const s = this.step % 64, bar = Math.floor(s / 16), b = s % 16;
          const ch = prog[bar];
          if (this.musicOn && !this.muted) {
            const dst = this.musicGain;
            if (b % 4 === 0) this.tone(mf(ch[0] - 12), st * 3, 'triangle', 0.5, null, this.nextT, dst);
            if (b % 4 === 2) this.tone(mf(ch[2] - 12), st * 1.5, 'triangle', 0.3, null, this.nextT, dst);
            if (b % 2 === 0 || b % 3 === 0) this.tone(mf(ch[pat[b]] + 12), st * 1.2, 'square', 0.12, null, this.nextT, dst);
            if (b % 2 === 1) this.noise(0.04, 0.25, 7000, this.nextT, dst);
            if (b % 8 === 4) this.noise(0.1, 0.4, 1800, this.nextT, dst);
            if (b % 8 === 0) this.tone(70, 0.12, 'sine', 0.7, 40, this.nextT, dst);
          }
          this.nextT += st;
          this.step++;
        }
      }, 60);
    },
  });
  G.sfx = (n) => A.sfx(n);
})();
