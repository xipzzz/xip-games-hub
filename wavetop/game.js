// Wavetop: flying, rivals, race rules, camera, screen numbers.
const Game = (() => {
  const T = THREE, { clamp, lerp, L, at, point } = W, $ = id => document.getElementById(id);
  const LAPS = 3, TOP = 126, KTS = 3.15, FT = 3.28, LIMIT = 92, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = { get: (k, d) => { try { const v = localStorage.getItem('wavetop-' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem('wavetop-' + k, JSON.stringify(v)); } catch (e) { } } };

  /* ---------- planes in the race ---------- */
  const cast = [['You', '#d92c1c', 1], ['Puffin', '#8fd61c', .9], ['Heron', '#2456ee', .92], ['Tern', '#0fb39a', .94], ['Gannet', '#f7c313', .96], ['Skua', '#8a3fe0', .98]];
  const planes = cast.map(([name, fin, skill], i) => ({ name, fin, skill, i, g: Planes.make(fin, i + 1) })), me = planes[0], rivals = planes.slice(1);
  const reset = () => planes.forEach((p, i) => { const slot = i === 0 ? 5 : i - 1; Object.assign(p, { s: -205 - slot * 17, d: (slot % 2 ? 1 : -1) * (13 + (slot % 3) * 7), y: 16 + (slot % 3) * 3, psi: 0, vy: 0, roll: 0, v: 70, boosting: false, energy: .5, gate: 0, hits: 0, done: 0, lane: (i * 7 % 5 - 2) * 8, low: 9 + i * 1.7, wob: i * 1.9, burst: 0, stun: 0, kick: 0, clean: 0, gap: 0, near: 0, home: undefined }); Planes.cut(p.g); });

  /* ---------- controls ---------- */
  const keys = {}, stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, input = { x: 0, y: 0, boost: false }; let boostPress = false, invert = store.get('invert', false);
  const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'b', ShiftLeft: 'b', ShiftRight: 'b' };
  const readInput = () => {
    const kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), ky = (keys.u ? 1 : 0) - (keys.d ? 1 : 0);
    input.x = clamp(kx + stick.x, -1, 1); input.y = clamp(ky + stick.y, -1, 1) * (invert ? -1 : 1); input.boost = !!keys.b || boostPress;
  };

  /* ---------- flying ---------- */
  const v3 = new T.Vector3(), c0 = {}, shake = { v: 0 };
  const isMe = p => p === me;
  const bump = (p, slow, side, why) => { if (Game.log && p === me) Game.log.push([why, Math.round(p.s / L * 100) / 100, Math.round(p.d), Math.round(p.y)]); p.v *= slow; p.stun = .35; p.boosting = false; if (side) p.psi = side * .3; p.hits++; if (isMe(p) && mode !== 'title') { shake.v = reduced ? .2 : 1; Sound.hit(); flash(); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) { } } Planes.spray(point(p.s, p.d, p.y, v3), 14, { spark: true, size: .5, sp: 22, up: 18, vx: at(p.s, c0).tx * p.v * .6, vz: c0.tz * p.v * .6 }); };
  const fly = (p, ix, iy, boost, dt, cap = 1) => {
    at(p.s, c0); const bend = c0.k * p.v, wasS = p.s;
    if (p.stun > 0) { p.stun -= dt; ix *= .3; }
    // Sideways: the plane holds most of the bend by itself, you do the rest.
    p.psi += (ix * .98 + bend * .4 - p.psi * 1.75) * dt; if (Math.abs(p.d) > LIMIT) p.psi += (Math.sign(-p.d) * .5 - p.psi) * Math.min(1, dt * 3.2);
    p.psi = clamp(p.psi, -.75, .75);
    // Up and down.
    p.vy += (iy * 46 - p.vy) * Math.min(1, dt * 3.6); p.y += p.vy * dt; if (p.y > 120) { p.y = 120; p.vy = Math.min(p.vy, 0); }
    // Speed: the lower you fly, the faster you go.
    const low = clamp(1 - (p.y - 5) / 42, 0, 1); p.lowness = low;
    p.boosting = boost && p.energy > .01 && p.stun <= 0; if (p.boosting) p.energy = Math.max(0, p.energy - dt * .3);
    p.kick = Math.max(0, p.kick - dt * .9); const want = TOP * cap * (1 + low * .13 + (p.boosting ? .3 : 0) + p.kick * .1) * (1 - Math.abs(p.psi) * .09);
    p.v += (want - p.v) * Math.min(1, dt * (p.v < want ? p.boosting ? 1.5 : .85 : 1.1));
    p.s += p.v * Math.cos(p.psi) * dt / Math.max(.6, 1 + c0.k * p.d); p.d += p.v * Math.sin(p.psi) * dt;
    const roll = clamp(ix * .78 + p.psi * .35 - bend * 1.15, -1.25, 1.25); p.roll += (roll - p.roll) * Math.min(1, dt * 5.5);
    // Sea. With the wave shader on, a crest can reach up and catch you.
    let floor = 3; if (W.level >= 2 && p.y < Waves.top + 2.5) { point(p.s, p.d, 0, v3); floor = Math.max(3, Waves.height(v3.x, v3.z, time) * W.calm(v3.x, v3.z) + 1.9); }
    if (p.y < floor) { p.y = floor; if (p.vy < 17) p.vy = 17; if (p.stun <= 0) { p.v *= .84; p.stun = .22; p.wet = (p.wet || 0) + 1; at(p.s, c0); Planes.spray(point(p.s, p.d, 1, v3), 34, { sea: true, w: 5, up: 25, sp: 12, size: 1.1, vx: c0.tx * p.v * .7, vz: c0.tz * p.v * .7 }); if (isMe(p) && mode !== 'title') { Sound.splash(); shake.v = reduced ? .1 : .55; } } }
    else if (W.level >= 4 && p.y < 19 && Math.random() < dt * (8 + (19 - p.y) * 7)) { at(p.s, c0); Planes.spray(point(p.s - 6, p.d, 1, v3), 2, { sea: true, w: 3, up: 5 + (19 - p.y) * .7, sp: 5, size: .55, vx: c0.tx * p.v * .45, vz: c0.tz * p.v * .45, t: .6 }); }
    // Land.
    if (Math.abs(p.d) > 55) { point(p.s, p.d, 0, v3); if (W.heightAt(v3.x, v3.z) > p.y - 1.5) { const q = -Math.sign(p.d); p.d += q * 5; if (p.stun <= 0) bump(p, isMe(p) ? .72 : .93, q, 'land'); p.psi = q * .32; p.vy = Math.max(p.vy, 6); } }
    // Houses on the water's edge.
    for (const b of W.blocks) if (p.stun <= 0 && p.d * b.side > b.in - 3 && p.y < b.top && Math.abs(lapPos(p.s) - b.s) < b.half + 3) { bump(p, isMe(p) ? .72 : .93, -b.side, 'house'); p.d -= b.side * 6; p.psi = -b.side * .32; p.vy = Math.max(p.vy, 14); break; }
    // Rock arch.
    const ds = lapPos(p.s) - W.arch.s; if (Math.abs(ds) < 15 && p.stun <= 0) { const r = Math.hypot(p.d, p.y + 4); if (Math.abs(r - W.arch.r) < W.arch.t + 1) { bump(p, .7, r < W.arch.r ? -Math.sign(p.d) : 0, 'arch'); if (r < W.arch.r) { p.vy = -12; p.d *= .85; } else p.vy = 24; } }
    // Boats.
    for (const b of W.boats) if (p.stun <= 0 && Math.abs(lapPos(p.s) - b.s) < 5 && Math.abs(p.d - b.d) < 6.5 && p.y < 20 && isMe(p)) { bump(p, .7, Math.sign(p.d - b.d) || 1, 'boat'); p.vy = 26; }
    // Gates.
    const g = W.gates[(p.gate % W.gates.length)], lap = Math.floor(p.gate / W.gates.length), gs = lap * L + g.s;
    if (wasS < gs && p.s >= gs) {
      const off = Math.abs(p.d - g.d), G = W.GATE; p.gate++;
      if (off < G.half && p.y < G.bar) { p.energy = Math.min(1, p.energy + .26); p.kick = 1; p.clean++; if (isMe(p) && mode === 'race') { Sound.gate(); const b = $('boost'); b.classList.remove('got'); void b.offsetWidth; b.classList.add('got'); } }
      if (isMe(p) && Math.abs(off - G.half) < 5 && p.y < G.pole + 2 || isMe(p) && off < G.half + 14 && Math.abs(p.y - G.bar) < 2.4) bump(p, .74, off < G.half ? -Math.sign(p.d - g.d) : Math.sign(p.d - g.d), 'gate');
    }
  };
  const lapPos = s => ((s % L) + L) % L;
  const think = (p, dt) => { // a rival chooses where to fly
    const n = W.gates.length, g = W.gates[p.gate % n], gs = Math.floor(p.gate / n) * L + g.s, prev = W.gates[(p.gate + n - 1) % n], ps = p.gate ? gs - (g.s - prev.s + (g.s < prev.s ? L : 0)) : -260, u = clamp((p.s - ps) / Math.max(1, gs - ps), 0, 1);
    let d = lerp(prev.d, g.d, u * u * (3 - 2 * u)) + p.lane + Math.sin(time * .7 + p.wob) * 3, y = p.low + Math.sin(time * .9 + p.wob * 2) * 2.4;
    for (const b of W.boats) { const ahead = b.s - lapPos(p.s); if (ahead > -8 && ahead < 190 && Math.abs(b.d - d) < 17) d = b.d + (d >= b.d ? 18 : -18); }
    const wantPsi = clamp((d - p.d) * .022, -.5, .5), ix = clamp((wantPsi - p.psi) * 5 + wantPsi * 1.3 - W.at(p.s, c0).k * p.v * .4, -1, 1), iy = clamp((y - p.y) * .12, -1, 1), gap = me.s - p.s;
    if (p.burst > 0) p.burst -= dt; else if (p.energy > .55 && Math.random() < dt * .35) p.burst = R(.7, 1.6);
    const band = clamp(gap / 420, -1, 1) * (gap > 0 ? .075 : .085);
    fly(p, ix, iy, p.burst > 0 && p.s > 60, dt, p.skill + band);
  };
  const R = (a, b) => a + Math.random() * (b - a);
  const nudge = () => { for (let i = 0; i < planes.length; i++) for (let j = i + 1; j < planes.length; j++) { const a = planes[i], b = planes[j], ds = a.s - b.s, dd = a.d - b.d, dy = a.y - b.y; if (Math.abs(ds) < 16 && Math.abs(dd) < 17 && Math.abs(dy) < 4) { const q = (dd >= 0 ? 1 : -1) * (17 - Math.abs(dd)) * .05; a.d += q; b.d -= q; a.psi += q * .035; b.psi -= q * .035; } } };

  /* ---------- the race ---------- */
  let mode = 'title', time = 0, clock = 0, count = 0, paused = false, place = 6, lastBeep = 9, hints = 0, endAt = 0;
  const FIN = LAPS * L; let run = [], best = store.get('ghost', null); const spirit = Planes.ghost(), sp = {};
  const haunt = () => { const k = clock * 8, i = Math.floor(k) * 4, u = k % 1; spirit.visible = (mode === 'race' || mode === 'count') && Array.isArray(best) && i + 8 <= best.length; if (!spirit.visible) return; ['s', 'd', 'y', 'roll'].forEach((n, j) => sp[n] = lerp(best[i + j], best[i + 4 + j], u)); Planes.aim(spirit, sp); const d = spirit.position.distanceTo(cam.position); if (d < 24 || mode === 'count') spirit.visible = false; };
  const order = () => [...planes].sort((a, b) => (a.done || 1e9) - (b.done || 1e9) || b.s - a.s);
  const start = () => { Sound.start(); Sound.wake(); reset(); mode = 'count'; clock = 0; run = []; count = 3.4; lastBeep = 9; hints = 0; paused = false; camS.ready = false; show(''); document.body.className = 'racing'; $('say').textContent = ''; $('stage').focus && $('stage').focus({ preventScroll: true }); };
  const finish = () => {
    mode = 'end'; endAt = time; document.body.className = 'ended'; Sound.note(523, 0, .3); Sound.note(659, .12, .3); Sound.note(784, .24, .3); Sound.note(1046, .36, .7);
    const list = order(), pos = list.indexOf(me) + 1, top = store.get('best', 0), rec = !top || me.done < top; if (rec) { store.set('best', +me.done.toFixed(2)); best = run; store.set('ghost', run); }
    $('endT').textContent = ['You won!', 'Second place', 'Third place', 'Fourth place', 'Fifth place', 'Sixth place'][pos - 1];
    $('endS').textContent = (rec ? top ? 'New best time. ' : '' : 'Your best is ' + fmt(top) + '. ') + 'Clean gates: ' + me.clean + ' of ' + me.gate + '.';
    $('board').replaceChildren(...list.map((p, i) => { const li = document.createElement('li'), t = p.done || clock + Math.max(.3, (FIN - p.s) / (TOP * p.skill * 1.09)); if (p === me) li.className = 'me'; for (const [c, x] of [['n', i + 1], ['f', ''], ['w', p.name], ['t', fmt(t)]]) { const e = document.createElement('span'); e.className = c; e.textContent = x; if (c === 'f') e.style.background = p.fin; li.append(e); } return li; }));
    setTimeout(() => { if (mode === 'end') { show('end'); $('again').focus({ preventScroll: true }); } }, 1500);
  };
  const fmt = t => Math.floor(t / 60) + ':' + (t % 60).toFixed(2).padStart(5, '0');
  const pause = v => { if (mode !== 'race' && mode !== 'count') return; paused = v; show(v ? 'pause' : ''); if (v) { Sound.fly(0, false, false); $('resume').focus({ preventScroll: true }); } };
  const home = () => { reset(); mode = 'title'; paused = false; planes.forEach((p, i) => { p.s += 420; p.gate = 1; p.v = 110; }); camS.ready = false; document.body.className = 'title'; show('title'); $('best').textContent = store.get('best', 0) ? 'Your best time: ' + fmt(store.get('best', 0)) : ''; };
  const step = dt => {
    time += dt;
    if (mode === 'count') {
      count -= dt; planes.forEach(p => { p.v = 66; const i = p.i; if (p.home === undefined) p.home = p.d; fly(p, clamp((p.home - p.d) * .1 - p.psi * 3 - W.at(p.s, c0).k * p.v * .4, -1, 1), 0, false, dt, .53); });
      const n = Math.ceil(count); if (n < lastBeep && n <= 3) { lastBeep = n; if (n > 0) { say(String(n), 'big', .8); Sound.note(440, 0, .18, 'square', .16); } }
      if (count <= 0) { mode = 'race'; say('Go!', 'big', .8); Sound.note(880, 0, .45, 'square', .16); }
    } else {
      if (mode === 'race') clock += dt; readInput();
      if (mode === 'race') fly(me, input.x, input.y, input.boost, dt); else { const h = me.skill; me.skill = mode === 'end' ? 1.06 : .99; think(me, dt); me.skill = h; }
      rivals.forEach(p => think(p, dt)); nudge();
      if (mode === 'race') rivals.forEach(p => { const gap = p.gap; p.gap = p.s - me.s; if (p.near > 0) p.near -= dt; if (gap > 0 && p.gap <= 0 && !(p.near > 0) && Math.abs(p.d - me.d) < 24 && Math.abs(p.y - me.y) < 13) { p.near = 4; me.energy = Math.min(1, me.energy + .15); say('Close pass! Boost up', 'tip', 1.3); Sound.note(740, 0, .12); Sound.note(988, .08, .2); const b = $('boost'); b.classList.remove('got'); void b.offsetWidth; b.classList.add('got'); } });
      if (mode === 'race' && clock * 8 >= run.length / 4) run.push(+me.s.toFixed(1), +me.d.toFixed(1), +me.y.toFixed(1), +me.roll.toFixed(2));
      if (mode === 'race') {
        planes.forEach(p => { if (!p.done && p.s >= FIN) p.done = clock - (p.s - FIN) / p.v; });
        if (hints === 0 && clock > 2.2) { hints = 1; say('Fly low to go faster', 'tip', 2.6); }
        if (hints === 1 && clock > 6) { hints = 2; say('Under the red bar fills your boost', 'tip', 2.8); }
        const lap = Math.floor(me.s / L); if (lap === LAPS - 1 && hints < 9) { hints = 9; say('Final lap', 'big', 1.4); Sound.note(660); Sound.note(880, .12, .3); }
        if (me.done) finish();
      } else if (mode === 'end') planes.forEach(p => { if (!p.done && p.s >= FIN) p.done = clock + time - endAt; });
      if (mode === 'title') for (const p of planes) { if (p.s > L * 40) { planes.forEach(q => { q.s -= L * 39; q.gate -= W.gates.length * 39; }); break; } }
    }
    // Wind tears spray off the highest crests near you.
    if (W.level >= 3) for (let i = 0; i < 5; i++) { point(me.s + R(10, 170), clamp(me.d + R(-90, 90), -95, 95), 0, v3); const h = Waves.height(v3.x, v3.z, time); if (h > 2.7 && W.calm(v3.x, v3.z) > .8) { v3.y = h; Planes.spray(v3, 3, { w: 3.5, up: 5, sp: 3, size: .34, vx: 17, vz: -11, t: .8 }); } }
    Planes.tick(dt); shake.v = Math.max(0, shake.v - dt * 2.4);
  };

  /* ---------- camera ---------- */
  const cam = new T.PerspectiveCamera(60, 1, 2, 6500), camS = { ready: false, d: 0, y: 0, roll: 0, fov: 60, back: 30 }, eye = new T.Vector3(), look = new T.Vector3(), tmp = new T.Vector3();
  const camera = dt => {
    const tall = cam.aspect < .9, k = (r) => camS.ready ? 1 - Math.exp(-dt * r) : 1, title = mode === 'title', end = mode === 'end' && time - endAt > .4;
    const back = tall ? 35 : 24.5, bx = me.boosting ? 5 : 0; camS.back += (back + bx + (title ? 9 : 0) - camS.back) * k(2.5);
    camS.d += (me.d * (tall ? .98 : .93) - camS.d) * k(tall ? 15 : 7.5); camS.y += (me.y - camS.y) * k(7); camS.roll += (me.roll * (reduced ? .06 : .42) - camS.roll) * k(4);
    const fov = (tall ? 74 : 60) + (me.boosting ? 9 : 0) + (reduced ? 0 : (me.v - TOP) * .08); camS.fov += (fov - camS.fov) * k(3); camS.ready = true;
    if (end) { const a = (time - endAt - .4) * .3, r = tall ? 46 : 34; point(me.s + 4, me.d, me.y, look); point(me.s + Math.cos(a + 2.6) * -r, me.d + Math.sin(a + 2.6) * r, me.y + 9 + Math.sin(a) * 4, eye); cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(look); }
    else {
      point(me.s - camS.back, camS.d + (title ? 7 : 0), Math.max(4.5, camS.y + (tall ? 9.6 : lerp(7, 8.8, clamp((camS.y - 5) / 34, 0, 1)))), eye); point(me.s + 52, (tall ? me.d : lerp(me.d, camS.d, .5) * .96) + (title ? -4 : 0), camS.y + (tall ? 7 : 6.7), look);
      cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(-camS.roll);
    }
    if (shake.v > 0) { cam.position.x += Math.sin(time * 91) * shake.v * .9; cam.position.y += Math.sin(time * 77) * shake.v * .9; }
    const h = Math.max(W.heightAt(cam.position.x, cam.position.z), W.level >= 2 ? Waves.height(cam.position.x, cam.position.z, time) : -9); if (h > cam.position.y - 3) cam.position.y = h + 3;
    for (const p of rivals) p.g.o.visible = p.g.o.position.distanceToSquared(cam.position) > (p.s < me.s - 9 && mode !== 'end' ? 2600 : 260);
    cam.fov = camS.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  };

  /* ---------- drawing, with mirror and glow at the top level ---------- */
  let ren; const HF = T.HalfFloatType, rt = {}, mcam = new T.PerspectiveCamera();
  const quad = (() => { const s = new T.Scene(), c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), m = new T.Mesh(new T.PlaneGeometry(2, 2)); m.frustumCulled = false; s.add(m); return (mat, to) => { m.material = mat; ren.setRenderTarget(to); ren.render(s, c); }; })();
  const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', pass = (f, un) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u;' + f, uniforms: un, depthTest: false, depthWrite: false });
  const pick = pass('uniform sampler2D a;void main(){vec3 c=texture2D(a,u).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(min(c,vec3(4.))*smoothstep(.82,1.35,l),1.);}', { a: { value: null } });
  const blur = pass('uniform sampler2D a;uniform vec2 d;void main(){vec3 c=texture2D(a,u).rgb*.227;c+=(texture2D(a,u+d*1.385).rgb+texture2D(a,u-d*1.385).rgb)*.316;c+=(texture2D(a,u+d*3.231).rgb+texture2D(a,u-d*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}', { a: { value: null }, d: { value: new T.Vector2() } });
  // Sun rays: smear the bright sky away from the sun. Mountains and planes in front cut dark gaps into it.
  const rays = pass('uniform sampler2D a;uniform vec2 s;uniform float k;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){vec2 d=(s-u)/26.,p=u+d*h(gl_FragCoord.xy);vec3 c=vec3(0.);float w=1.;for(int i=0;i<26;i++){vec3 q=texture2D(a,clamp(p,0.,1.)).rgb;c+=smoothstep(vec3(.55),vec3(1.5),q)*w;w*=.945;p+=d;}gl_FragColor=vec4(c/26.*k*vec3(1.,.72,.45),1.);}', { a: { value: null }, s: { value: new T.Vector2() }, k: { value: 0 } });
  const half = pass('uniform sampler2D a;uniform vec2 d;void main(){gl_FragColor=vec4((texture2D(a,u+d).rgb+texture2D(a,u-d).rgb+texture2D(a,u+vec2(d.x,-d.y)).rgb+texture2D(a,u+vec2(-d.x,d.y)).rgb)*.25,1.);}', { a: { value: null }, d: { value: new T.Vector2() } }); // a quarter-size copy: soft things can be made from it
  const last = pass('uniform sampler2D a,b,r;' + Film.GRADE + 'void main(){vec3 c=texture2D(a,u).rgb+texture2D(b,u).rgb*.36+texture2D(r,u).rgb;c=grade(c,u-.5);gl_FragColor=vec4(mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308)))),1.);}', { a: { value: null }, b: { value: null }, r: { value: null } });
  let size = { w: 1, h: 1, pr: 1, cap: 2 }, lit = true;
  const lean = t => { t.texture.format = 'RGB'; t.texture.internalFormat = 'R11F_G11F_B10F'; return t; }; // half the memory per dot, for pictures that need no see-through part
  const targets = () => { Object.values(rt).forEach(r => r.dispose()); const w = Math.round(size.w * size.pr), h = Math.round(size.h * size.pr), o = { type: HF }, deep = (x, y, n) => new T.WebGLRenderTarget(x, y, { type: HF, samples: n, depthTexture: new T.DepthTexture(x, y, T.UnsignedIntType) }), f = Math.max(2, Math.sqrt(w * h / 230000)); rt.main = lean(deep(w, h, 4)); rt.sky = lean(new T.WebGLRenderTarget(w, h, { type: HF, depthBuffer: false })); rt.path = new T.WebGLRenderTarget(w, h, { type: HF, depthBuffer: false, magFilter: T.NearestFilter, minFilter: T.NearestFilter }); rt.end = new T.WebGLRenderTarget(w, h, { depthBuffer: false }); rt.film = new T.WebGLRenderTarget(w, h, { type: HF, depthBuffer: false }); rt.mist = new T.WebGLRenderTarget(Math.round(w / f), Math.round(h / f), { type: HF, depthBuffer: false }); rt.a = new T.WebGLRenderTarget(w >> 2, h >> 2, o); rt.b = new T.WebGLRenderTarget(w >> 2, h >> 2, o); rt.r = new T.WebGLRenderTarget(w >> 2, h >> 2, o); rt.q = new T.WebGLRenderTarget(w >> 2, h >> 2, o); lit = true; rt.mir0 = lean(deep(w >> 1, h >> 1, 0)); rt.mir = lean(new T.WebGLRenderTarget(w >> 1, h >> 1, { type: HF, depthBuffer: false })); rt.mist2 = new T.WebGLRenderTarget(w >> 3, h >> 3, { type: HF, depthBuffer: false }); };
  const mirror = () => {
    const f = tmp.set(0, 0, -1).applyQuaternion(cam.quaternion), u = eye.set(0, 1, 0).applyQuaternion(cam.quaternion); mcam.position.set(cam.position.x, -cam.position.y, cam.position.z); mcam.up.set(u.x, -u.y, u.z); mcam.lookAt(cam.position.x + f.x, -cam.position.y - f.y, cam.position.z + f.z);
    mcam.projectionMatrix.copy(cam.projectionMatrix); mcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse); mcam.updateMatrixWorld(); W.seaU.mirM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);
    // Start the mirror view exactly at the water line, so nothing under the sea shows in it.
    const pl = cut.set(up1, -.05).applyMatrix4(mcam.matrixWorldInverse), c = c4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = mcam.projectionMatrix.elements, qx = (Math.sign(c.x) + e[8]) / e[0], qy = (Math.sign(c.y) + e[9]) / e[5], qw = (1 + e[10]) / e[14]; c.multiplyScalar(2 / (c.x * qx + c.y * qy - c.z + c.w * qw)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w;
    W.hidden().forEach(o => o.visible = false); ren.setRenderTarget(rt.mir0); ren.render(W.scene, mcam); W.hidden().forEach(o => o.visible = true); Clouds.draw(quad, mcam, rt.mir0, rt.mist2, rt.mir, time, true); W.seaU.mir.value = rt.mir.texture;
  }, cut = new T.Plane(), up1 = new T.Vector3(0, 1, 0), c4 = new T.Vector4();
  // The first time something is drawn, the graphics chip has to prepare it, and that can freeze a race for a moment.
  // So when the graphics level changes, draw everything once out of sight: things behind you, and effects that only start later.
  let warm = -1;
  const rehearse = () => {
    warm = W.level; const back = []; W.scene.traverse(o => { const m = o.material; if (!m) return; const v = o.visible, c = o.frustumCulled; if (v || m.isShaderMaterial) { back.push([o, v, c]); o.visible = true; o.frustumCulled = false; } });
    if (W.level >= 6) mirror(); ren.setRenderTarget(W.level >= 6 ? rt.main : null); ren.render(W.scene, cam); back.forEach(([o, v, c]) => { o.visible = v; o.frustumCulled = c; });
  };
  const draw = dt => {
    if (W.level >= 6 && !rt.main) targets(); if (warm !== W.level) rehearse();
    if (W.level < 6) { ren.setRenderTarget(null); ren.render(W.scene, cam); return; }
    ren.shadowMap.autoUpdate = true; mirror(); ren.shadowMap.autoUpdate = false; ren.setRenderTarget(rt.main); ren.render(W.scene, cam); ren.shadowMap.autoUpdate = true; Clouds.draw(quad, cam, rt.main, rt.mist, rt.sky, time); Film.blur(quad, cam, rt.sky.texture, rt.main.depthTexture, rt.path, rt.film, planes.map(p => p.g.o), dt, reduced || mode === 'title' ? 0 : me.boosting ? .017 : .009);
    pick.uniforms.a.value = rt.film.texture; quad(pick, rt.a); const w = 1 / rt.a.width, h = 1 / rt.a.height;
    for (const k of [1, 2.2]) { blur.uniforms.a.value = rt.a.texture; blur.uniforms.d.value.set(w * k, 0); quad(blur, rt.b); blur.uniforms.a.value = rt.b.texture; blur.uniforms.d.value.set(0, h * k); quad(blur, rt.a); }
    const sp = tmp.copy(W.sunSeen).multiplyScalar(4000).add(cam.position).project(cam), face = cam.getWorldDirection(eye).dot(W.sunSeen); rays.uniforms.a.value = rt.q.texture; rays.uniforms.s.value.set(sp.x * .5 + .5, sp.y * .5 + .5); rays.uniforms.k.value = reduced ? 0 : clamp((face - .25) / .5, 0, 1) * .5; if (rays.uniforms.k.value > 0) { half.uniforms.a.value = rt.film.texture; half.uniforms.d.value.set(1 / rt.film.width, 1 / rt.film.height); quad(half, rt.q); quad(rays, rt.r); lit = true; } else if (lit) { quad(rays, rt.r); lit = false; } last.uniforms.r.value = rt.r.texture;
    last.uniforms.a.value = rt.film.texture; last.uniforms.b.value = rt.a.texture; quad(last, rt.end); Film.finish(quad, rt.end.texture, rt.end.width, rt.end.height);
  };
  const resize = () => { const e = $('stage'), w = e.clientWidth || innerWidth, h = e.clientHeight || innerHeight; size.w = w; size.h = h; size.pr = Math.min(devicePixelRatio || 1, size.cap); ren.setPixelRatio(size.pr); ren.setSize(w, h, false); cam.aspect = w / h; if (rt.main) targets(); };

  /* ---------- numbers on screen ---------- */
  let sayT = 0; const say = (t, c, len) => { if (!t) return; const e = $('say'); e.textContent = t; e.className = c; void e.offsetWidth; e.classList.add('on'); sayT = len; };
  const flash = () => { const e = $('hit'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); };
  const show = id => ['title', 'pause', 'end'].forEach(k => $(k).hidden = k !== id);
  const set = (id, t) => { const e = $(id); if (e.t !== t) e.textContent = e.t = t; };
  const map = $('map'), mx = map.getContext('2d'), mapPath = new Path2D(); W.track.forEach((p, i) => i % 6 || mapPath[i ? 'lineTo' : 'moveTo'](p.x, p.z)); mapPath.closePath();
  // Signs that stay crisp over the 3D picture: the next gate, and a name over each rival near you.
  const sign = $('sign'), tags = rivals.map(p => { const e = document.createElement('div'); e.className = 'tag'; e.hidden = true; e.style.setProperty('--c', p.fin); e.append(document.createElement('b'), document.createElement('span')); e.lastChild.textContent = p.name; $('signs').append(e); return e; }), sv = new T.Vector3();
  const put = (e, x, y, z, o = 1) => { sv.set(x, y, z).project(cam); const px = (sv.x * .5 + .5) * size.w, py = (.5 - sv.y * .5) * size.h; e.hidden = sv.z > 1 || o < .03; if (!e.hidden) { e.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`; e.style.opacity = o.toFixed(2); e.px = px; e.py = py; } return px; };
  const spread = () => { const l = tags.filter(e => !e.hidden).sort((a, b) => b.py - a.py); l.forEach((e, i) => { for (let j = 0; j < i; j++) { const o = l[j]; if (Math.abs(o.px - e.px) < (o.classList.contains('far') ? 20 : 92) && Math.abs(o.py - e.py) < 21) e.py = o.py - 21; } e.style.transform = `translate(${e.px.toFixed(1)}px,${e.py.toFixed(1)}px)`; }); };
  const signs = (g, n) => {
    const left = Math.max(0, Math.floor(me.gate / n) * L + g.s - me.s), p = g.o.position; put(sign, p.x, W.GATE.pole + 10, p.z, clamp(left / 50, 0, 1)); sign.style.setProperty('--k', clamp(1.15 - left / 900, .72, 1.1).toFixed(2)); const t = Math.round(left / 10) * 10 + ' m'; if (sign.t !== t) sign.lastElementChild.textContent = sign.t = t;
    // Gate out of view: point to the side it is on.
    const px = (sv.x * .5 + .5) * size.w, off = sv.z > 1 || px < 24 || px > size.w - 24; if (off) { const r = sv.z > 1 ? sv.x < 0 : sv.x > 0; sign.hidden = false; sign.style.opacity = 1; sign.style.transform = `translate(${r ? size.w - 44 : 44}px,${size.h * .42}px)`; }
    const list = order(); rivals.forEach((r, i) => { const d = r.s - me.s, q = r.g.o.position; put(tags[i], q.x, q.y + 5.4 + d * .012, q.z, d > 6 && r.g.o.visible ? clamp((760 - d) / 200, 0, 1) * clamp((d - 6) / 16, 0, 1) : 0); const k = String(list.indexOf(r) + 1); if (tags[i].k !== k) tags[i].firstChild.textContent = tags[i].k = k; });
    rivals.forEach((r, i) => tags[i].classList.toggle('far', r !== list[list.indexOf(me) - 1] || r.s - me.s > 330)); spread(); const at0 = list.indexOf(me), up = list[at0 - 1], dn = list[at0 + 1]; set('gap', up ? up.name + ' +' + Math.max(0, (up.s - me.s) / Math.max(60, me.v)).toFixed(1) + ' s' : dn ? 'Ahead by ' + Math.max(0, (me.s - dn.s) / Math.max(60, me.v)).toFixed(1) + ' s' : ''); set('gate', me.gate ? 'Gate ' + ((me.gate % n) || n) + ' of ' + n : 'To the start line');
  };
  const hud = dt => {
    set('kts', String(Math.round(me.v * KTS))); set('ft', String(Math.max(0, Math.round((me.y - 1) * FT)))); if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on');
    const pos = order().indexOf(me) + 1; if (mode !== 'end') place = pos; set('pos', String(place)); set('lap', 'Lap ' + clamp(Math.floor(me.s / L) + 1, 1, LAPS) + ' of ' + LAPS); set('time', fmt(me.done || clock));
    const e = Math.round(me.energy * 100); if ($('boost').e !== e) { $('boost').e = e; $('boost').style.setProperty('--e', e + '%'); } $('boost').classList.toggle('on', me.boosting); $('fast').classList.toggle('on', me.lowness > .62 && mode === 'race');
    const n = W.gates.length, g = W.gates[((me.gate % n) + n) % n]; W.marker.visible = false; { const go = (mode === 'race' || mode === 'count') && W.level >= 4, q = W.glowGate; q.m.visible = go; if (go) { q.m.position.copy(g.o.position); q.m.position.y = W.GATE.bar / 2; q.m.rotation.y = g.o.rotation.y; q.u.t.value = time; q.u.k.value = clamp((Math.floor(me.gate / n) * L + g.s - me.s) / 60, 0, 1) * .8; } } W.marker.position.copy(g.o.position); W.marker.position.y = 53 + Math.sin(time * 5) * 2.5; W.marker.rotation.y = time * 2.4;
    if (mode === 'race' || mode === 'count') {
      const s = map.width, k = s / 2350; mx.setTransform(1, 0, 0, 1, 0, 0); mx.clearRect(0, 0, s, s); mx.setTransform(k, 0, 0, k, s / 2, s / 2); mx.fillStyle = 'rgba(16,34,62,.34)'; mx.fill(mapPath); mx.lineJoin = 'round'; mx.lineWidth = 104; mx.strokeStyle = 'rgba(16,34,62,.55)'; mx.stroke(mapPath); mx.lineWidth = 40; mx.strokeStyle = '#fff'; mx.stroke(mapPath);
      mx.beginPath(); mx.arc(g.o.position.x, g.o.position.z, 62, 0, 7); mx.lineWidth = 34; mx.strokeStyle = '#ffcb1f'; mx.stroke();
      for (const p of [...rivals, me]) { const q = at(p.s, c0); mx.beginPath(); mx.arc(q.x, q.z, p === me ? 122 : 92, 0, 7); mx.fillStyle = '#fff'; mx.fill(); mx.beginPath(); mx.arc(q.x, q.z, p === me ? 86 : 64, 0, 7); mx.fillStyle = p.fin; mx.fill(); }
      signs(g, n);
    } else for (const e of [sign, ...tags]) if (!e.hidden) e.hidden = true;
  };
  const setG = (n, quiet) => { W.setLevel(n); store.set('graphics', W.level); document.querySelectorAll('.blocks button').forEach(b => { const on = +b.dataset.n <= W.level; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); document.querySelectorAll('.gname').forEach(e => e.textContent = W.NAMES[W.level]); if (!quiet && !paused && mode !== 'title') say(W.NAMES[W.level], 'tip', 1.8); if (W.level === 6 && ren && !rt.main) targets(); if (ren && (size.cap < 2 || stuck)) { size.cap = 2; stuck = false; tried = null; slow = 0; resize(); } };

  /* ---------- start up ---------- */
  let prev = 0, slow = 0, frames = 0, spent = 0, tried = null, stuck = false;
  // Hold 60 pictures a second: when a slower device falls behind, draw fewer dots. If that didn't help, dots were not the problem, so go back.
  const pace = ms => {
    if (tried) { const t = tried; tried = null; if (ms > t.ms * .96) { size.cap = t.cap; stuck = true; resize(); return; } }
    slow = ms > 17.5 ? slow + 1 : 0; if (slow < 2 || stuck) return; slow = 0;
    const next = [1.5, 1.25, 1, .8].find(c => c < size.pr - .01 && (c >= 1 || ms > 22)); if (next) { tried = { ms, cap: size.cap }; size.cap = next; resize(); }
  };
  const frame = now => {
    requestAnimationFrame(frame); const raw = (now - prev) / 1000; prev = now; const dt = clamp(raw, 0, .05); if (Game.hold) return;
    if (!paused) { let left = dt; while (left > 1e-4) { const h = Math.min(left, 1 / 60); step(h); left -= h; } }
    render(paused ? 0 : dt);
    if (raw < .25) { spent += raw; if (++frames === 50) { const ms = spent * 20; frames = spent = 0; pace(ms); } }
  };
  const render = dt => { planes.forEach(p => Planes.pose(p.g, p, dt, time)); camera(dt); W.s = me.s - 2; haunt(); Planes.rush(me, dt, W.level >= 4 && !reduced && mode === 'race'); W.update(time, me.g.o.position, reduced); hud(dt); Sound.fly(me.v, me.boosting, !paused && (mode === 'race' || mode === 'count')); draw(dt); };
  const boot = () => {
    try { ren = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('load').textContent = 'This browser can’t draw 3D right now. Try another browser, or turn on graphics acceleration.'; return; }
    ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; W.ren = ren;
    document.querySelectorAll('.blocks').forEach(b => { for (let i = 1; i <= 6; i++) { const e = document.createElement('button'); e.type = 'button'; e.dataset.n = i; e.setAttribute('aria-label', 'Graphics ' + i + ': ' + W.NAMES[i]); e.onclick = () => { setG(W.level === i ? i - 1 : i); e.blur(); }; b.append(e); } });
    setG(store.get('graphics', 0), true); resize(); new ResizeObserver(resize).observe($('stage'));
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return; const k = MAP[e.code], play = mode === 'race' || mode === 'count';
      if (k && play && !paused) { keys[k] = 1; e.preventDefault(); return; }
      if (e.repeat) return;
      if (e.code === 'KeyP' || e.code === 'Escape') pause(!paused); else if (e.code === 'KeyR' && mode !== 'title') start(); else if (e.code === 'KeyG') setG((W.level + 1) % 7); else if (e.code === 'KeyM') mute(!muted);
    });
    addEventListener('keyup', e => { const k = MAP[e.code]; if (k) keys[k] = 0; }); const drop = () => { for (const k in keys) keys[k] = 0; boostPress = false; stick.id = null; stick.x = stick.y = 0; $('stick').hidden = true; };
    addEventListener('blur', () => { drop(); pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { drop(); pause(true); Sound.sleep(); } else Sound.wake(); });
    const st = $('stage'), REACH = 58;
    st.addEventListener('pointerdown', e => { if (stick.id !== null || paused || e.target.closest('button') || mode !== 'race' && mode !== 'count') return; stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; try { st.setPointerCapture(e.pointerId); } catch (x) { } const s = $('stick'); s.hidden = false; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstElementChild.style.transform = ''; e.preventDefault(); });
    st.addEventListener('pointermove', e => { if (e.pointerId !== stick.id) return; const x = e.clientX - stick.ox, y = e.clientY - stick.oy, cv = v => { const a = clamp(v / REACH, -1, 1); return Math.sign(a) * Math.pow(Math.abs(a), 1.25); }; stick.x = cv(x); stick.y = -cv(y); $('stick').firstElementChild.style.transform = `translate(${clamp(x, -REACH, REACH)}px,${clamp(y, -REACH, REACH)}px)`; });
    const end = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('stick').hidden = true; } }; st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
    const b = $('boost'); b.addEventListener('pointerdown', e => { boostPress = true; try { b.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); e.stopPropagation(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, () => boostPress = false);
    for (const k of ['contextmenu', 'selectstart', 'gesturestart']) document.addEventListener(k, e => e.preventDefault()); document.addEventListener('touchmove', e => { if (mode === 'race' && !paused) e.preventDefault(); }, { passive: false });
    $('go').onclick = $('again').onclick = $('restart').onclick = start; $('resume').onclick = () => { pause(false); Sound.wake(); }; $('stop').onclick = () => pause(true); $('home1').onclick = $('home2').onclick = home; let muted = store.get('mute', false); const mute = v => { muted = v; store.set('mute', v); Sound.mute(v); $('mute').textContent = v ? 'Turn sound on' : 'Turn sound off'; }; $('mute').onclick = () => mute(!muted); mute(muted);
    const inv = () => $('invert').textContent = invert ? 'Up and down: like a joystick' : 'Up and down: up climbs'; $('invert').onclick = () => { invert = !invert; store.set('invert', invert); inv(); }; inv();
    home(); $('load').remove(); requestAnimationFrame(t => { prev = t; frame(t); }); setTimeout(() => W.buildHigh(), 900); setTimeout(Clouds.ahead, 1200);
  };
  return { boot, step, render, camera, draw, cam, start, me, planes, input, keys, setG, hold: false, get mode() { return mode; }, get clock() { return clock; }, get place() { return place; }, size, info: () => ren.info };
})();
