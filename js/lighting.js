/* Mwananchi — lighting looks: Flat, Key light, Fill + rim, Glow + fog.
   One table of looks, the saved choice (localStorage "mwananchi_lighting"), and the hooks the
   renderer calls. engine.js shades box faces from G.setShading, world.js bakes the ground
   shadows from look().shadow, game.js/entities.js read the shadow strengths each frame and call
   drawFog/drawGlows for the Glow + fog look. Nothing here allocates per frame: glow sprites and
   fog gradients are made once and reused. */
(function () {
  'use strict';
  const G = window.G;
  const STORE_KEY = 'mwananchi_lighting';
  const DEFAULT = 'key';
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const SUN = norm([0.3, 0.6, 1.0]); // same sun as engine.js face shading and G.SUN cast shadows

  // Shared parameter names across Kunta games: ambient, key {color,intensity,dir}, fill, rim {color,intensity,width},
  // glow {strength}, fog {color,near,far,density}. charAmbient/charKey/charFill are the same terms for characters,
  // which have a wider shading range. shadow: baked ground shadow (sun) and wall occlusion (ao) alpha + blur,
  // per-frame cast/contact/cloud shadow strength (0..1 of the Key look), slab: brightness of the map's two earth sides.
  const LOOKS = [
    {
      id: 'flat', label: 'Flat',
      ambient: 0.86, key: { color: '#ffffff', intensity: 0, dir: SUN }, fill: 0,
      charAmbient: 0.86, charKey: 0, charFill: 0,
      rim: null, glow: { strength: 0 }, fog: null,
      bevel: false,
      shadow: { sun: 0, sunBlur: 0, ao: 0, aoBlur: 0, cast: 0, contact: 0, clouds: 0, slab: [0.8, 0.8] },
    },
    {
      id: 'key', label: 'Key light',
      ambient: 0.56, key: { color: '#fff8e8', intensity: 0.44, dir: SUN }, fill: 0,
      charAmbient: 0.48, charKey: 0.58, charFill: 0,
      rim: null, glow: { strength: 0 }, fog: null,
      bevel: true,
      shadow: { sun: 0.3, sunBlur: 2, ao: 0.28, aoBlur: 5, cast: 1, contact: 1, clouds: 1, slab: [0.86, 0.68] },
    },
    {
      id: 'rim', label: 'Fill + rim',
      ambient: 0.64, key: { color: '#fff8e8', intensity: 0.34, dir: SUN }, fill: 0.16,
      charAmbient: 0.58, charKey: 0.44, charFill: 0.2,
      // back light from behind-left of the screen, so the rim runs along the far edges of every block
      rim: { color: '#ffe7b0', intensity: 0.95, width: 1.5, dir: norm([-0.75, -0.35, 0.35]) },
      glow: { strength: 0 }, fog: null,
      bevel: true,
      shadow: { sun: 0.17, sunBlur: 4, ao: 0.17, aoBlur: 8, cast: 0.55, contact: 0.75, clouds: 0.6, slab: [0.9, 0.78] },
    },
    {
      id: 'glow', label: 'Glow + fog',
      ambient: 0.56, key: { color: '#fff8e8', intensity: 0.44, dir: SUN }, fill: 0,
      charAmbient: 0.48, charKey: 0.58, charFill: 0,
      rim: null, glow: { strength: 1 },
      // haze over the far (top) rows of the town: none in front of `near`, full `density` past `far`.
      // near/far are map depth in tiles (x + y, the far corner is 0, the near corner 64).
      fog: { color: '#d8e9f8', nightColor: '#1a1f45', near: 30, far: -6, density: 0.3 },
      bevel: true,
      shadow: { sun: 0.3, sunBlur: 2, ao: 0.28, aoBlur: 5, cast: 1, contact: 1, clouds: 1, slab: [0.86, 0.68] },
    },
  ];
  const byId = {};
  LOOKS.forEach((l) => { byId[l.id] = l; });

  // slow phones get the cheapest Glow + fog: smaller glow sprites and no glow on every spark
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  const loc = typeof location !== 'undefined' ? location : { search: '' };
  const lowEnd = !!((nav.deviceMemory && nav.deviceMemory <= 2) || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2) || /[?&]lowfx\b/.test(loc.search || ''));

  const L = (G.Lighting = { LOOKS, DEFAULT, STORE_KEY, lowEnd, cur: byId[DEFAULT] });

  function load() {
    let v = null;
    try { v = localStorage.getItem(STORE_KEY); } catch (e) { /* storage unavailable */ }
    return byId[v] ? v : DEFAULT;
  }
  L.getLighting = () => L.cur.id;
  L.look = () => L.cur;
  L.label = (id) => (byId[id] || L.cur).label;
  L.setLighting = function (id) {
    const look = byId[id] || byId[DEFAULT];
    L.cur = look;
    try { localStorage.setItem(STORE_KEY, look.id); } catch (e) { /* ignore */ }
    L.apply();
    return look.id;
  };
  L.cycle = function () {
    const i = LOOKS.indexOf(L.cur);
    return L.setLighting(LOOKS[(i + 1) % LOOKS.length].id);
  };

  // signature of everything baked into the ground canvas, so it is re-baked only when that changes
  L.floorSig = function (look) { const s = (look || L.cur).shadow; return [s.sun, s.sunBlur, s.ao, s.aoBlur, s.slab[0], s.slab[1]].join(','); };

  // the hook: push the current look into the renderer
  L.apply = function () {
    const c = L.cur;
    const rimStyles = [];
    if (c.rim) { const rgb = G.rgb(c.rim.color); for (let k = 0; k <= 10; k++) rimStyles.push('rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (c.rim.intensity * Math.min(1, k / 10 + 0.15)).toFixed(3) + ')'); }
    if (G.setShading) {
      G.setShading({
        amb: c.ambient, key: c.key.intensity, fill: c.fill,
        cAmb: c.charAmbient, cKey: c.charKey, cFill: c.charFill,
        bevel: c.bevel,
        rim: !!c.rim, rimDir: c.rim ? c.rim.dir : [0, 0, 1], rimStyles: c.rim ? rimStyles : null, rimWidth: c.rim ? c.rim.width : 1,
      });
    }
    if (typeof document !== 'undefined' && document.body) document.body.setAttribute('data-lighting', c.id);
    const W = G.World;
    if (W && W.floor && W.renderFloor && W.floorSig !== L.floorSig(c)) W.renderFloor();
  };

  // ---------- Glow + fog ----------
  const sprites = {};
  // a soft radial glow, drawn once per colour into a small canvas and reused every frame
  function sprite(hex) {
    if (sprites[hex]) return sprites[hex];
    const n = lowEnd ? 32 : 64, c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d'), rgb = G.rgb(hex), r = n / 2;
    const g = x.createRadialGradient(r, r, 0, r, r, r);
    const col = (a) => 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + a + ')';
    g.addColorStop(0, col(1)); g.addColorStop(0.25, col(0.55)); g.addColorStop(0.6, col(0.16)); g.addColorStop(1, col(0));
    x.fillStyle = g; x.fillRect(0, 0, n, n);
    return (sprites[hex] = c);
  }
  L.sprite = sprite;
  function glowAt(ctx, x, y, z, radius, hex, a) {
    if (a <= 0.01) return;
    const s = G.w2s(x, y, z), r = radius * G.view.zoom;
    ctx.globalAlpha = a > 1 ? 1 : a;
    ctx.drawImage(sprite(hex), s[0] - r, s[1] - r, r * 2, r * 2);
  }
  const PICKUP_GLOW = { coin: '#ffd54a', food: '#d4ffb8', chai: '#ffb060', book: '#8fd0ff', evidence: '#ffcc66' };
  let propsRef = null, lamps = [], vans = [];
  L.drawGlows = function (ctx, S, chars) {
    const st = L.cur.glow.strength;
    if (!st || !S) return;
    const W = G.World;
    if (W.props !== propsRef) { propsRef = W.props; lamps = W.props.filter((p) => p.type === 'lamp'); vans = W.props.filter((p) => p.type === 'matatu'); }
    const night = S.night || 0;
    const working = S.nation ? S.nation.roadQuality / 100 : 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < lamps.length; i++) { // street lamps (the broken ones stay dark, as in the night lighting)
      if ((i * 0.37) % 1 > working + 0.1) continue;
      glowAt(ctx, lamps[i].x, lamps[i].y, 2.2, 46, '#ffe9a0', st * (0.3 + 0.6 * night));
    }
    for (const v of vans) { glowAt(ctx, v.x + 1.11, v.y - 0.3, 0.5, 16, '#fff6c8', st * (0.35 + 0.5 * night)); glowAt(ctx, v.x + 1.11, v.y + 0.3, 0.5, 16, '#fff6c8', st * (0.35 + 0.5 * night)); }
    for (const k of S.pickups) if (!(k.life < 4 && Math.floor(k.life * 8) % 2)) glowAt(ctx, k.x, k.y, k.z + 0.1, 28, PICKUP_GLOW[k.kind] || '#ffffff', st * 0.7);
    if (chars) for (const c of chars) {
      if (c.dead) continue;
      const sc = (c.look && c.look.scale) || 1;
      if (c.flash > 0) glowAt(ctx, c.x, c.y, 1.1 * sc, 40 * sc, '#ffffff', st * 0.55); // hits flash bright
      if (c.type === 'arsonist') glowAt(ctx, c.x + Math.cos(c.yaw) * 0.32, c.y + Math.sin(c.yaw) * 0.32, 2.0 * sc, 34, '#ffa040', st * 0.7);
    }
    if (S.def) for (const b of S.def.bldgs) if (b.fire > 0 && !b.ruined && b.flames) for (let i = 0; i < 3; i++) glowAt(ctx, b.flames[i][0], b.flames[i][1], b.ht + 0.4, 70 + 60 * b.fire, '#ff8a20', st * 0.45);
    if (!lowEnd) { // sparks from hits and specials
      let n = 0;
      for (const p of G.FX.parts) { if (!p.glow) continue; if (++n > 40) break; glowAt(ctx, p.x, p.y, p.z, p.size * 2.6, p.col, st * 0.5 * Math.min(1, p.life / 0.3)); }
    }
    ctx.restore();
  };

  // haze toward the far rows: one vertical gradient in map pixels, cached per night step and drawn
  // with the camera transform, so it stays put on the map as the camera moves
  const fogCache = {};
  function fogGradient(ctx, f, nightStep) {
    const key = f.color + nightStep;
    if (fogCache[key]) return fogCache[key];
    const a = G.rgb(f.color), b = G.rgb(f.nightColor || f.color), t = nightStep / 10;
    const c = [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)).join(',');
    const g = ctx.createLinearGradient(0, f.far * 16, 0, f.near * 16);
    g.addColorStop(0, 'rgba(' + c + ',' + f.density + ')');
    g.addColorStop(0.55, 'rgba(' + c + ',' + (f.density * 0.4).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + c + ',0)');
    return (fogCache[key] = g);
  }
  L.drawFog = function (ctx, w, h, night) {
    const f = L.cur.fog;
    if (!f) return;
    const v = G.view, z = v.zoom;
    const x0 = (0 - v.cx) / z + v.ox, x1 = (w - v.cx) / z + v.ox, y0 = (0 - v.cy) / z + v.oy, y1 = Math.min((h - v.cy) / z + v.oy, f.near * 16);
    if (y1 <= y0) return;
    ctx.save();
    ctx.translate(v.cx - v.ox * z, v.cy - v.oy * z); ctx.scale(z, z);
    ctx.fillStyle = fogGradient(ctx, f, Math.round((night || 0) * 10));
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.restore();
  };

  L.cur = byId[load()];
  L.apply();
})();
