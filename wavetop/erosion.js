// Wavetop: erosion noise. It turns plain peaks into slopes cut by running water.
// How it works: at each spot, find which way is downhill, then draw soft stripes that run that way.
// The stripes become gullies. Each pass uses the slope left by the pass before it, so small gullies branch off big ones.
// The graphics chip does the sums once, into a picture of the land. The game then reads that picture.
const Erosion = (() => {
  const T = THREE, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  // Height, slope and "how far up its peak" for every spot, before erosion.
  const base = (list, coneH, span, N) => {
    let H = new Float32Array(N * N).fill(-30); const F = new Float32Array(N * N), cell = span / N, pos = i => (i + .5) * cell - span / 2;
    for (const m of list) { const r = m.r * 1.3, a = v => clamp(Math.floor((v + span / 2) / cell), 0, N - 1); for (let j = a(m.z - r); j <= a(m.z + r); j++) for (let i = a(m.x - r); i <= a(m.x + r); i++) { const h = coneH(m, pos(i), pos(j)), k = j * N + i; if (h > H[k]) { H[k] = h; F[k] = clamp(h / m.h, 0, 1); } } }
    const soft = A => { const B = A.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; B[k] = (A[k] * 4 + (A[k - 1] + A[k + 1] + A[k - N] + A[k + N]) * 2 + A[k - N - 1] + A[k - N + 1] + A[k + N - 1] + A[k + N + 1]) / 16; } return B; };
    H = soft(H); const S = soft(soft(H)), D = new Float32Array(N * N * 4);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, l = j * N + Math.max(0, i - 1), r = j * N + Math.min(N - 1, i + 1), u = Math.max(0, j - 1) * N + i, d = Math.min(N - 1, j + 1) * N + i; D[k * 4] = H[k]; D[k * 4 + 1] = (S[r] - S[l]) / (2 * cell); D[k * 4 + 2] = (S[d] - S[u]) / (2 * cell); D[k * 4 + 3] = F[k]; }
    const t = new T.DataTexture(D, N, N, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return t;
  };

  const mat = new T.ShaderMaterial({
    glslVersion: T.GLSL3, depthTest: false, depthWrite: false, blending: T.NoBlending,
    uniforms: { b: { value: null }, n: { value: 1 }, span: { value: 1 }, size: { value: 80 }, deep: { value: 13 }, res: { value: 1 }, mode: { value: 0 } },
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `precision highp float;precision highp int;precision highp sampler2D;
    uniform sampler2D b;uniform float n,span,size,deep,res;uniform int mode;out vec4 o;
    vec2 hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
    vec4 land(vec2 w){vec2 p=clamp((w/span+.5)*n-.5,vec2(0.),vec2(n-1.001));ivec2 i=ivec2(p);vec2 f=fract(p);
      return mix(mix(texelFetch(b,i,0),texelFetch(b,i+ivec2(1,0),0),f.x),mix(texelFetch(b,i+ivec2(0,1),0),texelFetch(b,i+ivec2(1,1),0),f.x),f.y);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i).x,hash(i+vec2(1,0)).x,f.x),mix(hash(i+vec2(0,1)).x,hash(i+vec2(1,1)).x,f.x),f.y);}
    const float TURN=4.6;
    vec2 stripes(vec2 p,vec2 across){vec2 c=floor(p),f=p-c,s=vec2(0.);float w=0.;
      for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){vec2 g=vec2(x,y),d=f-g-(hash(c+g)-.5)*.9;float k=exp(-dot(d,d)*1.9),a=dot(d,across)*TURN;s+=k*vec2(cos(a),sin(a));w+=k;}
      s/=w;return s/max(length(s),.35);}
    void main(){
      vec2 w=mode==0?(gl_FragCoord.xy/res-.5)*span:((gl_FragCoord.xy-.5)/(res-1.)-.5)*span;
      vec2 bend=(vec2(vn(w/size*.8),vn(w/size*.8+31.7))-.5)*size*.5;
      vec4 l=land(w);float h=l.x;vec2 g=land(w+bend*.45).yz;g=mix(l.yz,g,.6);
      float keep=smoothstep(3.,48.,h)*(1.-.75*smoothstep(.86,1.,l.w)),cut=0.,tot=0.,cell=size,a=deep;
      for(int i=0;i<5;i++){
        float s=length(g);vec2 across=vec2(-g.y,g.x)/max(s,1e-4);
        vec2 q=stripes((w+bend)/cell+float(i)*17.3,across);float k=keep*smoothstep(.12,.8,s);
        h+=a*(q.x-1.)*.62*k;g+=-a*TURN/cell*q.y*across*k*.95;float e=pow(.6,float(i));cut+=(q.x*.5+.5)*e;tot+=e;
        cell*=.5;a*=.47;
      }
      cut/=tot;
      if(mode==1){float v=clamp((h+40.)/840.,0.,1.)*255.;o=vec4(floor(v)/255.,fract(v),cut,1.);return;}
      vec3 N=normalize(vec3(-g.x,1.,-g.y));o=vec4(N.x*.5+.5,N.z*.5+.5,cut,l.w);
    }`
  });
  const quad = (() => { const s = new T.Scene(), m = new T.Mesh(new T.PlaneGeometry(2, 2), mat); m.frustumCulled = false; s.add(m); const c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); return (ren, to, how = mat) => { m.material = how; const was = ren.getRenderTarget(); ren.setRenderTarget(to); ren.render(s, c); ren.setRenderTarget(was); }; })();

  // The land shader needs a lot of noise. Working it out for every dot, every frame, is slow, so two kinds are made once:
  // big patches (grass, rock layers, snow line) go into a picture of the land, and fine grit comes from one small tile that repeats.
  const HASH = 'float eh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float en(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(eh(i),eh(i+vec2(1,0)),f.x),mix(eh(i+vec2(0,1)),eh(i+vec2(1,1)),f.x),f.y);}float e3(vec3 p,vec3 N){vec3 a=N*N;return en(p.zy)*a.x+en(p.xz)*a.y+en(p.xy+7.)*a.z;}';
  const tile = (() => { const N = 256, D = new Uint16Array(N * N); let s = 11; for (let i = 0; i < N * N; i++) D[i] = T.DataUtils.toHalfFloat((s = s * 16807 % 2147483647) / 2147483647); const t = new T.DataTexture(D, N, N, T.RedFormat, T.HalfFloatType); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; })();
  const patches = new T.ShaderMaterial({
    glslVersion: T.GLSL3, depthTest: false, depthWrite: false, blending: T.NoBlending, uniforms: { h: { value: null }, eT: { value: null }, n: { value: 1 }, span: { value: 1 }, res: { value: 1 } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `precision highp float;precision highp sampler2D;uniform sampler2D h,eT;uniform float n,span,res;out vec4 o;${HASH}
      void main(){vec2 u=gl_FragCoord.xy/res,w=(u-.5)*span,p=clamp(u*(n-1.),vec2(0.),vec2(n-1.001));ivec2 i=ivec2(p);vec2 f=fract(p);
        float y=mix(mix(texelFetch(h,i,0).r,texelFetch(h,i+ivec2(1,0),0).r,f.x),mix(texelFetch(h,i+ivec2(0,1),0).r,texelFetch(h,i+ivec2(1,1),0).r,f.x),f.y);
        vec2 e=texelFetch(eT,ivec2(gl_FragCoord.xy),0).xy*2.-1.;vec3 N=vec3(e.x,sqrt(max(.02,1.-dot(e,e))),e.y),L=vec3(w.x,y,w.y);o=vec4(e3(L*.013+4.,N),e3(L*.045,N),e3(L*.21,N),1.);}`
  });

  // Paint: grass, rock, scree and snow, chosen by height, steepness and how deep the water cut.
  const paint = (tex, span, brown, pbr, big) => {
    const m = pbr ? new T.MeshStandardMaterial({ color: '#ffffff', roughness: .9, envMapIntensity: .7 }) : new T.MeshLambertMaterial({ color: '#ffffff' });
    m.onBeforeCompile = s => {
      s.uniforms.eT = { value: tex }; s.uniforms.eS = { value: span }; s.uniforms.eN3 = { value: big }; s.uniforms.eG = { value: tile };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLand;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vLand;uniform sampler2D eT,eN3,eG;uniform float eS;${HASH}
        // Fine noise from the tile, laid on from three sides, so steep ground gets round spots and not long smears.
        float gn(vec2 p){vec2 i=floor(p),f=fract(p);return texture2D(eG,(i+f*f*(3.-2.*f)+.5)/256.).r;}
        float g3(vec3 p,vec3 N){vec3 a=N*N;return gn(p.zy)*a.x+gn(p.xz)*a.y+gn(p.xy+7.)*a.z;}
        float calmer(float f,float d){float q=d*f*.0075;return 1./(1.+q*q);}`)
        .replace('#include <color_fragment>', `vec4 e=texture2D(eT,vLand.xz/eS+.5);vec2 exz=e.xy*2.-1.;vec3 eN=vec3(exz.x,sqrt(max(.02,1.-dot(exz,exz))),exz.y);
        vec3 big=texture2D(eN3,vLand.xz/eS+.5).rgb;float cut=e.z,up=e.w,n1=big.g,n2=big.b,flatness=eN.y;
        ${brown ? `vec3 c=mix(vec3(.2,.105,.07),vec3(.56,.33,.2),smoothstep(.3,.8,cut+n1*.2-.1));c=mix(c,vec3(.68,.46,.31),smoothstep(.62,.85,flatness)*.6);
        float led=fract((vLand.y+n1*46.)/31.);c*=.74+.36*smoothstep(.0,.16,led)-.12*smoothstep(.8,1.,led);
        c=mix(c,mix(vec3(.05,.13,.035),vec3(.17,.3,.07),smoothstep(.3,.75,cut+n2*.2)),1.-smoothstep(24.,92.,vLand.y+(n1-.5)*90.-(cut-.5)*46.));
        c=mix(c,mix(vec3(.62,.69,.86),vec3(.95),smoothstep(.25,.6,cut)),smoothstep(.62,.68,up+(flatness-.5)*.3+(n1-.5)*.18+(.6-cut)*.2));
        c=mix(vec3(.72,.58,.38),c,smoothstep(5.,13.,vLand.y+n2*6.));`
        : `float n0=big.r;vec3 grass=mix(vec3(.035,.13,.03),vec3(.11,.31,.05),smoothstep(.25,.8,cut)*.75+n1*.25);float tuft=g3(vLand*.42,eN);grass=mix(grass,vec3(.30,.36,.09),smoothstep(.6,.9,n2)*.35);grass*=mix(vec3(.72,.86,.9),vec3(1.22,1.08,.7),n0);grass*=.84+.32*smoothstep(.25,.7,tuft);
        vec3 rock=mix(vec3(.085,.075,.075),vec3(.33,.285,.25),smoothstep(.25,.85,cut)*.75+n2*.25);
        float bare=smoothstep(.41,.57,up+(cut-.5)*.4+(n1-.5)*.4+(n2-.5)*.16-(flatness-.42)*1.05);
        // Rock lies in layers: a lit ledge, then a dark line under it.
        float led=fract((vLand.y+n1*21.+n2*3.)/12.5);rock*=mix(1.,.76+.4*smoothstep(0.,.3,led)-.2*smoothstep(.6,1.,led),1./(1.+length(vViewPosition)*.0016)*smoothstep(.2,.7,n0*.5+n1*.5));rock=mix(rock,rock*vec3(1.18,1.,.84),n1);
        vec3 c=mix(grass,rock,bare);
        float snow=smoothstep(55.,120.,vLand.y+n1*40.)*smoothstep(.585,.68,up+(flatness-.5)*.34+(n1-.5)*.13+(.62-cut)*.2);c=mix(c,mix(vec3(.6,.69,.86),vec3(.93,.94,.97),smoothstep(.25,.6,cut)),snow);
        c=mix(vec3(.62,.49,.29),c,smoothstep(2.5,7.5,vLand.y+n2*3.));`}
        float near=1./(1.+dot(vViewPosition,vViewPosition)*.000012),dv=length(vViewPosition),k1=calmer(.62,dv),k2=calmer(1.7,dv),grit=.5;if(k1>.02)grit+=(g3(vLand*.62,eN)-.5)*k1*.6;if(k2>.02)grit+=(g3(vLand*1.7,eN)-.5)*k2*.4;diffuseColor.rgb=c*mix(${brown?'.45':'mix(.68,.42,bare)'},1.1,smoothstep(.18,.72,cut))*mix(1.,.7+.6*grit,near*.8);`)
        .replace('#include <normal_fragment_maps>', 'vec3 fp=vLand,fN=normalize(cross(dFdx(fp),dFdy(fp)));fN*=sign(fN.y);vec3 cN=normalize(mix(eN,fN,'+(brown?'.3':'.42')+'));normal=normalize((viewMatrix*vec4(cN,0.)).xyz);' + (pbr ? brown ? 'roughnessFactor=.88;' : `
          // PBR: dry rock is rough, gullies are damp, snow glints, the beach is wet.
          float damp=bare*(1.-snow)*(1.-smoothstep(.16,.5,cut)),wet=1.-smoothstep(1.2,4.,vLand.y);
          roughnessFactor=mix(mix(.93,.74,bare),.28,damp*.85);roughnessFactor=mix(roughnessFactor,.42,snow);roughnessFactor=mix(roughnessFactor,.46,wet);
          diffuseColor.rgb*=(1.-damp*.25)*(1.-wet*.45);
          float f1=calmer(1.6,dv),f2=calmer(4.,dv),f0=calmer(.5,dv),h=smoothstep(0.,.4,led)*1.1*(1.-smoothstep(.6,1.,led))*bare;if(f0>.02&&bare>.01)h+=g3(vLand*.5,eN)*2.6*f0*bare;if(f1>.02)h+=g3(vLand*1.55,eN)*mix(.45,1.1,bare)*f1;if(f2>.02)h+=g3(vLand*4.,eN)*mix(.12,.35,bare)*f2;h*=(1.-snow*.8)*(1.-wet*.7);
          vec3 p=-vViewPosition,sx=dFdx(p),sy=dFdy(p),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);
          normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(h)*r1+dFdy(h)*r2));
          float glint=snow*step(.985,eh(floor(vLand.xz*2.2)))*near;roughnessFactor=mix(roughnessFactor,.08,glint);` : ''))
        .replace('#include <emissivemap_fragment>', pbr ? '' : `totalEmissiveRadiance+=diffuseColor.rgb*${brown ? '.12' : '.09'};`);
    };
    m.customProgramCacheKey = () => 'eroded' + !!brown + !!pbr; return m;
  };

  // list of peaks in, eroded meshes out, plus heightAt for planting trees.
  const make = (ren, list, coneH, { span, grid, res, size, deep, brown, baseN = 768 }) => {
    const b = base(list, coneH, span, baseN), rt = new T.WebGLRenderTarget(res, res, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: 8, depthBuffer: false }), rh = new T.WebGLRenderTarget(grid, grid, { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    const u = mat.uniforms; u.b.value = b; u.n.value = baseN; u.span.value = span; u.size.value = size; u.deep.value = deep; u.res.value = res; u.mode.value = 0; quad(ren, rt); u.res.value = grid; u.mode.value = 1; quad(ren, rh);
    const px = new Uint8Array(grid * grid * 4), H = new Float32Array(grid * grid); ren.readRenderTargetPixels(rh, 0, 0, grid, grid, px); for (let i = 0; i < H.length; i++) H[i] = (px[i * 4] + px[i * 4 + 1] / 255) / 255 * 840 - 40; rh.dispose(); b.dispose();
    const ht = new T.DataTexture(H, grid, grid, T.RedFormat, T.FloatType), rp = new T.WebGLRenderTarget(res, res, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: 8, depthBuffer: false }), pu = patches.uniforms; ht.needsUpdate = true; pu.h.value = ht; pu.eT.value = rt.texture; pu.n.value = grid; pu.span.value = span; pu.res.value = res; quad(ren, rp, patches); ht.dispose();
    const step = span / (grid - 1), CH = 32, meshes = [], m = paint(rt.texture, span, brown, false, rp.texture);
    for (let cj = 0; cj < grid - 1; cj += CH) for (let ci = 0; ci < grid - 1; ci += CH) { // small tiles, so what is behind you is not drawn
      const P = [], No = [], I = [], id = new Map(), v = (i, j) => { const k = j * grid + i; if (!id.has(k)) { id.set(k, P.length / 3); P.push(i * step - span / 2, H[k], j * step - span / 2); const l = H[k - (i ? 1 : 0)], r = H[k + (i < grid - 1 ? 1 : 0)], a = H[k - (j ? grid : 0)], d = H[k + (j < grid - 1 ? grid : 0)], x = (l - r) / 2 / step, z = (a - d) / 2 / step, q = Math.hypot(x, 1, z); No.push(x / q, 1 / q, z / q); } return id.get(k); };
      for (let j = cj; j < Math.min(cj + CH, grid - 1); j++) for (let i = ci; i < Math.min(ci + CH, grid - 1); i++) { const k = j * grid + i; if (Math.max(H[k], H[k + 1], H[k + grid], H[k + grid + 1]) < -3) continue; const p = v(i, j), q = v(i + 1, j), r = v(i, j + 1), s = v(i + 1, j + 1); if (Math.abs(H[k] - H[k + grid + 1]) < Math.abs(H[k + 1] - H[k + grid])) I.push(p, r, s, p, s, q); else I.push(p, r, q, q, r, s); }
      if (!I.length) continue; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(No, 3)); g.setIndex(I); meshes.push(new T.Mesh(g, m));
    }
    const heightAt = (x, z) => { const u = clamp((x + span / 2) / step, 0, grid - 1.001), w = clamp((z + span / 2) / step, 0, grid - 1.001), i = Math.floor(u), j = Math.floor(w), k = j * grid + i, f = u - i, e = w - j; return (H[k] * (1 - f) + H[k + 1] * f) * (1 - e) + (H[k + grid] * (1 - f) + H[k + grid + 1] * f) * e; };
    return { meshes, heightAt, pbr: paint(rt.texture, span, brown, true, rp.texture) };
  };
  return { make };
})();
