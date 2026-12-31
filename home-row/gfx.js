// Drawing: one light model for the street, the zombies and the keyboard, plus soft shadows, sky and the final picture.
import * as T from './three.module.min.js';
import { MeshoptDecoder as Fast } from './meshopt_decoder.js'; let D = Fast;
export { T };
export const u8 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const V3 = (x, y, z) => new T.Vector3(x, y, z), RGB = h => { const c = new T.Color(h); return V3(c.r, c.g, c.b); };
// everything that every shader shares
export const U = { uT: { value: 0 }, uCam: { value: V3() }, uSun: { value: V3(0, 1, 0) }, uSunC: { value: V3() }, uTop: { value: V3() }, uHor: { value: V3() }, uGnd: { value: V3() }, uFog: { value: V3() }, uFogK: { value: .012 }, uNight: { value: 0 }, uSkyT: { value: V3() }, uSkyH: { value: V3() }, uCloud: { value: V3() }, uCov: { value: .5 },
  uShS: { value: null }, uShD: { value: null }, uMS: { value: new T.Matrix4() }, uMD: { value: new T.Matrix4() }, uFocus: { value: 6 }, uLamp: { value: [] }, uPop: { value: new T.Vector4(0, 0, 0, 0) }, uPopC: { value: V3(1, .8, .4) }, uBones: { value: null }, uAtlas: { value: null }, uSigns: { value: null }, uSoft: { value: 1 } };
const VCOM = `precision highp float; precision highp int; precision highp sampler2D; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uCam; uniform float uT;`;
export const COM = `precision highp float; precision highp sampler2D; precision highp sampler2DShadow;
uniform vec3 uCam,uSun,uSunC,uTop,uHor,uGnd,uFog,uSkyT,uSkyH,uCloud,uPopC; uniform float uT,uFogK,uNight,uFocus,uSoft; uniform sampler2DShadow uShS,uShD; uniform mat4 uMS,uMD; uniform vec4 uLamp[10]; uniform vec4 uPop;
layout(location=0) out vec4 oC;
float h12(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+1.),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 skyc(vec3 d){float t=clamp(d.y*1.6+.02,0.,1.);vec3 c=mix(uSkyH,uSkyT,pow(t,.62));float s=max(dot(d,uSun),0.);return c+uSunC*(.05*pow(s,6.)+.10*pow(s,40.));}
float tap(sampler2DShadow m,vec4 q,float r,float a,int n){vec3 p=q.xyz/q.w*.5+.5;if(any(lessThan(p.xy,vec2(.002)))||any(greaterThan(p.xy,vec2(.998)))||p.z>1.)return 1.;float s=0.;for(int i=0;i<n;i++){float t=(float(i)+.5)/float(n),g=a+float(i)*2.39996;s+=texture(m,vec3(p.xy+sqrt(t)*r*vec2(cos(g),sin(g)),p.z-.00035));}return s/float(n);}
float shade(vec3 P,vec3 N){float nl=dot(N,uSun);if(nl<=0.)return 0.;vec3 q=P+N*(.030+.05*(1.-nl));float a=h12(gl_FragCoord.xy)*6.283;float s=tap(uShS,uMS*vec4(q,1.),.00085*uSoft,a,9);if(s<=0.)return 0.;return s*tap(uShD,uMD*vec4(P+N*.018,1.),.0016*uSoft,a,9);}
vec3 lit(vec3 al,vec3 N,vec3 P,float ro,float ao,vec3 bo,float sss,float glow){
  vec3 V=normalize(uCam-P);float nv=clamp(dot(N,V),.02,1.),nl=dot(N,uSun);float sh=shade(P,normalize(N+uSun*sss*.35));
  float w=.42*sss;float d=clamp((nl+w)/(1.+w),0.,1.);d*=d>0.?1.:0.;
  vec3 amb=mix(uGnd,uTop,N.y*.5+.5)+uHor*(1.-abs(N.y))*.45;amb*=ao;amb+=bo*uSunC*.17;
  vec3 warm=mix(vec3(1.),vec3(1.10,.86,.78),sss*(1.-clamp(nl*1.6,0.,1.))*.7);
  vec3 c=al*(amb+uSunC*d*sh*warm);
  float a=max(ro*ro,.02);vec3 H=normalize(V+uSun);float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);float dd=nh*nh*(a*a-1.)+1.;float D=min(a*a/(3.14159*dd*dd),60.);float G=.25/mix(mix(2.*max(nl,0.)*nv,max(nl,0.)+nv,.5),1.,a*.5);float f0=.04;float F=f0+(1.-f0)*pow(1.-vh,5.);
  c+=uSunC*max(nl,0.)*sh*D*F*G;
  vec3 R=reflect(-V,N);float Fv=f0+(max(1.-ro,f0)-f0)*pow(1.-nv,5.);vec3 env=mix(uGnd*.6,skyc(R),smoothstep(-.25,.35,R.y));env=mix(env,uTop,ro*.7);float so=clamp(R.y*2.+.6+ao*.6,0.,1.);c+=env*Fv*ao*so*mix(1.,.55,ro);
  c+=(uTop*.5+uSunC*.10)*pow(1.-nv,3.5)*ao*(.16+.34*sss)*smoothstep(-.6,.5,N.y+dot(N,uSun)*.5);
  if(uNight>.01){for(int i=0;i<10;i++){vec3 L=uLamp[i].xyz-P;float r2=dot(L,L);if(r2<46.){L/=sqrt(r2);float q=clamp(dot(N,L)*.75+.25,0.,1.)*uLamp[i].w/(1.+r2*.62)*(1.-r2/46.);c+=al*vec3(1.,.62,.28)*q*uNight*(.35+.65*ao);}}}
  if(uPop.w>.01){vec3 L=uPop.xyz-P;float r2=dot(L,L);L/=sqrt(r2)+.001;c+=al*uPopC*uPop.w*clamp(dot(N,L)*.6+.4,0.,1.)/(1.+r2*1.2);}
  return c+al*glow;}
vec4 done(vec3 c,vec3 P){float d=length(uCam-P);float f=1.-exp(-max(d-7.,0.)*uFogK);vec3 v=normalize(P-uCam);vec3 fc=mix(uFog,uFog+uSunC*.10,pow(max(dot(v,uSun),0.),4.));c=mix(c,fc,f);float far=smoothstep(uFocus+16.,uFocus+75.,d)*.75,nr=smoothstep(2.0,.7,d)*.7;return vec4(min(c,vec3(24.)),max(far,nr));}
vec3 tileP(vec2 u,vec3 a,vec3 b,vec3 c){vec2 i=floor(u),f=fract(u)-.5;float r=length(f),an=atan(f.y,f.x);float pet=.20+.13*cos(an*4.);float k=smoothstep(.02,-.02,r-pet);float co=smoothstep(.02,-.02,abs(length(abs(f)-.5)-.27)-.045);float ce=smoothstep(.02,-.02,r-.085);float g=step(.475,max(abs(f.x),abs(f.y)));vec3 q=vec3(.96,.93,.84);q=mix(q,a,co);q=mix(q,mod(i.x+i.y,2.)<1.?b:a,k);q=mix(q,c,ce);return mix(q,vec3(.62,.60,.55),g*.7);}
`;
// ------------------------------------------------ street
const VS = `${VCOM} in vec3 position; in vec3 normal; in vec4 aC; in vec4 aB; in vec4 aM; uniform vec3 uMn; uniform float uSc; out vec3 vP,vN; out vec4 vC,vB,vM; flat out float vPat;
void main(){vP=position*uSc+uMn; vN=normal; vC=aC; vB=aB; vM=aM; vPat=floor(aM.x*255.+.5); 
 if(vPat==8.){float k=sin(uT*1.3+vP.x*.8+vP.z*.6)+.5*sin(uT*2.9+vP.x*2.1);vP.xz+=vec2(.018,.010)*k*smoothstep(1.2,4.5,vP.y);} if(vPat==10.){vP.x+=.03*sin(uT*1.4+floor(vP.z*.5)*2.+vP.x*.4)*smoothstep(4.2,2.5,vP.y);} gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
const FS = `${COM} in vec3 vP,vN; in vec4 vC,vB,vM; flat in float vPat;
float G(float z){z=min(z,0.);return .0019*z*z;}
void main(){vec3 N=normalize(vN),al=lin(vC.rgb),P=vP;float ro=vB.a,em=vM.y*2.,ao=vC.a,sss=0.,glow=0.;vec3 add=vec3(0.);int p=int(vPat);float dist=length(uCam-P);
 if(p==1){float n=n3(P*vec3(1.3,.9,1.3))*.6+n3(P*4.7)*.3;al*=.90+.17*n;float dirt=smoothstep(1.3,.0,P.y-G(P.z))*n3(P*3.);al=mix(al,al*vec3(.72,.66,.58),dirt*.55);float dr=smoothstep(.62,.9,n2(vec2(P.z*3.1,P.y*.35)));al*=1.-.10*dr;}
 else if(p==2){float s=P.x*1.4;float r=fract(s+floor(P.z*4.5)*0.);al*=.82+.26*smoothstep(.0,.35,r)*(1.-.35*smoothstep(.75,1.,r))+.12*h12(vec2(floor(s),floor(P.z*4.5)))-.05;}
 else if(p==3){vec2 q=P.xz;float g=n2(q*42.)*.5+n2(q*17.)*.5;float big=n2(q*.55)*.6+n2(q*1.7)*.4;al*=.80+.22*g+.18*(big-.5);
  vec2 pc=floor(q*vec2(.45,.22)+3.);if(h12(pc)>.80){vec2 f=fract(q*vec2(.45,.22)+3.);vec2 e=smoothstep(.10,.12,f)*smoothstep(.90,.88,f);float m=e.x*e.y;al=mix(al,al*.74,m);}
  float cr=abs(n2(q*1.6+n2(q*5.)*.9)-.5);al*=1.-.45*smoothstep(.012,.0,cr)*step(.45,n2(q*.4+9.));
  float wear=smoothstep(.18,.55,n2(q*7.)*.6+n2(q*28.)*.5);vec3 wh=vec3(.86,.85,.80),ye=vec3(.95,.62,.08);float ax=abs(q.x);
  float zc=step(q.y,-2.35)*step(-4.55,q.y)*step(ax,3.05)*step(.5,fract(q.x*.82+.25));float cd=step(ax,.055)*step(fract(q.y*.30),.45)*step(q.y,-6.2);float st=step(ax,3.05)*step(abs(q.y+5.35),.10);
  al=mix(al,wh,max(max(zc,cd),st)*wear);float dy=max(smoothstep(.040,.034,abs(ax-3.40)),smoothstep(.040,.034,abs(ax-3.23)))*step(q.y,-5.3);al=mix(al,ye,dy*wear);
  float pud=smoothstep(.70,.78,n2(q*.42+vec2(4.,1.)));ro=mix(ro,.55,pud*.5);al*=1.-.18*pud;}
 else if(p==6){vec2 q=vec2(P.x,P.z)*vec2(1.6,1.6);vec2 f=abs(fract(q)-.5);float j=smoothstep(.475,.49,max(f.x,f.y));al*=(.92+.14*h12(floor(q)))*(1.-.35*j*step(.5,N.y));al*=.92+.16*n2(P.xz*9.);}
 else if(p==7){vec2 q=abs(N.x)>.6?P.zy*4.6:abs(N.z)>.6?P.xy*4.6:P.xz*4.6;vec3 a=lin(vec3(.13,.50,.55)),b=lin(vec3(.88,.35,.36)),c=lin(vec3(.98,.76,.22));al=mix(al,tileP(q,a,b,c),.92);ro=.16;}
 else if(p==8){sss=.8;al*=.86+.25*n3(P*3.);ao=mix(ao,1.,.15);}
 else if(p==9){float on=em*uNight;vec3 w=mix(vec3(1.,.55,.20),vec3(1.,.78,.45),h12(floor(P.zy*vec2(.8,.6))));add=lin(w)*on*2.1*(.6+.4*n3(P*2.));al*=.9;}
 else if(p==10){float rb=abs(fract(P.y*17.)-.5);al*=.86+.22*rb;sss=1.;float q=mix(.22,2.0,uNight);add=al*q*(.8+.2*sin(uT*1.7+P.x*3.+P.z));}
 else if(p==11){vec2 q=(P.xy+P.z)*46.;al*=.72+.4*step(.5,fract(q.x+floor(q.y)*.5));}
 else if(p==12){float on=step(.55,h12(floor(vec2(P.x*.8,P.y*.8))));add=vec3(1.,.72,.38)*on*uNight*.9;}
 if(p!=8&&p!=10)al*=.96+.08*n3(P*13.);
 vec3 c=lit(al,N,P,ro,ao,lin(vB.rgb)*1.,sss,0.)+add; if(!gl_FrontFacing&&p!=8)c*=.9; oC=done(c,P);}`;
// ------------------------------------------------ zombies
const VZ = `${VCOM} in vec3 position; in vec3 normal; in vec4 aC; in vec4 aD; in vec4 aM; in vec4 aJ; in vec4 aW; in float aRow; uniform vec3 uMn; uniform float uSc; uniform sampler2D uBones; out vec3 vP,vN,vR,vRN; out vec4 vC,vD,vM; flat out vec4 vI0,vI1,vI2,vI3;
mat4x3 bone(int j,int r){int x=j*3;vec4 a=texelFetch(uBones,ivec2(x,r),0),b=texelFetch(uBones,ivec2(x+1,r),0),c=texelFetch(uBones,ivec2(x+2,r),0);return mat4x3(a.x,b.x,c.x,a.y,b.y,c.y,a.z,b.z,c.z,a.w,b.w,c.w);}
void main(){int r=int(aRow+.5);vR=position*uSc+uMn;vRN=normal;ivec4 j=ivec4(aJ+.5);mat4x3 m=bone(j.x,r)*aW.x;if(aW.y>0.)m+=bone(j.y,r)*aW.y;if(aW.z>0.)m+=bone(j.z,r)*aW.z;if(aW.w>0.)m+=bone(j.w,r)*aW.w;
 vP=m*vec4(vR,1.);vN=mat3(m)*normal;vC=aC;vD=aD;vM=aM;vI0=texelFetch(uBones,ivec2(72,r),0);vI1=texelFetch(uBones,ivec2(73,r),0);vI2=texelFetch(uBones,ivec2(74,r),0);vI3=texelFetch(uBones,ivec2(75,r),0);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
const FZ = `${COM} in vec3 vP,vN,vR,vRN; in vec4 vC,vD,vM; flat in vec4 vI0,vI1,vI2,vI3; uniform vec4 uEL,uER;
float ln1(float x,float w){float d=fwidth(x);return smoothstep(w+d,w-d,abs(x));}
void main(){vec3 N=normalize(vN),al=lin(vC.rgb),c2=lin(vD.rgb),R=vR;float ro=vM.y,ao=vC.a,sss=0.;int p=int(vD.a*255.+.5),sl=int(vM.x*255.+.5);float ax=abs(R.x);float k=0.;
 if(p==1)k=step(.5,fract(R.y*11.+R.x*(.6)));
 else if(p==2){vec2 q=fract(vec2(R.x,R.y)*13.);k=.5*(step(.5,q.x)+step(.5,q.y));}
 else if(p==3){vec2 q=vec2(R.x+R.z*.6,R.y)*11.;q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q)-.5;float a=atan(f.y,f.x),r=length(f);k=smoothstep(.03,-.03,r-(.20+.085*cos(a*5.+floor(q.x))));if(r<.075){k=0.;al=lin(vec3(1.,.97,.86));}}
 else if(p==4){vec2 q=vec2(R.x+R.z*.7,R.y)*6.4;q.x+=.5*mod(floor(q.y),2.);vec2 i=floor(q),f=fract(q)-.5;float g=h12(i)*6.28;f=mat2(cos(g),-sin(g),sin(g),cos(g))*f;float lf=abs(f.y)-.17*sqrt(max(0.,1.-f.x*f.x*5.2));k=smoothstep(.02,-.02,lf)*smoothstep(.012,.03,abs(f.y)+.02*step(.5,fract(f.x*9.+abs(f.y)*6.)));if(h12(i+7.)>.6)c2=lin(vec3(.10,.55,.52));}
 else if(p==5)k=.65*ln1(fract(R.x*24.+R.z*10.)-.5,.10);
 else if(p==6)k=.55*step(.5,fract((R.x+R.z*.8)*42.));
 else if(p==8)k=step(ax,.30)*step(.205-.02,ax+R.z*0.)*0.+smoothstep(.012,.0,abs(abs(R.z+.004)-.0)-.016)*step(.09,ax);
 else if(p==10){k=.35*n2(vec2(R.x+R.z,R.y)*vec2(170.,60.))+.35*smoothstep(.10,.0,abs(R.y-.33))*smoothstep(-.02,.06,R.z);}
 else if(p==12)k=step(.62,fract((R.x+R.y)*15.));
 else if(p==13)k=step(abs(R.y-.985),.036)+step(abs(R.y-.915),.012)*step(ax,.24);
 else if(p==14)k=step(ax,.050)*step(.02,ax*0.+.5)*step(1.46,R.y)*(1.-step(ax,.022));
 else if(p==15){vec2 q=(R.xy-vec2(0.,1.00))*vec2(1.,1.);float s=abs(length(q-vec2(0.,.0))-.075);k=step(R.z,-.45)*max(smoothstep(.014,.010,s)*step(-.02,q.y+abs(q.x)*.0),smoothstep(.014,.010,length(q)-.024));k=max(k,smoothstep(.006,.004,abs(R.y-.86)-.008)*step(R.z,-.2));}
 else if(p==16)k=step(abs(R.y-1.635),.020);
 else if(p==17){vec2 q=R.xy-vec2(0.,.90);float s=smoothstep(.010,.006,abs(length(q)-.075)-.012);float e=smoothstep(.006,.003,length(vec2(abs(q.x)-.028,q.y-.015))-.011);float m=smoothstep(.006,.003,abs(length(q-vec2(0.,.004))-.040)-.006)*step(q.y,-.012);k=max(s,max(e,m))*step(.02,R.z);}
 else if(p==18){float z1=ln1(R.x,.006)*step(0.,R.z);k=max(z1,step(abs(R.y-1.0-ax*.35),.024)*step(ax,.7));}
 else if(p==19)k=step(abs(R.z+.004),.013)*step(.06,ax)+step(abs(R.z+.038),.006)*step(.06,ax);
 else if(p==20){k=step(abs(R.y-.80),.004)*step(ax,.09)+step(abs(ax-.09),.004)*step(R.y,.80)*step(.70,R.y);vec2 q=(R.xy-vec2(0.,.95))*vec2(1.,1.);k=max(k,smoothstep(.004,.0,abs(length(q)-.042)-.006));k=max(k,smoothstep(.004,.0,abs(length(q-vec2(.048,0.))-.018)-.006)*step(.030,q.x));}
 else if(p==21){k=step(abs(R.y-.80),.022)+step(abs(ax-.115),.020)*step(.80,R.y);if(k>.5){ro=.25;}}
 else if(p==22)k=step(.55,fract((R.x+R.z*.5)*15.));
 else if(p==23){vec2 q=(R.xy-vec2(0.,.93))*13.;k=smoothstep(.05,-.05,abs(q.x+.35*sign(q.y)*(-1.))+abs(q.y)*.55-.42)*step(0.,R.z);}
 k=clamp(k,0.,1.);
 vec3 t=sl==0?vI0.rgb:sl==1?vI1.rgb:sl==2?vI2.rgb:sl==3?mix(vec3(1.),vI1.rgb,.35):vec3(1.);
 if(p==9){vec4 e=R.x>0.?uEL:uER;vec3 q=(R-e.xyz)/e.w;float r=length(q.xy),aw=fwidth(r)*1.2;float pu=smoothstep(.27+aw,.27-aw,r),ir=smoothstep(.50+aw,.50-aw,r);float a=atan(q.y,q.x);float vein=smoothstep(.10,.0,abs(sin(a*4.+n2(q.xy*5.)*4.+vI3.x*9.))-.02)*smoothstep(.60,.95,r);al=mix(al,lin(vec3(.86,.36,.34)),vein*.55);al=mix(al,lin(mix(vec3(.98,.80,.28),vec3(.80,.92,.40),fract(vI3.x*3.7)))*(.75+.5*smoothstep(.25,.5,r)),ir*step(0.,q.z));al=mix(al,vec3(.012,.010,.018),pu*step(0.,q.z));al=mix(al,al*.5,smoothstep(.06,.0,abs(r-.5))*.5*step(0.,q.z));ro=.10;ao=mix(ao,1.,.45);}
 else al=mix(al,c2,k)*t;
 if(sl==0){sss=1.;float lu=dot(al,vec3(.3,.6,.1));al=max(mix(vec3(lu),al,1.32),0.);al*=.93+.14*n3(R*26.+vI3.x*40.);ro=mix(ro,.36,smoothstep(.45,.75,n3(R*9.)))*1.;}
 else if(sl!=4)al*=.92+.14*n3(R*vec3(75.,75.,75.));
 if(vI3.y>.0){float g=smoothstep(1.-vI3.y,1.2-vI3.y,1.-R.y*.35+n3(R*12.)*.3);al=mix(al,lin(vec3(.45,.95,.25)),g*.7);}
 vec3 c=lit(al,N,vP,ro,ao,al*0.+vec3(.20,.17,.13)*(1.-N.y)*.5,sss,0.);
 if(p==9){vec3 V=normalize(uCam-vP);vec3 H=normalize(normalize(vec3(-.35,.75,.55))+V);c+=vec3(1.6)*smoothstep(.985,.992,dot(N,H));}
 float fl=vI0.a;c=mix(c,c*1.5+vec3(.75,.62,.38),clamp(fl,0.,1.)*.62);c=mix(c,vec3(.02,.015,.035),clamp(vI1.a,0.,1.));
 oC=done(c,vP);}`;
// ------------------------------------------------ things drawn many times: keys, stars, puffs, drops
const VI_ = `${VCOM} in vec3 position; in vec3 normal; in vec4 aC; in vec4 aB; in vec4 aM; in mat4 iM; in vec4 iS; in vec4 iC; uniform vec3 uMn; uniform float uSc; out vec3 vP,vN,vR,vRN; out vec4 vC,vB,vM,vS,vK;
void main(){vR=position*uSc+uMn;vRN=normal;vec4 w=iM*vec4(vR,1.);vP=w.xyz;vN=mat3(iM)*normal;vC=aC;vB=aB;vM=aM;vS=iS;vK=iC;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FI_ = `${COM} in vec3 vP,vN,vR,vRN; in vec4 vC,vB,vM,vS,vK; uniform sampler2D uAtlas;
void main(){vec3 N=normalize(vN),al=lin(vC.rgb)*vK.rgb,P=vP;float ro=vB.a,ao=vC.a;int p=int(vM.x*255.+.5);vec3 add=vec3(0.);float sss=.15;float inkA=0.;vec2 gu=vR.xz/.30+.5;vec2 gx=dFdx(gu)/8.*vec2(1.,-1.),gy=dFdy(gu)/8.*vec2(1.,-1.);
 if(p==30){ro=max(ro,.34);al=vC.g>vC.r+.1&&vS.w<.5?lin(vec3(.05,.62,.42)):al; // keys: letter pressed into the tile. S = glyph, lit, wrong, dead
  float top=smoothstep(.10,.13,vR.y)*smoothstep(.45,.75,vRN.y);vec3 g1=mix(vec3(1.),vec3(.62,.70,.45),vS.w);al*=g1*.60;al=mix(al,vec3(1.,.42,.045),vS.y*.92*smoothstep(.09,.12,vR.y));ao*=mix(.55,1.,smoothstep(.0,.13,vR.y));
  if(vS.x>=0.){vec2 u=vec2(vR.x,vR.z)/.30+.5;if(all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.)))){float ce=floor(vS.x+.5);vec2 cell=vec2(mod(ce,8.),floor(ce/8.+.001));vec2 q=(cell+vec2(u.x,u.y))/8.;q.y=1.-q.y;float a=textureGrad(uAtlas,q,gx,gy).r;float a2=textureGrad(uAtlas,q+vec2(.0014,-.0018),gx,gy).r;vec3 ink=vK.a>.5?vec3(.50,.022,.014):vec3(.007,.011,.028);al=mix(al,mix(ink,vec3(.10,.13,.07),vS.w),a*top);inkA=a*top;al*=1.+.25*(a2-a)*top;ro=mix(ro,.95,a*top);}}
  float jade=smoothstep(.125,.105,vR.y);ro=mix(ro,.30,jade*.5);sss=.5;
  float pul=.80+.20*sin(uT*7.);add+=vec3(1.,.34,.03)*vS.y*pul*(.10+.75*jade+.16*top)*(1.-inkA);
  al=mix(al,vec3(.9,.05,.04),vS.z*.75);add+=vec3(.9,.03,.02)*vS.z*.6;}
 else if(p==31){ // tray
  float lip=step(1.03,vR.z)*step(vRN.y,.6);vec2 q=vec2(vR.x,vR.y+.02)*7.2;if(vRN.z>.45&&vR.y<-.05&&vR.y>-.29){vec3 a=lin(vec3(.10,.46,.52)),b=lin(vec3(.90,.33,.36)),c=lin(vec3(.99,.76,.20));al=tileP(q+vec2(0.,.45),a,b,c);ro=.12;}
  else{al*=.95+.08*n2(vR.xz*30.);float in_=step(vR.y,-.02)*step(abs(vR.x),2.27)*step(abs(vR.z),.98)*step(.3,vRN.y);al=mix(al,al*vec3(.35,.45,.5),in_);float gold=smoothstep(.008,.004,abs(max(abs(vR.x)-2.335,abs(vR.z)-1.045))-.007)*step(.6,vRN.y);al=mix(al,lin(vec3(.98,.76,.25)),gold);ro=mix(ro,.25,gold);}}
 else if(p==0){add+=al*vS.y;ro=mix(ro,.9,vS.z);sss=vS.w;}
 vec3 c=lit(al,N,P,ro,ao,vec3(.10),sss,0.)+add;vec4 o=done(c,P);o.a=p==30||p==31?0.:o.a;oC=o;}`;
const FD = `precision highp float; layout(location=0) out vec4 o; void main(){o=vec4(1.);}`;
export const mat = (v, f, o = {}, m = {}) => new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: v, fragmentShader: f, uniforms: { ...U, ...o }, ...m });
const attr = (g, n, a, k, norm) => g.setAttribute(n, new T.BufferAttribute(a, k, norm));
const split = (b, st, off, k, C) => { const n = b.length / st, o = new C(n * k), v = new C(b.buffer, 0); const s = st / C.BYTES_PER_ELEMENT, f = off / C.BYTES_PER_ELEMENT; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) o[i * k + j] = v[i * s + f + j]; return o; };
const vbuf = (m, st) => { const b = new Uint8Array(m.nv * st); D.decodeVertexBuffer(b, m.nv, st, u8(m.v)); return b; }, ibuf = (s, n) => { const b = new Uint8Array(n * 4); D.decodeIndexBuffer(b, n, 4, u8(s)); return new Uint32Array(b.buffer); };
export const ready = (Fast.supported ? Fast.ready : Promise.reject()).catch(async () => { D = (await import('./meshopt_decoder_plain.js')).MeshoptDecoder; });
export const geo24 = m => { const g = new T.BufferGeometry(), b = vbuf(m, 24); attr(g, 'position', split(b, 24, 0, 3, Uint16Array), 3, true); attr(g, 'normal', split(b, 24, 8, 3, Int8Array), 3, true); attr(g, 'aC', split(b, 24, 12, 4, Uint8Array), 4, true); attr(g, 'aB', split(b, 24, 16, 4, Uint8Array), 4, true); attr(g, 'aM', split(b, 24, 20, 4, Uint8Array), 4, true); g.setIndex(new T.BufferAttribute(ibuf(m.i, m.nt), 1)); return g; };
export const own = m => ({ uMn: { value: V3(...m.mn) }, uSc: { value: m.sc } });
export const scene = new T.Scene(), shS = new T.Scene(), shD = new T.Scene();
export const street = m => { const g = geo24(m), me = new T.Mesh(g, mat(VS, FS, own(m), { side: T.DoubleSide })); me.frustumCulled = false; scene.add(me); const s = new T.Mesh(g, mat(VS, FD, own(m), { side: T.DoubleSide })); s.frustumCulled = false; shS.add(s); return me; };
// zombies: one mesh per person and detail level, all bones in one float picture
export const MAXZ = 110, BW = 76, bones = new Float32Array(MAXZ * BW * 4);
const btex = new T.DataTexture(bones, BW, MAXZ, T.RGBAFormat, T.FloatType); btex.needsUpdate = true; U.uBones.value = btex; export const bonesDirty = () => { btex.needsUpdate = true; };
export const zombieType = m => {
  const b = vbuf(m, 32), at = [['position', split(b, 32, 0, 3, Uint16Array), 3, true], ['normal', split(b, 32, 8, 3, Int8Array), 3, true], ['aC', split(b, 32, 12, 4, Uint8Array), 4, true], ['aD', split(b, 32, 16, 4, Uint8Array), 4, true], ['aM', split(b, 32, 20, 4, Uint8Array), 4, true], ['aJ', split(b, 32, 24, 4, Uint8Array), 4, false], ['aW', split(b, 32, 28, 4, Uint8Array), 4, true]].map(([n, a, k, q]) => [n, new T.BufferAttribute(a, k, q)]);
  const eye = (j, x) => { let r = .08; const M = split(b, 32, 20, 4, Uint8Array), J = split(b, 32, 24, 4, Uint8Array); for (let i = 0; i < m.nv; i++) if (J[i * 4] === j && M[i * 4 + 2]) { r = M[i * 4 + 2] / 1000; break; } return new T.Vector4(...m.J[j], r); };
  const u = { ...own(m), uEL: { value: eye(5) }, uER: { value: eye(6) } }, mt = mat(VZ, FZ, u), md = mat(VZ, FD, u);
  const lods = m.l.map((l, k) => { const g = new T.InstancedBufferGeometry(); at.forEach(([n, a]) => g.setAttribute(n, a)); g.setIndex(new T.BufferAttribute(ibuf(l.i, l.n), 1)); const r = new T.InstancedBufferAttribute(new Float32Array(MAXZ), 1); r.setUsage(T.DynamicDrawUsage); g.setAttribute('aRow', r); g.instanceCount = 0; const a = new T.Mesh(g, mt); a.frustumCulled = false; scene.add(a); return { g, r, a, n: 0 }; });
  const shl = [1, 2].map(k => { const g = new T.InstancedBufferGeometry(); at.forEach(([n, a]) => g.setAttribute(n, a)); g.setIndex(lods[k].g.index); const r = new T.InstancedBufferAttribute(new Float32Array(MAXZ), 1); r.setUsage(T.DynamicDrawUsage); g.setAttribute('aRow', r); g.instanceCount = 0; const a = new T.Mesh(g, md); a.frustumCulled = false; shD.add(a); return { g, r, a, n: 0 }; });
  return { J: m.J, lods, shl };
};
export class Inst { // many copies of one shape
  constructor(m, max, shadow) { const g = new T.InstancedBufferGeometry(), s = m.isBufferGeometry ? m : geo24(m); for (const k in s.attributes) g.setAttribute(k, s.attributes[k]); g.setIndex(s.index); const A = (n, k) => { const a = new T.InstancedBufferAttribute(new Float32Array(max * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.M = A('iM', 16); this.S = A('iS', 4); this.C = A('iC', 4); this.g = g; this.max = max; this.n = 0; const o = m.isBufferGeometry ? { uMn: { value: V3() }, uSc: { value: 1 } } : own(m); this.mesh = new T.Mesh(g, mat(VI_, FI_, o)); this.mesh.frustumCulled = false; scene.add(this.mesh); if (shadow) { const q = new T.Mesh(g, mat(VI_, FD, o)); q.frustumCulled = false; shD.add(q); } g.instanceCount = 0; }
  begin() { this.n = 0; } put(m4, s, c) { if (this.n >= this.max) return; const i = this.n++; this.M.array.set(m4.elements || m4, i * 16); this.S.array.set(s, i * 4); this.C.array.set(c, i * 4); }
  end() { this.g.instanceCount = this.n; this.M.needsUpdate = this.S.needsUpdate = this.C.needsUpdate = true; }
}
export const simple = g => { g = g.index ? g : g; const n = g.attributes.position.count, w = v => { const a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) a.set(v, i * 4); return new T.BufferAttribute(a, 4, true); }; const o = new T.BufferGeometry(); o.setAttribute('position', g.attributes.position); o.setAttribute('normal', g.attributes.normal); o.setAttribute('aC', w([255, 255, 255, 255])); o.setAttribute('aB', w([0, 0, 0, 90])); o.setAttribute('aM', w([0, 0, 0, 0])); if (g.index) o.setIndex(g.index); else { const x = new Uint32Array(n); for (let i = 0; i < n; i++) x[i] = i; o.setIndex(new T.BufferAttribute(x, 1)); } return o; };
// ------------------------------------------------ sky, shop signs
const sky = new T.Mesh(new T.PlaneGeometry(2, 2), mat(`${VCOM} in vec3 position; uniform mat4 uIV; out vec3 vD; void main(){vec4 a=uIV*vec4(position.xy,1.,1.);vD=a.xyz/a.w-uCam;gl_Position=vec4(position.xy,.99999,1.);}`, `${COM} in vec3 vD; uniform float uCov;
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
void main(){vec3 d=normalize(vD),c=skyc(d);if(d.y>.0){vec2 p=d.xz/(d.y+.22)*1.5+vec2(uT*.006,0.);float a=fb(p+fb(p*1.6)*.35);float k=smoothstep(1.-uCov,1.-uCov+.16,a);float b=fb(p+uSun.xz*.10+.03);float l=clamp(.62+(a-b)*3.4,0.,1.);vec3 cl=mix(uCloud*.62+uSkyT*.22,uCloud,l);c=mix(c,cl,k*smoothstep(.0,.10,d.y)*.96);
 if(uNight>.3){vec2 q=d.xy/max(.2,-d.z)*46.;vec2 i=floor(q);float h=h12(i);float st=smoothstep(.10,.0,length(fract(q)-.5-.3*(vec2(h12(i+3.),h12(i+5.))-.5)))*step(.93,h);c+=vec3(1.,.95,.85)*st*(1.-k)*uNight*(.6+.4*sin(uT*2.+h*40.));float m=length(d-normalize(vec3(.34,.30,-1.)));c=mix(c,vec3(1.35,1.22,.95)*(.88+.16*n2(d.xy*60.)),smoothstep(.062,.058,m));c+=vec3(.5,.45,.35)*exp(-m*7.)*.45;}}
 oC=vec4(c,.55);}`, { uIV: { value: new T.Matrix4() } }, { depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = 99; scene.add(sky);
const NAMES = ['咖啡 KOPI', 'TOH & SONS', 'LUCKY TAILOR', 'BOOKS 书店', 'AH SENG BIKES', 'RADIO & TV', 'GREEN THUMB', 'TEA MERCHANT 茶', 'FLOWERS 花', '28A'], SC = [['#c62f2a', '#ffe9b8'], ['#12666c', '#fff3d6'], ['#f4c542', '#5a1f1a'], ['#f7efe0', '#1d4e89'], ['#1f4f8f', '#ffffff'], ['#e4572e', '#fff3d6'], ['#fdf6e3', '#1e7a4c'], ['#7a2634', '#ffd98a'], ['#ff8fab', '#ffffff'], ['#1b6fb5', '#ffffff']];
export const signs = (meta, font) => {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1300; const x = cv.getContext('2d'); NAMES.forEach((n, i) => { const y = i * 130, [bg, fg] = SC[i]; x.fillStyle = bg; x.fillRect(0, y, 1024, 130); x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(14, y + 13, 996, 104); x.fillStyle = fg; let s = 82; do { x.font = `${s}px ${font}`; s -= 3; } while (x.measureText(n).width > 940); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 512, y + 69); }); const t = new T.CanvasTexture(cv); t.anisotropy = 8; t.flipY = false; U.uSigns.value = t;
  const P = [], N = [], X = [], I = []; meta.signs.forEach(([p, sd, w, h, k], q) => { const b = q * 4; [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([a, c]) => { P.push(p[0] - sd * .018, p[1] + c * h / 2, p[2] + a * w / 2); N.push(-sd, 0, 0); const u = sd > 0 ? (1 + a) / 2 : (1 - a) / 2; X.push(u, (k + (1 - c) / 2 * .98 + .01) / 10, k); }); I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aX', new T.Float32BufferAttribute(X, 3)); g.setIndex(I);
  const m = new T.Mesh(g, mat(`${VCOM} in vec3 position,normal,aX; out vec3 vP,vN,vX; void main(){vP=position;vN=normal;vX=aX;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`, `${COM} in vec3 vP,vN,vX; uniform sampler2D uSigns; void main(){vec3 a=lin(texture(uSigns,vX.xy).rgb);a*=.9+.12*n2(vP.zy*9.);vec3 c=lit(a,normalize(vN),vP,.42,.72,vec3(.12),0.,0.)+a*uNight*.65;oC=done(c,vP);}`, {}, { side: T.DoubleSide })); m.frustumCulled = false; scene.add(m);
};
// ------------------------------------------------ moods
const sunAt = (az, el) => { az *= Math.PI / 180; el *= Math.PI / 180; return V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); };
export const MOODS = {
  morning: { sun: sunAt(-34, 47), sunC: [3.5, 3.0, 2.25], top: [.50, .66, .92], hor: [.30, .34, .38], gnd: [.38, .33, .27], skyT: [.075, .30, .78], skyH: [.60, .80, .92], fog: [.62, .80, .92], fogK: .0042, cloud: [1.25, 1.22, 1.18], cov: .52, night: 0, exp: .86, sat: 1.10, tint: [1.02, 1., .97] },
  golden: { sun: sunAt(-52, 26), sunC: [4.6, 2.75, 1.25], top: [.46, .50, .80], hor: [.44, .30, .26], gnd: [.42, .27, .20], skyT: [.16, .30, .66], skyH: [1.05, .64, .36], fog: [1.0, .66, .42], fogK: .0075, cloud: [1.5, .98, .70], cov: .55, night: .10, exp: .86, sat: 1.10, tint: [1.03, 1., .95] },
  noon: { sun: sunAt(28, 58), sunC: [3.7, 3.4, 2.8], top: [.50, .72, .96], hor: [.30, .36, .40], gnd: [.42, .38, .30], skyT: [.05, .34, .74], skyH: [.55, .84, .90], fog: [.60, .84, .90], fogK: .0036, cloud: [1.3, 1.3, 1.3], cov: .60, night: 0, exp: .80, sat: 1.12, tint: [1., 1.01, 1.] },
  night: { sun: sunAt(24, 44), sunC: [.42, .58, 1.05], top: [.085, .12, .28], hor: [.07, .07, .15], gnd: [.07, .05, .08], skyT: [.012, .022, .085], skyH: [.075, .080, .20], fog: [.060, .065, .17], fogK: .010, cloud: [.13, .14, .27], cov: .44, night: 1, exp: 1.20, sat: 1.10, tint: [1., .99, 1.05] },
  dusk: { sun: sunAt(-40, 30), sunC: [2.9, 1.15, 1.35], top: [.34, .24, .58], hor: [.40, .20, .34], gnd: [.24, .14, .22], skyT: [.10, .055, .30], skyH: [.95, .30, .34], fog: [.62, .24, .40], fogK: .009, cloud: [.95, .34, .46], cov: .66, night: .55, exp: .98, sat: 1.12, tint: [1.02, .98, 1.02] } };
export let mood; const cur = {}; let dirtyS = true;
export const setMood = (n, inst) => { mood = n; const m = MOODS[n]; for (const [k, u] of [['sunC', 'uSunC'], ['top', 'uTop'], ['hor', 'uHor'], ['gnd', 'uGnd'], ['skyT', 'uSkyT'], ['skyH', 'uSkyH'], ['fog', 'uFog'], ['cloud', 'uCloud']]) U[u].value.fromArray(m[k]); U.uSun.value.copy(m.sun); U.uFogK.value = m.fogK; U.uNight.value = m.night; U.uCov.value = m.cov; sky.material.uniforms.uCov = U.uCov; P.uExp.value = m.exp; P.uSat.value = m.sat; P.uTint.value.fromArray(m.tint); dirtyS = true; };
// ------------------------------------------------ frame
export let R, cam = new T.PerspectiveCamera(60, 1, .12, 260); let rtS, rtD, main, A, B, C2, D2, camS = new T.OrthographicCamera(), camD = new T.OrthographicCamera(), size = [0, 0], q2, q2s, q2c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const VQ = `precision highp float; in vec3 position; out vec2 v; void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`, PX = f => `precision highp float; precision highp sampler2D; in vec2 v; layout(location=0) out vec4 o; uniform sampler2D tA,tB,tC; uniform vec2 uPx; ${f}`;
export const P = { tA: { value: null }, tB: { value: null }, tC: { value: null }, uPx: { value: new T.Vector2() }, uExp: { value: 1 }, uSat: { value: 1 }, uTint: { value: V3(1, 1, 1) }, uFl: { value: 0 }, uHurt: { value: 0 }, uLines: { value: 0 }, uLC: { value: new T.Vector2(.5, .6) }, uT: U.uT, uAsp: { value: 1 }, uBl: { value: 1 } };
const pm = f => new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VQ, fragmentShader: PX(f), uniforms: P, depthTest: false, depthWrite: false });
const mDown = pm(`void main(){vec4 s=vec4(0.);float w=0.;for(int i=0;i<4;i++){vec2 q=vec2(i&1,i>>1)*2.-1.;vec4 c=texture(tA,v+q*uPx);float k=.02+c.a;s+=vec4(c.rgb*k,c.a);w+=k;}o=vec4(s.rgb/w,s.a*.25);}`),
  mBlur = pm(`void main(){vec4 s=texture(tA,v)*.227;float g[4]=float[4](.1946,.1216,.054,.0162);float r[4]=float[4](1.4,3.3,5.2,7.1);for(int i=0;i<4;i++){s+=(texture(tA,v+uPx*r[i])+texture(tA,v-uPx*r[i]))*g[i];}o=s;}`),
  mBright = pm(`void main(){vec3 c=texture(tA,v).rgb;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(1.15,2.6,l),1.);}`),
  mOut = pm(`uniform float uExp,uSat,uFl,uHurt,uLines,uT,uAsp,uBl; uniform vec3 uTint; uniform vec2 uLC;
  float h(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
  vec3 tm(vec3 x){x*=uExp;vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081;return mix(a/b,1.-exp(-x*1.08),.44);}
  void main(){vec4 a=texture(tA,v),b=texture(tB,v);vec3 c=mix(a.rgb,b.rgb,clamp(a.a*uBl,0.,1.));c+=texture(tC,v).rgb*.27;c=tm(c)*uTint;float l=dot(c,vec3(.25,.65,.10));c=max(mix(vec3(l),c,uSat),0.);
  vec2 q=(v-.5)*vec2(min(uAsp,1.6),1.);c*=1.-.30*smoothstep(.38,1.05,length(q));
  if(uLines>.01){vec2 d=(v-uLC)*vec2(uAsp,1.);float an=atan(d.y,d.x),r=length(d);float k=h(vec2(floor(an*30.),floor(uT*22.)));float s=smoothstep(.55+k*.45,1.05+k*.3,r*1.25)*step(.52,k);float e=abs(fract(an*30.)-.5)*2.;c=mix(c,vec3(1.,.97,.86),clamp(s*(1.-e)*uLines*1.4,0.,.9));}
  c=mix(c,vec3(.75,.05,.04),uHurt*smoothstep(.15,.85,length(q)));c+=uFl*vec3(.5,.45,.35);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(gl_FragCoord.xy+uT)-.5)/170.;o=vec4(c,1.);}`);
export const Q = { dpr: 1, msaa: 4, sh: 2048 };
export const init = cv => {
  R = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); R.autoClear = false; R.setPixelRatio(1); R.info.autoReset = false;
  const sm = n => { const d = new T.DepthTexture(n, n, T.UnsignedIntType); d.compareFunction = T.LessEqualCompare; d.magFilter = d.minFilter = T.LinearFilter; const r = new T.WebGLRenderTarget(n, n, { depthTexture: d, depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); return r; }; rtS = sm(4096); rtD = sm(Q.sh); U.uShS.value = rtS.depthTexture; U.uShD.value = rtD.depthTexture; q2s = new T.Scene(); q2 = new T.Mesh(new T.PlaneGeometry(2, 2), mOut); q2.frustumCulled = false; q2s.add(q2);
};
const mk = (w, h, s) => new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: T.HalfFloatType, samples: s || 0, depthBuffer: !!s, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false });
export const resize = (w, h, dpr) => { const W = Math.round(w * dpr), H = Math.round(h * dpr); if (size[0] === W && size[1] === H) return; size = [W, H]; R.setSize(W, H, false); [main, A, B, C2, D2].forEach(t => t && t.dispose()); main = mk(W, H, Q.msaa || 1); main.samples = Q.msaa; main.depthBuffer = true; A = mk(W / 2, H / 2); B = mk(W / 2, H / 2); C2 = mk(W / 6, H / 6); D2 = mk(W / 6, H / 6); P.uAsp.value = W / H; };
const fit = (c, M, L, x0, x1, z0, z1, top) => { const mid = V3((x0 + x1) / 2, 1, (z0 + z1) / 2); c.position.copy(mid).addScaledVector(L, 60); c.up.set(0, 1, 0); if (Math.abs(L.y) > .98) c.up.set(0, 0, -1); c.lookAt(mid); c.updateMatrixWorld(); const b = new T.Box3(), v = V3(); for (const x of [x0, x1]) for (const y of [-1, top]) for (const z of [z0, z1]) b.expandByPoint(v.set(x, y, z).applyMatrix4(c.matrixWorldInverse)); c.left = b.min.x; c.right = b.max.x; c.bottom = b.min.y; c.top = b.max.y; c.near = Math.max(.1, -b.max.z - 14); c.far = -b.min.z + 1; c.updateProjectionMatrix(); M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); };
const pass = (m, a, t, px, b, c) => { P.tA.value = a; P.tB.value = b || null; P.tC.value = c || null; P.uPx.value.set(...px); q2.material = m; R.setRenderTarget(t); R.render(q2s, q2c); };
export const frame = () => {
  R.info.reset(); U.uCam.value.setFromMatrixPosition(cam.matrixWorld); sky.material.uniforms.uIV.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert();
  if (dirtyS) { fit(camS, U.uMS.value, U.uSun.value, -9, 9, -46, 6, 8); R.setRenderTarget(rtS); R.clear(); R.render(shS, camS); dirtyS = false; }
  fit(camD, U.uMD.value, U.uSun.value, -4.6, 4.6, -20, 3.4, 4); R.setRenderTarget(rtD); R.clear(); R.render(shD, camD);
  R.setRenderTarget(main); R.clear(); R.render(scene, cam); const [w, h] = size;
  pass(mDown, main.texture, A, [.75 / w, .75 / h]); pass(mBlur, A.texture, B, [2 / w * 1.1, 0]); pass(mBlur, B.texture, A, [0, 2 / h * 1.1]); pass(mBright, A.texture, C2, [0, 0]); pass(mBlur, C2.texture, D2, [6 / w * 1.3, 0]); pass(mBlur, D2.texture, C2, [0, 6 / h * 1.3]); pass(mOut, main.texture, null, [0, 0], A.texture, C2.texture);
};
export const shadowsAgain = () => { dirtyS = true; };
