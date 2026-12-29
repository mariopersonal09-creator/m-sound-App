import { luzPrincipal } from "./stage-plot-acabado-3d.ts";
import type { Pieza } from "./stage-plot-equipo.ts";
import type { Camara, Vector } from "./stage-plot-espacio.ts";
import { sePisa, cimaDe, sobreTablero, type Elemento } from "./stage-plot-modelo.ts";

// Todas las envolventes tienen el mismo sentido. Al rellenarlas juntas, dos
// piezas superpuestas bloquean una sola vez la misma fuente de luz.
function envolvente(puntos: Vector[]): Vector[] {
  if (puntos.length < 3) return [];
  puntos.sort((a,b) => a[0]-b[0] || a[1]-b[1]);
  const borde: Vector[] = [];
  function agregar(p: Vector, inicio: number) {
    while (borde.length >= inicio + 2) {
      const a = borde[borde.length-2], b = borde[borde.length-1];
      if ((b[0]-a[0])*(p[1]-a[1]) > (b[1]-a[1])*(p[0]-a[0])) break;
      borde.pop();
    }
    borde.push(p);
  }
  for (const p of puntos) agregar(p, 0);
  const vuelta = borde.length-1;
  for (let i=puntos.length-2; i>=0; i--) agregar(puntos[i], vuelta);
  borde.pop();
  return borde.length >= 3 ? borde : [];
}

/** Proyecta en metros, antes de mover la cámara. Cada suela o pata conserva su huella. */
export function sombrasEnPlano(piezas: readonly Pieza[], nivel: number) {
  const contacto: Vector[][] = [], proyectada: Vector[][] = [];
  const dx = -luzPrincipal[0]/luzPrincipal[2], dy = -luzPrincipal[1]/luzPrincipal[2];
  for (const pieza of piezas) {
    const base: Vector[] = [], silueta: Vector[] = [];
    for (const [x,y,z] of pieza.vertices) {
      if (z < nivel - .01) continue;
      const alto = Math.max(0, z-nivel);
      if (alto <= .06) base.push([x,y,nivel]);
      silueta.push([x+dx*alto, y+dy*alto, nivel]);
    }
    const huella = envolvente(base), sombra = envolvente(silueta);
    if (huella.length) contacto.push(huella);
    if (sombra.length) proyectada.push(sombra);
  }
  return { contacto, proyectada };
}

// Las piezas de montajeEnEscena conservan su identidad solo mientras
// permanecen inmóviles. Guardar las dos alturas habituales (losa y tarima).
const sombrasFijas=new WeakMap<Pieza, Map<number,ReturnType<typeof sombrasEnPlano>>>();
function sombrasDelVisor(piezas:readonly Pieza[],nivel:number){
  const contacto:Vector[][]=[],proyectada:Vector[][]=[];
  for(const p of piezas){
    let niveles=sombrasFijas.get(p);
    if(!niveles) sombrasFijas.set(p,niveles=new Map());
    let sombra=niveles.get(nivel);
    if(!sombra){
      sombra=sombrasEnPlano([p],nivel);
      if(niveles.size>=2) niveles.clear();
      niveles.set(nivel,sombra);
    }
    if(sombra.contacto.length) contacto.push(sombra.contacto[0]);
    if(sombra.proyectada.length) proyectada.push(sombra.proyectada[0]);
  }
  return {contacto,proyectada};
}

export function pintarSombras(ctx: CanvasRenderingContext2D, camara: Camara, piezas: readonly Pieza[], nivel: number) {
  if (!piezas.length || !camara.visible([0,0,1], [0,0,nivel])) return;
  const { contacto, proyectada } = sombrasDelVisor(piezas, nivel);
  const densidad = ctx.getTransform()?.a ?? 1;
  function capa(poligonos: Vector[][], color: string, difusion: number) {
    if (!poligonos.length) return;
    ctx.beginPath();
    let escala = 0, cantidad = 0;
    for (const vertices of poligonos) {
      const puntos = vertices.map(camara.proyectar);
      if (!puntos.every(p => p !== null)) continue;
      const [x,y] = puntos[0];
      ctx.moveTo(x,y);
      for (let i=1; i<puntos.length; i++) ctx.lineTo(puntos[i][0], puntos[i][1]);
      ctx.closePath();
      if (cantidad >= 24) continue;
      const [u,v] = vertices[0];
      const a = camara.proyectar([u+.1,v,nivel]), b = camara.proyectar([u,v+.1,nivel]);
      if (a && b) {
        escala += Math.hypot(a[0]-x, a[1]-y, b[0]-x, b[1]-y)*10;
        cantidad++;
      }
    }
    const radio = Math.min(24, Math.max(.65, difusion*escala/Math.max(1,cantidad)));
    ctx.filter = "blur(" + radio*densidad + "px)";
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.save();
  capa(proyectada, "rgba(4,9,19,.42)", .019);
  capa(contacto, "rgba(3,6,12,.62)", .027);
  capa(contacto, "rgba(3,6,12,.72)", .006);
  ctx.restore();
}

/** Las baldosas del tablero se intercalan con el equipo por profundidad.
 * Una textura común, recortada por cada cara, evita pintar encima de los pies. */
export function texturaTarima(ctx: CanvasRenderingContext2D, camara: Camara, tarima: Elemento,
  objetos: readonly {elemento: Elemento; piezas: Pieza[]}[], contornos: Vector[][], color: string) {
  if (!contornos.length || typeof document === "undefined") return;
  const nivel = cimaDe(tarima);
  const piezas = objetos.filter(({elemento:e}) => e.tipo !== "tarima" && !sePisa(e.tipo)
    && e.z >= nivel-.01 && sobreTablero(tarima,e.x,e.y)).flatMap(o=>o.piezas);
  if (!piezas.length) return;
  const puntos = contornos.flat();
  const x = Math.floor(Math.min(...puntos.map(p=>p[0])))-1;
  const y = Math.floor(Math.min(...puntos.map(p=>p[1])))-1;
  const w = Math.ceil(Math.max(...puntos.map(p=>p[0])))-x+1;
  const h = Math.ceil(Math.max(...puntos.map(p=>p[1])))-y+1;
  const escala = Math.min(ctx.getTransform().a, 1536/Math.max(w,h));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.ceil(w*escala);
  lienzo.height = Math.ceil(h*escala);
  const capa = lienzo.getContext("2d");
  if (!capa) return;
  capa.fillStyle = color;
  capa.fillRect(0,0,lienzo.width,lienzo.height);
  capa.setTransform(escala,0,0,escala,-x*escala,-y*escala);
  pintarSombras(capa,camara,piezas,nivel);
  const patron = ctx.createPattern(lienzo,"no-repeat");
  patron?.setTransform({a:1/escala,d:1/escala,e:x,f:y});
  return patron ?? undefined;
}
