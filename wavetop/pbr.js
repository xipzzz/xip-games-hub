// Wavetop: PBR materials ("physically based rendering").
// Every surface gets two honest numbers: how rough it is, and whether it is metal. Light then does the rest.
// The sky is turned into a soft all-round light, so shiny things reflect the real sky of the game.
const PBR = (() => {
  const T = THREE;
  const COMMON = `
    varying vec3 vWp;
    float eh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float en(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(eh(i),eh(i+vec2(1,0)),f.x),mix(eh(i+vec2(0,1)),eh(i+vec2(1,1)),f.x),f.y);}
    // Tilt the surface by the slope of a height h, given in metres.
    vec3 dent(vec3 N,float h){vec3 p=-vViewPosition,sx=dFdx(p),sy=dFdy(p),r1=cross(sy,N),r2=cross(N,sx);float d=dot(sx,r1);return normalize(abs(d)*N-sign(d)*(dFdx(h)*r1+dFdy(h)*r2));}
    // A thin line at every whole number of x, w wide, that fades out before it can flicker.
    float line(float x,float w){float f=fwidth(x),d=abs(fract(x-.5)-.5);return (1.-smoothstep(w,w+f*1.5,d))*clamp(w*2./(f+1e-5),0.,1.);}`;
  // Adds the shared parts to a standard material. body can change diffuseColor, roughnessFactor, metalnessFactor and normal.
  const build = (m, key, body, extra = {}) => {
    m.onBeforeCompile = s => {
      if (extra.uniforms) Object.assign(s.uniforms, extra.uniforms);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;' + (extra.vHead || '')).replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wq=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wq=instanceMatrix*wq;
        #endif
        vWp=(modelMatrix*wq).xyz;` + (extra.vBody || ''));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON + (extra.fHead || '')).replace('#include <normal_fragment_maps>', `
        float far=length(vViewPosition),near=1./(1.+far*far*.00004);vec3 wn=inverseTransformDirection(normal,viewMatrix);${body}`);
      if (extra.clear) s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', 'vec3 bare=gl_FragColor.rgb;\n#include <fog_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,bare,.62);'); // gates and planes stay easier to see through haze
    };
    m.customProgramCacheKey = () => 'pbr-' + key; return m;
  };
  const KIND = {
    // Painted boards, with a groove between each and some weather near the ground.
    boards: [{ roughness: .58 }, `float y=vWp.y/1.15,g=line(y,.055),row=eh(vec2(floor(y+.5),floor(dot(vWp.xz,vec2(.13,.17)))));
      float worn=smoothstep(.45,.95,en(vWp.xz*.5+vWp.y*.35)*.6+en(vWp.xz*2.3+vWp.y*1.9)*.4);
      diffuseColor.rgb*=mix(1.,.45,g)*(.86+.2*row);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.29,.24),worn*.28);roughnessFactor=mix(.5,.85,worn);
      normal=dent(normal,(fract(y+.5)*.14-g*.1)*near);`],
    // Roof tiles in rows, each a little different.
    tiles: [{ roughness: .5 }, `vec2 al=normalize(vec2(-wn.z,wn.x)+1e-4);float r=vWp.y/.62,q=dot(vWp.xz,al)/.95+floor(r)*.5,t=eh(vec2(floor(q),floor(r)));
      diffuseColor.rgb*=.68+.5*t;diffuseColor.rgb*=1.-.55*max(line(r,.06),line(q,.045)*.7);roughnessFactor=.3+.35*t;
      normal=dent(normal,(-fract(r)*.17+(.25-pow(fract(q)-.5,2.))*.22)*near);`],
    stone: [{ roughness: .9 }, `float n=en(vWp.xz*.9+vWp.y)*.6+en(vWp.xz*3.1-vWp.y*2.)*.4,wet=1.-smoothstep(.3,1.3,vWp.y);diffuseColor.rgb*=(.6+.65*n)*mix(1.,.5,wet);roughnessFactor=mix(.92,.22,wet);normal=dent(normal,n*.35*near);`],
    rock: [{ roughness: .85 }, `vec3 p=vWp;float n=en(p.xy*.11+p.z*.07)*.5+en(p.zy*.34)*.3+en(p.xy*1.1+p.z)*.2,cr=line(en(p.xy*.09+p.z*.05)*5.,.05),ly=fract((p.y+n*7.)/6.5);diffuseColor.rgb*=.72+.42*smoothstep(0.,.18,ly)-.2*smoothstep(.75,1.,ly);
      diffuseColor.rgb*=(.55+.85*n)*(1.-cr*.35);float wet=1.-smoothstep(1.,5.,vWp.y);diffuseColor.rgb*=1.-wet*.45;roughnessFactor=mix(.68+.3*n,.2,wet);normal=dent(normal,(n*3.2-cr*.5)*mix(near,1.,.25));`],
    leaf: [{ roughness: .82 }, `float n=en(vec2(dot(vWp.xz,vec2(1.,.6))*2.4,vWp.y*.9))*.6+en(vWp.xz*4.+vWp.y*3.)*.4;diffuseColor.rgb*=.55+.85*n;normal=dent(normal,n*.8*near);`],
    // Painted steel: a clean semi-gloss, chips and rust low down where the spray reaches.
    steel: [{ roughness: .3, metalness: 0 }, `float n=en(vec2(atan(wn.x,wn.z)*3.,vWp.y*.55))*.5+en(vWp.xz*1.7+vWp.y*1.3)*.5,rust=smoothstep(.55,.72,n+.4*(1.-smoothstep(1.,13.,vWp.y))-.12);
      diffuseColor.rgb=mix(diffuseColor.rgb*(.86+.24*n),vec3(.2,.075,.03),rust*.85);roughnessFactor=mix(.24+.16*n,.92,rust);float j=line(vWp.y/7.,.012);diffuseColor.rgb*=1.-j*.5;normal=dent(normal,(-j*.12-rust*.06)*near);`],
    gloss: [{ roughness: .22 }, `float n=en(vWp.xz*1.4+vWp.y);diffuseColor.rgb*=.9+.14*n;roughnessFactor=.14+.22*n;`],
    glass: [{ roughness: .04, color: '#141d2e', emissive: '#ffb040', emissiveIntensity: 1.1 }, `\n#if defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)\n totalEmissiveRadiance*=vColor*vColor;diffuseColor.rgb=vec3(.02,.03,.05);\n#endif\n`]
  };
  const cache = {};
  const kind = (k, two) => cache[k + !!two] = cache[k + !!two] || build(new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, side: two ? T.DoubleSide : T.FrontSide, envMapIntensity: .75, ...KIND[k][0] }), k, KIND[k][1], { clear: k === 'steel' });

  // The planes: clear-coated paint, polished brass, dark glass. Roughness and metal come with each part of the model.
  const plane = () => cache.plane = cache.plane || build(new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .8 }), 'plane', `
      roughnessFactor=vRm.x;metalnessFactor=vRm.y;float n=en(vOp.xz*1.6)*.5+en(vOp.zy*5.+vOp.x)*.5,skin=step(.2,vRm.x)*(1.-step(.5,vRm.y));
      float seam=skin*max(abs(vOp.x)>1.4?max(line(vOp.x/1.43,.011),line((vOp.z-.35)/2.6,.007)):line((vOp.z+.3)/1.75,.011),0.);
      float soot=smoothstep(.9,3.1,vOp.z)*skin*smoothstep(.35,.8,en(vec2(vOp.x*3.+vOp.y*2.,vOp.z*.6)))*step(abs(vOp.x),2.7);
      diffuseColor.rgb*=(1.-seam*.6)*(1.-soot*.55)*(.93+.1*n);diffuseColor.rgb=mix(diffuseColor.rgb,pow(diffuseColor.rgb,vec3(1.35)),skin);roughnessFactor=clamp(roughnessFactor*(.75+.6*n)+soot*.35,.02,1.);normal=dent(normal,-seam*.03);
      // A thin rim of light, a little stronger far away, so planes stand out from the sea.
      float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);totalEmissiveRadiance+=diffuseColor.rgb*(rim*.5+.5*smoothstep(60.,420.,far))+vec3(rim*.05);`,
    { clear: true, vHead: 'attribute vec2 rm;varying vec2 vRm;varying vec3 vOp;', vBody: 'vRm=rm;vOp=position;', fHead: 'varying vec2 vRm;varying vec3 vOp;' });

  // The sky as a light. One picture for the pale sky, one for the sunset.
  const env = {}; let gen;
  const sky = (ren, skyMesh, sea, rich) => {
    if (env[rich]) return env[rich]; gen = gen || new T.PMREMGenerator(ren);
    const s = new T.Scene(), k = new T.Mesh(new T.SphereGeometry(50, 32, 20), skyMesh.material), w = new T.Mesh(new T.CircleGeometry(48, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: sea })); w.position.y = -1.5; s.add(k, w);
    return env[rich] = gen.fromScene(s, .015, .1, 100).texture;
  };
  return { kind, plane, sky, build };
})();
