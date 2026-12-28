// Wavetop: the wave shader.
// Six waves, long to short, roll over each other. Each one lifts the water up and also pulls it forward,
// which makes round troughs and sharp crests, like the real sea. Where water bunches up too much, it breaks into foam.
const Waves = (() => {
  const T = THREE;
  // direction x, direction z, length in metres, height in metres
  const SET = [[.83, -.56, 88, 1.95], [.3, -.95, 59, 1.35], [.93, .37, 38, .92], [-.12, -.99, 25, .56], [.72, .69, 15.5, .31], [.93, -.36, 10, .15]].map(([x, z, l, a]) => { const q = Math.hypot(x, z), k = Math.PI * 2 / l; return { x: x / q, z: z / q, k, a, w: Math.sqrt(9.8 * k) * 1.2 }; });
  const CHOP = .92, n = v => v.toFixed(5), U = { ps: { value: Array.from({ length: 6 }, () => new T.Vector4(1e5, 1e5, 1, 0)) }, ph: { value: new Array(6).fill(99) }, t: { value: 0 }, live: { value: 0 }, cen: { value: new T.Vector2() } };
  const HEAD = `uniform float t,live,span;uniform vec2 cen;uniform sampler2D sh;
    const vec4 WA[6]=vec4[6](${SET.map(s => `vec4(${n(s.x)},${n(s.z)},${n(s.k)},${n(s.w)})`).join(',')});const float WH[6]=float[6](${SET.map(s => n(s.a)).join(',')});
    // Long crests bend a little, so they don't look like ruled lines.
    float turn(int i,vec2 p){vec2 d=WA[i].xy;return dot(d,p)*WA[i].z-WA[i].w*t+1.35*sin(dot(vec2(-d.y,d.x),p)*WA[i].z*.31+float(i)*2.1);}
    float landAt(vec2 p){return texture2D(sh,p/span+.5).r;}
    float calmAt(float land){return mix(1.,.13,smoothstep(.02,.8,land));}
    // Surf: lines of water that run at the beach, shrink and break.
    float surf(vec2 p,float land){float d=(1.-land)*63.75;return sin(d*.36+t*1.25+sin(p.x*.021)*1.7+sin(p.y*.026)*1.7);}`;
  const MOVE = `vec3 roll(vec2 p){float land=landAt(p),fade=(1.-smoothstep(205.,305.,length(p-cen)))*live,c=calmAt(land);vec3 o=vec3(0.);
      for(int i=0;i<6;i++){float h=WH[i]*c,a=turn(i,p);o.y+=h*sin(a);o.xz+=WA[i].xy*${CHOP}*h*cos(a);}
      float s=surf(p,land);o.y+=.42*smoothstep(.45,.75,land)*(1.-smoothstep(.93,1.,land))*max(0.,s);return o*fade;}`;

  // A grid that follows you, 4 metres a square, with four big flat pieces out to the horizon.
  const geo = (() => {
    const N = 156, S = 4, H = N * S / 2, B = 4600, P = [], I = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) P.push(i * S - H, 0, j * S - H);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; (i + j) % 2 ? I.push(a, c, b, b, c, d) : I.push(a, c, d, a, d, b); }
    for (const [x0, z0, x1, z1] of [[-B, -B, B, -H], [-B, H, B, B], [-B, -H, -H, H], [H, -H, B, H]]) { const o = P.length / 3; P.push(x0, 0, z0, x1, 0, z0, x0, 0, z1, x1, 0, z1); I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); return g;
  })();

  // Foam pattern: a lace of bubbles, made once. Red is the lace, green is soft patches.
  const foam = (() => {
    const N = 256, a = new Uint8Array(N * N * 4), rnd = (() => { let s = 7; return () => (s = Math.imul(s, 48271) % 2147483647, (s >>> 0) % 100000 / 100000); })(), layer = G => { const p = Array.from({ length: G * G }, () => [rnd(), rnd()]); return (u, v) => { u *= G; v *= G; const i = Math.floor(u), j = Math.floor(v); let f1 = 9, f2 = 9; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const q = p[((j + y + G) % G) * G + (i + x + G) % G], d = Math.hypot(i + x + q[0] - u, j + y + q[1] - v); if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; } return [f1, f2 - f1]; }; }, A = layer(9), B = layer(22), D = layer(5);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N, v = j / N, x = A(u, v), y = B(u, v), z = D(u, v), k = Math.max(Math.pow(1 - Math.min(1, x[1] * 2.6), 1.6), .8 * Math.pow(1 - Math.min(1, y[1] * 2.4), 1.8)); a.set([k * 255, Math.max(0, 1 - z[0] * 1.15) * 255, 0, 255], (j * N + i) * 4); }
    const t = new T.DataTexture(a, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  })();

  const sea = u => new T.ShaderMaterial({
    uniforms: Object.assign(u, U, { fo: { value: foam } }),
    vertexShader: `varying vec3 w;varying vec4 m;varying vec2 g0;varying float up;uniform mat4 mirM;${HEAD}${MOVE}
      void main(){vec4 p=modelMatrix*vec4(position,1.);g0=p.xz;m=mirM*p;vec3 o=roll(p.xz);up=o.y;p.xyz+=o;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 w;varying vec4 m;varying vec2 g0;varying float up;uniform float fogN,fogF,mirOn,warm;uniform sampler2D rip,mir,fo;uniform vec3 sunD,deep,shal,skyA,skyB,fogC;uniform float air;uniform vec4 ps[6];uniform float ph[6];${HEAD}${Air.GLSL}${Air.SKY}
      void main(){
        vec3 e=cameraPosition-w;float dist=length(e);e/=dist;float land=landAt(g0),c=calmAt(land),calm=1./(1.+dist*.0035);
        // The slope of the six waves, worked out for every pixel. Short ones fade out far away, so they don't flicker.
        vec2 g=vec2(0.);float bunch=0.;
        for(int i=0;i<6;i++){float k=WA[i].z,f=clamp(34./(k*dist),0.,1.),h=WH[i]*c*k*f,a=turn(i,g0);g+=WA[i].xy*h*cos(a);bunch+=${CHOP}*h*sin(a);}
        vec2 a=texture2D(rip,g0/62.+vec2(t*.013,t*.009)).xy-.5,b=texture2D(rip,g0/21.+vec2(-t*.03,t*.024)).xy-.5,s2=texture2D(rip,g0/7.3+vec2(t*.05,-t*.04)).yx-.5;
        vec2 fine=(a*.34+b*.3*calm+s2*.22*calm*calm)*mix(.35,1.,calm);
        vec3 n=normalize(vec3(-g.x*1.08+fine.x*1.2,1.,-g.y*1.08+fine.y*1.2));
        float patch0=texture2D(fo,g0/90.).g,d=(1.-land)*63.75,shallow=smoothstep(.3,1.,land)*smoothstep(.2,.95,land+(patch0-.5)*.16),fr=.03+.8*pow(1.-max(dot(n,e),0.),4.2);
        vec3 r=reflect(-e,n);r.y=abs(r.y);vec3 skyc;if(mirOn<.5)skyc=air>.5?airSky(vec3(r.x,max(r.y,.02),r.z)):mix(skyA,skyB,smoothstep(.02,.45,r.y));
        else{vec2 u=m.xy/m.w+(-g*.4+fine)*vec2(.13,.2)*calm;skyc=texture2D(mir,clamp(u,.002,.998)).rgb;fr=min(1.,fr*1.15+.06);}fr*=mix(.5,1.,smoothstep(14.,150.,dist));
        // Water colour: dark in the troughs, and sea green where low light shines through a crest.
        float top=smoothstep(-2.4,3.6,up);vec3 col=mix(deep*.42,deep*1.12,top);
        float through=pow(max(dot(-e,normalize(vec3(sunD.x,.05,sunD.z))),0.),3.)*smoothstep(.4,3.4,up)+smoothstep(1.2,4.,up)*.42;
        col=mix(col,mix(shal,vec3(.1,.75,.62),.4),clamp(through*.62,0.,.7));col=mix(col,shal,shallow*.78);
        col=mix(col,skyc,clamp(fr,0.,.94));
        float sp=pow(max(dot(r,sunD),0.),mix(260.,60.,smoothstep(80.,1200.,dist)));col+=mix(vec3(1.,.93,.78),vec3(1.,.62,.3),warm)*sp*1.35;
        // Foam: on crests that bunch up, and on the surf.
        vec2 drift=vec2(t*.35,-t*.25);vec4 f1=texture2D(fo,(g0+drift)/20.),f2=texture2D(fo,(g0-drift*.6)/61.);float patchy=f2.g,big=texture2D(fo,g0/233.+t*.0011).g,f3=texture2D(fo,(g0.yx+drift*.5)/9.5).r,lace=mix(f1.r,f3,smoothstep(.35,.65,big))*.62+f2.r*.3+patchy*.3;
        float cap=smoothstep(.3,.52,bunch+patchy*.12+(big-.5)*.22)*smoothstep(.34,.78,lace+smoothstep(.36,.6,bunch)*.34);
        float trail=smoothstep(.08,.4,bunch+.04)*smoothstep(.55,.98,lace*patchy*1.8)*.12*smoothstep(.4,.7,big);
        // Long white streaks, drawn out by the wind.
        vec2 wind=WA[0].xy,sq=vec2(dot(g0,wind)*.011-t*.05,dot(g0,vec2(-wind.y,wind.x))*.075);trail+=smoothstep(.62,.98,texture2D(fo,sq).g*1.2)*smoothstep(.3,.8,lace)*.1*c*mix(1.,.3,smoothstep(150.,700.,dist));
        float s=surf(g0,land),near=smoothstep(.55,.86,land),line=smoothstep(.86,1.,s+(a.x+b.y)*.7+(patch0-.5)*.5)*near*smoothstep(.12,.6,lace+patch0*.35),wash=smoothstep(-.2,.9,s)*smoothstep(.72,.95,land);
        float white=clamp(cap*.95*mix(1.,.6,smoothstep(300.,1200.,dist))+trail+line*(.12+.75*lace)+wash*smoothstep(.3,.7,lace)*.7+smoothstep(.955,.985,land+(b.x+a.y)*.05)*.85,0.,1.);
        float lit=.72+.36*max(dot(n,sunD),0.);col=mix(col,mix(vec3(.95,.98,1.),vec3(1.,.94,.92),warm)*lit*1.06,white*.95);
        // A soft shadow straight below each plane. It gets small and dark as the plane comes down, so you can judge your height.
        float dark=0.;for(int i=0;i<6;i++){vec2 q=g0-ps[i].xy;if(dot(q,q)>900.)continue;vec2 f=ps[i].zw;float hi=ph[i],so=1.1+hi*.085,al=dot(q,f),ac=abs(dot(q,vec2(-f.y,f.x)));
          float body=length(vec2(max(abs(al)-5.,0.),ac))-.9,wing=length(vec2(al+.2,max(ac-8.3,0.)))-1.2,eng=length(vec2(max(abs(al+.8)-2.2,0.),ac-1.8))-.8,m1=min(min(body,wing),eng);dark=max(dark,(1.-smoothstep(-so*.5,so,m1))*clamp(1.2-hi/80.,.0,.92));}
        col*=1.-dark*vec3(.86,.74,.58);
        col=air>.5?airBetween(col,-e,dist,cameraPosition.y):mix(col,fogC,smoothstep(fogN,fogF,dist)*.92);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });

  // Shadows lie on the moving water, not on a flat sheet.
  const shade = (m, u) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U, { sh: u.sh, span: u.span }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD + MOVE).replace('#include <begin_vertex>', 'vec3 transformed=position+roll((modelMatrix*vec4(position,1.)).xz);'); }; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -4; return m; };

  // Wakes: a low plane blows a white track onto the sea.
  const SEG = 46; let wakeM;
  const wake = (scene, u) => {
    wakeM = wakeM || new T.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, uniforms: { ...U, sh: u.sh, span: u.span, fo: { value: foam }, warm: u.warm },
      vertexShader: `attribute vec3 k;varying vec3 q;varying vec2 g0;${HEAD}${MOVE}void main(){q=k;g0=position.xz;vec3 p=position+roll(position.xz);p.y+=.1;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 q;varying vec2 g0;uniform sampler2D fo;uniform float warm;void main(){float wob=texture2D(fo,g0/34.).g-.4,x=abs(q.x+wob*.34*q.y),age=q.y,l=texture2D(fo,g0/17.).r*.7+texture2D(fo,g0/6.5).r*.5;
        float edge=smoothstep(.3,.78,x)*(1.-smoothstep(.78,1.,x))*(1.-age*.4),mid=(1.-smoothstep(.0,.75,x))*(1.-age)*(1.-age);float a=(edge*.8+mid*.75)*smoothstep(0.,.05,age)*smoothstep(.16+age*.4,.75+age*.3,l+.22*(1.-age))*q.z*(1.-age);
        gl_FragColor=vec4(mix(vec3(1.),vec3(1.,.86,.8),warm),clamp(a,0.,.92));
        #include <colorspace_fragment>
      }` });
    const g = new T.BufferGeometry(), I = [], a = (k, s) => { const b = new T.BufferAttribute(new Float32Array(SEG * 2 * s), s); g.setAttribute(k, b); return b; }, P = a('position', 3), K = a('k', 3); for (let i = 0; i < SEG - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(I);
    const m = new T.Mesh(g, wakeM); m.material.side = T.DoubleSide; m.frustumCulled = false; m.renderOrder = 2; scene.add(m); const pts = [];
    return {
      cut: () => { pts.length = 0; }, mesh: m,
      add: (x, z, dx, dz, y, dt, on) => {
        m.visible = on; if (!on) { pts.length = 0; return; } for (const p of pts) p.age += dt * .62; const f = pts[0];
        if (dt > 0 && (!f || Math.hypot(f.x - x, f.z - z) > 7)) { pts.unshift({ x, z, dx, dz, age: 0, s: Math.max(0, Math.min(1, (17 - y) / 11)) }); if (pts.length > SEG - 1) pts.pop(); }
        for (let i = 0; i < SEG; i++) { const p = i ? pts[Math.min(i - 1, pts.length - 1)] || { x, z, dx, dz, age: 1, s: 0 } : { x, z, dx, dz, age: 0, s: pts[0] ? pts[0].s * .6 : 0 }, w = 1.3 + Math.pow(Math.min(1, p.age), .8) * 13, a = Math.min(1, p.age); for (const q of [-1, 1]) { const j = i * 2 + (q > 0 ? 1 : 0); P.setXYZ(j, p.x - p.dz * w * q, 0, p.z + p.dx * w * q); K.setXYZ(j, q, a, p.s); } } P.needsUpdate = K.needsUpdate = true;
      }
    };
  };

  // The same sums in plain code, so boats float on the waves you see.
  const height = (x, z, t) => { let y = 0; SET.forEach((s, i) => { y += s.a * Math.sin((s.x * x + s.z * z) * s.k - s.w * t + 1.35 * Math.sin((-s.z * x + s.x * z) * s.k * .31 + i * 2.1)); }); return y; };
  const follow = (m, x, z) => { m.position.x = Math.round(x / 8) * 8; m.position.z = Math.round(z / 8) * 8; U.cen.value.set(m.position.x, m.position.z); };
    const top = SET.reduce((a, s) => a + s.a, 0);
  return { top, U, foam, geo, sea, shade, wake, height, follow };
})();
