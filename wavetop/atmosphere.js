// Wavetop: atmospheric scattering.
// Sunlight is a mix of colours. Air knocks blue light around the most, and dust and mist push light forward around the sun.
// The sums below follow light through the air once and store the whole sky in a small picture.
// The same air sits between you and the mountains, so they lose their own colour and take on the colour of the sky behind them.
const Air = (() => {
  const T = THREE, W0 = 160, H0 = 96, GROUND = 6360, TOP = 6430, exp = Math.exp;
  const RAY = [5.8e-3, 12e-3, 33.1e-3], MIE = 6e-3, OZONE = [1.2e-3, 6.8e-3, .085e-3], G = .8; // per kilometre at sea level; more ozone than on a real day, for a pinker dusk
  const FLAT = [.62, -.63].map(v => v / Math.hypot(.62, .63)), dir = deg => new T.Vector3(FLAT[0] * Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180), FLAT[1] * Math.cos(deg * Math.PI / 180));
  const sun = dir(5.5), light = dir(15); // the sun you see, and a slightly higher one for shadows, so valleys are not all dark

  const toTop = (y, mu, r) => { const b = r * mu; return -b + Math.sqrt(b * b - r * r + TOP * TOP); };
  const through = (r, mu) => { // how much light is lost between a point and the sun
    const hit = r * r * (mu * mu - 1) + GROUND * GROUND; if (mu < 0 && hit > 0) return null; const len = toTop(0, mu, r), N = 8; let a = 0, b = 0, c = 0;
    for (let i = 0; i < N; i++) { const t = (i + .5) / N; const s = t * t * len, w = 2 * t / N * len, h = Math.sqrt(r * r + s * s + 2 * r * s * mu) - GROUND; a += exp(-h / 8) * w; b += exp(-h / 1.2) * w; c += Math.max(0, 1 - Math.abs(h - 25) / 15) * w; } return [a, b, c];
  };
  const lost = (o, k) => RAY[k] * o[0] + MIE * 1.1 * o[1] + OZONE[k] * o[2];
  const look = (x, y, z) => { // light arriving from one direction
    const r0 = GROUND + .25, len = Math.min(toTop(0, y, r0), 420), N = 22, mu = x * sun.x + y * sun.y + z * sun.z, pr = .0597 * (1 + mu * mu), pm = .1194 * ((1 - G * G) * (1 + mu * mu)) / ((2 + G * G) * Math.pow(1 + G * G - 2 * G * mu, 1.5)), o = [0, 0, 0], R = [0, 0, 0];
    for (let i = 0; i < N; i++) {
      const t = (i + .5) / N, s = t * t * len, w = 2 * t / N * len, r = Math.sqrt(r0 * r0 + s * s + 2 * r0 * s * y), h = r - GROUND, a = exp(-h / 8) * w, b = exp(-h / 1.2) * w; o[0] += a; o[1] += b; o[2] += Math.max(0, 1 - Math.abs(h - 25) / 15) * w;
      const q = through(r, (r0 * sun.y + s * mu) / r); if (!q) continue;
      for (let k = 0; k < 3; k++) { const T1 = exp(-lost(o, k) - lost(q, k) * 1.6), T2 = exp(-lost(o, k) - lost(q, k) * .35); R[k] += T1 * (RAY[k] * a * pr + MIE * b * pm) + T2 * (RAY[k] * a + MIE * b * .8) * .022; } // second part: light that has bounced more than once
    }
    return R;
  };
  const E = 30, tone = R => R.map(v => 1 - exp(-v * E));
  const azim = a => { const c = Math.cos(a), s = Math.sin(a); return [FLAT[0] * c - FLAT[1] * s, FLAT[1] * c + FLAT[0] * s]; };
  const sky = (() => { // across: angle away from the sun. Up: height above the horizon, finer near it
    const D = new Uint16Array(W0 * H0 * 4), hf = T.DataUtils.toHalfFloat;
    for (let j = 0; j < H0; j++) { const v = j / (H0 - 1), e = v * v * Math.PI / 2, y = Math.sin(e), c = Math.cos(e); for (let i = 0; i < W0; i++) { const u = i / (W0 - 1), [x, z] = azim(u * u * Math.PI), t = tone(look(x * c, Math.max(.002, y), z * c)), k = (j * W0 + i) * 4; for (let n = 0; n < 3; n++) D[k + n] = hf(t[n]); D[k + 3] = hf(1); } }
    const t = new T.DataTexture(D, W0, H0, T.RGBAFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
  })();
  const hz = a => { const [x, z] = azim(a), y = .03, c = Math.sqrt(1 - y * y); return tone(look(x * c, y, z * c)); }, vec = v => `vec3(${v.map(n => n.toFixed(4)).join(',')})`;
  const near0 = hz(.12), at45 = hz(.8), at90 = hz(Math.PI / 2), away = hz(Math.PI);
  const beam = (() => { const o = through(GROUND + .1, light.y); return tone([0, 1, 2].map(k => exp(-lost(o, k)) * .2)); })();

  const GLSL = `
    vec3 airGlow(vec3 v){float m=dot(normalize(v.xz+1e-5),vec2(${FLAT.map(n => n.toFixed(5)).join(',')})),f=max(m,0.);vec3 c=mix(${vec(at90)},${vec(away)},clamp(-m,0.,1.));c=mix(c,${vec(at45)},smoothstep(0.,.7,m));return mix(c,${vec(near0.map((v, i) => v * [.74, .63, .56][i]))},pow(f,9.));}
    // Air thins out with height, so mist lies in the valleys and the peaks stand clear.
    vec3 airBetween(vec3 c,vec3 v,float dist,float camY){float dy=v.y*dist,H=230.,a=exp(-max(camY,0.)/H),k=abs(dy)<1.?a:(a-exp(-max(camY+dy,0.)/H))*H/dy;
      float d=dist*clamp(k,0.,1.);vec3 T=exp(-d*vec3(3.1,4.3,6.4)*1e-4);float in1=1.-exp(-d*4.4e-4);return c*T+airGlow(v)*in1*.96;}`;
  const SKY = `uniform sampler2D airT;vec3 airSky(vec3 v){float a=acos(clamp(dot(normalize(v.xz+1e-5),vec2(${FLAT.map(n => n.toFixed(5)).join(',')})),-1.,1.))/3.14159265,e=asin(clamp(v.y,0.,1.))/1.5707963;vec2 u=sqrt(vec2(a,e));return texture2D(airT,u*vec2(${((W0 - 1) / W0).toFixed(5)},${((H0 - 1) / H0).toFixed(5)})+vec2(${(.5 / W0).toFixed(5)},${(.5 / H0).toFixed(5)})).rgb;}`;

  // Every built-in material asks for "fog". From five blocks up (near set to -1) it gets this air instead.
  const S = T.ShaderChunk;
  S.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth;varying vec3 vFogView;\n#endif'; S.fog_vertex = '#ifdef USE_FOG\n vFogDepth=-mvPosition.z;vFogView=mvPosition.xyz;\n#endif';
  S.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor;varying float vFogDepth;varying vec3 vFogView;uniform float fogNear;uniform float fogFar;' + GLSL + '\n#endif';
  S.fog_fragment = `#ifdef USE_FOG
    if(fogNear<0.){
      vec3 av=(vec4(vFogView,0.)*viewMatrix).xyz;float ad=length(av);bool coded=linearToOutputTexel(vec4(.5)).r>.6;vec3 ac=gl_FragColor.rgb; // work in plain light, then code the colour for the screen again
      if(coded)ac=mix(pow(ac*.9478672986+.0521327014,vec3(2.4)),ac*.0773993808,vec3(lessThanEqual(ac,vec3(.04045))));
      ac=airBetween(ac,av/ad,ad,cameraPosition.y);gl_FragColor.rgb=coded?linearToOutputTexel(vec4(ac,1.)).rgb:ac;
    }else gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear,fogFar,vFogDepth));
  #endif`;
  // Soft shadow edges: up to 16 looks around each spot, turned a little from dot to dot, in place of one hard step.
  S.shadowmap_pars_fragment = S.shadowmap_pars_fragment.replace('#if defined( SHADOWMAP_TYPE_PCF )', `#if defined( SHADOWMAP_TYPE_PCF_SOFT )
      vec2 tx=vec2(1.)/shadowMapSize;float turn=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));shadow=0.;
      #define SHADE_AT(i) {float q=sqrt((float(i)+.5)/16.)*3.4,a=float(i)*2.3999632+turn;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(a),sin(a))*q*tx,shadowCoord.z);}
      SHADE_AT(0) SHADE_AT(11) SHADE_AT(12) SHADE_AT(13) SHADE_AT(14) // five looks first: all light or all dark means this dot is not on an edge
      if(shadow>.01&&shadow<4.99){for(int i=1;i<11;i++)SHADE_AT(i) SHADE_AT(15) shadow/=16.;}else shadow/=5.;
    #elif defined( SHADOWMAP_TYPE_PCF )`);
  return { sun, light, sky, GLSL, SKY, beam, look: { near0, at45, at90, away } };
})();
