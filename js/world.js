/* Mwananchi — the town of Mtaa: tiles, buildings, props, collision */
(function () {
  'use strict';
  const G = window.G;
  const M = G.M;
  const N = 32;
  const T = { GRASS: 0, ROAD: 1, PAVE: 2, DIRT: 3, FIELD: 4, LOT: 5 };
  const W = (G.World = { N, T, tiles: [], solid: [], buildings: [], props: [], columns: [], potholes: [], floor: null });

  const TILE_COL = { 0: '#6cbf4b', 1: '#4b4f58', 2: '#cfc6b6', 3: '#c99a63', 4: '#79cf55', 5: '#8a8f99' };

  // id, name, rect, height, colours, door tile (where you stand to interact), door face
  const BUILDINGS = [
    { id: 'ministry', name: G.L('Ministry of Everything'), x: 3, y: 4, w: 8, h: 7, ht: 4.4, wall: '#ddd6c6', roof: '#6d6a63', door: [7, 11], face: 'y', sign: G.L('MINISTRY OF\nEVERYTHING'), signCol: '#1d4f91', icon: '🏛️' },
    { id: 'hospital', name: G.L('Mtaa Hospital'), x: 18, y: 5, w: 6, h: 6, ht: 3.1, wall: '#f4f6f7', roof: '#a9bccf', door: [21, 11], face: 'y', sign: G.L('MTAA HOSPITAL'), signCol: '#c0392b', icon: '🏥' },
    { id: 'school', name: G.L('Mtaa Primary School'), x: 25, y: 7, w: 5, h: 4, ht: 2.4, wall: '#f2c14e', roof: '#8b4a2b', door: [27, 11], face: 'y', sign: G.L('MTAA PRIMARY'), signCol: '#1e8449', icon: '🏫' },
    { id: 'home', name: G.L('Your Home'), x: 2, y: 20, w: 3, h: 3, ht: 1.7, wall: '#b99a6b', roof: '#aab6bf', door: [5, 21], face: 'x', sign: G.L('HOME'), signCol: '#6d4c41', icon: '🏠' },
    { id: 'agency', name: G.L('Overseas Jobs Bureau'), x: 25, y: 18, w: 4, h: 3, ht: 2.3, wall: '#3b3b55', roof: '#22222f', door: [27, 21], face: 'y', sign: G.L('OVERSEAS JOBS\nBUREAU ✈'), signCol: '#d4a017', icon: '✈️' },
    { id: 'kiosk', name: G.L('Haraka Loans Kiosk'), x: 12, y: 18, w: 2, h: 1, ht: 1.5, wall: '#27ae60', roof: '#1e8449', door: [13, 19], face: 'y', sign: G.L('HARAKA\nLOANS'), signCol: '#145a32', icon: '📱', noInteract: true },
    { id: 'shack1', x: 2, y: 25, w: 3, h: 2, ht: 1.5, wall: '#a88a5e', roof: '#8e9aa3', deco: true },
    { id: 'shack2', x: 2, y: 28, w: 3, h: 2, ht: 1.4, wall: '#9c7f52', roof: '#b0bcc5', deco: true },
    { id: 'shop', x: 18, y: 26, w: 3, h: 3, ht: 1.8, wall: '#e8a0bf', roof: '#7d3c98', deco: true, sign: G.L('SALON & CYBER'), signCol: '#4a235a', face: 'y' },
  ];
  W.INTERACT = {
    market: { id: 'market', name: G.L('Mama Mboga\'s Market'), x: 10.5, y: 22.3, icon: '🧺' },
    van: { id: 'van', x: 29.6, y: 27.6 },
  };
  W.LOC = {
    market: [10.5, 24.5], stage: [21.5, 21.5], ministry: [7.5, 13.6], hospital: [21.5, 13.4], school: [27.5, 13.4],
    cross: [15.9, 15.9], kiosk: [13, 20.5], home: [6.5, 21.5], van: [29.6, 27.6], plaza: [8.5, 14.2],
  };

  function setRect(x, y, w, h, t) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < N && j < N) W.tiles[j][i] = t; }

  W.build = function () {
    W.tiles = []; W.solid = [];
    for (let y = 0; y < N; y++) { W.tiles.push(new Array(N).fill(T.GRASS)); W.solid.push(new Array(N).fill(0)); }
    // sidewalks & roads
    setRect(0, 14, N, 4, T.PAVE); setRect(14, 0, 4, N, T.PAVE);
    setRect(0, 15, N, 2, T.ROAD); setRect(15, 0, 2, N, T.ROAD);
    setRect(2, 11, 10, 3, T.PAVE); // ministry plaza
    setRect(18, 11, 12, 3, T.PAVE); // hospital/school frontage
    setRect(25, 1, 5, 5, T.FIELD); // school field
    setRect(7, 19, 7, 8, T.DIRT); // market
    setRect(18, 18, 6, 6, T.LOT); // bus stage
    setRect(24, 21, 6, 3, T.PAVE);
    setRect(26, 24, 6, 6, T.ROAD); // airport road lay-by
    setRect(1, 19, 6, 12, T.DIRT); // home area
    setRect(5, 17, 2, 12, T.DIRT);

    W.buildings = BUILDINGS.map((b) => Object.assign({}, b));
    W.columns = [];
    W.buildings.forEach((b) => {
      for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) {
        W.solid[j][i] = 1;
        const edgeX = i === b.x + b.w - 1, edgeY = j === b.y + b.h - 1;
        W.columns.push({ i, j, b, edgeX, edgeY, k: i + j + 1 });
      }
    });

    // props
    W.props = [];
    const rnd = G.seeded(7);
    const tree = (x, y, kind) => { W.props.push({ type: 'tree', x: x + 0.5, y: y + 0.5, kind: kind || (rnd() < 0.5 ? 'acacia' : 'round'), s: 0.8 + rnd() * 0.4, k: x + y + 1 }); W.solid[y][x] = 1; };
    [[1, 1], [12, 2], [1, 8], [12, 8], [20, 1], [23, 2], [31, 6], [31, 11], [0, 13], [9, 29], [13, 30], [22, 30], [26, 2], [30, 1], [24, 4], [0, 4], [12, 12], [30, 21], [19, 13], [13, 13], [1, 17], [31, 18], [8, 17]].forEach(([x, y]) => {
      if (W.tiles[y][x] === T.GRASS || W.tiles[y][x] === T.FIELD || W.tiles[y][x] === T.DIRT) tree(x, y);
    });
    // market stalls
    const stallCols = ['#e74c3c', '#f39c12', '#27ae60', '#2980b9', '#8e44ad', '#16a085'];
    [[8, 20], [10, 20], [12, 20], [8, 24], [10, 24], [12, 24]].forEach(([x, y], k) => {
      W.props.push({ type: 'stall', x: x + 0.5, y: y + 0.5, col: stallCols[k], goods: G.pick(['#e74c3c', '#f5b041', '#58d68d', '#f4d03f']), k: x + y + 1 });
      W.solid[y][x] = 1;
    });
    // matatus at the stage
    W.props.push({ type: 'matatu', x: 19.5, y: 19.0, rot: 0, col: '#f4d03f', stripe: '#e74c3c', text: 'NGANYA 46', k: 19 + 18.5 + 1 });
    W.props.push({ type: 'matatu', x: 22.5, y: 19.0, rot: 0, col: '#1abc9c', stripe: '#8e44ad', text: G.L('BLESSED\nTRAFFIC'), k: 22 + 18.5 + 1 });
    [[19, 18], [20, 18], [19, 19], [20, 19], [22, 18], [23, 18], [22, 19], [23, 19]].forEach(([x, y]) => (W.solid[y][x] = 1));
    // the van to "Overseas"
    W.props.push({ type: 'matatu', x: 29.6, y: 28.4, rot: 0, col: '#ecf0f1', stripe: '#c0392b', text: G.L('OVERSEAS JOBS\nEXPRESS ✈'), van: true, k: 29.6 + 28.4 });
    [[28, 28], [29, 28], [30, 28], [28, 29], [29, 29], [30, 29]].forEach(([x, y]) => (W.solid[y][x] = 1));
    // billboards (satire)
    W.props.push({ type: 'billboard', x: 13.5, y: 12.5, text: G.L('HON. TUMBO:\nDEVELOPMENT\nIS COMING!™'), col: '#24357a', k: 13 + 12 + 1 });
    W.props.push({ type: 'billboard', x: 24.5, y: 24.5, text: G.L('JOBS IN EUROPE!\n$3000/MONTH\nNO EXPERIENCE*'), col: '#7b241c', k: 24 + 24 + 1 });
    W.props.push({ type: 'billboard', x: 30.5, y: 14.0, text: G.L('HARAKA LOANS\nCASH IN 3 SECS\nREGRET IN 3 DAYS'), col: '#1e8449', k: 30 + 13 + 1 });
    W.solid[12][13] = 1; W.solid[24][24] = 1; W.solid[13][30] = 1;
    // lamp posts
    [[3, 14], [9, 14], [19, 14], [26, 14], [14, 4], [14, 9], [17, 23], [17, 28], [14, 25]].forEach(([x, y]) => W.props.push({ type: 'lamp', x: x + 0.5, y: y + 0.5, k: x + y + 1 }));
    // flag on ministry
    W.props.push({ type: 'flag', x: 7.5, y: 7.5, z: 4.4, k: 7 + 7 + 1.2 });
    // fence around field
    W.props.push({ type: 'goal', x: 27.5, y: 1.4, k: 27 + 1 + 1 });

    // map edge: block
    for (let i = 0; i < N; i++) { W.solid[0][i] = W.solid[0][i] || 0; }
    W.renderFloor();
  };

  W.isSolid = function (x, y) {
    const i = Math.floor(x), j = Math.floor(y);
    if (i < 0 || j < 0 || i >= N || j >= N) return true;
    return W.solid[j][i] === 1 || W.solid[j][i] === 2;
  };

  // circle vs tile collision, axis separated
  W.move = function (e, dx, dy) {
    const r = e.r || 0.3;
    let nx = e.x + dx;
    if (W.isSolid(nx + Math.sign(dx) * r, e.y - r * 0.7) || W.isSolid(nx + Math.sign(dx) * r, e.y + r * 0.7)) nx = e.x;
    let ny = e.y + dy;
    if (W.isSolid(nx - r * 0.7, ny + Math.sign(dy) * r) || W.isSolid(nx + r * 0.7, ny + Math.sign(dy) * r)) ny = e.y;
    e.x = G.clamp(nx, 0.4, N - 0.4); e.y = G.clamp(ny, 0.4, N - 0.4);
  };

  W.placePotholes = function (count) {
    const rnd = G.seeded(1234 + (G.S ? G.S.day : 0));
    W.potholes = [];
    let guard = 0;
    while (W.potholes.length < count && guard++ < 500) {
      const x = Math.floor(rnd() * N), y = Math.floor(rnd() * N);
      if (W.tiles[y][x] !== T.ROAD || W.solid[y][x]) continue;
      if (W.potholes.some((p) => Math.abs(p.x - x - 0.5) < 1 && Math.abs(p.y - y - 0.5) < 1)) continue;
      W.potholes.push({ x: x + 0.3 + rnd() * 0.4, y: y + 0.3 + rnd() * 0.4, r: 0.22 + rnd() * 0.12 });
    }
    W.renderFloor();
  };
  W.inPothole = (x, y) => W.potholes.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < p.r * p.r * 1.4);

  // ---------- floor prerender ----------
  const OX = N * 32 + 32, OY = 40;
  W.renderFloor = function () {
    const c = W.floor || (W.floor = document.createElement('canvas'));
    c.width = N * 64 + 64; c.height = N * 32 + 80;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    const rnd = G.seeded(99);
    const P = (x, y) => [OX + (x - y) * 32, OY + (x + y) * 16];
    // base slab edge (Roblox baseplate feel)
    ctx.fillStyle = '#3d7a2c';
    ctx.beginPath(); let p = P(0, N); ctx.moveTo(p[0], p[1]); p = P(N, N); ctx.lineTo(p[0], p[1]); p = P(N, 0); ctx.lineTo(p[0], p[1]);
    ctx.lineTo(p[0], p[1] + 18); p = P(N, N); ctx.lineTo(p[0], p[1] + 18); p = P(0, N); ctx.lineTo(p[0], p[1] + 18); ctx.closePath(); ctx.fill();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const t = W.tiles[y][x];
      const v = 0.94 + rnd() * 0.1;
      ctx.fillStyle = G.shade(TILE_COL[t], v);
      ctx.beginPath();
      let q = P(x, y); ctx.moveTo(q[0], q[1]); q = P(x + 1, y); ctx.lineTo(q[0], q[1]); q = P(x + 1, y + 1); ctx.lineTo(q[0], q[1]); q = P(x, y + 1); ctx.lineTo(q[0], q[1]);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = t === T.ROAD ? 'rgba(0,0,0,0.10)' : 'rgba(0,0,0,0.07)'; ctx.lineWidth = 1; ctx.stroke();
      if ((t === T.GRASS || t === T.FIELD) && rnd() < 0.3) { // tufts
        const c0 = P(x + 0.2 + rnd() * 0.6, y + 0.2 + rnd() * 0.6);
        ctx.fillStyle = 'rgba(30,90,20,0.35)'; ctx.fillRect(c0[0] - 2, c0[1] - 1, 4, 2);
      }
    }
    // road centre dashes
    ctx.strokeStyle = '#f7dc6f'; ctx.lineWidth = 2; ctx.setLineDash([10, 10]);
    let a = P(0, 16), b = P(N, 16); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    a = P(16, 0); b = P(16, N); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    ctx.setLineDash([]);
    // zebra crossing
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let k = 0; k < 5; k++) {
      const x = 7 + 0.1, y = 15 + k * 0.4;
      ctx.beginPath(); let q = P(x, y); ctx.moveTo(q[0], q[1]); q = P(x + 0.8, y); ctx.lineTo(q[0], q[1]); q = P(x + 0.8, y + 0.2); ctx.lineTo(q[0], q[1]); q = P(x, y + 0.2); ctx.lineTo(q[0], q[1]); ctx.fill();
    }
    // field lines
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); a = P(25.3, 1.3); ctx.moveTo(a[0], a[1]);
    [[29.7, 1.3], [29.7, 5.7], [25.3, 5.7], [25.3, 1.3]].forEach(([x, y]) => { const q = P(x, y); ctx.lineTo(q[0], q[1]); });
    ctx.stroke();
    ctx.beginPath(); a = P(25.3, 3.5); b = P(29.7, 3.5); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    // bus stage bays
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    for (let k = 0; k < 4; k++) { a = P(18 + k * 1.5, 20.2); b = P(18 + k * 1.5, 23.8); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    // potholes
    W.potholes.forEach((ph) => {
      const q = P(ph.x, ph.y);
      ctx.fillStyle = '#2a2b2f'; ctx.beginPath(); ctx.ellipse(q[0], q[1], ph.r * 46, ph.r * 23, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(90,140,190,0.55)'; ctx.beginPath(); ctx.ellipse(q[0] + 2, q[1] + 1, ph.r * 30, ph.r * 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6b5a45'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(q[0], q[1], ph.r * 46, ph.r * 23, 0, 0, Math.PI * 2); ctx.stroke();
    });
    // door mats
    W.buildings.forEach((bd) => {
      if (!bd.door || bd.deco || bd.noInteract) return;
      const [dx, dy] = bd.door;
      ctx.fillStyle = 'rgba(255,215,0,0.35)';
      ctx.beginPath(); let q = P(dx + 0.15, dy + 0.15); ctx.moveTo(q[0], q[1]); q = P(dx + 0.85, dy + 0.15); ctx.lineTo(q[0], q[1]); q = P(dx + 0.85, dy + 0.85); ctx.lineTo(q[0], q[1]); q = P(dx + 0.15, dy + 0.85); ctx.lineTo(q[0], q[1]); ctx.fill();
    });
  };

  W.drawFloor = function (ctx) {
    const v = G.view;
    const s = G.w2s(0, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(W.floor, s[0] - OX * v.zoom, s[1] - OY * v.zoom, W.floor.width * v.zoom, W.floor.height * v.zoom);
  };

  // ---------- drawables ----------
  const I = M.id();
  function box(ctx, x, y, z, hx, hy, hz, col, o) { G.drawBox(ctx, I, [x, y, z], [hx, hy, hz], col, o); }
  W.box = box;

  function windowsDecal(b, col, faceAxis) {
    return function (ctx, f, q) {
      const isFront = (faceAxis === 'x' && f === 0) || (faceAxis === 'y' && f === 2);
      if (!isFront) return;
      if (b.deco && b.id.startsWith('shack')) return;
      const floors = Math.max(1, Math.floor(b.ht / 1.3));
      ctx.fillStyle = b.id === 'agency' ? 'rgba(255,215,0,0.55)' : 'rgba(40,70,110,0.75)';
      for (let k = 0; k < floors; k++) {
        const v0 = (k + 0.35) / floors * 0.95, v1 = v0 + 0.4 / floors;
        const a = G.quv(q, 0.28, v0), bb = G.quv(q, 0.72, v0), c = G.quv(q, 0.72, v1), d = G.quv(q, 0.28, v1);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(bb[0], bb[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.fill();
      }
    };
  }
  function doorDecal(b) {
    return function (ctx, f, q) {
      const want = b.face === 'x' ? 0 : 2;
      if (f !== want) return;
      const h = Math.min(1, 1.25 / b.ht);
      ctx.fillStyle = b.id === 'agency' ? '#d4a017' : '#5d4037';
      const a = G.quv(q, 0.22, 0), bb = G.quv(q, 0.78, 0), c = G.quv(q, 0.78, h), d = G.quv(q, 0.22, h);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(bb[0], bb[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.fill();
    };
  }

  // sign board in world space, drawn per column (clipped) so neighbouring columns never paint over it
  function signGeom(b) {
    const z0 = Math.min(b.ht - 0.45, 1.45), z1 = Math.min(b.ht - 0.05, z0 + (b.sign.includes('\n') ? 0.75 : 0.5));
    if (b.face === 'y') {
      const y = b.y + b.h + 0.01, x0 = Math.max(b.x + 0.05, b.door[0] - 0.9), x1 = Math.min(b.x + b.w - 0.05, b.door[0] + 1.9);
      return { quad: [G.w2s(x0, y, z0), G.w2s(x1, y, z0), G.w2s(x1, y, z1), G.w2s(x0, y, z1)], part: (k) => [G.w2s(k, y, z0 - 0.1), G.w2s(k + 1, y, z0 - 0.1), G.w2s(k + 1, y, z1 + 0.1), G.w2s(k, y, z1 + 0.1)] };
    }
    const x = b.x + b.w + 0.01, y0 = Math.max(b.y + 0.05, b.door[1] - 0.9), y1 = Math.min(b.y + b.h - 0.05, b.door[1] + 1.9);
    return { quad: [G.w2s(x, y1, z0), G.w2s(x, y0, z0), G.w2s(x, y0, z1), G.w2s(x, y1, z1)], part: (k) => [G.w2s(x, k + 1, z0 - 0.1), G.w2s(x, k, z0 - 0.1), G.w2s(x, k, z1 + 0.1), G.w2s(x, k + 1, z1 + 0.1)] };
  }
  function drawSignPart(ctx, b, k) {
    const g = signGeom(b);
    const clip = g.part(k);
    ctx.save();
    ctx.beginPath(); clip.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.clip();
    ctx.fillStyle = b.signCol || '#333';
    ctx.beginPath(); g.quad.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
    G.faceText(ctx, g.quad, b.sign, { color: '#fff', size: b.sign.includes('\n') ? 36 : 50 });
    ctx.restore();
  }

  function scorch(hex, k) {
    k = Math.round(k * 20) / 20; // quantised so the colour cache stays small
    const A = G.rgb(hex), B = [43, 36, 32];
    return '#' + [0, 1, 2].map((i) => Math.round(A[i] + (B[i] - A[i]) * k).toString(16).padStart(2, '0')).join('');
  }
  W.drawColumn = function (ctx, c, alpha) {
    const b = c.b;
    const isDoor = b.door && ((b.face === 'y' && c.i === b.door[0] && c.j === b.door[1] - 1) || (b.face === 'x' && c.i === b.door[0] - 1 && c.j === b.door[1]));
    let decal = null;
    if (isDoor) decal = doorDecal(b);
    else if (c.edgeX || c.edgeY) decal = windowsDecal(b, b.wall, c.edgeY ? 'y' : 'x');
    if (alpha < 1) ctx.globalAlpha = alpha;
    let wall = b.wall, roof = b.roof;
    if (b.hp != null && b.hp < 100) { const k = b.ruined ? 0.8 : (1 - b.hp / 100) * 0.6; wall = scorch(b.wall, k); roof = scorch(b.roof, k); }
    const cols = [wall, wall, wall, wall, roof, wall];
    box(ctx, c.i + 0.5, c.j + 0.5, b.ht / 2, 0.5, 0.5, b.ht / 2, cols, { decal });
    if (b.sign && b.door) {
      if (b.face === 'y' && c.edgeY && c.i >= b.door[0] - 1 && c.i <= b.door[0] + 1) drawSignPart(ctx, b, c.i);
      if (b.face === 'x' && c.edgeX && c.j >= b.door[1] - 1 && c.j <= b.door[1] + 1) drawSignPart(ctx, b, c.j);
    }
    if (alpha < 1) ctx.globalAlpha = 1;
  };

  // roof decorations drawn after the building's own columns
  function roofDeco(ctx, b) {
    if (b.id === 'hospital') { box(ctx, 21, 8, b.ht + 0.03, 0.18, 0.6, 0.03, '#e74c3c'); box(ctx, 21, 8, b.ht + 0.03, 0.6, 0.18, 0.03, '#e74c3c'); }
    if (b.id === 'home') { box(ctx, 3.5, 21.5, b.ht + 0.2, 1.56, 1.56, 0.12, '#9aa7b0', { edge: true }); box(ctx, 3.5, 21.5, b.ht + 0.42, 1.56, 0.25, 0.1, '#7f8c95'); }
    if (b.id === 'ministry') { box(ctx, 7, 7.5, b.ht + 0.6, 1.4, 1.4, 0.6, '#cfc7b4', { edge: true }); box(ctx, 7, 7.5, b.ht + 1.3, 1.0, 1.0, 0.12, '#b8860b'); }
    if (b.id === 'school') box(ctx, 27.5, 9, b.ht + 0.35, 0.3, 0.3, 0.35, '#c0392b');
  }

  W.drawProp = function (ctx, p, t) {
    switch (p.type) {
      case 'tree': {
        box(ctx, p.x, p.y, 0.6 * p.s, 0.12, 0.12, 0.6 * p.s, '#7b4f2c', { edge: true });
        if (p.kind === 'acacia') {
          box(ctx, p.x, p.y, 1.35 * p.s, 0.95 * p.s, 0.95 * p.s, 0.16 * p.s, '#3f9b3a', { edge: true });
          box(ctx, p.x + 0.1, p.y - 0.1, 1.6 * p.s, 0.6 * p.s, 0.6 * p.s, 0.12 * p.s, '#4fb447', { edge: true });
        } else {
          box(ctx, p.x, p.y, 1.5 * p.s, 0.55 * p.s, 0.55 * p.s, 0.5 * p.s, '#2f8f3a', { edge: true });
          box(ctx, p.x, p.y, 2.05 * p.s, 0.35 * p.s, 0.35 * p.s, 0.2 * p.s, '#3aa547', { edge: true });
        }
        break;
      }
      case 'stall': {
        [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].forEach(([dx, dy]) => box(ctx, p.x + dx, p.y + dy, 0.6, 0.04, 0.04, 0.6, '#6d4c41'));
        box(ctx, p.x, p.y, 0.35, 0.42, 0.42, 0.35, '#a0522d', { edge: true });
        for (let k = 0; k < 4; k++) box(ctx, p.x - 0.22 + (k % 2) * 0.44, p.y - 0.2 + Math.floor(k / 2) * 0.4, 0.76, 0.09, 0.09, 0.07, p.goods);
        box(ctx, p.x, p.y, 1.25, 0.55, 0.55, 0.06, p.col, { edge: true });
        break;
      }
      case 'matatu': {
        const bounce = p.van ? 0 : Math.sin(t * 6 + p.x) * 0.015;
        [[-0.75, -0.42], [0.75, -0.42], [-0.75, 0.42], [0.75, 0.42]].forEach(([dx, dy]) => box(ctx, p.x + dx, p.y + dy, 0.16, 0.16, 0.06, 0.16, '#111'));
        box(ctx, p.x, p.y, 0.68 + bounce, 1.1, 0.48, 0.48, p.col, {
          edge: true,
          decal: (c, f, q) => {
            if (f === 2) { // +y side: windows + text
              c.fillStyle = 'rgba(30,40,60,0.8)';
              for (let k = 0; k < 4; k++) { const a = G.quv(q, 0.08 + k * 0.22, 0.55), b = G.quv(q, 0.26 + k * 0.22, 0.55), cc = G.quv(q, 0.26 + k * 0.22, 0.92), d = G.quv(q, 0.08 + k * 0.22, 0.92); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(cc[0], cc[1]); c.lineTo(d[0], d[1]); c.fill(); }
              const band = [G.quv(q, 0, 0.12), G.quv(q, 1, 0.12), G.quv(q, 1, 0.5), G.quv(q, 0, 0.5)];
              c.fillStyle = p.stripe; c.beginPath(); band.forEach((pt, i) => (i ? c.lineTo(pt[0], pt[1]) : c.moveTo(pt[0], pt[1]))); c.fill();
              G.faceText(c, band, p.text, { color: '#fff', size: p.text.includes('\n') ? 36 : 52 });
            }
            if (f === 0) { const a = G.quv(q, 0.1, 0.55), b = G.quv(q, 0.9, 0.55), cc = G.quv(q, 0.9, 0.9), d = G.quv(q, 0.1, 0.9); c.fillStyle = 'rgba(30,40,60,0.85)'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(cc[0], cc[1]); c.lineTo(d[0], d[1]); c.fill(); }
          },
        });
        box(ctx, p.x - 0.1, p.y, 1.2 + bounce, 0.8, 0.4, 0.05, '#333');
        break;
      }
      case 'billboard': {
        box(ctx, p.x - 0.3, p.y, 0.9, 0.05, 0.05, 0.9, '#555'); box(ctx, p.x + 0.3, p.y, 0.9, 0.05, 0.05, 0.9, '#555');
        box(ctx, p.x, p.y, 2.15, 0.9, 0.06, 0.45, p.col, { edge: true, decal: (c, f, q) => { if (f === 2) G.faceText(c, q, p.text, { color: '#fff', size: 24 }); } });
        break;
      }
      case 'lamp': {
        box(ctx, p.x, p.y, 1.1, 0.04, 0.04, 1.1, '#5d6d7e');
        const night = G.S ? G.S.night || 0 : 0;
        box(ctx, p.x, p.y, 2.2, 0.12, 0.12, 0.08, night > 0.3 ? '#fff4b0' : '#d5d8dc');
        break;
      }
      case 'flag': {
        box(ctx, p.x, p.y, p.z + 1.3, 0.04, 0.04, 1.3, '#bbb');
        const wave = Math.sin(t * 4) * 0.05;
        box(ctx, p.x + 0.45, p.y, p.z + 2.25 + wave, 0.42, 0.02, 0.1, '#0e6655');
        box(ctx, p.x + 0.45, p.y, p.z + 2.05 + wave, 0.42, 0.02, 0.1, '#f4d03f');
        box(ctx, p.x + 0.45, p.y, p.z + 1.85 + wave, 0.42, 0.02, 0.1, '#111');
        break;
      }
      case 'goal': {
        box(ctx, p.x - 0.8, p.y, 0.5, 0.04, 0.04, 0.5, '#fff'); box(ctx, p.x + 0.8, p.y, 0.5, 0.04, 0.04, 0.5, '#fff'); box(ctx, p.x, p.y, 1.0, 0.84, 0.04, 0.04, '#fff');
        break;
      }
    }
  };

  W.collectDrawables = function (list, player, t) {
    const pk = player ? player.x + player.y : -999;
    const pd = player ? player.x - player.y : 0;
    for (const c of W.columns) {
      let alpha = 1;
      if (player && c.k > pk + 0.2) {
        const dd = (c.i - c.j) - pd;
        if (Math.abs(dd) < 2.2 && c.k - pk < c.b.ht * 2.2 + 2) alpha = 0.32;
      }
      list.push({ k: c.k, f: (ctx) => W.drawColumn(ctx, c, alpha) });
    }
    for (const p of W.props) list.push({ k: p.k, f: (ctx) => W.drawProp(ctx, p, t) });
    for (const b of W.buildings) {
      if (!['hospital', 'home', 'ministry', 'school'].includes(b.id)) continue;
      let alpha = 1;
      if (player && player.x < b.x + b.w + 0.5 && player.y < b.y + b.h + 0.5 && pk < b.x + b.y + b.w + b.h - 1 && Math.abs((b.x + b.w / 2 - b.y - b.h / 2) - pd) < b.w / 2 + b.h / 2 + 1) alpha = 0.32;
      const k = b.id === 'home' ? 26.5 : b.x + b.w + b.y + b.h - 0.99;
      list.push({ k, f: (ctx) => { if (alpha < 1) ctx.globalAlpha = alpha; roofDeco(ctx, b); ctx.globalAlpha = 1; } });
    }
  };
})();
