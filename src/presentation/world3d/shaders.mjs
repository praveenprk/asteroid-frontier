// GLSL ES 3.00 sources. HDR linear light; the composite pass performs exposure and tone mapping.
const HEAD=`#version 300 es
precision highp float;precision highp sampler3D;precision highp sampler2DShadow;
`;
const INSTANCE=`
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNrm;layout(location=2) in vec3 aCol;layout(location=3) in float aMat;
layout(location=4) in vec3 iPos;layout(location=5) in vec3 iScale;layout(location=6) in vec4 iQuat;layout(location=7) in vec4 iTint;layout(location=8) in vec4 iParam;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
`;
export const MESH_VS=HEAD+INSTANCE+`
uniform mat4 uVP,uSunVP;out vec3 vL,vW,vN,vC,vLN;flat out float vM;flat out vec4 vTint,vP;out vec4 vS;
void main(){vL=aPos;vLN=aNrm;vC=aCol;vM=aMat;vTint=iTint;vP=iParam;vec3 w=rot(iQuat,aPos*iScale)+iPos;vW=w;vN=normalize(rot(iQuat,aNrm/iScale));vS=uSunVP*vec4(w+vN*1.2,1.);gl_Position=uVP*vec4(w,1.);}`;
export const SHADOW_VS=HEAD+INSTANCE+`
uniform mat4 uSunVP;out vec3 vL;flat out vec4 vP;void main(){vL=aPos;vP=iParam;gl_Position=uSunVP*vec4(rot(iQuat,aPos*iScale)+iPos,1.);}`;
export const SHADOW_FS=HEAD+`in vec3 vL;flat in vec4 vP;void main(){if(vP.y<1.&&vL.z>vP.y*1.45)discard;}`;
const LIGHT=`
uniform vec3 uEye,uSun,uSunCol,uSky,uGround;uniform float uTime,uShadowOn,uFade;uniform sampler2DShadow uShadow;uniform sampler3D uNoise;
in vec3 vL,vW,vN,vC,vLN;flat in float vM;flat in vec4 vTint,vP;in vec4 vS;out vec4 o;
float shade(){if(uShadowOn<.5)return 1.;vec3 s=vS.xyz/vS.w*.5+.5;if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.))))return 1.;s.z-=.0014;float t=1./2048.,r=0.;
 r+=texture(uShadow,s+vec3(-t,-t*.4,0.));r+=texture(uShadow,s+vec3(t*.4,-t,0.));r+=texture(uShadow,s+vec3(t,t*.4,0.));r+=texture(uShadow,s+vec3(-t*.4,t,0.));return r*.25;}
float ggx(vec3 n,vec3 v,float rough){vec3 h=normalize(v+uSun);float a=rough*rough,d=max(dot(n,h),0.),k=d*d*(a*a-1.)+1.;return a*a/(3.1416*k*k+1e-4)*.25;}
vec3 bump(vec3 n,float h,float amt){vec3 dx=dFdx(vW),dy=dFdy(vW);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);vec3 g=sign(det)*(hx*r1+hy*r2);return normalize(abs(det)*n-amt*g);}
`;
export const HULL_FS=HEAD+LIGHT+`
float line(float x,float w){float f=abs(fract(x)-.5);float d=fwidth(x)*1.2;return 1.-smoothstep(.5-w-d,.5-w,f);}
uniform float uPanel;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
 if(vP.y<1.&&vL.z>vP.y*1.45)discard;
 vec3 n=normalize(vN),v=normalize(uEye-vW);int m=int(vM+.5);
 vec3 an=abs(vLN);vec2 uv=(an.z>.6?vL.xy:an.y>an.x?vL.xz:vL.yz)*uPanel;
 float seam=0.,var=1.,rough=.42,metal=.55;vec3 alb=vC,emi=vec3(0.);
 if(m==0||m==5||m==7){vec2 c=uv;c.y+=.5*mod(floor(c.x),2.);float fade=smoothstep(.55,.12,max(fwidth(c.x),fwidth(c.y)));
  seam=1.-min(line(c.x+.5,.014),line(c.y+.5,.014));seam*=fade;
  float r=h2(floor(c));var=mix(1.,.8+.34*r,fade);rough=.32+.3*r;float grime=texture(uNoise,vL*uPanel*.09).g;var*=.72+.5*grime;
  alb=alb*var*(1.-seam*.4);}
 if(m==0)alb=mix(alb,alb*vTint.rgb*1.6,vTint.a);
 if(m==5){metal=1.;rough=.3;alb*=1.25;}
 if(m==7){metal=.3;rough=.6;}
 if(m==2){rough=.08;metal=.9;emi=vec3(.03,.12,.15);}
 if(m==3){vec2 c=vL.xy*uPanel*1.6;float g=max(1.-min(1.,abs(fract(c.x)-.5)*22.),1.-min(1.,abs(fract(c.y)-.5)*22.));alb=mix(vC*1.2,vec3(.42,.47,.55),max(g,0.)*.6);rough=.16;metal=.85;}
 float nl=max(dot(n,uSun),0.),sh=nl>0.?shade():1.;float fres=pow(1.-max(dot(n,v),0.),4.);
 vec3 amb=mix(uGround,uSky,n.z*.5+.5);
 vec3 spec=mix(vec3(.045),alb*1.5+.05,metal);
 vec3 c=alb*(1.-metal*.55)*(uSunCol*nl*sh+amb)+spec*uSunCol*min(ggx(n,v,rough),3.5)*nl*sh+spec*amb*(1.1+fres*4.)+uSky*fres*.55;
 // Station floodlights: a soft fill so night sides stay readable.
 c+=alb*vec3(1.,.86,.66)*vP.w*(.35+.65*max(n.z,0.));
 if(m==1)emi=vC*(2.3+.3*sin(uTime*2.+vP.z*6.));
 if(m==4)emi=mix(vC*.35,mix(vC,vec3(1.),.3)*7.,clamp(vP.x,0.,1.5));
 if(m==6){vec2 q=uv*2.6;float on=step(.34,h2(floor(q)+vP.z));vec2 f=abs(fract(q)-.5);emi=vC*on*2.3*smoothstep(.46,.36,max(f.x,f.y));alb*=.2;c*=.35;}
 if(m==1||m==4)c=vec3(0.);
 if(vP.y<1.){float e=abs(vL.z-vP.y*1.45);emi+=vec3(1.,.55,.16)*smoothstep(.05,0.,e)*3.*step(abs(vLN.z),.6);}
 c+=emi;c+=vTint.rgb*max(-vTint.a,0.)*(.25+fres*2.4);
 o=vec4(c*uFade,1.);}`;
export const ROCK_FS=HEAD+LIGHT+`
uniform vec4 uHit;uniform vec3 uHitCol;
void main(){
 vec3 n=normalize(vN),v=normalize(uEye-vW);float seed=vP.x,ore=vTint.a,far=clamp(-vW.z/900.,0.,1.);
 vec3 q=vL*.42+seed*vec3(.37,.61,.83);vec4 a=texture(uNoise,q*.55),b=texture(uNoise,q*1.6+.3),d=texture(uNoise,q*4.3+.7);
 float h=a.g*.5+b.g*.3+d.g*.2-(1.-smoothstep(0.,.34,b.b))*.16;
 n=bump(n,h,vP.w*.42);
 vec3 stone=mix(vec3(.135,.145,.165),vec3(.24,.2,.165),vP.z);stone*=.62+.85*h;stone=mix(stone,stone*vec3(1.25,1.02,.82),smoothstep(.45,.65,a.r));
 float patchy=smoothstep(.5,.63,a.g*.6+b.r*.4)*clamp(ore*1.6,0.,1.);
 vec3 alb=mix(stone,vTint.rgb*.42,patchy*.62);
 float ridge=1.-abs(b.r*2.-1.)*1.;float vein=smoothstep(.93,.992,ridge)*smoothstep(.5,.66,a.r+d.r*.12)*step(.001,ore);
 float ao=smoothstep(.05,.75,vC.r);alb*=mix(.3,1.12,ao);
 float nl=max(dot(n,uSun),0.),sh=nl>0.?shade():1.;float fres=pow(1.-max(dot(n,v),0.),3.);
 vec3 c=alb*(uSunCol*nl*sh*1.12+mix(uGround,uSky,n.z*.5+.5)*ao)+uSunCol*min(ggx(n,v,mix(.75,.26,patchy)),4.)*nl*sh*mix(.03,.3,patchy)*mix(vec3(1.),vTint.rgb,.6)+uSky*fres*.4;
 c+=vTint.rgb*vein*(1.1+.5*sin(uTime*1.6+seed*9.+vL.x*3.))*(.35+.65*ore);
 c+=vTint.rgb*vP.y*(.03+fres*1.25+vein*1.6);
 float hd=length(vW-uHit.xyz);c+=uHitCol*uHit.w*(exp(-hd*hd/160.)*4.5+exp(-hd*hd/1300.)*.5*(.5+vein*5.));
 c=mix(c,uSky*.32,far*.72);
 o=vec4(c*uFade,1.);}`;
export const SPRITE_VS=HEAD+`
layout(location=0) in vec2 aCorner;layout(location=4) in vec3 iA;layout(location=5) in vec3 iB;layout(location=6) in vec2 iWT;layout(location=7) in vec4 iCol;
uniform mat4 uVP;uniform float uAspect,uK;out vec2 vUv;out float vLen;flat out float vT;out vec4 vC;
void main(){float w=iWT.x;vT=iWT.y;vC=iCol;
 if(vT>1.5&&vT<2.5){vUv=aCorner;vLen=iB.x;gl_Position=uVP*vec4(iA+vec3(aCorner*w,0.),1.);return;}
 vec4 a=uVP*vec4(iA,1.),b=uVP*vec4(iB,1.);if(a.w<1.||b.w<1.){gl_Position=vec4(9.,9.,9.,1.);return;}
 vec2 s=(b.xy/b.w-a.xy/a.w)*vec2(uAspect,1.);float l=length(s);vec2 dir=l>1e-5?s/l:vec2(1.,0.),nn=vec2(-dir.y,dir.x);
 float t=aCorner.x*.5+.5,ww=mix(a.w,b.w,t),half_=w*uK/ww;float cap=vT>2.5?0.:1.;
 vec4 p=mix(a,b,t);vec2 off=(dir*aCorner.x*cap+nn*aCorner.y)*half_;p.xy+=off/vec2(uAspect,1.)*p.w;
 float lw=l/max(half_,1e-6);vLen=lw;vUv=vec2(t*lw+aCorner.x*cap,aCorner.y);gl_Position=p;}`;
export const SPRITE_FS=HEAD+`
in vec2 vUv;in float vLen;flat in float vT;in vec4 vC;uniform float uTime,uFade;out vec4 o;
void main(){float a;
 if(vT<.5){float dx=vUv.x<0.?-vUv.x:max(vUv.x-vLen,0.);float d=length(vec2(dx,vUv.y));a=max(1.-d,0.);a=a*a*a+.6*smoothstep(.22,0.,d);}
 else if(vT<1.5){float dx=vUv.x<0.?-vUv.x:max(vUv.x-vLen,0.);float d=length(vec2(dx,vUv.y));a=smoothstep(1.,.25,d);}
 else if(vT<2.5){float r=length(vUv);a=smoothstep(1.,.985,r)*smoothstep(1.-vLen,1.,r);a*=a;}
 else if(vT<3.5){float y=abs(vUv.y),k=.72+.28*sin(vUv.x*1.3-uTime*46.)*sin(vUv.x*.37-uTime*19.);a=exp(-y*y*26.)*1.6+exp(-y*y*5.)*.35*k;a*=smoothstep(1.,.75,y);}
 else{float t=clamp(vUv.x/max(vLen,1e-3),0.,1.),y=vUv.y/mix(1.,.22,t);a=exp(-y*y*4.)*pow(1.-t,1.7);float dia=.75+.45*cos(t*22.-uTime*3.);a*=dia;}
 o=vec4(vC.rgb*vC.a*a*uFade,0.);}`;
export const FULL_VS=HEAD+`out vec2 vUv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,.99999,1.);}`;
export const SKY_FS=HEAD+`
in vec2 vUv;out vec4 o;uniform vec2 uRes,uCam;uniform float uTime,uZoom,uFade;uniform sampler3D uNoise;
uniform vec3 uN1,uN2,uBase,uP1,uP2,uP3,uAtm,uSun,uSunCol;uniform vec4 uPlanet,uKind;uniform vec3 uSunPos;
float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
vec3 stars(vec2 uv,float s,float par,float dens){vec2 g=uv*s+uCam*par,c=floor(g),f=fract(g)-.5;float r=h1(c);if(r>dens)return vec3(0.);
 vec2 q=vec2(h1(c+7.1),h1(c+3.7))*.7-.35;float d=length(f-q),b=pow(h1(c+1.3),5.)*1.7+.12;float tw=.8+.2*sin(uTime*(1.+r*5.)+r*90.);float px=s/uRes.y;
 float core=smoothstep(px*(.75+b*.7),0.,d)*b*tw*2.4+exp(-d*d*1400.)*b*b*.28;return mix(vec3(1.,.78,.58),vec3(.66,.8,1.),h1(c+9.))*core;}
void main(){
 vec2 uv=(vUv-.5)*uRes/uRes.y;vec2 nuv=uv/mix(1.,uZoom,.12);
 vec3 p=vec3(nuv*.33+uCam*1.1e-5,uKind.w);vec4 w=texture(uNoise,p*.8);vec4 d=texture(uNoise,p*1.7+vec3(w.rg*.24,0.));vec4 e=texture(uNoise,p*4.1+vec3(d.gr*.14,.3));
 float dens=smoothstep(.42,.8,d.r*.55+w.g*.35+e.g*.17);float dust=smoothstep(.42,.72,e.r*.4+d.g*.6);
 vec3 c=uBase*(.7+w.r*.6);c+=mix(uN1,uN2,smoothstep(.35,.65,w.r+e.g*.2-.1))*dens*dens*(1.15-dust*.72);c+=uN2*pow(dens,5.)*1.1;
 vec3 st=stars(nuv,11.,1.2e-4,.3)*.9+stars(nuv,30.,2.2e-4,.34)*.5+stars(nuv+3.,74.,3.4e-4,.5)*.34;c+=st*(1.-dens*.45);
 // Sun with atmospheric-free diffraction glow.
 vec2 sp=uv-uSunPos.xy+uCam*.9e-5;float sd=length(sp);float ang=atan(sp.y,sp.x);
 c+=uSunCol*(smoothstep(uSunPos.z,uSunPos.z*.9,sd)*7.+.011/(sd*sd*14.+.02)*.6+exp(-sd*4.5)*.07+pow(max(cos(ang*3.),0.),90.)*exp(-sd*6.)*.35);
 // Planet: ray-traced sphere with banding or terrain, limb atmosphere and optional rings.
 if(uPlanet.w>0.){vec2 pc=uv-uPlanet.xy+uCam*1.9e-5;float R=uPlanet.z,r=length(pc);
  vec3 L=normalize(vec3(uSun.x,-uSun.y,uSun.z*.55));float tilt=.42;vec2 rp=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*pc;
  float ringA=0.;vec3 ringC=vec3(0.);bool front=false;
  if(uKind.y>0.){vec2 e2=vec2(rp.x,rp.y/.27);float rr=length(e2)/R;front=rp.y<0.;if(rr>1.28&&rr<2.35){float bnd=texture(uNoise,vec3(rr*2.6,.2,.4)).g*.6+texture(uNoise,vec3(rr*11.,.6,.1)).r*.4;ringA=smoothstep(1.28,1.36,rr)*smoothstep(2.35,2.2,rr)*(.25+1.*smoothstep(.36,.66,bnd));ringA*=1.-.85*smoothstep(.02,.0,abs(rr-1.92));ringA*=uKind.y;
    vec3 pos=vec3(rp.x,rp.y,-rp.y*3.4)/R;vec3 L2=vec3(mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*L.xy,L.z);float t=dot(-pos,L2)*-1.;vec3 cl=pos-L2*dot(pos,L2);float shd=dot(pos,L2)<0.?smoothstep(.95,1.03,length(cl)):1.;ringC=mix(uP1,uP2,bnd)*mix(.4,1.05,uKind.z)*(.12+.88*shd);}}
  if(r<R){c+=uAtm*.85*smoothstep(-.35,.6,dot(pc/r,normalize(L.xy)));vec3 n=vec3(pc/R,sqrt(max(1.-r*r/(R*R),0.)));vec3 t=vec3(mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*n.xy,n.z);float sp2=uTime*.0025;t.xz=mat2(cos(sp2),-sin(sp2),sin(sp2),cos(sp2))*t.xz;
   vec3 alb;float cloud=0.,spec=0.;vec4 q=texture(uNoise,t*.5+.2),q2=texture(uNoise,t*1.4+q.rgb*.12);vec4 q3=texture(uNoise,t*3.7+.4);
   if(uKind.x<1.5){float g=q.g*.45+q2.g*.35+q3.g*.2;alb=mix(uP1,uP2,smoothstep(.36,.62,g));alb=mix(alb,uP3,smoothstep(.55,.7,q2.r));alb*=.6+.75*q3.g-(1.-smoothstep(0.,.3,q2.b))*.22;}
   else if(uKind.x<2.5){float y=t.y*3.1+(q2.g-.5)*.55+(q3.g-.5)*.12;float b1=texture(uNoise,vec3(y*.31,.3,.7)).g,b2=texture(uNoise,vec3(y*.93,.8,.2)).r;alb=mix(uP1,uP2,smoothstep(.34,.66,b1));alb=mix(alb,uP3,smoothstep(.45,.75,b2)*.6);alb*=.82+.36*q3.g;}
   else{float land=smoothstep(.5,.54,q.g*.6+q2.g*.4);alb=mix(uP1,uP2,land);spec=1.-land;cloud=smoothstep(.5,.72,q2.r*.6+q3.g*.4);alb=mix(alb,vec3(.85),cloud);}
   float nl=dot(n,L),day=smoothstep(-.08,.35,nl);vec3 pcx=alb*(day*max(nl+.1,0.)*2.1*uSunCol*.55+.012);float fr=pow(1.-n.z,2.6);
   pcx+=uAtm*fr*day*1.5+uAtm*smoothstep(.22,0.,abs(nl))*.12;pcx+=vec3(1.,.9,.75)*pow(max(reflect(-L,n).z,0.),40.)*spec*.7*day;
   if(uKind.y>0.){vec2 e3=vec2(rp.x+L.x*.2*R,(rp.y+.16*R)/.2);float rr=length(e3)/R;pcx*=1.-.6*smoothstep(1.3,1.45,rr)*smoothstep(2.3,2.1,rr)*uKind.y;}
   float edge=smoothstep(R,R-1.6/uRes.y,r);c=mix(c,pcx*mix(.42,1.,uKind.z),edge);}
  else{float day=smoothstep(-.35,.6,dot(pc/r,normalize(L.xy)));c+=uAtm*exp(-(r-R)/R*26.)*.85*day;}
  if(ringA>0.&&(r>R||front))c=mix(c,ringC,ringA*.82);
 }
 o=vec4(c*uFade,1.);}`;
export const WARP_FS=HEAD+`
in vec2 vUv;out vec4 o;uniform vec2 uRes;uniform float uTime,uFade;uniform sampler3D uNoise;uniform vec3 uN1,uN2;
float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
void main(){vec2 uv=(vUv-vec2(.5,.62))*uRes/uRes.y;float r=length(uv)+1e-4,a=atan(uv.y,uv.x);float z=.32/r;
 vec3 q=vec3(cos(a)*.35,sin(a)*.35,z*.11+uTime*.42);vec4 n=texture(uNoise,q),m=texture(uNoise,q*vec3(2.,2.,1.4)+n.rgb*.15);
 float neb=smoothstep(.38,.78,n.g*.6+m.r*.45);vec3 c=mix(uN1,uN2,m.g)*neb*1.5*smoothstep(0.,.6,r);
 for(int i=0;i<4;i++){float s=70.+float(i)*47.,id=floor((a/6.2832+.5)*s),f=fract((a/6.2832+.5)*s)-.5,rn=h1(vec2(id,float(i)*9.1)),zz=fract(z*(.05+.04*rn)+uTime*(.55+rn*.9)+rn*17.);
  float streak=pow(zz,14.)*smoothstep(.5,.05,abs(f))*step(.62,rn);c+=mix(vec3(.45,.8,1.),vec3(1.,.85,.7),h1(vec2(id,3.)))*streak*smoothstep(.06,.7,r)*1.15;}
 c+=mix(uN2,vec3(1.),.6)*(.0035/(r*r+.0035))*1.1;o=vec4(c*uFade,1.);}`;
export const DOWN_FS=HEAD+`in vec2 vUv;out vec4 o;uniform sampler2D uTex;uniform vec2 uPx;uniform float uFirst;
void main(){vec3 c=texture(uTex,vUv).rgb*4.;c+=texture(uTex,vUv-uPx).rgb+texture(uTex,vUv+uPx).rgb+texture(uTex,vUv+vec2(uPx.x,-uPx.y)).rgb+texture(uTex,vUv-vec2(uPx.x,-uPx.y)).rgb;c/=8.;
 if(uFirst>.5){c=min(c,vec3(14.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(.75,1.9,l);}o=vec4(c,1.);}`;
export const UP_FS=HEAD+`in vec2 vUv;out vec4 o;uniform sampler2D uTex;uniform vec2 uPx;uniform float uGain;
void main(){vec3 c=vec3(0.);vec2 p=uPx;c+=texture(uTex,vUv+vec2(-p.x*2.,0.)).rgb+texture(uTex,vUv+vec2(p.x*2.,0.)).rgb+texture(uTex,vUv+vec2(0.,p.y*2.)).rgb+texture(uTex,vUv-vec2(0.,p.y*2.)).rgb;
 c+=2.*(texture(uTex,vUv+p).rgb+texture(uTex,vUv-p).rgb+texture(uTex,vUv+vec2(p.x,-p.y)).rgb+texture(uTex,vUv+vec2(-p.x,p.y)).rgb);o=vec4(c/12.*uGain,1.);}`;
export const FINAL_FS=HEAD+`in vec2 vUv;out vec4 o;uniform sampler2D uTex,uBloom;uniform vec2 uRes;uniform float uTime,uCA,uBloomOn,uFlash;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 d=vUv-.5;float r2=dot(d,d);vec2 s=d*r2*uCA;vec3 c=uCA>.0005?vec3(texture(uTex,vUv+s).r,texture(uTex,vUv).g,texture(uTex,vUv-s).b):texture(uTex,vUv).rgb;
 if(uBloomOn>.5)c+=texture(uBloom,vUv).rgb*.62;c*=1.-r2*.85;c+=uFlash*vec3(.55,.85,1.)*(1.2-r2);
 c=aces(c*1.02);c=pow(c,vec3(1./2.2));c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.1);
 float g=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453);o=vec4(c+(g-.5)/90.,1.);}`;
