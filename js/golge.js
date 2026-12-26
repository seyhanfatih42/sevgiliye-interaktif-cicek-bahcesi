// GLSL gölgelendiriciler
import { YUKSEKLIK_GLSL, YER, HARITA } from './dunya.js';
const ORTAK = `
uniform float uZaman,uGece,uGorunur; uniform vec3 uIsik,uSis,uKam; uniform vec4 uDokun; uniform vec4 uDalga; uniform vec2 uGunes;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gur(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*gur(p);p=p*2.03+17.;a*=.5;}return s;}
vec3 sisle(vec3 c,float d){float f=1.-exp(-pow(d/170.,1.5));return mix(c,uSis,f*.86);}
float dalga(vec2 p){float t=uZaman-uDalga.z;float d=length(p-uDalga.xy);return uDalga.w*exp(-pow((d-t*5.)/1.1,2.))*exp(-t*.45)*step(0.,t);}
`;
const EGIL = `
vec3 egil(vec3 b,float h,float s){
  float w=sin(uZaman*1.25+b.x*.35+b.z*.28+s*6.)*.6+sin(uZaman*2.6+b.x*.9+s*9.)*.22;
  vec2 o=vec2(w*.10,w*.06)*h; vec2 d=b.xz-uKam.xz; float l=length(d)+.001;
  o+=d/l*smoothstep(1.25,.25,l)*.6*h;
  d=b.xz-uDokun.xy; l=length(d)+.001; o+=d/l*smoothstep(1.5,.0,l)*uDokun.z*.35*h;
  return vec3(o.x,h-dot(o,o)*.6/max(h,.1),o.y);
}`;
export const cicekV = `
attribute vec3 iP; attribute vec4 iA; attribute float iT;
varying vec2 vUv,vQ; varying float vS,vD,vN,vY,vY2; varying vec3 vW;
${ORTAK}${EGIL}
void main(){
  float hucre=iA.z, s=iA.w; vS=s; vQ=uv;
  bool dip=hucre>39.5&&hucre<43.5&&!(hucre>40.5&&hucre<41.5)||hucre>45.5;
  vY2=dip&&hucre>41.5?.42:(hucre>40.5&&hucre<41.5?2.:1.); float yas=uZaman-iT; float bo=yas>2.4?1.:yas<0.?0.:1.-exp(-3.2*yas)*cos(yas*6.);
  bool sabit=iA.y<0.; float sap=max(iA.y,0.);
  float en=iA.x*bo;
  vec3 bas=iP; vec3 kok=sabit?vec3(sin(uZaman*1.1+iP.x*2.+s*6.)*.012,sin(uZaman*.9+s*9.)*.01,0.):(sap>.001?egil(iP,sap*bo,s):vec3(0.));
  vec3 m=bas+kok; vec3 k=uKam-m; float uz=length(k); vec3 kd=k/uz;
  vec3 ust=vec3(0,1,0), sag=normalize(cross(ust,kd));
  vec2 q=uv-.5;
  if(dip){
    vec3 g=egil(bas,en*.9,s); q.y+=.5; if(s>.5)q.x=-q.x;
    m=bas+sag*q.x*en+mix(vec3(0.),g+ust*en*.1,q.y);
  }else{
    float a=(s-.5)*1.0; mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a)); q=r*q;
    float yon=(fract(s*7.3)-.5)*.95; sag=normalize(sag+kd*yon*.55);
    vec3 yuk=normalize(cross(kd,sag)); yuk=normalize(mix(yuk,vec3(0,1,0),.22));
    float ici=dot(q,q); m+=(sag*q.x+yuk*q.y)*en*smoothstep(.28,.85,uz)-kd*ici*en*.35;
  }
  vD=length(uKam-m); vW=m; vY=uv.y;
  float c=mod(hucre,8.), r2=floor(hucre/8.+.001);
  vUv=(vec2(c,5.-r2)+.004+uv*.992)/vec2(8.,6.);
  vN=clamp((uGece-.06-fract(s*3.7)*.5)/.36,0.,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(m,1.);
}`;
export const cicekF = `
uniform sampler2D tGun,tGec,tMas; varying vec2 vUv,vQ; varying float vS,vD,vN,vY,vY2; varying vec3 vW;
${ORTAK}
void main(){
  float a=texture2D(tMas,vUv).r; float w=max(fwidth(a),.0001); float A=clamp((a-.46)/w+.5,0.,1.); if(A<.04)discard;
  vec3 g=texture2D(tGun,vUv).rgb; float golge=mix(.60,1.04,smoothstep(-.05,.62,vQ.y));
  float ton=.90+fract(vS*5.1)*.2; g*=ton*golge;
  float isiltili=fract(vS*11.7)<.10&&vY2>.9?.42:1.; isiltili*=min(vY2,1.); if(vY2>1.5)g*=vec3(1.08,.80,.92);
  vec3 col=g*uIsik;
  if(vN>.001){
    vec3 n=texture2D(tGec,vUv).rgb; float nab=.90+.16*sin(uZaman*(.7+vS)+vS*40.);
    float yak=dalga(vW.xz)+uDokun.z*uDokun.w*smoothstep(1.7,.1,length(vW.xz-uDokun.xy))*.8;
    n=n*(1.12*nab*mix(.72,1.,golge)+yak*1.1)*isiltili+col*.18;
    n*=mix(1.,.62,smoothstep(20.,75.,vD));
    float gec=smoothstep(0.,1.,clamp(vN*1.5-(1.-length(vQ-.5)*1.5)*.5,0.,1.));
    col=mix(col,n,gec)+n*exp(-pow((vN-.5)/.18,2.))*.25;
  }else{ col+=col*dalga(vW.xz)*.6; }
  gl_FragColor=vec4(sisle(col,vD),A);
}`;
export const sapV = `
attribute vec3 iP; attribute vec4 iA; attribute float iT; varying vec2 vQ; varying float vD,vS;
${ORTAK}${EGIL}
void main(){
  vQ=uv; vS=iA.w; float yas=uZaman-iT; float bo=clamp(yas*1.6,0.,1.); float sap=max(iA.y,0.)*bo;
  vec3 e=egil(iP,sap,iA.w); float t=uv.y; vec3 m=iP+vec3(e.x*t*t,e.y*t,e.z*t*t);
  vec3 kd=normalize(uKam-m); vec3 sag=normalize(cross(vec3(0,1,0),kd));
  m+=sag*(uv.x-.5)*.024*(1.35-t*.5)*step(.001,sap); vD=length(uKam-m);
  gl_Position=projectionMatrix*viewMatrix*vec4(m,1.);
}`;
export const sapF = `
varying vec2 vQ; varying float vD,vS; ${ORTAK}
void main(){ vec3 c=mix(vec3(.10,.22,.07),vec3(.33,.52,.18),vQ.y)*(1.-.5*abs(vQ.x-.5)*2.);
  gl_FragColor=vec4(sisle(c*uIsik+vec3(.10,.22,.16)*uGece*pow(vQ.y,3.),vD),1.); }`;

const HARITA_GLSL = `uniform sampler2D tHar; vec2 har(vec2 p){vec2 q=p/${HARITA.g.toFixed(1)}+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec2(4.25,2.);vec4 h=texture2D(tHar,q);return vec2(h.r*4.25,h.g*1.992);}`;
export const cimV = `
attribute vec4 iR; attribute vec2 iK; uniform float uAlan; varying float vT,vD,vR,vG; varying vec3 vC;
${ORTAK}${EGIL}${YUKSEKLIK_GLSL}${HARITA_GLSL}
void main(){
  vec2 p=mod(iR.xy*uAlan-uKam.xz,uAlan)-uAlan*.5+uKam.xz; vec2 h=har(p);
  float d=length(p-uKam.xz); float yol=smoothstep(.35,1.5,h.x);
  float boy=mix(.15,.52,yol)*(.55+iR.z*.75)*smoothstep(uAlan*.5,uAlan*.32,d)*smoothstep(1.02,1.1,h.y);
  vec3 b=vec3(p.x,yukseklik(p)-.02,p.y); float t=position.y;
  vec3 e=egil(b,boy,iR.w); float a=iR.w*6.283; vec2 yon=vec2(cos(a),sin(a));
  vec2 yat=yon*(.15+.55*iR.z)*boy*t*t;
  vec3 m=b+vec3(e.x*t*t*1.4+yat.x,e.y*t*(1.-.25*t*iR.z),e.z*t*t*1.4+yat.y);
  vec3 kd=normalize(uKam-m); vec3 sag=normalize(cross(vec3(0,1,0),kd)+vec3(yon.x,0.,yon.y)*.5);
  m+=sag*position.x*(.012+d*.0011)*(1.-t*.88);
  vT=t; vD=length(uKam-m); vR=iK.x; vG=yol;
  vC=iK.y<.55?vec3(.30,.50,.13):iK.y<.88?vec3(.46,.58,.17):vec3(.66,.62,.30); vC*=.8+.4*iK.x;
  gl_Position=projectionMatrix*viewMatrix*vec4(m,1.);
}`;
export const cimF = `
varying float vT,vD,vR,vG; varying vec3 vC; ${ORTAK}
void main(){ vec3 c=vC*mix(mix(.62,.24,vG),1.12,vT); c=c*uIsik; c+=vec3(.22,.50,.46)*uGece*vT*vT*(.16+.55*step(.90,vR)); gl_FragColor=vec4(sisle(c,vD),1.); }`;

export const yerV = `varying vec3 vW; void main(){vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
export const yerF = `
varying vec3 vW; ${ORTAK}${HARITA_GLSL}
void main(){
  vec2 p=vW.xz; float n=fbm(p*1.7), n2=gur(p*9.); vec2 h=har(p); float yol=smoothstep(1.5,.5,h.x);
  vec3 c=mix(vec3(.12,.23,.06),vec3(.24,.40,.11),n)*(.75+.5*n2);
  c=mix(c,mix(vec3(.30,.42,.15),vec3(.40,.47,.20),n)*(.8+.35*n2),yol);
  float d=length(uKam-vW), r=length(p);
  float uzak=smoothstep(45.,120.,r); vec2 q=floor(p*1.3); float s=hash(q); 
  vec3 cicek=.5+.5*cos(6.283*(vec3(.95,.62,.72)+gur(p*.045)*.9+s*.25)); cicek=mix(cicek,vec3(.95,.35,.5),.45);
  c=mix(c,cicek*(.55+.5*s)*mix(1.,.5,uGece),uzak*step(.35,s)*.8);
  
  c=c*uIsik; c+=vec3(.9,.35,.7)*dalga(p)*.22*(.4+uGece);
  gl_FragColor=vec4(sisle(c,d),1.);
}`;

export const gokV = `varying vec3 vD; void main(){vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww;}`;
export const GOK_GLSL = `
uniform vec3 uUst,uOrta,uUfuk,uGunYon,uAyYon,uGunRenk; uniform float uGunduz; uniform vec4 uKay;uniform vec3 uKayB;
vec3 gokRenk(vec3 d){float y=max(d.y,0.); vec3 c=mix(uUfuk,uOrta,smoothstep(0.,.24,y)); c=mix(c,uUst,smoothstep(.16,.75,y));
  float g=max(dot(d,uGunYon),0.); c+=uGunRenk*(pow(g,7.)*.22+pow(g,60.)*.35+smoothstep(.9988,.9993,g)*1.1); return c;}
float ay(vec3 d){return max(dot(d,uAyYon),0.);}`;
export const gokF = `
varying vec3 vD; ${ORTAK}${GOK_GLSL}
void main(){
  vec3 d=normalize(vD); vec3 c=gokRenk(d);
  if(d.y>.01){ vec2 q=d.xz/(d.y+.16); float f=fbm(q*1.15+uZaman*.006); float b=smoothstep(.50,.82,f)*smoothstep(.01,.2,d.y);
    vec3 br=mix(uUfuk*1.02,vec3(1.),uGunduz*.85); c=mix(c,br*(.86+.22*f),b*mix(.12,.75,max(uGunduz,.35*(1.-uGece)))); }
  if(uGece>.01){
    for(int k=0;k<2;k++){ float o=k==0?95.:190.; vec3 p=d*o; vec3 i=floor(p); float h=hash(i.xy+i.z*7.31); 
      if(h>(k==0?.985:.978)){ vec3 z=i+.5+.6*(vec3(hash(i.yz),hash(i.zx),hash(i.xy))-.5); float r=length(p-z); float t=.6+.4*sin(uZaman*(1.+h*3.)+h*900.);
        c+=vec3(1.,.96,.88)*smoothstep(.34,.0,r)*t*uGece*(k==0?1.1:.6)*smoothstep(.0,.15,d.y); } }
    float sy=exp(-pow(dot(d,normalize(vec3(.6,.35,-.7)))*3.2,2.))*fbm(d.xz*4.+d.y*3.); c+=vec3(.22,.20,.36)*sy*uGece*.55*smoothstep(.02,.4,d.y);
    float m=ay(d); float disk=smoothstep(.99895,.99915,m); vec2 lk=d.xy*46.; float leke=.84+.2*fbm(lk);
    c=mix(c,vec3(.93,.91,.85)*leke,disk*smoothstep(.1,.5,uGece)); c+=vec3(.55,.62,.85)*(pow(m,420.)*.42+pow(m,40.)*.13)*uGece;
    float kt=uZaman-uKay.w; if(kt<1.6&&kt>0.){ vec3 a=normalize(uKay.xyz+uKayB*kt*.5), b2=normalize(uKay.xyz+uKayB*max(0.,kt*.5-.24)); vec3 ab=b2-a; float u=clamp(dot(d-a,ab)/max(dot(ab,ab),1e-5),0.,1.); float r=length(d-a-ab*u); c+=vec3(1.,.95,.85)*exp(-r*r*mix(9e4,4e5,u))*(1.-u)*smoothstep(1.6,.9,kt)*1.8; }
  }
  gl_FragColor=vec4(c,1.);
}`;
export const suF = `
varying vec3 vW; ${ORTAK}${GOK_GLSL}
void main(){
  vec3 v=normalize(vW-uKam); vec2 p=vW.xz; float t=uZaman;
  vec2 n=vec2(gur(p*2.2+t*.35)-gur(p*2.2+vec2(.12,0.)+t*.35),gur(p*2.2-t*.3)-gur(p*2.2+vec2(0.,.12)-t*.3))*.55+vec2(sin(p.x*3.+t*1.3),cos(p.y*3.4-t))*.012;
  float r=dalga(p); n+=normalize(p-uDalga.xy+.001)*r*.2;
  vec3 y=normalize(vec3(n.x,1.,n.y)); vec3 rf=reflect(v,y); rf.y=abs(rf.y);
  float fr=.12+.88*pow(1.-max(dot(-v,y),0.),3.); vec3 dip=mix(vec3(.05,.17,.16),vec3(.02,.05,.13),uGece);
  vec3 c=mix(dip*uIsik*1.4,gokRenk(rf),fr*.85); 
  c+=vec3(1.,.98,.9)*pow(max(dot(rf,uAyYon),0.),180.)*uGece*1.3+uGunRenk*pow(max(dot(rf,uGunYon),0.),160.)*.8;
  vec2 g=floor(p*5.); float h=hash(g); c+=uGece*vec3(.5,.9,1.)*step(.965,h)*(.5+.5*sin(t*2.+h*99.))*smoothstep(.5,.0,length(fract(p*5.)-.5))*.55;
  gl_FragColor=vec4(sisle(c,length(uKam-vW)),1.);
}`;
export const govdeV = `attribute vec3 color; varying vec3 vC,vW,vN; void main(){vC=color;vW=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
export const govdeF = `varying vec3 vC,vW,vN; ${ORTAK}
void main(){ float n=fbm(vec2(atan(vN.z,vN.x)*5.,vW.y*1.3)*vec2(2.,1.)); vec3 c=vC*(.55+.8*n)*(.72+.28*dot(normalize(vN),vec3(.4,.8,.4))); 
  c*=uIsik; c+=vec3(1.,.45,.7)*uGece*.05; gl_FragColor=vec4(sisle(c,length(uKam-vW)),1.); }`;

// Yumuşak ışık noktaları (ateş böcekleri, fenerler, yazı)
export const bocekV = `
attribute vec4 iR; uniform float uOlcek; varying float vA; varying vec3 vC; ${ORTAK}${YUKSEKLIK_GLSL}
void main(){
  vec3 kutu=vec3(46.,7.,46.); float t=uZaman*.35; vec3 p=iR.xyz*kutu+vec3(sin(t*(1.+iR.w)+iR.x*40.)*1.6,sin(t*1.7+iR.y*50.)*.6,cos(t*(1.2+iR.z)+iR.z*30.)*1.6);
  p.xz=mod(p.xz-uKam.xz,kutu.xz)-kutu.xz*.5+uKam.xz; float yy=pow(fract(iR.y),2.1)*7.+.35+sin(t*2.+iR.w*20.)*.2; p.y=yukseklik(p.xz)+yy;
  vec2 d=uDokun.xy-p.xz; float l=length(d); p.xz+=d*smoothstep(5.,1.,l)*uDokun.z*.75; 
  float yan=pow(.5+.5*sin(uZaman*(.8+iR.w*1.6)+iR.x*60.),1.6);
  vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float dz=-mv.z;
  float gun=(1.-uGece)*step(.78,iR.w)*.17;
  vA=(uGece*(.4+1.1*yan)+gun)*smoothstep(.5,1.5,dz)*smoothstep(23.,17.,length(p.xz-uKam.xz));
  vC=mix(vec3(1.,.93,.62),iR.w>.66?vec3(1.,.72,.9):iR.w>.33?vec3(.8,1.,.78):vec3(1.,.95,.75),uGece);
  gl_PointSize=clamp(uOlcek*(.12+.15*iR.w)/dz,2.,uOlcek*.045);
}`;
export const noktaF = `varying float vA; varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=exp(-r*r*5.5)*.75+smoothstep(.36,.12,r)*.9; a*=smoothstep(1.,.75,r); gl_FragColor=vec4(vC*a*vA,1.);}`;
export const yaziV = `
attribute vec4 iR; attribute vec4 iH; uniform float uOlcek,uBas,uBit; uniform vec3 uMerkez; varying float vA; varying vec3 vC; ${ORTAK}
void main(){
  float t=uZaman*.4; vec3 w=uMerkez+vec3((iR.x-.5)*34.,(iR.y-.62)*8.5,(iR.z-.5)*22.)+vec3(sin(t+iR.w*30.),sin(t*1.4+iR.x*20.)*.7,cos(t*.9+iR.z*30.))*1.5;
  float g=smoothstep(0.,1.,(uZaman-uBas-iH.w*2.6-iR.w*.9)/1.7), k=smoothstep(0.,1.,(uZaman-uBit-iR.w*1.6)/2.2);
  float f=g*(1.-k); vec3 h=iH.xyz+vec3(sin(uZaman*2.+iR.x*50.),cos(uZaman*1.7+iR.y*50.),0.)*.018;
  float u=f*(1.-f)*4.; vec3 p=mix(w,h,f)+vec3(sin(f*7.+iR.x*9.),cos(f*6.+iR.y*9.),sin(f*5.))*u*1.1;
  vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float dz=max(-mv.z,.1);
  float yan=.55+.45*sin(uZaman*(2.+iR.w*4.)+iR.x*70.); float var=smoothstep(0.,1.2,uZaman-uBas+.8)*(1.-smoothstep(1.2,3.4,uZaman-uBit));
  vA=uGece*var*mix(yan*.7,.72+.5*yan,f)*step(.5,-mv.z); vC=iR.w>.93?vec3(1.,.7,.86):vec3(1.,.95,.72); if(iH.w<0.)vC=vec3(1.,.62,.82);
  gl_PointSize=clamp(uOlcek*mix(.11,.066+.045*iR.w,f)/dz,1.5,uOlcek*.03);
}`;
export const fenerV = `attribute vec4 iR; uniform float uOlcek; varying float vA; varying vec3 vC; ${ORTAK}
void main(){ vec4 mv=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; vA=uGece*(.8+.3*sin(uZaman*1.5+iR.w*40.)); vC=iR.rgb; gl_PointSize=clamp(uOlcek*.2/max(-mv.z,.1),1.5,uOlcek*.05); }`;

export const kelebekV = `
attribute vec4 iR; varying vec2 vUv; varying float vD,vS; ${ORTAK}${YUKSEKLIK_GLSL}
vec3 yol(float t){ return vec3(sin(t*.31+iR.x*40.)*5.+sin(t*.83+iR.y*20.)*1.6,1.15+iR.z*.9+sin(t*1.3+iR.w*30.)*.4,cos(t*.27+iR.z*40.)*5.+cos(t*.77+iR.w*20.)*1.6); }
void main(){
  float t=uZaman*(.7+.4*iR.w)+iR.y*100.; vec3 o=yol(t), y=yol(t+.12)-o; vec2 a=iR.xz*40.; vec2 m=mod(a-uKam.xz,40.)-20.+uKam.xz;
  vec3 c=vec3(m.x+o.x,yukseklik(m+o.xz)+o.y,m.y+o.z); vec3 on=normalize(vec3(y.x,y.y*.4,y.z)); vec3 sag=normalize(cross(on,vec3(0,1,0))), ust=cross(sag,on);
  float ka=sin(uZaman*(11.+6.*iR.w)+iR.x*50.)*.95+.35, x=position.x; float b=.17+.08*iR.w;
  vec3 p=c+(sag*x*cos(ka)+ust*abs(x)*sin(ka)+on*position.y)*b+ust*sin(uZaman*13.+iR.x*50.)*.015;
  float h=iR.w>.5?45.:44.; vUv=(vec2(mod(h,8.),0.)+vec2(x*.5+.5,position.y*.5+.5))/vec2(8.,6.); vD=length(uKam-p); vS=iR.w; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
export const kelebekF = `uniform sampler2D tGun,tGec,tMas; varying vec2 vUv; varying float vD,vS; ${ORTAK}
void main(){ if(texture2D(tMas,vUv).r<.5)discard; vec3 g=texture2D(tGun,vUv).rgb; vec3 r=vS<.25?vec3(1.05,.72,.4):vS<.5?vec3(.72,.9,1.1):vS<.75?vec3(1.05,1.,.8):vec3(1.1,.75,.9); vec3 c=mix(g*r*uIsik*1.1,texture2D(tGec,vUv).rgb*1.25,uGece); gl_FragColor=vec4(sisle(c,vD),1.); }`;

// Uçuşan taç yaprakları: iB başlangıç+zaman, iV hız+ömür
export const tacV = `
attribute vec4 iB; attribute vec4 iV; attribute vec4 iC; varying vec2 vQ; varying vec3 vC; varying float vA,vD; ${ORTAK}
void main(){
  float t=uZaman-iB.w, o=iV.w; float u=t/o; vQ=uv; vC=iC.rgb; vec3 p=iB.xyz; 
  if(iC.a>.5){ p+=iV.xyz*(1.-exp(-t*1.8))/1.8; p.y-=.38*t*t*exp(-t*.35); p.x+=sin(t*2.2+iB.x*9.)*.12*t; }
  else { float q=fract(uZaman/o+iB.w); u=q; p+=vec3(q*2.4+sin(uZaman*1.1+iB.w*50.)*.5,-q*iV.y,sin(uZaman*.8+iB.w*70.)*.6+q*iV.z); t=uZaman+iB.w*50.; }
  float a=t*(2.+iB.w*0.)+iB.x*9., b=t*1.7+iB.z*7.; vec3 s=vec3(cos(a),sin(a)*.6,sin(a)*.8), y=normalize(vec3(sin(b)*.7,cos(b),.5)); vec2 q2=(uv-.5)*(iC.a>.5?.085:.075);
  vA=(u<0.||u>1.)?0.:1.; p+=(s*q2.x+y*q2.y)*vA*smoothstep(0.,.05,u)*smoothstep(1.,.85,u); vD=length(uKam-p);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
export const tacF = `varying vec2 vQ; varying vec3 vC; varying float vA,vD; ${ORTAK}
void main(){ vec2 p=vQ*2.-1.; float r=length(p*vec2(1.35-.35*p.y,1.)); if(r>.95||vA<.5)discard; vec3 c=vC*(.72+.35*vQ.y); gl_FragColor=vec4(sisle(mix(c*uIsik,c*1.25,uGece),vD),1.); }`;

export const dilekV = `attribute vec4 iR; varying vec2 vQ; varying float vA; ${ORTAK}
void main(){ float t=uZaman-iR.w; vQ=uv; vec3 p=iR.xyz+vec3(sin(t*.4+iR.x)*.5+t*.12,.4+t*.55+t*t*.006,-t*.10+cos(t*.33)*.4); vA=t<0.||iR.w<-50.?0.:smoothstep(0.,1.,t)*smoothstep(75.,55.,t);
  vec3 k=normalize(uKam-p), s=normalize(cross(vec3(0,1,0),k)); p+=(s*(uv.x-.5)+vec3(0,1,0)*(uv.y-.5)*1.25)*.95*step(.001,vA); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
export const dilekF = `varying vec2 vQ; varying float vA; ${ORTAK}
void main(){ vec2 p=vQ*2.-1.; float en=.40+.16*smoothstep(-.6,.35,p.y)-.30*smoothstep(.25,.72,p.y); float g=smoothstep(en,en-.05,abs(p.x))*smoothstep(-.62,-.58,p.y)*smoothstep(.70,.6,p.y);
  float al=exp(-dot(p-vec2(0.,-.45),p-vec2(0.,-.45))*3.2); vec3 c=mix(vec3(1.,.36,.10),vec3(1.,.86,.48),al)*(.85+.55*al)*(1.-.18*smoothstep(.7,1.,abs(sin(p.x*9.)))); 
  float ha=exp(-dot(p,p)*3.4)*.28*smoothstep(1.,.6,length(p)); gl_FragColor=vec4((c*g*1.15+vec3(1.,.5,.2)*ha)*vA*mix(.75,1.,uGece),g*vA*.9); }`;

export const ekranV = `varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const kucultF = `uniform sampler2D tK; uniform vec2 uP; uniform float uEsik; varying vec2 vUv;
vec3 o(vec2 d){vec3 c=min(texture2D(tK,vUv+d*uP).rgb,vec3(3.)); if(uEsik>0.){float m=max(c.r,max(c.g,c.b)); c*=smoothstep(uEsik,uEsik+.55,m);} return c;}
void main(){ gl_FragColor=vec4((o(vec2(0.))*4.+o(vec2(-1.,-1.))+o(vec2(1.,-1.))+o(vec2(-1.,1.))+o(vec2(1.,1.)))/8.,1.); }`;
export const buyutF = `uniform sampler2D tK; uniform vec2 uP; varying vec2 vUv; vec3 o(float x,float y){return texture2D(tK,vUv+vec2(x,y)*uP).rgb;}
void main(){ gl_FragColor=vec4((o(-2.,0.)+o(2.,0.)+o(0.,-2.)+o(0.,2.)+2.*(o(-1.,1.)+o(1.,1.)+o(-1.,-1.)+o(1.,-1.)))/12.,1.); }`;
export const sonF = `uniform sampler2D tK,tB; uniform float uGuc,uZaman,uGece; varying vec2 vUv;
void main(){ vec3 c=texture2D(tK,vUv).rgb+texture2D(tB,vUv).rgb*uGuc; c=mix(c,1.-exp(-c*1.35),.28); vec2 q=vUv-.5; c*=1.-dot(q,q)*mix(.22,.7,uGece);
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.09); c+=(fract(sin(dot(vUv*917.+uZaman,vec2(12.9898,78.233)))*43758.5453)-.5)*.012; gl_FragColor=vec4(c,1.); }`;
