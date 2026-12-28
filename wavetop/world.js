// Wavetop: the course, the land, the sea and the sky.
// Everything here is generated from numbers. No models or pictures are loaded.
const W = (() => {
  const T = THREE, V3 = T.Vector3, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  let seed = 20261;
  const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const R = (a, b) => a + rnd() * (b - a);

  /* ---------- the course: a closed loop, flown with the mountains on the left ---------- */
  const STEP = 6, track = [];
  {
    const rad = a => 830 + 165 * Math.sin(2 * a + .6) + 78 * Math.sin(3 * a + 2.1) + 16 * Math.sin(5 * a + 1);
    const fine = [];
    for (let i = 0; i <= 6000; i++) { const a = i / 6000 * TAU, r = rad(a); fine.push([Math.cos(a) * r, -Math.sin(a) * r]); }
    let len = 0; const acc = [0];
    for (let i = 1; i < fine.length; i++) { len += Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]); acc.push(len); }
    const n = Math.round(len / STEP);
    for (let i = 0, j = 0; i < n; i++) {
      const s = i / n * len; while (acc[j + 1] < s) j++;
      const t = (s - acc[j]) / (acc[j + 1] - acc[j]);
      track.push({ x: lerp(fine[j][0], fine[j + 1][0], t), z: lerp(fine[j][1], fine[j + 1][1], t) });
    }
    track.len = len; track.step = len / n;
    track.forEach((p, i) => { const a = track[(i + n - 1) % n], b = track[(i + 1) % n], l = Math.hypot(b.x - a.x, b.z - a.z); p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; });
    track.forEach((p, i) => { const a = track[(i + n - 3) % n], b = track[(i + 3) % n]; p.k = -(a.tx * b.tz - a.tz * b.tx) / (6 * track.step); }); // + is a left bend
  }
  const L = track.len;
  // Position, direction and bend at distance s along the lap.
  const at = (s, o = {}) => {
    const n = track.length, f = ((s % L) + L) % L / track.step, i = Math.floor(f) % n, t = f - Math.floor(f), a = track[i], b = track[(i + 1) % n];
    o.x = lerp(a.x, b.x, t); o.z = lerp(a.z, b.z, t); o.tx = lerp(a.tx, b.tx, t); o.tz = lerp(a.tz, b.tz, t); o.k = lerp(a.k, b.k, t); return o;
  };
  // World point at distance s, d to the right of the middle, y above the sea.
  const point = (s, d, y, v = new V3()) => { const p = at(s, point.o); return v.set(p.x - p.tz * d, y, p.z + p.tx * d); };
  point.o = {};

  /* ---------- mountains: steep pyramids, as in the picture ---------- */
  const DIP = 6, mts = [];
  const mt = (x, z, r, h, brown) => {
    const n = 5 + Math.floor(rnd() * 3), a0 = R(0, TAU), v = [];
    for (let i = 0; i < n; i++) { const a = a0 + (i + R(-.22, .22)) / n * TAU, q = r * R(.84, 1.16); v.push({ x: Math.cos(a) * q, z: Math.sin(a) * q, snow: R(.2, .46), tone: rnd() }); }
    return { x, z, r, h, v, brown, tone: rnd() };
  };
  const coneH = (m, x, z) => { // height of one pyramid at x, z (below 0 outside it)
    const dx = x - m.x, dz = z - m.z, n = m.v.length;
    for (let i = 0; i < n; i++) {
      const a = m.v[i], b = m.v[(i + 1) % n], det = a.x * b.z - a.z * b.x, p = (dx * b.z - dz * b.x) / det, q = (a.x * dz - a.z * dx) / det;
      if (p >= -1e-6 && q >= -1e-6) return m.h - (p + q) * (m.h + DIP);
    }
    return -999;
  };
  const heightAt = (x, z) => { let h = -99; for (const m of mts) { const dx = x - m.x, dz = z - m.z, r = m.r * 1.2; if (dx * dx + dz * dz < r * r) { const c = coneH(m, x, z); if (c > h) h = c; } } return h; };
  const clear = m => { // keep the flying corridor open
    const reach = m.r * 1.2 + 90;
    for (let i = 0; i < track.length; i += 2) {
      const p = track[i], dx = p.x - m.x, dz = p.z - m.z; if (dx * dx + dz * dz > reach * reach) continue;
      for (let d = -76; d <= 76; d += 19) if (coneH(m, p.x - p.tz * d, p.z + p.tx * d) > -1) return false;
    }
    return true;
  };
  const place = (s, d, r, h) => { const p = point(s, d, 0); for (let i = 0; i < 9; i++) { const m = mt(p.x, p.z, r, h); if (clear(m)) { mts.push(m); return; } r *= .93; h *= .93; } };
  {
    for (let s = 0; s < L;) { const r = R(120, 205); place(s, -(80 + r * .9 + R(0, 12)), r, r * R(1.7, 2.35)); s += r * R(.62, .9); }
    for (let s = 40; s < L; s += R(170, 250)) { const r = R(210, 300); place(s, -(150 + r + R(0, 90)), r, r * R(1.35, 1.75)); }
    for (const [a, b] of [[.27, .5], [.71, .86]]) for (let s = a * L; s < b * L;) {
      const r = R(105, 190); place(s, 84 + r * .9 + R(0, 18), r, r * R(1.4, 2)); place(s + R(20, 80), 210 + r * 1.5, r * 1.35, r * R(1.9, 2.5)); s += r * R(.65, .95);
    }
    for (const f of [.06, .115, .19, .235, .55, .6, .665, .9, .945]) { const r = R(45, 95); place(f * L, R(190, 330), r, r * R(1, 1.5)); }
  }
  const sunDir = new V3(.62, .47, -.63).normalize(), sunSeen = sunDir.clone(), sunLit = sunDir.clone(); // seen in the sky, and used for light and shadow
  const far = [];
  for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + R(-.05, .05), q = R(2050, 2700), r = R(230, 430); const h = r * R(.8, 1.5), off = Math.abs(((a - Math.atan2(sunDir.z, sunDir.x)) % TAU + TAU * 1.5) % TAU - Math.PI), k = .2 + .8 * clamp((off - .42) / .4, 0, 1); far.push(mt(Math.cos(a) * q, Math.sin(a) * q, r, h * k, true)); } // low hills where the sun sets

  /* ---------- small helpers for coloured geometry ---------- */
  const C = h => new T.Color(h);
  const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(new V3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new V3(sx, sy, sz));
  const merge = parts => { // [geometry, colour, matrix][] -> one geometry with vertex colours
    const P = [], N = [], K = [];
    for (const [g0, c, m] of parts) {
      const g = g0.index ? g0.toNonIndexed() : g0.clone(); if (m) g.applyMatrix4(m); g.computeVertexNormals(); const col = C(c);
      P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) K.push(col.r, col.g, col.b);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); return g;
  };
  // Flat-shaded paint. glow lifts the shaded side, so colours stay bright from every angle.
  const flat = ({ glow = .1, ...o } = {}) => {
    const m = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...o });
    m.onBeforeCompile = lift(glow); m.customProgramCacheKey = () => 'glow' + glow; return m;
  };
  const lift = glow => sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * ${glow.toFixed(3)};`); };
  const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };

  /* ---------- scene ---------- */
  const scene = new T.Scene(), SKY = { low: '#f4d6a8', mid: '#e3bda0', high: '#bb9da0', top: '#a08f9f' };
  scene.fog = new T.Fog(SKY.low, 700, 3600);
  const sun = new T.DirectionalLight('#fff1d8', 2.3), hemi = new T.HemisphereLight('#dfe9ff', '#6d8f5f', 1.75);
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -330, right: 330, top: 330, bottom: -330, near: 50, far: 1700 }); sun.shadow.bias = -.002; sun.shadow.normalBias = 2.2;
  scene.add(sun, sun.target, hemi);
  const on = {}; // things that switch with the graphics level
  const add = (key, ...o) => { (on[key] = on[key] || []).push(...o); scene.add(...o); return o[0]; };

  const skins = [], skin = (o, k, two) => { skins.push([o, o.material, () => typeof k === 'string' ? PBR.kind(k, two) : k]); return o; }; // plain paint below four blocks, PBR from four up

  // Land, version one: big flat faces.
  const greens = ['#3c8a31', '#46993a', '#357c2d', '#4fa843', '#2f7029'].map(C), snows = ['#e9ecf4', '#d3d8e4', '#c6ccda'].map(C), browns = ['#b3794f', '#a56c47', '#c08a5c'].map(C);
  const simple = (list) => {
    const P = [], K = [], tri = (c, ...v) => { for (const p of v) { P.push(...p); K.push(c.r, c.g, c.b); } };
    for (const m of list) m.v.forEach((a, i) => {
      const b = m.v[(i + 1) % m.v.length], pk = [m.x, m.h, m.z], y = t => m.h - t * (m.h + DIP);
      const A = [m.x + a.x, -DIP, m.z + a.z], B = [m.x + b.x, -DIP, m.z + b.z], pick = (l, t) => l[Math.floor(t * l.length)];
      if (m.brown) return tri(pick(browns, a.tone), pk, B, A);
      const sA = [m.x + a.x * a.snow, y(a.snow), m.z + a.z * a.snow], sB = [m.x + b.x * b.snow, y(b.snow), m.z + b.z * b.snow];
      tri(pick(snows, b.tone), pk, sB, sA); const g = pick(greens, a.tone); tri(g, sA, sB, A); tri(g, sB, B, A);
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); return g;
  };
  const landLow = add('landLow', new T.Mesh(simple(mts), flat())); landLow.castShadow = landLow.receiveShadow = true;
  add('landLow', new T.Mesh(simple(far), flat()));

  // Land, version two: the same peaks, carved by erosion noise (erosion.js). Built once, ahead of the first time it is shown.
  const buildHigh = () => {
    if (on.landHigh || !W.ren) return; const big = !matchMedia('(pointer: coarse)').matches;
    const near = Erosion.make(W.ren, mts, coneH, { span: 3700, grid: big ? 577 : 449, res: big ? 2048 : 1536, size: 92, deep: 27, baseN: 896 });
    const away = Erosion.make(W.ren, far, coneH, { span: 6600, grid: big ? 385 : 289, res: big ? 2048 : 1024, size: 230, deep: 62, brown: true, baseN: 640 });
    near.meshes.forEach(o => { o.castShadow = o.receiveShadow = true; skin(o, near.pbr); }); away.meshes.forEach(o => skin(o, away.pbr)); add('landHigh', ...near.meshes, ...away.meshes);
    const m = new T.Matrix4(); for (const t of on.treesHigh) { for (let i = 0; i < t.count; i++) { t.getMatrixAt(i, m); const e = m.elements, y = near.heightAt(e[12], e[14]), sl = Math.hypot(near.heightAt(e[12] + 5, e[14]) - near.heightAt(e[12] - 5, e[14]), near.heightAt(e[12], e[14] + 5) - near.heightAt(e[12], e[14] - 5)) / 10; e[13] = sl > 1.6 || mts.some(q => coneH(q, e[12], e[14]) > q.h * .47) ? -60 : Math.max(-1, y - 1 - sl * 1.1); // none on cliffs or up on the bare rock
      t.setMatrixAt(i, m); } } // stand the trees on the new ground
    on.treesHigh = on.treesHigh.flatMap(t => { // plant them in plots, so the ones behind you are not drawn
      const plots = new Map(), col = new T.Color(); for (let i = 0; i < t.count; i++) { t.getMatrixAt(i, m); const e = m.elements; if (e[13] < -50) continue; const k = Math.floor(e[12] / 420) + ',' + Math.floor(e[14] / 420); plots.has(k) || plots.set(k, []); plots.get(k).push(i); }
      scene.remove(t); const out = [...plots.values()].map(l => { const o = new T.InstancedMesh(t.geometry, t.material, l.length); l.forEach((i, j) => { t.getMatrixAt(i, m); o.setMatrixAt(j, m); t.getColorAt(i, col); o.setColorAt(j, col); }); o.castShadow = o.receiveShadow = true; o.visible = t.visible; o.computeBoundingSphere(); scene.add(o); return o; });
      const s = skins.findIndex(q => q[0] === t); if (s >= 0) { const [, a, b] = skins[s]; skins.splice(s, 1, ...out.map(o => [o, a, b])); } t.dispose(); return out;
    });
    on.landHigh.forEach(o => o.visible = level >= 3); dress();
  };

  /* ---------- shore: trees, houses, lighthouse ---------- */
  const shore = (s, side) => { for (let d = 62; d < 250; d += 2.5) { const p = point(s, d * side, 0); if (heightAt(p.x, p.z) > 1.5) return { d: d * side, p }; } return null; };
  const inst = (key, geo, list, mat = flat({ glow: .22 }), tint) => {
    const o = new T.InstancedMesh(geo, mat, list.length); list.forEach((e, i) => { o.setMatrixAt(i, e.m); if (tint) o.setColorAt(i, e.c); });
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return add(key, o);
  };
  const cone = (r, h, n) => new T.ConeGeometry(r, h, n), box = (x, y, z) => new T.BoxGeometry(x, y, z), cyl = (a, b, h, n) => new T.CylinderGeometry(a, b, h, n);
  const treeA = merge([[cyl(.7, .8, 4, 4), '#8c3b22', M(0, 1, 0)], [cone(3.7, 12, 4), '#2f7a37', M(0, 8.6, 0)]]);
  const treeB = merge([[cyl(.6, .9, 4, 5), '#6d3a24', M(0, 1, 0)], [cone(4.2, 7, 7), '#2a6b34', M(0, 5.4, 0)], [cone(3.3, 6, 7), '#35803b', M(.1, 9, 0, 0, .4)], [cone(2.2, 5.4, 7), '#4a9a48', M(0, 12.6, 0, 0, .8)]]);
  const towns = [[.012, .062], [.16, .2], [.335, .4], [.52, .56], [.64, .69], [.77, .82], [.93, .985]], inTown = f => towns.some(t => f > t[0] && f < t[1]);
  const treesLow = [], treesHigh = [], homes = [];
  const lookIn = s => { const p = at(s, {}); return Math.atan2(-p.tx, -p.tz); };
  for (let s = 0; s < L; s += 15) for (const side of [-1, 1]) {
    const f = s / L, e = shore(s, side); if (!e) continue;
    if (inTown(f)) { if (rnd() < .78) homes.push({ s, side, e }); }
    else if (rnd() < .6) { const q = R(.8, 1.35), p = point(s + R(-6, 6), e.d + side * R(0, 5), 0); treesLow.push({ m: M(p.x, Math.max(0, heightAt(p.x, p.z)) - 1.5, p.z, R(-.06, .06), R(0, 6), R(-.06, .06), q) }); }
  }
  for (let i = 0; i < 16000 && treesHigh.length < 3300; i++) {
    const s = R(0, L), side = rnd() < .62 ? -1 : 1, p = point(s, side * (80 + Math.pow(rnd(), 1.7) * 170), 0), h = heightAt(p.x, p.z);
    if (h < 3 || h > 120 || noise(p.x * .012, p.z * .012) < .4 || inTown(s / L) && h < 26) continue;
    treesHigh.push({ m: M(p.x, h * .93 - 7, p.z, R(-.05, .05), R(0, 6), R(-.05, .05), R(.85, 1.65)) });
  }
  inst('treesLow', treeA, treesLow);
  { // four kinds of tree, each with its own green
    const slim = merge([[cyl(.4, .7, 4, 5), '#5f3a26', M(0, 1, 0)], [cone(2.7, 6.5, 8), '#1f5a35', M(0, 5, 0)], [cone(2.3, 6, 8), '#27693d', M(.1, 8.4, 0, 0, .5)], [cone(1.8, 5.6, 8), '#317a45', M(0, 11.8, .1, 0, .9)], [cone(1.2, 5, 8), '#3f8c50', M(0, 15.2, 0, 0, 1.3)]]), ico = (x, y, z, q, c) => [new T.IcosahedronGeometry(q, 1), c, M(x, y, z, x, y, z, 1, .84, 1)], round = merge([[cyl(.5, .8, 7, 6), '#6a4a30', M(0, 2.4, 0)], ico(0, 8.4, 0, 3.7, '#4e8c36'), ico(2.3, 7, .8, 2.5, '#437d30'), ico(-2.1, 7.2, -.9, 2.7, '#5b9a3d'), ico(.4, 10.6, .5, 2.4, '#6aa845')]), wind = merge([[cyl(.35, .7, 9, 5), '#6a4330', M(.5, 3.6, 0, 0, 0, -.12)], [cone(3.6, 3, 7), '#2d6b3a', M(1.1, 7.4, 0, 0, 0, -.14)], [cone(3, 3, 7), '#377a42', M(1.5, 9.6, .2, 0, .5, -.14)], [cone(2.1, 3.4, 7), '#478d4c', M(1.9, 12, 0, 0, 1, -.14)]]);
    const all = treesLow.concat(treesHigh), kinds = [[], [], [], []], tr = (() => { let q = 5; return () => (q = q * 16807 % 2147483647) / 2147483647; })(); all.forEach(t => { const y = t.m.elements[13], u = tr(), k = u < .34 ? 0 : u < .68 ? 1 : u < .86 && y < 55 ? 2 : u < .86 ? 1 : 3, c = new T.Color().setHSL(.27 + tr() * .1, .3 + tr() * .3, .5 + tr() * .12); t.c = new T.Color(1, 1, 1).lerp(c, .5).multiplyScalar(1.25); kinds[k].push(t); });
    [treeB, slim, round, wind].forEach((g, i) => skin(inst('treesHigh', g, kinds[i], undefined, true), 'leaf'));
  }
  const wall = ['#d7331f', '#f0f1f3', '#e7b41f', '#2f55da', '#d7331f', '#f0f1f3'], roofC = ['#2a50d6', '#2a50d6', '#d7331f', '#e9ebee'];
  const bodies = [], slabs = [], gables = [], panes = [], quays = [], blocks = [];
  for (const { s, side, e } of homes) for (let row = 0; row < (rnd() < .55 ? 2 : 1); row++) {
    const w = R(7, 11), h = R(6, 11), dp = R(7, 9), d = e.d + side * (row ? 8 : -5), f = point(s, d - side * dp / 2, 0), p = point(s, d, 0), y = row ? Math.max(1, heightAt(f.x, f.z)) : 1.4, ry = lookIn(s) + R(-.12, .12), c = C(wall[Math.floor(rnd() * 6)]), rc = C(roofC[Math.floor(rnd() * 4)]);
    bodies.push({ m: M(p.x, y + h / 2, p.z, 0, ry, 0, dp, h, w), c }); slabs.push({ m: M(p.x, y + h + .8, p.z, 0, ry, 0, dp + 1.4, 1.7, w + 1.4), c: rc }); gables.push({ m: M(p.x, y + h - .1, p.z, 0, ry, 0, dp + 1.8, 5, w + 1.4), c: rc });
    if (!row) { quays.push({ m: M(p.x, 0, p.z, 0, ry, 0, dp + 5, 2.8, 15.6), c: C('#c9b18a') }); blocks.push({ s, side, in: Math.abs(d) - dp / 2, half: w / 2, top: h + 4 }); }
    for (const zz of [-.26, .26]) for (const yy of h > 8 ? [.3, .7] : [.5]) { const v = new V3(-side * (dp / 2 + .12), y + h * yy, zz * w).applyAxisAngle(new V3(0, 1, 0), ry); panes.push({ m: M(p.x + v.x, v.y, p.z + v.z, 0, ry, 0, .3, 2, 1.5) }); }
  }
    const white = g => { const n = g.attributes.position.count; g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return g; };
  const gable = (() => { const g = new T.BufferGeometry(), a = [-.5, 0, .5], b = [.5, 0, .5], c = [0, 1, .5], d = [-.5, 0, -.5], e = [.5, 0, -.5], f = [0, 1, -.5]; g.setAttribute('position', new T.Float32BufferAttribute([a, b, c, e, d, f, b, e, f, b, f, c, d, a, c, d, c, f].flat(), 3)); g.computeVertexNormals(); return g; })();
  // From four blocks up the houses get weathered paint, chimneys, doors, window frames, porches and jetties.
  const rn = (() => { let q = 99; return () => (q = q * 16807 % 2147483647) / 2147483647; })(), pickC = a => C(a[Math.floor(rn() * a.length)]), Rn = (a, b) => a + rn() * (b - a);
  const paints = ['#a92a1c', '#c23c22', '#f0e3c8', '#e6a436', '#4f8f78', '#3d74a3', '#f2ead9', '#cf6a3c'], slates = ['#3b4250', '#4a4f58', '#6b3d30', '#54483f', '#38505a'];
  const trims = [], doors = [], stacks = [], posts = [], decks = [], wings = [], wingRoofs = [];
  const steeples = [];
  bodies.forEach((b, i) => {
    const e = b.m.elements, dp = Math.hypot(e[0], e[1], e[2]), h = e[5], w = Math.hypot(e[8], e[9], e[10]), x = e[12], y = e[13] - h / 2, z = e[14], ry = Math.atan2(e[8], e[10]), near = Math.sign(homes.reduce((q, o) => { const p = o.p0 = o.p0 || point(o.s, o.e.d, 0), d = Math.hypot(p.x - x, p.z - z); return d < q[0] ? [d, o.side] : q; }, [1e9, 1])[1]);
    b.c2 = pickC(paints); slabs[i].c2 = gables[i].c2 = pickC(slates); const put = (l, dx, dy, dz, sx, sy, sz, c, r2 = 0) => { const v = new V3(dx, dy, dz).applyAxisAngle(new V3(0, 1, 0), ry); l.push({ m: M(x + v.x, y + v.y, z + v.z, 0, ry + r2, 0, sx, sy, sz), c: C(c) }); };
    const front = -near, cream = '#f3ece0';
    for (const q of [-1, 1]) for (const k of [-1, 1]) put(trims, q * dp / 2, h / 2, k * w / 2, .5, h, .5, cream); put(trims, 0, h - .1, 0, dp + .5, .5, w + .5, cream); put(trims, 0, .5, 0, dp + .6, 1, w + .6, '#8b8078');
    put(stacks, dp * .18, h + 3.6, w * Rn(-.3, .3), 1.3, 5, 1.3, '#8a4a3a'); put(stacks, dp * .18, h + 6.2, w * 0 + 0, .01, .01, .01, '#8a4a3a');
    put(doors, front * (dp / 2 + .1), 1.7, 0, .3, 3, 1.7, rn() < .5 ? '#2f4a44' : '#5b2f24'); put(trims, front * (dp / 2 + .06), 1.8, 0, .24, 3.5, 2.3, cream);
    if (rn() < .55) { const s = rn() < .5 ? -1 : 1, hw = Rn(3.4, 5), hh = h * Rn(.5, .68); put(wings, front * .4, hh / 2, s * (w / 2 + hw / 2 - .2), dp * .72, hh, hw, '#ffffff'); wings[wings.length - 1].c = b.c2; put(wingRoofs, front * .4, hh - .05, s * (w / 2 + hw / 2 - .2), dp * .72 + 1.2, 2.8, hw + 1, '#ffffff'); wingRoofs[wingRoofs.length - 1].c = slabs[i].c2; }
    if (y < 2 && rn() < .6) { const l = Rn(8, 13); put(decks, front * (dp / 2 + 1.8 + l / 2), .35, w * Rn(-.2, .2), l, .45, 2.8, '#a98f6c'); const v = decks[decks.length - 1].m.elements; for (const q of [-.42, 0, .42]) for (const k of [-1, 1]) { const o = new V3(q * l, 0, k * 1.3).applyAxisAngle(new V3(0, 1, 0), ry); posts.push({ m: M(v[12] + o.x, .2, v[14] + o.z, 0, 0, 0, .42, 5, .42), c: C('#6d5640') }); } }
  });
  panes.forEach(p => { const m = p.m.clone(), e = m.elements; m.scale(new V3(.7, 1.32, 1.42)); trims.push({ m, c: C('#f3ece0') }); });
  { // a white church in four of the towns
    for (const t of [towns[1], towns[2], towns[4], towns[6]]) { const s0 = (t[0] + t[1]) / 2 * L, e = shore(s0, -1); if (!e) continue; const p = point(s0, e.d - 13, 0), y = Math.max(2, Math.min(12, heightAt(p.x, p.z) - 6)), ry = lookIn(s0), g = merge([[box(9, 11, 15), '#efe8da', M(0, 5.5, 0)], [box(6, 18, 6), '#efe8da', M(0, 9, 8.5)], [box(6.8, .8, 6.8), '#d8cfbf', M(0, 18, 8.5)], [cone(4.7, 13, 4), '#3b4250', M(0, 24.6, 8.5, 0, Math.PI / 4)], [box(3, 5, 1), '#4a2f26', M(0, 2.5, 11.6)], [box(1.6, 3, .4), '#ffd98a', M(0, 13, 11.6)]]), o = new T.Mesh(g, flat({ glow: .2 })); const rf = new T.Mesh(gable, flat({ color: '#3b4250', glow: .2, vertexColors: false })); rf.scale.set(10.6, 5.6, 16); rf.position.y = 11; skin(o, 'gloss'); o.add(rf); o.position.set(p.x, y - 2, p.z); o.rotation.y = ry; o.castShadow = rf.castShadow = true; o.visible = false; add('detail', o); steeples.push(o); }
  }
  const bodyMesh = skin(inst('always', white(box(1, 1, 1)), bodies, flat({ glow: .3 }), true), 'boards'); skin(inst('always', white(box(1, 1, 1)), quays, flat({ glow: .2 }), true), 'stone'); inst('slabs', white(box(1, 1, 1)), slabs, flat({ glow: .3 }), true); const roofMesh = skin(inst('gables', white(gable), gables, flat({ glow: .3 }), true), 'tiles');
  panes.forEach(p => { const u = rn(); p.c = C(u < .22 ? '#1a1410' : u < .6 ? '#ffffff' : u < .85 ? '#e0b070' : '#b87a50'); }); skin(inst('panes', white(box(1, 1, 1)), panes, new T.MeshBasicMaterial({ color: '#ffd98a' }), true), 'glass').castShadow = false;
  for (const [l, k, g] of [[trims, 'gloss'], [doors, 'gloss'], [stacks, 'stone'], [posts, 'stone'], [decks, 'stone'], [wings, 'boards'], [wingRoofs, 'tiles', gable]]) if (l.length) skin(inst('detail', white(g || box(1, 1, 1)), l, flat({ glow: .2 }), true), k);
  const repaint = real => { for (const [o, l] of [[bodyMesh, bodies], [roofMesh, gables]]) { l.forEach((e, i) => o.setColorAt(i, real ? e.c2 : e.c)); o.instanceColor.needsUpdate = true; } };
  const paneDark = inst('panesDark', white(box(1, 1, 1)), panes, flat({ color: '#38517c' })); paneDark.castShadow = false;
  {
    const e = shore(.107 * L, -1) || { d: -84 }, p = point(.107 * L, e.d + 10, 0), parts = [[cyl(9, 12, 7, 7), '#8d7b6c', M(0, 1, 0)]];
    for (let i = 0; i < 6; i++) parts.push([cyl(3.4 - i * .28, 3.7 - i * .28, 6, 8), i % 2 ? '#f0f1f3' : '#d7331f', M(0, 7 + i * 6, 0)]);
    parts.push([cyl(3.4, 3.4, .8, 8), '#26304a', M(0, 40.4, 0)], [cyl(1.6, 1.6, 3.4, 8), '#ffe08a', M(0, 42.4, 0)], [cone(2.6, 3, 8), '#d7331f', M(0, 45.6, 0)]);
    const o = new T.Mesh(merge(parts), flat({ glow: .35 })); skin(o, 'gloss'); o.position.set(p.x, 0, p.z); o.castShadow = true; scene.add(o);
  }

  /* ---------- race gates: yellow poles, long red bar ---------- */
  const GATE = { half: 25, bar: 29, pole: 42 }, gates = [];
  {
    const side = [0, 30, -28, -40, 18, 38, -20, -42, 12, 40, -30, 10], g = side.length;
    const geo = merge([[cyl(1.35, 1.5, GATE.pole + 6, 6), '#e6b41c', M(-GATE.half, GATE.pole / 2 - 3, 0)], [cyl(1.35, 1.5, GATE.pole + 6, 6), '#e6b41c', M(GATE.half, GATE.pole / 2 - 3, 0)], [box(GATE.half * 2 + 30, 1.9, 1.5), '#d92c1c', M(0, GATE.bar, 0)]]);
    const wires = [], w = new T.BufferGeometry(); for (const q of [-1, 1]) wires.push(q * GATE.half, GATE.pole, 0, q * (GATE.half + 15), GATE.bar, 0, q * GATE.half, GATE.pole, 0, q * (GATE.half - 16), GATE.bar, 0); w.setAttribute('position', new T.Float32BufferAttribute(wires, 3));
    const start = []; for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) start.push([box(2.5, 2.5, .8), (i + j) % 2 ? '#1d2230' : '#f4f5f7', M(-23.75 + i * 2.5, GATE.bar + 2.4 + j * 2.5, 0)]);
    const startGeo = merge(start), mat = flat({ glow: .45 }), bulbs = [];
    side.forEach((d, i) => {
      const s = (i / g) * L, o = new T.Group(), p = at(s, {}), v = point(s, d, 0); o.position.copy(v); o.rotation.y = Math.atan2(-p.tx, -p.tz);
      const m = skin(new T.Mesh(geo, mat), 'steel'); m.castShadow = true; o.add(m, new T.LineSegments(w, new T.LineBasicMaterial({ color: '#4b4038', fog: true })));
      if (!i) o.add(new T.Mesh(startGeo, mat));
      scene.add(o); gates.push({ s, d, o });
      for (let k = -5; k <= 5; k++) bulbs.push({ m: M(k * 7.6, GATE.bar - 1.5, .2).premultiply(M(v.x, 0, v.z, 0, o.rotation.y)) });
    });
    const b = inst('lights', white(new T.IcosahedronGeometry(.85, 0)), bulbs, new T.MeshBasicMaterial({ color: '#fff0b8' })); b.castShadow = b.receiveShadow = false;
  }
  {
    const parts = [], H = GATE.half; for (const q of [-1, 1]) { parts.push([cyl(3.6, 4.4, 3.2, 12), '#d92c1c', M(q * H, .6, 0)], [cyl(3.7, 3.7, .7, 12), '#f4f0e6', M(q * H, 1.5, 0)], [cyl(1.9, 1.9, 1.2, 10), '#d92c1c', M(q * H, GATE.pole + 3, 0)], [cone(1.9, 3.4, 10), '#f4f0e6', M(q * H, GATE.pole + 5.2, 0)]); for (let k = 0; k < 4; k++) parts.push([cyl(1.62, 1.62, 3, 8), '#f4f0e6', M(q * H, 9 + k * 9, 0)]); }
    for (let k = -4; k <= 4; k++) for (const q of [-1, 1]) parts.push([box(2.6, .7, .5), '#ffcb1f', M(k * 5 + .0, GATE.bar + 3.1 + q * .75, .3, 0, 0, q * -.62)]);
    parts.push([box(H * 2 - 3, 4.2, .4), '#1d2a44', M(0, GATE.bar + 3.1, 0)]); const geo = merge(parts), mat = flat({ glow: .35 });
    gates.forEach((g, i) => { const m = skin(new T.Mesh(i ? geo : merge(parts.slice(0, 16)), mat), 'steel'); m.castShadow = true; g.extra = m; m.visible = false; g.o.add(m); add('gateBits', m); g.o.add(m); });
  }
  const glowGate = (() => { // soft light in the opening of the next gate
    const u = { k: { value: 1 }, t: { value: 0 }, c: { value: C('#ffd048') } }, m = new T.Mesh(new T.PlaneGeometry(GATE.half * 2 - 3, GATE.bar), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: u, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float k,t;uniform vec3 c;void main(){vec2 e=min(u,1.-u)*vec2(47.,29.);float edge=exp(-min(e.x,e.y)*.55),wave=.5+.5*sin(u.y*16.-t*5.);gl_FragColor=vec4(c*(edge*.9+.012+.02*wave)*k,1.);}' })); m.renderOrder = 3; m.visible = false; scene.add(m); return { m, u }; })();
  // Small lit buoys mark the way from gate to gate.
  const buoys = []; {
    const n = gates.length; gates.forEach((g, i) => { const h = gates[(i + 1) % n], len = ((h.s - g.s) % L + L) % L, m = Math.round(len / 92); for (let k = 1; k < m; k++) { const u = k / m, d = lerp(g.d, h.d, u * u * (3 - 2 * u)); for (const q of [-1, 1]) buoys.push({ s: g.s + len * u, d: clamp(d + q * 27, -72, 72), q }); } });
    const geo = merge([[cyl(1.5, 1.9, 1.8, 10), '#ff6a1f', M(0, .3, 0)], [cyl(.75, 1.4, 2.2, 10), '#ff6a1f', M(0, 2.2, 0)], [cyl(1.02, 1.2, .7, 10), '#f7f2e8', M(0, 2, 0)]]), top = new T.IcosahedronGeometry(.75, 1);
    buoys.forEach(b => { const p = point(b.s, b.d, 0); b.x = p.x; b.z = p.z; b.ph = rn() * 6; }); const list = buoys.map(b => ({ m: M(b.x, 0, b.z) })); buoys.body = skin(inst('buoys', geo, list), 'gloss'); buoys.top = inst('buoys', white(top.index ? top.toNonIndexed() : top), list, new T.MeshBasicMaterial({ color: '#fff' })); buoys.top.castShadow = false; buoys.forEach((b, i) => buoys.top.setColorAt(i, new T.Color(b.q < 0 ? '#ff5a3c' : '#5dffb0').multiplyScalar(1.7)));
  }
  const marker = new T.Mesh(merge([[cone(3.2, 6, 4), '#ffd21f', M(0, 0, 0, Math.PI, .785)]]), new T.MeshBasicMaterial({ vertexColors: true })); scene.add(marker);

  /* ---------- rock arch, boats ---------- */
  const arch = { s: .455 * L, r: 66, t: 13 };
  {
    const g = new T.TorusGeometry(arch.r, arch.t, 9, 30, Math.PI).toNonIndexed(), a = g.attributes.position, K = [], c = C('#a9774f'), c2 = C('#8c5f40'), gr = C('#4b9a3f');
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), n = noise(x * .06 + 9, y * .06 + z * .05), n2 = noise(x * .21 + 3, y * .21 + z * .17), q = 1 + (n - .35) * .17 + (n2 - .5) * .045; a.setXYZ(i, x * q, y * q, z * (1.1 + n)); }
    g.computeVertexNormals(); for (let i = 0; i < a.count; i += 3) { const up = g.attributes.normal.getY(i), k = up > .72 ? gr : i / 3 % 2 ? c : c2; for (let j = 0; j < 3; j++) K.push(k.r, k.g, k.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(K, 3));
    const foot = q => [new T.DodecahedronGeometry(22, 0), '#99694a', M(q * arch.r, -6, 0, .3 * q, q, .2)];
    const o = new T.Mesh(g, flat()), f = new T.Mesh(merge([foot(-1), foot(1)]), flat()), p = at(arch.s, {}); skin(o, 'rock'); skin(f, 'rock'); o.add(f); o.position.set(p.x, -4, p.z); o.rotation.y = Math.atan2(-p.tx, -p.tz); o.castShadow = f.castShadow = true; scene.add(o);
  }
  { // green things on the arch: small trees on top, ivy hanging down
    const vines = [], p = at(arch.s, {}), o = new T.Group(); for (let i = 0; i < 46; i++) { const a = .45 + rn() * 2.25, R0 = arch.r - arch.t * .8, l = 5 + rn() * 13, z = (rn() - .5) * 24; vines.push([cone(.7 + rn() * .9, l, 5), rn() < .5 ? '#3f7d2c' : '#2f6a2a', M(Math.cos(a) * R0, Math.sin(a) * R0 - l * .42, z, Math.PI, rn(), 0)]); } for (let i = 0; i < 15; i++) { const a = .75 + rn() * 1.65, R0 = arch.r + arch.t * .92, q = .7 + rn() * .7; vines.push([cone(3.4 * q, 9 * q, 7), rn() < .5 ? '#2a6b34' : '#4a9a48', M(Math.cos(a) * R0, Math.sin(a) * R0 + 3.4 * q, (rn() - .5) * 12)], [cone(2.5 * q, 7 * q, 7), '#3f8c44', M(Math.cos(a) * R0, Math.sin(a) * R0 + 7.6 * q, (rn() - .5) * 1 + 0)]); }
    const v = skin(new T.Mesh(merge(vines), flat({ glow: .2 })), 'leaf'); v.castShadow = true; o.add(v); o.position.set(p.x, -4, p.z); o.rotation.y = Math.atan2(-p.tx, -p.tz); add('detail', o);
  }
  const boats = [];
  {
    const geo = c => { const sail = (x0, x1, h, y) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, y, x0, 0, y, x1, 0, y + h, x0, 0, y, x1, 0, y, x0, 0, y + h, x0], 3)); return g; }; return merge([[box(4.4, 3, 12), '#f0f1f3', M(0, .6, 0)], [cone(2.2, 5, 4), '#f0f1f3', M(0, .6, -8, -Math.PI / 2, 0, 0)], [box(4.6, .8, 12.2), c, M(0, 1.7, 0)], [cyl(.25, .3, 19, 5), '#7a4a2c', M(0, 10, -1)], [sail(-.6, 6.4, 15, 3.6), '#ffffff'], [sail(-1.6, -7.6, 12, 3.6), c]]); };
    const gs = ['#d7331f', '#2f55da', '#e7b41f'].map(geo), mat = flat({ glow: .4, side: T.DoubleSide });
    [[.045, 34], [.13, -46], [.2, 8], [.215, 62], [.29, -8], [.375, 46], [.54, -14], [.565, 58], [.63, 0], [.705, -56], [.79, 34], [.87, -4], [.88, 66], [.955, -34]].forEach(([f, d], i) => {
      const s = f * L, o = skin(new T.Mesh(gs[i % 3], mat), 'gloss', true); point(s, d, 0, o.position); o.rotation.y = R(0, TAU); o.castShadow = true; scene.add(o); boats.push({ s, d, o, ph: R(0, 6) });
    });
  }

  // Foam rings where buoys, boats and gate feet sit in the water.
  const rings = []; let ringM; {
    buoys.forEach(b => rings.push({ x: b.x, z: b.z, r: 4.6, s: b.s })); boats.forEach(b => rings.push({ x: b.o.position.x, z: b.o.position.z, r: 11, s: b.s, boat: b })); gates.forEach(g => { for (const q of [-1, 1]) { const p = point(g.s, g.d + q * GATE.half, 0); rings.push({ x: p.x, z: p.z, r: 9.5, s: g.s }); } });
    const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -10, uniforms: { t: Waves.U.t, fo: { value: Waves.foam } }, vertexShader: 'varying vec2 q,g;void main(){q=position.xz;vec4 p=instanceMatrix*vec4(position,1.);g=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying vec2 q,g;uniform float t;uniform sampler2D fo;void main(){float r=length(q),n=texture2D(fo,g/13.+t*.02).g,l=texture2D(fo,g/8.-t*.03).r;r+=(n-.45)*.34;float a=smoothstep(.2,.4,r)*(1.-smoothstep(.42,.6,r))+.5*smoothstep(.62,.72,r+.06*sin(t*1.7))*(1.-smoothstep(.74,.95,r));gl_FragColor=vec4(1.,.96,.94,a*smoothstep(.05,.55,l+n*.7)*.85);\n#include <colorspace_fragment>\n}' });
    ringM = add('buoys', new T.InstancedMesh(new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2), mat, rings.length)); ringM.frustumCulled = false; ringM.renderOrder = 1; rings.forEach((e, i) => ringM.setMatrixAt(i, M(e.x, .2, e.z, 0, 0, 0, e.r, 1, e.r)));
  }

  /* ---------- clouds ---------- */
  {
    const a = [], b = [], puff = new T.IcosahedronGeometry(1, 1), geo = white(puff.index ? puff.toNonIndexed() : puff);
    for (let i = 0; i < 74; i++) {
      const q = Math.sqrt(rnd()) * 1900, t = R(0, TAU), x = Math.cos(t) * q, z = Math.sin(t) * q, y = R(230, 520), r = R(22, 58);
      a.push({ m: M(x, y, z, 0, R(0, 6), 0, r * 1.5, r * .55, r) });
      for (let k = 0; k < 7; k++) { const u = (k - 3) / 3, e = r * (1 - Math.abs(u) * .55) * R(.6, .95); b.push({ m: M(x + u * r * 1.9 + R(-4, 4), y + e * .34 + R(-3, 3), z + R(-.5, .5) * r, 0, R(0, 6), 0, e * 1.15, e * .8, e) }); }
    }
    inst('cloudsLow', geo, a, flat({ color: '#9fb2c6', glow: .62 })).castShadow = false;
    const o = inst('cloudsHigh', geo, b, new T.MeshLambertMaterial({ vertexColors: true, color: '#fff3ea', emissive: '#8a5a63', emissiveIntensity: .42 })); o.castShadow = o.receiveShadow = false;
  }

  /* ---------- sky ---------- */
  const NOISE = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
  const skyU = { low: { value: C(SKY.low) }, mid: { value: C(SKY.mid) }, high: { value: C(SKY.high) }, top: { value: C(SKY.top) }, rich: { value: 0 }, sunD: { value: sunSeen }, t: { value: 0 }, airT: { value: Air.sky } };
  const sky = new T.Mesh(new T.SphereGeometry(4600, 32, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 low,mid,high,top,sunD;uniform float rich,t;${NOISE}${Air.SKY}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);
      vec3 c=mix(low,mid,smoothstep(0.,.2,y));c=mix(c,high,smoothstep(.14,.5,y));c=mix(c,top,smoothstep(.45,1.,y));
      vec2 q=v.xz/(y+.16);float n=fbm(q*vec2(.9,1.7)+t*.004),band=smoothstep(.42,.75,n)*smoothstep(.02,.16,y);
      c=mix(c,vec3(.86,.5,.42),band*.34);c=mix(c,vec3(1.,.86,.68),smoothstep(.55,.8,fbm(q*2.1+3.))*.28*smoothstep(.05,.2,y));
      if(rich>0.){vec3 r=airSky(v);float s=max(dot(v,sunD),0.);
        // High thin cloud: it takes the warm light near the sun and the cool sky light away from it.
        float f=fbm(q*vec2(1.2,2.6)+t*.006),e=smoothstep(.47,.74,f)*smoothstep(.015,.14,y),thick=smoothstep(.55,.85,f);
        vec3 lit=mix(airSky(vec3(v.x,.1,v.z))*1.05,vec3(1.,.72,.46),.25+.6*pow(s,3.));lit=mix(lit,r*.55,thick*.35);r=mix(r,lit,e*.62);
        r+=vec3(1.,.62,.3)*(pow(s,420.)*.55+pow(s,60.)*.14);r+=vec3(1.,.82,.55)*smoothstep(.99955,.99972,s)*6.;c=mix(c,r,rich);}
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  })); sky.frustumCulled = false; sky.renderOrder = -5; scene.add(sky);

  /* ---------- sea ---------- */
  const seaLow = add('seaLow', new T.Mesh(new T.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#62b8e2' })));
  const dashes = add('dashes', new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#8fd0ef' }), 230)); dashes.frustumCulled = false;
  const dash = Array.from({ length: 230 }, () => ({ x: R(-430, 430), z: R(-430, 430), l: R(7, 22), w: R(.5, 1.1) }));
  let shoreD; // distance to land, kept for the sums in game.js
  const calm = (x, z) => { const N = 512, S = 3000, i = clamp(Math.floor((x / S + .5) * N), 0, N - 1), j = clamp(Math.floor((z / S + .5) * N), 0, N - 1), l = clamp(1 + shoreD[j * N + i] * 4 / 255, 0, 1), u = clamp((l - .02) / .78, 0, 1); return 1 - .87 * u * u * (3 - 2 * u); };
  const shoreTex = (() => { // how far each spot of sea is from land, for shallows and foam
    const N = 512, S = 3000, a = new Uint8Array(N * N * 4).fill(0), D = new Float32Array(N * N).fill(-999);
    for (const m of mts) { const r = m.r * 1.2 + 70, i0 = clamp(Math.floor((m.x - r + S / 2) / S * N), 0, N - 1), i1 = clamp(Math.ceil((m.x + r + S / 2) / S * N), 0, N - 1), j0 = clamp(Math.floor((m.z - r + S / 2) / S * N), 0, N - 1), j1 = clamp(Math.ceil((m.z + r + S / 2) / S * N), 0, N - 1), k = m.r / m.h; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const h = coneH(m, (i + .5) / N * S - S / 2, (j + .5) / N * S - S / 2) * k; if (h > D[j * N + i]) D[j * N + i] = h; } }
    for (let n = 0; n < 3; n++) { const q = 3, E = new Float32Array(N * N), run = (A, B, st, ln) => { for (let l = 0; l < N; l++) { let t = 0; const o = l * ln; for (let i = -q; i <= q; i++) t += Math.max(-70, A[o + clamp(i, 0, N - 1) * st]); for (let i = 0; i < N; i++) { B[o + i * st] = t / (2 * q + 1); t += Math.max(-70, A[o + Math.min(N - 1, i + q + 1) * st]) - Math.max(-70, A[o + Math.max(0, i - q) * st]); } } }; run(D, E, 1, N); run(E, D, N, 1); }
    for (let i = 0; i < N * N; i++) { a[i * 4] = clamp(255 + D[i] * 4, 0, 255); a[i * 4 + 3] = 255; }
    shoreD = D; const t = new T.DataTexture(a, N, N); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; t.span = S; return t;
  })();
  const ripple = (() => { // one tile of ripples, stored as slopes
    const N = 256, a = new Uint8Array(N * N * 4), w = []; for (let i = 0; i < 34; i++) { const fx = Math.round(R(-11, 11)), fy = Math.round(R(-11, 11)) || 1, f = Math.hypot(fx, fy); w.push([fx, fy, R(0, TAU), 1 / Math.pow(f, .75)]); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let x = 0, y = 0; for (const [fx, fy, p, q] of w) { const c = Math.cos((fx * i + fy * j) / N * TAU + p) * q; x += c * fx; y += c * fy; } a.set([clamp(128 + x * 5, 0, 255), clamp(128 + y * 5, 0, 255), 255, 255], (j * N + i) * 4); }
    const t = new T.DataTexture(a, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  })();
  const seaU = { t: { value: 0 }, rip: { value: ripple }, sh: { value: shoreTex }, span: { value: shoreTex.span }, sunD: { value: sunSeen }, airT: { value: Air.sky }, air: { value: 0 }, deep: { value: C('#2f93cf') }, shal: { value: C('#7fe6dc') }, skyA: { value: C(SKY.low) }, skyB: { value: C('#c9a9a6') }, fogC: { value: scene.fog.color }, fogN: { value: 700 }, fogF: { value: 3600 }, mir: { value: null }, mirM: { value: new T.Matrix4() }, mirOn: { value: 0 }, warm: { value: 0 } };
  const seaHigh = add('seaHigh', new T.Mesh(Waves.geo, Waves.sea(seaU))); seaHigh.frustumCulled = false; // waves.js
  const shadeSea = add('shade', new T.Mesh(Waves.geo, Waves.shade(new T.ShadowMaterial({ color: '#0b2c55', opacity: .27, depthWrite: false }), seaU))); shadeSea.frustumCulled = false; shadeSea.receiveShadow = true;

  /* ---------- graphics level, 0 to 6 ---------- */
  const NAMES = ['Simple and flat', 'Shadows and haze', 'Wave shader', 'Erosion noise and full forests', 'PBR materials, spray and lights', 'Atmospheric scattering', 'Clouds, mirror sea, motion blur and film colors'];
  let level = 0;
  const dress = () => { const real = level >= 4 && W.ren; for (const [o, plain, pbr] of skins) o.material = real ? pbr() : plain; scene.environment = real ? PBR.sky(W.ren, sky, level >= 5 ? '#4a5f8c' : '#3f93c4', level >= 5 ? 1 : 0) : null; };
  const setLevel = n => {
    level = clamp(n, 0, 6); if (level >= 3) buildHigh();
    const show = (k, v) => (on[k] || []).forEach(o => o.visible = v);
    sun.castShadow = level >= 1; show('shade', level >= 1);
    show('seaLow', level < 2); show('dashes', level < 2); show('seaHigh', level >= 2);
    show('landLow', level < 3); show('landHigh', level >= 3); show('treesLow', level < 3); show('treesHigh', level >= 3); show('slabs', level < 3); show('gables', level >= 3); show('panesDark', level === 3);
    show('panes', level >= 4); show('detail', level >= 4); repaint(level >= 4); show('lights', level >= 4); show('gateBits', level >= 4); show('buoys', level >= 4);
    const rich = level >= 5; skyU.rich.value = rich ? 1 : 0; show('cloudsLow', !rich); show('cloudsHigh', level === 5); // six blocks: clouds.js
    scene.fog.color.set(rich ? '#f0a070' : SKY.low); scene.fog.near = level ? rich ? 380 : 420 : 900; scene.fog.far = level ? 2900 : 4300; seaU.fogN.value = scene.fog.near; seaU.fogF.value = scene.fog.far;
    seaU.skyA.value.set(rich ? '#ff9a55' : '#d5eaf2'); seaU.skyB.value.set(rich ? '#a0507a' : '#8fc4e6'); seaU.deep.value.set(rich ? '#23659f' : '#2b95d6'); seaU.shal.value.set(rich ? '#69cfc9' : '#7fe6dc'); seaU.warm.value = rich ? 1 : 0;
    sun.color.set(rich ? '#ffbe7d' : '#fff1d8'); sun.intensity = rich ? 3.3 : level ? 2.7 : 2.3; hemi.color.set(rich ? '#c9b6ea' : '#dfe9ff'); hemi.groundColor.set(rich ? '#7a6a6c' : '#6d8f5f'); hemi.intensity = level >= 5 ? .55 : level >= 4 ? .5 : level ? 1.5 : 1.75;
    if (rich) { scene.fog.near = -1; sunSeen.copy(Air.sun); sunLit.copy(Air.light); sun.color.setRGB(1, .66, .38); sun.intensity = 4.1; hemi.color.set('#9db0ea'); hemi.groundColor.set('#7d6a6c'); hemi.intensity = 1.3; } else { sunSeen.copy(sunDir); sunLit.copy(sunDir); } seaU.air.value = rich ? 1 : 0;
    seaU.mirOn.value = level >= 6 ? 1 : 0; dress();
  };
  const mtx = new T.Matrix4(), q0 = new T.Quaternion(), vb = new V3(), qb = new T.Quaternion(), eb = new T.Euler(), one = new V3(1, 1, 1), sx = new V3(), sy = new V3(), sz = new V3();
  const update = (t, focus, reduced) => {
    skyU.t.value = seaU.t.value = t; sky.position.set(focus.x, 0, focus.z); seaLow.position.set(focus.x, 0, focus.z); Waves.follow(seaHigh, focus.x, focus.z); shadeSea.position.copy(seaHigh.position); shadeSea.position.y = .06; Waves.U.t.value = t; Waves.U.live.value = level >= 2 ? 1 : 0;
    if (level < 2) { dash.forEach((d, i) => { for (const k of ['x', 'z']) { const e = d[k] - focus[k]; if (e > 430) d[k] -= 860; else if (e < -430) d[k] += 860; } const f = clamp(1.25 - Math.hypot(d.x - focus.x, d.z - focus.z) / 380, 0, 1); mtx.compose(new V3(d.x, .3, d.z), q0, new V3(d.l * f, 1, d.w * f)); dashes.setMatrixAt(i, mtx); }); dashes.instanceMatrix.needsUpdate = true; }
    if (level >= 1) { const tx = 660 / 2048; sz.copy(sunLit); sx.set(0, 1, 0).cross(sz).normalize(); sy.copy(sz).cross(sx); const a = Math.round((focus.x * sx.x + focus.z * sx.z) / tx) * tx, b = Math.round((focus.x * sy.x + focus.z * sy.z) / tx) * tx, c = focus.x * sz.x + focus.z * sz.z; sun.target.position.copy(sx).multiplyScalar(a).addScaledVector(sy, b).addScaledVector(sz, c); sun.position.copy(sunLit).multiplyScalar(850).add(sun.target.position); }
    else sun.position.copy(sunDir).multiplyScalar(850), sun.target.position.set(0, 0, 0);
    if (level >= 2) for (const b of boats) { const p = b.o.position, y = b.o.rotation.y, h = (l, w) => Waves.height(p.x + Math.sin(y) * l + Math.cos(y) * w, p.z + Math.cos(y) * l - Math.sin(y) * w, t), f = h(-6, 0), a = h(6, 0); p.y = (f + a) / 2 - .15; b.o.rotation.order = 'YXZ'; b.o.rotation.x = Math.atan2(f - a, 12) * .9; b.o.rotation.z = Math.atan2(h(0, 3) - h(0, -3), 6) * .7; }
    if (level >= 4) { buoys.forEach((b, i) => { const dx = b.x - focus.x, dz = b.z - focus.z; if (dx * dx + dz * dz > 360000) return; const rel = ((b.s - W.s) % L + L) % L, k = rel > L - 700 ? 0 : clamp((rel - 12) / 26, 0, 1), y = k ? Waves.height(b.x, b.z, t) * calm(b.x, b.z) : -60; mtx.compose(vb.set(b.x, y, b.z), qb.setFromEuler(eb.set(Math.sin(t * 1.3 + b.ph) * .16, 0, Math.cos(t * 1.1 + b.ph) * .16)), one.setScalar(Math.max(k, .001))); buoys.body.setMatrixAt(i, mtx); mtx.compose(vb.set(b.x, y + 4 * k, b.z), qb, one); buoys.top.setMatrixAt(i, mtx); }); rings.forEach((e, i) => { const dx = e.x - focus.x, dz = e.z - focus.z; if (dx * dx + dz * dz > 250000) return; const h = (a, b) => Waves.height(e.x + a, e.z + b, t) * calm(e.x + a, e.z + b), y = h(0, 0); mtx.compose(vb.set(e.x, y + .22, e.z), qb.setFromEuler(eb.set((h(0, 4) - h(0, -4)) / -8 * -1 * -1, 0, (h(4, 0) - h(-4, 0)) / 8)), one.set(e.r, 1, e.r)); ringM.setMatrixAt(i, mtx); }); ringM.instanceMatrix.needsUpdate = buoys.body.instanceMatrix.needsUpdate = buoys.top.instanceMatrix.needsUpdate = true; }
    if (level < 2 && !reduced) for (const b of boats) { b.o.rotation.z = Math.sin(t * 1.1 + b.ph) * .07; b.o.position.y = Math.sin(t * .9 + b.ph) * .4; }
  };
  return { rings, calm, lift, scene, track, L, at, point, heightAt, coneH, mts, gates, GATE, arch, boats, blocks, marker, glowGate, buoys, buildHigh, ren: null, s: 0, setLevel, get level() { return level; }, NAMES, update, seaU, seaHigh, hidden: () => [seaHigh, shadeSea], sunDir, sunSeen, merge, M, C, flat, box, cyl, cone, clamp, lerp, TAU, NOISE };
})();
