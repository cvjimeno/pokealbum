/* Papel holo de la vista grande. Una carta de verdad está casi toda apagada: cada estrella, trazo o trozo de hielo refleja la luz en un ángulo distinto,
   así que solo se encienden unos pocos a la vez y van cambiando al moverla. Aquí cada pieza tiene su ángulo (al azar, pero fijo) y se dibuja solo la luz,
   que se suma a la ilustración: la tinta oscura sigue oscura. Referencias: los escaneos de cartas holo antiguas y las descripciones de Bulbapedia («Holofoil»). */
const HEAD = `precision highp float;varying vec2 v;uniform vec2 T;uniform vec4 W;uniform vec3 M;
/* M: borde también holo, atenuar el texto, foto fija (para sacar las texturas de la carpeta) */
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 p){return ns(p)*.6+ns(p*2.1+7.)*.28+ns(p*4.3+3.)*.12;}
vec3 hue(float t){return mix(vec3(1.),.5+.5*cos(6.2832*(t+vec3(0.,.33,.67))),.72);}
/* cuánto refleja una pieza: r.x, su ángulo; r.y, hacia dónde mira. w: lo estrecho que es el destello */
float lit(vec3 r,float w){float a=r.y*6.2832,x=fract(r.x+dot(T,vec2(cos(a),sin(a)))*(.45+.5*r.z))-.5;return mix(exp(-x*x/(w*w)),.35+.65*r.z,M.z);}
/* zonas por donde cae la luz: manchas grandes que se desplazan */
float zone(vec2 q){return mix(smoothstep(.42,.72,fb(q*2.3+T*vec2(1.1,-.9)+4.)),1.,M.z);}
float band(float x,float w){return exp(-x*x/(w*w));}
`;
const PAT = {
  // destellos finos de cuatro puntas, muy pocos a la vez, y jirones horizontales de color
  estrellas: `vec3 foil(vec2 q){vec3 c=vec3(0.);
for(int k=0;k<2;k++){float s=k==0?6.:11.;vec2 g=q*s+float(k)*17.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 id=floor(g)+vec2(i,j);vec3 r=h3(id);if(r.z<.35)continue;vec3 u=h3(id+91.);vec2 d=(g-id-.2-.6*u.xy)/(.35+.65*u.z);
float e=exp(-dot(d,d)*60.)+exp(-abs(d.x)*38.-abs(d.y)*5.5)+exp(-abs(d.y)*38.-abs(d.x)*5.5);c+=e*lit(r,.1)*mix(vec3(1.),hue(r.x*3.+T.x),.6)*1.3;}}
float st=smoothstep(.55,.85,ns(vec2(q.x*9.,q.y*70.)))*smoothstep(.4,.75,ns(q*vec2(5.,16.)+3.));vec3 r=h3(floor(q*vec2(5.,9.)));
return c+st*zone(q*1.3)*hue(fb(q*2.)*2.+T.x*.8+T.y*.5)*.5;}`,
  // polvo de puntos y algún disco con grano
  cosmos: `vec3 foil(vec2 q){vec3 c=vec3(0.);
for(int k=0;k<3;k++){float s=k==0?6.:k==1?20.:46.;vec2 g=q*s+float(k)*31.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 id=floor(g)+vec2(i,j);vec3 r=h3(id),u=h3(id+57.);if(r.z<(k==0?.62:.45))continue;vec2 d=g-id-.2-.6*u.xy;float R=(k==0?.12+.3*u.z:.1+.24*u.z*u.z),l=length(d),m=smoothstep(R,R*.82,l);
if(k==0)m*=.35+.65*step(.45,h1(floor(q*150.)));c+=m*lit(r,k==0?.13:.11)*mix(vec3(1.),hue(r.x*2.+l*1.5+T.y),k==0?.85:.6)*(k==0?.75:1.);}}
return c*(.35+.9*zone(q*1.2))+zone(q)*hue(q.x+q.y+T.x)*.05;}`,
  // trazos horizontales finos: cada hebra se enciende por tramos
  tinsel: `vec3 foil(vec2 q){float y=q.y*95.,id=floor(y);float o=h1(vec2(id,3.));vec2 c=vec2(floor(q.x*(5.+6.*o)+o*9.),id);vec3 r=h3(c);float x=fract(q.x*(5.+6.*o)+o*9.),f=fract(y);
float s=smoothstep(0.,.3,f)*smoothstep(1.,.7,f)*smoothstep(0.,.12,x)*smoothstep(1.,.88,x);return s*lit(r,.13)*(.2+zone(q*vec2(.7,1.2)))*hue(q.x*.9+r.x*.35+T.x*.9)*.95;}`,
  // brillo liso en diagonal: una o dos franjas de luz de ancho desigual, y el resto apagado
  diagonal: `vec3 foil(vec2 q){float d=q.x*.72+q.y*.69,n=(fb(q*1.6)-.5)*.35,p=d+n+T.x*.75+T.y*.45;float a=band(fract(p*.62+.1)-.5,.1),b=band(fract(p*.62+.38)-.5,.03);
float g=.75+.25*h1(floor(q*260.));vec3 c=(a*hue(p*2.2)*.72+b*vec3(.6))*g;return mix(c,vec3(.7),M.z)*(.55+.6*fb(q*3.+T));}`,
  horizontal: `vec3 foil(vec2 q){float n=(fb(q*vec2(2.2,1.))-.5)*.4,p=q.x+n+T.x*.95+T.y*.2;float a=band(fract(p*.6+.12)-.5,.08),b=band(fract(p*.6+.42)-.5,.028);
float g=.75+.25*h1(floor(q*260.));vec3 c=(a*hue(p*2.)*.6+b*vec3(.5))*g;return mix(c,vec3(.7),M.z)*(.5+.65*fb(q*3.+T));}`,
  // ondas de agua: cada cresta mira a un lado
  agua: `vec3 foil(vec2 q){vec2 w=q+.09*vec2(fb(q*4.),fb(q*4.+20.));vec2 g=w*vec2(8.,11.),n=floor(g),f=fract(g);float a=9.,b=9.;vec2 id;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(i,j);vec2 d=o+h3(n+o).xy-f;float l=length(d);if(l<a){b=a;a=l;id=n+o;}else if(l<b)b=l;}
float e=b-a,s=exp(-e*e*130.)+.3*exp(-e*14.);float t=fb(q*3.+9.);vec3 r=vec3(t*2.4+h1(id)*.3,t*.8,.6);return s*lit(r,.14)*(.4+zone(q))*hue(t*2.+T.x)*1.1;}`,
  // líneas verticales finas: la luz las recorre de arriba abajo
  lineas: `vec3 foil(vec2 q){float x=q.x*120.,id=floor(x),f=fract(x);vec3 r=h3(vec2(id,5.));float w=ns(vec2(q.x*5.,1.))*.5,y=q.y*.75+w+(r.x-.5)*.35+T.y*.85+T.x*.4;
float s=smoothstep(0.,.3,f)*smoothstep(1.,.7,f)*(.3+.7*r.z);float a=band(fract(y*.8+.3)-.5,.1)+.5*band(fract(y*.8+.72)-.5,.035);a=mix(a,.8,M.z);return s*a*(.35+.8*zone(q*vec2(1.6,.8)))*hue(y*1.4+q.x*.6)*1.05;}`,
  // hielo roto: esquirlas planas, cada una con su ángulo
  hielo: `vec3 foil(vec2 q){vec2 g=q*7.,n=floor(g),f=fract(g);float a=9.,b=9.;vec2 id,D;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(i,j);vec2 d=o+h3(n+o).xy-f;float l=abs(d.x*.8+d.y*.6)+abs(d.y*.8-d.x*.6)*.8;if(l<a){b=a;a=l;id=n+o;D=d;}else if(l<b)b=l;}
vec3 r=h3(id+13.);float e=b-a,s=lit(r,.12);vec3 k=h3(id+77.);float gr=.45+.55*smoothstep(-.6,.6,dot(D,normalize(k.xy-.5)));return s*gr*hue(k.z+dot(D,k.xy)*.4+T.x*.5)*.72*smoothstep(0.,.05,e)+exp(-e*e*900.)*(.1+.5*zone(q))*vec3(.6);}`,
  // cuadraditos sueltos
  confeti: `vec3 foil(vec2 q){vec2 g=q*34.;vec2 id=floor(g),f=fract(g)-.5;vec3 r=h3(id);float s=step(max(abs(f.x),abs(f.y)),.3+.16*r.z)*step(.25,h1(id+9.));return s*lit(r,.085)*(.45+.7*zone(q))*hue(r.x*3.+T.x)*.95;}`,
};
// relieve: surcos finos como una huella dactilar. Se encienden los que miran hacia la luz
const ETCH = `float H(vec2 q){return fb(q*1.7+2.)*1.6+.12*q.x;}
vec4 etch(vec2 q){float h=H(q);vec2 g=vec2(H(q+vec2(.004,0.))-h,H(q+vec2(0.,.004))-h)/.004;float a=atan(g.y,g.x)/6.2832,l=mix(.3,1.,smoothstep(.2,.85,.5+.5*sin(h*560.)))*(.8+.2*h1(floor(q*300.)));
float x=fract(a*2.+h*.9+dot(T,vec2(.6,.45)))-.5;return vec4(l*mix(exp(-x*x/.018),.8,M.z),a,h,exp(-x*x/.03));}
float dust(vec2 q,float n){vec2 g=q*n,id=floor(g),f=fract(g)-.5;vec3 r=h3(id);return smoothstep(.45,.1,length(f))*step(.78,r.z)*lit(r,.05);}`;
PAT.relieve = ETCH + `vec3 foil(vec2 q){vec4 e=etch(q);return e.x*(.25+.7*zone(q))*hue(e.z*1.6+e.y+T.x*.6)*.75;}`;
PAT.purpurina = ETCH + `vec3 foil(vec2 q){vec4 e=etch(q);return e.x*(.2+.6*zone(q))*hue(e.z*1.6+e.y+T.x*.6)*.62+dust(q,130.)*(.1+zone(q+3.))*mix(vec3(1.),hue(h1(floor(q*130.))),.75);}`;
PAT.arco = ETCH + `vec3 foil(vec2 q){vec4 e=etch(q);float p=q.x*.7+q.y*.7+T.x*.7+T.y*.5;return e.x*(.25+.75*zone(q))*hue(p*1.3)*.85+e.w*zone(q)*hue(p*1.3)*.16;}`;
PAT.oro = ETCH + `vec3 foil(vec2 q){vec4 e=etch(q);vec3 o=mix(vec3(1.,.62,.18),vec3(1.,.93,.66),e.w);return e.x*(.2+.8*zone(q))*o*.72+dust(q,90.)*zone(q+3.)*vec3(1.,.95,.75);}`;
const TAIL = `
float box(vec2 p,vec4 w){vec2 a=smoothstep(w.xy-.003,w.xy+.003,p)*smoothstep(w.zw+.003,w.zw-.003,p);return a.x*a.y;}
void main(){vec2 p=v,q=vec2(p.x,p.y*1.395);float in_=box(p,W),k=in_;
/* en la ventana, el Pokémon va sobre tinta opaca y brilla mucho menos que el fondo: no se sabe su silueta, así que se baja el centro */
if(W.w<.9){vec2 c=(p-vec2((W.x+W.z)*.5,mix(W.y,W.w,.56)))/((W.zw-W.xy)*vec2(.33,.42));k*=mix(1.,.38,exp(-dot(c,c)*dot(c,c))*(1.-M.z));}
if(M.x>.5)k=max(k,1.-box(p,vec4(.045,.034,.955,.966)));
if(M.y>.5)k*=mix(1.,.5,smoothstep(.5,.62,p.y));
gl_FragColor=vec4(min(foil(q)*k,vec3(.86)),1.);}`;

/* un solo lienzo WebGL para todas; cada carta copia el suyo */
let gl, cv; const progs = {};
function setup() {
  if (gl !== undefined) return gl;
  cv = document.createElement("canvas"); gl = cv.getContext("webgl", { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: "low-power" });
  if (!gl || gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision < 20) return gl = null;
  cv.addEventListener("webglcontextlost", () => { gl = null; shots.clear() });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return gl;
}
function prog(k) {
  if (k in progs) return progs[k];
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, "attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}"], [gl.FRAGMENT_SHADER, HEAD + PAT[k] + TAIL]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn("holo", k, gl.getShaderInfoLog(o)) }
  gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p);
  return progs[k] = gl.getProgramParameter(p, gl.LINK_STATUS) ? { p, T: gl.getUniformLocation(p, "T"), W: gl.getUniformLocation(p, "W"), M: gl.getUniformLocation(p, "M") } : null;
}
export function draw(ctx, foil, tx, ty, fixed = 0) {
  if (!setup()) return false; const g = prog(foil.k); if (!g) return false;
  const { width: w, height: h } = ctx.canvas; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
  gl.viewport(0, 0, w, h); gl.useProgram(g.p); gl.uniform2f(g.T, tx, ty); gl.uniform4fv(g.W, foil.win || [-1, -1, 2, 2]); gl.uniform3f(g.M, foil.border ? 1 : 0, foil.text ? 1 : 0, fixed); gl.drawArrays(gl.TRIANGLES, 0, 3);
  ctx.drawImage(cv, 0, 0); return true;
}
const still = matchMedia("(prefers-reduced-motion:reduce)"), shots = new Map(); let raf = 0, last = 0;
/* enciende el brillo de una carta: pone el lienzo dentro de `box` y lo mueve con el dedo o el ratón (--mx y --my) y, si nadie la toca, con un balanceo lento */
export function shine(box, foil) {
  const old = shots.get(box); if (!foil || !setup() || !prog(foil.k)) { old?.c.remove(); shots.delete(box); box.classList.remove("gl"); return }
  let c = box.querySelector("canvas.foil"); if (!c) { c = document.createElement("canvas"); c.className = "foil"; box.querySelector("img")?.after(c) }
  shots.set(box, { c, x: c.getContext("2d", { alpha: false }), foil, tx: old?.tx ?? 0, ty: old?.ty ?? 0, t0: old?.t0 ?? performance.now(), key: "" }); box.classList.add("gl");
  if (!raf) raf = requestAnimationFrame(tick);
}
function tick(now) {
  raf = 0; let any = false; const dt = Math.min(50, now - last); last = now;
  for (const [box, s] of shots) {
    if (!box.isConnected || !s.c.isConnected) { shots.delete(box); continue }
    any = true; const w = box.offsetWidth; if (!w || document.hidden || !box.checkVisibility?.() && box.checkVisibility || box.classList.contains("miss")) continue;
    const r = box.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue;
    const live = box.classList.contains("live"), pc = n => parseFloat(box.style.getPropertyValue(n)) / 50 - 1 || 0, t = (now - s.t0) / 1000;
    const gx = live ? pc("--mx") * .9 : still.matches ? .2 : Math.sin(t * .42) * .5 + Math.sin(t * .17) * .2, gy = live ? pc("--my") * .9 : still.matches ? .1 : Math.cos(t * .31) * .4;
    const e = 1 - Math.exp(-dt / (live ? 90 : 420)); s.tx += (gx - s.tx) * e; s.ty += (gy - s.ty) * e;
    const W = Math.round(w * Math.min(devicePixelRatio || 1, 2)), H = Math.round(W * 1.395), key = [W, s.foil.k, s.tx.toFixed(4), s.ty.toFixed(4)].join(); if (key === s.key) continue;
    if (s.c.width !== W) { s.c.width = W; s.c.height = H } s.key = key; draw(s.x, s.foil, s.tx, s.ty);
  }
  if (any) raf = requestAnimationFrame(tick);
}
