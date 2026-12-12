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
    const rr = G.seeded(31);
    W.buildings.forEach((b) => {
      for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) {
        W.solid[j][i] = 1;
        const edgeX = i === b.x + b.w - 1, edgeY = j === b.y + b.h - 1;
        const col = { i, j, b, edgeX, edgeY, edgeX0: i === b.x, edgeY0: j === b.y, k: i + j + 1 };
        // rooftop clutter on bigger flat roofs: water tanks and AC boxes (kept off the edges and the roof ornaments)
        const inner = i > b.x && j > b.y && !edgeX && !edgeY;
        const busy = (b.id === 'ministry' && i >= 5 && i <= 8 && j >= 6 && j <= 8) || (b.id === 'hospital' && i >= 20 && i <= 21 && j >= 7 && j <= 8) || (b.id === 'school' && i === 27 && j === 9);
        if (inner && !busy && !b.deco && b.w * b.h >= 12 && rr() < 0.22) col.roofItem = rr() < 0.5 ? 'tank' : 'ac';
        W.columns.push(col);
      }
    });

    // props
    W.props = [];
    const rnd = G.seeded(7);
    const tree = (x, y, kind) => {
      const k0 = kind || (rnd() < 0.5 ? 'acacia' : 'round');
      // extra leaf clumps break up the boxy silhouette (seeded, so every tree differs but stays put)
      const clumps = [];
      const n = k0 === 'acacia' ? 3 : 4;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rnd() * 0.8;
        const d = k0 === 'acacia' ? 0.75 + rnd() * 0.25 : 0.42 + rnd() * 0.15;
        clumps.push({ dx: Math.cos(a) * d, dy: Math.sin(a) * d, z: k0 === 'acacia' ? 1.3 + rnd() * 0.15 : 1.35 + rnd() * 0.5, r: k0 === 'acacia' ? 0.32 + rnd() * 0.12 : 0.26 + rnd() * 0.1, col: rnd() < 0.5 ? '#358a34' : '#48a843' });
      }
      W.props.push({ type: 'tree', x: x + 0.5, y: y + 0.5, kind: k0, s: 0.8 + rnd() * 0.4, clumps, k: x + y + 1 }); W.solid[y][x] = 1;
    };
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
  // The floor (tiles, texture, curbs, baked sun shadows) is drawn once into an offscreen canvas.
  // FS renders it a bit sharper on high-density screens.
  const OX = N * 32 + 32, OY = 40, BASE = 54;
  const FS = (window.devicePixelRatio || 1) > 1.2 ? 1.5 : 1;
  // smooth low-frequency noise for big soft colour patches (no texture files needed)
  const lowNoise = (x, y) => (Math.sin(x * 0.41 + y * 0.17) + Math.sin(x * 0.13 - y * 0.37 + 1.7) + Math.sin((x + y) * 0.23 + 4.1)) / 3;

  // everything that throws a shadow on the ground: [x0, y0, x1, y1, zBottom, zTop]
  function shadowCasters() {
    const out = [];
    W.buildings.forEach((bd) => {
      out.push([bd.x, bd.y, bd.x + bd.w, bd.y + bd.h, 0, bd.ht]);
      if (bd.id === 'ministry' && !bd.ruined) out.push([5.6, 6.1, 8.4, 8.9, bd.ht, bd.ht + 1.42]);
    });
    W.props.forEach((q) => {
      const { x, y } = q;
      const box = (hx, hy, z0, z1, ox, oy) => out.push([x + (ox || 0) - hx, y + (oy || 0) - hy, x + (ox || 0) + hx, y + (oy || 0) + hy, z0, z1]);
      switch (q.type) {
        case 'tree':
          box(0.12, 0.12, 0, 1.2 * q.s);
          if (q.kind === 'acacia') { box(0.95 * q.s, 0.95 * q.s, 1.2 * q.s, 1.5 * q.s); }
          else { box(0.55 * q.s, 0.55 * q.s, 1.0 * q.s, 2.0 * q.s); }
          (q.clumps || []).forEach((c) => box(c.r * q.s, c.r * q.s, (c.z - c.r * 0.6) * q.s, (c.z + c.r * 0.6) * q.s, c.dx * q.s, c.dy * q.s));
          break;
        case 'stall': box(0.42, 0.42, 0, 0.7); box(0.55, 0.55, 1.19, 1.31); break;
        case 'matatu': box(1.1, 0.48, 0.15, 1.2); break;
        case 'billboard': box(0.9, 0.06, 1.7, 2.6); box(0.05, 0.05, 0, 1.8, -0.3); box(0.05, 0.05, 0, 1.8, 0.3); break;
        case 'lamp': box(0.04, 0.04, 0, 2.2); box(0.12, 0.12, 2.1, 2.3); break;
        case 'goal': box(0.84, 0.04, 0.96, 1.04); break;
      }
    });
    return out;
  }
  // convex hull (monotone chain) of a box's footprint and its footprint slid along the sun
  function hull(pts) {
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }

  W.renderFloor = function () {
    const c = W.floor || (W.floor = document.createElement('canvas'));
    const cw = N * 64 + 64, chh = N * 32 + 40 + BASE + 30;
    c.width = Math.round(cw * FS); c.height = Math.round(chh * FS);
    c.logicalW = cw; c.logicalH = chh;
    const ctx = c.getContext('2d');
    ctx.setTransform(FS, 0, 0, FS, 0, 0);
    ctx.clearRect(0, 0, cw, chh);
    // shadow and side-shading strengths come from the lighting look (js/lighting.js); re-baked when the look changes
    const LS = G.Lighting ? G.Lighting.cur.shadow : { sun: 0.3, sunBlur: 2, ao: 0.28, aoBlur: 5, slab: [0.86, 0.68] };
    W.floorSig = G.Lighting ? G.Lighting.floorSig() : '';
    const rnd = G.seeded(99);
    const P = (x, y) => [OX + (x - y) * 32, OY + (x + y) * 16];
    const quad = (x0, y0, x1, y1) => { let q = P(x0, y0); ctx.beginPath(); ctx.moveTo(q[0], q[1]); q = P(x1, y0); ctx.lineTo(q[0], q[1]); q = P(x1, y1); ctx.lineTo(q[0], q[1]); q = P(x0, y1); ctx.lineTo(q[0], q[1]); ctx.closePath(); };
    const tileAt = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? -1 : W.tiles[y][x]);

    // --- the town sits on a thick slab of earth, like a diorama: topsoil, red murram, rock ---
    const STRATA = [[0, 7, null], [7, 22, '#8a5a3c'], [22, 38, '#a0522d'], [38, BASE, '#6e6258']];
    const side = (x0, y0, x1, y1, top, bot, col) => { const a = P(x0, y0), b = P(x1, y1); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(a[0], a[1] + top); ctx.lineTo(b[0], b[1] + top); ctx.lineTo(b[0], b[1] + bot); ctx.lineTo(a[0], a[1] + bot); ctx.closePath(); ctx.fill(); };
    for (let k = 0; k < N; k++) {
      const tl = TILE_COL[W.tiles[N - 1][k]], tr = TILE_COL[W.tiles[k][N - 1]];
      STRATA.forEach(([t0, t1, col]) => {
        side(k, N, k + 1, N, t0, t1, G.shade(col || tl, LS.slab[0])); // front-left face (lit)
        side(N, k, N, k + 1, t0, t1, G.shade(col || tr, LS.slab[1])); // front-right face (shade)
      });
    }
    // pebbles in the cut face
    for (let k = 0; k < 140; k++) {
      const left = k % 2 === 0, u = rnd() * N, d = 10 + rnd() * (BASE - 14);
      const p = left ? P(u, N) : P(N, u);
      ctx.fillStyle = 'rgba(40,25,15,' + (0.15 + rnd() * 0.2) + ')';
      ctx.beginPath(); ctx.ellipse(p[0], p[1] + d, 1.5 + rnd() * 2.5, 1 + rnd() * 1.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    // darker band where the slab meets the void, then a soft drop shadow beneath it
    const bottomL = P(0, N), bottomC = P(N, N), bottomR = P(N, 0);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bottomL[0], bottomL[1] + BASE); ctx.lineTo(bottomC[0], bottomC[1] + BASE); ctx.lineTo(bottomR[0], bottomR[1] + BASE); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(bottomC[0], bottomC[1]); ctx.lineTo(bottomC[0], bottomC[1] + BASE); ctx.stroke();

    // --- tiles ---
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const t = W.tiles[y][x];
      const ln = lowNoise(x, y);
      let v = 0.95 + rnd() * 0.06 + ln * (t === T.GRASS || t === T.FIELD ? 0.07 : t === T.DIRT ? 0.05 : 0.025);
      if (t === T.FIELD) v += (Math.floor((x + y) / 2) % 2 ? 0.05 : -0.02); // mowing stripes
      ctx.fillStyle = G.shade(TILE_COL[t], v);
      quad(x, y, x + 1, y + 1); ctx.fill();
      ctx.strokeStyle = t === T.ROAD ? 'rgba(0,0,0,0.06)' : t === T.PAVE ? 'rgba(90,75,55,0.22)' : 'rgba(0,0,0,0.04)'; ctx.lineWidth = 1; ctx.stroke();
      const at = (u, w) => P(x + u, y + w);
      if (t === T.GRASS || t === T.FIELD) {
        const n = 3 + Math.floor(rnd() * 4);
        for (let k = 0; k < n; k++) { // little blades: dark stroke with a lit tip
          const q = at(0.1 + rnd() * 0.8, 0.1 + rnd() * 0.8), hgt = 3 + rnd() * 3;
          ctx.strokeStyle = 'rgba(28,85,22,0.45)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(q[0] - 2, q[1]); ctx.lineTo(q[0] - 1, q[1] - hgt); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0] + 1.5, q[1] - hgt * 0.8); ctx.stroke();
          ctx.fillStyle = 'rgba(200,240,140,0.35)'; ctx.fillRect(q[0] - 1.5, q[1] - hgt, 1.5, 1.5);
        }
        if (t === T.GRASS && rnd() < 0.08) { const q = at(0.2 + rnd() * 0.6, 0.2 + rnd() * 0.6); ctx.fillStyle = rnd() < 0.5 ? '#f7dc6f' : '#fdfefe'; for (let k = 0; k < 3; k++) ctx.fillRect(q[0] + k * 3 - 3, q[1] + (k % 2) * 2, 2, 2); }
      } else if (t === T.ROAD || t === T.LOT) {
        for (let k = 0; k < 10; k++) { const q = at(rnd(), rnd()); ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.12)'; ctx.fillRect(q[0], q[1], 1.5, 1.5); }
        if (rnd() < 0.12) { quad(x + 0.15, y + 0.2, x + 0.15 + 0.3 + rnd() * 0.4, y + 0.2 + 0.3 + rnd() * 0.4); ctx.fillStyle = 'rgba(0,0,0,0.09)'; ctx.fill(); } // tar patch
        if (rnd() < 0.1) { // crack
          let q = at(0.2 + rnd() * 0.6, 0.2 + rnd() * 0.6); ctx.strokeStyle = 'rgba(20,20,25,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(q[0], q[1]);
          for (let k = 0; k < 3; k++) { q = [q[0] + (rnd() - 0.5) * 16, q[1] + (rnd() - 0.3) * 8]; ctx.lineTo(q[0], q[1]); } ctx.stroke();
        }
        if (t === T.LOT && rnd() < 0.25) { const q = at(0.3 + rnd() * 0.4, 0.3 + rnd() * 0.4); ctx.fillStyle = 'rgba(20,20,30,0.18)'; ctx.beginPath(); ctx.ellipse(q[0], q[1], 7 + rnd() * 6, 3 + rnd() * 3, 0, 0, Math.PI * 2); ctx.fill(); } // oil stain
      } else if (t === T.PAVE) {
        ctx.strokeStyle = 'rgba(110,95,75,0.18)'; ctx.lineWidth = 1; // 2x2 paving slabs
        let q0 = at(0.5, 0), q1 = at(0.5, 1); ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]);
        q0 = at(0, 0.5); q1 = at(1, 0.5); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); ctx.stroke();
        if (rnd() < 0.3) { const u = rnd() < 0.5 ? 0 : 0.5, w = rnd() < 0.5 ? 0 : 0.5; quad(x + u, y + w, x + u + 0.5, y + w + 0.5); ctx.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.08)'; ctx.fill(); }
      } else if (t === T.DIRT) {
        for (let k = 0; k < 5; k++) { const q = at(rnd(), rnd()), r0 = 1 + rnd() * 1.8; ctx.fillStyle = rnd() < 0.5 ? 'rgba(90,60,30,0.3)' : 'rgba(255,235,200,0.35)'; ctx.beginPath(); ctx.ellipse(q[0], q[1], r0 * 1.4, r0, 0, 0, Math.PI * 2); ctx.fill(); }
        if (rnd() < 0.15) { const q = at(0.5, 0.5); ctx.fillStyle = 'rgba(110,70,35,0.15)'; ctx.beginPath(); ctx.ellipse(q[0], q[1], 14 + rnd() * 8, 6 + rnd() * 3, 0, 0, Math.PI * 2); ctx.fill(); } // worn patch
      }
    }

    // --- curbs: pavements and verges sit a step above the road ---
    const CURB = 5;
    const raised = (t) => t === T.PAVE || t === T.GRASS || t === T.FIELD || t === T.DIRT;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const t = W.tiles[y][x];
      if (!raised(t)) continue;
      const lowR = tileAt(x + 1, y), lowF = tileAt(x, y + 1), lowL = tileAt(x - 1, y), lowB = tileAt(x, y - 1);
      const low = (u) => u === T.ROAD || u === T.LOT;
      const curbCol = t === T.PAVE ? '#a69c8a' : t === T.DIRT ? '#9c7447' : '#4f8f3a';
      // the step face is visible when the road is on the viewer's side (+x or +y)
      if (low(lowR)) { const a = P(x + 1, y), b = P(x + 1, y + 1); ctx.fillStyle = G.shade(curbCol, 0.75); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(b[0], b[1] + CURB); ctx.lineTo(a[0], a[1] + CURB); ctx.fill(); }
      if (low(lowF)) { const a = P(x, y + 1), b = P(x + 1, y + 1); ctx.fillStyle = G.shade(curbCol, 0.95); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(b[0], b[1] + CURB); ctx.lineTo(a[0], a[1] + CURB); ctx.fill(); }
      // lit lip along every edge that drops to the road
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.2; ctx.beginPath();
      const edge = (x0, y0, x1, y1) => { const a = P(x0, y0), b = P(x1, y1); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); };
      if (low(lowR)) edge(x + 1, y, x + 1, y + 1);
      if (low(lowF)) edge(x, y + 1, x + 1, y + 1);
      if (low(lowL)) edge(x, y, x, y + 1);
      if (low(lowB)) edge(x, y, x + 1, y);
      ctx.stroke();
      // the raised edge on the far side throws a thin shadow onto the road
      ctx.fillStyle = 'rgba(0,0,0,' + (0.13 * LS.ao / 0.28).toFixed(3) + ')';
      if (LS.ao > 0 && low(lowL)) { quad(x - 0.09, y, x, y + 1); ctx.fill(); }
      if (LS.ao > 0 && low(lowB)) { quad(x, y - 0.09, x + 1, y); ctx.fill(); }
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
    // potholes: a dark pit with a lit far rim and muddy water
    W.potholes.forEach((ph) => {
      const q = P(ph.x, ph.y);
      ctx.fillStyle = '#6b5a45'; ctx.beginPath(); ctx.ellipse(q[0], q[1] + 1, ph.r * 50, ph.r * 25, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e1f23'; ctx.beginPath(); ctx.ellipse(q[0], q[1], ph.r * 46, ph.r * 23, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(90,140,190,0.55)'; ctx.beginPath(); ctx.ellipse(q[0] + 2, q[1] + 3, ph.r * 32, ph.r * 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(q[0] - ph.r * 8, q[1] + 2, ph.r * 9, ph.r * 2.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(q[0], q[1], ph.r * 46, ph.r * 23, 0, Math.PI, Math.PI * 2); ctx.stroke();
    });
    // door mats
    W.buildings.forEach((bd) => {
      if (!bd.door || bd.deco || bd.noInteract) return;
      const [dx, dy] = bd.door;
      ctx.fillStyle = 'rgba(255,215,0,0.35)';
      quad(dx + 0.15, dy + 0.15, dx + 0.85, dy + 0.85); ctx.fill();
    });

    // --- baked sun shadows + ambient occlusion, drawn in one layer so overlaps don't stack ---
    if (!(LS.sun > 0) && !(LS.ao > 0)) return; // Flat look: no shadows at all
    const sh = document.createElement('canvas'); sh.width = c.width; sh.height = c.height;
    const sx = sh.getContext('2d'); sx.setTransform(FS, 0, 0, FS, 0, 0);
    sx.fillStyle = '#141a30';
    const poly = (pts) => { sx.beginPath(); pts.forEach((p, i) => { const q = P(p[0], p[1]); i ? sx.lineTo(q[0], q[1]) : sx.moveTo(q[0], q[1]); }); sx.closePath(); sx.fill(); };
    if (LS.sun > 0) for (const [x0, y0, x1, y1, z0, z1] of shadowCasters()) {
      const pts = [];
      for (const zz of [z0, z1]) { const ox = G.SUN[0] * zz, oy = G.SUN[1] * zz; pts.push([x0 + ox, y0 + oy], [x1 + ox, y0 + oy], [x1 + ox, y1 + oy], [x0 + ox, y1 + oy]); }
      poly(hull(pts));
    }
    if ('filter' in ctx) ctx.filter = 'blur(' + (LS.sunBlur * FS) + 'px)';
    ctx.globalAlpha = LS.sun; ctx.setTransform(1, 0, 0, 1, 0, 0); if (LS.sun > 0) ctx.drawImage(sh, 0, 0);
    // ambient occlusion: a soft dark skirt hugging every wall base
    sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, sh.width, sh.height); sx.setTransform(FS, 0, 0, FS, 0, 0);
    W.buildings.forEach((bd) => poly([[bd.x - 0.22, bd.y - 0.22], [bd.x + bd.w + 0.22, bd.y - 0.22], [bd.x + bd.w + 0.22, bd.y + bd.h + 0.22], [bd.x - 0.22, bd.y + bd.h + 0.22]]));
    W.props.forEach((q) => { if (q.type === 'stall' || q.type === 'matatu') { const hx = q.type === 'matatu' ? 1.25 : 0.55, hy = q.type === 'matatu' ? 0.6 : 0.55; poly([[q.x - hx, q.y - hy], [q.x + hx, q.y - hy], [q.x + hx, q.y + hy], [q.x - hx, q.y + hy]]); } });
    if ('filter' in ctx) ctx.filter = 'blur(' + (LS.aoBlur * FS) + 'px)';
    ctx.globalAlpha = LS.ao; if (LS.ao > 0) ctx.drawImage(sh, 0, 0);
    ctx.globalAlpha = 1; if ('filter' in ctx) ctx.filter = 'none';
  };

  W.drawFloor = function (ctx) {
    const v = G.view;
    const s = G.w2s(0, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(W.floor, s[0] - OX * v.zoom, s[1] - OY * v.zoom, W.floor.logicalW * v.zoom, W.floor.logicalH * v.zoom);
  };

  // ---------- drawables ----------
  const I = M.id();
  function box(ctx, x, y, z, hx, hy, hz, col, o) { G.drawBox(ctx, I, [x, y, z], [hx, hy, hz], col, o); }
  W.box = box;

  const fillQ = (ctx, pts) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill(); };
  // band across a wall face between heights v0..v1 (0 = ground, 1 = roof line)
  const band = (ctx, q, v0, v1, col) => { ctx.fillStyle = col; fillQ(ctx, [G.quv(q, 0, v0), G.quv(q, 1, v0), G.quv(q, 1, v1), G.quv(q, 0, v1)]); };

  function windowsDecal(b, col, faceAxis) {
    return function (ctx, f, q) {
      const isFront = (faceAxis === 'x' && f === 0) || (faceAxis === 'y' && f === 2);
      if (!isFront) return;
      if (b.deco && b.id.startsWith('shack')) return;
      const floors = Math.max(1, Math.floor(b.ht / 1.3));
      const gold = b.id === 'agency';
      for (let k = 0; k < floors; k++) {
        const v0 = (k + 0.35) / floors * 0.95, v1 = v0 + 0.4 / floors, dv = v1 - v0;
        // frame, then recessed glass with a shadow under the lintel, then a sill and a sky reflection
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        fillQ(ctx, [G.quv(q, 0.25, v0 - dv * 0.08), G.quv(q, 0.75, v0 - dv * 0.08), G.quv(q, 0.75, v1 + dv * 0.08), G.quv(q, 0.25, v1 + dv * 0.08)]);
        ctx.fillStyle = gold ? 'rgba(255,215,0,0.75)' : 'rgb(46,72,108)';
        fillQ(ctx, [G.quv(q, 0.28, v0), G.quv(q, 0.72, v0), G.quv(q, 0.72, v1), G.quv(q, 0.28, v1)]);
        ctx.fillStyle = 'rgba(190,225,255,0.35)';
        fillQ(ctx, [G.quv(q, 0.36, v0 + dv * 0.15), G.quv(q, 0.46, v0 + dv * 0.15), G.quv(q, 0.58, v1 - dv * 0.35), G.quv(q, 0.48, v1 - dv * 0.35)]);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        fillQ(ctx, [G.quv(q, 0.22, v0 - dv * 0.16), G.quv(q, 0.78, v0 - dv * 0.16), G.quv(q, 0.78, v0 - dv * 0.08), G.quv(q, 0.22, v0 - dv * 0.08)]);
      }
    };
  }
  function doorDecal(b) {
    return function (ctx, f, q) {
      const want = b.face === 'x' ? 0 : 2;
      if (f !== want) return;
      const h = Math.min(1, 1.25 / b.ht);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      fillQ(ctx, [G.quv(q, 0.17, 0), G.quv(q, 0.83, 0), G.quv(q, 0.83, h * 1.07), G.quv(q, 0.17, h * 1.07)]);
      ctx.fillStyle = b.id === 'agency' ? '#d4a017' : '#5d4037';
      fillQ(ctx, [G.quv(q, 0.22, 0), G.quv(q, 0.78, 0), G.quv(q, 0.78, h), G.quv(q, 0.22, h)]);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; // inner shadow down the hinge side: the door sits back in the wall
      fillQ(ctx, [G.quv(q, 0.22, 0), G.quv(q, 0.3, 0), G.quv(q, 0.3, h), G.quv(q, 0.22, h)]);
      ctx.fillStyle = '#f1c40f';
      const kn = G.quv(q, 0.68, h * 0.45); ctx.fillRect(kn[0] - 1, kn[1] - 1, 2.5, 2.5);
    };
  }
  // every outer wall: darker plinth at the base, a lit cornice at the roof line; mabati shacks get ribs instead
  function wallDecal(b, inner) {
    const shack = b.id.startsWith('shack');
    return function (ctx, f, q) {
      if (f > 3) {
        if (f === 4 && shack) { // corrugated iron roof with a few rust streaks
          ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1; ctx.beginPath();
          for (let k = 1; k < 6; k++) { const a = G.quv(q, k / 6, 0), c = G.quv(q, k / 6, 1); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); }
          ctx.stroke();
          ctx.fillStyle = 'rgba(150,70,30,0.25)'; fillQ(ctx, [G.quv(q, 0.15, 0.2), G.quv(q, 0.3, 0.2), G.quv(q, 0.3, 0.75), G.quv(q, 0.15, 0.75)]);
        }
        return;
      }
      if (shack) {
        ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 1; ctx.beginPath();
        for (let k = 1; k < 5; k++) { const a = G.quv(q, k / 5, 0), c = G.quv(q, k / 5, 1); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); }
        ctx.stroke();
      } else {
        const pl = Math.min(0.3, 0.32 / b.ht), cn = Math.min(0.12, 0.12 / b.ht);
        band(ctx, q, 0, pl, 'rgba(30,25,20,0.22)');
        band(ctx, q, 1 - cn, 1, 'rgba(255,255,255,0.22)');
      }
      if (inner) inner(ctx, f, q);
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
    let inner = null;
    if (isDoor) inner = doorDecal(b);
    else if (c.edgeX || c.edgeY) inner = windowsDecal(b, b.wall, c.edgeY ? 'y' : 'x');
    const decal = wallDecal(b, inner);
    if (alpha < 1) ctx.globalAlpha = alpha;
    let wall = b.wall, roof = b.roof;
    if (b.hp != null && b.hp < 100) { const k = b.ruined ? 0.8 : (1 - b.hp / 100) * 0.6; wall = scorch(b.wall, k); roof = scorch(b.roof, k); }
    const cols = [wall, wall, wall, wall, roof, wall];
    const rimMask = (c.edgeX0 ? 2 : 0) | (c.edgeY0 ? 8 : 0); // rim light only on the building's outer back edges, not between columns
    box(ctx, c.i + 0.5, c.j + 0.5, b.ht / 2, 0.5, 0.5, b.ht / 2, cols, { decal, rimMask, bevel: c.edgeX || c.edgeY || c.edgeX0 || c.edgeY0 ? 1.2 : 0 });
    // parapet lip around flat roofs (shacks have sloped tin, so none)
    if (!b.id.startsWith('shack') && !b.ruined && b.id !== 'home') {
      const pc = G.hexShade(wall, 0.92), z = b.ht + 0.09, t = 0.07;
      if (c.edgeY0) box(ctx, c.i + 0.5, c.j + t, z, 0.5, t, 0.09, pc, { bevel: true, rimMask: 8 | (c.edgeX0 ? 2 : 0) });
      if (c.edgeX0) box(ctx, c.i + t, c.j + 0.5, z, t, 0.5, 0.09, pc, { bevel: true, rimMask: 2 | (c.edgeY0 ? 8 : 0) });
      if (c.edgeY) box(ctx, c.i + 0.5, c.j + 1 - t, z, 0.5, t, 0.09, pc, { bevel: true, rimMask: 0 });
      if (c.edgeX) box(ctx, c.i + 1 - t, c.j + 0.5, z, t, 0.5, 0.09, pc, { bevel: true, rimMask: 0 });
    }
    if (c.roofItem && !b.ruined) {
      const x = c.i + 0.5, y = c.j + 0.5, z = b.ht;
      if (c.roofItem === 'tank') { box(ctx, x, y, z + 0.06, 0.3, 0.3, 0.06, '#7f8c8d'); box(ctx, x, y, z + 0.42, 0.24, 0.24, 0.32, '#22262b', { edge: true, bevel: true }); }
      else { box(ctx, x, y, z + 0.16, 0.32, 0.22, 0.16, '#d0d3d4', { edge: true, bevel: true, decal: (cx, f, q) => { if (f === 0 || f === 2) { cx.fillStyle = 'rgba(0,0,0,0.35)'; const p = G.quv(q, 0.5, 0.5); cx.beginPath(); cx.ellipse(p[0], p[1], 3.5 * G.view.zoom, 3.5 * G.view.zoom, 0, 0, Math.PI * 2); cx.fill(); } } }); }
    }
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
        const sway = Math.sin(t * 1.3 + p.x * 0.7) * 0.025; // leaves breathe a little in the wind
        const clump = (c) => box(ctx, p.x + (c.dx + sway) * p.s, p.y + (c.dy - sway) * p.s, c.z * p.s, c.r * p.s, c.r * p.s, c.r * 0.6 * p.s, c.col, { edge: true, bevel: true });
        const cl = p.clumps || [];
        box(ctx, p.x, p.y, 0.6 * p.s, 0.12, 0.12, 0.6 * p.s, '#7b4f2c', { edge: true, decal: (cx, f, q) => { if (f < 4) { cx.fillStyle = 'rgba(0,0,0,0.2)'; fillQ(cx, [G.quv(q, 0.55, 0), G.quv(q, 0.7, 0), G.quv(q, 0.7, 1), G.quv(q, 0.55, 1)]); } } });
        cl.forEach((c) => { if (c.dx + c.dy < 0) clump(c); }); // clumps behind the crown first
        if (p.kind === 'acacia') {
          box(ctx, p.x, p.y, 1.35 * p.s, 0.95 * p.s, 0.95 * p.s, 0.16 * p.s, '#3f9b3a', { edge: true, bevel: true });
          box(ctx, p.x + 0.1 + sway, p.y - 0.1, 1.6 * p.s, 0.6 * p.s, 0.6 * p.s, 0.12 * p.s, '#4fb447', { edge: true, bevel: true });
        } else {
          box(ctx, p.x, p.y, 1.5 * p.s, 0.55 * p.s, 0.55 * p.s, 0.5 * p.s, '#2f8f3a', { edge: true, bevel: true });
          box(ctx, p.x + sway, p.y, 2.05 * p.s, 0.35 * p.s, 0.35 * p.s, 0.2 * p.s, '#3aa547', { edge: true, bevel: true });
        }
        cl.forEach((c) => { if (c.dx + c.dy >= 0) clump(c); });
        break;
      }
      case 'stall': {
        [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].forEach(([dx, dy]) => box(ctx, p.x + dx, p.y + dy, 0.6, 0.04, 0.04, 0.6, '#6d4c41'));
        box(ctx, p.x, p.y, 0.35, 0.42, 0.42, 0.35, '#a0522d', { edge: true });
        for (let k = 0; k < 4; k++) box(ctx, p.x - 0.22 + (k % 2) * 0.44, p.y - 0.2 + Math.floor(k / 2) * 0.4, 0.76, 0.09, 0.09, 0.07, p.goods);
        box(ctx, p.x, p.y, 1.25, 0.55, 0.55, 0.06, p.col, { edge: true, bevel: true });
        box(ctx, p.x, p.y + 0.53, 1.13, 0.55, 0.02, 0.06, G.hexShade(p.col, 0.8)); box(ctx, p.x + 0.53, p.y, 1.13, 0.02, 0.55, 0.06, G.hexShade(p.col, 0.8)); // canopy valance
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
        box(ctx, p.x - 0.1, p.y, 1.2 + bounce, 0.8, 0.4, 0.05, '#333', { bevel: true });
        if (!p.van) { box(ctx, p.x - 0.35, p.y + 0.05, 1.33 + bounce, 0.22, 0.18, 0.08, '#8e6e53', { edge: true }); box(ctx, p.x + 0.1, p.y - 0.12, 1.31 + bounce, 0.15, 0.15, 0.06, '#2e86c1', { edge: true }); } // luggage on the roof rack
        box(ctx, p.x + 1.11, p.y - 0.3, 0.5 + bounce, 0.01, 0.08, 0.06, '#fdf2b3'); box(ctx, p.x + 1.11, p.y + 0.3, 0.5 + bounce, 0.01, 0.08, 0.06, '#fdf2b3'); // headlights
        break;
      }
      case 'billboard': {
        box(ctx, p.x - 0.3, p.y, 0.9, 0.05, 0.05, 0.9, '#555'); box(ctx, p.x + 0.3, p.y, 0.9, 0.05, 0.05, 0.9, '#555');
        box(ctx, p.x, p.y, 2.15, 0.9, 0.06, 0.45, p.col, { edge: true, bevel: true, decal: (c, f, q) => { if (f === 2) G.faceText(c, q, p.text, { color: '#fff', size: 24 }); } });
        break;
      }
      case 'lamp': {
        box(ctx, p.x, p.y, 1.1, 0.04, 0.04, 1.1, '#5d6d7e');
        const night = G.S ? G.S.night || 0 : 0;
        box(ctx, p.x, p.y, 2.2, 0.12, 0.12, 0.08, night > 0.3 || (G.Lighting && G.Lighting.cur.glow.strength) ? '#fff4b0' : '#d5d8dc');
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
