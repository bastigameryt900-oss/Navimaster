// Los programas de la tarjeta gráfica. Todo en metros; z es hacia arriba y la piscina queda al norte (+y).

const COMUN = /* glsl */ `
uniform vec3 uOjo,uSol;
uniform float uTarde,uLuces,uT,uNivel,uAlza,uLogo;
float azar(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ruido(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(azar(i),azar(i+vec2(1,0)),f.x),mix(azar(i+vec2(0,1)),azar(i+vec2(1,1)),f.x),f.y);}
float nube(vec2 p){return ruido(p)*.5+ruido(p*2.03+7.)*.3+ruido(p*4.1+3.)*.2;}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 cielo(vec3 d){
  float z=clamp(d.z,0.,1.);
  vec3 dia=mix(vec3(.80,.93,1.),vec3(.16,.47,.90),pow(z,.55));
  vec3 tar=mix(vec3(1.,.50,.26),mix(vec3(.62,.28,.42),vec3(.09,.10,.30),smoothstep(.15,.8,z)),smoothstep(0.,.28,z));
  return mix(dia,tar,uTarde);
}
vec3 colorSol(){return mix(vec3(1.,.95,.86),vec3(1.,.52,.24),uTarde);}
vec3 revela(vec3 c){c*=.95;vec3 x=max(c-.72,0.);c=min(c,vec3(.72))+.28*(1.-exp(-x/.28));return pow(c,vec3(.4545));}
`;

// Los degradados del logo: cinco piezas, cinco paradas cada una.
const TONOS = /* glsl */ `
uniform vec4 uEje[5];
uniform vec3 uTono[25];
vec3 tono(int k,vec2 p){vec4 e=uEje[k];vec2 d=e.zw-e.xy;float t=clamp(dot(p-e.xy,d)/dot(d,d),0.,1.)*4.;int i=int(min(floor(t),3.));return lin(mix(uTono[k*5+i],uTono[k*5+i+1],t-float(i)));}
`;

const PIEZAS = /* glsl */ `
uniform vec4 uPieza[7];
uniform vec3 uCentro[7];
vec3 poner(vec3 w,int g){w.z*=uAlza;vec4 q=uPieza[g];return (w-uCentro[g])*q.w+uCentro[g]+q.xyz;}
`;

// Las ondas de la piscina: un rectángulo de 17,8 × 14,4 m.
const ONDAS = /* glsl */ `
uniform sampler2D uOnda;
uniform float uHayOnda;
const vec4 CAJA=vec4(-10.9,1.6,17.8,14.4);
vec2 enOnda(vec2 p){return (p-CAJA.xy)/CAJA.zw;}
vec2 pendiente(vec2 p){
  vec2 g=vec2(0.);float a=.011,an=.6;
  p+=.35*sin(p.yx*.62+uT*vec2(.31,.27));
  for(int i=0;i<5;i++){vec2 d=vec2(cos(an),sin(an));float k=1.7*pow(1.72,float(i));float f=dot(p,d)*k+uT*sqrt(k)*1.25;g+=d*k*a*cos(f+sin(f*.37));a*=.52;an+=2.13;}
  if(uHayOnda>.5){vec2 u=enOnda(p),e=vec2(1./256.,1./208.);
    g+=vec2(texture(uOnda,u+vec2(e.x,0.)).r-texture(uOnda,u-vec2(e.x,0.)).r,texture(uOnda,u+vec2(0.,e.y)).r-texture(uOnda,u-vec2(0.,e.y)).r)/.139;}
  return g;
}
`;

export const COSA_V = /* glsl */ `${COMUN}${PIEZAS}
layout(location=0) in vec3 aPos;layout(location=1) in vec2 aQue;layout(location=2) in vec3 aNormal;layout(location=3) in vec2 aUv;layout(location=4) in vec4 aColor;
uniform vec4 uCaja;uniform mat4 uVP,uModelo;
out vec3 vP,vN,vW,vC;out vec2 vUv;flat out float vTipo,vGrupo;
void main(){
  vec3 p=aPos*uCaja.w+uCaja.xyz;
  int g=int(aQue.x+.5);
  vec3 w=(uModelo*vec4(p,1.)).xyz,n=mat3(uModelo)*aNormal;
  if(g<6){w=poner(w,g);n.xy*=uAlza;}
  vP=p;vW=w;vN=n;vC=aColor.rgb;vUv=aUv;vTipo=aQue.y;vGrupo=aQue.x;
  gl_Position=uVP*vec4(w,1.);
}`;

export const COSA_F = /* glsl */ `${COMUN}${TONOS}
in vec3 vP,vN,vW,vC;in vec2 vUv;flat in float vTipo,vGrupo;
uniform sampler2D uLuzDia,uLuzTarde,uLuzLuces,uCaustica;
uniform vec3 uTope;      // cuánta luz vale el blanco en cada lámina: día, tarde, luces
uniform vec4 uPoza;      // pintura, suciedad, algas, fuerza del brillo del fondo
uniform float uLibre;
uniform vec4 uCorte;     // por dónde se abre el filtro: dirección, hasta dónde, encendido
uniform vec4 uBulto;     // lo que flota y da sombra en el fondo: x, y, radio, fuerza
uniform float uRef,uAparece;
out vec4 o;
float px;
float junta(vec2 q,vec2 t,float w,out vec2 id){q/=t;q.x+=mod(floor(q.y),2.)*.5;id=floor(q);vec2 r=fract(q),d=min(r,1.-r)*t;return (1.-smoothstep(w*.5-px*.5,w*.5+px,min(d.x,d.y)))*min(1.,w*1.6/px);}
mat2 gira(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
float hexa(vec2 p,out vec2 id){const vec2 s=vec2(1.,1.7320508);vec4 c=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 h=vec4(p-c.xy*s,p-(c.zw+.5)*s);h=dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,c.xy):vec4(h.zw,c.zw+.5);id=h.zw;vec2 a=abs(h.xy);return .5-max(dot(a,s*.5),a.x);}
void main(){
  #ifdef SUMERGIDO
  if(vW.z>uNivel+.04)discard;
  #endif
  #ifdef ESPEJO
  if(vW.z<uNivel+.01)discard;
  #endif
  if(uCorte.w>.01&&dot(vP.xy-vec2(9.55,-.55),uCorte.xy)>mix(.72,uCorte.z,uCorte.w))discard;
  vec3 V=normalize(uOjo-vW),n=normalize(vN);
  bool reves=dot(n,V)<0.;if(reves)n=-n;
  px=max(length(dFdx(vP)),length(dFdy(vP)));
  vec3 L,a=texture(uLuzDia,vUv).rgb;
  float sol;
  if(vGrupo>5.5||uLibre>.5){ // Lo que se mueve: la luz depende de cómo está girado.
    float ao=uLibre>.5?1.:a.g*a.g*uTope.x,s=max(dot(n,uSol),0.);
    sol=s*smoothstep(.25,.75,ao);
    L=mix(mix(vec3(.56,.58,.62),vec3(.74,.88,1.),n.z*.5+.5)*.80*ao+vec3(1.,.95,.86)*sol*.95,
          mix(vec3(.52,.30,.30),vec3(.34,.34,.62),n.z*.5+.5)*.62*ao+vec3(1.,.50,.24)*sol*1.25,uTarde)+uLuces*ao*vec3(.16,.14,.11);
  }else{
    vec3 t=texture(uLuzTarde,vUv).rgb,l=texture(uLuzLuces,vUv).rgb;
    L=mix(a*a*uTope.x,t*t*uTope.y,uTarde);sol=smoothstep(.45,1.,dot(L,vec3(.4,.4,.2)));
    L+=l*l*uTope.z*uLuces;
  }
  if(reves&&uCorte.w>.01)L=vec3(.34,.40,.48)*(.7+.3*n.z);
  if(uCorte.w<-.5)L=vec3(.92,.90,.86)*(.72+.34*max(dot(n,uSol),0.)+.12*n.z);
  if(int(vTipo+.5)==4)L=max(L,mix(vec3(.20,.25,.28),vec3(.10,.08,.12),uTarde));
  vec3 c=lin(vC),emite=vec3(0.);
  float f0=.03,pule=.25,chispa=0.,plano=1.-uLogo;
  int t=int(vTipo+.5);vec2 id;
  vec2 xy=vP.xy;
  if(t==1){ // piedra clara
    vec2 q=gira(.41)*xy;float j=junta(q,vec2(1.3,.65),.022,id)*plano;
    c*=mix(1.,.93+.11*azar(id)+.05*(nube(q*3.)-.5),plano);c=mix(c,c*vec3(.66,.62,.56),j);
  }else if(t==2){ // greda
    c=tono(3,xy);float e=hexa(xy*1.55,id);c*=mix(1.,.90+.2*azar(id+3.),plano);c=mix(c,c*.58,(1.-smoothstep(.022,.022+px*1.55,e))*plano*min(1.,.05/px));
  }else if(t==3){ // adoquín
    c=tono(4,xy);vec2 q=gira(.98)*xy;float j=junta(q,vec2(.62,.31),.026,id)*plano;c*=mix(1.,.84+.34*azar(id),plano);c=mix(c,c*.5,j);
  }else if(t==4){ // la piscina por dentro
    float n1=nube(xy*1.1+vP.z*.7),n2=nube(xy*3.7+vP.z*2.+9.);
    vec3 pintada=vec3(.30,.70,.76),gastada=mix(vec3(.50,.58,.56),vec3(.30,.55,.60),smoothstep(.45,.6,n1))*(.82+.3*n2);
    float y=mix(17.2,1.2,uPoza.x)+(n2-.5)*.9+sin(xy.x*2.6)*.22,lista=smoothstep(y-.05,y+.05,xy.y);
    c=mix(gastada,pintada,lista);
    vec3 musgo=mix(vec3(.10,.16,.02),vec3(.22,.28,.05),n2);
    c=mix(c,musgo,uPoza.y*(1.-lista)*smoothstep(.74,.30,n1+clamp(vP.z+1.2,0.,1.2)*.42));
    if(abs(n.z)<.5&&vP.z>-.30&&vP.z<.065){ // la guarda de mosaicos
      float s=dot(xy,normalize(vec2(-n.y,n.x)+1e-4));vec2 m=vec2(s,vP.z+.30)/.12;id=floor(m);vec2 r=fract(m);float e=min(min(r.x,1.-r.x),min(r.y,1.-r.y));
      vec3 b=mix(vec3(.004,.085,.55),vec3(.03,.50,.86),azar(id+5.));c=mix(c,mix(b,vec3(.75),(1.-smoothstep(.03,.03+px*9.,e))*min(1.,.02/px)),lista*.92);f0=.05;pule=.9;
    }
  }else if(t==5)c=tono(1,xy)*mix(1.,.62,plano);
  else if(t==6){c=tono(2,xy);float r=abs(fract(dot(xy,vec2(.55,.835))*1.7)-.5);c*=1.-.22*plano*(1.-smoothstep(.0,.05+px*1.7,r))*min(1.,.05/px);f0=.05;pule=.55;}
  else if(t==7){vec2 q=vP.xy;float p=q.y*6.2;id=vec2(floor(p),floor(q.x*.45+azar(vec2(floor(p),3.))*4.));float e=abs(fract(p)-.5);c*=.80+.30*azar(id)+.16*(nube(vec2(q.x*2.,p*3.))-.5);c=mix(c,c*.45,smoothstep(.5-px*6.,.5,e+.03)*min(1.,.03/px));}
  else if(t==8){ // vidrios: de noche se ve la casa encendida
    f0=.09;pule=1.;c*=.6;
    emite=uLuces*(1.-uLogo)*vec3(1.,.62,.27)*(.62+.5*smoothstep(2.6,.4,vP.z)+.25*ruido(vP.xy*1.3+vP.z))*1.15;
  }else if(t==9){f0=.55;pule=.85;}
  else if(t==10){f0=.045;pule=.92;}
  else if(t==11)emite=(vGrupo>.5&&vGrupo<1.5?vec3(.70,1.,.98)*2.6:vec3(1.,.74,.36)*2.)*uLuces;
  else if(t==12)c*=mix(1.,.80+.34*ruido(xy*19.)+.14*ruido(xy*47.),plano);
  #ifdef SUMERGIDO
  float h=max(uNivel-vW.z,0.);
  vec2 q=(vW.xy+uSol.xy/uSol.z*h*.7)*.135;q+=.035*sin(q.yx*11.+uT*vec2(.9,.7));
  float ca=texture(uCaustica,q+uT*vec2(.012,.008)).r+texture(uCaustica,q.yx*1.21+.37-uT*vec2(.010,.013)).r;
  ca=ca*ca*.55;
  float limpia=1.-uPoza.z*.92;
  L*=1.+(ca*1.15-.10)*(sol*.9+.1)*uPoza.w*limpia*smoothstep(0.,.5,h);
  L+=uLuces*vec3(.10,.30,.32)*ca*limpia;
  vec2 b=vW.xy+uSol.xy/uSol.z*h-uBulto.xy;L*=1.-uBulto.w*.55*(1.-smoothstep(.24,.46,abs(length(b)-uBulto.z)))*sol;
  L*=exp(-mix(vec3(.24,.045,.03),vec3(1.5,.62,1.9),uPoza.z)*h);
  #endif
  if(uLogo>0.){vec3 b=vec3(1.);if(t==2||t==3||t==5||(t==6&&vP.z>2.8))b=c;else if(t==8&&vP.z>3.)b=vec3(.0015,.007,.033);c=mix(c,b,uLogo);}
  c*=mix(L,vec3(1.),uLogo);
  pule*=plano;if(t==9&&uLogo>.5)t=0;
  vec3 R=reflect(-V,n);
  float fr=f0+(1.-f0)*pow(1.-max(dot(n,V),0.),5.);
  float cubre=clamp(dot(L,vec3(.33))*1.5,0.,1.);
  vec3 refleja=cielo(vec3(R.xy,abs(R.z)+.04))*cubre;
  if(t==9)c=mix(c*.55,refleja*lin(vC)*1.25,.55)+refleja*fr*.3;
  else c+=refleja*fr*pule*plano;
  c+=colorSol()*pow(max(dot(R,uSol),0.),mix(40.,420.,pule))*pule*pule*sol*(1.-uTarde*.3)*mix(.4,5.,pule)*plano;
  c+=emite;
  #ifdef SUMERGIDO
  o=vec4(c,distance(uOjo,vW)-uRef);
  #else
  o=velar(vec4(revela(c),1.));
  #endif
  if(uAparece<1.&&azar(floor(gl_FragCoord.xy))>uAparece)discard;
}`;

export const AGUA_V = /* glsl */ `${COMUN}${PIEZAS}
layout(location=0) in vec2 aPos;
uniform mat4 uVP;
out vec3 vW;out vec2 vP;
void main(){vP=aPos;vW=poner(vec3(aPos,uNivel),1);gl_Position=uVP*vec4(vW,1.);}`;

// El color del agua según lo que la luz alcanza a caminar por dentro.
const DENTRO = /* glsl */ `
uniform sampler2D uHondo,uEspejo;
uniform vec2 uPantalla;
uniform float uRef,uHayEspejo;
uniform vec4 uPoza;
vec3 traga(vec3 c,float m){
  vec3 k=mix(vec3(.30,.040,.028),vec3(1.9,.85,2.4),uPoza.z),T=exp(-k*m);
  vec3 dia=mix(vec3(.006,.25,.34),vec3(.085,.20,.012),uPoza.z),tar=mix(vec3(.012,.12,.22),vec3(.05,.08,.01),uPoza.z);
  vec3 s=mix(dia,tar,uTarde)+uLuces*mix(vec3(.02,.20,.24),vec3(.03,.07,.0),uPoza.z);
  return c*T+s*(1.-T);
}
`;

export const AGUA_F = /* glsl */ `${COMUN}${TONOS}${ONDAS}${DENTRO}
in vec3 vW;in vec2 vP;
uniform sampler2D uMasc;
out vec4 o;
void main(){
  vec2 g=pendiente(vP);
  vec3 n=normalize(vec3(-g,1.)),V=normalize(uOjo-vW);
  float lejos=distance(uOjo,vW),cerca=texture(uMasc,enOnda(vP)).g;
  vec2 uv=gl_FragCoord.xy/uPantalla,corre=-g*vec2(.5,.42)*min(1.,18./lejos)*.34;
  vec4 f=texture(uHondo,uv+corre);
  float m=f.a+uRef-lejos;
  if(m<.02){f=texture(uHondo,uv);m=max(f.a+uRef-lejos,0.);}
  vec3 c=traga(f.rgb,m*1.05);
  // La espuma verde de una piscina abandonada.
  float nata=smoothstep(.52,.75,nube(vP*.9+uT*.03)+.25*(1.-cerca))*uPoza.z;
  c=mix(c,mix(vec3(.16,.30,.02),vec3(.30,.42,.06),ruido(vP*9.))*mix(1.,.42,uTarde),nata*.62);
  vec3 R=reflect(-V,n);R.z=abs(R.z);
  float fr=.02+.98*pow(1.-max(dot(n,V),0.),5.);
  vec3 r=cielo(R);
  if(uHayEspejo>.5){vec4 e=texture(uEspejo,vec2(uv.x,uv.y)-g*vec2(.30,.55)*min(1.,14./lejos)*.5);r=mix(r,e.rgb,e.a);}
  c=mix(c,r,fr*mix(1.,.45,nata));
  // Los destellos del sol.
  vec3 R2=reflect(-V,normalize(vec3(-g*1.7,1.)));
  c+=colorSol()*(pow(max(dot(R2,uSol),0.),900.)*9.+pow(max(dot(R,uSol),0.),90.)*.35)*(1.-nata);
  c=mix(c,c*1.18+.05,smoothstep(.05,.0,1.-cerca>.5?cerca:1.)*.5);
  c=mix(c,tono(0,vP),uLogo);
  o=velar(vec4(revela(c),1.));
}`;

export const COSTADO_V = /* glsl */ `${COMUN}${PIEZAS}
layout(location=0) in vec4 aPos;layout(location=1) in vec3 aLado; // x, y, fondo, arriba(0/1) · hacia afuera y metros recorridos por el borde
uniform mat4 uVP;uniform float uTapa;
out vec3 vW,vN;out float vZ,vS;
void main(){
  float alto=uTapa>0.?uTapa:uNivel,z=mix(min(aPos.z,alto),alto,aPos.w);
  vZ=z;vS=aLado.z;vN=vec3(aLado.xy,0.);vW=poner(vec3(aPos.xy,z),1);gl_Position=uVP*vec4(vW,1.);
}`;

export const COSTADO_F = /* glsl */ `${COMUN}${TONOS}${ONDAS}${DENTRO}
in vec3 vW,vN;in float vZ,vS;
out vec4 o;
void main(){
  vec3 n=normalize(vN),V=normalize(uOjo-vW);
  if(dot(n,V)<0.)discard;
  float lejos=distance(uOjo,vW);
  float s=vS;
  vec2 g=vec2(sin(s*2.1+uT*1.1)+sin(s*4.7-uT*1.7+vZ*3.),sin(vZ*5.+uT*1.3+s*1.7))*.012;
  vec2 uv=gl_FragCoord.xy/uPantalla;
  vec4 f=texture(uHondo,uv+g*min(1.,16./lejos));
  float m=f.a+uRef-lejos;
  if(m<.02){f=texture(uHondo,uv);m=f.a+uRef-lejos;}
  vec3 c=traga(f.rgb,max(m,0.));
  float h=uNivel-vZ;
  // La luz que entra por arriba y baja en cortinas.
  float rayos=pow(.5+.5*sin(s*3.1+sin(s*1.3+uT*.5)*2.+uT*.35),3.)*.5+pow(.5+.5*sin(s*7.3-uT*.6+sin(s*2.)*1.5),4.)*.35;
  c+=mix(vec3(.10,.34,.36),vec3(.10,.10,.12),uTarde)*rayos*exp(-h*1.25)*(1.-uPoza.z)*.55;
  float linea=smoothstep(.075,.0,abs(h-.035-.02*sin(s*3.+uT*2.)));
  c=mix(c,mix(vec3(.72,.97,1.),vec3(.95,.66,.5),uTarde)*mix(1.,.6,uPoza.z),linea*.62);
  vec3 R=reflect(-V,n);float fr=.03+.97*pow(1.-max(dot(n,V),0.),5.);
  c=mix(c,cielo(vec3(R.xy,abs(R.z)+.1)),fr*.55);
  c=mix(c,tono(0,vW.xy),uLogo);
  o=velar(vec4(revela(c),1.));
}`;

export const VIDRIO_F = /* glsl */ `${COMUN}
in vec3 vW,vN;in float vZ,vS;
out vec4 o;
void main(){
  vec3 n=normalize(vN),V=normalize(uOjo-vW);bool frente=dot(n,V)>0.;if(!frente)n=-n;
  vec3 R=reflect(-V,n);float fr=.04+.96*pow(1.-max(dot(n,V),0.),5.),canto=smoothstep(.16,.19,vZ);
  float raya=smoothstep(.93,1.,sin(vS*.9+vZ*1.6+1.))*.16;
  vec3 c=cielo(vec3(R.xy,abs(R.z)+.15))*1.1+raya;
  float a=(frente?.06+fr*.7+raya:.05+fr*.3)*(1.-uLogo);
  c=mix(c,mix(vec3(.66,.98,1.),vec3(.9,.7,.66),uTarde)*1.15,canto);a=mix(a,.82*(1.-uLogo),canto);
  o=velar(vec4(revela(c)*a,a));
}`;

// ---------- pantalla completa ----------
export const PLANA_V = /* glsl */ `
out vec2 v;
void main(){v=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(v*2.-1.,1.,1.);}`;

export const ONDA_F = /* glsl */ `
in vec2 v;uniform sampler2D uS,uMasc;uniform vec2 uPx;uniform vec4 uGota;
out vec4 o;
float alto(vec2 p,float yo){return texture(uMasc,p).r>.5?texture(uS,p).r:yo;}
void main(){
  vec2 s=texture(uS,v).rg;
  float a=(alto(v+vec2(uPx.x,0.),s.r)+alto(v-vec2(uPx.x,0.),s.r)+alto(v+vec2(0.,uPx.y),s.r)+alto(v-vec2(0.,uPx.y),s.r))*.25;
  s.g+=(a-s.r)*1.72;s.g*=.9935;s.r+=s.g;s.r*=.9985;
  float d=length((v-uGota.xy)*vec2(17.8,14.4))/uGota.z;
  if(d<1.)s.r+=uGota.w*(.5+.5*cos(d*3.14159));
  o=vec4(clamp(s,-.5,.5)*step(.5,texture(uMasc,v).r),0.,1.);
}`;

/** El fondo de la página: un degradado de tres colores, el sol y un poco de grano para que no se noten franjas. */
export const SOMBRA_V = /* glsl */ `${COMUN}${PIEZAS}
layout(location=0) in vec2 aPos;uniform mat4 uVP;out vec2 v;
void main(){v=aPos*.5+.5;vec3 w=vec3(aPos*vec2(19.,24.)+vec2(.9,-1.3),-3.36);w.z*=uAlza;w=(w-uCentro[0])*uPieza[0].w+uCentro[0]+uPieza[0].xyz;gl_Position=uVP*vec4(w,1.);}`;
export const SOMBRA_F = /* glsl */ `in vec2 v;uniform sampler2D uMasc;uniform vec4 uTinta;out vec4 o;
void main(){float a=texture(uMasc,v).r*uTinta.a;o=velar(vec4(uTinta.rgb*a,a));}`;

// ---------- lo verde ----------
export const PASTO_V = /* glsl */ `${COMUN}${TONOS}${PIEZAS}
layout(location=0) in vec3 iP;
uniform mat4 uVP;uniform vec3 uLuzX,uLuzY,uTope;uniform sampler2D uLuzDia,uLuzTarde,uLuzLuces,uSiega;
uniform vec4 uCajaHoja,uVerde; // largo, cuánto va cortado, hojas por mata, ancho
out vec3 vC;
void main(){
  int k=gl_VertexID%3,h=gl_VertexID/3;
  float s=iP.z,a=s*61.+float(h)*2.4;vec2 d=vec2(cos(a),sin(a));
  vec2 m=texture(uSiega,(iP.xy-uCajaHoja.xy)/uCajaHoja.zw).rg;
  float listo=smoothstep(-.004,.004,uVerde.y-m.r),r=fract(s*97.3);
  float alto=mix(mix(.13,.46,uVerde.x),.105,listo)*(.72+.55*r);
  vec3 p=vec3(iP.xy+d*.04,.1);
  vec2 v=vec2(sin(uT*1.6+iP.x*.9+iP.y*.5),cos(uT*1.3+iP.y*.8))*.10+.05*sin(uT*3.1+s*40.);
  vec2 cae=m.g>.5?vec2(.5,.86):vec2(-.5,-.86); // La cortadora deja el pasto peinado: por eso se ven las franjas.
  if(k<2)p.xy+=vec2(-d.y,d.x)*uVerde.w*(k==0?-1.:1.);else{p.z+=alto;p.xy+=(d*.42+v+cae*.55*listo)*alto;}
  vec2 uv=vec2(dot(uLuzX,vec3(iP.xy,1.)),dot(uLuzY,vec3(iP.xy,1.)));
  vec3 x=texture(uLuzDia,uv).rgb,y=texture(uLuzTarde,uv).rgb,z=texture(uLuzLuces,uv).rgb;
  vec3 L=mix(x*x*uTope.x,y*y*uTope.y,uTarde)+z*z*uTope.z*uLuces;
  float franja=mix(1.,m.g>.5?1.22:.86,listo);
  vec3 c=tono(1,iP.xy);c=mix(c*.42,c*1.18+vec3(.035,.05,.0),k==2?1.:.12)*mix(.82,1.2,r)*franja;
  c=mix(c,c*vec3(1.25,1.02,.55),uVerde.x*(1.-listo)*.55);
  vC=mix(c*L*1.05,tono(1,iP.xy),uLogo);
  gl_Position=uVP*vec4(poner(p,2),1.);
}`;
export const COLOR_F = /* glsl */ `${COMUN}in vec3 vC;out vec4 o;void main(){o=velar(vec4(revela(vC),1.));}`;

export const HOJA_V = /* glsl */ `${COMUN}${PIEZAS}
layout(location=0) in vec3 iP;layout(location=1) in vec3 iDir;layout(location=2) in vec3 iN;layout(location=3) in vec2 iTam;layout(location=4) in vec3 iC;layout(location=5) in vec2 iLuz;layout(location=6) in vec3 iDesp;layout(location=7) in vec2 iQue;
uniform mat4 uVP;
uniform vec4 uCrece;  // plantas, flores, poda, hojas en el agua
out vec3 vC;
const vec3 F[6]=vec3[6](vec3(0.,0.,0.),vec3(-1.,.48,.16),vec3(0.,1.,-.06),vec3(0.,0.,0.),vec3(0.,1.,-.06),vec3(1.,.48,.16));
void main(){
  int clase=int(iQue.x+.5);float nace=iQue.y;
  vec3 f=F[gl_VertexID],p=iP,N=normalize(iN),D=normalize(iDir),S=normalize(cross(D,N));
  float k;
  if(clase==1)k=smoothstep(nace*.8,nace*.8+.2,uCrece.y);
  else if(clase==2){k=uCrece.w;float a=nace*6.28+uT*.06;p.xy+=vec2(sin(uT*.21+nace*40.),cos(uT*.17+nace*23.))*.5;p.z=uNivel+.015+.01*sin(uT*1.3+nace*50.);D=vec3(cos(a),sin(a),0.);N=vec3(0.,0.,1.);S=cross(D,N);}
  else k=smoothstep(nace*.55,nace*.55+.45,uCrece.x);
  float suelta=1.-uCrece.z;
  p+=iDesp*suelta;
  if(k<.004){gl_Position=vec4(2.,2.,2.,1.);return;}
  float alto=max(p.z,0.);
  if(clase!=2){p+=vec3(sin(uT*1.1+p.x*.45+p.y*.3),cos(uT*.9+p.y*.5),0.)*.016*alto;D+=.10*vec3(sin(uT*2.3+nace*80.),cos(uT*1.9+nace*60.),sin(uT*1.7+nace*30.));}
  vec3 q=p+(S*f.x*iTam.y+D*f.y*iTam.x+N*f.z*iTam.y)*k*(1.+.25*suelta*step(.01,dot(iDesp,iDesp)));
  vec3 n=normalize(N+S*(gl_VertexID<3?-.45:.45));
  vec3 V=normalize(uOjo-q);
  float s=iLuz.x*(.35+.65*abs(dot(n,uSol))),atras=iLuz.x*pow(max(dot(-V,uSol),0.),3.)*.5;
  vec3 L=mix(vec3(.60,.74,.92)*.72*iLuz.y+vec3(1.,.94,.80)*(s*1.05+atras),vec3(.36,.32,.52)*.62*iLuz.y+vec3(1.,.50,.22)*(s*1.3+atras*1.6),uTarde)+uLuces*vec3(.16,.13,.07)*iLuz.y;
  vec3 c=iC*(.86+.28*f.y);
  vC=c*L;
  if(clase<2)q=poner(vec3(q.xy,q.z),clase==1?2:2);
  gl_Position=uVP*vec4(q,1.);
}`;

/** Formas lisas con su color: troncos, limones, marcadores. */
export const FORMA_V = /* glsl */ `${COMUN}${PIEZAS}
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNormal;layout(location=2) in vec4 aColor;
uniform mat4 uVP,uModelo;uniform float uCreceForma,uSuelta;out vec3 vC,vN,vW;
void main(){vec3 w=(uModelo*vec4(aPos,1.)).xyz;if(uSuelta<.5){w.z*=uCreceForma;w=poner(w,2);}vW=w;vN=mat3(uModelo)*aNormal;vC=aColor.rgb*mix(.45,1.,aColor.a);gl_Position=uVP*vec4(w,1.);}`;
export const FORMA_F = /* glsl */ `${COMUN}in vec3 vC,vN,vW;uniform float uPule;out vec4 o;
void main(){vec3 n=normalize(vN),V=normalize(uOjo-vW);float s=max(dot(n,uSol),0.);
  vec3 L=mix(mix(vec3(.50,.52,.55),vec3(.70,.86,1.),n.z*.5+.5)*.78+vec3(1.,.95,.86)*s,mix(vec3(.50,.30,.30),vec3(.34,.34,.62),n.z*.5+.5)*.6+vec3(1.,.5,.24)*s*1.25,uTarde)+uLuces*.12;
  vec3 R=reflect(-V,n);float fr=.04+.96*pow(1.-max(dot(n,V),0.),5.);
  float pule=uPule*smoothstep(.45,.8,max(vC.r,vC.g));
  vec3 c=lin(vC)*L+pule*(cielo(vec3(R.xy,abs(R.z)))*fr+colorSol()*pow(max(dot(R,uSol),0.),300.)*4.);o=velar(vec4(revela(c),1.));}`;

// ---------- gotas ----------
export const GOTA_V = /* glsl */ `${COMUN}${PIEZAS}
uniform mat4 uVP;uniform vec3 uDesde[3];uniform vec2 uPantalla;uniform vec4 uChorro; // cuánta agua, clase, y lo que abre el lente a lo ancho y a lo alto
out vec2 v;out float vA;
float az(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){
  int i=gl_InstanceID,e=i%3;float n=float(i),r=az(n),r2=az(n+71.);
  vec2 q=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.);
  vec3 p,vel;float t,vida;
  if(uChorro.y<.5){ // Aspersores: un abanico que gira.
    t=fract(uT*.62+r);vida=t;
    float a=uT*.8*(e==1?-1.:1.)+float(e)*2.1+float(int(r2*3.))*2.094-t*.35;
    vel=vec3(cos(a),sin(a),0.)*(2.5+1.1*r2)+vec3(0.,0.,3.3+.7*r2);
    p=uDesde[e]+vel*t*1.05;p.z-=5.1*t*t*1.05*1.05*.62;vel.z-=7.*t;
  }else{ // Arena de cuarzo que cae al filtro.
    t=fract(uT*1.1+r);vida=t;p=vec3(9.55,-.55,2.9)+vec3((r2-.5)*.16,(az(n+9.)-.5)*.16,0.);p.z-=t*1.95;vel=vec3(0.,0.,-1.);
  }
  vec4 c=uVP*vec4(poner(p,uChorro.y<.5?2:3),1.);
  float k=max(uChorro.y<.5?.034+.03*r2:.016,c.w*1.5/(uChorro.w*uPantalla.y*.5));
  c.xy+=q*vec2(k,k*(uChorro.y<.5?1.5:1.))*uChorro.zw;
  if(az(n+5.)>uChorro.x)c=vec4(2.,2.,2.,1.);
  gl_Position=c;v=q;vA=smoothstep(0.,.08,vida)*(1.-smoothstep(.86,1.,vida));
}`;
export const GOTA_F = /* glsl */ `${COMUN}in vec2 v;in float vA;uniform vec4 uChorro;out vec4 o;
void main(){float d=dot(v,v);if(d>1.)discard;float a=vA*(1.-d*d)*(uChorro.y<.5?.92:1.);vec3 c=uChorro.y<.5?mix(vec3(.90,.98,1.),vec3(1.,.72,.50),uTarde):vec3(.93,.84,.66);o=velar(vec4(c*a,a));}`;

// ---------- el relieve ----------
// El logo de verdad, pegado en el letrero y en la camioneta.
export const PEGA_V = /* glsl */ `${COMUN}${PIEZAS}
layout(location=0) in vec2 aPos;uniform mat4 uVP;uniform vec3 uBase,uAncho,uAlto;uniform float uGrupo;out vec2 v;out vec3 vW;
void main(){v=aPos*.5+.5;vW=poner(uBase+uAncho*aPos.x+uAlto*aPos.y,int(uGrupo));gl_Position=uVP*vec4(vW,1.);}`;
export const PEGA_F = /* glsl */ `${COMUN}in vec2 v;in vec3 vW;uniform sampler2D uLamina;uniform vec3 uAncho,uAlto;out vec4 o;
void main(){
  vec4 c=texture(uLamina,vec2(v.x,1.-v.y));if(c.a<.02)discard;
  vec3 n=normalize(cross(uAncho,uAlto)),V=normalize(uOjo-vW);if(dot(n,V)<0.)discard;
  float s=max(dot(n,uSol),0.);vec3 L=mix(vec3(.74,.78,.84)+s*.5,vec3(.62,.44,.46)+vec3(1.,.5,.24)*s*.8,uTarde)+uLuces*.18;
  o=velar(vec4(revela(lin(c.rgb)*L)*c.a,c.a));
}`;

// ---------- el mapa: el relieve real de la zona, como maqueta ----------
// uMapa: ancho, alto, subida y cuánto ha aparecido · uCorre: dónde queda la maqueta respecto del patio
const MAPA = /* glsl */ `
uniform sampler2D uAlturas;uniform vec4 uMapa;uniform vec3 uCorre;
const vec2 ESQ=vec2(.22,.30);
float sube(vec2 u){float d=distance(u,vec2(.47,.42));return smoothstep(d*.9,d*.9+.35,uMapa.w);}
float altura(vec2 u){float h=textureLod(uAlturas,vec2(clamp(u.x,.002,.998)/3.,u.y),0.).r;return h*h;}
`;
export const RELIEVE_V = /* glsl */ `${COMUN}${MAPA}
layout(location=0) in vec3 aPos;uniform mat4 uVP; // de 0 a 1, y 1 si es el pie del canto
out vec2 v;out float vH,vCanto;out vec3 vW;
void main(){
  vec2 q=aPos.xy*2.-1.,a=abs(q);float r=max(a.x,a.y);
  // Las esquinas del cuadrado se recogen hasta quedar redondas.
  vec2 d=max(a/max(r,1e-4)-(1.-ESQ),0.)/ESQ;float l=length(d);q*=mix(1.,1.-(max(l,1.)-1.)*.245,pow(r,6.));
  v=q*.5+.5;float h=altura(v),k=sube(v);vH=h;vCanto=aPos.z;
  float z=h*uMapa.z*k;z=mix(z,-uMapa.z*.34,aPos.z);
  vW=vec3((v.x-.5)*uMapa.x,(.5-v.y)*uMapa.y,z-uMapa.z*1.6*(1.-smoothstep(0.,.5,uMapa.w)))+uCorre;gl_Position=uVP*vec4(vW,1.);}`;
export const RELIEVE_F = /* glsl */ `${COMUN}${MAPA}in vec2 v;in float vH,vCanto;in vec3 vW;
uniform vec4 uPines[3],uPie; // x, y del pueblo en la maqueta, tamaño y si está elegido · sombra del patio
uniform vec3 uColor[3];out vec4 o;
void main(){
  if(vCanto>.002){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));float s=max(dot(n,uSol),0.);o=vec4(revela(mix(vec3(.72,.79,.88)+s*.42,vec3(.62,.44,.46)+vec3(1.,.5,.24)*s*.5,uTarde)*(1.-.18*vCanto)),1.);o=velar(o);return;}
  float rio=texture(uAlturas,vec2(clamp(v.x,.002,.998)/3.+2./3.,v.y)).r,luz=texture(uAlturas,vec2(clamp(v.x,.002,.998)/3.+1./3.,v.y)).r;
  float h=vH*1900.;
  vec3 c=mix(vec3(.50,.76,.20),vec3(.13,.50,.13),smoothstep(40.,420.,h));c=mix(c,vec3(.55,.60,.42),smoothstep(500.,1100.,h));c=mix(c,vec3(.95,.95,.92),smoothstep(1100.,1700.,h));
  float f=h/80.,w=fwidth(f);c*=1.-.16*(1.-smoothstep(0.,1.6,abs(fract(f-.5)-.5)/max(w,1e-4)))*(1.-smoothstep(.25,.6,w));
  vec3 L=mix(vec3(1.18,1.16,1.10)*luz*1.28,vec3(1.3,.78,.62)*luz,uTarde);c*=L;
  float ola=.5+.5*sin(rio*26.-uT*1.4+nube(v*30.)*3.);
  vec3 a=mix(vec3(.01,.33,.70),vec3(.10,.68,.86),smoothstep(.55,.98,rio)*(.75+.25*ola));
  c=mix(c,a*mix(1.,.6,uTarde),smoothstep(.45,.75,rio));
  // Los tres pueblos: ondas de agua que salen de cada uno.
  for(int i=0;i<3;i++){float d=distance(vW.xy,uPines[i].xy+uCorre.xy)/uPines[i].z,k=uPines[i].w;
    float an=fract(uT*.33+float(i)*.37),e=fwidth(d)*1.4;
    c=mix(c,vec3(1.),(1.-smoothstep(0.,e,abs(d-an)-.035))*(1.-an)*mix(.55,.95,k));
    c=mix(c,vec3(1.),1.-smoothstep(.27,.27+e,d));c=mix(c,uColor[i],1.-smoothstep(.19,.19+e,d));}
  float s=length((vW.xy-uPie.xy)/uPie.z);c*=1.-uPie.w*(1.-smoothstep(.25,1.,s));
  o=velar(vec4(revela(c),1.));
}`;
// Una sombra suave bajo la maqueta.
export const ALFOMBRA_V = /* glsl */ `${COMUN}layout(location=0) in vec2 aPos;uniform mat4 uVP;uniform vec4 uMapa;uniform vec3 uCorre;out vec2 v;
void main(){v=aPos*1.5;gl_Position=uVP*vec4(vec3(v*uMapa.xy*.5,-uMapa.z*1.1)+uCorre,1.);}`;
export const ALFOMBRA_F = /* glsl */ `in vec2 v;uniform vec4 uTinta,uMapa;out vec4 o;
void main(){vec2 d=abs(v)-vec2(.72);float l=length(max(d,0.))+min(max(d.x,d.y),0.);float a=(1.-smoothstep(-.12,.62,l))*uTinta.a*smoothstep(.2,1.,uMapa.w);o=velar(vec4(uTinta.rgb*a,a));}`;
