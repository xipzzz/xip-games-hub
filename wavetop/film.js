// Wavetop: motion blur and colour grading, the last steps before the picture reaches your screen.
// Motion blur: a real camera keeps its shutter open for a moment, so anything that moves across the picture leaves a smear.
// We ask where each dot of the picture was one moment ago, then mix the colours along that short path.
const Film = (() => {
  const T = THREE, PLANES = 6, vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', mat = (f, un) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u;' + f, uniforms: un, depthTest: false, depthWrite: false });
  const list = () => ({ value: Array.from({ length: PLANES }, () => new T.Matrix4()) });
  // Step one: how far did each dot move? Planes have their own path, so your plane stays sharp while the sea rushes by.
  const move = mat(`uniform sampler2D dep;uniform mat4 pi,back,into[${PLANES}],was[${PLANES}];uniform float k,asp;
    void main(){float z=texture2D(dep,u).r;vec4 v=pi*vec4(vec3(u,z)*2.-1.,1.);vec3 p=v.xyz/v.w;float d=length(p);if(z>=1.){p*=9000./d;d=9000.;}
      vec4 o=back*vec4(p,1.);
      if(d<400.)for(int i=0;i<${PLANES};i++){vec3 q=(into[i]*vec4(p,1.)).xyz;if(abs(q.x)<10.6&&q.y>-3.4&&q.y<5.6&&q.z>-11.&&q.z<15.){o=was[i]*vec4(q,1.);break;}}
      vec2 m=o.w>.5?(u-(o.xy/o.w*.5+.5))*k:vec2(0.);float l=length(m*vec2(asp,1.));m*=smoothstep(.05,.62,length((u-vec2(.5,.5))*vec2(min(asp,1.5),.8)))*.9+.1;m*=min(1.,.034/max(l,1e-5));gl_FragColor=vec4(m,d,1.);}`, { dep: { value: null }, pi: { value: new T.Matrix4() }, back: { value: new T.Matrix4() }, into: list(), was: list(), k: { value: 0 }, asp: { value: 1 } });
  // Step two: mix along the path. A sharp thing in front never smears onto what is behind it, and a fast thing in front may.
  const smear = mat(`uniform sampler2D a,m;uniform vec2 px;
    void main(){vec4 c=texture2D(m,u);vec2 v=c.xy;float best=dot(v,v);
      for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.)*px*7.;vec4 q=texture2D(m,u+o);float l=dot(q.xy,q.xy);if(q.z<c.z*.95&&l>best){best=l;v=q.xy;}}
      vec3 own=texture2D(a,u).rgb;float n=length(v/px);if(n<.8){gl_FragColor=vec4(own,1.);return;}
      float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5,w=1.,N=clamp(ceil(n),5.,14.);vec3 s=own; // a short path needs fewer looks
      for(int i=0;i<14;i++){if(float(i)>=N)break;float t=(float(i)+.5+j)/N-.5;vec2 p=clamp(u+v*t,px,1.-px);vec4 q=texture2D(m,p);
        float far=abs(t)*n,behind=smoothstep(c.z*.86,c.z*.96,q.z),front=clamp(length(q.xy/px)*.5-far+1.,0.,1.),mine=clamp(length(c.xy/px)*.5-far+1.,0.,1.),g=mix(front,mine,behind);
        s+=min(texture2D(a,p).rgb,vec3(5.))*g;w+=g;}
      gl_FragColor=vec4(s/w,1.);}`, { a: { value: null }, m: { value: null }, px: { value: new T.Vector2() } });
  // Colour grading: the job a film colourist does. Soft bright parts, deeper darks, cool shadows, warm lights.
  const GRADE = `vec3 grade(vec3 c,vec2 q){
      c*=.84;c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.); // film curve: bright light rolls off gently, so the sky by the sun keeps its colour
      c=mix(c,c*c*(3.-2.*c),.3);float l=dot(c,vec3(.2126,.7152,.0722)),k=smoothstep(.0,.55,l);
      c*=mix(vec3(.82,1.,1.2),vec3(1.08,.985,.93),k);c+=vec3(.0,.004,.011)*(1.-k); // cool shadows, warm lights
      float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),v=1.08+.34*(1.-(hi-lo)/max(hi,1e-3));c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,v); // dull colours get a bigger lift than strong ones
      return max(c,0.)*(1.-smoothstep(.12,.62,dot(q,q))*.42);}`;
  // Last touch: find jagged steps in the finished picture and smooth along them.
  const smooth = mat(`uniform sampler2D a;uniform vec2 px;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
    void main(){vec3 m=texture2D(a,u).rgb;float M=L(m),A=L(texture2D(a,u+vec2(-1.,-1.)*px).rgb),B=L(texture2D(a,u+vec2(1.,-1.)*px).rgb),C=L(texture2D(a,u+vec2(-1.,1.)*px).rgb),D=L(texture2D(a,u+px).rgb),lo=min(M,min(min(A,B),min(C,D))),hi=max(M,max(max(A,B),max(C,D)));
      if(hi-lo<max(.04,hi*.1)){gl_FragColor=vec4(m,1.);return;}
      vec2 d=vec2(-((A+B)-(C+D)),(A+C)-(B+D));float s=max((A+B+C+D)*.03125,.0078);d=clamp(d/(min(abs(d.x),abs(d.y))+s),-8.,8.)*px;
      vec3 p=.5*(texture2D(a,u-d/6.).rgb+texture2D(a,u+d/6.).rgb),q=p*.5+.25*(texture2D(a,u-d*.5).rgb+texture2D(a,u+d*.5).rgb);float l=L(q);gl_FragColor=vec4(l<lo||l>hi?p:q,1.);}`, { a: { value: null }, px: { value: new T.Vector2() } });
  const finish = (quad, tex, w, h) => { smooth.uniforms.a.value = tex; smooth.uniforms.px.value.set(1 / w, 1 / h); quad(smooth, null); };
  const pose = new T.Matrix4(), eye = new T.Vector3(), prevP = new T.Matrix4(), tmp = new T.Matrix4(), prev = Array.from({ length: PLANES }, () => new T.Matrix4()); let has = false;
  // from: the picture. depth: how far each dot is. path: small store for movement. to: the picture with blur. open: how long the shutter stays open, in seconds.
  const blur = (quad, cam, from, depth, path, to, objs, dt, open) => {
    const U = move.uniforms; pose.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const jump = eye.distanceTo(cam.position) > 40; eye.copy(cam.position);
    const go = has && !jump && dt > 1e-4 && open > 0; U.dep.value = depth; U.pi.value.copy(cam.projectionMatrixInverse); U.k.value = go ? open / dt : 0; U.asp.value = cam.aspect;
    U.back.value.multiplyMatrices(prevP, cam.matrixWorld);
    objs.forEach((o, i) => { o.updateMatrixWorld(); U.into.value[i].copy(tmp.copy(o.matrixWorld).invert()).multiply(cam.matrixWorld); U.was.value[i].multiplyMatrices(prevP, prev[i]); prev[i].copy(o.matrixWorld); });
    if (dt > 0 || !has) prevP.copy(pose); has = true;
    quad(move, path); const V = smear.uniforms; V.a.value = from; V.m.value = path.texture; V.px.value.set(1 / to.width, 1 / to.height); quad(smear, to);
  };
  return { blur, finish, GRADE };
})();
