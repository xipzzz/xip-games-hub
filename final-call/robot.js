// Final Call: the giant robot. Its joints, its walk (each foot is planted and steps for real) and its poses.
const Robot = (() => {
  const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = T.MathUtils.clamp, UP = V(0, 1, 0);
  const root = new T.Group(), plates = {}, S = {}, kits = {}; let B = {}, REST = {}, meshes = [], mats = {}, eye, core, on, C, kit = null;
  // The robots you can fight. They share their joints and their moves, but each has its own body, stance and habits.
  const CFG = {
    night: { lib: 'robot', name: 'Night Shift', line: 'Sixty tonnes of armour. Watch its arm guns.', guns: true, home: 1.95, edge: 1.5, inner: 3.0, outer: 6.0, tip: [5, .22, .10], win: [2.4, 1.25, .38], pod: (s, i) => [s * (1.95 + (i % 4 - 1.5) * .40), 11.98 + (i % 2 - .5) * .38, 1.0] },
    shunter: { lib: 'shunter', name: 'Shunter 04', line: 'An old railway machine. It likes to throw goods vans.', home: 1.55, edge: 1.1, inner: 3.3, outer: 5.7, tip: [4, 1.1, .3], win: [3, 2.3, 1.4], pod: (s, i) => [s * (3.05 + (i % 3 - 1) * .42), 11.12 + (i % 2 - .5) * .42, 1.2],
      pose: { walk: { uLz: .16, fLx: -.42, uRz: -.16, fRx: -.42 }, guard: { uLx: -.35, uLz: .22, fLx: -1.05, uRx: -.35, uRz: -.22, fRx: -1.05 }, hold: { uLz: .10, uRz: -.10 }, thrown: { uLz: .12, uRz: -.12 } } } };
  const bind = n => { if (kit) kit.g.visible = false; kit = kits[n]; ({ B, REST, meshes, mats, eye, core } = kit); C = CFG[n]; kit.g.visible = true; }, use = n => { bind(n); reset(); };
  const PLATE = { podL: 950, podR: 950, chestL: 1000, chestR: 1000, guardL: 800, guardR: 800 };
  const groundY = x => Math.abs(x) < 4.5 ? -1.1 : 0;
  const build = (scene, n) => {
    if (!root.parent) scene.add(root); if (kits[n]) return; const now = kit && kit.n, g = new T.Group(), c = CFG[n]; root.add(g); B = {}; REST = {}; meshes = []; mats = {};
    const lib = Look.lib[c.lib], base = Look.solid(c.lib);
    for (const m of lib) if (!B[m.name]) { const b = new T.Group(); b.name = m.name; REST[m.name] = V(...m.piv); b.userData.par = m.par; B[m.name] = b; }
    for (const n in B) { const p = B[n].userData.par; (p ? B[p] : g).add(B[n]); B[n].position.copy(REST[n]); if (p) B[n].position.sub(REST[p]); }
    mats.eye = Look.glow('#ffb060', 5); mats.core = Look.glow('#ff7a20', 9); // the core is a ball of fire: hot veins that crawl over a darker shell
    mats.core.onBeforeCompile = q => { q.uniforms.uT = Look.U.time; q.vertexShader = 'varying vec3 vC,vF;\n' + q.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvC=position;vF=normalize(cross(vec3(0.,1.,.01),mvPosition.xyz));'); q.fragmentShader = 'uniform float uT;varying vec3 vC,vF;float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n' + q.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{vec3 p=vC*4.6+vec3(0.,-uT*.5,uT*.3);vec3 w=vec3(n3(p*.9),n3(p*.9+7.),n3(p*.9+13.))*1.7;float r=1.-abs(2.*n3(p+w)-1.),r2=1.-abs(2.*n3(p*2.3+w*1.6)-1.),v=pow(r,5.)*1.35+pow(r2,6.)*.55;diffuseColor.rgb*=mix(vec3(.34,.20,.12),vec3(1.5,1.9,2.6),clamp(v,0.,1.4));}'); }; mats.tip = Look.glow('#ff4a18', 4); mats.win = Look.glow('#ffcf90', 3);
    for (const m of lib) { let mt = m.mat === 'robot' || m.mat === c.lib ? null : m.mat === 'lens' ? mats.eye : mats[m.mat]; if (!mt) { const z = m.name; mt = base.clone(); mt.userData.zone = z; mats['z_' + z] = mt; } const o = new T.Mesh(m.geo, mt); o.castShadow = true; o.receiveShadow = true; o.userData.part = m.name; B[m.name].add(o); meshes.push(o); }
    kits[n] = { n, g, B, REST, meshes, mats, core: B.core, eye: B.eye }; wingKit(kits[n], c); g.visible = false; if (now) bind(now); else use(n);
  };
  // ---------- state ----------
  const J = {}, JT = {}, JV = {}, CH = ['tw', 'tp', 'tr', 'hy', 'hp', 'uLx', 'uLz', 'uLy', 'fLx', 'uRx', 'uRz', 'uRy', 'fRx', 'gL', 'gR', 'dr', 'sig', 'cr', 'hLx', 'hRx'];
  const POSE = {
    walk: { tw: 0, tp: .04, tr: 0, uLx: .10, uLz: .05, uLy: 0, fLx: -.30, uRx: .10, uRz: -.05, uRy: 0, fRx: -.30, gL: .1, gR: .1, dr: 0, sig: -.5, cr: 0, hLx: 0, hRx: 0 },
    guard: { tp: .10, uLx: -.30, uLz: .10, fLx: -.95, uRx: -.30, uRz: -.10, fRx: -.95, cr: .25, sig: -.2 },
    rockets: { tp: -.10, uLx: .35, uLz: .55, fLx: -.9, uRx: .35, uRz: -.55, fRx: -.9, cr: .55, sig: .35 },
    beam: { tp: .16, uLx: .45, uLz: .5, fLx: -.5, uRx: .45, uRz: -.5, fRx: -.5, cr: .75, sig: .35 },
    lift: { tp: -.12, uLx: -1.2, uLz: .9, fLx: -.9, uRx: -1.2, uRz: -.9, fRx: -.9, cr: -.1, sig: .35 },
    stomped: { tp: .30, uLx: .5, uLz: .9, fLx: -.5, uRx: .5, uRz: -.9, fRx: -.5, cr: 1.0, sig: .35 },
    reach: { tw: Math.PI, tp: .55, uLx: -.55, uLz: .02, fLx: -.35, uRx: -.55, uRz: -.02, fRx: -.35, gL: -.3, gR: -.3, cr: 1.1, sig: .35 },
    hold: { tw: 0, tp: -.16, uLx: -2.65, uLz: .30, fLx: -.42, uRx: -2.65, uRz: -.30, fRx: -.42, gL: .25, gR: .25, cr: .3, sig: .35 },
    thrown: { tw: 0, tp: .42, uLx: -1.15, uLz: -.10, fLx: -.12, uRx: -1.15, uRz: .10, fRx: -.12, gL: -.4, gR: -.4, cr: .7, sig: .2 },
    guns: { tp: .06, uLx: -.52, uLz: .02, fLx: -.92, uRx: -.52, uRz: -.02, fRx: -.92, cr: .5, sig: .35 },
    open: { tp: -.05, uLx: .25, uLz: .5, fLx: -.35, uRx: .25, uRz: -.5, fRx: -.35, dr: 1, cr: .55, sig: -.95 },
    stagger: { tp: -.34, tr: .16, uLx: -.5, uLz: 1.1, fLx: -.7, uRx: .3, uRz: -.9, fRx: -1.0, cr: .9, sig: -.95 },
    roar: { tp: -.30, uLx: .55, uLz: 1.05, fLx: -1.3, uRx: .55, uRz: -1.05, fRx: -1.3, gL: .5, gR: .5, cr: .4, sig: .35 },
    // flying: arms swept back, legs folded behind. On one knee: what happens when you cut a leg enough
    fly: { tp: .20, uLx: .62, uLz: .62, fLx: -.42, uRx: .62, uRz: -.62, fRx: -.42, cr: .2, sig: .35 },
    dive: { tp: .30, uLx: .95, uLz: .85, fLx: -.25, uRx: .95, uRz: -.85, fRx: -.25, cr: .3, sig: .35 },
    call: { tp: -.22, uLx: -1.0, uLz: 1.15, fLx: -.75, uRx: -1.0, uRz: -1.15, fRx: -.75, gL: .5, gR: .5, cr: .45, sig: .35 },
    kneel: { tp: .22, tr: .10, uLx: -.35, uLz: .35, fLx: -.45, uRx: .25, uRz: -.55, fRx: -.75, dr: 1, cr: 2.7, sig: -.95 },
    dying: { tp: .42, tr: -.10, uLx: .15, uLz: .2, fLx: -.2, uRx: -.2, uRz: -.1, fRx: -.3, dr: 1, cr: 1.5, sig: -1.2, hp: .5 }
  };
  const foot = () => ({ p: V(), a: V(), b: V(), t: 1, d: .8, h: 1.1, y: 0 });
  const reset = () => {
    Object.assign(S, { pos: V(2.7, 0, -74), vel: V(), yaw: 0, want: V(0, 0, -23), speed: 5.2, pose: 'walk', stiff: 26, damp: 7.2, aim: V(0, 1.6, 6), feet: [foot(), foot()], turn: 0, fall: 0, fv: 0, lamp: 'idle', flick: 1, dead: false, bob: 0, armless: false, busy: false, stepLen: 0, tt: 0, crouch: 0, gait: 0, go: 0, piv: null, down: false, bare: false, twist: 0, lift: 0, air: 0, wantAir: 0, high: 5.2 });
    for (const c of CH) { J[c] = JT[c] = C.pose?.walk[c] ?? POSE.walk[c] ?? 0; JV[c] = 0; }
    for (const [i, f] of S.feet.entries()) { f.p.set(S.pos.x + (i ? -C.home : C.home), groundY(1), S.pos.z); f.t = 1; }
    for (const n in B) { B[n].visible = true; B[n].quaternion.identity(); } for (const n in PLATE) plates[n] = { hp: PLATE[n], max: PLATE[n], on: true };
    for (const k in mats) if (mats[k].userData?.zone) { mats[k].color.setRGB(1, 1, 1); mats[k].emissive.setRGB(0, 0, 0); } root.rotation.set(0, 0, 0); root.position.set(0, 0, 0); pose(0);
  };
  const q0 = new T.Quaternion(), q1 = new T.Quaternion(), e0 = new T.Euler(), m0 = new T.Matrix4(), m1 = new T.Matrix4();
  const basis = (down, fwd, m) => { const y = down.clone().negate().normalize(), x = V().crossVectors(y, fwd).normalize(), z = V().crossVectors(x, y); return m.makeBasis(x, y, z); };
  const aim = (bone, rest, dir, fwd, parQ) => { basis(rest, V(0, 0, 1), m0).invert(); basis(dir, fwd, m1).multiply(m0); q0.setFromRotationMatrix(m1); bone.quaternion.copy(parQ).invert().multiply(q0); return q0.clone(); };
  const pose = dt => {
    // springs carry every joint toward the wanted pose, a little past it and back, like heavy machinery
    const P = POSE[S.pose], P2 = C.pose?.[S.pose], W2 = C.pose?.walk; for (const c of CH) { if (c === 'hy' || c === 'hp') continue; JT[c] = P2?.[c] ?? P[c] ?? W2?.[c] ?? POSE.walk[c]; } JT.tw += S.twist; JT.uLx += S.lift; JT.uRx += S.lift;
    const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let k = 0; k < n; k++) for (const c of CH) { const s = c === 'dr' ? 60 : S.stiff, d = c === 'dr' ? 12 : S.damp; JV[c] += ((JT[c] - J[c]) * s - JV[c] * d) * h; J[c] += JV[c] * h; }
    const yq = new T.Quaternion().setFromAxisAngle(UP, S.yaw), f0 = S.feet[0], f1 = S.feet[1], low = Math.min(f0.p.y, f1.p.y), mid = V().addVectors(f0.p, f1.p).multiplyScalar(.5);
    const sway = (f0.t < 1 ? -.32 : 0) + (f1.t < 1 ? .32 : 0); S.bob += (sway - S.bob) * Math.min(1, dt * 5); const lift = Math.max(f0.t < 1 ? Math.sin(f0.t * Math.PI) : 0, f1.t < 1 ? Math.sin(f1.t * Math.PI) : 0);
    const br = Math.sin(S.tt * 1.7) * .035, pel = B.pelvis; pel.position.set(mid.x * .75 + S.pos.x * .25, low + 6.4 - .46 - J.cr * .8 - S.crouch - lift * .10 + br + S.air * S.high + Math.sin(S.tt * 2.2) * .22 * S.air, mid.z * .75 + S.pos.z * .25).add(V(S.bob, 0, 0).applyQuaternion(yq));
    const pq = yq.clone().multiply(new T.Quaternion().setFromEuler(e0.set(J.tp * .25, 0, S.bob * .12 + J.tr * .5))); pel.quaternion.copy(pq);
    B.torso.quaternion.setFromEuler(e0.set(J.tp * .75, J.tw - S.bob * .12, -S.bob * .20 + J.tr * .5, 'YXZ'));
    B.upperL.quaternion.setFromEuler(e0.set(J.uLx + Math.sin(S.gait) * .16 * S.go, J.uLy, J.uLz, 'ZXY')); B.upperR.quaternion.setFromEuler(e0.set(J.uRx - Math.sin(S.gait) * .16 * S.go, J.uRy, J.uRz, 'ZXY')); B.foreL.quaternion.setFromEuler(e0.set(J.fLx, 0, 0)); B.foreR.quaternion.setFromEuler(e0.set(J.fRx, 0, 0));
    for (const s of ['L', 'R']) { B['fingers' + s].quaternion.setFromEuler(e0.set(J['g' + s], 0, 0)); B['thumb' + s].quaternion.setFromEuler(e0.set(-J['g' + s], 0, 0)); }
    B.doorL.rotation.y = J.dr * 2.1; B.doorR.rotation.y = -J.dr * 2.1; if (!C.guns) B.arm_signal.rotation.z = J.sig; else B.arm_signal.rotation.set(clamp(JV.tp * -.10, -.3, .3), 0, clamp(S.bob * -.22 - JV.tr * .12, -.3, .3)); /* the two aerials whip after every move */ if (S.jaw) core.scale.setScalar(1 + S.jaw);
    // head looks at the player
    root.updateMatrixWorld(true); const hw = B.head.getWorldPosition(V()), to = root.worldToLocal(S.aim.clone()).sub(root.worldToLocal(hw)); B.torso.getWorldQuaternion(q1).invert(); to.applyQuaternion(q1); JT.hy = clamp(Math.atan2(to.x, to.z), -1.1, 1.1); JT.hp = P.hp ?? clamp(Math.atan2(-to.y, Math.hypot(to.x, to.z)), -.5, .75); B.head.quaternion.setFromEuler(e0.set(J.hp, J.hy, 0, 'YXZ'));
    // legs: work back from where each foot stands
    for (const [i, s] of ['L', 'R'].entries()) {
      const f = S.feet[i], hip = V().subVectors(REST['thigh' + s], REST.pelvis).applyQuaternion(pq).add(pel.position), ank = f.p.clone().add(V(0, 1.15, 0)).lerp(hip.clone().add(V((i ? -.35 : .35), i ? -3.7 : -4.1, i ? -2.1 : -1.3).applyQuaternion(yq)), S.air), d = V().subVectors(ank, hip); const a = V().subVectors(REST['shin' + s], REST['thigh' + s]), b = V().subVectors(REST['foot' + s], REST['shin' + s]), la = a.length(), lb = b.length(), L = clamp(d.length(), 1.2, la + lb - .01); d.normalize();
      const fw = V((i ? -.12 : .12), 0, 1).applyQuaternion(yq), side = V().crossVectors(fw, d).normalize(), k = Math.acos(clamp((la * la + L * L - lb * lb) / (2 * la * L), -1, 1)); const td = d.clone().applyAxisAngle(side, k), knee = hip.clone().addScaledVector(td, la), sd = V().subVectors(hip.clone().addScaledVector(d, L), knee).normalize();
      if (V().subVectors(knee, hip).dot(fw) < d.dot(fw) * la * .5 - .01) { td.copy(d).applyAxisAngle(side, -k); knee.copy(hip).addScaledVector(td, la); sd.subVectors(hip.clone().addScaledVector(d, L), knee).normalize(); }
      const tq = aim(B['thigh' + s], a, td, fw, pq), sq = aim(B['shin' + s], b, sd, fw, tq); q0.copy(yq).multiply(q1.setFromAxisAngle(V(1, 0, 0), (f.t < 1 ? Math.sin(f.t * Math.PI * 2) * .22 : 0) + S.air * .75)); B['foot' + s].quaternion.copy(sq.invert().multiply(q0));
    }
    if (S.piv) pel.position.sub(S.piv); wingPose();
  };
  // ---------- walking ----------
  const home = i => V(i ? -C.home : C.home, 0, 0).applyAxisAngle(UP, S.yaw).add(S.pos);
  const step = dt => {
    S.tt += dt; if (S.dead) { S.air = Math.max(0, S.air - dt * 2.2); return; } const d = V().subVectors(S.want, S.pos); d.y = 0; const L = d.length(), top = S.busy ? 0 : S.speed; const go = L > .25 ? Math.min(top, L * 1.4) : 0; S.vel.lerp(d.normalize().multiplyScalar(go), Math.min(1, dt * 2.4)); S.pos.addScaledVector(S.vel, dt); S.go = clamp(S.vel.length() / 3, 0, 1); S.gait += dt * 3.2 * S.go;
    const ty = clamp(Math.atan2(S.aim.x - S.pos.x, S.aim.z - S.pos.z), -.55, .55); S.yaw += (ty - S.yaw) * Math.min(1, dt * .9);
    const sw = S.feet.findIndex(f => f.t < 1);
    // in the air the feet have no ground: they wait under the body, and both hit at once on landing
    const was = S.air; S.air = S.wantAir ? Math.min(1, S.air + dt * .85) : Math.max(0, S.air - dt * 2.6); if (S.air > 0 || was > 0) { for (const [i, f] of S.feet.entries()) { const h = home(i); f.p.set(h.x, groundY(h.x), h.z); f.t = 1; f.slam = 0; } if (S.air <= 0) { JV.cr += 5; S.feet.forEach((f, i) => on && on('foot', f.p.clone(), 1, i)); } return; }
    if (sw < 0 && !S.busy) { const e = [0, 1].map(i => { const h = home(i).addScaledVector(S.vel, .42); return Math.hypot(h.x - S.feet[i].p.x, h.z - S.feet[i].p.z); }), i = e[0] > e[1] ? 0 : 1; if (e[i] > (S.vel.length() > .6 ? .75 : .9)) { const f = S.feet[i], h = home(i).addScaledVector(S.vel, .85); if (Math.abs(Math.abs(h.x) - 4.5) < C.edge) h.x = Math.sign(h.x) * (Math.abs(h.x) < 4.5 ? C.inner : C.outer); f.a.copy(f.p); f.b.set(h.x, groundY(h.x), h.z); f.t = 0; f.d = clamp(.95 - S.vel.length() * .07, .55, .9); f.h = 1.0; } }
    for (const [i, f] of S.feet.entries()) if (f.t < 1) { f.t = Math.min(1, f.t + dt / f.d); const k = f.t * f.t * (3 - 2 * f.t); f.p.lerpVectors(f.a, f.b, k); f.p.y += Math.sin(Math.pow(f.t, .8) * Math.PI) * f.h; if (f.t >= 1) { f.p.copy(f.b); on && on('foot', f.p.clone(), f.slam || 0, i); f.slam = 0; } }
  };
  const stomp = i => { const f = S.feet[i]; f.a.copy(f.p); f.b.copy(f.p).add(V(0, 0, 1.6)); f.b.y = groundY(f.b.x); f.t = 0; f.d = .62; f.h = 3.0; f.slam = 1; };
  // ---------- wings for flying: six blades behind the back and four fires ----------
  const wingKit = (k, c) => { const L = k.wings = [], F = k.fires = [], red = c.lib === 'shunter', a = new T.MeshStandardMaterial({ color: red ? '#8e2416' : '#33373d', metalness: .75, roughness: .46, envMapIntensity: 1.8 }), b = new T.MeshStandardMaterial({ color: red ? '#cfc4a6' : '#17191c', metalness: .8, roughness: .5, envMapIntensity: 1.6 });
    const blade = (n, d, bv) => { const s = new T.Shape(); n.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 2 }).translate(0, 0, -d / 2); };
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const g = new T.Group(), l = [6.6, 5.4, 4.0][i], w = [1.25, 1.1, .95][i]; g.position.set(s * .95, 3.1 - i * .85, -1.75 - i * .12); const add = (geo, m, z = 0) => { const o = new T.Mesh(geo, m); o.position.z = z; o.scale.x = s; if (s < 0) o.material.side = T.DoubleSide; o.castShadow = o.receiveShadow = true; g.add(o); };
      add(blade([[0, -w * .35], [l * .10, w * .42], [l * .55, w * .50], [l, w * .06], [l * .96, -w * .14], [l * .5, -w * .55], [l * .12, -w * .62]], .12, .05), a); for (const z of [-.11, .11]) { add(blade([[l * .05, -w * .24], [l * .14, w * .26], [l * .48, w * .30], [l * .60, -w * .06], [l * .42, -w * .34]], .05, .03), b, z); add(blade([[l * .66, w * .16], [l * .84, w * .06], [l * .82, -w * .02], [l * .64, w * .06]], .03, .01), k.mats.tip, z * .9); } add(blade([[l * .16, -w * .66], [l * .5, -w * .60], [l * .95, -w * .20], [l * .95, -w * .26], [l * .5, -w * .70], [l * .16, -w * .76]], .06, .01), k.mats.tip); add(new T.CylinderGeometry(.26, .26, .5, 20).rotateX(Math.PI / 2), b); g.visible = false; k.B.torso.add(g); L.push({ g, s, i }); }
    for (const [n, x, y, z, r, l] of [['torso', 1.0, .5, -2.0, .62, 5.5], ['torso', -1.0, .5, -2.0, .62, 5.5], ['footL', 0, -1.0, 0, .55, 3.6], ['footR', 0, -1.0, 0, .55, 3.6]]) { const o = Hero.cone(Hero.flame([6, 1.7, .35])); o.position.set(x, y, z); o.userData = { r, l }; o.visible = false; k.B[n].add(o); F.push(o); } };
  const wingPose = () => { if (!kit || !kit.wings) return; const a = S.air, st = Math.max(a, S.open || 0); for (const { g, s, i } of kit.wings) { const k = clamp(st * 1.9 - i * .28, 0, 1), q = k * k * (3 - 2 * k), up = [.52, .10, -.34][i] + Math.sin(S.tt * 2.2 - i * .7) * .07 * a; g.visible = st > .01; g.scale.setScalar(.2 + .8 * q); g.rotation.set(0, s * (.30 + (1 - q) * .8), s * (up * q - 1.45 * (1 - q)), 'YXZ'); } for (const o of kit.fires) { const u = o.userData, k = clamp(a * 2.2, 0, 1) * (S.wantAir && a < .95 ? 1.35 : 1) * (.88 + .12 * Math.sin(S.tt * 63 + u.l)); o.visible = k > .02; o.scale.set(u.r * (.8 + .3 * k), u.l * k, u.r * (.8 + .3 * k)); o.material.uniforms.k.value = Math.min(1, k); } };
  const lamp = { idle: ['#ffd9a0', 3.2], tell: ['#ffa020', 11], act: ['#ff2a12', 13], open: ['#3dff7a', 9], off: ['#1a0f08', .4] };
  const cc = new T.Color(); let cs = 3;
  const lights = dt => {
    const [c, k] = lamp[S.lamp], bl = S.lamp === 'tell' ? (Math.sin(S.tt * 22) > -.2 ? 1 : .25) : 1; cc.set(c); cs += (k * bl * S.flick - cs) * Math.min(1, dt * 22); mats.eye.color.copy(cc).multiplyScalar(cs);
    const cq = (S.dead ? .3 : 1) * (J.dr > .2 || S.bare ? 1.15 + .35 * Math.sin(S.tt * 9) : .7) * S.flick; mats.core.color.setRGB(9, 3.1, .75).multiplyScalar(cq * (S.dim ?? 1)); mats.tip.color.setRGB(...C.tip).multiplyScalar(S.pose === 'rockets' ? 2.2 : .8 * S.flick); mats.win.color.setRGB(...C.win).multiplyScalar(S.flick);
    for (const k in mats) { const e = mats[k].emissive; if (e && e.r > .001) e.multiplyScalar(Math.exp(-dt * 13)); }
  };
  const update = dt => { step(dt); if (S.fall > 0) { S.fv += dt * (.12 + Math.sin(Math.min(1.5, root.rotation.x + .05)) * 1.5); root.rotation.x = Math.min(1.40, root.rotation.x + S.fv * dt * S.fall); if (root.rotation.x >= 1.40 && !S.down) { S.down = true; on('down', V(S.pos.x, -.6, S.pos.z + 8)); } } pose(dt); lights(dt); root.updateMatrixWorld(true); };
  const topple = () => { const p = V(S.pos.x, -1.1, S.pos.z + 1.6), g = root; g.position.copy(p); S.fall = 1; S.fv = 0; S.piv = p; };
  const world = (n, v = V()) => B[n].getWorldPosition(v), at = (n, x, y, z) => { const p = V(x, y, z).sub(REST[n]); return B[n].localToWorld(p); };
  const drop = n => { if (!plates[n]?.on) return null; plates[n].on = false; const b = B[n], g = b.clone(true); b.getWorldPosition(g.position); b.getWorldQuaternion(g.quaternion); b.visible = false; return g; };
  const flash = (part, k = 1) => { const m = mats['z_' + part]; if (m) m.emissive.setRGB(1.0 * k, .75 * k, .45 * k); }, burn = (part, k = .88) => { const m = mats['z_' + part]; if (m && m.color.r > .4) m.color.multiplyScalar(k); };
  return { build, use, CFG, pose, reset, update, S, get B() { return B; }, get REST() { return REST; }, J, JV, get meshes() { return meshes; }, get cfg() { return C; }, get kit() { return kit; }, kits, has: n => !!kits[n], plates, POSE, stomp, topple, PLATE, world, at, drop, flash, burn, root, groundY, get mats() { return mats; }, set on(f) { on = f; } };
})();
