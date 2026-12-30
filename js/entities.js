/* Mwananchi — characters (blocky R6-style), player, enemies, bosses, youths, projectiles, pickups, fx */
(function () {
  'use strict';
  const G = window.G, M = G.M;
  const STUD = 0.34; // world units per stud

  // =====================================================================
  // Character renderer
  // =====================================================================
  function faceDecal(e) {
    return function (ctx, f, q) {
      if (f !== 0) return;
      const w = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
      if (w < 3) return;
      const L = e.look;
      const expr = e.expr || L.face || 'smile';
      const P = (u, v) => G.quv(q, u, v);
      ctx.fillStyle = '#1b1b1b'; ctx.strokeStyle = '#1b1b1b';
      ctx.lineWidth = Math.max(1, w * 0.08); ctx.lineCap = 'round';
      const dot = (u, v, rx, ry) => { const p = P(u, v); ctx.beginPath(); ctx.ellipse(p[0], p[1], Math.max(0.8, rx * w), Math.max(0.8, ry * w), 0, 0, Math.PI * 2); ctx.fill(); };
      const line = (pts) => { ctx.beginPath(); pts.forEach(([u, v], i) => { const p = P(u, v); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.stroke(); };
      if (expr === 'shades') {
        ctx.fillStyle = '#0b0b0b';
        const a = P(0.1, 0.5), b = P(0.9, 0.5), c = P(0.9, 0.72), d = P(0.1, 0.72);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; dot(0.28, 0.66, 0.04, 0.03);
      } else if (expr === 'blank') {
        ctx.fillStyle = 'rgba(40,40,60,0.6)'; dot(0.32, 0.6, 0.08, 0.1); dot(0.68, 0.6, 0.08, 0.1);
      } else if (expr === 'sleepy' || expr === 'ko') {
        if (expr === 'ko') { line([[0.24, 0.52], [0.4, 0.68]]); line([[0.24, 0.68], [0.4, 0.52]]); line([[0.6, 0.52], [0.76, 0.68]]); line([[0.6, 0.68], [0.76, 0.52]]); }
        else { line([[0.24, 0.6], [0.4, 0.6]]); line([[0.6, 0.6], [0.76, 0.6]]); }
      } else {
        dot(0.32, 0.6, 0.065, 0.1); dot(0.68, 0.6, 0.065, 0.1);
        ctx.fillStyle = '#fff'; dot(0.34, 0.64, 0.02, 0.03); dot(0.7, 0.64, 0.02, 0.03); ctx.fillStyle = '#1b1b1b';
      }
      if (expr === 'specs') { ctx.lineWidth = Math.max(1, w * 0.05); const a = P(0.32, 0.6), b = P(0.68, 0.6); ctx.beginPath(); ctx.ellipse(a[0], a[1], w * 0.14, w * 0.14, 0, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.ellipse(b[0], b[1], w * 0.14, w * 0.14, 0, 0, Math.PI * 2); ctx.stroke(); }
      if (expr === 'angry' || (L.face === 'angry' && expr !== 'shock')) { ctx.lineWidth = Math.max(1, w * 0.07); line([[0.18, 0.84], [0.42, 0.74]]); line([[0.58, 0.74], [0.82, 0.84]]); }
      ctx.lineWidth = Math.max(1, w * 0.07);
      if (expr === 'shock' || expr === 'ko') { ctx.fillStyle = '#1b1b1b'; dot(0.5, 0.3, 0.07, 0.09); }
      else if (expr === 'grin' || (expr === 'shades' && L.face === 'shades')) {
        ctx.fillStyle = '#1b1b1b';
        ctx.beginPath(); for (let i = 0; i <= 8; i++) { const t = i / 8; const p = P(0.25 + t * 0.5, 0.4 - Math.sin(t * Math.PI) * 0.18); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; const a = P(0.3, 0.38), b = P(0.7, 0.38), c = P(0.66, 0.32), d = P(0.34, 0.32);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.fill();
      } else if (expr === 'angry') {
        line([[0.3, 0.26], [0.5, 0.33], [0.7, 0.26]]);
      } else if (expr === 'blank' || expr === 'sleepy') {
        line([[0.36, 0.3], [0.64, 0.3]]);
      } else {
        const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([0.3 + t * 0.4, 0.38 - Math.sin(t * Math.PI) * 0.12]); } line(pts);
      }
    };
  }

  function torsoDecal(e) {
    const L = e.look;
    return function (ctx, f, q) {
      if (f !== 0) return;
      const w = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
      if (w < 6) return;
      if (L.suit) {
        ctx.fillStyle = '#f5f5f5';
        const a = G.quv(q, 0.38, 1), b = G.quv(q, 0.62, 1), c = G.quv(q, 0.5, 0.45);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.fill();
        if (L.tie) { ctx.fillStyle = L.tie; const t1 = G.quv(q, 0.46, 0.95), t2 = G.quv(q, 0.54, 0.95), t3 = G.quv(q, 0.56, 0.35), t4 = G.quv(q, 0.5, 0.25), t5 = G.quv(q, 0.44, 0.35); ctx.beginPath(); ctx.moveTo(t1[0], t1[1]); ctx.lineTo(t2[0], t2[1]); ctx.lineTo(t3[0], t3[1]); ctx.lineTo(t4[0], t4[1]); ctx.lineTo(t5[0], t5[1]); ctx.fill(); }
      }
      if (L.chain) { ctx.strokeStyle = '#f1c40f'; ctx.lineWidth = Math.max(1.5, w * 0.06); ctx.beginPath(); for (let i = 0; i <= 8; i++) { const t = i / 8; const p = G.quv(q, 0.2 + t * 0.6, 0.95 - Math.sin(t * Math.PI) * 0.35); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke(); }
      if (L.medal) { ctx.fillStyle = '#f1c40f'; const p = G.quv(q, 0.25, 0.7); ctx.beginPath(); ctx.arc(p[0], p[1], w * 0.08, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#c0392b'; ctx.lineWidth = Math.max(1, w * 0.05); const s0 = G.quv(q, 0.05, 1), s1 = G.quv(q, 0.95, 0.1); ctx.beginPath(); ctx.moveTo(s0[0], s0[1]); ctx.lineTo(s1[0], s1[1]); ctx.stroke(); }
      const txt = e.shirtText || L.shirtText;
      if (txt) G.faceText(ctx, q, txt, { color: L.textCol || (L.shirt === '#f1c40f' || L.shirt === '#ecf0f1' || L.shirt === '#e8dcb8' || L.shirt === '#f4f8ff' ? '#222' : '#fff'), size: txt.length > 6 ? 24 : txt.length > 3 ? 30 : 48, flip: true, cy: 55 });
    };
  }

  // pose: aL/aR arm pitch, lL/lR leg pitch, sL/sR arm side-raise
  G.drawChar = function (ctx, e) {
    const L = e.look;
    const sc = STUD * (L.scale || 1) * (e.scaleMul || 1);
    let base = M.mul(M.T(e.x, e.y, (e.z || 0) + (e.down ? 0.18 * (L.scale || 1) : 0)), M.RZ(e.yaw || 0));
    if (e.tilt) base = M.mul(base, M.RY(e.tilt));
    base = M.mul(base, M.S(sc));
    const A = e.pose || {};
    const parts = [];
    const push = (m, c, h, col, decal, edge) => { const wc = M.ap(m, c[0], c[1], c[2]); parts.push({ m, c, h, col, decal, d: wc[0] + wc[1] + wc[2] * 0.02 }); };
    const legL = M.mul(base, M.mul(M.T(0, 0.5, 2), M.RY(A.lL || 0)));
    const legR = M.mul(base, M.mul(M.T(0, -0.5, 2), M.RY(A.lR || 0)));
    push(legL, [0, 0, -1], [0.5, 0.5, 1], L.pants);
    push(legR, [0, 0, -1], [0.5, 0.5, 1], L.pants);
    if (L.shoes !== false) {
      push(legL, [0.08, 0, -1.85], [0.55, 0.52, 0.16], '#1d1d1d'); push(legR, [0.08, 0, -1.85], [0.55, 0.52, 0.16], '#1d1d1d');
      push(legL, [0.08, 0, -1.99], [0.57, 0.54, 0.03], '#cfc8b8'); push(legR, [0.08, 0, -1.99], [0.57, 0.54, 0.03], '#cfc8b8'); // soles (sort before the shoes: lower centre)
    }
    push(base, [0, 0, 3], [0.5, 1, 1], L.shirt, torsoDecal(e));
    if (!L.belly) push(base, [0, 0, 2.08], [0.53, 1.03, 0.1], G.hexShade(L.pants, 0.55)); // belt line splits shirt from trousers
    push(base, [0, 0, 4.03], [0.3, 0.32, 0.06], G.hexShade(L.skin, 0.8)); // neck
    const armL = M.mul(base, M.mul(M.T(0, 1.5, 3.8), M.mul(M.RX(A.sL || 0), M.RY(A.aL || 0))));
    const armR = M.mul(base, M.mul(M.T(0, -1.5, 3.8), M.mul(M.RX(A.sR || 0), M.RY(A.aR || 0))));
    [armL, armR].forEach((am) => {
      if (L.suit || L.sleeves) { push(am, [0, 0, -0.65], [0.5, 0.5, 0.85], L.shirt); push(am, [0, 0, -1.65], [0.46, 0.46, 0.17], L.skin); }
      else { push(am, [0, 0, -0.32], [0.52, 0.52, 0.42], L.shirt); push(am, [0, 0, -1.22], [0.5, 0.5, 0.5], L.skin); }
    });
    if (L.clipboard) { push(armR, [0.55, 0, -1.7], [0.08, 0.42, 0.5], '#8d6e63'); push(armR, [0.64, 0, -1.68], [0.02, 0.34, 0.4], '#fafafa'); }
    if (L.phone) push(armR, [0.5, 0, -1.75], [0.08, 0.22, 0.38], '#222');
    if (e.carry) push(armL, [0.6, 0, -1.6], [0.25, 0.25, 0.25], e.carry);
    push(base, [0, 0, 4.6], [0.6, 0.6, 0.6], L.skin, faceDecal(e));
    if (L.belly) push(base, [0.72, 0, 2.85], [0.42, 0.86, 0.78], L.shirt, torsoDecal(e));
    const hc = L.hatColor || '#333';
    switch (L.hat) {
      case 'cap': push(base, [0, 0, 5.3], [0.63, 0.63, 0.12], hc); push(base, [0.82, 0, 5.24], [0.28, 0.52, 0.05], hc); break;
      case 'afro': push(base, [-0.05, 0, 5.25], [0.72, 0.72, 0.32], '#1b1410'); break;
      case 'headwrap': push(base, [0, 0, 5.32], [0.62, 0.66, 0.3], hc); push(base, [-0.25, 0, 5.72], [0.28, 0.34, 0.14], hc); break;
      case 'bucket': push(base, [0, 0, 5.38], [0.58, 0.58, 0.2], hc); push(base, [0, 0, 5.2], [0.84, 0.84, 0.04], hc); break;
      case 'beanie': push(base, [0, 0, 5.3], [0.64, 0.64, 0.22], hc); break;
      case 'crown': push(base, [0, 0, 5.4], [0.55, 0.55, 0.25], '#f1c40f'); break;
    }
    if (L.horns) { push(base, [0.1, 0.42, 5.4], [0.12, 0.12, 0.26], '#fff'); push(base, [0.1, -0.42, 5.4], [0.12, 0.12, 0.26], '#fff'); }
    if (L.fin) push(base, [-0.15, 0, 5.62], [0.38, 0.07, 0.42], '#6b7f8e');
    if (L.chair) {
      push(base, [-0.85, 0, 3.7], [0.14, 1.25, 2.1], '#d4a017');
      push(base, [-1.55, 0, 2.3], [0.62, 1.15, 0.12], '#c0392b');
      push(base, [-2.05, 0.95, 1.6], [0.1, 0.1, 0.7], '#d4a017'); push(base, [-2.05, -0.95, 1.6], [0.1, 0.1, 0.7], '#d4a017');
      push(base, [-0.85, 0, 5.95], [0.2, 1.4, 0.22], '#f1c40f');
    }
    parts.sort((a, b) => a.d - b.d);
    const alpha = (L.alpha || 1) * (e.alpha == null ? 1 : e.alpha);
    if (alpha < 1) ctx.globalAlpha = alpha;
    const flash = e.flash > 0;
    // outline pass: every part filled and stroked fat in ink first, so only the outer silhouette survives
    if (alpha >= 1 && !e.noOutline) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(1.6, 2.4 * G.view.zoom * Math.min(1.3, L.scale || 1));
      const ink = flash ? '#fff' : (L.ink || '#1c1626');
      for (const p of parts) G.drawBox(ctx, p.m, p.c, p.h, p.col, { sil: ink });
      ctx.lineJoin = 'miter';
    }
    for (const p of parts) G.drawBox(ctx, p.m, p.c, p.h, p.col, { edge: true, flash, decal: p.decal, bevel: 0.9, contrast: true });
    if (alpha < 1) ctx.globalAlpha = 1;
  };

  // soft contact shadow under the feet, plus (when ht is given) a long shadow cast away from the sun
  G.drawShadow = function (ctx, x, y, r, a, ht) {
    const LS = G.Lighting ? G.Lighting.cur.shadow : null; // lighting look: Flat has none, Fill + rim softer ones
    if (LS && !LS.contact && !LS.cast) return;
    const s = G.w2s(x, y, 0), z = G.view.zoom;
    a = a == null ? 0.25 : a;
    if (ht && (!LS || LS.cast)) {
      const t = G.w2s(x + G.SUN[0] * ht, y + G.SUN[1] * ht, 0);
      const dx = t[0] - s[0], dy = t[1] - s[1], len = Math.hypot(dx, dy);
      ctx.fillStyle = 'rgba(20,24,40,' + Math.min(0.42, a * 1.7) * (LS ? LS.cast : 1) + ')';
      ctx.beginPath(); ctx.ellipse((s[0] + t[0]) / 2, (s[1] + t[1]) / 2, len / 2 + r * 22 * z, r * 22 * z, Math.atan2(dy, dx), 0, Math.PI * 2); ctx.fill();
    }
    if (LS) { if (!LS.contact) return; a *= LS.contact; }
    const rx = r * 50 * z, ry = r * 25 * z;
    ctx.save(); ctx.translate(s[0], s[1]); ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, 'rgba(10,12,24,' + Math.min(0.65, a * 2.4) + ')');
    g.addColorStop(0.55, 'rgba(10,12,24,' + Math.min(0.45, a * 1.5) + ')');
    g.addColorStop(1, 'rgba(10,12,24,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  function walkPose(e, dt, moving, speed) {
    e.walkAmt = G.lerp(e.walkAmt || 0, moving ? 1 : 0, Math.min(1, dt * 10));
    const ph0 = e.walkPh || 0;
    e.walkPh = ph0 + dt * (speed || 4) * 2.4;
    const s = Math.sin(e.walkPh) * e.walkAmt;
    // a puff of dust at each footfall on loose ground (player only, to keep it cheap)
    if (e.kind === 'player' && moving && Math.floor(e.walkPh / Math.PI) !== Math.floor(ph0 / Math.PI) && G.World && G.World.tiles.length) {
      const t = (G.World.tiles[Math.floor(e.y)] || [])[Math.floor(e.x)], T = G.World.T;
      const col = t === T.DIRT ? '#d8b98a' : t === T.FIELD ? '#a8d98a' : t === T.ROAD || t === T.LOT ? '#9a9ca3' : t === T.PAVE ? '#e2dccf' : null;
      if (col) for (let i = 0; i < 2; i++) G.FX.parts.push({ x: e.x + G.rand(-0.15, 0.15), y: e.y + G.rand(-0.15, 0.15), z: 0.05, vx: G.rand(-0.6, 0.6), vy: G.rand(-0.6, 0.6), vz: 1.2, life: 0.35, max: 0.35, col, size: 3 + Math.random() * 2 });
    }
    const br = Math.sin(e.walkPh * 0.25 + (e.seed || 0)) * 0.04;
    e.pose = { aL: -s * 0.85, aR: s * 0.85, lL: s * 0.8, lR: -s * 0.8, sL: 0.08 + br, sR: -0.08 - br };
  }
  G.walkPose = walkPose;

  // =====================================================================
  // FX: particles, floating text, rings, telegraphs, shake
  // =====================================================================
  const FX = (G.FX = { parts: [], texts: [], rings: [], marks: [], shake: 0, hitstop: 0 });
  FX.reset = () => { FX.parts = []; FX.texts = []; FX.rings = []; FX.marks = []; FX.shake = 0; FX.hitstop = 0; };
  FX.burst = function (x, y, z, n, cols, spd) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = (spd || 3) * (0.4 + Math.random());
      FX.parts.push({ x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: 2 + Math.random() * 3, life: 0.5 + Math.random() * 0.4, max: 0.9, col: G.pick(cols), size: 3 + Math.random() * 4, glow: z > 0.5 });
    }
  };
  FX.text = function (x, y, z, text, col, size, o) {
    FX.texts.push(Object.assign({ x, y, z, text, col: col || '#fff', size: size || 18, life: 1.0, max: 1.0, vz: 1.4 }, o || {}));
  };
  FX.ring = (x, y, r0, r1, life, col) => FX.rings.push({ x, y, r0, r1, life, max: life, col });
  FX.mark = (x, y, r, life, col) => { const m = { x, y, r, life, max: life, col: col || 'rgba(231,76,60,' }; FX.marks.push(m); return m; };
  FX.update = function (dt) {
    FX.shake = Math.max(0, FX.shake - dt * 30);
    for (const p of FX.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 12 * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.4; p.vx *= 0.6; p.vy *= 0.6; } p.life -= dt; }
    FX.parts = FX.parts.filter((p) => p.life > 0);
    for (const t of FX.texts) { t.z += t.vz * dt; t.vz *= 0.96; t.life -= dt; }
    FX.texts = FX.texts.filter((t) => t.life > 0);
    for (const r of FX.rings) r.life -= dt;
    FX.rings = FX.rings.filter((r) => r.life > 0);
    for (const m of FX.marks) m.life -= dt;
    FX.marks = FX.marks.filter((m) => m.life > 0);
  };
  FX.drawGround = function (ctx) {
    const z = G.view.zoom;
    for (const m of FX.marks) {
      const s = G.w2s(m.x, m.y, 0);
      const k = 1 - m.life / m.max;
      ctx.fillStyle = m.col + (0.15 + 0.25 * k) + ')';
      ctx.strokeStyle = m.col + '0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(s[0], s[1], m.r * 45 * z, m.r * 22.6 * z, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(s[0], s[1], m.r * 45 * z * k, m.r * 22.6 * z * k, 0, 0, Math.PI * 2); ctx.stroke();
    }
    for (const r of FX.rings) {
      const s = G.w2s(r.x, r.y, 0.05), k = 1 - r.life / r.max, rr = G.lerp(r.r0, r.r1, k);
      ctx.strokeStyle = r.col; ctx.globalAlpha = r.life / r.max; ctx.lineWidth = 6 * z * (1 - k) + 1;
      ctx.beginPath(); ctx.ellipse(s[0], s[1], rr * 45 * z, rr * 22.6 * z, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
    }
  };
  FX.drawTop = function (ctx) {
    const z = G.view.zoom;
    for (const p of FX.parts) { const s = G.w2s(p.x, p.y, p.z); ctx.globalAlpha = Math.min(1, p.life / 0.3); ctx.fillStyle = p.col; const sz = p.size * z; ctx.fillRect(s[0] - sz / 2, s[1] - sz / 2, sz, sz); }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const t of FX.texts) {
      const s = G.w2s(t.x, t.y, t.z);
      const k = t.life / t.max;
      const pop = k > 0.85 ? 1 + (k - 0.85) * 3 : 1;
      ctx.globalAlpha = Math.min(1, k * 2.5);
      ctx.font = '800 ' + Math.round(t.size * pop * Math.max(0.75, z)) + 'px Fredoka, "Trebuchet MS", sans-serif';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.strokeText(t.text, s[0], s[1]);
      ctx.fillStyle = t.col; ctx.fillText(t.text, s[0], s[1]);
    }
    ctx.globalAlpha = 1;
  };

  // speech bubble above an entity
  G.say = function (e, text, dur) { e.bubble = text; e.bubbleT = dur || 2.2; };
  G.drawBubble = function (ctx, e, text, col) {
    const h = 2.2 * (e.look.scale || 1) + 0.3;
    const s = G.w2s(e.x, e.y, h);
    const z = Math.max(0.8, G.view.zoom);
    ctx.font = '700 ' + Math.round(13 * z) + 'px Fredoka, "Trebuchet MS", sans-serif';
    const tw = Math.min(ctx.measureText(text).width, 220 * z);
    const pw = tw + 14 * z, ph = 22 * z;
    const x = s[0] - pw / 2, y = s[1] - ph;
    ctx.fillStyle = col || 'rgba(255,255,255,0.95)'; ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, pw, ph, 8 * z) : ctx.rect(x, y, pw, ph); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s[0] - 5 * z, y + ph); ctx.lineTo(s[0], y + ph + 7 * z); ctx.lineTo(s[0] + 5 * z, y + ph); ctx.fill();
    ctx.fillStyle = '#222'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, s[0], y + ph / 2 + 1, 220 * z);
  };

  // =====================================================================
  // Player
  // =====================================================================
  const ATK = {
    jab1: { wind: 0.05, act: 0.09, rec: 0.16, dmg: 9, range: 1.25, arc: 80, kb: 2.5, next: 'jab2' },
    jab2: { wind: 0.05, act: 0.09, rec: 0.16, dmg: 9, range: 1.25, arc: 80, kb: 2.5, next: 'upper' },
    upper: { wind: 0.09, act: 0.12, rec: 0.3, dmg: 16, range: 1.3, arc: 90, kb: 6.5, down: true },
    kick: { wind: 0.28, act: 0.12, rec: 0.32, dmg: 24, range: 1.7, arc: 120, kb: 8, down: true, heavy: true },
    special: { wind: 0.25, act: 0.15, rec: 0.35, dmg: 40, radius: 3.8, kb: 10, down: true, heavy: true },
  };
  G.ATK = ATK;

  G.makePlayer = function (look, x, y) {
    return { kind: 'player', look, x, y, z: 0, vx: 0, vy: 0, yaw: 0.8, r: 0.3, hp: 100, maxHp: 100, hope: 30,
      state: 'idle', st: 0, atk: null, atkHit: false, queued: null, inv: 0, flash: 0, speedBuff: 0, dmgBuff: 0,
      dodgeCd: 0, slowT: 0, stunT: 0, walkPh: 0, walkAmt: 0, potholeT: 0, seed: Math.random() * 6 };
  };

  G.inputDir = function () {
    let ix = 0, iy = 0;
    const k = G.keys;
    if (k.a || k.arrowleft) ix -= 1;
    if (k.d || k.arrowright) ix += 1;
    if (k.w || k.arrowup) iy -= 1;
    if (k.s || k.arrowdown) iy += 1;
    if (G.stick.active) { ix = G.stick.x; iy = G.stick.y; }
    const m = Math.hypot(ix, iy);
    if (m < 0.15) return null;
    // screen direction -> world direction (iso)
    let wx = ix + iy * 2, wy = iy * 2 - ix;
    const l = Math.hypot(wx, wy);
    return { x: wx / l, y: wy / l, mag: Math.min(1, m) };
  };

  G.updatePlayer = function (p, dt, S) {
    p.inv = Math.max(0, p.inv - dt); p.flash = Math.max(0, p.flash - dt);
    p.speedBuff = Math.max(0, p.speedBuff - dt); p.dmgBuff = Math.max(0, p.dmgBuff - dt);
    p.dodgeCd = Math.max(0, p.dodgeCd - dt); p.slowT = Math.max(0, p.slowT - dt);
    p.potholeT = Math.max(0, p.potholeT - dt);
    if (p.bubbleT) p.bubbleT -= dt;
    p.expr = null;
    const dir = G.inputDir();
    // knock velocity
    if (Math.abs(p.vx) + Math.abs(p.vy) > 0.01) { G.World.move(p, p.vx * dt, p.vy * dt); p.vx *= Math.pow(0.0015, dt); p.vy *= Math.pow(0.0015, dt); }

    if (p.state === 'ko') { p.tilt = G.lerp(p.tilt || 0, -Math.PI / 2, dt * 8); p.down = true; p.expr = 'ko'; return; }
    if (p.stunT > 0) {
      p.stunT -= dt; p.expr = 'sleepy';
      walkPose(p, dt, false); p.pose.aL = -0.3; p.pose.aR = -0.3;
      if (Math.random() < dt * 3) FX.text(p.x, p.y, 2.3, 'zzz', '#bdc3c7', 12);
      return;
    }
    if (p.state === 'down') {
      p.st -= dt; p.tilt = G.lerp(p.tilt || 0, -Math.PI / 2, dt * 14); p.down = true; p.expr = 'ko';
      if (p.st <= 0) { p.state = 'getup'; p.st = 0.3; }
      return;
    }
    if (p.state === 'getup') { p.st -= dt; p.tilt = G.lerp(p.tilt, 0, dt * 12); p.down = false; if (p.st <= 0) { p.state = 'idle'; p.tilt = 0; p.inv = Math.max(p.inv, 0.5); } return; }
    if (p.state === 'hurt') { p.st -= dt; p.expr = 'shock'; p.tilt = -0.25; if (p.st <= 0) { p.state = 'idle'; p.tilt = 0; } walkPose(p, dt, false); return; }
    p.tilt = 0; p.down = false;

    if (p.state === 'dodge') {
      p.st -= dt;
      G.World.move(p, p.dvx * dt, p.dvy * dt);
      p.tilt = 0.5; p.pose = { aL: -1.2, aR: -1.2, lL: -0.8, lR: 0.6, sL: 0.1, sR: -0.1 };
      if (p.st <= 0) { p.state = 'idle'; p.tilt = 0; }
      return;
    }

    const wantAtk = G.hit('j') || G.hit('z');
    const wantKick = G.hit('k') || G.hit('x');
    const wantSpecial = G.hit('l') || G.hit('c');
    const wantDodge = G.hit(' ') || G.hit('shift');

    if (p.state === 'atk') {
      const a = ATK[p.atk];
      p.st += dt;
      if (wantAtk && a.next) p.queued = a.next;
      if (p.st < a.wind) { /* windup */ }
      else if (p.st < a.wind + a.act) {
        if (!p.atkHit) {
          p.atkHit = true;
          if (p.atk === 'special') {
            FX.ring(p.x, p.y, 0.5, a.radius, 0.5, '#f1c40f'); FX.ring(p.x, p.y, 0.3, a.radius * 0.7, 0.4, '#fff');
            FX.text(p.x, p.y, 2.8, 'SAUTI YA MWANANCHI!', '#f1c40f', 22, { life: 1.4, max: 1.4 });
            FX.shake = 14; G.sfx('special');
          } else G.sfx('swing');
          const hits = G.Combat.playerAttack(p, a, S);
          if (p.atk === 'kick' && hits) { FX.shake = Math.max(FX.shake, 8); G.sfx('heavy'); }
        }
        const lunge = p.atk === 'kick' ? 3.5 : p.atk === 'special' ? 0 : 2.2;
        G.World.move(p, Math.cos(p.yaw) * lunge * dt, Math.sin(p.yaw) * lunge * dt);
      } else if (p.st >= a.wind + a.act + a.rec * (p.queued ? 0.35 : 1)) {
        if (p.queued) { const q = p.queued; p.queued = null; startAtk(p, q, dir); }
        else { p.state = 'idle'; p.atk = null; }
      }
      // poses
      const k = G.clamp(p.st / (a.wind + 0.0001), 0, 1);
      walkPose(p, dt, false);
      if (p.atk === 'jab1') { p.pose.aR = -1.55 * k; p.pose.sR = -0.1; }
      if (p.atk === 'jab2') { p.pose.aL = -1.55 * k; }
      if (p.atk === 'upper') { p.pose.aR = -2.9 * k; p.pose.lR = 0.3; }
      if (p.atk === 'kick') { if (p.st < a.wind) { p.pose.lR = 0.6 * k; p.pose.aL = 0.6; p.pose.aR = 0.6; } else { p.pose.lR = -1.5; p.pose.aL = 0.8; p.pose.aR = -0.6; } }
      if (p.atk === 'special') { p.pose.aL = -3.0; p.pose.aR = -3.0; p.pose.sL = 0.5; p.pose.sR = -0.5; p.z = Math.sin(Math.min(1, p.st / (a.wind + a.act)) * Math.PI) * 0.4; }
      else p.z = 0;
      return;
    }
    p.z = 0;

    if (wantDodge && p.dodgeCd <= 0) {
      const d = dir || { x: Math.cos(p.yaw), y: Math.sin(p.yaw) };
      p.state = 'dodge'; p.st = 0.22; p.inv = 0.32; p.dodgeCd = 0.55;
      p.dvx = d.x * 10; p.dvy = d.y * 10; p.yaw = Math.atan2(d.y, d.x);
      G.sfx('dodge'); FX.burst(p.x, p.y, 0.1, 5, ['#d5c4a1', '#bfa77a'], 2);
      return;
    }
    if (wantSpecial) {
      if (p.hope >= 100) { p.hope = 0; startAtk(p, 'special', dir); return; }
      FX.text(p.x, p.y, 2.4, G.L('Need full HOPE!'), '#f39c12', 13);
    }
    if (wantKick) { startAtk(p, 'kick', dir); return; }
    if (wantAtk) { startAtk(p, 'jab1', dir); return; }

    // movement
    let spd = 4.5 * (p.speedBuff > 0 ? 1.4 : 1) * (p.slowT > 0 ? 0.55 : 1);
    const inHole = G.World.inPothole(p.x, p.y);
    if (inHole) {
      spd *= 0.45;
      if (p.potholeT <= 0) {
        p.potholeT = 2.5;
        FX.text(p.x, p.y, 2.2, G.pick([G.L('POTHOLE!'), G.L('Splash! 🕳️'), G.L('Thanks, Roads Budget 🙃'), G.L('Ouch, my boda!')]), '#85c1e9', 14);
        FX.burst(p.x, p.y, 0.05, 6, ['#5d8aa8', '#85c1e9'], 2);
        if (G.Game && G.Game.unlock) G.Game.unlock('infrastructure');
      }
    }
    if (dir) {
      G.World.move(p, dir.x * spd * dir.mag * dt, dir.y * spd * dir.mag * dt);
      const ty = Math.atan2(dir.y, dir.x);
      p.yaw += G.angDiff(p.yaw, ty) * Math.min(1, dt * 16);
      p.state = 'move';
      if (inHole) p.z = -0.12;
    } else p.state = 'idle';
    walkPose(p, dt, !!dir, spd);
  };

  function startAtk(p, name, dir) {
    p.state = 'atk'; p.atk = name; p.st = 0; p.atkHit = false; p.queued = null;
    // auto-aim toward nearest enemy in front-ish
    const S = G.S;
    let best = null, bd = 2.6;
    if (S) for (const e of S.enemies) { if (e.dead) continue; const d = G.dist(p, e); if (d < bd) { bd = d; best = e; } }
    if (dir) p.yaw = Math.atan2(dir.y, dir.x);
    if (best) p.yaw = Math.atan2(best.y - p.y, best.x - p.x);
  }

  // =====================================================================
  // Combat
  // =====================================================================
  const C = (G.Combat = {});
  C.playerAttack = function (p, a, S) {
    let hits = 0;
    for (const e of S.enemies) {
      if (e.dead || e.intangible) continue;
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
      const er = (e.r || 0.3) * 0.8;
      if (a.radius) { if (d > a.radius + er) continue; }
      else {
        if (d > a.range + er) continue;
        if (d > 0.45 && Math.abs(G.angDiff(p.yaw, Math.atan2(dy, dx))) > (a.arc * Math.PI) / 360) continue;
      }
      C.damageEnemy(e, a.dmg, p, a, S);
      hits++;
    }
    // smash barricades
    if (S.barricades) for (const b of S.barricades) { if (Math.hypot(b.x + 0.5 - p.x, b.y + 0.5 - p.y) < (a.radius || a.range) + 0.5) b.hp -= a.heavy ? 3 : 1; }
    return hits;
  };

  C.damageEnemy = function (e, dmg, src, a, S) {
    let d = dmg * (S.player.dmgBuff > 0 ? 1.4 : 1) * (S.dmgMul || 1);
    let blocked = false;
    if (e.boss) { d *= 1 - e.impunity; blocked = e.impunity > 0.45; }
    d = Math.max(1, Math.round(d * (0.9 + Math.random() * 0.2)));
    e.hp -= d; e.flash = 0.12; e.aggro = true;
    const top = 2.0 * (e.look.scale || 1);
    FX.text(e.x + G.rand(-0.2, 0.2), e.y, top, '-' + d, blocked ? '#bdc3c7' : a.heavy ? '#f39c12' : '#fff', a.heavy ? 22 : 17);
    if (blocked && Math.random() < 0.35) FX.text(e.x, e.y, top + 0.6, G.L('IMPUNITY ARMOUR'), '#95a5a6', 12);
    if (Math.random() < (a.heavy ? 0.7 : 0.22)) FX.text(e.x, e.y + 0.3, top + 0.35, G.pick(G.HIT_WORDS), G.pick(['#f1c40f', '#e74c3c', '#3498db', '#2ecc71']), 20);
    FX.burst(e.x, e.y, 1.1 * (e.look.scale || 1), a.heavy ? 10 : 5, ['#fff', '#f9e79f', '#f5b041'], a.heavy ? 4 : 3);
    G.sfx(a.heavy ? 'heavy' : 'hit');
    FX.hitstop = a.heavy ? 0.07 : 0.035;
    S.player.hope = Math.min(100, S.player.hope + (a.heavy ? 5 : 3) * (S.hopeMul || 1) * (0.7 + S.nation.trust / 120));
    const ang = Math.atan2(e.y - src.y, e.x - src.x);
    const kbMul = e.boss ? 0.25 : e.heavy && !a.heavy ? 0.15 : 1;
    e.vx = Math.cos(ang) * a.kb * kbMul; e.vy = Math.sin(ang) * a.kb * kbMul;
    if (e.recruiter && e.carrying) { G.freeYouth(e.carrying, S, 'rescued'); e.carrying = null; }
    if (e.onHit) e.onHit(e, S, a);
    if (e.hp <= 0) { C.kill(e, S); return; }
    if (e.boss) return;
    if (a.down && !(e.heavy && !a.heavy)) { e.state = 'down'; e.st = 1.0; }
    else if (!e.heavy || a.heavy) { e.state = 'hurt'; e.st = 0.28; }
  };

  C.kill = function (e, S) {
    e.dead = true; e.deadT = 0; e.state = 'dead';
    S.stats.beaten++;
    const top = 2.0 * (e.look.scale || 1);
    FX.burst(e.x, e.y, 1, 14, ['#fff', '#f1c40f', '#e74c3c', '#3498db'], 4);
    if (e.def && e.def.coins) {
      const n = e.boss ? 8 : G.randi(1, 3);
      for (let i = 0; i < n; i++) G.spawnPickup(S, 'coin', e.x + G.rand(-0.6, 0.6), e.y + G.rand(-0.6, 0.6), Math.round(G.rand(e.def.coins[0], e.def.coins[1]) / n));
    }
    if (e.def && e.def.evidence && Math.random() < e.def.evidence * (S.evidenceMul || 1)) G.spawnPickup(S, 'evidence', e.x, e.y);
    if (!e.boss && Math.random() < 0.12) G.spawnPickup(S, G.pick(['food', 'chai', 'book']), e.x + 0.3, e.y + 0.3);
    if (e.def && e.def.codex) G.Game.unlock(e.def.codex);
    if (!e.boss && Math.random() < 0.5) FX.text(e.x, e.y, top + 0.4, G.pick(['Nimeumia!', 'Aki si poa!', G.L('I\'ll be back... next election'), 'Sawa sawa!', 'Mama!']), '#ecf0f1', 12);
    if (e.boss) G.Game.onBossDefeated(e);
  };

  C.damagePlayer = function (p, dmg, src, o, S) {
    o = o || {};
    S = S || G.S;
    if (p.inv > 0 || p.state === 'dodge' || p.state === 'ko' || S.cinematic) return false;
    const d = Math.round(dmg * (S.takenMul || 1));
    p.hp -= d; p.flash = 0.15; p.inv = 0.35;
    FX.text(p.x, p.y, 2.2, '-' + d, '#e74c3c', 18);
    FX.burst(p.x, p.y, 1.1, 6, ['#e74c3c', '#fff'], 3);
    FX.shake = Math.max(FX.shake, o.down ? 10 : 5);
    G.sfx('hurt');
    if (src) { const ang = Math.atan2(p.y - src.y, p.x - src.x); p.vx = Math.cos(ang) * (o.kb || 3); p.vy = Math.sin(ang) * (o.kb || 3); }
    if (o.steal) {
      const hh = S.household; const amt = Math.min(hh.wallet, o.steal);
      if (amt > 0) { hh.wallet -= amt; FX.text(p.x, p.y + 0.4, 2.7, G.L('-Sh {amt} (inflation!)', { amt }), '#f5b041', 14); }
    }
    if (o.slow) { p.slowT = o.slow; FX.text(p.x, p.y, 2.6, G.L('Disappointed... (slowed)'), '#aab7b8', 12); }
    if (o.stun) { p.stunT = o.stun; p.state = 'idle'; FX.text(p.x, p.y, 2.6, G.L('Awaiting report...'), '#aab7b8', 13); }
    if (p.hp <= 0) { p.hp = 0; p.state = 'ko'; p.st = 0; G.Game.onPlayerKO(); return true; }
    if (o.down) { p.state = 'down'; p.st = 0.7; p.atk = null; }
    else if (!o.stun && p.state !== 'atk') { p.state = 'hurt'; p.st = 0.2; }
    return true;
  };

  // =====================================================================
  // Enemies
  // =====================================================================
  G.makeEnemy = function (type, x, y, extra) {
    const d = G.ENEMY[type];
    const look = Object.assign({}, G.LOOKS[d.look]);
    if (type === 'goon') { look.shirt = G.pick(['#f1c40f', '#e67e22', '#27ae60', '#e74c3c']); look.hatColor = look.shirt; look.skin = G.pick(G.SKINS); look.shirtText = G.pick([G.L('VOTE\n4 ME'), 'TUMBO\n2027', G.L('HUSTLE\n4 CASH'), G.L('PAID\nCROWD')]); }
    if (type === 'recruiter' || type === 'commission') look.skin = G.pick(G.SKINS);
    if (type === 'arsonist') { look.skin = G.pick(G.SKINS); look.shirt = '#2d3436'; look.hat = 'beanie'; look.hatColor = '#111'; look.shirtText = G.pick([G.L('CHAOS\nINC'), G.L('PAID\nCROWD'), G.L('BURN\n4 CASH')]); }
    if (type === 'vandal') { look.skin = G.pick(G.SKINS); look.shirt = '#7f8c8d'; look.hat = 'bucket'; look.hatColor = '#c0392b'; look.shirtText = G.pick([G.L('RUNGU\nCREW'), G.L('SMASH\n2027')]); look.scale = 1.15; }
    return Object.assign({
      kind: 'enemy', type, def: d, look, x, y, z: 0, vx: 0, vy: 0, yaw: Math.random() * 6, r: 0.32 * (look.scale || 1),
      hp: d.hp, maxHp: d.hp, state: 'idle', st: 0, cd: Math.random(), flash: 0, aggro: false, heavy: !!d.heavy,
      recruiter: !!d.recruiter, home: { x, y }, wanderT: 0, quipT: G.rand(2, 6), seed: Math.random() * 6, shootCd: G.rand(1, 2),
    }, extra || {});
  };

  G.updateEnemy = function (e, dt, S) {
    const p = S.player;
    e.flash = Math.max(0, e.flash - dt);
    if (e.bubbleT) e.bubbleT -= dt;
    if (e.dead) { e.deadT += dt; e.tilt = G.lerp(e.tilt || 0, -Math.PI / 2, dt * 10); e.down = true; e.alpha = Math.max(0, 1 - Math.max(0, e.deadT - 0.6) * 2); e.expr = 'ko'; return; }
    if (Math.abs(e.vx) + Math.abs(e.vy) > 0.01) { G.World.move(e, e.vx * dt, e.vy * dt); e.vx *= Math.pow(0.002, dt); e.vy *= Math.pow(0.002, dt); }
    e.expr = null;
    if (e.boss) { G.updateBoss(e, dt, S); return; }
    // ghost phasing
    if (e.def.phase) { e.phaseT = (e.phaseT || 0) + dt; const ph = e.phaseT % 3.5; e.intangible = ph > 2.6; e.alpha = e.intangible ? 0.25 : 1; }
    if (e.state === 'hurt') { e.st -= dt; e.expr = 'shock'; e.tilt = -0.3; walkPose(e, dt, false); if (e.st <= 0) { e.state = 'chase'; e.tilt = 0; } return; }
    if (e.state === 'down') { e.st -= dt; e.tilt = G.lerp(e.tilt || 0, -Math.PI / 2, dt * 14); e.down = true; e.expr = 'ko'; if (e.st <= 0) { e.state = 'getup'; e.st = 0.35; } return; }
    if (e.state === 'getup') { e.st -= dt; e.tilt = G.lerp(e.tilt, 0, dt * 12); if (e.st <= 0) { e.state = 'chase'; e.tilt = 0; e.down = false; } walkPose(e, dt, false); return; }
    e.tilt = 0; e.down = false;
    e.quipT -= dt;
    if (e.quipT <= 0 && (e.aggro || e.recruiter || e.def.raider)) { e.quipT = G.rand(5, 10); G.say(e, G.pick(e.def.quips), 2); }

    if (S.passive) { e.aggro = false; }
    else if (e.recruiter && G.recruiterAI(e, dt, S)) return;
    else if (e.def.raider && G.raiderAI && G.raiderAI(e, dt, S)) return;

    const dP = G.dist(e, p);
    if (!e.aggro) {
      if (!S.passive && (dP < (e.aggroR || 7.5) || S.allAggro)) e.aggro = true;
      else { // wander
        e.wanderT -= dt;
        if (e.wanderT <= 0) { e.wanderT = G.rand(1, 3); e.wx = e.home.x + G.rand(-2, 2); e.wy = e.home.y + G.rand(-2, 2); }
        const dx = e.wx - e.x, dy = e.wy - e.y, l = Math.hypot(dx, dy);
        if (l > 0.2) { G.World.move(e, dx / l * 1.2 * dt, dy / l * 1.2 * dt); e.yaw = Math.atan2(dy, dx); walkPose(e, dt, true, 1.2); } else walkPose(e, dt, false);
        return;
      }
    }
    if (p.state === 'ko') { walkPose(e, dt, false); e.pose.aL = -2.8; e.pose.aR = -2.8; return; } // celebrate
    stdCombat(e, dt, S, p, dP);
  };

  function stdCombat(e, dt, S, p, dP) {
    const d = e.def;
    const toP = Math.atan2(p.y - e.y, p.x - e.x);
    if (e.state === 'wind') {
      e.st -= dt; e.yaw += G.angDiff(e.yaw, toP) * Math.min(1, dt * 6);
      walkPose(e, dt, false);
      const k = 1 - e.st / d.wind;
      e.pose.aR = 0.8 * k; e.pose.aL = 0.4 * k; e.expr = 'angry';
      if (d.heavy) { e.pose.aL = -3 * k; e.pose.aR = -3 * k; }
      if (e.st <= 0) {
        e.state = 'rec'; e.st = d.cd;
        const ang = Math.abs(G.angDiff(e.yaw, toP));
        if (dP < d.range + 0.45 && ang < 1.3) {
          C.damagePlayer(p, d.dmg * (S.enemyDmgMul || 1), e, { kb: d.heavy ? 7 : 3, down: d.heavy, steal: d.steal, stun: d.stun });
        }
        if (d.heavy) { FX.ring(e.x + Math.cos(e.yaw), e.y + Math.sin(e.yaw), 0.3, 1.6, 0.35, '#f5cba7'); FX.shake = Math.max(FX.shake, 6); G.sfx('heavy'); }
        e.strikeT = 0.15;
      }
      return;
    }
    if (e.state === 'rec') {
      e.st -= dt; e.strikeT = Math.max(0, (e.strikeT || 0) - dt);
      walkPose(e, dt, false);
      if (e.strikeT > 0) { e.pose.aR = -1.6; if (d.heavy) { e.pose.aL = -1.4; e.pose.aR = -1.4; } }
      if (e.st <= 0) e.state = 'chase';
      return;
    }
    // chase / ranged
    let tx = p.x, ty = p.y, want = d.range * 0.85;
    if (d.ranged) {
      e.shootCd -= dt;
      if (dP < d.ranged.range && e.shootCd <= 0 && dP > 1.8) {
        e.shootCd = d.ranged.cd * G.rand(0.8, 1.3);
        G.shoot(S, e, toP, d.ranged.proj);
        e.yaw = toP; e.strikeT = 0.2;
      }
      if (dP < 3.2 && dP > 1.6) { want = 99; }
    }
    // surround: offset target angle per enemy to avoid stacking
    const off = Math.sin(e.seed * 3) * 0.9;
    if (dP > 1.6) { tx = p.x - Math.cos(toP + off) * 1.1; ty = p.y - Math.sin(toP + off) * 1.1; }
    const dx = tx - e.x, dy = ty - e.y, l = Math.hypot(dx, dy);
    const spd = d.speed * (S.enemySpeedMul || 1);
    if (dP > want && l > 0.1 && want < 50) {
      G.World.move(e, dx / l * spd * dt, dy / l * spd * dt);
      e.yaw += G.angDiff(e.yaw, Math.atan2(dy, dx)) * Math.min(1, dt * 10);
      walkPose(e, dt, true, spd);
    } else {
      e.yaw += G.angDiff(e.yaw, toP) * Math.min(1, dt * 10);
      walkPose(e, dt, false);
      if (want > 50 && dP < 2.6) { // ranged backing off
        G.World.move(e, -Math.cos(toP) * spd * 0.7 * dt, -Math.sin(toP) * spd * 0.7 * dt); walkPose(e, dt, true, spd);
      }
    }
    e.strikeT = Math.max(0, (e.strikeT || 0) - dt);
    if (e.strikeT > 0) { e.pose.aR = -1.7; }
    if (dP < d.range + 0.1) {
      // limit simultaneous attackers for fairness
      const attackers = S.enemies.filter((o) => !o.dead && o.state === 'wind').length;
      if (attackers < 3) { e.state = 'wind'; e.st = d.wind * (S.windMul || 1); FX.text(e.x, e.y, 2.3 * (e.look.scale || 1), '!', '#e74c3c', 22, { life: 0.4, max: 0.4, vz: 0 }); }
    }
  }

  // recruiter: hunts youths, drags them to the van. returns true if it handled this frame
  G.recruiterAI = function (e, dt, S) {
    const p = S.player;
    const spd = e.def.speed * (S.recruiterSpeedMul || 1);
    if (e.carrying) {
      const v = G.World.LOC.van;
      const dx = v[0] - e.x, dy = v[1] - 1.4 - e.y, l = Math.hypot(dx, dy);
      if (l < 0.6) { G.loseYouth(e.carrying, S); e.carrying = null; e.leaving = true; e.hp = 0; e.dead = true; e.deadT = 0.6; e.alpha = 0; return true; }
      G.World.move(e, dx / l * spd * 0.85 * dt, dy / l * spd * 0.85 * dt);
      if (Math.hypot(e.x - (e.lx || 0), e.y - (e.ly || 0)) < 0.001) { // stuck: nudge
        G.World.move(e, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3);
      }
      e.lx = e.x; e.ly = e.y;
      e.yaw = Math.atan2(dy, dx); walkPose(e, dt, true, spd); e.pose.aL = -1.2;
      return true;
    }
    if (G.dist(e, p) < 2.0 || e.hp < e.maxHp * 0.6) return false; // fight back
    // find a youth
    let best = null, bd = 99;
    for (const y of S.youths) { if ((y.state === 'walk' || y.state === 'wait') && !y.claimed) { const d = G.dist(e, y); if (d < bd) { bd = d; best = y; } } }
    if (!best) return false;
    best.claimedBy = e;
    const dx = best.x - e.x, dy = best.y - e.y, l = Math.hypot(dx, dy);
    if (l < 0.75 && best.preAware) {
      G.say(e, G.L('Hey! Wait! Good salary!'), 1.5);
      G.freeYouth(best, S, 'aware');
      return true;
    }
    if (l < 0.75) {
      best.state = 'lured'; best.by = e; e.carrying = best; best.claimed = true;
      G.say(e, G.pick([G.L('Sign here! Europe awaits!'), G.L('Passport? I\'ll keep it safe.'), G.L('Hurry, flight is today!')]), 2.4);
      G.say(best, G.pick([G.L('Europe?! Twende!'), G.L('A real job? Finally!'), G.L('They said $3,000!')]), 2.4);
      G.sfx('alert');
      return true;
    }
    G.World.move(e, dx / l * spd * dt, dy / l * spd * dt);
    e.yaw = Math.atan2(dy, dx); walkPose(e, dt, true, spd);
    return true;
  };

  // =====================================================================
  // Youths (the people being lured)
  // =====================================================================
  G.makeYouth = function (x, y, dest) {
    return { kind: 'youth', name: G.pick(G.YOUTH_NAMES), look: G.youthLook(), x, y, z: 0, yaw: 0, r: 0.28, state: 'walk', dest, st: 0, seed: Math.random() * 6, vx: 0, vy: 0 };
  };
  G.updateYouth = function (y, dt, S) {
    if (y.bubbleT) y.bubbleT -= dt;
    const go = (tx, ty, spd) => {
      const dx = tx - y.x, dy = ty - y.y, l = Math.hypot(dx, dy);
      if (l < 0.3) { walkPose(y, dt, false); return true; }
      G.World.move(y, dx / l * spd * dt, dy / l * spd * dt); y.yaw = Math.atan2(dy, dx); walkPose(y, dt, true, spd); return false;
    };
    switch (y.state) {
      case 'walk': if (go(y.dest[0], y.dest[1], 1.8)) { y.state = 'wait'; y.st = 0; } break;
      case 'wait': y.st += dt; walkPose(y, dt, false); y.yaw += Math.sin(y.st + y.seed) * dt; if (Math.random() < dt * 0.15) G.say(y, G.pick([G.L('Any jobs around here?'), 'Si nitafute kazi...', G.L('Rent is due Friday...'), G.L('I need a hustle')]), 2); break;
      case 'lured': {
        const r = y.by;
        if (!r || r.dead) { G.freeYouth(y, S, 'rescued'); break; }
        go(r.x - Math.cos(r.yaw) * 0.75, r.y - Math.sin(r.yaw) * 0.75, 3.5);
        break;
      }
      case 'home': {
        y.st += dt;
        if (y.st < 1.2) { walkPose(y, dt, false); y.z = Math.abs(Math.sin(y.st * 8)) * 0.35; y.pose.aL = -2.9; y.pose.aR = -2.9; }
        else { y.z = 0; if (go(y.dest[0], y.dest[1], 2.4) || y.st > 9) y.gone = true; }
        break;
      }
    }
  };
  G.freeYouth = function (y, S, how) {
    if (y.state === 'home' || y.state === 'lost') return;
    y.state = 'home'; y.st = 0; y.claimed = false; y.by = null;
    y.dest = G.pick([[1.5, 18.5], [6.5, 30.5], [0.5, 15.5], [15.5, 30.5]]);
    S.stats.saved++;
    S.player.hope = Math.min(100, S.player.hope + 18);
    if (how === 'aware') {
      G.say(y, G.pick([G.L('Upfront fees? No contract? RED FLAGS. Bye!'), G.L('I\'ll check the licensed agency list first.'), G.L('Keep my passport? Hapana!')]), 3);
      FX.text(y.x, y.y, 2.4, G.L('WARNED ✔'), '#2ecc71', 16);
    } else {
      G.say(y, G.pick([G.L('Asante sana! That was close!'), G.L('They wanted my passport?!'), G.L('I almost got on that van...')]), 3);
      FX.text(y.x, y.y, 2.4, G.L('RESCUED ✔'), '#2ecc71', 16);
    }
    G.sfx('good');
    if (S.onYouthSaved) S.onYouthSaved(y, how);
  };
  G.loseYouth = function (y, S) {
    y.state = 'lost'; y.gone = true;
    S.stats.lost++;
    G.sfx('honk'); G.sfx('bad');
    FX.text(G.World.LOC.van[0], G.World.LOC.van[1], 2.5, G.L('{name} boarded the van ✈', { name: y.name }), '#e74c3c', 15, { life: 2, max: 2 });
    G.UI.toast(G.L('😔 {name} boarded the "Overseas Jobs Express". Promised: a guard job in Europe. Reality: a one-way trip to a war front.', { name: y.name }), 'bad', 6);
    G.Game.unlock('trafficking');
    if (S.onYouthLost) S.onYouthLost(y);
  };

  // =====================================================================
  // Projectiles
  // =====================================================================
  G.shoot = function (S, from, ang, kind, o) {
    const spd = (o && o.spd) || ({ sms: 6, bubble: 5.2, invoice: 6.5, mic: 6, cash: 5 }[kind] || 6);
    const pr = Object.assign({ x: from.x + Math.cos(ang) * 0.5, y: from.y + Math.sin(ang) * 0.5, z: 1.2 * Math.min(1.3, from.look.scale || 1), vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
      life: 2.6, kind, dmg: { sms: 6, bubble: 5, invoice: 8, mic: 7, cash: 0 }[kind] || 6, team: 'enemy', r: 0.38, from, spin: 0 }, o || {});
    if (kind === 'sms') pr.text = G.pick([G.L('PAY NOW'), G.L('OVERDUE'), G.L('300% APR'), G.L('FINAL WARNING')]);
    if (kind === 'invoice') pr.text = G.pick(['x3', 'x10', '+VAT', G.L('Sh 9M PEN')]);
    S.projectiles.push(pr);
    return pr;
  };
  G.updateProjectiles = function (S, dt) {
    const p = S.player;
    for (const pr of S.projectiles) {
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt; pr.spin += dt * 8;
      if (pr.split && pr.life < pr.split) { // invoice splits
        const a = Math.atan2(pr.vy, pr.vx);
        [-0.45, 0.45].forEach((da) => G.shoot(S, { x: pr.x - Math.cos(a + da) * 0.5, y: pr.y - Math.sin(a + da) * 0.5, look: { scale: 1 } }, a + da, 'invoice'));
        pr.split = 0; FX.text(pr.x, pr.y, 1.6, G.L('INFLATED!'), '#f39c12', 14);
      }
      if (pr.kind === 'cash' && pr.life < pr.land) { pr.life = 0; if (pr.onLand) pr.onLand(pr); continue; }
      if (G.World.isSolid(pr.x, pr.y) && pr.kind !== 'cash') { pr.life = 0; continue; }
      if (pr.team === 'enemy' && pr.dmg > 0 && Math.hypot(pr.x - p.x, pr.y - p.y) < pr.r + 0.3) {
        if (C.damagePlayer(p, pr.dmg * (S.enemyDmgMul || 1), pr, { kb: 2, slow: pr.kind === 'bubble' ? 1.6 : 0 })) pr.life = 0;
        if (pr.kind === 'bubble') G.Game.unlock('handouts');
      }
    }
    S.projectiles = S.projectiles.filter((pr) => pr.life > 0);
  };
  G.drawProjectile = function (ctx, pr) {
    const z = Math.max(0.75, G.view.zoom);
    const s = G.w2s(pr.x, pr.y, pr.z);
    const sh = G.w2s(pr.x, pr.y, 0);
    const LS = G.Lighting ? G.Lighting.cur.shadow : null;
    if (!LS || LS.contact) { ctx.fillStyle = 'rgba(0,0,0,' + 0.2 * (LS ? LS.contact : 1) + ')'; ctx.beginPath(); ctx.ellipse(sh[0], sh[1], 9 * z, 4.5 * z, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.save(); ctx.translate(s[0], s[1]);
    ctx.font = '700 ' + Math.round(11 * z) + 'px Fredoka, "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (pr.kind === 'bubble') {
      const w = Math.min(ctx.measureText(pr.text).width + 12 * z, 170 * z);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2c3e50'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-w / 2, -11 * z, w, 22 * z, 10 * z) : ctx.rect(-w / 2, -11 * z, w, 22 * z); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#24357a'; ctx.fillText(pr.text, 0, 1, 165 * z);
    } else if (pr.kind === 'sms') {
      ctx.rotate(Math.sin(pr.spin) * 0.3);
      ctx.fillStyle = '#fdfefe'; ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2; ctx.fillRect(-16 * z, -10 * z, 32 * z, 20 * z); ctx.strokeRect(-16 * z, -10 * z, 32 * z, 20 * z);
      ctx.beginPath(); ctx.moveTo(-16 * z, -10 * z); ctx.lineTo(0, 2 * z); ctx.lineTo(16 * z, -10 * z); ctx.stroke();
      ctx.fillStyle = '#c0392b'; ctx.font = '800 ' + Math.round(8 * z) + 'px Fredoka, sans-serif'; ctx.fillText(pr.text, 0, 6 * z);
    } else if (pr.kind === 'invoice') {
      ctx.rotate(pr.spin);
      ctx.fillStyle = '#fef9e7'; ctx.strokeStyle = '#7e5109'; ctx.lineWidth = 1.5; ctx.fillRect(-11 * z, -14 * z, 22 * z, 28 * z); ctx.strokeRect(-11 * z, -14 * z, 22 * z, 28 * z);
      ctx.fillStyle = '#c0392b'; ctx.font = '800 ' + Math.round(10 * z) + 'px Fredoka, sans-serif'; ctx.fillText(pr.text, 0, 0, 20 * z);
    } else if (pr.kind === 'mic') {
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(0, -4 * z, 7 * z, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(-2.5 * z, 0, 5 * z, 12 * z);
      ctx.fillStyle = '#888'; ctx.beginPath(); ctx.arc(-2 * z, -6 * z, 2.5 * z, 0, Math.PI * 2); ctx.fill();
    } else if (pr.kind === 'stone') {
      ctx.rotate(pr.spin); ctx.fillStyle = '#7d7468'; ctx.strokeStyle = '#3f3a33'; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(-8 * z, 2 * z); ctx.lineTo(-4 * z, -7 * z); ctx.lineTo(5 * z, -6 * z); ctx.lineTo(8 * z, 1 * z); ctx.lineTo(2 * z, 7 * z); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (pr.kind === 'cash') {
      ctx.rotate(pr.spin); ctx.fillStyle = '#27ae60'; ctx.fillRect(-12 * z, -6 * z, 24 * z, 12 * z); ctx.fillStyle = '#f1c40f'; ctx.fillText('Sh', 0, 1);
    }
    ctx.restore();
  };

  // =====================================================================
  // Pickups
  // =====================================================================
  G.spawnPickup = function (S, kind, x, y, val) {
    S.pickups.push({ kind, x, y, z: 0.3, val: val || 0, t: Math.random() * 6, life: 25, vz: 3 });
  };
  G.updatePickups = function (S, dt) {
    const p = S.player;
    for (const k of S.pickups) {
      k.t += dt; k.life -= dt;
      if (k.vz) { k.z += k.vz * dt; k.vz -= 10 * dt; if (k.z < 0.3) { k.z = 0.3; k.vz = 0; } }
      const d = Math.hypot(k.x - p.x, k.y - p.y);
      if (d < 2.0 && p.state !== 'ko') { k.x += (p.x - k.x) * dt * 6; k.y += (p.y - k.y) * dt * 6; }
      if (d < 0.55) { k.life = 0; G.collect(S, k); }
    }
    S.pickups = S.pickups.filter((k) => k.life > 0);
  };
  G.collect = function (S, k) {
    const p = S.player, hh = S.household;
    switch (k.kind) {
      case 'coin': hh.wallet += k.val; hh.dayEarnings += k.val; FX.text(p.x, p.y, 2.2, '+Sh ' + k.val, '#f1c40f', 14); G.sfx('coin'); break;
      case 'food': p.hp = Math.min(p.maxHp, p.hp + 25); FX.text(p.x, p.y, 2.2, G.L('+25 HP Ugali!'), '#2ecc71', 15); G.sfx('heal'); break;
      case 'chai': p.speedBuff = 8; FX.text(p.x, p.y, 2.2, G.L('Chai rush! Speed ↑'), '#e67e22', 15); G.sfx('heal'); break;
      case 'book': p.hope = Math.min(100, p.hope + 25); FX.text(p.x, p.y, 2.2, G.L('Knowledge! +HOPE'), '#5dade2', 15); G.sfx('heal'); break;
      case 'evidence': {
        G.sfx('paper');
        const boss = S.enemies.find((e) => e.boss && !e.dead);
        if (boss) { boss.impunity = Math.max(0, boss.impunity - 0.08); FX.text(p.x, p.y, 2.4, G.L('EVIDENCE! Impunity −8%'), '#f5b041', 16); }
        else { p.hope = Math.min(100, p.hope + 15); FX.text(p.x, p.y, 2.4, G.L('Evidence filed! +HOPE'), '#f5b041', 15); S.stats.evidence = (S.stats.evidence || 0) + 1; }
        G.Game.unlock('oversight');
        break;
      }
    }
  };
  G.drawPickup = function (ctx, k) {
    const bob = Math.sin(k.t * 4) * 0.08;
    const z = k.z + bob;
    const I = M.id();
    const m = M.mul(M.T(k.x, k.y, z), M.RZ(k.t * 2));
    if (k.life < 4 && Math.floor(k.life * 8) % 2) return;
    switch (k.kind) {
      case 'coin': G.drawBox(ctx, m, [0, 0, 0], [0.13, 0.13, 0.04], '#f1c40f', { edge: true }); break;
      case 'food': G.drawBox(ctx, I, [k.x, k.y, z], [0.22, 0.22, 0.03], '#fdfefe', { edge: true }); G.drawBox(ctx, I, [k.x, k.y, z + 0.1], [0.12, 0.12, 0.08], '#f7f1d5', { edge: true }); G.drawBox(ctx, I, [k.x + 0.1, k.y + 0.1, z + 0.06], [0.07, 0.07, 0.04], '#27ae60'); break;
      case 'chai': G.drawBox(ctx, m, [0, 0, 0.08], [0.1, 0.1, 0.13], '#e67e22', { edge: true }); G.drawBox(ctx, m, [0, 0, 0.22], [0.08, 0.08, 0.01], '#6e2c00'); break;
      case 'book': G.drawBox(ctx, m, [0, 0, 0], [0.18, 0.13, 0.05], '#2e86c1', { edge: true }); G.drawBox(ctx, m, [0.01, 0, 0], [0.16, 0.12, 0.04], '#fdfefe'); break;
      case 'evidence': G.drawBox(ctx, m, [0, 0, 0], [0.2, 0.15, 0.04], '#e0b96a', { edge: true }); G.drawBox(ctx, m, [0.04, 0, 0.045], [0.08, 0.1, 0.005], '#c0392b'); break;
    }
  };
})();
