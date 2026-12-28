// Wavetop: volumetric clouds.
// These clouds have no surface. Each one is a patch of thick and thin mist in a block of 3D noise.
// For every dot of sky we walk through the mist in small steps. At each step we ask how thick it is here, and how much sunlight still gets through from the sun's side.
const Clouds = (() => {
  const T = THREE, LOW = 235, HIGH = 600, TILE = 64;
  let noise = null;
  const make = function* () { // one block of noise that repeats: red is the cloud shape, green is the small curls
    const N = TILE, D = new Uint8Array(N * N * N * 2); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const cells = function* (f) { // distance to the nearest of many scattered dots: gives round, puffy lumps
      const P = new Float32Array(f * f * f * 3).map(rnd), out = new Float32Array(N * N * N), s = f / N;
      for (let k = 0, n = 0; k < N; k++, yield) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, n++) {
        const x = i * s, y = j * s, z = k * s, a = Math.floor(x), b = Math.floor(y), c = Math.floor(z); let m = 9;
        for (let w = -1; w < 2; w++) for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const q = (((c + w + f) % f * f + (b + v + f) % f) * f + (a + u + f) % f) * 3, dx = a + u + P[q] - x, dy = b + v + P[q + 1] - y, dz = c + w + P[q + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; }
        out[n] = 1 - Math.min(1, Math.sqrt(m));
      } return out;
    };
    const soft = function* (f) { // smooth hills and dips
      const P = new Float32Array(f * f * f).map(rnd), out = new Float32Array(N * N * N), s = f / N, e = t => t * t * (3 - 2 * t), g = (a, b, c) => P[((c % f) * f + b % f) * f + a % f], L = (a, b, t) => a + (b - a) * t;
      for (let k = 0, n = 0; k < N; k++, yield) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, n++) { const x = i * s, y = j * s, z = k * s, a = x | 0, b = y | 0, c = z | 0, u = e(x - a), v = e(y - b), w = e(z - c); out[n] = L(L(L(g(a, b, c), g(a + 1, b, c), u), L(g(a, b + 1, c), g(a + 1, b + 1, c), u), v), L(L(g(a, b, c + 1), g(a + 1, b, c + 1), u), L(g(a, b + 1, c + 1), g(a + 1, b + 1, c + 1), u), v), w); } return out;
    };
    const s1 = yield* soft(4), s2 = yield* soft(8), s3 = yield* soft(16), c1 = yield* cells(4), c2 = yield* cells(8), c3 = yield* cells(16);
    for (let n = 0; n < N * N * N; n++) { const s = s1[n] * .55 + s2[n] * .3 + s3[n] * .15, c = c1[n] * .6 + c2[n] * .28 + c3[n] * .12; D[n * 2] = 255 * Math.min(1, Math.max(0, (s * .55 + c * .62 - .3) / .6)); D[n * 2 + 1] = 255 * (c2[n] * .6 + c3[n] * .4); }
    const t = new T.Data3DTexture(D, N, N, N); t.format = T.RGFormat; t.type = T.UnsignedByteType; t.magFilter = t.minFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.needsUpdate = true; noise = t;
  };
  // Made a slice at a time while you look at the first screen, so the game never stops to wait for it.
  const work = make(), finish = () => { while (!work.next().done); }, ahead = () => { const t = performance.now(); while (performance.now() - t < 5) if (work.next().done) return; setTimeout(ahead, 12); };
  const vec = v => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`, vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const mat = (f, un, defines) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u;uniform sampler2D dep;uniform mat4 pi;vec3 seen(vec2 q,float z){vec4 v=pi*vec4(vec3(q,z)*2.-1.,1.);return v.xyz/v.w;}' + f, uniforms: { dep: { value: null }, pi: { value: new T.Matrix4() }, ...un }, defines, depthTest: false, depthWrite: false });
  const march = steps => mat(`precision highp sampler3D;uniform sampler3D n;uniform mat4 cw;uniform vec3 eye;uniform float t;${Air.GLSL}${Air.SKY}
    const float LO=${LOW}.,HI=${HIGH}.;const vec3 L=${vec(Air.light)},S=${vec(Air.sun)};
    float mist(vec3 p,bool fine){
      float h=(p.y-LO)/(HI-LO);if(h<0.||h>1.)return 0.;p.xz+=vec2(7.,4.)*t;
      float w=texture(n,vec3(p.xz/5200.,.37)).r,cover=smoothstep(.34,.74,w); // where the sky is cloudy and where it is open
      float top=mix(.3,1.,cover),shape=smoothstep(0.,.07,h)*(1.-smoothstep(top*.35,top,h)); // flat below, round on top
      float d=texture(n,p/vec3(1150.,820.,1150.)).r*shape-mix(.68,.3,cover);if(d<=0.)return 0.;
      if(fine){float c=texture(n,p/310.+vec3(0.,-t*.004,0.)).g;c=mix(c,texture(n,p.zxy/118.).g,.36);d-=(1.-c)*.3*(1.-smoothstep(.08,.45,d));}
      return clamp(d*8.5,0.,1.);}
    float glowTo(float m,float g){return (1.-g*g)/pow(1.+g*g-2.*g*m,1.5)*.0796;}
    void main(){
      vec3 v=mat3(cw)*normalize(seen(u,.5));float z=texture2D(dep,u).r,stop=z>=1.?1e5:length(seen(u,z));
      gl_FragColor=vec4(0.,0.,0.,1.);if(v.y<.012)return;
      float a=(LO-eye.y)/v.y,b=min((HI-eye.y)/v.y,a+2600.);b=min(b,stop);if(a>7600.||b<=a)return;
      float N=float(STEPS),ds=min((HI-LO)/v.y,2600.)/N,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=a+ds*j;
      float m=dot(v,S),near=glowTo(m,.72)*.36+glowTo(m,.2)*.6,wide=glowTo(m,.35)*.5+.045; // mist throws most light forward, so edges near the sun light up
      vec3 up=airSky(vec3(-S.x*.3,.95,-S.z*.3)),side=airSky(normalize(vec3(v.x,.09,v.z))),sunC=vec3(1.,.6,.38)*18.;
      vec3 c=vec3(0.);float T=1.,mean=0.,sum=0.;
      for(int i=0;i<STEPS;i++){ if(s>b||T<.02)break;vec3 p=eye+v*s;float d=mist(p,true);
        if(d>0.){float o=0.,q=11.;vec3 l=p;for(int k=0;k<5;k++){l+=L*q;o+=mist(l,k<2)*q;q*=1.75;} // how much mist stands between here and the sun
          float e=d*.034,h=(p.y-LO)/(HI-LO),x=o*.034;
          vec3 lit=sunC*(exp(-x)*near*.8+exp(-x*.3)*wide*.52+exp(-x*.07)*.012)*(1.-.55*exp(-d*7.)); // light that comes straight, and light that has bounced around inside
          lit+=up*(.2+.5*h)+side*(.22-.1*h);
          float k=1.-exp(-e*ds);c+=T*k*lit;mean+=T*k*s;sum+=T*k;T*=1.-k;}
        s+=ds;}
      if(sum<.004)return;mean/=sum;float gone=1.-smoothstep(3200.,7400.,mean);c=airBetween(c/sum,v,mean*.8,eye.y);
      gl_FragColor=vec4(c*sum*gone,1.-(1.-T)*gone);}`, { n: { value: null }, cw: { value: new T.Matrix4() }, eye: { value: new T.Vector3() }, t: { value: 0 }, airT: { value: Air.sky } }, { STEPS: steps });
  // The mist is worked out on a small picture and spread onto the big one. Only dots at the same depth are mixed, so planes and peaks keep a sharp edge.
  // No mist can hang in front of anything lower than the clouds, so sea and most land skip that work.
  const lay = mat(`uniform sampler2D a,m;uniform vec2 px;uniform vec4 up;bool bad(vec3 c){return any(isnan(c))||any(isinf(c));}
    void main(){vec3 c=texture2D(a,u).rgb;for(int i=1;i<7&&bad(c);i++)c=texture2D(a,u+vec2(i%2==0?1.:-1.,.6)*px*float(i)).rgb;if(bad(c))c=vec3(.3);c=clamp(c,0.,60.); // a broken number, from a glint on something tiny and far, borrows a neighbour's colour
      float z=texture2D(dep,u).r;vec3 at=seen(u,z);if(z<1.&&dot(up,vec4(at,1.))<LOW){gl_FragColor=vec4(c,1.);return;}
      vec4 s=vec4(0.);float w=0.,d=min(length(at),9000.);vec2 o=(floor(u/px)+.5)*px;
      if(z>=1.){for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 q=o+vec2(x,y)*px,r=(q-u)/px;float k=exp(-dot(r,r)*.95)*(texture2D(dep,q).r>=1.?1.:.003)+1e-6;s+=texture2D(m,q)*k;w+=k;}}
      else       for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 q=o+vec2(x,y)*px;float e=texture2D(dep,q).r,f=e>=1.?9000.:min(length(seen(q,e)),9000.);vec2 r=(q-u)/px;float k=exp(-dot(r,r)*.95)/(1.+abs(f-d)*.06)+1e-6;s+=texture2D(m,q)*k;w+=k;}
      s/=w;gl_FragColor=vec4(c*s.a+s.rgb,1.);}`, { a: { value: null }, m: { value: null }, px: { value: new T.Vector2() }, up: { value: new T.Vector4() } }, { LOW: (LOW - 4).toFixed(1) });
  const big = march(44), small = march(18);
  const inv = new T.Matrix4();
  // from: the finished view with its depth. mist: small picture. to: where the view with clouds goes.
  const draw = (quad, cam, from, mist, to, t, mirror) => {
    if (!noise) finish(); const p = mirror ? small : big, U = p.uniforms; inv.copy(cam.projectionMatrix).invert();
    U.n.value = noise; U.dep.value = from.depthTexture; U.pi.value.copy(inv); U.cw.value.copy(cam.matrixWorld); U.eye.value.copy(cam.position); U.t.value = t; quad(p, mist);
    const V = lay.uniforms; V.a.value = from.texture; V.dep.value = from.depthTexture; V.m.value = mist.texture; V.pi.value.copy(inv); V.px.value.set(1 / mist.width, 1 / mist.height); const e = cam.matrixWorld.elements; V.up.value.set(e[1], e[5], e[9], e[13]); quad(lay, to);
  };
  return { draw, ahead, get ready() { return !!noise; } };
})();
