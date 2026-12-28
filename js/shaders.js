'use strict';
// Идентификаторы материалов
const MAT = { STD: 0, PAINT: 1, GLASS: 2, FACADE: 3, ROAD: 4, TERRAIN: 5, TAIL: 6, SIGN: 7, LEAF: 8, WATER: 9, BEACON: 10, HEAD: 11, RIM: 12, GLOW: 13, CGLASS: 14 };
const NLIGHTS = 12;

const GLSL_FRAME = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
layout(std140) uniform Frame {
  mat4 VP, PVP, LVP;
  vec4 cam;      // xyz, время
  vec4 sun;      // направление на светило, ночь 0..1
  vec4 sunC;     // цвет светила, размер диска
  vec4 skyA;     // зенит, звёзды
  vec4 skyB;     // горизонт, облачность
  vec4 skyC;     // зарево у светила, мокрость
  vec4 amb;      // рассеянный свет, яркость окон
  vec4 fog;      // цвет, плотность
  vec4 terA, terB, terC; // грунт, трава, скала; terC.w = линия снега, terA.w = полуширина дороги, terB.w = шаг фонарей
  vec4 lampC;    // цвет фонарей, сила
  vec4 res;      // ширина, высота, SSR вкл, интенсивность фар
  vec4 hp, hd;   // фары игрока: позиция и направление; hp.w — сияние, hd.w — покров дороги (1 снег, 2 песок)
  vec4 LP[${NLIGHTS}];  // xyz, радиус
  vec4 LC[${NLIGHTS}];
};
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
`;

const GLSL_SKY = `
vec3 skyLo(vec3 d){
  float h=max(d.y,0.), s=max(dot(d,sun.xyz),0.);
  vec3 c=mix(skyB.rgb,skyA.rgb,1.-exp(-h*4.2));
  c+=skyC.rgb*(pow(s,6.)*.45+pow(s,48.)*.6)*(1.-.6*h);
  if(d.y<0.) c=mix(c,terA.rgb*(amb.rgb+sunC.rgb*.08),sat(-d.y*5.));
  return c;
}
`;

const VS_MAIN = GLSL_FRAME + `
layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aC; layout(location=3) in vec4 aM; layout(location=4) in vec2 aU;
layout(location=5) in mat4 iM; layout(location=9) in vec4 iT; layout(location=10) in vec4 iP;
out vec3 vW,vN,vO; out vec4 vC,vMt; out vec2 vU; flat out vec4 vT,vP; flat out int vId; flat out vec3 vLN; out vec4 vS;
void main(){
  vId=int(aM.z*255.+.5); vec3 lp=aP, ln=aN.xyz; float dm=1.-iT.w;
  if(dm>.04&&dm<=1.&&(vId==1||vId==2||vId==6||vId==11||vId==14||(vId==0&&abs(aM.w-.1)<.01))){ // вмятины: нос и корма сминаются сильнее середины
    float z=abs(lp.z), k=sin(lp.x*4.7+lp.y*3.1+1.)*sin(lp.z*3.9+lp.x*2.3), k2=sin(lp.x*9.1-lp.z*7.3)*sin(lp.y*8.3+lp.x*3.), m=dm*(.03+.15*smoothstep(1.1,2.35,z))*smoothstep(.12,.4,lp.y);
    lp.z-=sign(lp.z)*m*(.55+.6*k)*smoothstep(.7,1.6,z); lp.y+=m*(.30*k2-.12*k); lp.x*=1.-m*(.35+.35*k2)*smoothstep(.3,.9,abs(lp.x)); ln=normalize(ln+vec3(k2,k*.8,k-k2)*m*3.2); }
  vec4 w=iM*vec4(lp,1.);
  if(vId==${MAT.LEAF}){ float k=aM.w*1.4; w.x+=sin(cam.w*1.7+w.x*.4+w.z*.3)*.09*k; w.z+=cos(cam.w*1.3+w.z*.5)*.07*k; }
  if(vId==0&&abs(aM.y-.02)<.003) w.y+=max(sin(cam.w*(4.+fract(aU.y)*2.)+aU.y),0.)*.13*aU.x;
  vW=w.xyz; vN=mat3(iM)*(ln/vec3(dot(iM[0].xyz,iM[0].xyz),dot(iM[1].xyz,iM[1].xyz),dot(iM[2].xyz,iM[2].xyz)));
  vO=aP*vec3(length(iM[0].xyz),length(iM[1].xyz),length(iM[2].xyz)); vLN=aN.xyz;
  vC=vec4(aC.rgb*aC.rgb,aC.a); vMt=aM; vU=aU; vT=iT; vP=iP;
  vS=LVP*vec4(vW+normalize(vN)*.06,1.);
  gl_Position=VP*w;
}`;

const VS_SHADOW = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=5) in mat4 iM; uniform mat4 uL;
void main(){ gl_Position=uL*iM*vec4(aP,1.); }`;
const FS_EMPTY = `#version 300 es
precision mediump float; void main(){}`;

const FS_MAIN = GLSL_FRAME + `
#define sat(x) clamp(x,0.,1.)
in vec3 vW,vN,vO; in vec4 vC,vMt; in vec2 vU; flat in vec4 vT,vP; flat in int vId; flat in vec3 vLN; in vec4 vS;
uniform sampler2DShadow uShadow; uniform sampler2D uNoise,uAtlas,uPrev; uniform samplerCube uCube; uniform float uEnvK;
out vec4 o;
` + GLSL_SKY + `
float shadow(){
  vec3 p=vS.xyz/vS.w*.5+.5; if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.)))) return 1.;
  p.z-=.0006; float s=0.; const float t=1./2048.;
  s+=texture(uShadow,p+vec3(-.7*t,-.3*t,0)); s+=texture(uShadow,p+vec3(.7*t,.3*t,0)); s+=texture(uShadow,p+vec3(-.3*t,.7*t,0)); s+=texture(uShadow,p+vec3(.3*t,-.7*t,0));
  vec2 e=abs(p.xy*2.-1.); return mix(s*.25,1.,smoothstep(.85,1.,max(e.x,e.y)));
}
// Отражения в мокром асфальте по прошлому кадру
vec4 ssr(vec3 P,vec3 R){
  float t=.5, st=.55; vec3 last=P;
  for(int i=0;i<22;i++){
    vec3 q=P+R*t; vec4 c=PVP*vec4(q,1.); if(c.w<.1) break;
    vec2 uv=c.xy/c.w*.5+.5; if(uv.x<0.||uv.x>1.||uv.y>1.||uv.y<0.) break;
    vec4 s=textureLod(uPrev,uv,0.);
    float dz=c.w-s.a;
    if(dz>0.&&dz<st*1.6+.4&&s.a<900.){ vec2 e=smoothstep(vec2(0.),vec2(.12),uv)*smoothstep(vec2(0.),vec2(.12),1.-uv); return vec4(min(s.rgb,vec3(6.)),e.x*e.y); }
    t+=st; st*=1.26;
  }
  return vec4(0.);
}
void main(){
  if(vT.w>1.5&&mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)>.5) discard; // призрак
  vec3 V=cam.xyz-vW; float dist=length(V); V/=dist;
  vec3 N=normalize(vN), alb=vC.rgb, em=vec3(0.); float rough=vMt.x, metal=vMt.y, cc=0., spec=.04, ao=1., wetk=0.; vec3 lampAdd=vec3(0.);
  float nv=dot(N,V); if(nv<0.) N-=2.*nv*V;
  if(vId==8&&vMt.w>.38&&vMt.w<.42){ float dl=length(vW-cam.xyz), a=texture(uNoise,vO.xy*.55+vO.z*.43).r, b=texture(uNoise,vO.zy*1.3+vO.x*.9).g; if(abs(nv)<.72&&a*.55+b*.55>abs(nv)*1.05+.30) discard; vec3 jn=vec3(a,b,texture(uNoise,vO.xz*1.1).b)-.5; N=normalize(N+jn*1.7*smoothstep(160.,20.,dl)); nv=dot(N,V); alb*=.62+.75*b; if(dl<70.){ float lf=texture(uNoise,vO.xy*3.1+vO.z*2.3).g*.6+texture(uNoise,vO.zy*4.7+vO.x*2.9).r*.4; alb*=mix(1.,.45+1.15*smoothstep(.3,.7,lf),smoothstep(70.,25.,dl)); } }
  if(vId==8&&abs(vMt.x-.74)<.004){ // карточка с листьями
    N=normalize(vN); nv=dot(N,V); float ci=floor((vU.x+1.)*.25); vec2 q=vec2(vU.x-ci*4.,vU.y), g=q*2.3+ci*7.3, id=floor(g); float fw=max(fwidth(g.x),fwidth(g.y)), m=0., tn=0.;
    for(int j=0;j<2;j++){ vec2 k=id+vec2(float(j),0.)*sign(fract(g.x)-.5), h=vec2(hash(k+ci),hash(k*1.7+3.1)); float a=h.x*6.28; vec2 d=g-k-.5-(h-.5)*.5; d=vec2(d.x*cos(a)+d.y*sin(a),d.y*cos(a)-d.x*sin(a)); float l=abs(d.x)/.62+d.y*d.y/.085*(1.+.6*d.x); if(l<1.){ m=1.; tn=h.y+.25*smoothstep(.05,.0,abs(d.y)); } }
    float rim=dot(q,q); if(rim>1.05||(fw<.9&&m<.5&&rim>.06)) { if(fw<.9||rim>.7) discard; } alb*=.62+.7*tn; }
  if(vId==8&&abs(vMt.x-.77)<.004){ float ax=abs(vU.x), s=vU.y*13.-ax*3.2, fw=fwidth(s); if(ax>.05&&fw<.8&&fract(s)>mix(.80-.42*ax,1.1,smoothstep(.45,.8,fw))) discard; alb*=.7+.6*fract(floor(s)*.37)+.5*smoothstep(.06,.0,ax); }
  float night=sun.w;
  if(vId==${MAT.STD}){ if(abs(vMt.w-.1)>.01) alb*=vT.rgb; em=alb*vC.a*8.; }
  else if(vId==${MAT.PAINT}){
    alb*=min(vT.rgb,vec3(.62)); float fl=mix(.5,texture(uNoise,vO.xy*61.+vO.zy*47.).r,smoothstep(14.,3.,dist)); float pk=floor(vP.w+.5), fin=mod(pk,10.), liv=mod(floor(pk/10.),10.), lc=floor(pk/100.), matte=fin>.5&&fin<1.5?1.:0.;
    if(vMt.w>.15&&vMt.w<.25) ao=vU.x;
    if(skyC.w>.6&&dist<16.){ // капли дождя на лаке
      vec3 aN2=abs(vLN); vec2 q=(aN2.y>.6?vO.xz:aN2.x>aN2.z?vO.zy+vec2(0.,cam.w*.05):vO.xy+vec2(0.,cam.w*.05))*34., i=floor(q), f=fract(q)-.5; vec2 h=vec2(hash(i),hash(i+13.1)); f-=(h-.5)*.55; float r=.12+.24*fract(h.x*7.3), l=length(f); if(l<r&&h.y>.38) N=normalize(N+(vec3(f.x,0.,f.y)+vec3(0.,f.y,f.x))*(1.6/r)*smoothstep(16.,6.,dist)*.35); }
    metal=mix(.45,.1,matte); rough=mix(.38,.62,matte); cc=1.-matte; alb*=1.+(fl-.5)*.25*(1.-matte);
    if(fin>1.5&&fin<2.5&&min(vC.r,min(vC.g,vC.b))>.9){ float a=nv*1.15+N.y*.35; alb=mix(alb*1.1,(.5+.5*cos(6.283*(a+vec3(.0,.33,.67))+vT.rgb*4.))*.5,.8); metal=.6; rough=.28; } // хамелеон
    else if(fin>2.5&&fin<3.5){ alb=mix(vec3(.72),alb*1.5,.45); metal=1.; rough=.10; } // хром
    else if(fin>4.5){ alb=mix(vec3(.95,.60,.18),alb*1.4,.18)*(.86+.28*fl); metal=1.; rough=.17; } // золото
    else if(fin>3.5){ vec2 q=floor(vO.zy*34.+vO.x*vec2(0.,34.)); float w=mod(q.x+q.y,2.); alb=mix(vec3(.012),vec3(.045),w*smoothstep(26.,6.,dist))+alb*.10; metal=.3; rough=.32; } // карбон
    if(liv>.5&&min(vC.r,min(vC.g,vC.b))>.9){ // ливреи
      vec3 q=vO; float aa=max(fwidth(q.z)+fwidth(q.y)+fwidth(q.x),.004), m=0., ax=abs(q.x);
      if(liv<1.5) m=smoothstep(aa,-aa,abs(ax-.20)-.11);
      else if(liv<2.5) m=smoothstep(-aa,aa,q.y-.62-.10*sin(q.z*1.3+.5));
      else if(liv<3.5){ float s=q.z+q.y*.9; m=smoothstep(aa,-aa,abs(s-.55)-.16)+smoothstep(aa,-aa,abs(s-.12)-.09)+smoothstep(aa,-aa,abs(s+.16)-.05); }
      else if(liv<4.5){ float f=smoothstep(.3,-1.9,q.z); vec2 c=floor(vec2(q.z,q.y+ax*.7)*7.); m=step(.5,mod(c.x+c.y,2.))*step(hash(c+3.),f*1.35); }
      else if(liv>5.5){ float a2=max(fwidth(q.z),.004), y2=max(fwidth(q.y),.004); m=smoothstep(-a2,a2,q.z+.62)*smoothstep(a2,-a2,q.z-.78)*smoothstep(y2,-y2,q.y-1.12); m=max(m,smoothstep(-a2,a2,q.z-1.02)*smoothstep(-y2,y2,q.y-.74)*smoothstep(aa,-aa,ax-.62)); }
      else { float n=texture(uNoise,vec2(q.z*.11,q.y*.16+q.x*.10)+.2).g; m=smoothstep(.0,aa*.5+.012,n-.52); }
      vec3 k=lc<.5?vec3(.62):lc<1.5?vec3(.012):lc<2.5?vec3(.55,.03,.015):lc<3.5?vec3(.05,.42,.62):lc<4.5?vec3(.62,.42,.02):vec3(.62,.16,.01); alb=mix(alb,k,sat(m)); }
    float dm=1.-vT.w; if(dm>.01){ // царапины и грязь от ударов
      float sc=texture(uNoise,vec2(vO.z*.16+vO.x*.1,vO.y*5.5)).r, bl=texture(uNoise,vO.zy*.55+vO.x*.4).b, low=smoothstep(1.,.25,vO.y); float k=smoothstep(.76-.12*dm,.80-.12*dm,sc)*smoothstep(.72-.3*dm,.80-.26*dm,bl)+low*dm*.3*smoothstep(.4,.7,bl); k=sat(k); alb=mix(alb,vec3(.10,.095,.09)*(.6+sc),k*.85); cc*=1.-k; rough=mix(rough,.8,k); metal*=1.-k; }
    if(vMt.w>.3&&dist<40.){ vec2 e=fwidth(vU)*1.1+vec2(.004,.008); float k=0.;
      if(vMt.w>.8){ k=max(smoothstep(e.x,0.,abs(vU.x-.04*vU.y)),smoothstep(e.x,0.,abs(vU.x-1.+.10*vU.y)))*step(.10,vU.y); k=max(k,smoothstep(e.y,0.,abs(vU.y-.10))*step(0.,vU.x)*step(vU.x,1.)); 
        vec2 h=abs(vU-vec2(.84,.80)); k=max(k,step(h.x,.075)*step(h.y,.032)*.75); }
      else k=max(smoothstep(e.y,0.,abs(vU.y-.78+.12*vU.x)),smoothstep(e.x,0.,abs(vU.x-.97)));
      k*=smoothstep(40.,18.,dist)*.85; alb*=1.-k; cc*=1.-k; metal*=1.-k; }
  }
  else if(vId==${MAT.GLASS}){ alb=vec3(.008); rough=.05; cc=1.; em=vC.rgb*vC.a; }
  else if(vId==${MAT.CGLASS}){ alb=vec3(.004); rough=.03; cc=1.; }
  else if(vId==${MAT.RIM}){ alb*=vec3(.75); metal=.9; }
  else if(vId==${MAT.FACADE}){
    float seed=vP.x; alb=vT.rgb;
    if(abs(vLN.y)<.5){
      float u=abs(vLN.x)>.5?vO.z:vO.x, sty=fract(seed*7.13);
      vec2 cs=sty<.33?vec2(3.2,3.4):sty<.66?vec2(1.7,3.6):vec2(5.,3.3), g=vec2(u+500.*seed,vO.y)/cs, id=floor(g), f=fract(g);
      vec2 aw=fwidth(g)+.001; vec2 lo=sty<.33?vec2(.2,.25):sty<.66?vec2(.08,.12):vec2(.04,.3), hi=1.-vec2(lo.x,.12);
      vec2 m2=smoothstep(lo-aw,lo+aw,f)*(1.-smoothstep(hi-aw,hi+aw,f)); float w=m2.x*m2.y; float cov=(hi.x-lo.x)*(hi.y-lo.y);
      float far=sat(max(aw.x,aw.y)*1.6-.4); w=mix(w,cov,far);
      float r=hash(id+floor(seed*911.)+(abs(vLN.x)>.5?71.:0.)*sign(vLN.x+vLN.z)), fr=hash(vec2(id.y,floor(seed*577.)));
      float lit=step(1.-amb.w*(.35+.65*fr),r); lit=mix(lit,amb.w*.55,far);
      vec3 lc=mix(vec3(1.,.62,.28),vec3(.62,.8,1.),step(.62,hash(vec2(floor(seed*333.),id.y*.13+floor(r*5.)))));
      if(vO.y>cs.y*1.2){ float near=1.-far; vec2 wf=(f-lo)/(hi-lo); float cur=fract(r*53.); float mull=1.-near*.85*smoothstep(.035+aw.x*.6,.02,abs(fract(wf.x*(sty<.33?2.:1.))-.5)*(sty<.33?.5:1.))*step(sty,.9);
        float inside=mix(1.,(.45+.75*wf.y)*mix(1.,.38,step(1.-cur*.55,wf.y))*(.75+.5*texture(uNoise,id*.13+wf*.11).r),near);
        vec3 room=vec3(inside);
        if(far<.9&&dist<150.){ // комната за стеклом: луч внутрь ячейки
          vec3 Tn=normalize(cross(vec3(0.,1.,0.),N)); float sg=sign(dFdx(u)*dot(dFdx(vW),Tn)+dFdy(u)*dot(dFdy(vW),Tn)); vec3 rd=vec3(-dot(V,Tn)*sg,-V.y,max(dot(V,N),.02)), ro=vec3(f*cs,0.), bx=vec3(cs,3.6);
          vec3 tt=(step(0.,rd)*bx-ro)/(rd+sign(rd)*1e-4); float tm=min(tt.x,min(tt.y,tt.z)); vec3 hp3=ro+rd*tm; vec3 wc=.5+.5*cos(6.28*(r*3.+vec3(0.,.2,.4))); vec3 q=mix(vec3(.82,.76,.68),wc,.28);
          float dz=1.-hp3.z/bx.z*.45; if(tm==tt.y) q=rd.y>0.?vec3(1.05)*(1.+2.2*smoothstep(.55,.3,length(hp3.xz-vec2(cs.x*.5,1.6)))):vec3(.30,.21,.15); else if(tm==tt.z){ vec2 bw=hp3.xy/cs; float k=fract(r*91.); q*=1.-.75*step(abs(bw.x-.3-k*.4),.16+.1*k)*step(bw.y,.42+.3*fract(k*7.)); q=mix(q,wc*.9,step(abs(bw.x-.75+k*.5),.09)*step(abs(bw.y-.62),.1)); }
          q*=dz; float cu=step(1.-cur*.55,wf.y); q=mix(q,vec3(.55,.50,.44)*(.8+.2*sin(wf.x*60.)),cu*.85); room=mix(q*1.15,vec3(inside),smoothstep(100.,150.,dist)+far*.0);
        }
        em=w*lc*room*mull*(lit*(.22+.62*fract(r*17.))*(.25+night*1.0)+(1.-lit)*.035*(1.-night)); float rev=smoothstep(.0,.10,f.y)*(1.-.5*near*smoothstep(hi.y-.10,hi.y,f.y)*w); alb=mix(alb*(.75+.25*texture(uNoise,vO.xy*.03+vO.z*.03).r)*mix(1.,rev,near),vec3(.02,.025,.03),w); rough=mix(.9,.12,w); spec=mix(.03,.1,w); cc=w*.6*(1.-far*.5); }
      else { float sh=smoothstep(.06,.1,f.x)*smoothstep(.06,.1,1.-f.x); vec3 sc=.5+.5*cos(6.28*(hash(vec2(id.x,seed*99.))+vec3(0.,.33,.67))); em=sh*mix(vec3(1.,.75,.45),sc,.45)*step(.35,hash(vec2(id.x+3.,seed*31.)))*smoothstep(3.9,3.3,vO.y)*(.15+night*1.3); alb*=.4; rough=.3; }
    } else { alb*=.35; rough=.95; }
  }
  else if(vId==${MAT.ROAD}){
    float x=vU.x, s=vU.y, hw=terA.w, wet=skyC.w;
    float n1=texture(uNoise,vW.xz*.31).r, n2=texture(uNoise,vW.xz*.021).g, n3=texture(uNoise,vW.xz*.0063).b;
    float ax=fwidth(x)+.004, as=fwidth(s)+.01;
    vec3 a=mix(vec3(.028,.029,.032),vec3(.062,.06,.06),n1*.55+n2*.45); a*=.82+.36*n3;
    float lane=abs(abs(x)-hw*.25); lane=min(lane,abs(abs(x)-hw*.75)); a*=1.-.22*smoothstep(1.2,.2,abs(lane-.75));  // колеи
    float crack=smoothstep(.485,.5,texture(uNoise,vW.xz*.045+n1*.01).a)*(1.-smoothstep(.5,.515,texture(uNoise,vW.xz*.045+n1*.01).a)); a*=1.-.38*crack*step(.6,n3); { float g1=texture(uNoise,vW.xz*2.9).r, g2=texture(uNoise,vW.zx*7.1+.3).g, nr=smoothstep(28.,5.,dist); a*=mix(1.,.55+.95*(g1*.45+g2*.55),nr*.85); a+=nr*.05*smoothstep(.80,.92,g2)*vec3(1.,.97,.9); }
    #define LINE(c,w) (1.-smoothstep(w-ax,w+ax,abs(x-(c))))
    float mk=max(LINE(hw-.7,.09),LINE(.7-hw,.09)), wear=.55+.45*smoothstep(.25,.6,n1+n2*.4);
    float ds=mod(s,12.), da=smoothstep(0.,as,ds)*(1.-smoothstep(4.5,4.5+as,ds)); da=mix(da,.37,sat(as*.12));
    mk=max(mk,max(LINE(hw*.5-.0,.07),LINE(-hw*.5,.07))*da);
    float yl=max(LINE(.16,.06),LINE(-.16,.06));
    a=mix(a,vec3(.62,.63,.6)*wear,mk*wear); a=mix(a,vec3(.72,.42,.06)*wear,yl*wear);
    if(abs(x)>hw){ float t=step(.5,fract(s*.25)); a=vMt.w>.5?mix(vec3(.6),vec3(.55,.03,.02),t):vec3(.16,.155,.15)*(.7+.5*n1); }
    alb=a; rough=.88-.25*mk;
    float pud=smoothstep(.42,.62,n2*.6+n3*.55); wetk=wet*mix(.45,1.,pud)*(1.-mk*.4)*step(.6,N.y);
    alb*=1.-.55*wetk; rough=mix(rough,mix(.34,.05,pud),wetk);
    vec3 pn=vec3(n1-.5,0.,texture(uNoise,vW.zx*.37).r-.5)*mix(.16,.018,pud); if(dist<24.) pn+=vec3(texture(uNoise,vW.xz*5.3).r-.5,0.,texture(uNoise,vW.zx*5.7).g-.5)*.42*smoothstep(24.,4.,dist)*(1.-wetk*.85); N=normalize(N+pn);
    // кольца от капель
    if(wet>.6&&dist<45.){ vec2 rp=vW.xz*1.4, ri=floor(rp), rf=fract(rp)-.5; float rt=fract(cam.w*1.6+hash(ri)); float rr=length(rf-(.3*vec2(hash(ri+7.),hash(ri+3.))-.15)); N.xz+=normalize(rf+.001)*sin(40.*(rr-rt*.45))*smoothstep(.07,0.,abs(rr-rt*.45))*(1.-rt)*.35*wetk; N=normalize(N); }
    if(hd.w>3.5){ // опавшие листья: ковёр у обочин, россыпь на полосах
      vec2 lp=vec2(x,s)*3.1; float ed=smoothstep(hw*.55,hw+.8,abs(x)+(n2-.5)*7.); float cv=0.; vec3 lc=vec3(0.);
      for(int k=0;k<2;k++){ vec2 q=lp*(k==0?1.:1.43)+float(k)*17.3, i=floor(q), f=fract(q)-.5; vec4 h=vec4(hash(i),hash(i+31.7),hash(i+77.1),hash(i+9.3)); f-=(h.xy-.5)*.5; float a=h.z*6.28; f=mat2(cos(a),-sin(a),sin(a),cos(a))*f; float d=length(f*vec2(1.,1.7))-.10*cos(atan(f.y,f.x)*5.); float w=smoothstep(.40,.34,d)*step(h.w,ed*.9+.035); vec3 c=mix(vec3(.55,.20,.025),vec3(.42,.06,.015),h.z); c=mix(c,vec3(.62,.40,.05),step(.66,h.x)); lc=mix(lc,c*(.6+.6*h.y),w); cv=max(cv,w); }
      float far=smoothstep(22.,55.,dist); cv=mix(cv,ed*.55+.02,far); lc=mix(lc,vec3(.36,.15,.025),far); alb=mix(alb,lc,cv); rough=mix(rough,.8,cv); wetk*=1.-cv*.7; }
    else if(hd.w>.5){ // снег или песок у обочин и позёмка
      float ed=smoothstep(hw*.35,hw+1.,abs(x)+ (n2-.5)*9.+(n1-.5)*3.), tr=smoothstep(.9,.25,abs(abs(abs(x)-hw*.5)-.8)); float cv=sat(ed*1.05+smoothstep(.55,.8,n3*.6+n2*.5)*.5-tr*.42);
      float dr=smoothstep(.55,.85,texture(uNoise,vec2(s*.006-cam.w*.09,x*.05+cam.w*.03)).g+n1*.18)*.4; cv=max(cv*(hd.w>1.5?.72:.92),dr); vec3 cc=hd.w>1.5?terA.rgb*1.05:vec3(.66,.73,.82); alb=mix(alb,cc*(.82+.3*n1),cv); rough=mix(rough,hd.w>1.5?.95:.55,cv); }
    // пятна света от фонарей: период terB.w по длине трассы
    float per=terB.w; float dl=mod(s+per*.5,per)-per*.5; float side=step(.5,fract((floor(s/per+.5))*.5))*2.-1.;
    vec2 q=vec2(dl,x-side*(hw-3.))/vec2(13.,8.5); lampAdd=lampC.rgb*lampC.w*exp(-dot(q,q))*1.05;
  }
  else if(vId==${MAT.TERRAIN}){
    float n1=texture(uNoise,vW.xz*.11).r, n2=texture(uNoise,vW.xz*.013).g, n3=texture(uNoise,vW.xz*.0021).b;
    float sl=1.-N.y; vec3 g=mix(terA.rgb,terB.rgb,smoothstep(.35,.62,n2*.5+n3*.6)); g*=.65+.7*n1;
    float rk=smoothstep(.22,.42,sl+(n2-.5)*.25); g=mix(g,terC.rgb*(.55+.9*texture(uNoise,vec2(vW.x+vW.z,vW.y*2.)*.03).g),rk);
    if(dist<420.){ // скала и трава вблизи: трёхосевой рельеф
      vec3 bw=pow(abs(N),vec3(3.)); bw/=bw.x+bw.y+bw.z; float df=smoothstep(420.,60.,dist), nf=smoothstep(70.,8.,dist);
      #define TRI(s,c) (texture(uNoise,vW.zy*vec2(s,s*1.7)).c*bw.x+texture(uNoise,vW.xz*s).c*bw.y+texture(uNoise,vW.xy*vec2(s,s*1.7)).c*bw.z)
      float r1=TRI(.021,g), r2=TRI(.083,r), r3=TRI(.31,b), st=texture(uNoise,vec2(vW.y*.11+r1*.5,.37)).r, cr=smoothstep(.04,.0,abs(r2-.5)*(.6+r1));
      vec3 rc=terC.rgb*(.30+.75*r1+.55*r2+.30*r3)*(.72+.56*st)*(1.-.45*cr); g=mix(g,mix(g,rc,rk),df);
      float gb=texture(uNoise,vW.xz*1.7).g*.6+texture(uNoise,vW.zx*4.3).r*.4; g*=mix(1.,.55+.9*gb,nf*(1.-rk));
      vec3 dn=vec3(r2-TRI(.083,g),(r3-.5)*.6,r1-TRI(.027,b))*1.5*rk+vec3(texture(uNoise,vW.xz*1.3).b-.5,0.,texture(uNoise,vW.zx*1.3).a-.5)*.55*nf; N=normalize(N+dn*df); }
    float sn=smoothstep(terC.w-18.,terC.w+25.,vW.y+(n2-.5)*60.)*smoothstep(.62,.35,sl); g=mix(g,vec3(.75,.8,.88),sn);
    g=mix(g,terA.rgb*.8,smoothstep(3.,1.,vW.y)*step(vC.r,.5)); alb=g; rough=.95; spec=.02;
    if(hd.w>3.5){ float lv=smoothstep(.42,.66,texture(uNoise,vW.xz*.055).g*.6+n2*.5); alb=mix(alb,mix(vec3(.34,.13,.02),vec3(.42,.25,.035),n3)*(.45+1.1*texture(uNoise,vW.xz*.9).r),lv*.75*(1.-rk)); }
    else if(hd.w>2.5){ // трещины с лавой
      vec2 q=vW.xz*.021+texture(uNoise,vW.xz*.006).rg*1.1; float c=abs(texture(uNoise,q).r-.5), z=smoothstep(.50,.66,texture(uNoise,vW.xz*.0017+.3).g)+smoothstep(14.,9.,vW.y);
      float w=.030*min(z,1.3), aw=fwidth(texture(uNoise,q).r)*.7+.002; float k=smoothstep(w+aw,w*.25,c)*step(.01,w); float pl=.75+.25*sin(cam.w*.9+n3*40.);
      em+=mix(vec3(.55,.05,.006),vec3(2.6,.72,.10),smoothstep(w,.0,c))*k*pl; }
  }
  else if(vId==${MAT.TAIL}){ alb=vec3(.12,.004,.004); em=vec3(1.,.035,.02)*(.12+vP.y*(.9+vP.z*5.5)); rough=.2; cc=.6; }
  else if(vId==${MAT.HEAD}){ alb=vec3(.5); em=vec3(1.,.93,.82)*vP.y*5.; rough=.1; cc=.8; }
  else if(vId==${MAT.SIGN}){ vec4 t=texture(uAtlas,vU); alb=t.rgb*.5; em=t.rgb*vC.a*(.18+night*.85)*vT.rgb; rough=.35; }
  else if(vId==${MAT.LEAF}){ alb*=vT.rgb*(.65+.7*texture(uNoise,vW.xz*.4+vW.y*.3).r); rough=.85; spec=.02; em=alb*sunC.rgb*pow(sat(dot(-V,sun.xyz)),4.)*.22; }
  else if(vId==${MAT.BEACON}){ float ph=step(.5,fract(cam.w*2.6+vC.r*.5)); float bl=step(.35,fract(cam.w*10.4)); em=(vC.r>.5?vec3(1.,.02,.03):vec3(.03,.12,1.))*(.1+14.*ph*bl*vP.x); alb=vec3(.05); }
  else if(vId==${MAT.GLOW}){ alb=vec3(0.); em=vT.rgb*vC.a*6.*vC.rgb; }
  else if(vId==${MAT.WATER}&&vC.r>.5){ // лава: тёмная корка и раскалённые швы
    vec2 f=vec2(cam.w*.006,cam.w*.0035), w=texture(uNoise,vW.xz*.004+f*.5).rg; float a=texture(uNoise,vW.xz*.013+w*.35+f).r, b=texture(uNoise,vW.xz*.05+w*.6-f*2.).g; float h=smoothstep(.36,.62,a*.72+b*.32);
    alb=vec3(.012); rough=.8; em=mix(vec3(2.9,.78,.11),vec3(.16,.014,.004),smoothstep(.12,.62,h))*(1.-.75*smoothstep(.62,1.,h))*(.85+.15*sin(cam.w*.7+a*30.)); N=vec3(0.,1.,0.);
  }
  else if(vId==${MAT.WATER}){
    vec2 t=vec2(cam.w*.02,cam.w*.013); vec3 a=texture(uNoise,vW.xz*.017+t).rgb+texture(uNoise,vW.zx*.043-t*1.7).rgb-1.;
    float k=1./(1.+dist*.004); N=normalize(vec3(a.x*.32*k,1.,a.y*.32*k)); alb=mix(vec3(.004,.02,.026),skyB.rgb*.03,.4); rough=.09; cc=1.; metal=0.;
  }
  // Освещение
  float sh=shadow(), nl=max(dot(N,sun.xyz),0.); nv=max(dot(N,V),.02);
  vec3 F0=mix(vec3(spec),alb,metal), dif=alb*(1.-metal);
  vec3 light=sunC.rgb*nl*sh, a0=amb.rgb*(.62+.38*N.y);
  vec3 col=dif*(light+a0*ao+lampAdd*sat(N.y));
  vec3 H=normalize(V+sun.xyz); float nh=max(dot(N,H),0.), r2=max(rough*rough,.004), dd=nh*nh*(r2*r2-1.)+1.;
  if(cc>.01&&(vId==${MAT.PAINT}||vId==${MAT.CGLASS}||vId==${MAT.GLASS})) col+=light*cc*(pow(nh,1400.)*9.+pow(nh,220.)*.5);
  col+=light*(F0+cc*.04)*min(r2*r2/(3.14*dd*dd+1e-5),40.)*.25/max(nv*.6+.4,.1);
  for(int i=0;i<${NLIGHTS};i++){
    if(LP[i].w<=0.) continue; vec3 L=LP[i].xyz-vW; float d2=dot(L,L), rr=LP[i].w; if(d2>rr*rr) continue; float d=sqrt(d2); L/=d;
    float at=1.-d/rr; at*=at; float l=max(dot(N,L),0.); vec3 c=LC[i].rgb*at;
    if(vId!=${MAT.ROAD}||LC[i].w>.5) col+=dif*c*l;
    vec3 h=normalize(V+L); float x=max(dot(N,h),0.); float rl=max(r2,.0025), e=x*x*(rl*rl-1.)+1.; col+=c*(F0+cc*.05+wetk*.03)*min(rl*rl/(3.14*e*e+1e-5),25.)*l*.3;
  }
  if(res.w>0.){ vec3 L=vW-hp.xyz; float d=length(L); L/=d; vec3 rt=normalize(cross(hd.xyz,vec3(0,1,0)));
    float f=dot(L,hd.xyz), lx=dot(L,rt)/max(f,.01), ly=(L.y-hd.y*f)/max(f,.01);
    float bm=exp(-pow(abs(lx)*2.5,2.4))*smoothstep(.09,-.03,ly)*step(0.,f)*(.55+.45*exp(-pow((abs(lx)-.16)*7.,2.)));
    vec3 hc=vec3(1.,.93,.8)*res.w*bm*16./(1.+d*d*.006)*smoothstep(1.,4.,d)*.32*smoothstep(130.,40.,d); col+=dif*hc*(.35+.65*max(dot(N,-L),0.));
    if(vId==${MAT.STD}||vId==${MAT.SIGN}) col+=alb*hc*vMt.w*3.; }
  // Отражения окружения
  vec3 R=reflect(-V,N); float fr=pow(1.-nv,5.);
  vec3 envC=vec3(0.); vec3 env=skyLo(normalize(vec3(R.x,abs(R.y)*(1.-rough*.5)+rough*.25,R.z)));
  if(vId==${MAT.PAINT}||vId==${MAT.GLASS}||vId==${MAT.CGLASS}||vId==${MAT.RIM}){
    // воображаемый горизонт и огни города в лаке кузова
    float hz=smoothstep(.02,-.12,R.y); env=mix(env,terA.rgb*(amb.rgb*.6+sunC.rgb*.15),hz);
    float az=atan(R.x,R.z)*9.+dot(vW.xz,vec2(.045,.052)); float lb=smoothstep(.35,.0,abs(fract(az)-.5))*smoothstep(.02,.1,R.y)*smoothstep(.55,.2,R.y);
    env+=lampC.rgb*lampC.w*lb*.55*step(.35,hash(vec2(floor(az),3.)));
    float up=smoothstep(.05,.0,abs(fract(dot(vW.xz,vec2(.021,.021))+R.x*.4+R.z*.4)-.5))*smoothstep(.4,.9,R.y); env+=lampC.rgb*lampC.w*up*.7;
    env*=mix(.55,1.,sh); envC=env;
    if(uEnvK>.5&&vT.w<1.5){ vec3 q=vec3(R.x,R.y,R.z); env=min(textureLod(uCube,q,1.+rough*6.).rgb,vec3(12.)); envC=min(textureLod(uCube,q,.6+rough*.8).rgb,vec3(18.)); }
  } else envC=env;
  vec3 Fr=F0+(max(vec3(1.-rough),F0)-F0)*fr;
  if(vId==${MAT.ROAD}||(vId==${MAT.WATER}&&vC.r<.5)){
    float k=vId==${MAT.WATER}?1.:wetk;
    if(k>.02&&res.z>.5&&dist<170.){ vec3 rj=R; rj.y=max(rj.y,.02); vec4 r=ssr(vW,normalize(rj)); env=mix(env,r.rgb,r.a*smoothstep(170.,110.,dist)); }
    float f0=.02+.98*pow(1.-nv,4.5); col+=env*f0*k*(vId==${MAT.WATER}?1.:.85);
  } else { col+=env*Fr*(1.-rough*.75); col+=envC*cc*(.075+.9*fr)*mix(.5,1.,ao); }
  if(vT.w>1.5) em+=vec3(.05,.35,.6)*(.4+pow(1.-nv,2.)*2.);
  col+=em;
  // Туман
  float fd=1.-exp(-pow(dist*fog.w,1.35)); fd*=mix(1.,exp(-max(vW.y-cam.y,0.)*.006),.75);
  vec3 fc=mix(fog.rgb,skyLo(-V),.55); fc+=skyC.rgb*pow(max(dot(-V,sun.xyz),0.),8.)*.25;
  col=mix(col,fc,sat(fd));
  o=vec4(max(col,0.),vId==${MAT.CGLASS}?.42+.5*fr:dist);
}`;

const VS_FULL = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,1.,1.); }`;

const FS_SKY = GLSL_FRAME + `
#define sat(x) clamp(x,0.,1.)
in vec2 uv; uniform mat4 uInv; uniform sampler2D uNoise; out vec4 o;` + GLSL_SKY + `
void main(){
  vec4 a=uInv*vec4(uv*2.-1.,1.,1.); vec3 d=normalize(a.xyz/a.w-cam.xyz); vec3 c=skyLo(d);
  float s=dot(d,sun.xyz);
  if(d.y>0.){
    vec2 q=floor(d.xz/(d.y+.35)*240.); float st=hash(q); c+=skyA.w*step(.9965,st)*fract(st*997.)*smoothstep(.02,.3,d.y)*.9*(.7+.3*sin(cam.w*3.+st*900.));
    vec2 p=d.xz/(d.y+.12)*.09+cam.w*.0011; float n=texture(uNoise,p).g*.5+texture(uNoise,p*2.7+.3).b*.3+texture(uNoise,p*7.1).r*.2;
    float cl=smoothstep(.62-.32*skyB.w,.95-.25*skyB.w,n)*smoothstep(.0,.13,d.y);
    float n2=texture(uNoise,p+sun.xz*.02).g; vec3 cc=mix(skyB.rgb*.75,skyC.rgb*1.1+sunC.rgb*.1,sat(.5+(n-n2)*1.6)*(.35+.65*pow(max(s,0.),2.)));
    c=mix(c,cc,cl*.85);
    if(hp.w>0.){ // полярное сияние: складки занавеса
      vec3 au=vec3(0.); float jt=hash(gl_FragCoord.xy); for(int i=0;i<14;i++){ float h=1.+(float(i)+jt)*.075; vec2 g=d.xz/(d.y+.08)*h*.055; float f=texture(uNoise,g+vec2(cam.w*.0016,0.)).g; float b=texture(uNoise,g*2.1+vec2(-cam.w*.004,.4)).b; float m=pow(max(0.,1.-abs(f-.5)*9.),2.)*(.35+b); float t=(float(i)+jt)/14.; au+=m*mix(vec3(.10,1.,.45),vec3(.45,.12,.95),t*t)*exp(-t*2.1); }
      c+=au*hp.w*.17*smoothstep(.03,.28,d.y); }
    c+=sunC.rgb*sunC.w*smoothstep(.99955,.9998,s)*(1.-cl)*step(0.,d.y);
  }
  o=vec4(c,2000.);
}`;

// Частицы, блики, следы: предумноженная альфа (a=0 — сложение)
const VS_PART = GLSL_FRAME + `
layout(location=0) in vec2 aQ; layout(location=1) in vec4 iA; layout(location=2) in vec4 iB; layout(location=3) in vec4 iD;
uniform vec3 uR,uUp; out vec2 q; out vec4 c; flat out float ty; out float dd;
void main(){ // iA: xyz размер; iB: rgba; iD: вектор растяжения xyz, тип
  vec3 p=iA.xyz, r=uR, u=uUp; float l=length(iD.xyz); float sx=iA.w, sy=iA.w; ty=iD.w;
  if(ty>8.5){ r=vec3(1,0,0); u=vec3(0,0,1); if(l>0.){ u=iD.xyz/l; r=normalize(cross(u,vec3(0,1,0))); sy=l; } }
  else if(l>.001){ u=iD.xyz/l; r=normalize(cross(u,cam.xyz-p)); sy=max(l,sx); }
  vec3 w=p+r*aQ.x*sx+u*aQ.y*sy; q=aQ; c=iB; dd=distance(w,cam.xyz); gl_Position=VP*vec4(w,1.); if(ty>8.5) gl_Position.z-=.0004*gl_Position.w; }`;
const FS_PART = GLSL_FRAME + `
in vec2 q; in vec4 c; flat in float ty; in float dd; uniform sampler2D uNoise; out vec4 o;
void main(){ float r=length(q),a;
  if(ty<.5){ a=exp(-r*r*5.)*(1.-smoothstep(.8,1.,r)); }                         // мягкое пятно
  else if(ty<1.5){ a=smoothstep(1.,.1,r)*(.35+.9*texture(uNoise,q*.16+c.rg*.5+dd*.001).g); } // дым
  else if(ty<2.5){ a=pow(max(1.-r,0.),3.)*1.2+.18*max(0.,1.-abs(q.y)*14.)*max(0.,1.-abs(q.x)); } // блик лампы
  else if(ty<3.5){ a=(1.-abs(q.x))*(1.-q.y*q.y); }                              // искра, капля
  else if(ty<9.5){ a=smoothstep(1.,.35,abs(q.x))*smoothstep(1.,.55,abs(q.y)); }  // тень под машиной
  else if(ty<10.5){ vec2 z=vec2(q.x,(q.y+1.)*.5); a=exp(-pow(abs(z.x)/(.25+z.y*.75),2.)*3.)*smoothstep(0.,.15,z.y)*pow(1.-z.y,1.5); } // свет фар
  else { a=exp(-r*r*3.)*(1.-smoothstep(.8,1.,r)); }
  a=max(a,0.); float f=exp(-pow(dd*fog.w,1.35)); o=c*a*f; o.a=min(o.a,1.); }`;

// Следы шин
const VS_SKID = GLSL_FRAME + `layout(location=0) in vec4 aP; out float a; void main(){ a=aP.w; gl_Position=VP*vec4(aP.xyz,1.); gl_Position.z-=.0003*gl_Position.w; }`;
const FS_SKID = `#version 300 es
precision mediump float; in float a; out vec4 o; void main(){ o=vec4(0.,0.,0.,a); }`;

const FS_DOWN = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst; out vec4 o;
vec3 s(vec2 d){ vec3 c=min(texture(uT,uv+d*uPx).rgb,vec3(30.)); if(uFirst>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.0,2.6,l); c/=1.+l*.07; } return c; }
void main(){ o=vec4((s(vec2(0))*4.+s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))/8.,1.); }`;
const FS_UP = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D uT; uniform vec2 uPx; out vec4 o;
void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) c+=texture(uT,uv+vec2(x,y)*uPx).rgb*float((2-abs(x))*(2-abs(y))); o=vec4(c/16.,1.); }`;
const FS_FINAL = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D uT,uB,uNoise; uniform vec4 uP; // скорость, нитро, время, дождь
uniform vec4 uG; // экспозиция, насыщенность, удар, гамма тени
uniform vec2 uC; uniform vec2 uAsp; uniform vec4 uS; uniform vec3 uSC; out vec4 o; // uS: солнце на экране, сила
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){
  vec2 u=uv; float blade=0.;
  if(uP.w>1.5){ // лобовое стекло: капли и дворник, только там, где видно улицу
    if(texture(uT,uv).a>1.7){ const float T=1.7; vec2 q=(uv-vec2(.5,.30))*uAsp; float ra=length(q), th=atan(q.y,q.x)/3.1416, ph=mod(uP.z,T)/T, w=.5-.5*cos(6.2832*ph), a1=acos(clamp(1.-2.*th,-1.,1.))/6.2832, si=min(fract(ph-a1),fract(ph+a1)); float reach=step(ra,.52)*step(0.,th); si=mix(1.4,si,reach);
      blade=reach*step(.05,ra)*(1.-smoothstep(.004,.007,abs(th-w)*3.1416*ra));
      for(int k=0;k<3;k++){ float z=k==0?26.:k==1?44.:70.; vec2 g=uv*uAsp*z, i=floor(g), f=fract(g)-.5; vec4 h=texture(uNoise,(i*vec2(7.,13.)+float(k)*31.+.5)/256.); h=fract(h*vec4(7.3,9.1,5.7,11.9)); f-=(h.xy-.5)*.55; float l=length(f), r=(.10+.24*h.z)*smoothstep(h.w,h.w+.08,si*1.25); if(l<r) u-=f*sqrt(1.-l*l/(r*r))*1.5/z; } } }
  else if(uP.w>0.){ // капли на объективе
    for(int k=0;k<2;k++){ float z=k==0?7.:13.; vec2 g=u*uAsp*z+vec2(0.,uP.z*(k==0?.12:.05)), i=floor(g), f=fract(g)-.5; vec4 h=texture(uNoise,(i+.5)/256.); f-=(h.xy-.5)*.6; float l=length(f*vec2(1.,.8)), r=.04+.11*h.z, lf=fract(h.w*3.+uP.z*.13); if(l<r) u-=f*(1.-l/r)*.55/z*3.*uP.w*(1.-lf)*step(.72,h.x*.4+h.y*.6+.18); } }
  vec2 d=u-uC; float r=length(d*uAsp); float amt=(uP.x*.05+uP.y*.05)*smoothstep(.12,.95,r);
  vec3 c=vec3(0.); float w=0., j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  int n=amt>.001?8:1; for(int i=0;i<n;i++){ float t=n==1?0.:(float(i)+j)/8.; c+=min(texture(uT,u-d*amt*t).rgb,vec3(20.)); w+=1.; } c/=w;
  float ca=.0016+uP.y*.004+uG.z*.012; ca*=r; if(ca>.0008){ c.r=mix(c.r,texture(uT,u-d*(ca+amt*.5)).r,.7); c.b=mix(c.b,texture(uT,u+d*(ca-amt*.5)).b,.7); }
  c+=texture(uB,u).rgb*.62;
  if(uS.z>.001){ // лучи солнца и блики объектива
    vec2 sd=uS.xy-u; float rs=length(sd*uAsp), g=0.; for(int i=0;i<14;i++){ float t=(float(i)+j)/14.; vec2 p=u+sd*t; if(p.x<0.||p.x>1.||p.y<0.||p.y>1.) continue; g+=step(900.,texture(uT,p).a)*(.35+.65*t); } g/=10.;
    c+=uSC*g*g*uS.z*(exp(-rs*3.4)*.36+.012);
    float vis=0.; for(int i=0;i<5;i++){ vec2 p=uS.xy+vec2(i==1?.012:i==2?-.012:0.,i==3?.02:i==4?-.02:0.); if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.) vis+=step(900.,texture(uT,p).a)*.2; }
    if(vis>0.){ vec2 ax=vec2(.5)-uS.xy; vec3 fl=vec3(0.); for(int k=0;k<5;k++){ float f=float(k), q=k==0?.55:k==1?.95:k==2?1.35:k==3?1.7:2.1, rr=k==0?.035:k==1?.018:k==2?.06:k==3?.028:.11; float l=length((u-uS.xy-ax*q)*uAsp); fl+=(.5+.5*cos(f*1.9+vec3(0.,2.1,4.2)))*smoothstep(rr,rr*.72,l)*(.35+.65*smoothstep(rr*.5,rr,l)); }
      fl+=vec3(1.,.8,.6)*exp(-abs(u.y-uS.y)*150.)*exp(-abs(u.x-uS.x)*4.5)*.9; c+=fl*uSC*vis*uS.z*.045; } }
  c*=uG.x;
  c*=1.-.93*blade; c=aces(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,uG.y);
  c=mix(c,c*c*(3.-2.*c),.22); c+=vec3(-.006,.0,.012)*(1.-l)*(1.-l);
  c*=1.-smoothstep(.45,1.25,r)*(.42+.2*uP.y); c=pow(max(c,0.),vec3(1./2.2));
  c+=(j-.5)*.018; o=vec4(c,1.);
}`;
