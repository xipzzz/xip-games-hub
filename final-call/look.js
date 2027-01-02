// Final Call: loading, materials, light, reflections and the last steps of the picture.
const Look = (() => {
  const T = THREE, V3 = (x, y, z) => new T.Vector3(x, y, z), SUN = V3(0.5319128, 0.4255303, -0.7321152), SUNC = new T.Color(1, .52, .23), SUNK = 46; // one low evening sun, 25 degrees up
  const GAPS = '020031a00040208000060080200001000021e0220800008000082000820004240006210000000000200670840040001000002080402100000002040000048000400000a400780800001008400040020000b02800000000200c2000000000218e000010020c00880050000208000050010040880000000002818010000000000180300010020000a80100000008000001100008012080840c000000008000100048000001984050004040080002000200000000080000021000010001c14008000000240105002002000', GN = [26, 62]; // the roof as a grid of panes, 26 around and 62 along: 1 is a missing pane
  const gapBit = (i, j) => parseInt(GAPS[(i * 62 + j) >> 2], 16) >> (3 - (i * 62 + j) % 4) & 1;
  const lite = typeof PHONE !== 'undefined' && PHONE; // a phone or tablet: smaller files, one cheaper set of steps, the same station and the same light
  const lib = {}, tex = {}, U = { time: { value: 0 }, refl: { value: null }, reflM: { value: new T.Matrix4() }, res: { value: new T.Vector2(1, 1) }, reflOn: { value: 0 }, gap: { value: null }, sq: { value: 2 }, room: { value: 0 }, sf: { value: new T.Vector4() }, gunS: { value: null }, gunM: { value: new T.Matrix4() } };
  let ren, scene, cam, sun, level = 2, scale = 1, W = 1, H = 1;
  // ---------- loading ----------
  const TEX = ['light.jpg', ...['props'].flatMap(n => [n + '_bc.jpg', n + '_orm.jpg', n + '_nrm.jpg', n + '_wear.jpg']), ...['floor', 'slab', 'brick', 'stone', 'ballast', 'wood', 'paint'].flatMap(n => ['t_' + n + '_c.jpg', 't_' + n + '_n.jpg', 't_' + n + '_r.jpg']), 't_glass.jpg', 't_wear.jpg', 't_wear2.jpg'];
  const KITPIC = n => ['_bc.jpg', '_orm.jpg', '_nrm.jpg', '_wear.jpg'].map(k => n + k); let fetchPic, fetchPack;
  const loadKit = n => lib[n] ? Promise.resolve() : Promise.all([...KITPIC(n).map(f => fetchPic(f)), fetchPack(n)]); // the other robot comes later, while you look at this one
  const load = async (step, bot) => {
    let n = 0; const packs = [bot, 'props', 'station'], mine = [...TEX, ...KITPIC(bot)], all = mine.length + packs.length * 2; // The big rifle in front of your eyes is fetched only when you ask for that view with V. A phone has no V, so it never needs it.
    let tick = x => { step(++n / all); return x; };
    fetchPic = async f => { const t = await new T.TextureLoader().loadAsync((lite ? 'phone/' : 'web/') + f.replace('.jpg', '.webp')); t.anisotropy = lite ? /^t_(floor|slab)/.test(f) ? 4 : 2 : 8; if (/_bc|_c\.|light/.test(f)) t.colorSpace = T.SRGBColorSpace; if (/^t_/.test(f)) t.wrapS = t.wrapT = T.RepeatWrapping; if (f === 'light.jpg') { t.generateMipmaps = false; t.minFilter = T.LinearFilter; } tex[f.replace('.jpg', '')] = t; tick(); };
    fetchPack = async f => { const r = await fetch((lite ? 'phone/' : 'web/') + f + '.json'); if (!r.ok) throw Error(f); const j = await r.json(); tick(); const t = atob(j.z), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); const u = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); tick(); lib[f] = j.m.map(m => ({ ...m, geo: geometry(m, u) })); };
    await Promise.all([...mine.map(fetchPic), ...packs.map(fetchPack)]); tick = () => { };
  };
  const geometry = (m, b) => {
    const g = new T.BufferGeometry(), q = new Int16Array(b, m.p, m.n * 4), p = new Float32Array(m.n * 3); for (let i = 0; i < m.n; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = q[i * 4 + k] / 32767 * m.k + m.c[k];
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(b, m.nr, m.n * 4), 4, true));
    const nr = new Int8Array(b, m.nr, m.n * 4);
    if (m.uv === undefined) { const u = new Float32Array(m.n * 2); for (let i = 0; i < m.n; i++) { const x = Math.abs(nr[i * 4]), y = Math.abs(nr[i * 4 + 1]), z = Math.abs(nr[i * 4 + 2]); u[i * 2] = x > y && x >= z ? p[i * 3 + 2] : p[i * 3]; u[i * 2 + 1] = y >= x && y > z ? p[i * 3 + 2] : p[i * 3 + 1]; } g.setAttribute('uv', new T.BufferAttribute(u, 2)); } else g.setAttribute('uv', m.uf ? new T.BufferAttribute(new Float32Array(b, m.uv, m.n * 2), 2) : new T.BufferAttribute(new Uint16Array(b, m.uv, m.n * 2), 2, true));
    if (m.uv2 !== undefined) g.setAttribute('uv1', new T.BufferAttribute(new Uint16Array(b, m.uv2, m.n * 2), 2, true));
    if (m.col !== undefined) g.setAttribute('vl', new T.BufferAttribute(new Uint8Array(b, m.col, m.n * 4), 4, true));
    if (m.L) { g.userData.L = m.L; g.setDrawRange(...m.L[0]); } if (m.w !== undefined) return corners(g, m, b);
    g.setIndex(new T.BufferAttribute(m.i32 ? new Uint32Array(b, m.i, m.t) : new Uint16Array(b, m.i, m.t), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  };
  // Every point of a painted part learns how far it is from the nearest outside corner. Big triangles get their own points for this, tiny ones count as corner.
  const corners = (g, m, b) => {
    const ix = m.i32 ? new Uint32Array(b, m.i, m.t) : new Uint16Array(b, m.i, m.t), F = new Uint8Array(b, m.w, m.t / 3), P = g.attributes.position.array; let big = 0; for (const f of F) if (f !== 8) big++;
    const n = m.n + big * 3, from = new Uint32Array(n), D = new Float32Array(n * 3).fill(m.cls ? .03 : .06), I = new Uint32Array(m.t); for (let i = 0; i < m.n; i++) from[i] = i; let v = m.n;
    for (let t = 0; t < F.length; t++) { const a = ix[t * 3], c = ix[t * 3 + 1], d = ix[t * 3 + 2], f = F[t]; if (f === 8) { I[t * 3] = a; I[t * 3 + 1] = c; I[t * 3 + 2] = d; continue; }
      const q = [a, c, d], L = (i, j) => Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]), l = [L(c, d), L(d, a), L(a, c)], s = (l[0] + l[1] + l[2]) / 2, A2 = 2 * Math.sqrt(Math.max(0, s * (s - l[0]) * (s - l[1]) * (s - l[2])));
      for (let k = 0; k < 3; k++) { from[v] = q[k]; for (let e = 0; e < 3; e++) D[v * 3 + e] = f >> e & 1 ? (e === k ? A2 / Math.max(l[e], 1e-6) : 0) : 9; I[t * 3 + k] = v++; } }
    const o = new T.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) { const S = a.itemSize, R = new a.array.constructor(n * S), A = a.array; for (let i = 0; i < n; i++) for (let j = 0; j < S; j++) R[i * S + j] = A[from[i] * S + j]; o.setAttribute(k, new T.BufferAttribute(R, S, a.normalized)); }
    o.setAttribute('ed', new T.BufferAttribute(D, 3)); o.setIndex(new T.BufferAttribute(I, 1)); o.computeBoundingSphere(); o.computeBoundingBox(); return o;
  };
  // ---------- wear ----------
  // Paint chips where noise plus "how close is a corner" passes a limit. Under it: bright steel where hands and boots rub, rough rust where nothing does.
  // A value just outside a thin shape's edge can turn into "not a number", and Macs draw that as a black dot with a white glow. Catch it by its bits.
  const BAD = 'bool broken(vec3 c){uvec3 b=floatBitsToUint(c)&0x7f800000u;return b.x==0x7f800000u||b.y==0x7f800000u||b.z==0x7f800000u;}\n';
  const WXV = 'centroid varying vec3 vWp,vWn,vWw;\n#ifdef WK_ED\nattribute vec3 ed;centroid varying vec3 vEd;\n#endif\n', WXV2 = '#include <begin_vertex>\nvWp=position;vWn=normal;vec4 wq=vec4(position,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWw=(modelMatrix*wq).xyz;\n#ifdef WK_ED\nvEd=ed;\n#endif\n';
  const WXF = `#define COOL vec3(1.28,1.52,2.02)
centroid varying vec3 vWp,vWn,vWw;uniform sampler2D wA,wB;uniform float uT;
#ifdef WK_ED
centroid varying vec3 vEd;
#endif
#ifdef WK_MAP
uniform sampler2D wM;
#endif
vec2 wxUv(vec3 p,vec3 n){n=abs(n);return n.y>n.x&&n.y>=n.z?p.xz:n.x>n.z?p.zy:p.xy;}
float wxH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 wxBump(vec3 p,vec3 n,float h){vec3 a=dFdx(p),b=dFdy(p),r=cross(b,n),q=cross(n,a);float d=dot(a,r);vec3 g=(dFdx(h)*r+dFdy(h)*q)/(abs(d)<1e-9?1e-9:d);float l=length(g),px=max(length(a),length(b));g*=min(1.,.85/max(l,1e-5))*(1.-smoothstep(.003,.014,px/WS*2.4));return normalize(n-g);}
`;
  const WXM = `#include <normal_fragment_maps>
  {vec3 vp=-vViewPosition;float dist=length(vp),near=1.-smoothstep(9.,26.,dist)*1.;
#if WK==1 || WK==3 || WK==4 || WK==5
   vec2 q=wxUv(vWp,vWn);vec3 a=texture2D(wA,q/WS).rgb,c=texture2D(wA,q/(WS*3.7)+.37).rgb;float run=texture2D(wB,q/(WS*1.3)).b;
   float edge=0.,paint=1.,bare=0.,crev=0.;
#ifdef WK_ED
   edge=1.-clamp(min(vEd.x,min(vEd.y,vEd.z))/WR,0.,1.);
#endif
#ifdef WK_MAP
   vec3 wm=texture2D(wM,vMapUv).rgb;edge=max(edge,smoothstep(.10,.50,wm.r));paint=smoothstep(.62,.80,wm.g);bare=smoothstep(.22,.38,wm.g)*(1.-paint);crev=wm.b;
#endif
#ifdef WK_BARE
   paint=0.;bare=1.;crev=.75*(1.-smoothstep(.55,.85,abs(vWn.y)*step(0.,vWn.y)));
#endif
   float f=a.r+edge*WE+(c.g-.5)*.34,T0=1.06,w=.018+fwidth(f)*.6;
   float chip=smoothstep(T0,T0+w,f)*paint,ring=smoothstep(T0-.05,T0-.01,f)*paint*(1.-chip);
   float scr=a.b*smoothstep(.34,.56,c.r*.5+c.g*.5+edge*.2)*smoothstep(22.,8.,dist);
#endif
#if WK==1
#ifndef RB
#define RB 0.
#endif
#ifndef CL
#define CL 1.
#endif
   float ru=smoothstep(.30,.52,-RB+c.g*.62+a.g*.30+(1.-edge)*.16+crev*.30-smoothstep(.0,.35,f-T0)*edge*.24);
   float rb=bare*smoothstep(.60,.74,a.g*.45+c.g*.40+crev*.45+a.r*.12)*CL;
   vec3 rustc=mix(vec3(.115,.036,.014),vec3(.36,.125,.036),smoothstep(.15,.85,a.r*.6+a.g*.4)),steel=vec3(.56,.545,.52)*(.82+.25*a.g);
   float stain=paint*(1.-chip)*smoothstep(.55,.95,run*.55+c.g*.45+edge*.12)*.55+paint*(1.-chip)*crev*.25;stain*=CL;
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.52,.36,.25)+vec3(.035,.012,.003),stain);roughnessFactor=mix(roughnessFactor,.86,stain*.8);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.55+vec3(.20,.185,.165),ring*.55);
   float sp=scr*paint*(1.-chip);diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*1.5+.05,steel,smoothstep(.55,.8,scr)),sp*.8);metalnessFactor=mix(metalnessFactor,1.,sp*smoothstep(.55,.8,scr));roughnessFactor=mix(roughnessFactor,.36,sp*.7);
   vec3 uc=mix(steel,rustc,ru);diffuseColor.rgb=mix(diffuseColor.rgb,uc,chip);metalnessFactor=mix(metalnessFactor,1.-ru,chip);roughnessFactor=mix(roughnessFactor,mix(.20+.16*a.r-.05*scr,.93,ru),chip);
   roughnessFactor=mix(roughnessFactor,clamp(roughnessFactor*(.62+.6*c.g)+(a.r-.5)*.14+scr*.18,.12,1.),bare);diffuseColor.rgb*=1.+bare*(scr*.35+(a.g-.5)*.22);
   diffuseColor.rgb=mix(diffuseColor.rgb,rustc,rb);metalnessFactor*=1.-rb*.92;roughnessFactor=mix(roughnessFactor,.94,rb);
   normal=mix(normal,wxBump(vp,normal,(-chip+(chip*ru+rb)*(.35+.9*a.r)*.6-scr*.16*(paint+bare))*WD),near);
#endif
#if WK==5
   diffuseColor.rgb*=.62+.60*a.g+edge*.2;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.17,.12),smoothstep(.72,.95,c.g*.7+a.r*.3)*.55);roughnessFactor=clamp(roughnessFactor+.30*(1.-a.g)+.12*(a.r-.5)-.05+scr*.12,.14,1.);
#endif
#if WK==3
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.33,.225)*(.7+.6*a.g),chip*.85);roughnessFactor=mix(roughnessFactor,.88,chip);diffuseColor.rgb*=1.+scr*.55-smoothstep(.6,.95,run)*.35;roughnessFactor=clamp(roughnessFactor-.18*c.g,.2,1.);normal=mix(normal,wxBump(vp,normal,(-chip-scr*.3)*WD),near);
#endif
#if WK==4
   float ck=texture2D(wB,q/(WS*1.9)).r*smoothstep(.5,.75,c.g);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.28+.03,chip*.8);diffuseColor.rgb*=(1.-.55*smoothstep(.5,.98,run*.6+c.g*.4))*(1.-ck*.75)*(.82+.32*a.g);roughnessFactor=clamp(roughnessFactor+.1-.22*smoothstep(.6,.95,run),.3,1.);normal=mix(normal,wxBump(vp,normal,(-chip*1.4-ck)*WD),near);
#endif
#if WK==2
   // plaster over brick, broken away in big flakes
   vec2 q=wxUv(vWp,vWn);if(vWp.y>.95){vec3 a=texture2D(wA,q/2.1).rgb,c=texture2D(wA,q/9.7+.21).rgb;vec3 k=texture2D(wB,q/3.4).rgb;
   float f=c.g*.82+a.r*.065+a.g*.145+smoothstep(1.0,3.6,vWp.y)*.13-.115*k.r,w=.006+fwidth(f)*.7,pl=smoothstep(PT,PT+w,f),rn=1.-smoothstep(PT+w,PT+.055,f),sh=smoothstep(PT-.05,PT,f)*(1.-pl);
   vec3 pc=mix(vec3(.56,.50,.385),vec3(.46,.405,.31),a.g)*(1.-.10*(a.r-.5));float gr=smoothstep(.45,.95,k.b*.55+c.r*.25+(1.-smoothstep(1.,2.6,vWp.y))*.42);pc=mix(pc,pc*vec3(.50,.43,.34),gr*.8);pc=mix(pc,vec3(.30,.275,.24)*(.7+.6*a.r),rn*.85);pc*=1.-.7*k.r;
   diffuseColor.rgb*=1.-sh*.55;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.6+vec3(.13,.12,.10),(1.-pl)*smoothstep(.55,.8,a.g)*.55);
   diffuseColor.rgb=mix(diffuseColor.rgb,pc,pl);roughnessFactor=mix(roughnessFactor,.90,pl);vec3 pn=wxBump(vp,nonPerturbedNormal,(a.r*.05+a.g*.05-k.r*.25-rn*.35)*.03);normal=normalize(mix(normal,pn,pl));normal=mix(normal,wxBump(vp,normal,pl*.03),near);}
#endif
#ifdef WK_FLOOR
   vec3 fa=texture2D(wA,vWp.xz/3.1).rgb,fc=texture2D(wA,vWp.zx/11.3).rgb,fk=texture2D(wB,vWp.xz/4.8).rgb,fp=texture2D(wB,vWp.xz/15.7+vec2(PUX,PUY)).rgb;vec2 cell=floor(vWp.xz/1.2);float h=wxH(cell);
   float dirt=clamp(smoothstep(.34,.80,fc.g*.55+fa.g*.30+h*.22),0.,1.),ck=fk.r*step(.62,h);
   diffuseColor.rgb*=mix(vec3(1.06),vec3(.50,.44,.35),dirt*.85)*(1.-.75*ck)*(.93+.14*h);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.125,.095),smoothstep(.70,.93,fa.r*.45+fc.g*.55)*.45);diffuseColor.rgb*=1.+fa.b*.30*(1.-dirt)*smoothstep(14.,5.,dist);
   roughnessFactor=clamp(roughnessFactor+.10+.42*dirt+.10*(fa.r-.5)+ck*.3-fa.b*.0,.12,1.);normal=wxBump(vp,normal,-ck*.006*near);
   float pf=fp.g*.92+(fa.g-.5)*.10+(fa.r-.5)*.022;for(int i=0;i<4;i++){vec3 e=i==0?vec3(-2.3,-.3,1.5):i==1?vec3(2.7,.6,1.15):i==2?vec3(-5.6,5.2,1.0):vec3(5.4,-1.3,.9);vec2 z=(vWp.xz-e.xy)/e.z*vec2(.72,1.15);pf=max(pf,pf*.32+.66*exp(-dot(z,z)*.42));}float wet=smoothstep(.62,.76,pf),pud=smoothstep(.748,.760+fwidth(pf)*.5,pf);wxP=pud;
   diffuseColor.rgb*=mix(1.,.50,wet)*mix(1.,.40,pud);roughnessFactor=mix(mix(roughnessFactor,roughnessFactor*.62,wet),.055,pud);
   if(pud>.01){vec2 dc=floor(vWp.xz/1.7),dp=(dc+.3+.4*vec2(wxH(dc),wxH(dc+7.)))*1.7,dv=vWp.xz-dp;float r=length(dv)+1e-4,t=fract(uT*.42+wxH(dc+3.)),on=step(.55,wxH(dc+11.+floor(uT*.42+wxH(dc+3.)))),rr=t*1.1,rp=on*sin((r-rr)*46.)*exp(-pow((r-rr)*9.,2.))*(1.-t)*.085;vec2 wv=vec2(sin(vWp.x*7.+uT*.9+vWp.z*3.),cos(vWp.z*8.-uT*.7+vWp.x*2.))*.0035+dv/r*rp;
    vec3 pn=normalize((viewMatrix*vec4(wv.x,1.,wv.y,0.)).xyz);normal=normalize(mix(normal,pn,pud));}
#endif
  }`;
  // ---------- sunlight ----------
  // From a point, walk towards the sun up to the curved roof and see which pane is there. Sooty glass lets only a few percent through, a missing pane lets it all in.
  // The further the light has travelled from the pane, the softer the edge of the patch.
  const ROOF = `uniform sampler2D sGap;
float gapAt(ivec2 i,int o){if(i.y<0||i.y>61||i.x<0||i.x>12)return 0.;return texelFetch(sGap,ivec2(i.x+o,i.y),0).r;}
vec4 roofAt(vec3 p){const vec3 L=SD_;vec2 e=vec2(p.x/23.06,(p.y-8.)/13.06),d=vec2(L.x/23.06,L.y/13.06);float a=dot(d,d),b=dot(e,d),c=dot(e,e)-1.,D=b*b-a*c;if(c>.25||D<0.)return vec4(-1.);
 float t=(-b+sqrt(D))/a;vec3 h=p+L*t;if(h.z>14.||h.z<-110.)return vec4(-1.);if(h.y<8.)return vec4(-2.);float g=degrees(atan((h.y-8.)/13.06,h.x/23.06)),o=step(90.,g),u=(g-mix(30.,98.,o))*.25;if(u<-.02||u>13.02)return vec4(-2.);u=clamp(u,0.,12.999);return vec4(u,(14.-h.z)*.5,t,o*13.);}
float roofT(vec3 p){vec4 r=roofAt(p);if(r.w<0.)return r.w<-1.5?0.:1.;vec2 w=clamp(vec2(r.z*.0055,r.z*.0045),.02,.95),f=fract(r.xy),k=max(clamp(.5-f/w,0.,.5),clamp(.5-(1.-f)/w,0.,.5));ivec2 i=ivec2(floor(r.xy)),n=ivec2(f.x<.5?-1:1,f.y<.5?-1:1);int o=int(r.w+.5);
 float g=mix(mix(gapAt(i,o),gapAt(i+ivec2(n.x,0),o),k.x),mix(gapAt(i+ivec2(0,n.y),o),gapAt(i+n,o),k.x),k.y),s=.02+.045*fract(sin(dot(vec2(i),vec2(127.1,311.7))+r.w)*43758.5453);return mix(s,1.,g);}
`.replace('SD_', `vec3(${SUN.x},${SUN.y},${SUN.z})`);
  const SHP = T.ShaderChunk.shadowmap_pars_fragment.replace('float getShadow(', 'float getShadowPlain(') + '\n' + ROOF + `
uniform int uSQ;uniform vec4 uSF;
#ifdef WK_GUN
uniform sampler2D sGun;uniform mat4 mGun;
#endif
vec2 vogel(int i,float n,float a){float r=sqrt((float(i)+.5)/n),t=float(i)*2.39996+a;return r*vec2(cos(t),sin(t));}
float gNL=1.;
float getShadow(sampler2D m,vec2 ms,float bias,float rad,vec4 sc){
  if(gNL<=0.)return 0.; // turned away from the sun: nothing to work out
  float T=uRoom>.5?1.:roofT(vWw),turn=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 c=sc.xyz/sc.w,dx=dFdx(c),dy=dFdy(c);
#ifdef WK_GUN
  {vec3 wn=normalize(cross(dFdx(vWw),dFdy(vWw)));vec3 g=(mGun*vec4(vWw+wn*.0012,1.)).xyz;if(all(greaterThan(g,vec3(0.)))&&all(lessThan(g,vec3(1.)))){float q=0.;for(int i=0;i<10;i++)q+=step(g.z-.0006,unpackRGBAToDepth(texture2D(sGun,g.xy+vogel(i,10.,turn)*.0024)));T*=q*.1;}}
#endif
  if(any(lessThan(c,vec3(0.)))||any(greaterThan(c,vec3(1.))))return T;
  float det=dx.x*dy.y-dx.y*dy.x;vec2 gr=abs(det)<1e-13?vec2(0.):vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/det;gr*=min(1.,5./max(length(gr),1e-4));vec2 px=1./ms;
  if(T<=0.)return 0.;
  if(uSQ==0||T<.12){float q=0.;for(int i=0;i<5;i++){vec2 o=vogel(i,5.,turn)*px*1.7;q+=step(c.z+dot(o,gr)-bias,unpackRGBAToDepth(texture2D(m,c.xy+o)));}return T*q*.2;}
  // first find how far away the thing that blocks the sun is, then blur by that much: sharp at the foot, soft at the end
  float NB=uSQ>1?10.:6.,NP=uSQ>1?22.:12.,s=0.,k=0.;vec2 R=uSF.xy*.40;
  for(int i=0;i<10;i++){if(float(i)>=NB)break;vec2 o=vogel(i,NB,turn)*R;float z=unpackRGBAToDepth(texture2D(m,c.xy+o));if(z<c.z+dot(o,gr)-bias*2.){s+=z;k+=1.;}}
  if(k<.5)return T;if(k>NB-.5&&(c.z-s/k)*uSF.z>.6)return 0.; // nothing blocks the sun here, or everything does
  vec2 w=max(px*1.3,uSF.xy*min(.40,(c.z-s/k)*uSF.z*.0115));float q=0.;
  for(int i=0;i<22;i++){if(float(i)>=NP)break;vec2 o=vogel(i,NP,turn)*w;q+=step(c.z+dot(o,gr)-bias*1.5,unpackRGBAToDepth(texture2D(m,c.xy+o)));}
  return T*q/NP;}
`;
  // the phone's shadow: the same roof panes and the same map, with five looks and no second search for softness
  const SHPL = T.ShaderChunk.shadowmap_pars_fragment.replace('float getShadow(', 'float getShadowPlain(') + '\n' + ROOF + `
float gNL=1.;
float getShadow(sampler2D m,vec2 ms,float bias,float rad,vec4 sc){
  if(gNL<=0.)return 0.;float T=uRoom>.5?1.:roofT(vWw);if(T<=.03)return T;vec3 c=sc.xyz/sc.w;if(any(lessThan(c,vec3(0.)))||any(greaterThan(c,vec3(1.))))return T;
  vec3 dx=dFdx(c),dy=dFdy(c);float det=dx.x*dy.y-dx.y*dy.x;vec2 gr=abs(det)<1e-13?vec2(0.):vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/det;gr*=min(1.,5./max(length(gr),1e-4));
  float a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),q=0.;vec2 r=vec2(cos(a),sin(a))/ms*1.25,o=r*.2;q+=step(c.z+dot(o,gr)-bias,unpackRGBAToDepth(texture2D(m,c.xy+o)));
  for(int i=0;i<4;i++){q+=step(c.z+dot(r,gr)-bias,unpackRGBAToDepth(texture2D(m,c.xy+r)));r=vec2(-r.y,r.x);}return T*q*.2;}
`;
  const EPAR = T.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );', `reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			if(uRoom<.5){vec3 bmn=vec3(-22.9,-1.2,-112.),bmx=vec3(22.9,20.6,14.2),bp=clamp(vWw,bmn+.05,bmx-.05),bt=max((bmx-bp)/reflectVec,(bmn-bp)/reflectVec);float bk=min(bt.x,min(bt.y,bt.z));reflectVec=normalize(bp+reflectVec*bk-vec3(0.,4.5,-7.));}`); // the room picture is stretched onto the hall's real walls, so reflections sit in the right place
  if (EPAR === T.ShaderChunk.envmap_physical_pars_fragment) console.warn('reflection patch missed');
  // a blast light that is off is skipped, instead of being worked out and adding nothing
  const LITE = '/*sun*/\n' + T.ShaderChunk.lights_fragment_begin.replace('getPointLightInfo( pointLight, geometryPosition, directLight );', 'if(dot(pointLight.color,vec3(1.))>1e-4){getPointLightInfo( pointLight, geometryPosition, directLight );').replace(/(getPointLightInfo[\s\S]*?RE_Direct\([^;]*;)/, '$1}'); if (!LITE.includes('1e-4')) console.warn('light patch missed');
  // Building a drawing program is slow, most of all on a phone. So the numbers of a material travel beside the program, so dozens of materials share a few programs.
  const NUM = ['WS', 'WE', 'WR', 'WD', 'PT', 'RB', 'CL', 'PUX', 'PUY'], NUM0 = { WS: 2.4, WE: 0, WR: .06, WD: .006, PT: .6, RB: 0, CL: 1, PUX: 0, PUY: 0 };
  const wear = (m, d) => { const k = {}; for (const n in d) if (!NUM.includes(n) && !(lite && n === 'WK_ED')) k[n] = d[n]; m.defines = { ...m.defines, ...k }; m.userData.num = Object.fromEntries(NUM.map(n => [n, { value: +(d[n] ?? NUM0[n]) }])); };
  const NUMF = 'uniform float WS,WE,WR,WD,PT,uRB,uCL,PUX,PUY;\n#define RB uRB\n#define CL uCL\n';
  const worn = (s, o, m) => {
    for (const n of NUM) s.uniforms[n === 'RB' || n === 'CL' ? 'u' + n : n] = m.userData.num[n];
    Object.assign(s.uniforms, { sGap: U.gap, uSQ: U.sq, uSF: U.sf, uRoom: U.room, sGun: U.gunS, mGun: U.gunM, wA: { value: tex.t_wear }, wB: { value: tex.t_wear2 }, uT: U.time }); if (o.map) s.uniforms.wM = { value: o.map };
    s.vertexShader = WXV + s.vertexShader.replace('#include <begin_vertex>', WXV2);
    s.fragmentShader = NUMF + BAD + 'uniform float uRoom;\n' + (lite ? WXF.replace(/vec3 wxBump[\s\S]*$/, 'vec3 wxBump(vec3 p,vec3 n,float h){return n;}\n') : WXF) + 'float wxP=0.;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', WXM).replace('#include <envmap_physical_pars_fragment>', EPAR).replace('#include <shadowmap_pars_fragment>', lite ? SHPL : SHP).replace('#include <lights_fragment_begin>', LITE).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>').replace('/*sun*/', '#if NUM_DIR_LIGHTS > 0\ngNL=dot(normal,directionalLights[0].direction);\n#endif\n').replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif(broken(gl_FragColor.rgb))gl_FragColor.rgb=vec3(.02);gl_FragColor.rgb=clamp(gl_FragColor.rgb,0.,60.);');
  };
  const WK = (k, s = 2.4, e = .52, r = .06, d = .006, x = {}) => ({ WK: k, WS: s.toFixed(3), WE: e.toFixed(3), WR: r.toFixed(3), WD: d.toFixed(5), ...x });
  const KIND = { iron: WK(1, 2.0, .50, .06), ironc: WK(1, 2.0, .50, .06), roofm: WK(1, 2.6, .52, .10), trainA: WK(1, 2.6, .52, .12), trainB: WK(1, 2.6, .52, .12), dark: WK(1, 2.2, .46, .06), redp: WK(1, 1.8, .52, .07), yellow: WK(4, 1.7, 0, .06, .003), wood: WK(3, .9, .46, .03, .002), case1: WK(3, .8, .5, .05, .002), case2: WK(1, .8, .52, .05, .002), stone: WK(4, 3.1, .40, .08, .008), edge: WK(4, 3.1, .42, .08, .008), poster: WK(3, 1.6, .42, .06, .002), rail: WK(1, 1.6, 0, .06, .004, { WK_BARE: 1 }), brass: WK(5, .9, 0), brick: WK(2, 2.4, .5, .06, .006, { PT: '.600' }) };
  // ---------- materials ----------
  // The hall's soft light was worked out once by a slow, exact light program and saved as a picture. The sun itself stays live, so the robot can cast shadows.
  const baked = (o, kind) => {
    const m = new T.MeshStandardMaterial(o); if (kind === 'lm') { m.lightMap = tex.light; m.lightMap.channel = 1; m.lightMapIntensity = 4 * Math.PI; }
    const wk = o.userData?.wear; wear(m, { ...(wk || { WK: 0, WS: '2.4' }), ...(o.userData?.floor ? { WK_FLOOR: 1, PUX: (o.userData.pu?.[0] || 0).toFixed(3), PUY: (o.userData.pu?.[1] || 0).toFixed(3) } : {}) });
    m.onBeforeCompile = s => {
      worn(s, {}, m);
      if (kind === 'vc') { s.vertexShader = 'attribute vec4 vl;centroid varying vec4 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=vl;'); s.fragmentShader = 'centroid varying vec4 vL;\n' + s.fragmentShader; }
      if (o.userData?.room) { // a lit room behind the glass: warm lamp pools, a dim floor and soft shapes, seen a little deeper than the pane
        s.vertexShader = 'varying vec3 vRp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRp=position;');
        s.fragmentShader = `varying vec3 vRp;
float rh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1.,0.)),f.x),mix(rh(i+vec2(0.,1.)),rh(i+1.),f.x),f.y);}
` + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {vec3 rv=normalize(vRp-cameraPosition);vec3 rp=vRp+rv*.9;float q=rp.x+rp.z,y=rp.y;float lampx=(fract(q*.45)-.5)/.45;float pool=exp(-(lampx*lampx*1.1+(y-3.3)*(y-3.3)*.35));
        float qi=floor(q*1.35),qf=fract(q*1.35),hh=.7+1.5*rh(vec2(qi,3.)),shp=(1.-smoothstep(hh-.07,hh+.07,y))*smoothstep(0.,.10,qf)*smoothstep(1.,.90,qf);
        totalEmissiveRadiance*=mix(vec3(1.),vec3(1.,.93,.82),shp)*(.42+.30*rn(vec2(q*.8,y*.7))+.75*pool)*(1.-.42*shp);}`); }
      if (o.userData?.floor) { Object.assign(s.uniforms, { uRefl: U.refl, uRes: U.res, uOn: U.reflOn }); s.fragmentShader = 'uniform sampler2D uRefl;uniform vec2 uRes;uniform float uOn;\n' + s.fragmentShader; }
      if (kind === 'vc') s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.55+.9*max(vL.a,0.);');
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{vec3 ol=outgoingLight-totalEmissiveRadiance;float gl=max(max(ol.r,ol.g),ol.b),gm=mix(12.,1.5,smoothstep(3.,14.,length(vViewPosition)));outgoingLight=ol*min(1.,gm/max(gl,1e-4))+totalEmissiveRadiance;}
#include <opaque_fragment>`);
      s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{float gl=max(max(reflectedLight.directSpecular.r,reflectedLight.directSpecular.g),reflectedLight.directSpecular.b),gm=mix(12.,.7,smoothstep(3.,14.,length(vViewPosition)));reflectedLight.directSpecular*=min(1.,gm/max(gl,1e-4));}
`);
      s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', `${lite ? T.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '') : '#include <lights_fragment_maps>'}
        iblIrradiance=vec3(0.);${kind === 'vc' ? 'vec3 vli=pow(max(vL.rgb,vec3(0.)),vec3(2.2))*12.566*COOL;irradiance+=vli;' : 'vec3 vli=lightMapIrradiance;irradiance+=vli*(COOL-1.);'}
        float occ=clamp(dot(vli,vec3(.3,.5,.2))*.75,.0,1.);radiance*=mix(occ,1.,.15);
        ${o.userData?.floor ? `if(uOn>.5&&(wxP>.01||material.roughness<.98)){vec2 ru=gl_FragCoord.xy/uRes;ru.y=1.-ru.y;ru+=(normal-nonPerturbedNormal).xy*vec2(.10,.30);radiance=textureLod(uRefl,ru,material.roughness*6.5).rgb;}radiance*=1.+1.1*wxP;` : ''}`);
    };
    m.customProgramCacheKey = () => kind + (o.userData?.floor ? 'f' : '') + (o.userData?.room ? 'r' : '') + (wk ? 'w' : ''); return m;
  };
  const tiled = (n, size, extra = {}) => { const f = k => { const t = tex[`t_${n}_${k}`].clone(); t.repeat.set(1 / size, 1 / size); t.needsUpdate = true; return t; }; return { map: f('c'), normalMap: f('n'), roughnessMap: f('r'), roughness: 1, metalness: 0, ...extra }; };
  const painted = (c, size = 1.6, rough = 1, metal = 0) => tiled('paint', size, { color: new T.Color(...c), roughness: rough, metalness: metal });
  const STATION = () => ({
    floor: tiled('floor', 4.8, { userData: { floor: 1, pu: [0.728, 0.927] }, roughness: .72, normalScale: new T.Vector2(.45, .45) }), slab: tiled('slab', 3.2, { userData: { floor: 1, pu: [0.728, 0.927] } }), edge: tiled('stone', 1.4, { color: new T.Color(1.25, 1.27, 1.32) }), yellow: painted([.85, .52, .06], 1.2), ballast: tiled('ballast', 1.5, { normalScale: new T.Vector2(1.6, 1.6) }), sleeper: tiled('wood', .9, { color: new T.Color(.30, .25, .21) }),
    rail: { color: 0x8a857e, roughness: .28, metalness: 1 }, brick: tiled('brick', 1.8, { normalScale: new T.Vector2(1.3, 1.3) }), stone: tiled('stone', 1.6), brickr: tiled('stone', .7, { color: new T.Color(.78, .335, .215), normalScale: new T.Vector2(1.5, 1.5) }), mortar: tiled('stone', .6, { color: new T.Color(.62, .60, .58) }), iron: painted([.085, .20, .175], 1.8, .9, .1), ironc: painted([.62, .59, .50], 1.8), boards: tiled('wood', 1.6, { color: new T.Color(1.0, .9, .78) }), wood: tiled('wood', 1.1, { color: new T.Color(.72, .42, .24), roughness: .75 }),
    trainA: painted([.045, .17, .165], 4, .55), trainB: painted([.66, .60, .46], 4, .6), roofm: painted([.24, .25, .25], 2), win: { color: 0x0a0d0e, roughness: .06, metalness: .2 }, winlit: { userData: { room: 1 }, color: 0x20160c, roughness: .12, emissive: 0xffb468, emissiveIntensity: 1.5 }, dark: painted([.04, .042, .045], 1.2, .9, .3), poster: { map: posters(), roughness: .55 }, redp: painted([.50, .045, .028], 1.5, .7),
    white: { color: 0xb8b3a6, roughness: .5 }, face: { color: 0xc9c3b4, roughness: .4, emissive: 0xfff0d6, emissiveIntensity: .62 }, lamp: { color: 0xfff0d0, roughness: .3, emissive: 0xffdca0, emissiveIntensity: 3.2 }, outg: { color: 0x8a8378, roughness: 1 }, brass: { color: 0xb07a30, roughness: .3, metalness: 1 }, board: { color: 0x080808, roughness: .6 }, case1: tiled('wood', .5, { color: new T.Color(.50, .24, .12), roughness: .8 }), case2: painted([.07, .15, .19], .8), plant: { color: 0x2c5a18, roughness: .7 }
  });
  const posters = () => {
    const c = document.createElement('canvas'); c.width = lite ? 1024 : 2048; c.height = c.width / 2; const g = c.getContext('2d'); g.scale(c.width / 2048, c.width / 2048); const F = '"Barlow Condensed",sans-serif';
    g.fillStyle = '#d8cba9'; g.fillRect(0, 0, 2048, 1024);
    [['#e9dfc2', '#b8321a', 'MIND THE', 'ROBOT', 'Please stand behind the yellow line.', 0], ['#17413b', '#f0dfae', 'NIGHT', 'TRAIN', 'Asleep by nine, seaside by six.', 1], ['#e2a03a', '#1b2a30', 'LOST', 'SOMETHING?', 'One spanner, very large. Ask at platform 4.', 2], ['#24506e', '#f4ead0', 'TEA', '& TOAST', 'Hot from the stand by platform 1.', 3]].forEach(([bg, fg, a, b, s, k], i) => {
      const x = i * 512 + 26, w = 460, y = 40, h = 944, m = x + w / 2; g.fillStyle = bg; g.fillRect(x, y, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(x + 18, y + 18, w - 36, h - 36); g.fillStyle = fg; g.textAlign = 'center';
      if (k === 0) { g.fillRect(m - 90, 250, 180, 210); g.fillRect(m - 150, 470, 300, 170); g.fillRect(m - 190, 480, 34, 150); g.fillRect(m + 156, 480, 34, 150); g.fillStyle = bg; g.beginPath(); g.arc(m, 345, 58, 0, 7); g.fill(); g.fillStyle = '#e2a03a'; g.beginPath(); g.arc(m, 345, 40, 0, 7); g.fill(); }
      if (k === 1) { g.beginPath(); g.arc(m + 70, 330, 78, 0, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(m + 38, 312, 70, 0, 7); g.fill(); g.fillStyle = fg; for (let j = 0; j < 4; j++) g.fillRect(x + 50 + j * 94, 540, 84, 74); g.fillStyle = '#e2a03a'; for (let j = 0; j < 4; j++) g.fillRect(x + 64 + j * 94, 556, 56, 26); g.fillStyle = fg; g.fillRect(x + 40, 628, w - 80, 8); }
      if (k === 2) { g.save(); g.translate(m, 440); g.rotate(-.7); g.fillRect(-26, -120, 52, 260); g.beginPath(); g.arc(0, -150, 74, 0, 7); g.arc(0, 160, 60, 0, 7); g.fill(); g.fillStyle = bg; g.fillRect(-30, -240, 60, 100); g.beginPath(); g.arc(0, 160, 30, 0, 7); g.fill(); g.restore(); }
      if (k === 3) { g.fillRect(m - 110, 420, 200, 170); g.lineWidth = 26; g.beginPath(); g.arc(m + 95, 500, 48, -1.5, 1.5); g.stroke(); g.lineWidth = 12; for (let j = -1; j < 2; j++) { g.beginPath(); g.moveTo(m + j * 60 - 10, 385); g.bezierCurveTo(m + j * 60 - 50, 330, m + j * 60 + 40, 310, m + j * 60, 250); g.stroke(); } }
      g.fillStyle = fg; g.font = `700 118px ${F}`; g.fillText(a, m, 178, w - 70); g.font = `700 ${b.length > 7 ? 108 : 150}px ${F}`; g.fillText(b, m, 800, w - 70); g.font = `700 32px ${F}`; g.fillText(s, m, 880, w - 60);
    });
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = T.RepeatWrapping; return t;
  };
  const SKY = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}
    vec3 skyc(vec3 d){float y=max(d.y,0.);float tw=dot(normalize(d.xz+1e-4),normalize(SD.xz))*.5+.5;vec3 c=mix(mix(vec3(.62,.46,.62),vec3(2.1,.92,.36),tw*tw),mix(vec3(.30,.36,.72),vec3(.72,.56,.66),tw),smoothstep(0.,.34,y));c=mix(c,vec3(.10,.17,.48),smoothstep(.22,.92,y));
      vec2 q=d.xz/(y+.18)*1.25;float k=smoothstep(.50,.78,fb(q+vec2(3.1,1.7)))*smoothstep(.02,.22,y);float lit=clamp(.55+.8*(fb(q+vec2(3.1,1.7)-SD.xz*.16)-fb(q+vec2(3.1,1.7)))*-2.2,.25,1.2);c=mix(c,mix(vec3(.34,.30,.46),vec3(2.5,1.12,.56),lit),k*.85);
      float s=max(dot(d,SD),0.);c+=vec3(1.,.46,.16)*(pow(s,6.)*.55+pow(s,60.)*2.2)+vec3(1.,.62,.30)*smoothstep(.99965,.9998,s)*70.*(1.-k);if(d.y<0.)c=mix(c,vec3(.34,.28,.30),smoothstep(0.,-.12,d.y));return c;}`.replaceAll('SD', `vec3(${SUN.x},${SUN.y},${SUN.z})`);
  const FINE = ['brickr', 'brass']; // small parts: drawn for the eye, left out of the floor mirror and the shadow map
  // The station's shadow map only covers the part of the hall you can really see, so its 2048 dots stay small.
  const fit = (c, l, near) => {
    c.position.copy(l.position); c.lookAt(l.target.position); c.updateMatrixWorld(); const I = c.matrixWorld.clone().invert(), b = new T.Box3(), k = new T.Box3(); if (near) for (const x of [-17, 17]) for (const z of [-4, -38]) for (const y of [-1.3, 14]) { const p = V3(x, y, z).applyMatrix4(I); b.expandByPoint(p); k.expandByPoint(p); } else for (const x of [-23.2, 0, 23.2]) for (const z of [14.3, -58]) for (const y of x ? [-1.3, 13] : [-1.3, 21.2]) b.expandByPoint(V3(x, y, z).applyMatrix4(I)); if (!near) for (const x of [-23.2, 23.2]) for (const z of [14.3, -112]) for (const y of [-1.3, 21.2]) k.expandByPoint(V3(x, y, z).applyMatrix4(I));
    c.left = b.min.x; c.right = b.max.x; c.bottom = b.min.y; c.top = b.max.y; c.near = Math.max(.5, -k.max.z - 1); c.far = -b.min.z + 1; U.sf.value.set(1 / (c.right - c.left), 1 / (c.top - c.bottom), c.far - c.near, 0); c.updateProjectionMatrix();
  };
  // The rifle is thin and close to the eye, so it gets a small map of its own that covers just over a metre.
  const gunC = new T.OrthographicCamera(-.56, .56, .56, -.56, .2, 2.8), gunD = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }), gunB = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), gunP = V3(); let gunR, gun = null;
  const rifle = g => { gun = g; g.traverse(o => { if (o.isMesh && o.material.defines && o.material.defines.WK_GUN) o.layers.enable(5); }); };
  const gunShadow = () => {
    if (!gun || !gun.visible) return; gun.updateWorldMatrix(true, true); gunP.set(0, .3, -1.6).applyMatrix4(gun.matrixWorld); gunC.position.copy(gunP).addScaledVector(SUN, 1.5); gunC.lookAt(gunP); gunC.updateMatrixWorld(); U.gunM.value.multiplyMatrices(gunB, gunC.projectionMatrix).multiply(gunC.matrixWorldInverse.copy(gunC.matrixWorld).invert());
    const k = ren.getClearColor(new T.Color()), a = ren.getClearAlpha(); ren.setClearColor(0xffffff, 1); scene.overrideMaterial = gunD; ren.setRenderTarget(gunR); ren.clear(); ren.render(scene, gunC); scene.overrideMaterial = null; ren.setClearColor(k, a);
  };
  let pane = () => false;
  const build = (canvas, sc) => {
    scene = sc; ren = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false }); ren.toneMapping = T.NoToneMapping; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false; ren.info.autoReset = false; ren.debug.checkShaderErrors = /[?#&]check/.test(location.href); // asking each program for its errors makes the page wait for it
    // sky
    const sky = new T.Mesh(new T.SphereGeometry(700, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKY + 'varying vec3 d;void main(){gl_FragColor=vec4(skyc(normalize(d)),1.);}' })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
    // station
    const S = STATION(), mats = {}; const hall = new T.Group(); scene.add(hall);
    for (const m of lib.station) {
      const key = m.mat + m.cls; if (m.mat === 'poster') { const p = m.geo.attributes.position, u = m.geo.attributes.uv.array; for (let i = 0; i < p.count; i++) { const cx = p.getX(i) < 0 ? -7 : 7; let a = Math.atan2(p.getX(i) - cx, p.getZ(i) - 3) / 6.28319; u[i * 2] = a * 1 + (cx < 0 ? 1.12 : 1.38); u[i * 2 + 1] = (p.getY(i) - .55) / 2.55; } fixSeam(m.geo); }
      if (!mats[key]) (S[m.mat] = S[m.mat] || {}).userData = { ...S[m.mat].userData, ...(KIND[m.mat] ? { wear: { ...KIND[m.mat], ...(m.w !== undefined ? { WK_ED: 1 } : {}) } } : {}) }, mats[key] = m.cls === 'plain' ? new T.ShaderMaterial({ vertexShader: 'varying vec3 w,n;void main(){w=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 w,n;void main(){vec2 q=vec2(w.x+w.z,w.y);vec2 f=fract(q*vec2(.42,.36));float win=step(.3,f.x)*step(.35,f.y)*step(abs(n.y),.5);vec3 c=mix(vec3(.50,.46,.42),vec3(.34,.36,.40),win*.6)*(.8+.5*max(0.,n.x));c=mix(vec3(1.35,1.18,.98),c,exp(-abs(w.z)*.0040)*.75);gl_FragColor=vec4(c,1.);}' }) : baked(S[m.mat], m.cls);
      const o = new T.Mesh(m.geo, mats[key]); o.name = m.mat; const flat = ['floor', 'slab', 'edge', 'yellow', 'ballast', 'outg', 'city', 'plant'].includes(m.mat); o.castShadow = !flat && m.cls !== 'plain'; o.receiveShadow = m.cls !== 'plain'; if (FINE.includes(m.mat)) { o.castShadow = false; o.layers.set(1); } if (flat && m.mat !== 'plant' && m.mat !== 'city') o.layers.set(2); o.matrixAutoUpdate = false; hall.add(o); halls.push(o);
    }
    const pit = new T.Mesh(new T.PlaneGeometry(48, 146).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x0b0908 })); pit.position.set(0, -1.32, -58); hall.add(pit); // no daylight through the cracks beside the tracks
    // roof glass, one pane at a time in the shader
    const gp = [], gi = [], gu = [], gn = [], at = {}; const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), D2R = Math.PI / 180, ax = V3(0, 0, 1);
    for (const [a0, a1] of [[30, 80], [100, 150]]) for (let a = Math.ceil(a0 / 4) * 4 - 2; a < a1; a += 4) for (let z = 14; z > -110; z -= 2) {
      const gj = Math.round((14 - z) / 2), gi_ = a0 < 90 ? Math.round((a - 30) / 4) : 13 + Math.round((a - 98) / 4); if (gapBit(gi_, gj)) continue; const lo = Math.max(a0, a), hi = Math.min(a1, a + 4), P = t => V3(23.06 * Math.cos(t * D2R), 8 + 13.06 * Math.sin(t * D2R), 0), A = P(lo), B = P(hi), t = B.clone().sub(A), L = t.length(); t.normalize(); const n = V3().crossVectors(t, ax).normalize(); if (n.y < 0) n.negate(); const c = A.clone().add(B).multiplyScalar(.5).setZ(z - 1), ti = (rnd() - .5) * .035, tj = (rnd() - .5) * .02, id = gp.length / 3, nn = n.clone().addScaledVector(t, ti * 2.2).addScaledVector(ax, tj * 3).normalize(), r = rnd();
      const v = (x, y, e, m) => { const p = c.clone().addScaledVector(t, x * L / 2).addScaledVector(ax, y).addScaledVector(n, x * L / 2 * ti + y * tj + e); gp.push(p.x, p.y, p.z); gn.push(m.x, m.y, m.z); gu.push((lo + hi) / 8 + x * .5, y, r); };
      at[gi_ * 62 + gj] = gi.length; const g = .022, w = 2 * g / L; for (const [e, m] of [[.012, nn], [0, nn]]) if (e) for (const [x, y] of [[-1 + w * 3, -.95], [1 - w * 3, -.95], [1 - w * 3, .95], [-1 + w * 3, .95]]) v(x, y, e, m); else for (const [x, y] of [[-1 + w, -.98], [1 - w, -.98], [1 - w, .98], [-1 + w, .98]]) v(x, y, e, n.clone().addScaledVector(t, Math.sign(x) * .9).addScaledVector(ax, Math.sign(y) * .9).normalize());
      gi.push(id, id + 1, id + 2, id, id + 2, id + 3); for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; gi.push(id + k, id + 4 + k, id + 4 + k2, id + k, id + 4 + k2, id + k2); } }
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); gg.setAttribute('normal', new T.Float32BufferAttribute(gn, 3)); gg.setAttribute('uvr', new T.Float32BufferAttribute(gu, 3)); gg.setIndex(gi);
    const glass = new T.Mesh(gg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: tex.t_glass } }, vertexShader: 'attribute vec3 uvr;varying vec3 u,w,n;void main(){u=uvr;w=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKY + `uniform sampler2D t;varying vec3 u,w,n;
      void main(){float r=u.z;vec2 q=vec2(u.x,w.z*.5);float g=texture2D(t,q*vec2(.21,.13)+r*3.).r;vec3 v=normalize(w-cameraPosition),N=normalize(n);float c=abs(dot(v,N)),fr=.04+.96*pow(1.-c,5.);vec3 rf=reflect(v,-N);float s=pow(max(dot(v,SD_),0.),4.),ed=1.-smoothstep(.0,.9,length(u.xy)*0.+0.);
      float rim=1.-smoothstep(.55,.98,dot(N,normalize(vec3(w.x*.3,w.y-8.,0.))));float near=exp(-length(w-cameraPosition)*.035);float s2=pow(max(dot(v,SD_),0.),14.);vec3 body=mix(vec3(.30,.33,.46),vec3(.46,.38,.36),g)*(.62+.30*(r-.5))+vec3(1.,.47,.17)*(1.25*s+2.6*s2)*(.55+.9*g);vec3 room=mix(vec3(.13,.14,.19),vec3(.62,.42,.30),smoothstep(-.6,.5,-rf.y))*.6;
      float a=.50+.34*g+.14*(r-.5);gl_FragColor=vec4(mix(body,room,fr*.6)+vec3(1.,.70,.45)*rim*.14*near,clamp(a+fr*.30+rim*.20*near,0.,.95));}`.replaceAll('SD_', `vec3(${SUN.x},${SUN.y},${SUN.z})`) })); glass.renderOrder = 1; hall.add(glass);
    // take one pane out of the roof, or put it back: the glass goes and the sun comes in, both from the same list
    { const I = gg.index, keep = I.array.slice(); pane = (i, j, on) => { const o = at[i * 62 + j]; if (o === undefined) return false; const now = U.gap.value.image.data[j * GN[0] + i] === 0; if (on === undefined) return now; for (let k = 0; k < 30; k++) I.array[o + k] = on ? keep[o + k] : keep[o]; I.addUpdateRange(o, 30); I.needsUpdate = true; U.gap.value.image.data[j * GN[0] + i] = on ? 0 : 255; U.gap.value.needsUpdate = true; return on; }; }
    // sun
    const gd = new Uint8Array(GN[0] * GN[1]); for (let a = 0; a < GN[0]; a++) for (let j = 0; j < GN[1]; j++) gd[j * GN[0] + a] = gapBit(a, j) * 255; U.gap.value = new T.DataTexture(gd, GN[0], GN[1], T.RedFormat); U.gap.value.unpackAlignment = 1; U.gap.value.needsUpdate = true;
    sun = new T.DirectionalLight(SUNC, SUNK); sun.position.copy(SUN).multiplyScalar(90).add(V3(0, 4, -22)); sun.target.position.set(0, 4, -22); sun.castShadow = true; const c = sun.shadow.camera; c.up.set(0, 0, 1); fit(c, sun); sun.shadow.bias = .0004; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
    gunC.up.set(0, 1, 0); gunC.layers.set(5); gunR = new T.WebGLRenderTarget(lite ? 4 : 1024, lite ? 4 : 1024, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }); U.gunS.value = gunR.texture;
    // room picture for shiny things
    const cc = new T.WebGLCubeRenderTarget(level && !lite ? 512 : 256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), cube = new T.CubeCamera(.3, 900, cc); cube.position.set(0, 4.5, -7); cube.children.forEach(k => { k.layers.enable(1); k.layers.enable(2); }); scene.add(cube); ren.shadowMap.needsUpdate = true; const pm = new T.PMREMGenerator(ren), stand = []; { scene.environment = pm.fromScene(new T.Scene()).texture; for (let i = 0; i < (lite ? 3 : 4); i++) { const l = new T.PointLight(0, 0); stand.push(l); scene.add(l); } } /* stand-ins, so this picture uses the same programs as the game and they are built once */ ready(cube.children[0], cc); cube.update(ren, scene); scene.remove(cube, ...stand); scene.environment = pm.fromCubemap(cc.texture).texture; pm.dispose(); speckle();
    return { hall, S, mats };
  };
  // ask for every program at once, so the chip's own workers can build them side by side
  const ready = (c, to) => { ren.setRenderTarget(to); ren.compile(scene, c); ren.setRenderTarget(null); };
  // ---------- the bright room, where you look at the robots ----------
  let room = null; const kept = [];
  const roomBuild = () => {
    const g = new T.Group(), BG = new T.Color(1.32, 1.36, 1.38), F = new T.MeshStandardMaterial({ color: 0xd4d8da, roughness: .82, metalness: 0 }); wear(F, { WK: 0, WS: '2.4' });
    F.onBeforeCompile = s => { worn(s, {}, F); s.uniforms.uBg = { value: BG }; s.fragmentShader = 'uniform vec3 uBg;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `{vec2 q=vWw.xz-vec2(0.,-21.);float r=length(q),a=atan(q.x,q.y)*57.29578,w=fwidth(r),wa=fwidth(q.x)+fwidth(q.y);
      float l=1.-smoothstep(w*.5,w*1.5+.01,abs(r-6.2)-.012);l=max(l,(1.-smoothstep(w*.5,w*1.5+.01,abs(r-9.4)-.008))*.6);float tk=abs(mod(a+7.5,15.)-7.5)*r/57.3;l=max(l,(1.-smoothstep(.01,.02+wa*.6,tk))*step(6.2,r)*step(r,6.55));l=max(l,(1.-smoothstep(.012,.02+wa*.6,min(abs(q.x),abs(q.y))))*step(9.4,r)*step(r,10.4)*.8);
      outgoingLight=mix(outgoingLight,outgoingLight*.30,l*.75);outgoingLight=mix(outgoingLight,uBg,smoothstep(11.,34.,r));}\n#include <opaque_fragment>`); }; F.customProgramCacheKey = () => 'room';
    const floor = new T.Mesh(new T.CircleGeometry(60, 64).rotateX(-Math.PI / 2), F); floor.position.set(0, -1.1, -21); floor.receiveShadow = true; floor.layers.set(2); const dome = new T.Mesh(new T.SphereGeometry(300, 24, 16), new T.MeshBasicMaterial({ side: T.BackSide, depthWrite: false })); dome.material.color.copy(BG); dome.renderOrder = -9; dome.frustumCulled = false; g.add(floor, dome); g.visible = false; scene.add(g);
    // soft boxes to shine in the metal: a white room with a wide lamp above, one tall one on each side and a dark floor line
    const es = new T.Scene(), q = (w, h, x, y, z, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k * 1.03), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); }; es.add(new T.Mesh(new T.SphereGeometry(50, 24, 16), new T.MeshBasicMaterial({ color: new T.Color(.62, .65, .68), side: T.BackSide }))); q(34, 20, 0, 24, 6, 5.5); q(12, 34, -26, 6, 10, 4.2); q(8, 30, 26, 8, 2, 3.4); q(40, 10, 0, 6, -30, 2.4); q(60, 60, 0, -16, 0, .34); const pm = new T.PMREMGenerator(ren), env = pm.fromScene(es, 0, .1, 200).texture; pm.dispose();
    room = { g, env, hallEnv: scene.environment, at: sun.position.clone(), F }; };
  const stage = bright => { if (!!U.room.value === bright) return; if (!room) roomBuild(); U.room.value = bright ? 1 : 0; room.g.visible = bright; scene.environment = bright ? room.env : room.hallEnv;
    if (bright) { kept.length = 0; for (const o of scene.children) if (o.visible && !o.isLight && o !== room.g && o !== bots && !o.userData.keep) { kept.push(o); o.visible = false; } sun.position.set(-34, 62, 34).add(V3(0, 4, -22)); sun.color.set(0xfff6ea); sun.intensity = 5.2; }
    else { kept.forEach(o => o.visible = true); sun.position.copy(room.at); sun.color.copy(SUNC); sun.intensity = SUNK; }
    sun.shadow.camera.up.set(0, 0, 1); fit(sun.shadow.camera, sun, bright); stale = true; };
  const fixSeam = g => { const i = g.index.array, u = g.attributes.uv.array; const seen = new Map(), add = {}; let n = g.attributes.position.count; const extra = []; for (let k = 0; k < i.length; k += 3) { const m = Math.max(u[i[k] * 2], u[i[k + 1] * 2], u[i[k + 2] * 2]); for (let j = 0; j < 3; j++) { const v = i[k + j]; if (m - u[v * 2] > .5) { if (!seen.has(v)) { seen.set(v, n++); extra.push(v); } i[k + j] = seen.get(v); } } } if (!extra.length) return; for (const [nm, a] of Object.entries(g.attributes)) { const s = a.itemSize, A = new Float32Array(n * s); for (let v = 0; v < a.count; v++) for (let c = 0; c < s; c++) A[v * s + c] = a.getComponent(v, c); extra.forEach((v, q) => { for (let c = 0; c < s; c++) A[(a.count + q) * s + c] = a.getComponent(v, c) + (nm === 'uv' && c === 0 ? 1 : 0); }); g.setAttribute(nm, new T.BufferAttribute(A, s)); } };
  const SK = { shunter: WK(1, 3.2, .66, .13, .012, { WK_MAP: 1, WK_ED: 1 }), robot: WK(1, 3.2, .53, .13, .010, { WK_MAP: 1, WK_ED: 1, RB: '.34', CL: '.25' }), gun: WK(1, 4.4, .50, .06, .0003, { WK_MAP: 1, WK_ED: 1, WK_GUN: 1, RB: '.14' }), props: WK(1, 1.8, .54, .07, .008, { WK_MAP: 1, WK_ED: 1 }) };
  const solid = n => { const m = new T.MeshStandardMaterial({ map: tex[n + '_bc'], normalMap: tex[n + '_nrm'], roughnessMap: tex[n + '_orm'], metalnessMap: tex[n + '_orm'], aoMap: tex[n + '_orm'], roughness: 1, metalness: 1, envMapIntensity: n === 'robot' ? 2.2 : 1.6 }); wear(m, SK[n]); m.onBeforeCompile = s => worn(s, { map: tex[n + '_wear'] }, m); m.customProgramCacheKey = () => 'solid'; const c = m.clone; m.clone = () => { const k = solid(n); k.color.copy(m.color); return k; }; return m; };
  // the same worn paint and steel for the hero's armour. Its colour, polish and metal come from the corners of the shapes, not from a picture.
  const armour = () => { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 2 }); wear(m, WK(1, .46, .40, .0060, .00016, { WK_ED: 1, RB: '.95', CL: '.0' })); m.onBeforeCompile = s => { worn(s, {}, m); s.vertexShader = 'attribute vec2 rm;varying vec2 vRm;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvRm=rm;vWw=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = 'varying vec2 vRm;\n' + s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nroughnessFactor=vRm.x;metalnessFactor=vRm.y;'); }; m.customProgramCacheKey = () => 'armour'; return m; };
  const glow = (c, k) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) });
  // ---------- the picture ----------
  const fs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (f, un, o) => new T.ShaderMaterial({ vertexShader: fs, fragmentShader: 'varying vec2 u;' + f, uniforms: un, depthTest: false, depthWrite: false, ...o });
  const tri = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)).setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)), null), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); tri.frustumCulled = false; const ts = new T.Scene(); ts.add(tri); ts.matrixWorldAutoUpdate = false;
  const quad = (m, to) => { tri.material = m; ren.setRenderTarget(to); ren.render(ts, oc); };
  const tv = v => ({ value: v }), v2 = () => ({ value: new T.Vector2() });
  // ---------- dust in the air ----------
  // A small cube of soft 3D noise that repeats without a seam. It makes the dust thick in some places and thin in others.
  const cloud = (() => {
    const N = 48, d = new Uint8Array(N * N * N); let q = 19; const rn = () => (q = (q * 16807) % 2147483647) / 2147483647, oct = [[4, .5], [8, .28], [16, .15], [24, .07]].map(([n, a]) => { const v = new Float32Array(n * n * n); for (let i = 0; i < v.length; i++) v[i] = rn(); const ax = []; for (let i = 0; i < N; i++) { const x = i / N * n, k = Math.floor(x), f = x - k; ax.push([k, (k + 1) % n, f * f * (3 - 2 * f)]); } return { n, a, v, ax }; });
    for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o++) { let s = 0; for (const { n, a, v, ax } of oct) { const [x0, x1, fx] = ax[x], [y0, y1, fy] = ax[y], [z0, z1, fz] = ax[z], g = (i, j, k) => v[(k * n + j) * n + i], L = (a, b, t) => a + (b - a) * t; s += a * L(L(L(g(x0, y0, z0), g(x1, y0, z0), fx), L(g(x0, y1, z0), g(x1, y1, z0), fx), fy), L(L(g(x0, y0, z1), g(x1, y0, z1), fx), L(g(x0, y1, z1), g(x1, y1, z1), fx), fy), fz); } d[o] = Math.max(0, Math.min(255, (s - .22) / .56 * 255)); }
    const t = new T.Data3DTexture(d, N, N, N); t.format = T.RedFormat; t.unpackAlignment = 1; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.needsUpdate = true; return t;
  })();
  // Does the sun reach this point in the air? The shadow map knows about iron, walls and the robot, the roof grid knows about the glass.
  const SUNAT = `
#include <packing>
uniform sampler2D sh;uniform mat4 sm;${ROOF}
float sunAt(vec3 q){vec4 c=sm*vec4(q,1.);float lit=1.;if(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.)lit=step(c.z,unpackRGBAToDepth(texture2D(sh,c.xy))+.0004);if(lit>0.){vec4 r=roofAt(q);if(r.w>=0.)lit=mix(.05,1.,gapAt(ivec2(floor(r.xy)),int(r.w+.5)));else if(r.w<-1.5)lit=0.;}return lit;}
`;
  // Walk from the eye to each dot in 18 steps. At each step, look the point up in the shadow map and add light only if the sun gets there.
  const beams = M(SUNAT + `
    precision mediump sampler3D;uniform sampler3D fog;uniform sampler2D dep;uniform mat4 pi,vw;uniform vec3 eye;uniform float tm;
    float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
    float dustAt(vec3 q){float a=texture(fog,q*vec3(.052,.070,.052)+vec3(tm*.0035,-tm*.0016,tm*.0022)).r,b=texture(fog,q*vec3(.19,.24,.19)+vec3(-tm*.009,tm*.0045,tm*.006)).r;float k=a*.62+b*.38;return .20+2.4*smoothstep(.26,.82,k);}
    void main(){float z=texture2D(dep,u).r;vec4 v=pi*vec4(vec3(u,z)*2.-1.,1.);vec3 p=(vw*vec4(v.xyz/v.w,1.)).xyz,d=p-eye;float L=min(length(d),125.);d=normalize(d);float j=ign(gl_FragCoord.xy),s=0.,prev=0.;
      for(int i=0;i<18;i++){float t=(float(i)+j)/18.;t=L*t*(.30+.70*t);vec3 q=eye+d*t;if(q.z>15.||q.y>21.5)break;float lit=sunAt(q);if(lit>0.)s+=lit*dustAt(q)*(t-prev);prev=t;}
      float g=.62,c=dot(d,vec3(${SUN.x},${SUN.y},${SUN.z})),ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);float haze=1.-exp(-L*.0052);
      gl_FragColor=vec4(vec3(1.,.53,.24)*s*.036*(.40+ph*.62)+vec3(.27,.29,.42)*haze*.34,haze);}`, { sGap: U.gap, fog: tv(cloud), dep: tv(null), sh: tv(null), pi: tv(new T.Matrix4()), vw: tv(new T.Matrix4()), sm: tv(null), eye: tv(new T.Vector3()), tm: U.time });
  if (lite) { const a = beams.fragmentShader; beams.fragmentShader = a.replaceAll('18', '10').replace(/,b=texture\(fog[^;]*;float k=a\*\.62\+b\*\.38;/, ';float k=a;'); if (beams.fragmentShader === a) console.warn('dust patch missed'); }
  // smooth the grain, but never across an edge: the haze number in .a says how far away each dot is
  const blur = M(`uniform sampler2D a;uniform vec2 d;void main(){vec4 m=texture2D(a,u);vec3 c=m.rgb*.28;float w=.28;for(int i=0;i<4;i++){float o=i==0?1.:i==1?-1.:i==2?2.:-2.;vec4 q=texture2D(a,u+d*o);float k=(abs(o)<1.5?.23:.15)*exp(-abs(q.a-m.a)*70.);c+=q.rgb*k;w+=k;}gl_FragColor=vec4(c/w,m.a);}`, { a: tv(null), d: v2() });
  // A few hundred specks. They are placed along the sunbeams and float slowly, and each one asks the same question as the air: am I in the sun?
  let specks = null; const SPECKS = [260, 420, 560];
  const speckle = () => {
    const N = SPECKS[2], P = new Float32Array(N * 3), Q = new Float32Array(N * 4), gaps = []; let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) for (let j = 0; j < 30; j++) if (gapBit(i, j)) gaps.push([i, j]);
    for (let n = 0, k = 0; n < N && k < 4e5; k++) { const [i, j] = gaps[r() * gaps.length | 0], a = ((i < 13 ? 30 : 98) + (i % 13 + r()) * 4) * Math.PI / 180, y = .15 + r() * 6.5, X = 23.06 * Math.cos(a), Y = 8 + 13.06 * Math.sin(a), t = (Y - y) / SUN.y, x = X - SUN.x * t, z = 14 - 2 * (j + r()) - SUN.z * t; if (Math.abs(x) > 18 || z > 12 || z < -20) continue; const D = Math.hypot(x, y - 1.6, z - 5); if (r() > Math.min(1, 9 / (D * D))) continue; P.set([x, y, z], n * 3); Q.set([r(), r(), r(), r()], n * 4); n++; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('q', new T.BufferAttribute(Q, 4));
    specks = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { sGap: U.gap, sh: tv(null), sm: tv(null), tm: U.time, res: U.res }, vertexShader: SUNAT + `attribute vec4 q;uniform float tm;uniform vec2 res;varying vec3 c;
      void main(){float t=tm*(.10+.12*q.x);vec3 p=position+vec3(sin(t+q.y*6.3)+.5*sin(t*2.3+q.z*6.3),.7*sin(t*.8+q.z*6.3)+.3*sin(t*1.9+q.w*6.3),cos(t*.9+q.w*6.3)+.5*sin(t*1.7+q.x*6.3))*.42;p.y=max(p.y,.04);
        vec4 e=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;float d=length(e.xyz),lit=sunAt(p),mn=max(1.6,res.y/520.),s=(.0035+.0075*q.w*q.w)*2.*projectionMatrix[1][1]*res.y*.5/max(d,.1),k=min(1.,s/mn);gl_PointSize=clamp(s,mn,res.y*.016);
        float tw=.45+.9*pow(.5+.5*sin(tm*(1.1+2.6*q.z)+q.y*40.),3.),ph=.55+1.6*pow(max(dot(normalize(p-cameraPosition),SD_),0.),3.);c=vec3(1.,.62,.32)*9.*lit*tw*ph*mix(.35,1.,k)*mix(1.,.30,smoothstep(mn*1.4,mn*4.,s))*smoothstep(.35,1.0,d)*smoothstep(26.,12.,d);if(lit<.2)gl_Position=vec4(2.,2.,2.,1.);}`.replace('SD_', `vec3(${SUN.x},${SUN.y},${SUN.z})`), fragmentShader: 'varying vec3 c;void main(){vec2 u=gl_PointCoord*2.-1.;float r=max(0.,1.-dot(u,u));gl_FragColor=vec4(c*r*r,1.);}' }));
    specks.frustumCulled = false; specks.layers.set(1); specks.renderOrder = 7; specks.onBeforeRender = () => { const m = specks.material.uniforms; m.sh.value = sun.shadow.map && sun.shadow.map.texture; m.sm.value = sun.shadow.matrix; specks.geometry.setDrawRange(0, SPECKS[level]); }; scene.add(specks);
  };
  const first = M(BAD + `uniform sampler2D a;uniform vec2 px;void main(){vec3 c=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);vec3 q=texture2D(a,u+o*px).rgb;if(broken(q))q=vec3(0.);q=min(q,vec3(40.));float l=max(q.r,max(q.g,q.b)),k=1./(1.+l);q*=smoothstep(1.3,3.2,l);c+=q*k;w+=k;}gl_FragColor=vec4(c/w,1.);}`, { a: tv(null), px: v2() });
  const down = M(`uniform sampler2D a;uniform vec2 px;void main(){vec3 c=texture2D(a,u).rgb*4.;c+=texture2D(a,u+px).rgb+texture2D(a,u-px).rgb+texture2D(a,u+vec2(px.x,-px.y)).rgb+texture2D(a,u+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/8.,1.);}`, { a: tv(null), px: v2() });
  const up = M(`uniform sampler2D a;uniform vec2 px;void main(){vec3 c=(texture2D(a,u+vec2(px.x,0.)).rgb+texture2D(a,u-vec2(px.x,0.)).rgb+texture2D(a,u+vec2(0.,px.y)).rgb+texture2D(a,u-vec2(0.,px.y)).rgb)*2.+texture2D(a,u+px).rgb+texture2D(a,u-px).rgb+texture2D(a,u+vec2(px.x,-px.y)).rgb+texture2D(a,u+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/12.*.85,1.);}`, { a: tv(null), px: v2() }, { blending: T.AdditiveBlending, transparent: true });
  const last = M(BAD + `uniform sampler2D a,b,g,dep;uniform mat4 pi;uniform vec2 hr;uniform float tm,hurt,flash,grey,asp,room;uniform vec2 px;
    vec3 pic(vec2 p){vec3 c=texture2D(a,p).rgb;if(broken(c)){float n=0.;c=vec3(0.);for(int i=0;i<8;i++){vec2 o=vec2(i<3?-1:i<5?0:1,i==0||i==3||i==5?-1:i==1||i==6?0:1);vec3 q=texture2D(a,p+o*px).rgb;if(!broken(q)){c+=q;n+=1.;}}c/=max(n,1.);}return c;}
    vec3 film(vec3 c){c*=.74;const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=A*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(B*c,0.,1.);}
    // the dust was drawn at half size: when it grows back, only borrow from neighbours at the same distance, so edges stay clean
    float hz(vec2 p){vec4 v=pi*vec4(vec3(p,texture2D(dep,p).r)*2.-1.,1.);return 1.-exp(-min(length(v.xyz/v.w),125.)*.0052);}
    vec4 dust1(float h){float w=0.;vec2 p=u*hr-.5,f=fract(p),i=floor(p);vec4 s=vec4(0.);for(int k=0;k<4;k++){vec2 o=vec2(k&1,k>>1);vec4 t=texture2D(b,(i+o+.5)/hr);float q=(mix(1.-f.x,f.x,o.x)*mix(1.-f.y,f.y,o.y)+.02)/(.003+abs(t.a-h));s+=t*q;w+=q;}return vec4(s.rgb/w,h);}
    vec4 dust(){float h=hz(u);vec2 o=px*.75;vec4 n=vec4(hz(u+o),hz(u-o),hz(u+vec2(o.x,-o.y)),hz(u+vec2(-o.x,o.y)));vec4 d=abs(n-h);if(max(max(d.x,d.y),max(d.z,d.w))<.02)return dust1(h);return dust1(h)*.4+(dust1(n.x)+dust1(n.y)+dust1(n.z)+dust1(n.w))*.15;}
    void main(){vec2 q=u-.5;float r2=dot(q*vec2(min(asp,1.6),1.),q*vec2(min(asp,1.6),1.));vec2 ca=q*r2*(.0035*(1.-room)+.012*hurt);
      vec3 c=vec3(pic(u+ca).r,pic(u).g,pic(u-ca).b);if(room<.5){vec4 s=dust();c=c*(1.-s.a*.55)+s.rgb;}c+=texture2D(g,u).rgb*.16;c+=vec3(1.,.9,.75)*flash;
      c=film(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.10-grey*.75);c*=mix(vec3(.88,.985,1.17),vec3(1.06,1.0,.92),smoothstep(.06,.55,l));c=mix(c,c*c*(3.-2.*c),.22);
      c*=1.-smoothstep(.10,.75,r2)*mix(.42,.10,room);c=mix(c,vec3(.62,.05,.02)*(.35+l),smoothstep(.10,.55,r2)*hurt*.85);
      c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114)));}`, { a: tv(null), b: tv(null), g: tv(null), dep: tv(null), pi: tv(new T.Matrix4()), hr: v2(), tm: U.time, hurt: tv(0), flash: tv(0), grey: tv(0), asp: tv(1), room: U.room, px: v2() });
  if (lite) { const a = last.fragmentShader; last.fragmentShader = a.replace('vec4 s=dust();', 'vec4 s=dust1(hz(u));').replace('vec3(pic(u+ca).r,pic(u).g,pic(u-ca).b)', 'pic(u)'); if (last.fragmentShader === a) console.warn('film patch missed'); }
  // Smooth the stairs on edges: find an edge, walk along it to both ends, and blend by how far this dot is from the nearest end.
  const smooth = M(`uniform sampler2D a;uniform vec2 px;
    float Y(vec2 p){return textureLod(a,p,0.).a;}
    void main(){vec4 m=textureLod(a,u,0.);float M=m.a,N=Y(u+vec2(0.,px.y)),S=Y(u-vec2(0.,px.y)),E=Y(u+vec2(px.x,0.)),W=Y(u-vec2(px.x,0.)),hi=max(M,max(max(N,S),max(E,W))),lo=min(M,min(min(N,S),min(E,W))),rg=hi-lo;
      if(rg<max(.035,hi*.09)){gl_FragColor=m;return;}
      float NE=Y(u+px),SW=Y(u-px),NW=Y(u+vec2(-px.x,px.y)),SE=Y(u+vec2(px.x,-px.y));
      float eh=abs(NW+SW-2.*W)+2.*abs(N+S-2.*M)+abs(NE+SE-2.*E),ev=abs(NW+NE-2.*N)+2.*abs(W+E-2.*M)+abs(SW+SE-2.*S);bool h=eh>=ev;
      float a1=h?S:W,a2=h?N:E,g1=abs(a1-M),g2=abs(a2-M),len=h?px.y:px.x,sd=g1>=g2?-1.:1.,mid=.5*((g1>=g2?a1:a2)+M),gs=.25*max(g1,g2);
      vec2 off=h?vec2(px.x,0.):vec2(0.,px.y),c=u+(h?vec2(0.,1.):vec2(1.,0.))*sd*len*.5,p1=c,p2=c;float d1=0.,d2=0.;bool e1=false,e2=false;
      for(int i=0;i<10;i++){float st=i<4?1.:i<7?2.:4.;if(!e1){p1-=off*st;d1=Y(p1)-mid;e1=abs(d1)>=gs;}if(!e2){p2+=off*st;d2=Y(p2)-mid;e2=abs(d2)>=gs;}if(e1&&e2)break;}
      float q1=h?u.x-p1.x:u.y-p1.y,q2=h?p2.x-u.x:p2.y-u.y,d=min(q1,q2);bool ok=((q1<q2?d1:d2)<0.)!=(M-mid<0.);float o=ok?.5-d/(q1+q2):0.;
      float av=(2.*(N+S+E+W)+NE+NW+SE+SW)/12.,sb=smoothstep(0.,1.,clamp(abs(av-M)/rg,0.,1.));o=max(o,sb*sb*.60);
      gl_FragColor=textureLod(a,u+(h?vec2(0.,1.):vec2(1.,0.))*sd*len*o,0.);}`, { a: tv(null), px: v2() });
  if (lite) smooth.fragmentShader = smooth.fragmentShader.replace('{gl_FragColor=m;return;}', '{gl_FragColor=vec4(m.rgb,1.);return;}').replace(/(\*sd\*len\*o,0\.\));}$/, '$1;gl_FragColor.a=1.;}'); // the last step on a phone goes straight to the page
  // Then stretch the picture to the real dots of the screen with a curve, not blocks, and put back a little bite. The film grain goes on last.
  const show = M(`uniform sampler2D a;uniform vec2 px,sz;uniform float tm,bite;
    void main(){vec2 p=u*sz,t=floor(p-.5)+.5,f=p-t,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,A=(t-1.)*px,B=(t+w2/w)*px,C=(t+2.)*px;
      vec3 c=textureLod(a,vec2(B.x,A.y),0.).rgb*w.x*w0.y+textureLod(a,vec2(A.x,B.y),0.).rgb*w0.x*w.y+textureLod(a,B,0.).rgb*w.x*w.y+textureLod(a,vec2(C.x,B.y),0.).rgb*w3.x*w.y+textureLod(a,vec2(B.x,C.y),0.).rgb*w.x*w3.y;c/=w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y;
      vec3 k=textureLod(a,t*px,0.).rgb,l=textureLod(a,(t+vec2(1.,0.))*px,0.).rgb,m=textureLod(a,(t+vec2(0.,1.))*px,0.).rgb,n=textureLod(a,(t+1.)*px,0.).rgb,lo=min(min(k,l),min(m,n)),hi=max(max(k,l),max(m,n));
      vec3 s=(textureLod(a,u+vec2(px.x,0.),0.).rgb+textureLod(a,u-vec2(px.x,0.),0.).rgb+textureLod(a,u+vec2(0.,px.y),0.).rgb+textureLod(a,u-vec2(0.,px.y),0.).rgb)*.25;c=clamp(c+(c-s)*bite,lo-.02,hi+.02);
      c+=(fract(sin(dot(gl_FragCoord.xy+tm*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.016;gl_FragColor=vec4(c,1.);}`, { a: tv(null), px: v2(), sz: v2(), tm: U.time, bite: tv(.3) });
  // ---------- the slow bullet: soft background and motion blur ----------
  // How soft is each dot? Things at the distance of the bullet stay sharp, things far behind it (or right at the lens) go soft.
  const LENS = 'uniform sampler2D dep;uniform mat4 pi;uniform float foc,ap;float zed(vec2 p){vec4 v=pi*vec4(vec3(p,texture2D(dep,p).r)*2.-1.,1.);return min(-v.z/v.w,400.);}float soft(vec2 p){return smoothstep(.0,1.,clamp((abs(1.-foc/zed(p))-.30)/.70,0.,1.))*step(1e-5,ap);}\n';
  const lens1 = M(BAD + LENS + `uniform sampler2D a;uniform vec2 px;void main(){vec3 c=vec3(0.);float w=0.,m=1.;for(int i=0;i<4;i++){vec2 o=u+vec2(i<2?-.5:.5,i==0||i==2?-.5:.5)*px;vec3 q=texture2D(a,o).rgb;if(broken(q))q=vec3(0.);float k=soft(o);q=min(q,vec3(24.));c+=q*(.02+k);w+=.02+k;m=min(m,k);}gl_FragColor=vec4(c/w,m);}`, { a: tv(null), dep: tv(null), pi: tv(new T.Matrix4()), foc: tv(1), ap: tv(0), px: v2() });
  // every bright dot spreads into a small round disc: look at the dots around, and take each one whose disc reaches this far
  const lens2 = M(`uniform sampler2D a;uniform float ap,asp;uniform vec2 px;uniform int N;void main(){vec4 m=texture2D(a,u);vec3 c=m.rgb;float w=1.;vec2 k=vec2(ap/asp,ap);float R=ap/px.y;for(int i=0;i<N;i++){float r=sqrt((float(i)+.5)/float(N)),t=float(i)*2.3999632;vec4 q=texture2D(a,u+vec2(cos(t),sin(t))*r*k);float g=smoothstep(r-1.2/max(R,1.2),r+.4/max(R,1.),q.a)*step(.04,q.a);g*=1.+.35*min(6.,max(q.r,max(q.g,q.b)));c+=q.rgb*g;w+=g;}gl_FragColor=vec4(c/w,m.a);}`, { a: tv(null), ap: tv(0), asp: tv(1), px: v2(), N: tv(56) });
  const lens3 = M(BAD + LENS + `uniform sampler2D a,b;uniform vec2 px;uniform float hold;void main(){vec3 c=texture2D(a,u).rgb;if(broken(c))c=texture2D(a,u+px).rgb;if(broken(c))c=vec3(0.);c=min(c,vec3(60.));vec3 s=vec3(0.);for(int i=0;i<4;i++)s+=texture2D(b,u+vec2(i<2?-1.:1.,i==0||i==2?-1.:1.)*px*1.1).rgb;float k=soft(u);gl_FragColor=vec4(mix(c,s*.25,smoothstep(.02,.20,k)),zed(u)<hold?1.:0.);}`, { a: tv(null), b: tv(null), dep: tv(null), pi: tv(new T.Matrix4()), foc: tv(1), ap: tv(0), px: v2(), hold: tv(0) });
  // where was this dot a moment ago? Smear the picture along that line. The bullet flies with the camera, so it stays sharp.
  const smear = M(`uniform sampler2D a,dep;uniform mat4 pi,back;uniform float mb;uniform int N;float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}void main(){vec4 m=texture2D(a,u);if(m.a>.5){gl_FragColor=vec4(m.rgb,1.);return;}vec4 v=pi*vec4(vec3(u,texture2D(dep,u).r)*2.-1.,1.);v/=v.w;v.xyz*=min(1.,90./length(v.xyz));vec4 o=back*v;vec2 d=o.w>.02?(u-(o.xy/o.w*.5+.5)):vec2(0.);d*=mb;float l=length(d);d*=min(1.,.10/max(l,1e-5));vec3 c=m.rgb;float w=1.,j=ign(gl_FragCoord.xy)-.5;if(l>.0008)for(int i=0;i<N;i++){float t=(float(i)+.5+j)/float(N)-.5;vec4 q=texture2D(a,clamp(u-d*t,vec2(.001),vec2(.999)));if(q.a<.5){c+=q.rgb;w+=1.;}}gl_FragColor=vec4(c/w,1.);}`, { a: tv(null), dep: tv(null), pi: tv(new T.Matrix4()), back: tv(new T.Matrix4()), mb: tv(0), N: tv(16) });
  const cine = { on: false, f: 1, ap: 0, mb: 0, hold: 0, prev: new T.Matrix4(), sc: null }; let cr = null;
  const cineSize = () => { if (cr) cr.forEach(t => t.dispose()); const w = rt.width, h = rt.height; cr = [RT(w / 2, h / 2), RT(w / 2, h / 2), RT(w, h), RT(w, h)]; };
  const slowShot = c => { // returns the finished picture, ready for glow and film
    if (!cr) cineSize(); const [h1, h2, f1, f2] = cr, pi = c.projectionMatrixInverse; for (const m of [lens1, lens3]) { const q = m.uniforms; q.dep.value = rt.depthTexture; q.pi.value.copy(pi); q.foc.value = cine.f; q.ap.value = cine.ap; }
    lens1.uniforms.a.value = rt.texture; lens1.uniforms.px.value.set(1 / rt.width, 1 / rt.height); quad(lens1, h1); const l = lens2.uniforms; l.a.value = h1.texture; l.ap.value = cine.ap; l.asp.value = W / H; l.px.value.set(1 / h1.width, 1 / h1.height); l.N.value = [34, 48, 64][level]; quad(lens2, h2);
    const k = lens3.uniforms; k.a.value = rt.texture; k.b.value = h2.texture; k.px.value.set(1 / rt.width, 1 / rt.height); k.hold.value = cine.hold; quad(lens3, f1); const s = smear.uniforms; s.a.value = f1.texture; s.dep.value = rt.depthTexture; s.pi.value.copy(pi); s.back.value.copy(cine.prev).multiply(c.matrixWorld); s.mb.value = cine.mb; s.N.value = [10, 14, 20][level]; quad(smear, f2);
    if (cine.sc) { const q = Bullet.air; q.dep.value = rt.depthTexture; q.res.value.set(rt.width, rt.height); q.near.value = c.near; q.far.value = c.far; ren.autoClear = false; ren.setRenderTarget(f2); ren.render(cine.sc, c); ren.autoClear = true; } return f2; };
  let rt = null, rr, v1, v22, s1, s2, bl = [];
  const RT = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: T.HalfFloatType, depthBuffer: false, ...o });
  const LV = [{ ms: 2, refl: 0, sh: 2048 }, { ms: 4, refl: .33, sh: 2048 }, { ms: 4, refl: .5, sh: 2048 }];
  const size = (w, h, dpr) => {
    W = w; H = h; const L = LV[level], phone = Math.min(dpr, Math.sqrt(scale * 1e6 / (w * h))), full = lite ? phone : Math.min(dpr, 2, Math.sqrt(5.4e6 / (w * h))), k = lite ? phone : Math.min(full, Math.sqrt([1.3e6, 1.9e6, 3.4e6][level] / (w * h)) * scale), air = lite ? 3 : 2, pw = Math.round(w * k), ph = Math.round(h * k); ren.setPixelRatio(1); ren.setSize(Math.round(w * full), Math.round(h * full), false); [rt, rr, v1, v22, s1, s2, ...bl].forEach(t => t && t.dispose()); if (rt) rt.depthTexture.dispose();
    const dt = new T.DepthTexture(pw, ph, T.UnsignedIntType); rt = RT(pw, ph, { depthBuffer: true, depthTexture: dt, samples: Math.min(L.ms, most) }); rr = L.refl ? RT(pw * L.refl, ph * L.refl, { depthBuffer: true, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }) : null; v1 = RT(pw / air, ph / air); v22 = RT(pw / air, ph / air); last.uniforms.hr.value.set(v1.width, v1.height); s1 = RT(pw, ph, { type: T.UnsignedByteType }); s2 = lite ? null : RT(pw, ph, { type: T.UnsignedByteType }); smooth.uniforms.px.value.set(1 / pw, 1 / ph); show.uniforms.px.value.set(1 / pw, 1 / ph); show.uniforms.sz.value.set(pw, ph); show.uniforms.bite.value = k < full * .98 ? .45 : .18; bl = []; let a = pw, b = ph; for (let i = 0; i < (lite ? 5 : 6); i++) { a /= 2; b /= 2; bl.push(RT(a, b)); }
    if (cr) cineSize();
    U.res.value.set(pw, ph); U.refl.value = rr && rr.texture; U.reflOn.value = rr ? 1 : 0; U.sq.value = level; last.uniforms.asp.value = w / h;
    const s = lite ? 1024 : L.sh; if (sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  };
  const mc = new T.PerspectiveCamera(), clip = new T.Plane(), q4 = new T.Vector4(); let odd = 0, most = 4;
  const mirror = c => { // the same view from under the floor
    mc.projectionMatrix.copy(c.projectionMatrix); mc.projectionMatrixInverse.copy(c.projectionMatrixInverse); const R = new T.Matrix4().makeScale(1, -1, 1); mc.matrixWorld.multiplyMatrices(R, c.matrixWorld); const F = new T.Matrix4().makeScale(1, -1, 1); mc.matrixWorld.multiply(F); mc.matrixWorldInverse.copy(mc.matrixWorld).invert(); mc.matrixAutoUpdate = false; mc.matrixWorldAutoUpdate = false; mc.layers.set(0);
    // tilt the near side of the view so it lies on the floor: nothing below the floor gets in, and the mirror can use the same programs as the eye
    clip.normal.set(0, 1, 0); clip.constant = .02; clip.applyMatrix4(mc.matrixWorldInverse); const e = mc.projectionMatrix.elements, n = clip.normal, d = clip.constant; q4.set((Math.sign(n.x) + e[8]) / e[0], (Math.sign(n.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); const k = 2 / (n.x * q4.x + n.y * q4.y + n.z * q4.z + d * q4.w); e[2] = n.x * k; e[6] = n.y * k; e[10] = n.z * k + 1; e[14] = d * k; mc.projectionMatrixInverse.copy(mc.projectionMatrix).invert(); };
  // ---------- fewer triangles ----------
  // Corners that sit closer together than about one dot of the screen are pulled into one, and triangles that become empty are dropped.
  // Each shape then holds up to three lists in one buffer: near, far away, and a plain one for shadows and the floor mirror.
  const thin = (g, sizes) => {
    const A = g.attributes, P = A.position.array, I = g.index.array, N = A.position.count, out = [], ranges = [], from = [], pos = []; let v = N;
    for (const f of sizes) { const start = out.length; if (!f) { for (let i = 0; i < I.length; i += 3) if (I[i] !== I[i + 1] && I[i + 1] !== I[i + 2] && I[i] !== I[i + 2]) out.push(I[i], I[i + 1], I[i + 2]); ranges.push([start, out.length - start]); continue; }
      // follow the short edges: a bevel, a bolt head or a rivet closes up when all of it is smaller than the limit at that distance
      const id = new Int32Array(N).fill(-1), box = new Map(), X = [], up = []; for (let i = 0; i < I.length; i++) { const o = I[i]; if (id[o] >= 0) continue; const x = P[o * 3], y = P[o * 3 + 1], z = P[o * 3 + 2], key = ((Math.round(x * 5000) + 1e6) * 2097152 + Math.round(y * 5000) + 1e6) * 2097152 + Math.round(z * 5000) + 1e6 , k2 = key + '|' + Math.round(z * 5000); let k = box.get(k2); if (k === undefined) { k = up.length; box.set(k2, k); up.push(k); X.push([x, y, z, 1, x, y, z, x, y, z, f(x, y, z)]); } id[o] = k; }
      const top = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, join = (a, b) => { a = top(a); b = top(b); if (a === b) return; const p = X[a], q = X[b], m = Math.min(p[10], q[10]); if (!(m > 0)) return; const l = [0, 1, 2].map(k => Math.min(p[4 + k], q[4 + k])), h = [0, 1, 2].map(k => Math.max(p[7 + k], q[7 + k])); if (Math.hypot(h[0] - l[0], h[1] - l[1], h[2] - l[2]) > m) return; up[b] = a; for (let k = 0; k < 4; k++) p[k] += q[k]; for (let k = 0; k < 3; k++) { p[4 + k] = l[k]; p[7 + k] = h[k]; } p[10] = m; };
      const E = []; for (let i = 0; i < I.length; i += 3) for (let k = 0; k < 3; k++) { const a = id[I[i + k]], b = id[I[i + (k + 1) % 3]]; if (a >= b) continue; const p = X[a], q = X[b], l = Math.hypot(p[4] - q[4], p[5] - q[5], p[6] - q[6]); if (l <= Math.min(p[10], q[10])) E.push([l, a, b]); } E.sort((a, b) => a[0] - b[0]); for (const e of E) join(e[1], e[2]);
      const C = [], num = new Int32Array(up.length).fill(-1), made = new Map(); for (let i = 0; i < N; i++) if (id[i] >= 0) { const t = top(id[i]); if (num[t] < 0) { num[t] = C.length; const q = X[t]; C.push([q[0], q[1], q[2], q[3], true]); } id[i] = num[t]; }
      for (let i = 0; i < I.length; i += 3) { const a = id[I[i]], b = id[I[i + 1]], c = id[I[i + 2]]; if (a === b || b === c || a === c) continue; for (let k = 0; k < 3; k++) { const o = I[i + k], q = C[id[o]]; if (!q[4] || q[3] === 1) { out.push(o); continue; } let m = made.get(o); if (m === undefined) { m = v++; made.set(o, m); from.push(o); pos.push(q[0] / q[3], q[1] / q[3], q[2] / q[3]); } out.push(m); } }
      ranges.push([start, out.length - start]); }
    for (const [n, a] of Object.entries(A)) { const S = a.itemSize, B = new a.array.constructor(v * S); B.set(a.array.subarray(0, N * S)); if (n === 'position') B.set(pos, N * 3); else for (let i = 0; i < from.length; i++) for (let j = 0; j < S; j++) B[(N + i) * S + j] = a.array[from[i] * S + j]; g.setAttribute(n, new T.BufferAttribute(B, S, a.normalized)); }
    g.setIndex(new T.BufferAttribute(new Uint32Array(out), 1)); return ranges;
  };
  let farBot = false; const lists = (o, [main, far, plain]) => { // which list to draw, asked again for every picture
    o.userData.plain = plain; const g = o.geometry, use = r => g.setDrawRange(r[0], r[1]); use(main); o.onBeforeRender = (r, s, c) => use(c === mc || c === gunC ? plain : farBot && far ? far : main); o.onAfterRender = o.onAfterShadow = () => use(main); o.onBeforeShadow = () => use(plain); };
  // how far can your eyes ever get from this spot? You stay on the front platform, so far things never need their small bevels.
  const away = (x, y, z) => Math.hypot(Math.max(0, Math.abs(x) - 20.4), Math.max(0, y - 3.4, .4 - y), Math.max(0, -3 - z));
  const slim = bot => { for (const o of bot) if (lite) { const L = o.geometry.userData.L; if (L) lists(o, [L[0], null, L[1]]); } else lists(o, thin(o.geometry, [() => .0035, () => .009, () => .018])); };
  const thinGun = L => { for (const o of L) lists(o, thin(o.geometry, [null, () => .016]).toSpliced(1, 0, null)); };
  const lighten = bot => {
    if (lite) return slim(bot); // already done when the phone's files were made
    for (const o of halls) { const k = o.name; if (['brickr', 'mortar', 'brick', 'city', 'floor', 'slab', 'yellow', 'ballast', 'outg'].includes(k)) continue; lists(o, thin(o.geometry, [(x, y, z) => { const d = away(x, y, z); return d < 5 ? 0 : d * SMALL; }, (x, y, z) => Math.max(.010, away(x, y, z) * SMALL * 2)]).toSpliced(1, 0, null)); }
    slim(bot); };
  const SMALL = 8.5e-4;
  // ---------- the sun's shadow map ----------
  // The station never moves, so its shadows are drawn once and kept. Each picture starts from that copy and only adds the robot and flying things.
  let still = null, stale = true, blit = false; const halls = [], idle = new T.PerspectiveCamera(1, 1, .1, 1), dot = new T.WebGLRenderTarget(1, 1); idle.position.set(0, 9e4, 0); idle.lookAt(0, 1e5, 1); idle.layers.enable(1); idle.layers.enable(2);
  const fb = t => ren.properties.get(t).__webglFramebuffer, copyMap = (a, b) => { const g = ren.getContext(), n = sun.shadow.mapSize.x; ren.setRenderTarget(b); ren.state.bindFramebuffer(g.READ_FRAMEBUFFER, fb(a)); ren.state.bindFramebuffer(g.DRAW_FRAMEBUFFER, fb(b)); g.blitFramebuffer(0, 0, n, n, 0, 0, n, n, g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT, g.NEAREST); ren.state.bindFramebuffer(g.READ_FRAMEBUFFER, null); ren.state.bindFramebuffer(g.FRAMEBUFFER, fb(b)); };
  const keepStill = () => { // redraw the kept copy, only after something in the station broke
    const cast = halls.filter(o => o.userData.cast ??= o.castShadow), hid = scene.children.filter(o => o !== halls[0].parent && !o.isLight && o.visible); cast.forEach(o => o.castShadow = true); hid.forEach(o => o.visible = false); ren.shadowMap.needsUpdate = true; ren.setRenderTarget(dot); ren.render(scene, idle); hid.forEach(o => o.visible = true); cast.forEach(o => o.castShadow = false);
    const m = sun.shadow.map; if (!still) { still = new T.WebGLRenderTarget(m.width, m.height, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }); ren.initRenderTarget ? ren.initRenderTarget(still) : (ren.setRenderTarget(still), clear0()); } copyMap(m, still); stale = false; };
  let clear0 = null;
  const sunMap = () => { if (!clear0) { clear0 = ren.clear.bind(ren); ren.clear = (...a) => { if (blit && ren.getRenderTarget() === sun.shadow.map) { blit = false; copyMap(still, sun.shadow.map); } else clear0(...a); }; } if (stale) keepStill(); ren.shadowMap.needsUpdate = blit = true; };
  // One picture is made in these steps. They are kept apart so that each one can be timed on its own.
  const run = {
    mirror: c => { mirror(c); ren.setRenderTarget(rr); ren.clear(); const e = scene.matrixWorldAutoUpdate; ren.render(scene, mc); scene.matrixWorldAutoUpdate = e; },
    hall: (c, to = rt) => { c.layers.enable(1); c.layers.enable(2); ren.setRenderTarget(to); ren.clear(); ren.render(scene, c); },
    dust: (c, to = v1) => { const B = beams.uniforms; B.dep.value = rt.depthTexture; B.sh.value = sun.shadow.map && sun.shadow.map.texture; B.sm.value = sun.shadow.matrix; B.pi.value.copy(c.projectionMatrixInverse); B.vw.value.copy(c.matrixWorld); B.eye.value.setFromMatrixPosition(c.matrixWorld); quad(beams, to); },
    blur: () => { blur.uniforms.a.value = v1.texture; blur.uniforms.d.value.set(1 / v1.width, 0); quad(blur, v22); blur.uniforms.a.value = v22.texture; blur.uniforms.d.value.set(0, 1 / v1.height); quad(blur, v1); },
    glow: pic => { first.uniforms.a.value = pic.texture; first.uniforms.px.value.set(.5 / rt.width, .5 / rt.height); quad(first, bl[0]); for (let i = 1; i < bl.length; i++) { down.uniforms.a.value = bl[i - 1].texture; down.uniforms.px.value.set(1 / bl[i - 1].width, 1 / bl[i - 1].height); quad(down, bl[i]); }
      ren.autoClear = false; for (let i = bl.length - 1; i > 0; i--) { up.uniforms.a.value = bl[i].texture; up.uniforms.px.value.set(1 / bl[i].width, 1 / bl[i].height); quad(up, bl[i - 1]); } ren.autoClear = true; },
    film: (c, pic, to = s1) => { last.uniforms.a.value = pic.texture; last.uniforms.b.value = v1.texture; last.uniforms.dep.value = rt.depthTexture; last.uniforms.px.value.set(1 / rt.width, 1 / rt.height); last.uniforms.pi.value.copy(c.projectionMatrixInverse); last.uniforms.g.value = bl[0].texture; quad(last, to); },
    edges: () => { smooth.uniforms.a.value = s1.texture; quad(smooth, lite ? null : s2); }, // a phone stretches the finished picture itself, for free
    show: () => { if (lite) return; show.uniforms.a.value = s2.texture; quad(show, null); } };
  let bots = null; const eyeP = V3();
  const draw = (c, dt) => {
    const t0 = performance.now(); cam = c; c.updateMatrixWorld(); U.time.value += dt; ren.info.reset(); gunShadow(); if (bots) farBot = !cine.on && c.getWorldPosition(eyeP).distanceTo(bots.position) > 14; if (level > 1 || (odd ^= 1) === 1) sunMap();
    const st = !U.room.value; if (rr && st) run.mirror(c); run.hall(c); if (st) { run.dust(c); run.blur(); } const pic = cine.on ? slowShot(c) : rt; run.glow(pic); run.film(c, pic); run.edges(); run.show(); clock(t0);
  };
  // Times every step on this very computer: each one runs a few times, then one dot is read back, which only works once the chip is done.
  const measure = async c => {
    const g = ren.getContext(), px = new Uint8Array(4), done = () => { ren.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); }, rest = () => new Promise(r => setTimeout(r, 30));
    const time = async f => { const L = []; let n = 1; for (let i = 0; i < 6; i++) { await rest(); done(); const t = performance.now(); for (let k = 0; k < n; k++) f(); done(); const e = performance.now() - t; if (!i) { n = clampN(Math.ceil(24 / Math.max(.2, e))); continue; } L.push(e / n); if (e > 900) break; } return L.sort((a, b) => a - b)[L.length >> 1]; };
    const clampN = n => Math.max(1, Math.min(12, n)); draw(c, 0); done(); const out = [], add = async (n, f) => out.push([n, await time(f)]);
    await add('Station, robot and rifle', () => run.hall(c)); await add('Moving sun shadows', () => { sunMap(); ren.setRenderTarget(dot); ren.render(scene, idle); }); if (rr) await add('Floor reflections', () => run.mirror(c)); await add('Rifle shadow', gunShadow); await add('Dust in the air', () => { run.dust(c); run.blur(); }); await add('Glow', () => run.glow(rt)); await add('Film look', () => run.film(c, rt)); await add('Smooth edges and final picture', () => { run.edges(); run.show(); });
    draw(c, 0); return out.sort((a, b) => b[1] - a[1]); };
  // How long does the graphics chip really need for one picture? Put a flag in its queue and see when it gets there.
  let flag = 0, busy = 0;
  const clock = t0 => { if (flag) return; const g = ren.getContext(), f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!f) return; g.flush(); flag = 1; const see = () => { if (g.isContextLost()) { flag = 0; return; } if (g.getSyncParameter(f, g.SYNC_STATUS) !== g.SIGNALED && performance.now() - t0 < 1500) return setTimeout(see, 1); g.deleteSync(f); flag = 0; busy = performance.now() - t0; }; setTimeout(see, 1); };
  return { lite, ready: c => ready(c, rt), stage, get bright() { return !!U.room.value; }, load, loadKit, slim, build, cine, run, gunShadow, sunMap, measure, get most() { return most; }, set most(v) { most = v; }, thinGun, lighten: (b, r) => { bots = r; lighten(b); }, stale: () => { stale = true; }, get rt() { return rt; }, get all() { return { v1, v22, s1, s2, sun, slowShot }; }, baked, pane: (i, j, on) => pane(i, j, on), rifle, solid, armour, glow, size, draw, lib, tex, SUN, U, fx: last.uniforms, get ren() { return ren; }, get busy() { return busy; }, get dots() { return rt ? [rt.width, rt.height] : [0, 0]; }, get level() { return level; }, set level(v) { level = v; }, get scale() { return scale; }, set scale(v) { scale = v; }, get sun() { return sun; } };
})();
