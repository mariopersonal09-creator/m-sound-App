import { bordeTarima, honduraEnTarima, tarimaSimple } from "./stage-plot-tarima.ts";
import { movimiento } from "./stage-plot-dinamica.ts";
// Banco de pruebas 3D: análisis geométrico del montaje, sin DOM.
// Detecta cruces entre piezas (GJK sobre la envolvente convexa de cada pieza), piezas bajo el piso
// o fuera de la tarima, y mide la distancia de las manos del músico a sus puntos de contacto.
import { piezasLocales, montajeMusico, type Pieza } from "./stage-plot-equipo.ts";
import { limitesPiezas } from "./stage-plot-poses.ts";
import { cargaVertical, cargaInstrumento, equilibrio, type Traccion } from "./stage-plot-equilibrio.ts";
import { contiene, giroZ, escalar, producto, restar as resta, sumar, type Vector } from "./stage-plot-espacio.ts";
import { centroide, encoger, seCruzan } from "./stage-plot-cruces.ts";
import { sePisa, limitesPlano, pisoEn, sobreTablero, tieneZonas, tipos, type Elemento, type Plano } from "./stage-plot-modelo.ts";

/** Holgura de cruce: un roce de menos de 3 mm no cuenta como que una pieza atraviesa a otra. */
export const TOLERANCIA_CRUCE = 0.003;

export { encoger, seCruzan };

const largo = (v: Vector) => Math.hypot(...v);

// En la pierna completa de pie los anillos 0, 2 y 4 corresponden al
// tobillo, la rodilla y el muslo alto. No extrapolar bajo una falda.
function flexionRodillas(cuerpo:Pieza[]){
  const piernas=cuerpo.flatMap(p=>{
    const n=p.anilloSuave;
    if(p.prenda!=="pantalon" || !n || p.vertices.length!==6*n) return [];
    const [pie,rodilla,cadera]=[0,2,4].map(i=>centroide(p.vertices.slice(i*n,(i+1)*n)));
    const a=resta(rodilla,pie),b=resta(cadera,rodilla);
    const cos=producto(a,b)/(largo(a)*largo(b));
    return [{x:pie[0],grados:Math.acos(Math.max(-1,Math.min(1,cos)))*180/Math.PI}];
  });
  return piernas.length===2 ? piernas.sort((a,b)=>b.x-a.x).map(p=>p.grados) : undefined;
}

export interface Caja { min: Vector; max: Vector }

export function cajaDe(puntos: Vector[]): Caja {
  const min: Vector = [Infinity, Infinity, Infinity], max: Vector = [-Infinity, -Infinity, -Infinity];
  for (const p of puntos) for (let i = 0; i < 3; i++) {
    if (p[i] < min[i]) min[i] = p[i];
    if (p[i] > max[i]) max[i] = p[i];
  }
  return { min, max };
}

const solapan = (a: Caja, b: Caja) => a.min[0] < b.max[0] && b.min[0] < a.max[0]
  && a.min[1] < b.max[1] && b.min[1] < a.max[1] && a.min[2] < b.max[2] && b.min[2] < a.max[2];

// ─── Análisis del plano ───────────────────────────────────────────────

export type Parte = "cuerpo" | "manos" | "instrumento" | "asiento" | "baquetas";

export interface PiezaMundo { puntos: Vector[]; caja: Caja; parte?: Parte }

export interface Cruce {
  a: string; b: string;
  nombreA: string; nombreB: string;
  piezas: number;
  /** Centro de la zona donde se solapan las cajas de las piezas, para marcarlo en la imagen. */
  lugar: Vector;
  interno?: boolean;
}

export interface Contacto { elemento: string; nombre: string; que: string; desde: Vector; hasta: Vector; distancia: number; yema?: boolean }

// Distancia a la cara superior finita. Una yema a la altura correcta pero fuera
// del tambor o en la ranura entre dos teclas no debe contar como contacto.
function masCercano(p: Vector, cara: Vector[]): Vector {
  if (contiene([p[0],p[1]],cara)) return [p[0],p[1],cara[0][2]];
  let mejor = cara[0], distancia = Infinity;
  for (let i=0; i<cara.length; i++) {
    const a=cara[i], b=cara[(i+1)%cara.length], dx=b[0]-a[0], dy=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy || 1)));
    const q:Vector=[a[0]+dx*t,a[1]+dy*t,a[2]];
    const d=largo(resta(p,q));
    if(d<distancia){mejor=q;distancia=d;}
  }
  return mejor;
}

/** Lo mismo para una cara inclinada: se mide en el marco de su propio plano. */
function masCercanoEnPlano(p: Vector, cara: Vector[]): Vector {
  const a=cara[0], n=cara.length, u0=resta(cara[Math.floor(n/3)],a), v0=resta(cara[Math.floor(2*n/3)],a);
  const u=escalar(u0,1/largo(u0));
  const w0:Vector=[u[1]*v0[2]-u[2]*v0[1],u[2]*v0[0]-u[0]*v0[2],u[0]*v0[1]-u[1]*v0[0]], w=escalar(w0,1/largo(w0));
  if(Math.abs(w[2])>1-1e-9) return masCercano(p,cara);
  const v:Vector=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]];
  const local=(q:Vector):Vector=>{ const d=resta(q,a); return [producto(d,u),producto(d,v),producto(d,w)]; };
  const [x,y]=masCercano(local(p),cara.map(q=>{ const [i,j]=local(q); return [i,j,0] as Vector; }));
  return sumar(a,sumar(escalar(u,x),escalar(v,y)));
}

function contactosDeYemas(m: Montaje, e: Elemento, nombre: string): Contacto[] {
  const dedos = (m.manos ?? []).filter(p=>p.yema);
  if (!dedos.some(p=>p.pulsa || p.apoyoPiston || p.digitacion)) return [];
  const instrumento=m.instrumento ?? [];
  const cuerdas=instrumento.filter(p=>p.numeroCuerda!==undefined);
  const total=new Set(cuerdas.map(p=>p.numeroCuerda)).size;
  const caras = (m.instrumento ?? []).flatMap(p=>{
    const tipo = p.caraContacto ?? (p.superficie === "marfil" ? "tecla" : p.contactoMano==="piston" ? "pistón" : undefined);
    if(!tipo) return [];
    // El botón de la trompeta va inclinado con el instrumento: se mide a la altura de su centro.
    if(tipo==="pistón" && p.anilloSuave){
      const aro=p.vertices.slice(-p.anilloSuave), altura=centroide(aro)[2];
      return [{tipo,cara:aro.map(([x,y]):Vector=>[x,y,altura])}];
    }
    const z = Math.max(...p.vertices.map(v=>v[2]));
    const cara = p.vertices.filter(v=>Math.abs(v[2]-z)<1e-7);
    // Un parche inclinado no tiene una cara a nivel: se toma su anillo de arriba.
    if (cara.length < 3 && p.caraContacto && p.ladosCilindro) return [{tipo,cara:p.vertices.slice(-p.ladosCilindro)}];
    return cara.length >= 3 ? [{tipo,cara}] : [];
  });
  const mundo=aMundo(e);
  return dedos.flatMap((dedo,i)=>{
    let tipo:string|undefined = dedo.pulsa ?? (dedo.apoyoPiston ? "pistón" : undefined);
    if (!dedo.anilloSuave) return [];
    const punto=centroide(dedo.vertices.slice(-dedo.anilloSuave));
    let distancia=Infinity, meta:Vector|undefined;
    const destino=dedo.digitacion;
    if(dedo.respaldo){
      tipo=dedo.respaldo;
      const v=instrumento.find(p=>p.respaldo===tipo)?.vertices;
      if(!v) return [];
      // Rectángulo finito de la cara posterior del mástil o del costado de la caja.
      const [a,b,c]=tipo==="dorso del mástil" ? [v[2],v[3],v[6]]
        : tipo==="borde de bajos" ? [v[1],v[2],v[5]] : [v[0],v[3],v[4]];
      const proyeccion=(fin:Vector)=>{
        const eje=resta(fin,a);
        return escalar(eje,Math.min(1,Math.max(0,producto(resta(punto,a),eje)/producto(eje,eje))));
      };
      meta=sumar(a,sumar(proyeccion(b),proyeccion(c)));
      distancia=largo(resta(punto,meta));
    } else if(destino && "boton" in destino){
      const boton=instrumento.find(p=>p.boton===destino.boton);
      if(!boton?.ladosCilindro) return [];
      tipo=destino.boton;
      meta=centroide(boton.vertices.slice(-boton.ladosCilindro));
      distancia=largo(resta(punto,meta));
    } else if(destino){
      tipo=`cuerda ${total-destino.cuerda}`+(destino.traste ? ` · traste ${destino.traste}` : "");
      // Medir contra segmentos finitos de la cuerda asignada, incluso si otra queda más cerca.
      for(const p of cuerdas) {
        if(p.numeroCuerda!==destino.cuerda) continue;
        const frente=(j:number)=>centroide(p.vertices.slice(j,j+4).sort((a,b)=>a[1]-b[1]).slice(0,2));
        const a=frente(0), eje=resta(frente(4),a);
        const t=Math.min(1,Math.max(0,producto(resta(punto,a),eje)/producto(eje,eje)));
        const q=sumar(a,escalar(eje,t)), d=largo(resta(punto,q));
        if(d<distancia){distancia=d;meta=q;}
      }
    }
    if(!tipo) return [];
    for(const c of caras) if(c.tipo===tipo){
      const q=masCercanoEnPlano(punto,c.cara), d=largo(resta(punto,q));
      if(d<distancia){distancia=d;meta=q;}
    }
    if(!meta) return [];
    const dedoNombre=["índice","medio","anular","meñique","pulgar"][i%5];
    return [{elemento:e.id,nombre,que:`${i<5?"Izq.":"Der."} ${dedoNombre} → ${tipo}`,
      desde:mundo(punto),hasta:mundo(meta),distancia,yema:true}];
  });
}

export interface Aviso { elemento: string; nombre: string; texto: string; lugar: Vector; apoyoParcial?: boolean; exceso?: number; borde?: string; choque?: number }

export interface FichaElemento {
  equilibrio?:{
    flexionCodos?:number[]; flexionRodillas?:number[]; inclinacionMastil?:number; descenso?:number;
    derechaPostura:number; derechaEstatica:number;
    kg:number; masaMusico:number; reaccion:number; centroInstrumento:Vector; centroConjunto:Vector; suelo:Vector;
    margen:number; pieIzquierdo:number; tiras:Traccion[]; apoyoBajos:number; momento:number;
  };
  id: string; nombre: string; tipo: string;
  posicion: Vector; giro: number;
  /** Medidas reales de las piezas en los ejes del elemento (ancho, fondo, alto), en metros. */
  medidas: Vector;
  /** Esquinas de la caja orientada, en coordenadas del escenario. */
  esquinas: Vector[];
  piezas: number;
  musico: boolean;
}

export interface Informe {
  elementos: FichaElemento[];
  cruces: Cruce[];
  internos: Cruce[];
  contactos: Contacto[];
  avisos: Aviso[];
}

/** Desde esta altura sobre la tarima, un equipo que asoma fuera de ella se considera colgado (truss, pantalla, luces). Valor provisional. */
const ALTURA_COLGADO = 2;

export const nombreDe = (e: Elemento) => e.etiqueta || tipos[e.tipo]?.nombre || e.tipo;

function aMundo(e: Elemento) {
  const [coseno,seno]=giroZ([1,0,0],e.giro);
  return (v: Vector): Vector => [
    v[0]*coseno-v[1]*seno+e.x,
    v[0]*seno+v[1]*coseno+e.y,
    v[2]+e.z,
  ];
}

type Montaje = Partial<Record<Parte, Pieza[]>> & {
  flexionCodos?:number[]; manosCentro?: Vector[]; contactos?: Vector[]; boca?: Vector; boquilla?: Vector;
};

function cruzarGrupos(a: PiezaMundo[], b: PiezaMundo[]): { piezas: number; lugar?: Vector } {
  let piezas = 0;
  const lugares: Vector[] = [];
  for (const pa of a) for (const pb of b) {
    if (!solapan(pa.caja, pb.caja)) continue;
    if (!seCruzan(encoger(pa.puntos, TOLERANCIA_CRUCE), encoger(pb.puntos, TOLERANCIA_CRUCE))) continue;
    piezas++;
    const min = [0, 1, 2].map(i => Math.max(pa.caja.min[i], pb.caja.min[i]));
    const max = [0, 1, 2].map(i => Math.min(pa.caja.max[i], pb.caja.max[i]));
    lugares.push([(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]);
  }
  return { piezas, lugar: lugares.length ? centroide(lugares) : undefined };
}

export function analizarPlano(plano: Plano, musicos = plano.mostrarMusicos ?? true): Informe {
  const informe: Informe = { elementos: [], cruces: [], internos: [], contactos: [], avisos: [] };
  const mundo = new Map<string, PiezaMundo[]>();
  const limites = new Map<string, Caja>();
  const tarimas = plano.elementos.filter(t => t.tipo === "tarima");

  for (const e of plano.elementos) {
    const locales = piezasLocales(e, musicos);
    const transformar = aMundo(e);
    // Las comprobaciones externas e internas consultan la misma posición.
    // Reutilizar los vértices y límites solo durante el análisis de este equipo.
    const porPieza = new Map<Pieza,PiezaMundo>();
    const situar = (p:Pieza):PiezaMundo => {
      const previa=porPieza.get(p);
      if(previa) return previa;
      const puntos=p.vertices.map(transformar);
      const actual={puntos,caja:cajaDe(puntos)};
      porPieza.set(p,actual);
      return actual;
    };
    const piezas = locales.filter(p=>p.vertices.length).map(situar);
    mundo.set(e.id, piezas);
    const nombre = nombreDe(e);
    const caja = piezas.length ? limitesPiezas(locales) : { min: [0, 0, 0] as Vector, max: [0, 0, 0] as Vector };
    const esquinas: Vector[] = [];
    for (const z of [caja.min[2], caja.max[2]]) for (const [x, y] of [[caja.min[0], caja.min[1]], [caja.max[0], caja.min[1]], [caja.max[0], caja.max[1]], [caja.min[0], caja.max[1]]])
      esquinas.push(transformar([x, y, z]));
    const montaje = montajeMusico(e, musicos, true) as Montaje | undefined;
    informe.elementos.push({
      id: e.id, nombre, tipo: e.tipo, posicion: [e.x, e.y, e.z], giro: e.giro,
      medidas: [caja.max[0] - caja.min[0], caja.max[1] - caja.min[1], caja.max[2] - caja.min[2]],
      esquinas, piezas: piezas.length, musico: Boolean(montaje),
    });

    // Piso y bordes de la tarima: solo para lo que está sobre ella.
    const total = cajaDe(piezas.flatMap(p => [p.caja.min, p.caja.max]));
    limites.set(e.id,total);
    const piso = pisoEn(plano, e.x, e.y);
    if (e.z >= piso && piezas.length) {
      if (total.min[2] < piso - 0.005) informe.avisos.push({ elemento: e.id, nombre, texto: `atraviesa el piso ${Math.round((piso - total.min[2]) * 1000)} mm`, lugar: [e.x, e.y, piso] });
      // Con zonas alrededor, lo que está entero fuera de la tarima o cuelga por encima de las cabezas se compara con los bordes del plano.
      const conZonas = tieneZonas(plano);
      // Con forma propia o pasarelas se mide cada punto contra el contorno; si no, basta la caja.
      const borde2 = tarimaSimple(plano) ? undefined : bordeTarima(plano);
      const honduras = borde2 && piezas.flatMap(p => p.puntos).map(([x, y]) => honduraEnTarima(plano, borde2, x, y));
      const entra = honduras ? honduras.reduce((a, b) => Math.max(a, b), -Infinity) : Math.min(total.max[0], plano.ancho - total.min[0], total.max[1], plano.fondo - total.min[1]);
      const alrededor = conZonas && entra <= 1e-6;
      const ampliado = alrededor || (conZonas && (Math.max(e.z, total.min[2]) >= ALTURA_COLGADO || plano.alturaEscenario === 0));
      const { x0, x1, y0, y1 } = ampliado ? limitesPlano(plano) : { x0: 0, x1: plano.ancho, y0: 0, y1: plano.fondo };
      const fuera = honduras && !ampliado ? -honduras.reduce((a, b) => Math.min(a, b), Infinity) : Math.max(x0 - total.min[0], y0 - total.min[1], total.max[0] - x1, total.max[1] - y1);
      const borde = !ampliado ? "tarima" : plano.publico && total.max[1] <= 1e-6 ? "zona de público" : "zona que rodea la tarima";
      if (!ampliado && piso < 0 && total.min[2] < -0.01) {
        // Apoyado en el piso de afuera, pero con parte del cuerpo dentro del bloque de la tarima.
        if (entra > 0.01) informe.avisos.push({ elemento: e.id, nombre, choque: entra, texto: `se mete ${Math.round(entra * 100)} cm en la tarima`, lugar: [e.x, e.y, 0] });
      } else if (fuera > 0.01) informe.avisos.push({ elemento: e.id, nombre, exceso: fuera, borde, texto: `sale de la ${borde} ${Math.round(fuera * 100)} cm`, lugar: [e.x, e.y, 0] });
      if (e.z > piso && e.tipo !== "tarima" && !sePisa(e.tipo)) {
        const nivel = tarimas.filter(t => Math.abs(t.z + t.alto - e.z) < 1e-6);
        if (nivel.some(t => sobreTablero(t, e.x, e.y))) {
          // Comprobar solo la base, admitiendo apoyos repartidos entre módulos contiguos.
          const punto = piezas.filter(p => p.caja.min[2] <= total.min[2] + .005)
            .flatMap(p => p.puntos).find(([x,y,z]) => z <= total.min[2] + .005 &&
              !nivel.some(t => sobreTablero(t, x, y, TOLERANCIA_CRUCE)));
          if (punto) informe.avisos.push({ elemento: e.id, nombre, apoyoParcial: true,
            texto: "tiene parte de la base fuera de la tarima auxiliar", lugar: punto });
        }
      }
    }

    if (!montaje) continue;
    const tiras=locales.flatMap(p=>p.traccion ? [p.traccion] : []);
    const carga=tiras.length ? cargaInstrumento(e.tipo,montaje.instrumento ?? [],movimiento(e)) : undefined;
    if(carga){
      const balance=equilibrio(carga,montaje.cuerpo ?? []);
      if(balance){
        const apoyoBajos=carga.apoyoBajos ? cargaVertical(carga)-tiras.reduce((s,t)=>s+t.vertical,0) : 0;
        const brazo=carga.apoyoBajos ? carga.apoyoBajos[0]-carga.centro[0] : 0;
        const {centro,margen,pieIzquierdo}=balance;
        const puente=montaje.instrumento?.find(p=>p.herraje?.startsWith("puente"));
        const cabeza=montaje.instrumento?.find(p=>p.clavijero);
        const eje=puente && cabeza && resta(centroide(cabeza.vertices.slice(0,8)),centroide(puente.vertices));
        informe.elementos.at(-1)!.equilibrio={flexionCodos:montaje.flexionCodos,descenso:movimiento(e)?.descenso,
          flexionRodillas:e.tipo==="bajo" || e.tipo==="acordeon" ? flexionRodillas(montaje.cuerpo??[]) : undefined,
          derechaPostura:balance.derechaPostura,derechaEstatica:balance.derechaEstatica,
          inclinacionMastil:eje ? Math.atan2(eje[2],eje[0])*180/Math.PI : undefined,kg:carga.kg,masaMusico:balance.masaMusico,reaccion:balance.reaccion,tiras,apoyoBajos,margen,pieIzquierdo,
          centroInstrumento:transformar(carga.centro),centroConjunto:transformar(centro),
          suelo:transformar(balance.suelo),momento:tiras.reduce((s,t)=>s+t.momento,brazo*apoyoBajos)};
      }
    }
    informe.contactos.push(...contactosDeYemas(montaje,e,nombre));
    const grupo = (parte: Parte) => (montaje[parte] ?? []).flatMap((p):PiezaMundo[] => {
      if(!p.vertices.length) return [];
      const pieza=situar(p);
      // Una sola envolvente convexa llena el hueco detrás de la rodilla.
      const n = p.anilloSuave;
      if (!p.piernaFlexionada || !n) return [{ ...pieza, parte }];
      return Array.from({length: pieza.puntos.length/n - 1}, (_,i) => {
        const puntos=pieza.puntos.slice(i*n,(i+2)*n);
        return {puntos,caja:cajaDe(puntos),parte};
      });
    });
    // Dentro del músico: el cuerpo contra el instrumento y el asiento. Las manos agarran el instrumento a propósito.
    const cuerpo = grupo("cuerpo"), objeto = [...grupo("instrumento"), ...grupo("asiento")];
    const dentro = cruzarGrupos(cuerpo, objeto);
    if (dentro.piezas && dentro.lugar) informe.internos.push({ a: e.id, b: e.id, nombreA: nombre, nombreB: "su instrumento", piezas: dentro.piezas, lugar: dentro.lugar, interno: true });
    const manos = (montaje.manosCentro ?? []).map(transformar), destinos = (montaje.contactos ?? []).map(transformar);
    manos.forEach((mano, i) => {
      const hasta = destinos[i];
      if (hasta) informe.contactos.push({ elemento: e.id, nombre, que: i === 0 ? "mano 1 → contacto" : "mano 2 → contacto", desde: mano, hasta, distancia: largo(resta(hasta, mano)) });
    });
    if (montaje.boca && montaje.boquilla) {
      const boca = transformar(montaje.boca), boquilla = transformar(montaje.boquilla);
      informe.contactos.push({ elemento: e.id, nombre, que: "boquilla", desde: boca, hasta: boquilla, distancia: largo(resta(boquilla, boca)) });
    }
  }

  const lista = plano.elementos;
  for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
    const a = lista[i], b = lista[j];
    // Descartar conjuntos separados antes de comparar cada pieza del montaje.
    if (!solapan(limites.get(a.id)!,limites.get(b.id)!)) continue;
    const r = cruzarGrupos(mundo.get(a.id)!, mundo.get(b.id)!);
    if (r.piezas && r.lugar) informe.cruces.push({ a: a.id, b: b.id, nombreA: nombreDe(a), nombreB: nombreDe(b), piezas: r.piezas, lugar: r.lugar });
  }
  return informe;
}
