// Wavetop: the racing planes, their shadows, trails and spray.
const Planes = (() => {
  const T = THREE, { merge, M, flat, box, cyl, cone, clamp } = W;
  // A box whose front end is smaller than its back end. Front is -z.
  const taper = (w, h, l, fw, fh, dy = 0) => { const g = box(w, h, l), a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getZ(i) < 0) a.setXYZ(i, a.getX(i) * fw / w, a.getY(i) * fh / h + dy, a.getZ(i)); return g; };
  // One wing half, thinner and swept towards the tip.
  const wing = (side, len, c0, c1, th, sweep, rise) => { const g = box(len, th, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const tip = a.getX(i) * side > 0, z = Math.sign(a.getZ(i)); a.setXYZ(i, side * (tip ? len : 0), a.getY(i) * (tip ? .6 : 1) + (tip ? rise : 0), z * (tip ? c1 : c0) / 2 + (tip ? sweep : 0)); } return g; };
  const model = (fin, body, detail) => {
    const p = [
      [taper(2.2, 2, 8.4, .7, .7, -.25), body, M(0, 0, -1.2)], [taper(.7, .7, 1.8, .12, .12, -.05), fin, M(0, -.25, -6.2)],
      [wing(-1, 8.6, 2, 1.15, .32, .7, .75), '#dfe4ea', M(-.5, .3, -.6)], [wing(1, 8.6, 2, 1.15, .32, .7, .75), '#dfe4ea', M(.5, .3, -.6)],
      [box(1.3, 1.15, 2.1), '#2b52dc', M(0, 1.35, -1.6)],
      [taper(6.4, .42, 1.7, 6, .3), '#d92c1c', M(0, 0, 2.5)],
      [taper(.42, 3.7, 1.9, .3, 2.5, -.6), fin, M(0, 2.5, 2.4)]
    ];
    for (const q of [-1, 1]) p.push([taper(1.25, 1.25, 3, .8, .8), '#d92c1c', M(q * 1.75, 0, 1.4)], [cyl(1.02, 1.02, .75, 6), '#20293f', M(q * 1.75, 0, 3.15, Math.PI / 2, 0, 0)], [cone(.68, 1.15, 6), '#f3bd1d', M(q * 1.75, 0, 4.05, Math.PI / 2, 0, 0)]);
    if (detail) {
      for (const q of [-1, 1]) p.push([box(.18, 1.5, 1.1), fin, M(q * 9.1, 1.65, .15)], [taper(1.6, .36, 1.95, 1.6, .36), fin, M(q * 6.4, .9, -.1, 0, 0, q * .087)], [box(.1, .5, 6), fin, M(q * 1.0, .28, -.4, 0, -q * .075, 0)], [box(.5, .5, 1.5), '#7d889b', M(q * 1.75, -.72, 1.9)]);
      p.push([box(1.05, .22, 1.7), '#9cc4ff', M(0, 1.98, -1.65)], [box(1.34, .16, .2), '#f0f1f3', M(0, 1.7, -1.6)], [box(.46, .5, 1.6), '#f0f1f3', M(0, 3.6, 2.5)]);
    }
    return merge(p);
  };
  /* The PBR model: rounded, with a wing section, seams, polished hubs. [geometry, colour, matrix, roughness, metal, flat] */
  const solid = parts => {
    const P = [], N = [], K = [], Q = [];
    for (const [g0, c, m, ro, me, fl] of parts) { const g = g0.index ? g0.toNonIndexed() : g0.clone(); if (m) g.applyMatrix4(m); if (fl) g.computeVertexNormals(); const k = W.C(c), n = g.attributes.position.count; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < n; i++) { K.push(k.r, k.g, k.b); Q.push(ro, me); } }
    const g = new T.BufferGeometry(), a = (k, v, n) => g.setAttribute(k, new T.Float32BufferAttribute(v, n)); a('position', P, 3); a('normal', N, 3); a('color', K, 3); a('rm', Q, 2); return g;
  };
  const spin = (pts, n = 26) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[1], p[0])), n).rotateX(-Math.PI / 2); // [distance forward, radius][]
  // Part of a wing, from a to b along its length (0 to 1), with a real wing section.
  const foil = (side, len, c0, c1, th, sweep, rise, a = 0, b = 1) => {
    const R = 18, S = 5, P = [], I = [];
    for (let i = 0; i <= S; i++) { const u = a + (b - a) * i / S, c = c0 + (c1 - c0) * u, h = th * (1 - .45 * u) * (u > .97 ? .5 : 1); for (let j = 0; j < R; j++) { const t = j / R * W.TAU, x = Math.cos(t), y = Math.sin(t); P.push(side * len * u, y * h / 2 * (1 - .55 * Math.max(0, x)) * (y < 0 ? .7 : 1) + rise * u, x * c / 2 + sweep * u); } }
    for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) { const p = i * R + j, q = i * R + (j + 1) % R, r = p + R, s = q + R; side > 0 ? I.push(p, q, r, q, s, r) : I.push(p, r, q, q, r, s); }
    const cap = (o, f) => { for (let j = 1; j < R - 1; j++) f ? I.push(o, o + j, o + j + 1) : I.push(o, o + j + 1, o + j); }; if (b === 1) cap(S * R, side > 0); if (a === 0) cap(0, side < 0);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  };
  // A straight bar between two points.
  const bar = (p, q, w, h) => { const u = new T.Vector3(...p), v = new T.Vector3(...q), d = v.clone().sub(u), g = box(w, h, d.length()); g.lookAt(d); return g.translate((u.x + v.x) / 2, (u.y + v.y) / 2, (u.z + v.z) / 2); };
  // paint: [body, wings, bands, engines, spinner]
  const SHAPES = [
    { sweep: .7, rise: .75, tip: 'fin', tail: 'one' }, // you
    { sweep: .1, rise: .5, tip: 'tank', tail: 'one' }, { sweep: 2.5, rise: 1, tip: 'fin', tail: 'one' }, { sweep: .9, rise: .3, tip: 'none', tail: 'vee' }, { sweep: .5, rise: 1.5, tip: 'tank', tail: 'tee' }, { sweep: -1, rise: .35, tip: 'fin', tail: 'two' }];
  const real = (body, wings, band, engine, tail, kind = 0) => {
    const F = SHAPES[kind], fin = (x, y, z, tilt, len = 4) => [[foil(1, len, 2.6, 1.45, .56, .7, 0, 0, .55), tail, M(x, y, z, 0, 0, Math.PI / 2 + tilt), .32, 0], [foil(1, len, 2.6, 1.45, .56, .7, 0, .55, .85), band, M(x, y, z, 0, 0, Math.PI / 2 + tilt), .32, 0], [foil(1, len, 2.6, 1.45, .56, .7, 0, .85, 1), tail, M(x, y, z, 0, 0, Math.PI / 2 + tilt), .32, 0]];
    const S = M(0, 0, 0, 0, 0, 0, .98, .92, 1), up = Math.PI / 2, dark = '#141a28', p = [
      [spin([[-4.1, 0], [-3.9, .16], [-3.2, .52], [-2.5, .84], [-1.9, 1.05]]), tail, S, .32, 0], [spin([[-1.9, 1.05], [-1, 1.12], [1, 1.1], [3, .92], [4.6, .68]]), body, S, .34, 0], [spin([[-1.95, 1.06], [-1.9, 1.075], [-1.55, 1.105], [-1.5, 1.09]]), band, S, .3, 0], [spin([[4.6, .68], [4.95, .62]]), band, S, .3, 0], [spin([[4.95, .62], [6, .4], [6.8, .17], [7.05, 0]]), tail, S, .3, 0],
      [new T.SphereGeometry(1, 20, 12), dark, M(0, .84, -1.55, .03, 0, 0, .56, .3, 1.6), .8, 0], [new T.TorusGeometry(.98, .06, 8, 28), '#e8ebf0', M(0, .92, -1.55, 0, 0, 0, .64, .74, 1), .18, 1], [new T.TorusGeometry(.8, .055, 8, 28), '#e8ebf0', M(0, .92, -2.6, 0, 0, 0, .64, .74, 1), .18, 1], [new T.TorusGeometry(.8, .055, 8, 28), '#e8ebf0', M(0, .92, -.5, 0, 0, 0, .64, .74, 1), .18, 1],
      // the pilot: helmet, visor, scarf, shoulders and seat
      [new T.SphereGeometry(.27, 18, 14), '#f7f3e8', M(0, 1.3, -1.45), .25, 0], [new T.SphereGeometry(.275, 18, 10, 0, W.TAU, 1.2, .75), '#1b2336', M(0, 1.3, -1.46), .1, 0], [box(.09, .56, .57), band, M(0, 1.3, -1.45), .4, 0, 1], [new T.TorusGeometry(.17, .075, 8, 16), '#ffcb1f', M(0, 1.08, -1.42, up, 0, 0), .8, 0], [new T.SphereGeometry(.34, 14, 10), '#5b4632', M(0, .88, -1.42, 0, 0, 0, 1, .7, .7), .8, 0], [box(.5, .66, .12), '#2b2f3a', M(0, 1.0, -1.02, -.15, 0, 0), .7, 0, 1],
      [bar([0, 1.02, .6], [0, .95, 2.6], .3, .26), body, M(), .34, 0], [bar([0, 1.05, .9], [0, 1.75, 1.25], .05, .05), '#c9d0db', M(), .3, 1]
    ];
    if (F.tail === 'one' || F.tail === 'tee') p.push(...fin(0, .7, 2.05, 0));
    for (const q of [-1, 1]) {
      for (const [a, b, c] of [[0, .6, wings], [.6, .88, band], [.88, 1, wings]]) p.push([foil(q, 9.1, 3, 1.7, 1.02, F.sweep, F.rise, a, b), c, M(0, .3, -.6), .34, 0]);
      if (F.tail === 'two') p.push(...fin(q * 2.9, .1, 2.5, q * -.12, 3.3)); if (F.tail === 'vee') p.push(...fin(q * .3, .5, 2.2, q * -.62, 4.2));
      { const y = F.tail === 'tee' ? 4.3 : 0, z = F.tail === 'tee' ? 2.75 : 2.45; if (F.tail !== 'vee') p.push([foil(q, 3.6, 2.2, 1.5, .5, .3, 0, 0, .7), wings, M(0, y, z), .32, 0], [foil(q, 3.6, 2.2, 1.5, .5, .3, 0, .7, 1), band, M(0, y, z), .32, 0]); }
      // flaps, hinges, wing tips and lights
      if (!kind) p.push([bar([q * 2.7, .86, .16], [q * 8.7, 1.27, .46], .05, .05), dark, M(), .8, 0]); for (const x of [3.6, 5.2, 7.2]) p.push([new T.SphereGeometry(1, 12, 8), engine, M(q * x, .3 + x / 9.1 * F.rise - .3, .4 + x / 9.1 * F.sweep, 0, 0, 0, .15, .17, .8), .3, 0]);
      const ty = .3 + F.rise, tz = -.6 + F.sweep; if (F.tip === 'fin') p.push([foil(1, 1.9, 1.6, .9, .26, .55, 0), tail, M(q * 9.1, ty - .05, tz, 0, 0, up), .32, 0]); if (F.tip === 'tank') p.push([spin([[-2, 0], [-1.5, .3], [0, .46], [1.4, .36], [2.2, 0]], 18), tail, M(q * 9.15, ty, tz), .3, 0]);
      p.push([new T.SphereGeometry(.15, 10, 8), q < 0 ? '#ff2a1a' : '#19ff7a', M(q * 9.2, ty + .06, tz - .8), .1, 0]);
      // engine: round shell, spinner in front, ringed nozzle with blades behind
      const E = M(q * 1.75, 0, 0); p.push([spin([[-2.7, .86], [-2, .94], [-.4, .92], [1.4, .72], [2.3, .54]], 26), engine, E, .32, 0], [spin([[-.6, .935], [-.5, .95], [-.1, .945], [0, .925]], 26), band, E, .3, 0], [spin([[2.2, .54], [2.5, .5], [2.95, .3], [3.15, 0]], 20), '#f2f4f7', E, .12, 1],
        [spin([[-3.95, .9], [-3.85, .97], [-3.3, 1.02], [-2.5, .9]], 28), '#2a3142', E, .34, 1], [spin([[-2.7, .7], [-3.8, .82], [-3.95, .9]], 28), '#1d1614', E, .75, .6], [new T.TorusGeometry(.94, .055, 8, 32), '#e2b46a', M(q * 1.75, 0, 3.9), .16, 1], [new T.TorusGeometry(1.0, .05, 8, 32), '#c9d0db', M(q * 1.75, 0, 3.25), .16, 1]);
    }
    return solid(p);
  };
  const glass = new T.SphereGeometry(1, 28, 18), glassM = new T.MeshPhysicalMaterial({ color: '#8fc6ff', roughness: .03, metalness: 0, transparent: true, opacity: .3, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false });
  const blades = (() => { const p = []; for (let k = 0; k < 4; k++) p.push([box(.26, 1.62, .07), '#20283a', M(0, 0, 0, 0, 0, k * Math.PI / 2).multiply(M(0, .98, 0, 0, .5, 0))], [box(.27, .2, .08), '#ffcb1f', M(0, 0, 0, 0, 0, k * Math.PI / 2).multiply(M(0, 1.72, 0, 0, .5, 0))]); return merge(p); })();
  const whirlM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;void main(){float r=length(q)/1.85,a=atan(q.y,q.x);float s=.5+.5*sin(a*4.);gl_FragColor=vec4(mix(vec3(.55,.62,.75),vec3(1.,.8,.25),smoothstep(.88,.9,r)),(.16+.42*s*s*s)*smoothstep(.2,.35,r)*(1.-smoothstep(.97,1.,r)));}' }), whirlG = new T.CircleGeometry(1.85, 32);
  const hotG = new T.CircleGeometry(.8, 28), plumeG = new T.CylinderGeometry(.62, .06, 1, 18, 8, true).rotateX(-Math.PI / 2).translate(0, 0, .5); // glow inside the nozzle, and the flame
  const hotMat = () => new T.ShaderMaterial({ uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 q;void main(){q=position.xy/.8;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;uniform float k;void main(){float r=length(q),a=atan(q.y,q.x),fins=1.-.45*smoothstep(.3,.42,r)*smoothstep(.55,.95,abs(sin(a*6.+r*1.6)));vec3 c=mix(vec3(3.4,2.1,.9),vec3(2.1,.5,.06),smoothstep(0.,.42,r));c=mix(c,vec3(.32,.035,.006),smoothstep(.4,.95,r));gl_FragColor=vec4(c*k*fins,1.);}' });
  const plumeMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 } }, vertexShader: 'varying float z;varying vec3 n,e;void main(){z=position.z;vec4 v=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-v.xyz);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float z;varying vec3 n,e;uniform float t,k;void main(){float f=abs(dot(normalize(n),normalize(e))),rings=.6+.4*sin(z*34.-t*60.);vec3 c=mix(vec3(1.5,1.35,1.1),mix(vec3(.35,.7,2.),vec3(1.8,.55,.1),smoothstep(.15,.8,z)),smoothstep(0.,.3,z));gl_FragColor=vec4(c*pow(f,1.4)*(1.-z)*(.7+.5*rings*(1.-z))*k*1.5,1.);}' });
  // Race numbers on wings and tail.
  const number = (n, ink) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fbf7ee'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.lineWidth = 7; x.strokeStyle = ink; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.stroke(); x.fillStyle = '#151d2e'; x.font = '900 84px Anton, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 64, 69); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, envMapIntensity: .6 }); };
  const matLow = flat({ glow: .42 }), matHigh = new T.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 70, specular: '#6b6b6b' }); matHigh.onBeforeCompile = W.lift(.3);
  const disc = new T.CircleGeometry(1.6, 14), discM = new T.MeshBasicMaterial({ color: '#2b3550', transparent: true, opacity: .2, side: T.DoubleSide, depthWrite: false });
  const flameG = merge([[cone(.6, 5, 6), '#fff0a0', M(0, 0, 2.5, Math.PI / 2, 0, 0)]]), flameM = new T.MeshBasicMaterial({ color: '#ffab2e', transparent: true, opacity: .72 });
  const shG = (() => { const s = new T.Shape([[0, -7], [.8, -3], [1, -1.6], [9, 0], [9, 1.1], [1, .6], [1, 1.7], [3.2, 1.8], [3.2, 3.3], [-3.2, 3.3], [-3.2, 1.8], [-1, 1.7], [-1, .6], [-9, 1.1], [-9, 0], [-1, -1.6], [-.8, -3]].map(p => new T.Vector2(p[0], -p[1]))); return new T.ShapeGeometry(s).rotateX(-Math.PI / 2); })();
  const SEG = 26;
  const trail = tint => {
    const g = new T.BufferGeometry(), n = SEG * 2, K = new Float32Array(n * 2), I = []; for (let i = 0; i < SEG; i++) { for (const q of [0, 1]) { K[(i * 2 + q) * 2] = q * 2 - 1; K[(i * 2 + q) * 2 + 1] = i / (SEG - 1); } if (i < SEG - 1) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('dir', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('k', new T.BufferAttribute(K, 2)); g.setIndex(I);
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { w: { value: 0 }, c: { value: tint } }, vertexShader: 'attribute vec3 dir;attribute vec2 k;varying vec2 q;void main(){q=k;vec4 v=viewMatrix*vec4(position,1.);vec3 d=(viewMatrix*vec4(dir,0.)).xyz,o=cross(d,v.xyz);v.xyz+=o/max(length(o),1e-4)*k.x*(.12+.75*k.y);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec2 q;uniform float w;uniform vec3 c;void main(){float a=1.-q.x*q.x;gl_FragColor=vec4(c,a*a*w*.36*pow(1.-q.y,1.6)*smoothstep(0.,.04,q.y));\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; W.scene.add(m); return { m, pts: [] };
  };

  const make = (fin, no = 1) => {
    const body = '#eceff3', o = new T.Group(), low = new T.Mesh(model(fin, body), matLow), high = new T.Mesh(model(fin, body, true), matHigh), flames = [], rich = new T.Group(), dim = '#' + W.C(fin).multiplyScalar(.62).getHexString();
    // You fly white with red. Each rival is painted all over in its own colour.
    const best = new T.Mesh(no === 1 ? real('#f1efe9', '#f1efe9', fin, fin, fin) : real(fin, fin, '#f6f2e8', dim, fin, no - 1), matHigh); best.castShadow = best.receiveShadow = true; o.add(low, high, best, rich);
    const cap = new T.Mesh(glass, glassM); cap.position.set(0, .92, -1.55); cap.rotation.x = .03; cap.scale.set(.62, .74, 1.75); cap.renderOrder = 4; rich.add(cap); const props = [], hot = hotMat(), plume = plumeMat(), plumes = [];
    for (const q of [-1, 1]) { const b = new T.Mesh(blades, matHigh), w = new T.Mesh(whirlG, whirlM), h = new T.Mesh(hotG, hot), f = new T.Mesh(plumeG, plume); b.position.set(q * 1.75, 0, -2.45); w.position.copy(b.position); h.position.set(q * 1.75, 0, 2.95); f.position.set(q * 1.75, 0, 3.7); w.renderOrder = h.renderOrder = 4; f.renderOrder = 5; rich.add(w, h, f); props.push(w); plumes.push(f); }
    const nm = number(no, fin); for (const q of [-1, 1]) { const a = new T.Mesh(new T.PlaneGeometry(1.75, 1.75).rotateX(-Math.PI / 2), nm), t = new T.Mesh(new T.PlaneGeometry(1.35, 1.35), nm); const F = SHAPES[no - 1], k = 4 / 9.1; a.position.set(q * 4, .3 + F.rise * k + .5, -.6 + F.sweep * k + .1); a.rotation.z = q * Math.atan(F.rise / 9.1); t.position.set(q * .31, 1.95, 2.35); t.rotation.y = q * Math.PI / 2; rich.add(a); if (F.tail === 'one' || F.tail === 'tee') rich.add(t); }
    for (const q of [-1, 1]) { const d = new T.Mesh(disc, discM), f = new T.Mesh(flameG, flameM); d.position.set(q * 1.75, 0, 3.7); f.position.set(q * 1.75, 0, 4.4); o.add(d, f); flames.push(d, f); }
    low.castShadow = high.castShadow = true; W.scene.add(o); const tint = no === 1 ? W.C('#ffffff') : W.C(fin).lerp(W.C('#ffffff'), .45);
    const sh = new T.Mesh(shG, new T.MeshBasicMaterial({ color: '#0b3a66', transparent: true, opacity: .3, depthWrite: false })); W.scene.add(sh);
    return { o, low, high, best, rich, props, hot, plume, plumes, glow: 0, flames, sh, trails: [trail(tint), trail(tint)], wake: Waves.wake(W.scene, W.seaU) };
  };
  const right = new T.Vector3(), up = new T.Vector3(), f = new T.Vector3(), Y = new T.Vector3(0, 1, 0), m4 = new T.Matrix4(), tip = new T.Vector3(), a = new T.Vector3();
  // e: s, d, y, psi (heading off the course), vy, roll, v, boosting
  const pose = (g, e, dt, t) => {
    const p = W.at(e.s, pose.o), c = Math.cos(e.psi), s = Math.sin(e.psi), hx = p.tx * c - p.tz * s, hz = p.tz * c + p.tx * s, slope = clamp(e.vy / Math.max(40, e.v), -.5, .5);
    f.set(hx, slope, hz).normalize(); right.crossVectors(f, Y).normalize(); up.crossVectors(right, f);
    m4.makeBasis(right, up, a.copy(f).negate()); g.o.quaternion.setFromRotationMatrix(m4); g.o.rotateZ(-e.roll); W.point(e.s, e.d, e.y, g.o.position);
    const l = W.level; g.low.visible = l < 3; g.high.visible = l === 3; g.best.visible = l >= 4; if (l >= 4 && g.best.material === matHigh) g.best.material = PBR.plane();
    g.flames.forEach((b, i) => { b.visible = l < 4 && (i % 2 === 0 || e.boosting); if (i % 2) b.scale.set(1, 1, .62 + .16 * Math.sin(t * 70)); });
    g.rich.visible = l >= 4; if (l >= 4) { g.glow += ((e.boosting ? 1 : 0) - g.glow) * Math.min(1, dt * 9); g.hot.uniforms.k.value = .75 + g.glow * 1.1 + Math.sin(t * 47) * .05; g.plume.uniforms.t.value = t; g.plume.uniforms.k.value = .42 + g.glow * .8; g.plumes.forEach(f => f.scale.set(1 + g.glow * .25, 1 + g.glow * .25, (2.6 + g.glow * 5.6) * (1 + .07 * Math.sin(t * 61)))); g.props.forEach((b, i) => b.rotation.z = (i ? -1 : 1) * t * 23); }
   
    { const u = Waves.U; const k = e.y * 1.35; u.ps.value[e.i].set(g.o.position.x + hx * k, g.o.position.z + hz * k, hx, hz); /* a little ahead, where the camera can see it */ u.ph.value[e.i] = Math.max(0, e.y); }
    g.wake.add(g.o.position.x + hx * -5, g.o.position.z + hz * -5, hx, hz, e.y, dt, W.level >= 2);
    g.sh.visible = W.level < 1; g.sh.position.set(g.o.position.x, .45, g.o.position.z); g.sh.rotation.y = Math.atan2(-hx, -hz); g.sh.scale.set(Math.max(.25, Math.abs(Math.cos(e.roll))), 1, 1); g.sh.material.opacity = clamp(.4 - e.y / 260, .05, .4);
    const show = W.level >= 4 && (Math.abs(e.roll) > .42 || e.boosting) || e.boosting, floor = W.level >= 4 ? e.i ? .34 : .22 : 0;
    g.trails.forEach((tr, i) => {
      tip.set(i ? 9.1 : -9.1, .3 + SHAPES[e.i].rise, SHAPES[e.i].sweep).applyMatrix4(m4.compose(g.o.position, g.o.quaternion, a.set(1, 1, 1)));
      tr.w = clamp((tr.w || 0) + (show ? dt * 5 : -dt * 3), floor, 1); tr.m.visible = tr.w > .01; if (dt > 0) { tr.pts.unshift(tip.clone()); if (tr.pts.length > SEG) tr.pts.pop(); }
      const A = tr.m.geometry.attributes.position, D = tr.m.geometry.attributes.dir; tr.m.material.uniforms.w.value = tr.w; for (let j = 0; j < SEG; j++) { const q = tr.pts[Math.min(j, tr.pts.length - 1)] || tip, n = tr.pts[Math.min(j + 1, tr.pts.length - 1)] || q, o = tr.pts[Math.max(0, Math.min(j - 1, tr.pts.length - 1))] || q; for (let k = 0; k < 2; k++) { A.setXYZ(j * 2 + k, q.x, q.y, q.z); D.setXYZ(j * 2 + k, o.x - n.x || hx, o.y - n.y, o.z - n.z || hz); } } D.needsUpdate = A.needsUpdate = true;
    });
  };
  pose.o = {};
  const cut = g => g.wake.cut() || g.trails.forEach(t => { t.pts.length = 0; t.w = 0; });

  // Little white or orange bits: splashes, spray, sparks.
  const N = 420, bits = Array.from({ length: N }, () => ({ life: 0 })), geo = new T.TetrahedronGeometry(1), im = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ color: '#ffffff' }), N); im.frustumCulled = false; for (let i = 0; i < N; i++) im.setColorAt(i, W.C('#fff')); W.scene.add(im);
  let next = 0; const q = new T.Quaternion(), e3 = new T.Euler(), sc = new T.Vector3(), col = { w: W.C('#f4fbff'), s: W.C('#ffb52e') };
  const spray = (pos, n, o = {}) => { for (let i = 0; i < n; i++) { const k = next = (next + 1) % N, b = bits[k], r = () => Math.random() * 2 - 1; Object.assign(b, { x: pos.x + r() * (o.w || 2), y: Math.max(.2, o.sea ? .4 : pos.y), z: pos.z + r() * (o.w || 2), vx: (o.vx || 0) + r() * (o.sp || 12), vy: (o.up || 16) * (.4 + Math.random() * .8), vz: (o.vz || 0) + r() * (o.sp || 12), life: 1, k: 1 / (o.t || .7), size: (o.size || .8) * (.5 + Math.random()), o: !!o.spark }); im.setColorAt(k, o.spark ? col.s : col.w); } im.instanceColor.needsUpdate = true; };
  // From four blocks up the bits are soft round drops.
  const dropG = new T.BufferGeometry(); for (const [k, n] of [['position', 3], ['c', 3], ['s', 2]]) dropG.setAttribute(k, new T.BufferAttribute(new Float32Array(N * n), n)); const drops = new T.Points(dropG, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 900 } }, vertexShader: 'attribute vec3 c;attribute vec2 s;varying vec3 k;varying float a;uniform float h;void main(){k=c;a=s.y;vec4 v=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(s.x*h*projectionMatrix[1][1]/max(-v.z,1.),64.);}', fragmentShader: 'varying vec3 k;varying float a;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(k*(.86+.2*(-q.y)),(1.-r)*(1.-r*.6)*a);\n#include <colorspace_fragment>\n}' })); drops.frustumCulled = false; drops.renderOrder = 6; W.scene.add(drops);
  const soft = () => { const P = dropG.attributes.position, K = dropG.attributes.c, S = dropG.attributes.s, r = W.level >= 4; drops.visible = r; im.visible = !r; if (!r) return; if (W.ren) drops.material.uniforms.h.value = W.ren.domElement.height * .5; for (let i = 0; i < N; i++) { const b = bits[i], on = b.life > 0 && b.y > 0; P.setXYZ(i, b.x || 0, on ? b.y : -99, b.z || 0); S.setXY(i, on ? b.size * (b.o ? 1.5 : 1.5 + (i % 5 === 0 ? 3.4 : 0)) * (1.7 - b.life) : 0, on ? Math.min(1, b.life * 1.4) * (b.o ? 1 : i % 5 === 0 ? .16 : .5) : 0); b.o ? K.setXYZ(i, 2.2, .9, .2) : K.setXYZ(i, .95, .9, .88); } P.needsUpdate = K.needsUpdate = S.needsUpdate = true; };
  const tick = dt => { for (let i = 0; i < N; i++) { const b = bits[i]; if (b.life > 0) { b.life -= dt * b.k; b.vy -= 34 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; } const s = b.life > 0 && b.y > 0 ? b.size * Math.min(1, b.life * 2) : 0; m4.compose(a.set(b.x || 0, b.y || -9, b.z || 0), q.setFromEuler(e3.set(b.life * 9, i, 0)), sc.set(s, s, s)); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; soft(); };
  // Thin streaks of air rush past the camera, more of them in a boost.
  const AIR = 46, airG = new T.BufferGeometry(), airP = new Float32Array(AIR * 6), airA = new Float32Array(AIR * 2), airs = Array.from({ length: AIR }, () => ({ z: Math.random() * 200, a: Math.random() * 7, r: 9 + Math.random() * 26 })); airG.setAttribute('position', new T.BufferAttribute(airP, 3)); airG.setAttribute('a', new T.BufferAttribute(airA, 1));
  const airL = new T.LineSegments(airG, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'attribute float a;varying float b;void main(){b=a;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying float b;uniform float k;void main(){gl_FragColor=vec4(vec3(.9,.95,1.)*b*k,1.);}' })); airL.frustumCulled = false; airL.renderOrder = 7; W.scene.add(airL); const pa = new T.Vector3();
  const rush = (e, dt, on) => { airL.visible = on; if (!on) return; const u = airL.material.uniforms.k; u.value += ((e.boosting ? .5 : .2) * clamp((e.v - 60) / 70, 0, 1) - u.value) * Math.min(1, dt * 5); airs.forEach((q, i) => { q.z -= e.v * dt * 1.15; if (q.z < -30) { q.z += 210; q.a = Math.random() * 7; q.r = 9 + Math.random() * 26; } const d = e.d + Math.cos(q.a) * q.r * 1.3, y = Math.max(2.5, e.y + 4 + Math.sin(q.a) * q.r), l = e.v * (e.boosting ? .1 : .055); W.point(e.s + q.z, d, y, pa); pa.toArray(airP, i * 6); W.point(e.s + q.z + l, d, y, pa); pa.toArray(airP, i * 6 + 3); const f = clamp(1 - q.z / 190, 0, 1); airA[i * 2] = f; airA[i * 2 + 1] = 0; }); airG.attributes.position.needsUpdate = airG.attributes.a.needsUpdate = true; };
  // Your best run, flown again by a see-through plane.
  const ghost = () => { const m = new T.Mesh(real('#fff', '#fff', '#fff', '#fff', '#fff'), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec3 n,e;void main(){vec4 v=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-v.xyz);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec3 n,e;void main(){float f=1.-abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(vec3(.35,.85,1.)*(.07+f*f*.75),1.);}' })); m.visible = false; m.renderOrder = 5; W.scene.add(m); return m; };
  const aim = (o, e) => { const p = W.at(e.s, pose.o), c = Math.cos(e.psi || 0), s = Math.sin(e.psi || 0); f.set(p.tx * c - p.tz * s, 0, p.tz * c + p.tx * s).normalize(); right.crossVectors(f, Y).normalize(); up.crossVectors(right, f); m4.makeBasis(right, up, a.copy(f).negate()); o.quaternion.setFromRotationMatrix(m4); o.rotateZ(-e.roll); W.point(e.s, e.d, e.y, o.position); };
  return { make, pose, spray, tick, cut, ghost, aim, rush };
})();
