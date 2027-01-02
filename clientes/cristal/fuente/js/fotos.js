// Las fotos reales con profundidad: se mueven apenas con el mouse y una llega sobre la otra como si subiera el agua.
import { entre, motor, suave } from "./gl.js";

const V = `out vec2 v;void main(){v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.)*.5+.5;gl_Position=vec4(v*2.-1.,0.,1.);}`;
const F = `in vec2 v;out vec4 o;
uniform sampler2D uA,uAz,uB,uBz;uniform vec4 uCA,uCB; // recorte de cada foto: escala y corrida
uniform vec2 uMira;uniform vec3 uPaso; // cuánto va, modo (0 sube el agua, 1 comparar, 2 sola), borde izquierdo ondulado
uniform float uT,uAsp;
vec3 foto(sampler2D f,sampler2D z,vec4 c,vec2 p){vec2 u=p*c.xy+c.zw;float d=texture(z,u).r;u+=uMira*(d-.45);d=texture(z,u).r;return texture(f,clamp(p*c.xy+c.zw+uMira*(d-.45),.002,.998)).rgb;}
float hondura(sampler2D z,vec4 c,vec2 p){return texture(z,p*c.xy+c.zw).r;}
void main(){
  vec2 p=vec2(v.x,1.-v.y);float al=1.;vec3 c;
  if(uPaso.y<.5){
    float z=hondura(uBz,uCB,p),onda=.012*sin(p.x*7.+uT*1.7)+.007*sin(p.x*17.-uT*2.3);
    float h=(1.-p.y)+onda+(.5-z)*.30,n=mix(-.28,1.30,uPaso.x),d=n-h,cerca=smoothstep(.16,0.,abs(d))*step(.001,uPaso.x)*step(uPaso.x,.999);
    vec2 q=p+vec2(sin(p.y*34.+uT*5.),cos(p.x*26.+uT*4.))*.011*cerca;
    c=mix(foto(uA,uAz,uCA,q),foto(uB,uBz,uCB,q),smoothstep(-.004,.004,d));
    c=mix(c,vec3(.55,.94,1.),smoothstep(.16,0.,d)*step(0.,d)*.34*cerca);c+=vec3(.9,1.,1.)*smoothstep(.011,0.,abs(d))*.75*cerca;
  }else if(uPaso.y<1.5){
    float x=uPaso.x+.0085*sin(p.y*11.+uT*1.6)+.005*sin(p.y*23.-uT*2.1),d=p.x-x,e=.0022;
    vec2 q=p+vec2(0.,sin(p.y*40.+uT*4.)*.006*smoothstep(.05,0.,abs(d)));
    c=mix(foto(uA,uAz,uCA,q),foto(uB,uBz,uCB,q),smoothstep(-e,e,d));c=mix(c,vec3(1.),smoothstep(.0062,.0042,abs(d)));
  }else c=foto(uA,uAz,uCA,p);
  if(uPaso.z>0.){float x=(p.x*uAsp),b=.052+.030*sin(p.y*5.2+uT*.55)+.014*sin(p.y*12.-uT*.9),e=fwidth(x)*1.2;al=smoothstep(b-e,b+e,x);c=mix(vec3(1.),c,smoothstep(b+.010,b+.010+e,x));}
  o=vec4(c*al,al);
}`;

const trae = (src) => new Promise((si, no) => { const i = new Image(); i.decoding = "async"; i.onload = () => si(i); i.onerror = no; i.src = src; });

/** Un lienzo que muestra fotos con profundidad. `lista`: [{ src, z }] · `dame(t)` dice qué par va y cuánto. */
export function marcoFotos(lienzo, { borde = 0, fuerza = 0.03 } = {}) {
  const gl = lienzo.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  const k = motor(gl), P = k.programa(V, F), malla = k.malla([]), fotos = new Map();
  const pide = (src, z) => { let f = fotos.get(src); if (!f) { f = { lista: false }; fotos.set(src, f); Promise.all([trae(src), trae(z)]).then(([a, b]) => { f.t = k.textura(a, { fino: 2 }); f.z = k.textura(b, { mapas: false }); f.asp = a.naturalWidth / a.naturalHeight; f.lista = true; }).catch(() => {}); } return f; };
  const mira = [0, 0], va = [0, 0];
  if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", (e) => { va[0] = (e.clientX / innerWidth - 0.5) * 2; va[1] = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
  return {
    pide,
    /** a, b: fotos · paso: 0 a 1 · modo: 0 agua, 1 comparar, 2 una sola */
    pinta(a, b, paso, modo, t) {
      const A = pide(...a), B = b ? pide(...b) : A; if (!A.lista || !B.lista) return false;
      const r = lienzo.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.max(2, Math.round(r.width * d)), h = Math.max(2, Math.round(r.height * d));
      if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
      mira[0] += (va[0] - mira[0]) * 0.07; mira[1] += (va[1] - mira[1]) * 0.07;
      const asp = w / h, baja = entre((r.top + r.height / 2) / innerHeight - 0.5, -0.7, 0.7);
      const corta = (f) => { const z = 1.07, s = f.asp > asp ? [asp / f.asp / z, 1 / z] : [1 / z, f.asp / asp / z]; return [s[0], s[1], (1 - s[0]) / 2, (1 - s[1]) / 2]; };
      k.sobre(null, w, h); k.con("DEPTH_TEST", false); k.con("BLEND", false); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      k.usar(P, { uA: A.t, uAz: A.z, uB: B.t, uBz: B.z, uCA: corta(A), uCB: corta(B), uMira: [mira[0] * fuerza, mira[1] * fuerza * 0.6 - baja * fuerza * 1.1], uPaso: [modo === 0 ? suave(0, 1, paso) : paso, modo, borde], uT: t, uAsp: asp });
      k.dibujar(malla, 3);
      return true;
    },
  };
}
