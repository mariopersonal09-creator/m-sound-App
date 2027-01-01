import { mechonesDe } from "./stage-plot-cabello.ts";
import { redondearCaja } from "./stage-plot-acordeon.ts";
import { BOCA, marcoDeCabeza, modelarCabeza, tenderMelena, tallaDeCabeza, type MallaCabeza } from "./stage-plot-cabeza.ts";
import type { Pieza } from "./stage-plot-equipo.ts";
import { cruz, escalar, producto, restar, sumar, unidad, type Vector } from "./stage-plot-espacio.ts";
import { recortarManga, refinarContorno, unirMangas } from "./stage-plot-humano.ts";
import { abrirAro, centroAro, detallarMalla, tonoBase, relieveNudillo, sombraEntreDedos, type VolumenMano } from "./stage-plot-malla.ts";
import { normalDeCara } from "./stage-plot-orden.ts";
import { cabelloImpreso, hiloEntorchado, panelDeCara, rostroImpreso, pecheraImpresa as PECHERA, tejidoMicrofono, texturaDeMaterial, texturaDePiel, texturaDeTapa, type Impreso } from "./stage-plot-gl-texturas.ts";
import { frenteCamisa } from "./stage-plot-vestuario.ts";
import { tocadoDe } from "./stage-plot-tocado.ts";
import { vestirMusico } from "./stage-plot-ropa.ts";
import { armarFigura } from "./stage-plot-figura.ts";
import { ACABADO, type Fisico } from "./stage-plot-gl-acabado.ts";

// De las piezas del montaje a triángulos con normales suaves, acabado físico y
// coordenadas de textura. No usa la tarjeta gráfica: se puede probar en Node.

export { ACABADO };
export type { Fisico };
export interface Grupo { textura?: Impreso; inicio: number; cuenta: number }
export interface Malla {
  posicion: Float32Array;
  normal: Float32Array;
  color: Uint8Array;
  /** u, v y adelanto hacia la cámara en metros (capas de los ojos, trastes, incrustaciones). */
  uv: Float32Array;
  /** Rugosidad, metal, acabado y opacidad de la textura. */
  material: Uint8Array;
  indices: Uint32Array;
  grupos: Grupo[];
  min: Vector;
  max: Vector;
  /** Puntos extremos de la silueta en 26 direcciones, para ubicar los rótulos. */
  extremos: Vector[];
}

type Rgb = readonly number[];
type Par = readonly [number, number];

const aRgb = (color: string): Rgb => { const n = parseInt(color.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const CUBO = "0,3,2,1;4,5,6,7;0,1,5,4;1,2,6,5;2,3,7,6;3,0,4,7";
const direcciones: Vector[] = [];
for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) direcciones.push(unidad([x, y, z]));

const enBytes = (v: readonly number[]) => { const b = new Uint8Array(v.length); for (let i = 0; i < b.length; i++) b[i] = Math.max(0, Math.min(255, Math.round(v[i]))); return b; };

export class Constructor {
  private posicion: number[] = [];
  private normales: number[] = [];
  private color: number[] = [];
  private uv: number[] = [];
  private material: number[] = [];
  private grupos = new Map<string, { textura?: Impreso; indices: number[] }>();

  /** Polígono convexo con una normal por vértice. */
  poligono(v: readonly Vector[], n: readonly Vector[], colores: readonly Rgb[], f: Fisico, impreso?: { textura: Impreso; uv: readonly Par[] }, adelanto = 0) {
    const base = this.posicion.length / 3;
    for (let i = 0; i < v.length; i++) {
      const c = colores[i] ?? colores[0], t = impreso?.uv[i];
      this.posicion.push(v[i][0], v[i][1], v[i][2]);
      this.normales.push(n[i][0], n[i][1], n[i][2]);
      this.color.push(c[0], c[1], c[2], 255);
      this.uv.push(t?.[0] ?? 0, t?.[1] ?? 0, adelanto);
      this.material.push(f.rugosidad * 255, f.metal * 255, f.tipo * 16, impreso ? 255 : 0);
    }
    const clave = impreso?.textura.clave ?? "";
    let grupo = this.grupos.get(clave);
    if (!grupo) this.grupos.set(clave, grupo = { textura: impreso?.textura, indices: [] });
    for (let i = 2; i < v.length; i++) grupo.indices.push(base, base + i - 1, base + i);
  }

  /** Superficie continua: los vértices se comparten y solo las caras eligen textura. */
  superficie(v: readonly Vector[], n: readonly Vector[], colores: readonly Rgb[], uv: readonly Par[], f: Fisico, caras: { textura?: Impreso; indices: number[] }[]) {
    for (const { textura, indices } of caras) {
      if (!indices.length) continue;
      const clave = textura?.clave ?? "", puestos = new Map<number, number>();
      let grupo = this.grupos.get(clave);
      if (!grupo) this.grupos.set(clave, grupo = { textura, indices: [] });
      for (const i of indices) {
        let k = puestos.get(i);
        if (k === undefined) {
          puestos.set(i, k = this.posicion.length / 3);
          this.posicion.push(v[i][0], v[i][1], v[i][2]);
          this.normales.push(n[i][0], n[i][1], n[i][2]);
          this.color.push(colores[i][0], colores[i][1], colores[i][2], 255);
          this.uv.push(uv[i][0], uv[i][1], 0);
          this.material.push(f.rugosidad * 255, f.metal * 255, f.tipo * 16 + (f.marca ?? 0), textura ? 255 : 0);
        }
        grupo.indices.push(k);
      }
    }
  }

  plano(v: readonly Vector[], color: Rgb, f: Fisico, impreso?: { textura: Impreso; uv: readonly Par[] }, adelanto = 0) {
    const n = normalDeCara(v[0], v[1], v[2]);
    if (n) this.poligono(v, v.map(() => n), [color], f, impreso, adelanto);
  }

  terminar(): Malla {
    const min: Vector = [Infinity, Infinity, Infinity], max: Vector = [-Infinity, -Infinity, -Infinity];
    const p = Float64Array.from(this.posicion), nd = direcciones.length, u = Float64Array.from(direcciones.flat()), mejor = new Float64Array(nd).fill(-Infinity), cual = new Uint32Array(nd);
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i], y = p[i + 1], z = p[i + 2];
      if (x < min[0]) min[0] = x; if (x > max[0]) max[0] = x;
      if (y < min[1]) min[1] = y; if (y > max[1]) max[1] = y;
      if (z < min[2]) min[2] = z; if (z > max[2]) max[2] = z;
      for (let d = 0; d < nd; d++) {
        const valor = x * u[d * 3] + y * u[d * 3 + 1] + z * u[d * 3 + 2];
        if (valor > mejor[d]) { mejor[d] = valor; cual[d] = i; }
      }
    }
    const extremos = Array.from(cual, (i): Vector => [p[i], p[i + 1], p[i + 2]]);
    const grupos: Grupo[] = [];
    let total = 0;
    for (const g of this.grupos.values()) total += g.indices.length;
    const indices = new Uint32Array(total);
    let inicio = 0;
    for (const g of this.grupos.values()) {
      indices.set(g.indices, inicio);
      grupos.push({ textura: g.textura, inicio, cuenta: g.indices.length });
      inicio += g.indices.length;
    }
    return { posicion: new Float32Array(p), normal: new Float32Array(this.normales), color: enBytes(this.color),
      uv: new Float32Array(this.uv), material: enBytes(this.material), indices, grupos, min, max, extremos: total ? extremos : [] };
  }
}

/** Acabado físico según la pieza. Los metales suben de tono: su color es el del reflejo. */
function fisicoDe(p: Pieza): Fisico & { color: Rgb } {
  const rgb = aRgb(p.color), m = p.material;
  const metal = (rugosidad: number, realce: number) => ({ rugosidad, metal: 1, tipo: ACABADO.metal, color: rgb.map(c => Math.min(250, c * realce)) });
  if(p.frente==="rejilla" && p.anilloSuave) return {rugosidad:.53,metal:.47,tipo:ACABADO.metal,color:rgb};
  if (p.superficieOcular)
    return { rugosidad: .32, metal: 0, tipo: ACABADO.ojo, color: p.brillo ? rgb : rgb.map(c=>c*.86) };
  if (p.luzFacial) return { rugosidad: .5, metal: 0, tipo: ACABADO.piel, color: rgb };
  if (p.yema || p.unionMuneca || p.unionCuello || p.acabado === "rostro" || p.acabado === "oreja" || p.acabado === "nariz")
    return { rugosidad: .74, metal: 0, tipo: ACABADO.piel, color: rgb }; // manos y cuello, igual que el rostro
  if (p.acabado === "pelo") return { rugosidad: .66, metal: 0, tipo: ACABADO.pelo, color: rgb };
  if (p.acabado === "tela" || p.prenda || p.puno || p.tejidoSombrero) return { rugosidad: .88, metal: 0, tipo: ACABADO.tela, color: rgb };
  if (p.cuero) return { rugosidad: .70, metal: 0, tipo: ACABADO.mate, color: rgb };
  if (p.correaMusico) return p.correaMusico === "hebilla" || p.correaMusico === "broche" ? metal(.3, 1.2) : { rugosidad: .85, metal: 0, tipo: ACABADO.mate, color: rgb };
  if (p.moduloLed !== undefined) return { rugosidad: .35, metal: 0, tipo: ACABADO.luz, color: rgb };
  if (p.pulido) return metal(.28, 1.18);
  if (p.traste) return metal(.32, 1.18);
  if (m === "cromo") return metal(.20, 1.55);
  if (m === "cuerda") return metal(.33, 1.1);
  if (m === "bronce") return metal(.30, 1.2);
  if (m === "madera") return { rugosidad: .46, metal: 0, tipo: ACABADO.laca, color: rgb };
  if (m === "laca") return { rugosidad: .24, metal: 0, tipo: ACABADO.laca, color: rgb };
  // Las dos cajas del acordeón van en celuloide pulido.
  if (p.superficie === "agudos" || p.superficie === "bajos") return { rugosidad: .28, metal: 0, tipo: ACABADO.laca, color: rgb };
  if (p.superficie === "nacar" || p.incrustacion) return { rugosidad: .26, metal: 0, tipo: ACABADO.laca, color: rgb };
  if (m === "goma" || p.pintura) return { rugosidad: .78, metal: 0, tipo: ACABADO.goma, color: rgb };
  if (m === "malla" || p.frente === "rejilla" || p.frente === "tejido") return { rugosidad: .7, metal: 0, tipo: ACABADO.goma, color: rgb };
  if (m === "parche") return { rugosidad: .6, metal: 0, tipo: ACABADO.mate, color: rgb };
  return { rugosidad: .5, metal: 0, tipo: ACABADO.mate, color: rgb };
}

const esCubo = (p: Pieza) => p.vertices.length === 8 && p.caras.length === 6 && p.caras.map(c => c.join()).join(";") === CUBO;

/** Ejes de una caja recta, o nada si está deformada. */
function ejesDeCaja(p: Pieza) {
  const v = p.vertices, ejes = [1, 3, 4].map(i => restar(v[i], v[0])), largos = ejes.map(e => Math.hypot(...e));
  if (Math.min(...largos) < 1e-5) return;
  const u = ejes.map(unidad);
  if (Math.abs(producto(u[0], u[1])) + Math.abs(producto(u[0], u[2])) + Math.abs(producto(u[1], u[2])) > .02) return;
  if (Math.hypot(...restar(v[6], sumar(v[0], sumar(ejes[0], sumar(ejes[1], ejes[2]))))) > 1e-4) return;
  return { u, largos };
}

type Impresion = { textura: Impreso; uv: readonly Par[] } | undefined;

/** Canto matado: las normales giran en el filo y el borde recoge la luz, como en un mueble real. */
function cajaBiselada(c: Constructor, p: Pieza, f: Fisico, color: Rgb, imprimir: (v: Vector[], cara: number[]) => Impresion): boolean {
  const caja = ejesDeCaja(p);
  if (!caja) return false;
  const { u, largos } = caja, r = Math.min(.007, Math.min(...largos) * .16);
  if (r < .0007) return false;
  const signos = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
  const v0 = p.vertices[0];
  const punto = (esquina: number, eje: number): Vector => signos[esquina].reduce<Vector>((s, lado, k) =>
    sumar(s, escalar(u[k], k === eje ? lado * largos[k] : lado ? largos[k] - r : r)), v0);
  const normal = (esquina: number, eje: number): Vector => escalar(u[eje], signos[esquina][eje] ? 1 : -1);
  p.caras.forEach((cara, i) => {
    const eje = i < 2 ? 2 : i % 2 ? 0 : 1, v = cara.map(k => punto(k, eje));
    c.poligono(v, cara.map(k => normal(k, eje)), [color], f, imprimir(v, cara));
  });
  const coser = (pares: [number, number][]) => {
    let v = pares.map(([e, k]) => punto(e, k)), n = pares.map(([e, k]) => normal(e, k));
    const cara = normalDeCara(v[0], v[1], v[2]);
    if (!cara) return;
    if (producto(cara, n.reduce(sumar)) < 0) { v = v.reverse(); n = n.reverse(); }
    c.poligono(v, n, [color], f);
  };
  for (let a = 0; a < 8; a++) for (let k = 0; k < 3; k++) {
    if (signos[a][k]) continue;
    const b = signos.findIndex(s => s.every((x, j) => j === k ? x === 1 : x === signos[a][j]));
    const [i, j] = [0, 1, 2].filter(e => e !== k);
    coser([[a, i], [b, i], [b, j], [a, j]]);
  }
  for (let a = 0; a < 8; a++) coser([[a, 0], [a, 1], [a, 2]]);
  return true;
}

/** La escala del modelo puede ser distinta en los tres ejes. Reconstruir
 * la sección circular a partir de los centros conserva el calibre y la
 * digitación en los cambios de pendiente, incluso en un bajo inclinado. */
function cuerdaRedonda(c:Constructor,p:Pieza,f:Fisico,color:Rgb) {
  const q=p.vertices;
  const a=escalar(sumar(q[0],q[2]),.5), b=escalar(sumar(q[4],q[6]),.5);
  const eje=unidad(restar(b,a)),radio=.5*Math.hypot(...restar(q[1],q[0]));
  const textura=p.entorchada ? hiloEntorchado() : undefined;
  const vueltas=Math.max(1,Math.round(Math.hypot(...restar(b,a))/Math.max(.00026,.42*radio)));
  const u=unidad(cruz(eje,restar(q[3],q[0]))),v=cruz(eje,u);
  const normales=Array.from({length:12},(_,i)=>{
    const t=i*Math.PI/6;
    return sumar(escalar(u,Math.cos(t)),escalar(v,Math.sin(t)));
  });
  for(let i=0;i<12;i++){
    const s=normales[i],t=normales[(i+1)%12],r=escalar(s,radio),w=escalar(t,radio);
    const x=i/12,y=(i+1)/12;
    c.poligono([sumar(a,r),sumar(a,w),sumar(b,w),sumar(b,r)],[s,t,t,s],[color],f,
      textura ? {textura,uv:[[x,x],[y,y],[y,y+vueltas],[x,x+vueltas]]} : undefined);
  }
}

/** La corona de alpaca alcanza su máxima altura en el punto donde se
 * presiona la cuerda. El pie queda a ras de la madera del diapasón. */
function trasteCurvo(c:Constructor,p:Pieza,f:Fisico,color:Rgb){
  const q=p.vertices,eje=restar(q[1],q[0]),fondo=restar(q[3],q[0]),alto=restar(q[4],q[0]);
  const frente=unidad(cruz(eje,alto)),arriba=unidad(cruz(eje,fondo));
  const radio=Math.min(.85,.5*Math.hypot(...alto)/Math.hypot(...fondo));
  const arco=Array.from({length:9},(_,i)=>{
    const t=(i-4)*Math.PI/8,s=Math.sin(t),k=Math.cos(t);
    const v=sumar(q[0],sumar(escalar(fondo,radio*(1-k)),escalar(alto,.5+.5*s)));
    return {v,n:unidad(sumar(escalar(frente,k),escalar(arriba,s)))};
  });
  arco.unshift({v:q[3],n:escalar(arriba,-1)});
  arco.push({v:q[7],n:arriba});
  for(let i=1;i<arco.length;i++){
    const a=arco[i-1],b=arco[i];
    c.poligono([a.v,sumar(a.v,eje),sumar(b.v,eje),b.v],[a.n,a.n,b.n,b.n],[color],f);
  }
  c.plano(arco.map(a=>a.v),color,f);
  c.plano(arco.map(a=>sumar(a.v,eje)).reverse(),color,f);
  c.plano([q[7],q[6],q[2],q[3]],color,f);
}

/** Una barra larga de sección cuadrada es un tubo: truss, trípodes y parales. */
function comoTubo(c: Constructor, p: Pieza, f: Fisico, color: Rgb): boolean {
  const caja = ejesDeCaja(p);
  if (!caja) return false;
  const orden = [0, 1, 2].sort((a, b) => caja.largos[b] - caja.largos[a]), [largo, a, b] = orden.map(i => caja.largos[i]);
  if (a > .075 || a - b > a * .06 || largo < a * 4) return false;
  const eje = caja.u[orden[0]], u = caja.u[orden[1]], v = cruz(eje, u), r = (a + b) / 4;
  const inicio = sumar(p.vertices[0], sumar(escalar(caja.u[orden[1]], a / 2), escalar(caja.u[orden[2]], b / 2))), fin = sumar(inicio, escalar(eje, largo));
  const n = a > .03 ? 16 : 10;
  const radios = Array.from({ length: n }, (_, i) => sumar(escalar(u, Math.cos(i * 2 * Math.PI / n)), escalar(v, Math.sin(i * 2 * Math.PI / n))));
  for (let i = 0; i < n; i++) {
    const s = radios[i], t = radios[(i + 1) % n];
    c.poligono([sumar(inicio, escalar(s, r)), sumar(inicio, escalar(t, r)), sumar(fin, escalar(t, r)), sumar(fin, escalar(s, r))], [s, t, t, s], [color], f);
  }
  c.plano(radios.map(s => sumar(fin, escalar(s, r))), color, f);
  c.plano(radios.map(s => sumar(inicio, escalar(s, r))).reverse(), color, f);
  return true;
}

const claveDe = (v: Vector) => `${Math.round(v[0] * 2e4)},${Math.round(v[1] * 2e4)},${Math.round(v[2] * 2e4)}`;

/** Normales de anillos: cada vértice promedia sus caras, sin contar las tapas. */
function normalesDeAnillos(p: Pieza, n: number): Vector[] {
  const suma: Vector[] = p.vertices.map(() => [0, 0, 0]);
  for (const cara of p.caras) {
    if (cara.length === n && n > 4) continue;
    const v = cara.map(i => p.vertices[i]);
    const c = v.length === 4 ? cruz(restar(v[2], v[0]), restar(v[3], v[1])) : cruz(restar(v[1], v[0]), restar(v[2], v[0]));
    const l = Math.hypot(...c);
    if (l < 1e-14) continue;
    // La raíz del área evita que un tramo largo arrastre la normal de un bisel corto.
    const peso = 1 / Math.sqrt(l);
    for (const i of cara) { suma[i][0] += c[0] * peso; suma[i][1] += c[1] * peso; suma[i][2] += c[2] * peso; }
  }
  return suma;
}

/** El puente y las aletas salen de la superficie de las mejillas. Buscar la
 * piel contigua en el plano de la cara, no en el de la cámara, para que el
 * borde se ilumine igual al girar la cabeza. No se desplaza ningún vértice. */
function unionNasal(rostro:Pieza,normales:Vector[],frente:Vector) {
  const n=rostro.anilloSuave!, paso=rostro.pasoPerfil ?? 1;
  const muestras:{v:Vector;normal:Vector;tono:number[]}[]=[];
  const color=aRgb(rostro.color) as number[];
  const filas=rostro.vertices.length/n;
  for(let k=7*paso;k<=Math.min(filas-1,14*paso);k++){
    for(let j=Math.floor(n*.68);j<=Math.ceil(n*.82);j++){
      const i=k*n+j,normal=normales[i];
      if(!normal || producto(normal,normal)<1e-15) continue;
      const luz=rostro.sombraAros?.[k] ?? 1;
      const tono=tonoBase(rostro,color,j*2*Math.PI/n,k/paso,1+(filas-1)/paso)?.base ?? color;
      muestras.push({v:rostro.vertices[i],normal:unidad(normal),tono:tono.map(c=>c*luz)});
    }
  }
  // Promediar varias muestras en las mallas menos densas del plano general.
  const radio2=Math.max(.0035,.53/n,.011/paso)**2;
  return (v:Vector,normal:Vector,tono:number[]):Vector=>{
    let total=0,altura=0,nx=0,ny=0,nz=0,r=0,g=0,b=0;
    for(const m of muestras){
      const x=v[0]-m.v[0],y=v[1]-m.v[1],z=v[2]-m.v[2];
      const h=x*frente[0]+y*frente[1]+z*frente[2];
      const d=(x*x+y*y+z*z-h*h)/radio2;
      if(d>5) continue;
      const peso=Math.exp(-d);
      total+=peso;altura+=h*peso;
      nx+=m.normal[0]*peso;ny+=m.normal[1]*peso;nz+=m.normal[2]*peso;
      r+=m.tono[0]*peso;g+=m.tono[1]*peso;b+=m.tono[2]*peso;
    }
    if(total<1e-8) return normal;
    const t=Math.max(0,Math.min(1,(altura/total-.001)/.015));
    const propio=t*t*(3-2*t),piel=(1-propio)/total;
    tono[0]=tono[0]*propio+piel*r;tono[1]=tono[1]*propio+piel*g;tono[2]=tono[2]*propio+piel*b;
    const mezcla=sumar(escalar(normal,propio),escalar([nx,ny,nz],piel));
    return producto(mezcla,mezcla)>1e-10 ? unidad(mezcla) : normal;
  };
}

/** Suaviza las aristas abiertas menos de unos 40° y conserva las demás. */
function normalesPorArista(p: Pieza): Vector[][] {
  const caras = p.caras.map(c => normalDeCara(p.vertices[c[0]], p.vertices[c[1]], p.vertices[c[2]]));
  const vecinas = new Map<string, number[]>(), claves = p.vertices.map(claveDe);
  p.caras.forEach((c, i) => { if (caras[i]) for (const k of c) { const l = vecinas.get(claves[k]); if (l) l.push(i); else vecinas.set(claves[k], [i]); } });
  return p.caras.map((c, i) => c.map(k => {
    const propia = caras[i];
    if (!propia) return [0, 0, 1];
    // La tapa de guitarra y bajo es plana y va cortada en franjas: mezclarla con el canto la dejaba a cuadros.
    if (p.tapa && c[0] >= 4 * p.caras[0].length) return propia;
    let s: Vector = [0, 0, 0];
    for (const j of vecinas.get(claves[k])!) if (producto(propia, caras[j]!) > .77) s = sumar(s, caras[j]!);
    return unidad(s);
  }));
}

/** Adelantos que en el pintor eran ajustes de orden. Con profundidad por píxel basta una fracción. */
const adelantoDe = (p: Pieza) => p.capaOjo ? .003 + .003 * p.capaOjo : p.luzFacial ? .004 : p.incrustacion ? .0015 : p.herraje || p.traste ? .001
  : p.correaMusico ? (p.correaMusico === "hebilla" ? .009 : .006) : p.unionSien ? 0 : p.canaLabrada ? .002 : 0;

/** Pone la cabeza esculpida y devuelve las piezas restantes, con las orejas en su sitio. */
function ponerCabeza(c: Constructor, rostro: Pieza, todas: Pieza[], fina: boolean): Pieza[] {
  const datos = rostro.cabeza!, talla = tallaDeCabeza(rostro), marco = marcoDeCabeza(rostro, talla), { cara, oreja, pelo, alturas } = modelarCabeza(datos, fina);
  const tender = (m: MallaCabeza, f: Fisico, llevar: (v: Vector) => Vector, texturaDe: (i: number[]) => Impreso | undefined, sirve?: (i: number[]) => boolean) => {
    const v = m.v.map(llevar), n = m.n.map(marco.normal), colores = m.color.slice(), uv: Par[] = m.uv.slice(), total = v.length;
    // La primera columna se repite al final: su coordenada de textura sigue de largo y cierra la vuelta.
    for (let k = 0; k < m.filas; k++) { const i = k * m.columnas; v.push(v[i]); n.push(n[i]); colores.push(colores[i]); uv.push([uv[i][0] + 3, uv[i][1]]); }
    const lisa: number[] = [], impresa: number[] = [];
    let textura: Impreso | undefined;
    for (let k = 0; k < m.filas - 1; k++) for (let j = 0; j < m.columnas; j++) {
      const s = (j + 1) % m.columnas, i = [k * m.columnas + j, (k + 1) * m.columnas + j, (k + 1) * m.columnas + s, k * m.columnas + s];
      if (sirve && !sirve(i)) continue;
      const t = texturaDe(i);
      if (t?.repetir && s === 0) { i[2] = total + k + 1; i[3] = total + k; }
      if (t) textura = t;
      (t ? impresa : lisa).push(i[0], i[1], i[2], i[0], i[2], i[3]);
    }
    c.superficie(v, n, colores, uv, f, [{ indices: lisa }, { textura, indices: impresa }]);
  };
  const lamina = rostroImpreso(datos, fina);
  tender(cara, { rugosidad: .74, metal: 0, tipo: ACABADO.piel }, marco.cuello, i => i.every(q => cara.v[q][1] < (cara.v[q][2] < 1.545 ? -.052 : -.03) && cara.v[q][2] > 1.512 && cara.v[q][2] < 1.735) ? lamina : undefined);
  // La izquierda refleja la derecha con las columnas al revés: así sus caras siguen mirando hacia afuera.
  const reflejar = <T>(l: T[], de: (x: T) => T) => l.map((_, i) => { const n = oreja.columnas, k = Math.floor(i / n); return de(l[k * n + (n - i % n) % n]); });
  const izquierda = { ...oreja, v: reflejar(oreja.v, ([x, y, z]) => [-x, y, z] as Vector), n: reflejar(oreja.n, ([x, y, z]) => [-x, y, z] as Vector), color: reflejar(oreja.color, x => x) };
  for (const o of [oreja, izquierda]) tender(o, { rugosidad: .74, metal: 0, tipo: ACABADO.piel }, marco.llevar, () => undefined);
  const melena = todas.find(p => p.melena);
  if (pelo && alturas) {
    const estilo = datos.apariencia.cabello, crespo = estilo === "rizado" || estilo === "afro" || estilo === "rizos definidos", raso = estilo === "rapado" || estilo === "trenzas", hebras = cabelloImpreso(crespo ? "rizado" : raso ? "rapado" : estilo === "ondulado" ? estilo : "cabello");
    const larga = melena && tenderMelena(pelo, alturas, melena.vertices.map(marco.traer), fina);
    // Detrás de la oreja la melena se recoge: si no, asoma por la concha.
    if (larga) larga.malla.v = larga.malla.v.map(([x, y, z]) => [x * (1 - .24 * Math.exp(-(((y - .016) / .024) ** 2) - ((z - 1.620) / .036) ** 2)), y, z]);
    // En el pelo, «metal» avisa al sombreador que no pinte hebras largas: rapado, trenzas y rizos.
    tender(pelo, { rugosidad: .68, metal: raso || crespo ? 1 : 0, tipo: ACABADO.pelo }, marco.llevar, () => hebras, i => i.every(q => alturas[q] > -.9) && i.some(q => alturas[q] > -.012) && !larga?.tapada(i));
    const m = mechonesDe(datos, fina);
    if (m.v.length) c.superficie(m.v.map(marco.llevar), m.n.map(marco.normal), m.color, m.uv, { rugosidad: .68, metal: 0, tipo: ACABADO.pelo }, [{ indices: m.indices }]);
    if (larga) tender(larga.malla, { rugosidad: .68, metal: 0, tipo: ACABADO.pelo }, marco.llevar, () => hebras);
  }
  for (const t of tocadoDe(datos, fina)) c.superficie(t.v.map(marco.llevar), t.n.map(marco.normal), t.color, t.uv, ACABADO_TOCADO[t.acabado], [{ textura: t.textura, indices: t.indices }]);
  // Lo demás que lleva la cabeza crece con ella, desde la misma boca.
  const i0 = todas.indexOf(rostro) + 1, brazo = todas.findIndex((p, i) => i >= i0 && (p.manga === "brazo" || p.unionMuneca === "fin")), boca = marco.llevar(BOCA);
  const puestos = new Set(todas.slice(i0, brazo < 0 ? i0 : brazo).filter(p => !p.melena));
  return todas.map(p => puestos.has(p) ? { ...p, vertices: p.vertices.map(v => sumar(boca, escalar(restar(v, boca), talla))) } : p).filter(p => p !== rostro && !p.tocado && p.acabado !== "nariz" && p.acabado !== "oreja" && !p.ladoOjo && !p.luzFacial && !p.cueroCabelludo && !(pelo && p.melena));
}

const ACABADO_TOCADO = {
  tela: { rugosidad: .90, metal: 0, tipo: ACABADO.tela }, paja: { rugosidad: .80, metal: 0, tipo: ACABADO.mate },
  montura: { rugosidad: .28, metal: 0, tipo: ACABADO.laca }, oro: { rugosidad: .28, metal: 1, tipo: ACABADO.metal },
} as const;
const ACABADO_ROPA = {
  tela: { rugosidad: .88, metal: 0, tipo: ACABADO.tela }, piel: { rugosidad: .74, metal: 0, tipo: ACABADO.piel }, una: { rugosidad: .52, metal: 0, tipo: ACABADO.piel },
  cuero: { rugosidad: .70, metal: 0, tipo: ACABADO.mate }, metal: { rugosidad: .25, metal: 1, tipo: ACABADO.metal },
} as const;

/** `detalle` es el diámetro en píxeles para el que se refina la malla. */
export function construirMalla(todas: Pieza[], detalle = 90): Malla {
  const c = new Constructor();
  const figura = todas.find(p => p.figura)?.figura;
  const armada = figura && armarFigura(c, figura.juntas, figura.instrumento, detalle, todas.filter(p => !p.figura && !p.correaMusico));
  if (figura && armada) {
    todas = todas.filter(p => !p.figura);
    // La correa se tiende otra vez sobre la ropa nueva.
    if (armada.completa) todas = armada.completa === "guitarra" ? [] : todas.filter(p => !p.correaMusico);
    else if (figura.correas) todas = [...todas.filter(p => !p.correaMusico), ...figura.correas(armada.busto)];
  }
  const conCabeza = todas.find(p => p.cabeza);
  const ropa = vestirMusico(todas, detalle);
  for (const p of ropa.prendas) c.superficie(p.v, p.n, p.color, p.uv, ACABADO_ROPA[p.tipo], [{ textura: p.textura, indices: p.indices }]);
  const piezas = conCabeza ? ponerCabeza(c, conCabeza, ropa.resto, detalle >= 200) : todas;
  const palmas = piezas.filter(p => p.unionMuneca === "inicio" && p.anilloSuave), pulgares = piezas.filter(p => p.pulgar && p.anilloSuave);
  const nariz = piezas.find(p => p.acabado === "nariz"), cuarto = (nariz?.anilloSuave ?? 0) / 4;
  const frenteCara = nariz && cuarto ? unidad(restar(nariz.vertices[3 * cuarto], nariz.vertices[cuarto])) : undefined;
  interface Anillada { p: Pieza; n: number; normales: Vector[]; f: ReturnType<typeof fisicoDe> }
  const anilladas: Anillada[] = [];

  for (const parte of unirMangas(piezas)) {
    const original = recortarManga(parte);
    const nacar = original.superficie === "agudos" || original.superficie === "bajos" ? redondearCaja(original) : undefined;
    let p = nacar?.pieza ?? original;
    const f = fisicoDe(p), color = f.color, adelanto = adelantoDe(p);
    if(p.numeroCuerda!==undefined && p.vertices.length===8){
      cuerdaRedonda(c,p,f,color);
      continue;
    }
    if(p.traste && p.vertices.length===8){
      trasteCurvo(c,p,f,color);
      continue;
    }
    if (p.anilloSuave) {
      const n = p.anilloSuave;
      let radio = 0;
      for (let i = 0; i < p.vertices.length; i += n) radio = Math.max(radio, Math.hypot(...restar(p.vertices[i], p.vertices[i + n / 2])));
      // Una pieza de 25 cm (la cabeza) recibe el detalle completo; un dedo, el que le toca por tamaño.
      const facial=p.acabado==="rostro" || p.acabado==="pelo" || p.acabado==="nariz" || p.acabado==="oreja";
      const diametro = detalle * Math.min(1.6, Math.max(facial && detalle>=200 ? 1.04 : p.yema ? .45 : .3, radio / .25)) * (p.unionMuneca ? 1.6 : 1);
      if (diametro > (p.yema ? 13 : p.pulido ? 19 : 36)) p = detallarMalla(p, diametro, piezas, palmas, pulgares);
      anilladas.push({ p, n: p.anilloSuave!, normales: normalesDeAnillos(p, p.anilloSuave!), f });
      continue;
    }
    if (p.ladosCilindro) {
      while (p.ladosCilindro! < 32 && p.vertices.length === 2 * p.ladosCilindro! && p.caras.length === p.ladosCilindro! + 2) {
        const q = refinarContorno({ ...p, anilloSuave: p.ladosCilindro }, true);
        p = { ...q, ladosCilindro: q.anilloSuave, anilloSuave: undefined };
      }
      if (p.aroConga) p = abrirAro(p);
    }
    const imprimir = (v: Vector[], cara: number[]): Impresion => {
      const plano = nacar?.planos.get(cara);
      return panelDeCara(p, v, cara, plano) ?? texturaDeTapa(p, v, cara) ?? texturaDeMaterial(p, v, cara);
    };
    const sencilla = !p.fuelle && !p.correaMusico && p.moduloLed === undefined && !p.ladoOjo && !p.luzFacial;
    if (sencilla && esCubo(p)) {
      if ((p.material === "cromo" || p.material === "cuerda") && comoTubo(c, p, f, color)) continue;
      if (cajaBiselada(c, p, f, color, imprimir)) continue;
    }
    const n = p.ladosCilindro, lisas = n ? normalesDeAnillos(p, n) : undefined;
    const porArista = !n && !p.fuelle && p.caras.length > 6 ? normalesPorArista(p) : undefined;
    p.caras.forEach((cara, k) => {
      const v = cara.map(i => p.vertices[i]), propia = normalDeCara(v[0], v[1], v[2]);
      if (!propia) return;
      const lateral = lisas && cara.length === 4;
      const normales = p.luzFacial && frenteCara ? v.map(() => frenteCara) : lateral ? cara.map(i => {
        const s = lisas[i];
        return Math.hypot(...s) > 1e-12 && producto(s, propia) > 0 ? unidad(s) : propia;
      }) : porArista?.[k] ?? v.map(() => propia);
      const colores = p.luzFacial ? cara.map(i => color.map(t => Math.min(255, t * p.luzFacial![i]))) : [color];
      const tablero = p.color === "#566377" && propia[2] > .999 ? { ...f, tipo: ACABADO.tablero } : f;
      c.poligono(v, normales, colores, tablero, imprimir(v, cara), adelanto);
    });
  }

  // La piel y la ropa siguen de una pieza a otra: la normal se comparte en la costura.
  const costuras = new Map<string, Vector>();
  const cara=anilladas.find(a=>a.p.acabado==="rostro");
  const unirNariz=cara && frenteCara ? unionNasal(cara.p,cara.normales,frenteCara) : undefined;
  const nudillos:Vector[]=[],falanges:VolumenMano[]=[];
  for(const {p,n} of anilladas) if(p.yema){
    const paso=p.pasoPerfil ?? 1;
    const piel=aRgb(p.color) as Vector;
    let previo:VolumenMano|undefined;
    for(const k of [0,3,4,6]){
      const j=k*paso;
      if(j*n>=p.vertices.length) break;
      const centro=centroAro(p,j);
      if(!k) nudillos.push(centro);
      const radio=Math.hypot(...restar(p.vertices[j*n],centro));
      if(previo) falanges.push({...previo,tramo:restar(centro,previo.centro),radioFin:radio});
      previo={centro,radio,piel,dedo:p};
    }
    if(p.pulgar) nudillos.push(centroAro(p,paso),centroAro(p,2*paso));
  }
  const seCose = (a: Anillada) => a.f.tipo === ACABADO.piel || a.f.tipo === ACABADO.tela;
  for (const a of anilladas) if (seCose(a)) a.p.vertices.forEach((v, i) => {
    const k = a.p.color + claveDe(v), s = costuras.get(k);
    costuras.set(k, s ? sumar(s, a.normales[i]) : a.normales[i]);
  });
  for (const a of anilladas) {
    const { p, n, f } = a, filas = p.vertices.length / n, paso = p.pasoPerfil ?? 1, propio = f.color;
    const cintura = p.cinturaSentada ? aRgb(p.cinturaSentada) as number[] : undefined;
    const total = 1 + (filas - 1) / paso;
    const uvPiel = texturaDePiel(p), camisa = p.prenda === "camisa" ? frenteCamisa(p) : undefined;
    const rejilla=p.frente==="rejilla" ? tejidoMicrofono(propio[0]<128) : undefined;
    const meridiano=[0];
    let vueltas=1;
    if(rejilla){
      for(let k=0;k<filas;k++){
        const diametro=Math.hypot(...restar(p.vertices[k*n],p.vertices[k*n+n/2]));
        vueltas=Math.max(vueltas,Math.round(Math.PI*diametro/.009));
        if(k) meridiano.push(meridiano[k-1]+Math.hypot(...restar(p.vertices[k*n],p.vertices[(k-1)*n]))/.009);
      }
    }
    const tonos = p.vertices.map((_, i) => {
      const angulo = 2 * Math.PI * (i % n) / n, fila = Math.floor(i / n) / paso;
      let base: Rgb = tonoBase(p, propio as number[], angulo, fila, total, cintura)?.base ?? propio;
      if (p.yema && n >= 16 && fila >= total - (p.pulgar ? 8 : 7)) {
        const t = (fila - total + 4.4) / 1.85, placa = Math.max(0, Math.min(1, (Math.sin(angulo) - (p.pulgar ? .68 : .74) - .18 * t * t) * 7));
        base = propio.map((x, k) => x + ([242, 179, 163][k] - x) * .55 * placa);
      }
      const luz = p.sombraAros?.[Math.floor(i / n)] ?? 1;
      return base.map(x => x * luz);
    });
    const vecinos=p.yema ? falanges.filter(q=>q.dedo!==p && Math.hypot(...restar(q.centro,p.vertices[0]))<.135) : [];
    const normales = p.vertices.map((v, i): Vector => {
      const s = seCose(a) ? costuras.get(p.color + claveDe(v))! : a.normales[i];
      let normal:Vector=Math.hypot(...s) > 1e-12 ? unidad(s) : [0, 0, 1];
      if(p.yema || p.unionMuneca==="inicio"){
        const fila=Math.floor(i/n)/paso;
        const union=relieveNudillo(v,nudillos,p,2*Math.PI*(i%n)/n,fila);
        if(union){
          const mezcla=sumar(escalar(normal,1-union.peso),escalar(union.normal,union.peso));
          if(producto(mezcla,mezcla)>1e-10) normal=unidad(mezcla);
          tonos[i]=tonos[i].map((x,k)=>x+union.peso*(propio[k]-x));
        }
        if(fila>1 && vecinos.length){
          const sombra=sombraEntreDedos(v,normal,vecinos)*Math.min(1,(fila-1)/4);
          if(sombra) tonos[i]=tonos[i].map((x,k)=>x*(1-(.26+.04*k)*sombra));
        }
      }
      return p.acabado==="nariz" && unirNariz ? unirNariz(v,normal,tonos[i]) : normal;
    });
    const adelanto = adelantoDe(p);
    for (const cara of p.caras) {
      const tapa = cara.length === n;
      if (tapa && (p.unionMuneca === "fin" || p.puno === "ribete" || (p.puno === "manga" && cara[0] >= n))) continue;
      const v = cara.map(i => p.vertices[i]), colores = cara.map(i => tonos[i]);
      if (tapa) {
        const propia = normalDeCara(v[0], v[1], v[2]);
        // El extremo de un dedo o de la cabeza cierra una superficie redonda; el de un tubo es plano.
        if (propia) c.poligono(v, f.tipo === ACABADO.metal || f.tipo === ACABADO.mate ? v.map(() => propia)
          : cara.map(i => unidad(sumar(normales[i], escalar(propia, 1.2)))), colores, f, undefined, adelanto);
        continue;
      }
      let impreso: Impresion;
      if(rejilla){
        const ultimo=cara.some(i=>i%n===n-1);
        impreso={textura:rejilla,uv:cara.map(i=>[ultimo && i%n===0 ? vueltas : i%n*vueltas/n,meridiano[Math.floor(i/n)]] as const)};
      } else if (p.tejidoSombrero) impreso = panelDeCara(p, v, cara);
      else if (uvPiel && v.length === 4) {
        const j = cara[0] % n, k = Math.floor(cara[0] / n);
        impreso = { textura: uvPiel, uv: cara.map(i => [(i % n < j ? i % n + n : i % n) / n, Math.floor(i / n) / (filas - 1)] as const) };
        if (k < 0) impreso = undefined;
      } else if (camisa && v.length === 4) {
        const j = cara[0] % n - camisa.centro, k = Math.floor(cara[0] / n);
        const ancho = Math.hypot(...restar(p.vertices[cara[0] + 1] ?? p.vertices[cara[0]], p.vertices[cara[0]])) * camisa.escala;
        if (camisa.alto[k + 1] * camisa.escala <= 450 && Math.abs(j) <= n / 8) impreso = { textura: PECHERA(), uv: cara.map(i => {
          const col = i % n - camisa.centro;
          return [(512 + col * ancho) / 1024, camisa.alto[Math.floor(i / n)] * camisa.escala / 768] as const;
        }) };
      } else if (p.canaLabrada || p.material === "madera") impreso = texturaDeMaterial(p, v, cara);
      c.poligono(v, cara.map(i => normales[i]), colores, f, impreso, adelanto);
    }
  }
  return c.terminar();
}
