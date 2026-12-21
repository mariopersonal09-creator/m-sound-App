import { mapaPiel, texturaPiel } from "./stage-plot-piel.ts";
import { rugosidadMetal, texturaTorno, reflejoTubular, tubosDelInstrumento, type TuboReflector } from "./stage-plot-reflejos.ts";
import { detallarTubo, suavizarPerfilMetal } from "./stage-plot-metales.ts";
import { pintarSuperficie } from "./stage-plot-paneles.ts";
import { pintarHerraje, proyectarBarniz } from "./stage-plot-luteria.ts";
import { atarMazos, organizarPiso, type Accesorio } from "./stage-plot-organizacion.ts";
import { carril, indiceCruces } from "./stage-plot-cruces-cables.ts";
import { mapaApoyos, rodearApoyos, bordeTarima } from "./stage-plot-apoyos.ts";
import { pintarPanel } from "./stage-plot-gabinetes.ts";
import { holgura, prepararTendidos, type Tendido } from "./stage-plot-tendidos.ts";
import { acabadoInstrumento, tramaAltavoz, detallePanel } from "./stage-plot-materiales.ts";
import { caja, equipo, limitesMontaje, montajeMusico, type Pieza } from "./stage-plot-equipo.ts";
import { limitesPiezas } from "./stage-plot-poses.ts";
import { contiene, crearCamara, cruz, detrasDeTarima, escalar, giroZ, producto, restar, sumar, unidad, type Camara, type Pantalla, type Vector, type Vista3d } from "./stage-plot-espacio.ts";
import { apoyoEnPiso, fotoEnRotulo, iluminarCara, rotuloVisible, ubicarRotulo, type Apoyo, type CajaRotulo } from "./stage-plot-acabado-3d.ts";
import { musicoVisible, etiquetaElemento, limitesEncuadre, pisoEn, tieneZonas, tipos, type Elemento, type Plano } from "./stage-plot-modelo.ts";
import { dibujarZonas3d } from "./stage-plot-zonas-3d.ts";
import { doc, etiquetaDocumento, texto } from "./stage-plot-idioma.ts";
import { colorDeGrupo, conUnidad, dibujarEscucha, dimensionesDelPlano, letraDibujo } from "./stage-plot-lienzo.ts";
import { fotoEnVista } from "./stage-plot-simbolos.ts";
import { subdividirPerfil, refinarContorno, relieveDorso, relieveTenar, unirNudillo, unirMangas } from "./stage-plot-humano.ts";

interface Cara {
  superficieSuave?: boolean;
  mapaPiel?: DOMMatrix2DInit;
  pulido?: boolean;
  contorno: Vector[];
  abertura?: Vector[];
  profundidad: number;
  color: string;
  degradado?: CanvasGradient;
  contactos?: CanvasGradient[];
  tejido?: CanvasPattern;
  herraje?: Pieza["herraje"];
  superficie?: Pieza["superficie"];
  barniz?:CanvasPattern;
  panel?: Pieza["panel3d"];
  mando?: Pieza["frente"];
  elemento?: Elemento;
}

interface Etiqueta extends CajaRotulo {
  elemento: Elemento;
}

interface Opciones {
  ancho: number;
  alto: number;
  etiquetas: boolean;
  guias: boolean;
  haces?: boolean;
  fotos?: boolean;
  musicos?: boolean;
  camaraFija?: Camara;
  seleccionado?: string;
  titulo?: string;
  /** Paleta y letra del documento. Si falta, la decide el título. */
  documento?: boolean;
}

const hacesPorTipo = {
  luz: { apertura: 0.25, color: "#c1c6ff" }, parLed: { apertura: 0.31, color: "#6edaff" }, beam: { apertura: 0.085, color: "#aee5ff" },
  wash: { apertura: 0.42, color: "#bb99ff" }, blinder: { apertura: 0.48, color: "#ffd191" }, barraLed: { apertura: 0.27, color: "#86bdff" },
};

interface Foco {
  origen: Vector;
  suelo: Vector;
  frente: Vector;
  lateral: Vector;
  radio: number;
  color: string;
  canales: number[];
}

// Los haces visibles y los reflejos comparten lente, apertura y punto de destino.
export function focosDelPlano(plano: Plano): Foco[] {
  const focos: Foco[] = [];
  for (const equipo of plano.elementos) {
    if (!Object.hasOwn(hacesPorTipo, equipo.tipo)) continue;
    const { apertura, color } = hacesPorTipo[equipo.tipo as keyof typeof hacesPorTipo];
    const origen = sumar([equipo.x, equipo.y, equipo.z + equipo.alto * .59], giroZ([0, -equipo.fondo / 2, 0], equipo.giro));
    const frente = giroZ([0, -1, 0], equipo.giro);
    const lateral = giroZ([1, 0, 0], equipo.giro);
    const avance = Math.max(1.2, origen[2] * .88);
    const suelo = sumar([origen[0], origen[1], .007], escalar(frente, avance));
    if (tieneZonas(plano)) suelo[2] += pisoEn(plano, suelo[0], suelo[1]);
    const radio = avance * apertura;
    const canales = [1,3,5].map(i => parseInt(color.slice(i,i+2),16)/255);
    focos.push({origen,suelo,lateral,frente,radio,color,canales});
  }
  return focos;
}

export function aporteEspecular(focos: Foco[], punto: Vector, reflejo: Vector, exponente: number) {
  const aporte = [0,0,0];
  for (const f of focos) {
    const desde = restar(punto,f.origen);
    const t = desde[2] / (f.suelo[2]-f.origen[2]);
    if (t <= 0 || t > 1) continue;
    const separacion = restar(desde,escalar(restar(f.suelo,f.origen),t));
    const radio = f.radio*(.22+.78*t);
    const borde = (producto(separacion,f.lateral)/radio)**2 + (producto(separacion,f.frente)/(1.27*radio))**2;
    if (borde >= 1) continue;
    const d2 = producto(desde,desde);
    const coseno = -producto(desde,reflejo)/Math.sqrt(d2);
    if (coseno <= 0) continue;
    const intensidad = 245*(1-borde)**2 * Math.min(1,coseno)**exponente / (1+.13*d2);
    for (let k=0;k<3;k++) aporte[k] += intensidad*f.canales[k];
  }
  return aporte;
}

interface CapaLuz {
  profundidad: number;
  /** La tarima principal la tapa: va antes que ella. */
  tapada?: boolean;
  pintar: () => void;
}

/** Los charcos van aparte: el de la tarima se pinta sobre ella y el del recinto, antes, para que ella lo tape. */
function representarHaces(ctx: CanvasRenderingContext2D, camara: Camara, focos: Foco[]) {
  const charcos: { fuera: boolean; pintar: () => void }[] = [];
  const luces: CapaLuz[] = [];
  for (const {origen,suelo,lateral,frente,radio,color} of focos) {
    const emisor = camara.proyectar(origen), centro = camara.proyectar(suelo);
    const ejeX = camara.proyectar(sumar(suelo, escalar(lateral, radio * 1.65)));
    const ejeY = camara.proyectar(sumar(suelo, escalar(frente, radio * 2.1)));
    if (!emisor || !centro || !ejeX || !ejeY) continue;
    const dx = centro[0] - emisor[0], dy = centro[1] - emisor[1], largo = Math.hypot(dx, dy);
    if (largo < 1) continue;
    const halo = (x: number, y: number, r: number, intensidad: string) => {
      const luz = ctx.createRadialGradient(x, y, 0, x, y, r);
      luz.addColorStop(0, color + intensidad);
      luz.addColorStop(.48, color + "33");
      luz.addColorStop(1, color + "00");
      ctx.fillStyle = luz;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    };
    charcos.push({ fuera: suelo[2] < 0, pintar() {
      ctx.save();
      ctx.transform(ejeX[0] - centro[0], ejeX[1] - centro[1], ejeY[0] - centro[0], ejeY[1] - centro[1], centro[0], centro[1]);
      halo(0, 0, 1, "8a");
      ctx.restore();
    } });
    // Intercalar la luz con las caras opacas conserva la pantalla detrás y los músicos delante.
    const ancho = Math.max(2, Math.hypot(ejeX[0] - centro[0], ejeX[1] - centro[1]) / 1.65);
    const lente = Math.max(1, ancho * .22);
    const capas = 12;
    for (let i = 0; i < capas; i++) {
      const t = (i + .5) / capas;
      const r = lente + (ancho - lente) * t;
      luces.push({ profundidad: emisor[2] + (centro[2] - emisor[2]) * t, pintar() {
        ctx.save();
        ctx.translate(emisor[0], emisor[1]);
        ctx.rotate(Math.atan2(dy, dx));
        const haz = ctx.createLinearGradient(0, -r, 0, r);
        haz.addColorStop(0, color + "00");
        haz.addColorStop(.5, color);
        haz.addColorStop(1, color + "00");
        ctx.globalAlpha = .48 * (1 - t) + .08;
        ctx.fillStyle = haz;
        ctx.fillRect(i * largo / capas, -r, largo / capas + .4, 2 * r);
        ctx.restore();
      } });
    }
    luces.push({ profundidad: emisor[2] - .06, pintar: () => halo(emisor[0], emisor[1], Math.max(8, lente * 5), "ad") });
  }
  return { luces: luces.sort((a, b) => b.profundidad - a.profundidad), charcos };
}

function trazado(ctx: CanvasRenderingContext2D, contorno: Vector[]) {
  ctx.beginPath();
  ctx.moveTo(contorno[0][0], contorno[0][1]);
  for (const [x, y] of contorno.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
}

function linea(ctx: CanvasRenderingContext2D, camara: Camara, a: Vector, b: Vector, color: string, ancho = 1) {
  const inicio = camara.proyectar(a);
  const fin = camara.proyectar(b);
  if (!inicio || !fin) return;
  ctx.beginPath();
  ctx.moveTo(inicio[0], inicio[1]);
  ctx.lineTo(fin[0], fin[1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = ancho;
  ctx.stroke();
}

interface VolumenMano { centro: Vector; radio: number; piel: Vector; tramo?:Vector; radioFin?:number }

// Aproximar las falanges y la palma con volúmenes locales del mismo músico.
// La huella del reflejo se ensancha con la rugosidad y la distancia.
export function reflejoDeMano(volumenes: VolumenMano[], punto: Vector, r: Vector, rugosidad: number) {
  let peso = 0, piel: Vector | undefined, profundidad=Infinity, luz=1, impacto=false;
  for (const v of volumenes) {
    let x=v.centro[0]-punto[0], y=v.centro[1]-punto[1], z=v.centro[2]-punto[2];
    let distancia=x*r[0]+y*r[1]+z*r[2], radio=v.radio;
    // Proyectar la falange sobre el plano perpendicular al rayo y buscar
    // su punto más cercano. La sección disminuye hacia la yema.
    if(v.tramo){
      const d=v.tramo, axial=producto(d,r);
      if(Math.max(distancia,distancia+axial)<=0 || Math.min(distancia,distancia+axial)>.36) continue;
      const lateral2=producto(d,d)-axial*axial;
      const t=lateral2>1e-12 ? Math.max(0,Math.min(1,
        (distancia*axial-x*d[0]-y*d[1]-z*d[2])/lateral2)) : (axial<0 ? 1 : 0);
      x+=d[0]*t; y+=d[1]*t; z+=d[2]*t;
      distancia+=axial*t;
      radio+=((v.radioFin ?? radio)-radio)*t;
    }
    if (distancia<=0 || distancia>.36) continue;
    const perpendicular2=Math.max(0,x*x+y*y+z*z-distancia*distancia);
    const ancho2=radio*radio+(distancia*rugosidad)**2;
    if (perpendicular2>2*ancho2) continue;
    const valor = (1-perpendicular2/(2*ancho2))**2*radio*radio/ancho2;
    // La superficie visible más cercana oculta los dedos que quedan detrás.
    // Fuera del contorno físico solo contribuye la difusión del acabado.
    const h=Math.sqrt(Math.max(0,radio**2-perpendicular2));
    const entrada=distancia-h;
    const toca=h>0 && entrada>0;
    if(toca ? impacto && entrada>=profundidad : impacto || valor<=peso) continue;
    impacto=toca;
    profundidad=entrada;
    piel=v.piel;
    peso=valor;
    const nz=(entrada*r[2]-z)/radio;
    const nx=(entrada*r[0]-x)/radio;
    luz=.77+.29*Math.max(-.7,Math.min(1,.88*nz-.47*nx));
  }
  return piel && {piel,peso,luz,distancia:profundidad};
}

function tonoMetal(centro:Vector,N:Vector,vista:Vector,base:number[],luz:number,
    focos:Foco[],manos:VolumenMano[],tubos:TuboReflector[],eje?:Vector) {
  const reflejo=restar(escalar(N,2*producto(vista,N)),vista);
  // El suelo oscuro corta el reflejo del cielo. Dos fuentes largas,
  // una cálida y otra fría, se desplazan con el ángulo de observación.
  const [x,y,z]=reflejo;
  const banda=(d:number,w:number)=>Math.exp(-((d/w)**2));
  const cielo=.5+.5*Math.tanh((z+.09)*9);
  const calido = base[0]>base[2]+35;
  const rugosidad = rugosidadMetal(calido,vista,N,eje);
  const mano = manos.length ? reflejoDeMano(manos,centro,reflejo,rugosidad) : undefined;
  const vecino = tubos.length ? reflejoTubular(tubos,centro,reflejo,rugosidad) : undefined;
  const frontal=banda(.78*x-.46*y+.43*z-.32,.059+rugosidad*.67);
  const lateral=banda(.71*x+.68*y-.19*z+.48,.046+rugosidad*.6);
  const cenital=banda(z-.63,.21);
  // Franja oscura en el horizonte del escenario y reflejo frío del
  // borde superior del telón, difuminados según el acabado.
  const horizonte=banda(z+.06,.055+.54*rugosidad);
  const contraluz=banda(z-.21,.032+.4*rugosidad)*(.55+.45*x);
  const tono=.29+.46*cielo+.22*cenital+.29*frontal+.17*lateral-.14*horizonte;
  const nitidez=Math.sqrt((calido ? .16 : .09)/rugosidad);
  const blanco=(frontal**3*102+lateral**2*78)*nitidez+cenital**3*47;
  const brillo = focos.length ? aporteEspecular(focos,centro,reflejo,calido ? 14 : 28) : undefined;
  // La luz que llega desde otro tubo depende de su curvatura y del
  // hemisferio que refleja. El segundo rebote es más difuso que el primero.
  const r=vecino?.rebote;
  const retorno=r ? .44+.39*(.5+.5*Math.tanh((r[2]+.09)*6))
    +.4*banda(.78*r[0]-.46*r[1]+.43*r[2]-.32,.18+rugosidad)
    +.23*banda(.71*r[0]+.68*r[1]-.19*r[2]+.48,.15+rugosidad) : .75;
  const secundario=r && focos.length && vecino
    ? aporteEspecular(focos,sumar(centro,escalar(reflejo,vecino.distancia)),r,calido ? 9 : 17)
    : undefined;
  const pesoMano=mano && vecino && vecino.distancia<mano.distancia
    ? mano.peso*(1-vecino.peso) : mano?.peso ?? 0;
  const rasante = (1-Math.abs(producto(N,vista)))**5;
  return base.map((c,k)=>{
    // Fresnel por canal. El borde refleja el mismo entorno que el centro
    // de la pared, incluso cuando el rayo termina en sombra.
    const tinte=c+(255-c)*rasante;
    const ambiente = tinte*tono+blanco+(.5+k*.35)*lateral*19+contraluz*(46+8*k);
    const directo = (brillo?.[k] ?? 0)*(.62+.38*tinte/255);
    const rebote = vecino ? vecino.peso*.7*((vecino.color[k]*retorno+(secundario?.[k] ?? 0)*.65)*(.49+.51*tinte/255)-ambiente-directo) : 0;
    const fondo = ambiente+directo+rebote;
    const reflejado = mano ? fondo+pesoMano*.74*(mano.piel[k]*mano.luz*(.5+.44*tinte/255)-fondo) : fondo;
    // Comprimir los máximos de forma continua para conservar el tono
    // en los bordes de los destellos, incluso bajo varios focos.
    const canal=luz*reflejado;
    return Math.round(canal<213 ? canal : 255-42*Math.exp((213-canal)/42));
  });
}

// Normales compartidas de las secciones de piel y tela. Las tapas se mantienen
// planas para no arrastrar su iluminación al contorno de la prenda.
function tonosDeAnillos(p: Pieza, n: number, color: number[], camara: Camara, focos: Foco[], manos: VolumenMano[], nudillos: Vector[] = [], ejeMuneca?:Vector, tubos:TuboReflector[]=[]) {
  const v = p.vertices;
  return v.map((centro, i) => {
    const antes = i % n ? i - 1 : i + n - 1;
    const despues = (i + 1) % n ? i + 1 : i - n + 1;
    const tangente = restar(v[despues], v[antes]);
    const costura = (p.unionMuneca==="inicio" && i<n) || (p.unionMuneca==="fin" && i>=v.length-n);
    let eje = costura && ejeMuneca ? ejeMuneca : restar(v[i + n] ?? centro, v[i - n] ?? centro);
    if(p.acabado==="rostro"){
      // Mantener el mismo ancho de suavizado al subdividir la piel en primer plano.
      const paso=(p.pasoPerfil??1)*n;
      const amplio=restar(v[i+2*paso]??v[i+paso]??centro,v[i-2*paso]??v[i-paso]??centro);
      eje=sumar(escalar(eje,.38),escalar(amplio,.31/(p.pasoPerfil??1)));
    }
    if((p.torneado || p.bordePabellon) && i>=n && i+n<v.length){
      // El tramo largo no debe arrastrar la normal del bisel corto.
      const a=restar(centro,v[i-n]), b=restar(v[i+n],centro);
      const la=Math.hypot(...a), lb=Math.hypot(...b);
      if(la>1e-9 && lb>1e-9) eje=sumar(escalar(a,1/la),escalar(b,1/lb));
    }
    const normal = cruz(tangente, eje);
    const luz = p.sombraAros?.[Math.floor(i/n)] ?? 1;
    const angulo = 2*Math.PI*(i%n)/n;
    const fila = Math.floor(i/n)/(p.pasoPerfil??1);
    const filas=1+(v.length/n-1)/(p.pasoPerfil??1);
    let base = color;
    let brilloPiel=0;
    if (p.yema && n>=16 && fila>=filas-(p.pulgar ? 8 : 7)) {
      // Placa ungueal en la cara dorsal de la última falange.
      const t = (fila-filas+4.4)/1.85;
      const placa = Math.max(0,Math.min(1,(Math.sin(angulo)-(p.pulgar ? .68 : .74)-.18*t*t)*7));
      base = color.map((c,k)=>c+([242,180,165][k]-c)*(.37+.08*Math.max(0,1-Math.abs(fila-filas+3)))*placa);
      if (placa>0 && camara.haciaCamara && Math.hypot(...normal)>1e-10) {
        const vista=camara.posicion ? unidad(restar(camara.posicion,centro)) : camara.haciaCamara;
        const mitad=unidad(sumar(vista,[-.35,-.45,.82]));
        brilloPiel=.19*placa*Math.max(0,producto(unidad(normal),mitad))**26;
      }
    } else if (p.acabado === "rostro" || p.acabado === "oreja") {
      // Rubor difuso sobre el relieve, fijo en la malla al rotar el modelo.
      const rubor = p.acabado === "oreja" ? .60 :
        Math.exp(-(((fila-9)/1.5)**2+((Math.abs(Math.cos(angulo))-.56)/.25)**2))*Math.max(0,-Math.sin(angulo));
      const u=Math.abs(Math.cos(angulo));
      const sombra=p.acabado==="rostro" ? Math.max(0,-Math.sin(angulo))*(
        .13*Math.exp(-(((fila-11.5)/.99)**2+((u-.37)/.22)**2))+
        .14*Math.exp(-(((fila-8.65)/.65)**2+(u/.16)**2))+
        .095*Math.exp(-(((fila-6.45)/.45)**2+(u/.21)**2))) : 0;
      base = [color[0]+12*rubor,color[1]-10*rubor,color[2]-8*rubor].map(c=>c*(1-sombra));
    } else if (p.acabado === "nariz") {
      // Las narinas se sombrean sobre la cara inferior de cada aleta,
      // de modo que la punta las oculte cuando se mira desde arriba.
      const frente=Math.max(0,-Math.sin(angulo));
      const fosa=Math.exp(-(((fila-1.85)/.74)**2+((Math.abs(Math.cos(angulo))-.53)/.20)**2))*frente;
      const punta=Math.exp(-(((fila-4.6)/1.85)**2))*frente**5;
      base=[color[0]+6*punta,color[1]-4*punta,color[2]-3*punta].map(c=>c*(1-.8*fosa));
      brilloPiel=.026*punta;
    } else if (p.acabado === "pelo") {
      const onda=p.texturaCabello==="rapado" ? 0 : .12*Math.cos(angulo*9+.72*fila)+.07*Math.sin(angulo*5-.23*fila);
      base = color.map(c=>c*(.86+.14*Math.min(1,fila/2)+onda));
      brilloPiel=.055*Math.exp(-(((fila-2.8-.64*Math.sin(angulo*3))/1.25)**2));
    }
    if (p.pulido && camara.haciaCamara && Math.hypot(...normal)>1e-10) {
      const vista=camara.posicion ? unidad(restar(camara.posicion,centro)) : camara.haciaCamara;
      const N=unidad(normal);
      return tonoMetal(centro,N,vista,base,luz,focos,manos,tubos,eje);
    }
    let N:Vector = Math.hypot(...normal)>1e-10 ? unidad(normal) : [0,0,1];
    if(p.acabado==="nariz"){
      // Fundir las normales laterales del puente con el plano de las mejillas.
      // El eje se obtiene de la base, que gira junto con la cabeza.
      const frente=unidad(restar(v[3*n/4],v[n/4])), lado=unidad(restar(v[0],v[n/2]));
      const borde=Math.abs(Math.cos(angulo));
      const piel=unidad(sumar(frente,escalar(lado,.18*Math.cos(angulo))));
      const mezcla=Math.min(.98,.13+.08*Math.max(0,fila-4)+
        Math.min(1,Math.max(0,(fila-3)/3))*1.4*borde**2);
      N=unidad(sumar(escalar(N,1-mezcla),escalar(piel,mezcla)));
    }
    if ((p.yema || p.unionMuneca) && camara.haciaCamara) {
      const vista=camara.posicion ? unidad(restar(camara.posicion,centro)) : camara.haciaCamara;
      const rasante=(1-Math.min(1,Math.abs(producto(N,vista))))**3;
      // Luz cálida en el borde fino de la piel, más visible en las yemas.
      const rebote=rasante*(p.yema ? 1 : .55);
      base=[base[0]+15*rebote,base[1]+6*rebote,base[2]+4*rebote];
      brilloPiel+=.025*rasante;
    }
    const tono = iluminarCara(luz === 1 ? base : base.map(c => c*luz), N, (p.brillo ?? 0)+brilloPiel);
    // Unificar la luz de las dos superficies donde nace cada dedo.
    if ((p.yema || p.unionMuneca==="inicio") && nudillos.length) {
      let d2 = Infinity;
      const relieve: Vector = [0,0,0];
      for (const q of nudillos) {
        const x=centro[0]-q[0], y=centro[1]-q[1], z=centro[2]-q[2];
        const distancia = x*x+y*y+z*z;
        d2 = Math.min(d2,distancia);
        if (distancia>.0016) continue;
        const peso = Math.exp(-distancia/.00021);
        relieve[0]+=x*peso;
        relieve[1]+=y*peso;
        relieve[2]+=z*peso;
      }
      if (d2>.001 || Math.hypot(...relieve)<1e-7) return tono;
      const comun = iluminarCara(color,unidad(relieve));
      const mezcla = Math.exp(-((Math.max(0,d2-.00024)/.00023)**2));
      // Reservar el detalle local para el dorso. En la intersección
      // el sombreado debe ser idéntico en la palma y en la falange.
      const detalle=p.unionMuneca==="inicio" && fila<6
        ? .35*Math.max(0,-Math.sin(angulo))*(1-fila/6) : 0;
      return tono.map((c,k)=>Math.round(c+(.62*comun[k]+.35*color[k]-c)*mezcla*(1-detalle)));
    }
    return tono;
  });
}

// Tomar la luz de la piel contigua al puente nasal antes de pintar los
// polígonos. Así el borde de la malla no deja escalones en el entrecejo.
function fundirPuente(nariz:Pieza,tonos:number[][],cara:{pieza:Pieza;tonos:number[][]},frente:Vector){
  const n=cara.pieza.anilloSuave!, paso=cara.pieza.pasoPerfil ?? 1;
  const muestras:number[]=[];
  for(let fila=8*paso;fila<=14*paso;fila++){
    for(let j=Math.floor(.69*n);j<=Math.ceil(.81*n);j++) muestras.push(fila*n+j);
  }
  const m=nariz.anilloSuave!;
  const escala=Math.hypot(...restar(nariz.vertices[3*m/4],nariz.vertices[m/4]));
  const radio2=(1.8*escala)**2;
  nariz.vertices.forEach(([x,y,z],i)=>{
    if(i%m<m/2) return;
    let peso=0,profundidad=0,r=0,g=0,b=0;
    for(const j of muestras){
      const p=cara.pieza.vertices[j];
      const dx=x-p[0],dy=y-p[1],dz=z-p[2];
      const d2=dx*dx+dy*dy+dz*dz;
      if(d2>=radio2) continue;
      const w=(1-d2/radio2)**3;
      const c=cara.tonos[j];
      r+=w*c[0]; g+=w*c[1]; b+=w*c[2]; peso+=w;
      profundidad+=w*(dx*frente[0]+dy*frente[1]+dz*frente[2]);
    }
    if(!peso) return;
    const t=Math.max(0,Math.min(1,(profundidad/peso/escala-.19)/.9));
    const relieve=t*t*(3-2*t);
    tonos[i]=[r,g,b].map((valor,k)=>Math.round(valor/peso*(1-relieve)+tonos[i][k]*relieve));
  });
}

// Aproximación lineal del sombreado de los cuatro vértices en pantalla.
// Se omiten los degradados subpíxel y los de contraste imperceptible.
function sombrear(ctx: CanvasRenderingContext2D, cara: Cara, tonos: number[][]) {
  const v = cara.contorno;
  const luminosidad = tonos.map(([r,g,b]) => .3*r + .59*g + .11*b);
  const claro = Math.max(...luminosidad), oscuro = Math.min(...luminosidad);
  const media = [0,1,2].map(k => Math.round(tonos.reduce((s,t) => s+t[k],0)/tonos.length));
  cara.color = `rgb(${media.join(",")})`;
  if (claro - oscuro < (cara.pulido ? 2 : 4)) return;
  const dx = v[2][0]-v[0][0], dy = v[2][1]-v[0][1];
  const ultimo = v.length-1;
  const ex = v[ultimo][0]-v[1][0], ey = v[ultimo][1]-v[1][1];
  const det = dx*ey - dy*ex;
  if (Math.abs(det) < (cara.pulido ? .45 : cara.superficieSuave ? 4 : 12)) return;
  const a = luminosidad[2]-luminosidad[0], b = luminosidad[ultimo]-luminosidad[1];
  const gx = (a*ey-b*dy)/det, gy = (b*dx-a*ex)/det;
  const magnitud = gx*gx + gy*gy;
  if (magnitud < 1e-8) return;
  const i = luminosidad.indexOf(oscuro), j = luminosidad.indexOf(claro);
  const [x,y] = v[i], paso = (claro-oscuro)/magnitud;
  const gradiente = ctx.createLinearGradient(x,y,x+gx*paso,y+gy*paso);
  gradiente.addColorStop(0, `rgb(${tonos[i].join(",")})`);
  gradiente.addColorStop(1, `rgb(${tonos[j].join(",")})`);
  cara.degradado = gradiente;
}

// Una muestra de sarga de bajo contraste, solo perceptible en primer plano.
let sarga: CanvasPattern | undefined;
function tejido(ctx: CanvasRenderingContext2D) {
  if (sarga || typeof document === "undefined" || !ctx.createPattern) return sarga;
  const muestra = document.createElement("canvas");
  muestra.width = muestra.height = 6;
  const hilo = muestra.getContext("2d");
  if (!hilo) return;
  for (let y=0; y<6; y++) for (let x=0; x<6; x++) {
    hilo.fillStyle = (x+y)%3 === 0 ? "#ffffff0c" : (x-y)%2 ? "#10091009" : "#00000000";
    hilo.fillRect(x,y,1,1);
  }
  sarga = ctx.createPattern(muestra,"repeat") ?? undefined;
  return sarga;
}

function superficie(camara: Camara, piezas: Pieza[], elemento?: Elemento, ctx?: CanvasRenderingContext2D, focos: Foco[] = []): Cara[] {
  const caras: Cara[] = [];
  // La sombra pertenece a la superficie receptora y se oculta con ella.
  const yemas = ctx ? piezas.flatMap(p => {
    if (!p.yema || !p.anilloSuave) return [];
    const aro = p.vertices.slice(-p.anilloSuave);
    const centro = escalar(aro.reduce(sumar),1/aro.length);
    const radio = Math.hypot(...restar(aro[0],centro))*6;
    const q = camara.proyectar(centro);
    if (!q) return [];
    const r = Math.max(...[[radio,0,0],[0,radio,0],[0,0,radio]].map(d => {
      const v = camara.proyectar(sumar(centro,d as Vector));
      return v ? Math.hypot(v[0]-q[0],v[1]-q[1]) : 0;
    }));
    return r > 1.5 ? [{centro,q,r,radio}] : [];
  }) : [];
  const tubos=ctx ? tubosDelInstrumento(piezas) : [];
  const manos: VolumenMano[] = [];
  const nudillos: Vector[] = [];
  if (yemas.length) for (const p of piezas) {
    const n = p.anilloSuave;
    if (!n || (!p.yema && !p.unionMuneca)) continue;
    const rgb = parseInt(p.color.slice(1),16);
    const piel:Vector = [rgb>>16,(rgb>>8)&255,rgb&255];
    if (p.yema) nudillos.push(escalar(p.vertices.slice(0,n).reduce(sumar),1/n));
    if (p.pulgar) {
      for (const fila of [1,2]) nudillos.push(escalar(p.vertices.slice(fila*n,(fila+1)*n).reduce(sumar),1/n));
    }
    let previo: VolumenMano|undefined;
    const palma=p.unionMuneca==="inicio";
    for (const fila of p.yema ? [0,3,4,6] : palma ? [0,2,3,4] : [0,2,p.vertices.length/n-1]) {
      const aro = p.vertices.slice(fila*n,(fila+1)*n);
      if (aro.length!==n) continue;
      const centro = escalar(aro.reduce(sumar),1/n);
      const semieje=restar(aro[0],centro);
      const radio=Math.hypot(...semieje)*(p.yema ? 1 : .86);
      if (palma) {
        // Sección transversal aplanada en vez de una esfera que sobresale del dorso.
        const espesor=Math.hypot(...restar(aro[2],aro[n-2]))/(2*Math.sin(4*Math.PI/n));
        const lateral=escalar(semieje,Math.max(0,1-espesor/Math.hypot(...semieje)));
        manos.push({centro:restar(centro,lateral),tramo:escalar(lateral,2),radio:espesor,piel});
      }
      else if (previo) manos.push({...previo,tramo:restar(centro,previo.centro),radioFin:radio});
      previo={centro,radio,piel};
    }
  }
  let tela:CanvasPattern|undefined,rejilla:CanvasPattern|undefined,pintura:CanvasPattern|undefined;
  const frentes: Partial<Record<"agudos"|"bajos",number>> = {};
  // El mismo eje en ambas mitades de la muñeca evita un corte de luz en el puño.
  const ejesMuneca = new Map<Pieza,Vector>();
  const centroAro = (p:Pieza,k:number) => {
    const n=p.anilloSuave!;
    return escalar(p.vertices.slice(k*n,(k+1)*n).reduce(sumar),1/n);
  };
  const palmas = piezas.filter(p=>p.unionMuneca==="inicio" && p.anilloSuave);
  const pulgares = piezas.filter(p=>p.pulgar && p.anilloSuave);
  const brazos = piezas.filter(p=>p.unionMuneca==="fin" && p.anilloSuave);
  for (const palma of piezas) if (palma.unionMuneca==="inicio" && palma.anilloSuave) {
    const brazo=brazos.find(p=>Math.hypot(...restar(p.vertices[p.vertices.length-p.anilloSuave!],palma.vertices[0]))<1e-6);
    if (!brazo) continue;
    const eje=restar(centroAro(palma,1),centroAro(brazo,brazo.vertices.length/brazo.anilloSuave!-2));
    ejesMuneca.set(brazo,eje);
    ejesMuneca.set(palma,eje);
  }
  // El iris y los párpados comparten el plano del ojo. Al verlo de perfil
  // se reduce la prioridad de esas capas para que las oculte la sien.
  const vistaOjo=new Map<number,number>();
  let luzRostro:{pieza:Pieza;tonos:number[][]}|undefined;
  const nariz=piezas.find(p=>p.acabado==="nariz");
  const cuarto=(nariz?.anilloSuave ?? 0)/4;
  const frenteCara=nariz && cuarto ? unidad(restar(nariz.vertices[3*cuarto],nariz.vertices[cuarto])) : undefined;
  for(const p of piezas) if(p.ladoOjo && p.capaOjo===1 && camara.haciaCamara){
    const v=p.vertices,j=2*Math.floor(v.length/4);
    const horizontal=restar(v.at(-2)!,v[0]), vertical=restar(v[j+1],v[j]);
    const frente=unidad(cruz(horizontal,vertical));
    const vista=camara.posicion ? unidad(restar(camara.posicion,v[j])) : camara.haciaCamara;
    vistaOjo.set(p.ladoOjo,producto(frente,vista));
  }
  for (const original of unirMangas(piezas)) {
    const incidencia=original.ladoOjo ? vistaOjo.get(original.ladoOjo)??1 : 1;
    if(incidencia<.29) continue;
    let pieza = original;
    let proyectados = pieza.vertices.map(camara.proyectar);
    // Redondear únicamente la copia dibujada. Conservar la malla de medición.
    if (original.ladosCilindro && original.material && ctx) {
      const n = original.ladosCilindro;
      const a = proyectados[0], b = proyectados[n/2], c = proyectados[n/4], d = proyectados[3*n/4];
      if (a && b && c && d) {
        const ancho = Math.max(Math.hypot(a[0]-b[0],a[1]-b[1]),Math.hypot(c[0]-d[0],c[1]-d[1]));
        if (ancho>42) {
          pieza = refinarContorno({...original,anilloSuave:n});
          while (pieza.anilloSuave!<96 && ancho*(1-Math.cos(Math.PI/pieza.anilloSuave!))>.32)
            pieza=refinarContorno(pieza,true);
          pieza.ladosCilindro = pieza.anilloSuave;
          pieza.anilloSuave = undefined;
          proyectados = pieza.vertices.map(camara.proyectar);
        }
      }
    }
    if (pieza.aroConga && pieza.ladosCilindro) {
      // El aro metálico queda entre el casco y el parche. Dividir su tapa
      // evita que la profundidad del centro oculte el borde delantero.
      const n = pieza.ladosCilindro;
      const exterior = pieza.vertices.slice(n,2*n);
      const centro = escalar(exterior.reduce(sumar),1/n);
      const interior = exterior.map((v,i)=>{
        const t = i*2*Math.PI/n;
        const radio = pieza.radioInterior ?? (.869 + .041*Math.sin(t)**2);
        return sumar(centro,escalar(restar(v,centro),radio));
      });
      const caras = pieza.caras.slice(2);
      for (let i=0;i<n;i++) {
        const j=(i+1)%n;
        caras.push([n+i,n+j,2*n+j,2*n+i]);
      }
      pieza = {...pieza,vertices:[...pieza.vertices,...interior],caras};
      proyectados.push(...interior.map(camara.proyectar));
    }
    const n = original.anilloSuave;
    let diametro = 0;
    if (n) {
      // Ambos lados de la muñeca cambian de detalle según el mismo anillo.
      const union = original.unionSien ?? original.unionMuneca;
      const desde = union === "fin" ? proyectados.length - n : 0;
      const hasta = union === "inicio" ? n : proyectados.length;
      for (let i = desde; i < hasta; i += n) {
        const a = proyectados[i], b = proyectados[i+n/2];
        const c = proyectados[i+Math.floor(n/4)], d = proyectados[i+Math.floor(n/4)+n/2];
        if (a && b && c && d) diametro = Math.max(diametro,
          Math.hypot(b[0]-a[0],b[1]-a[1]), Math.hypot(d[0]-c[0],d[1]-c[1]));
      }
      if (original.unionMuneca) diametro *= 1.6;
      if (diametro > (original.yema ? 13 : original.pulido ? 19 : 36)) {
        pieza = refinarContorno(original);
        if((diametro>84 && (original.acabado==="rostro" || original.acabado==="pelo" || original.acabado==="oreja")) ||
           (diametro>40 && original.acabado==="nariz")){
          if(diametro>160 && original.acabado==="pelo" && !original.unionSien)
            pieza=refinarContorno(pieza,true);
          pieza=subdividirPerfil(pieza);
          if(diametro>190) pieza=subdividirPerfil(pieza);
        }
        // No volver a interpolar las articulaciones ni el mapa de las uñas.
        if ((original.yema && diametro>54) || (original.unionMuneca && diametro>185)) {
          pieza=refinarContorno(pieza,true);
        }
        if (original.unionMuneca && diametro>240) pieza=refinarContorno(pieza,true);
        if (original.unionMuneca==="inicio" && diametro>106) pieza=relieveDorso(pieza,piezas);
        if (original.yema && !original.pulgar && palmas.length) {
          const raiz=centroAro(original,0);
          const distancia=(p:Pieza)=>Math.hypot(...restar(raiz,centroAro(p,4)));
          pieza=unirNudillo(pieza,palmas.reduce((a,b)=>distancia(a)<distancia(b)?a:b));
        }
        if (original.unionMuneca==="inicio" && pulgares.length) {
          const centro=centroAro(original,2);
          const distancia=(p:Pieza)=>Math.hypot(...restar(centro,centroAro(p,0)));
          const pulgar=pulgares.reduce((a,b)=>distancia(a)<distancia(b)?a:b);
          pieza=relieveTenar(pieza,pulgar);
        }
        if(original.yema && diametro>86) pieza=refinarContorno(pieza,true);
        if((original.yema && diametro>38) || (original.unionMuneca && diametro>153))
          pieza=subdividirPerfil(pieza);
        // Mantener el brillo estrecho sobre los tubos aun en primeros planos.
        if (original.pulido && diametro>48 && pieza.anilloSuave!<64) {
          pieza = refinarContorno(pieza);
          if (diametro>140 && pieza.anilloSuave!<80) pieza = refinarContorno(pieza);
        }
        // Limitar la flecha del arco a 0,16 píxeles en los contornos metálicos.
        while (original.pulido && pieza.anilloSuave!<128 &&
               diametro*(1-Math.cos(Math.PI/pieza.anilloSuave!))>.32)
          pieza=refinarContorno(pieza,true);
        if (original.torneado && !original.bordePabellon && diametro>45)
          pieza=subdividirPerfil(pieza);
        if (original.tuboRecto) pieza=detallarTubo(pieza,diametro);
        if (original.tuboCurvo && diametro>24) {
          pieza=suavizarPerfilMetal(pieza);
          if(diametro>52) pieza=suavizarPerfilMetal(pieza);
        }
        if (original.bordePabellon && diametro>95) {
          pieza=suavizarPerfilMetal(pieza);
          if (diametro>170) pieza=suavizarPerfilMetal(pieza);
        }
        proyectados = pieza.vertices.map(camara.proyectar);
      }
    }
    // En vista oblicua la profundidad media de un parche puede ocultar los
    // dedos que descansan sobre su mitad posterior. Compensar solo al mirar
    // desde arriba, según la profundidad proyectada del radio de contacto.
    // Las facetas de la frente pueden tapar las puntas del pelo por
    // la profundidad media de cada polígono, sobre todo en tres cuartos.
    let ajuste = pieza.acabado === "pelo" && !pieza.unionSien ? .009 : 0;
    // La profundidad media de una duela puede tapar tramos del tensor.
    if(pieza.tensor) ajuste=.037;
    // Las caras anchas de la camisa pueden tapar el ribete en vistas oblicuas.
    if(pieza.correaMusico) ajuste=pieza.correaMusico==="hebilla" ? .027 : .021;
    // Compensar el orden de las caras del diapasón sin adelantar la cuerda sobre los dedos.
    if (pieza.numeroCuerda !== undefined) ajuste=.006;
    // El hi-hat comparte espacio con el modulo y ya tiene su propio soporte vertical.
    if((pieza.campanaPlato || (pieza.superficie==="plato" && !pieza.golpe)) && camara.visible([0,0,1],pieza.vertices[0]))
      ajuste=pieza.campanaPlato ? .084 : .075;
    if (pieza.capaOjo) ajuste = (.003 + .003*pieza.capaOjo)*Math.min(1,(incidencia-.29)/.35);
    if (pieza.apoyoMano && proyectados[0] && camara.visible([0, 0, 1], pieza.vertices[0])) {
      const origen = proyectados[0][2];
      const dx = camara.proyectar(sumar(pieza.vertices[0], [pieza.apoyoMano, 0, 0]));
      const dy = camara.proyectar(sumar(pieza.vertices[0], [0, pieza.apoyoMano, 0]));
      if (dx && dy) ajuste = Math.hypot(dx[2] - origen, dy[2] - origen);
    }
    const rgb = Number.parseInt(pieza.color.slice(1), 16);
    const color = [rgb >> 16, (rgb >> 8) & 255, rgb & 255];
    let veta:CanvasPattern|undefined;
    const barniz=ctx && pieza.tapa ? proyectarBarniz(ctx,pieza,proyectados) : undefined;
    const vecinos = pieza.pulido && diametro>10 ? tubos.filter(t=>t.pieza!==original) : [];
    let tonos = pieza.anilloSuave && ctx && diametro > 5
      ? tonosDeAnillos(pieza,pieza.anilloSuave,color,camara,focos,manos,nudillos,ejesMuneca.get(original),vecinos)
      : undefined;
    if(tonos && pieza.acabado==="rostro") luzRostro={pieza,tonos};
    if(tonos && pieza.acabado==="nariz" && luzRostro && frenteCara && diametro>11)
      fundirPuente(pieza,tonos,luzRostro,frenteCara);
    // Un solo perfil de brillo alrededor del aro. Las tapas conservan su acabado.
    const lados = pieza.ladosCilindro;
    if (!tonos && ctx && camara.haciaCamara && lados && !pieza.anilloSuave &&
        (pieza.material==="cromo" || pieza.material==="bronce")) {
      const a = proyectados[0], b = proyectados[lados/2];
      const c = proyectados[lados/4], d = proyectados[3*lados/4];
      if (a && b && c && d && Math.max(Math.hypot(a[0]-b[0],a[1]-b[1]),Math.hypot(c[0]-d[0],c[1]-d[1])) > 8) {
        const pared = {...pieza,pulido:true,vertices:pieza.vertices.slice(0,2*lados)};
        tonos = tonosDeAnillos(pared,lados,color,camara,focos,manos);
      }
    }
    // La pared interior solo puede verse a través de la abertura del pabellón.
    const paso=pieza.anilloSuave ?? 0;
    const piel=ctx && (pieza.unionMuneca || pieza.yema || pieza.acabado==="pelo") ? texturaPiel(ctx,pieza,diametro) : undefined;
    const labio=(pieza.bordePabellon ?? 0)*paso;
    const abertura=labio ? proyectados.slice(labio,labio+paso) : undefined;
    // Los labios comparten un plano de iluminación. La variación local está
    // definida por el relieve y el color de cada borde, sin franjas negras.
    const frenteLabio=pieza.luzFacial && !pieza.ladoOjo ? frenteCara : undefined;
    for (const indices of pieza.caras) {
      const [a, b, c] = indices.map(i => pieza.vertices[i]);
      const normal = unidad(cruz(restar(b, a), restar(c, a)));
      if (!camara.visible(normal, a)) continue;
      const contorno = indices.map(i => proyectados[i]);
      if (contorno.some(punto => punto === null)) continue;
      const vertices = contorno as Vector[];
      const colores = iluminarCara(color, frenteLabio ?? normal, pieza.brillo);
      const cara: Cara = { panel: pieza.panel3d, contorno: vertices, profundidad: vertices.reduce((total, p) => total + p[2], 0) / vertices.length - ajuste,
        color: `rgb(${colores.join(",")})`, elemento };
      if (pieza.yema || pieza.unionMuneca || pieza.acabado || pieza.unionCuello) cara.superficieSuave = true;
      if (pieza.yema && tonos && indices.length===paso && indices[0]<paso) {
        const media=color.map((_,k)=>Math.round(indices.reduce((s,j)=>s+tonos![j][k],0)/paso));
        cara.color="rgb("+media.join(",")+")";
      }
      if (piel && indices.length===4) {
        const mapa=mapaPiel(vertices,indices[0]%paso,Math.floor(indices[0]/paso),piel.ancho,piel.alto);
        if (Math.abs(mapa.a*mapa.d-mapa.b*mapa.c)*piel.ancho*piel.alto>5) {
          cara.mapaPiel=mapa;
          cara.tejido=piel.patron;
        }
      }
      if (pieza.pulido || (lados && tonos)) cara.pulido = true;
      if(abertura && indices[0]>=labio) {
        if(abertura.some(q=>!q)) continue;
        cara.abertura=abertura as Vector[];
      }
      if(pieza.superficie){
        const tipo=pieza.superficie;
        const frontal=tipo==="agudos" || tipo==="bajos" || tipo==="inEar";
        const disco=tipo==="nacar" || tipo==="plato";
        if(disco?indices.length>=8 && indices[0]===pieza.ladosCilindro:
          frontal?indices[0]===0 && indices[1]===1:indices[0]===4 && indices[1]===5) cara.superficie=tipo;
        // Los botones se apoyan sobre el frente entero, incluso en escorzo.
        if(tipo==="inEar" && indices[0]===4 && indices[1]===5) cara.superficie="ventilas";
        if(frontal && tipo!=="inEar" && cara.superficie) frentes[tipo]=cara.profundidad;
        if(pieza.botonera){
          const frente=frentes[pieza.botonera];
          if(frente!==undefined) cara.profundidad=Math.min(cara.profundidad,frente-.001+cara.profundidad*.000001);
        }
        if(tipo==="inEar" && cara.superficie==="inEar") cara.profundidad=Math.min(...vertices.map(v=>v[2]));
        if(tipo==="pad" || tipo==="multipad") cara.profundidad-=.019;
        if(tipo==="teclado" || tipo==="modulo") cara.profundidad-=.039;
        if(tipo==="ebano" || tipo==="marfil") cara.profundidad-=.026;
      }
      if (ctx && pieza.frente) {
        if (pieza.frente === "rejilla" || pieza.frente === "tejido") {
          cara.tejido = pieza.frente==="tejido" ? (tela??=tramaAltavoz(ctx,"tela",camara,elemento))
            : (rejilla??=tramaAltavoz(ctx,"metal",camara,elemento));
        } else if (indices.length>=8 && (!pieza.ladosCilindro || indices[0]===pieza.ladosCilindro)) {
          cara.mando = pieza.frente;
          // El centro del panel superior se dibuja delante de la fila de
          // atrás en vista oblicua. Conservar las tomas sobre su propio panel.
          if (elemento && elemento.tipo === "di") {
            const panel = camara.proyectar([elemento.x,elemento.y,elemento.z+elemento.alto*.95]);
            if (panel) cara.profundidad = Math.min(cara.profundidad,panel[2]-.001);
          }
        }
      }
      if(ctx && pieza.pintura) cara.tejido=pintura??=tramaAltavoz(ctx,"pintura",camara,elemento);
      if(pieza.herraje && indices[0]===0 && indices[1]===1){
        cara.herraje=pieza.herraje;
        cara.profundidad-=.004;
      }
      if(pieza.mandoInstrumento && indices.length>=8 && indices[0]===pieza.ladosCilindro){
        cara.mando="perilla";
        cara.profundidad-=.03;
      }
      const suave = tonos && indices.length===4 && indices.every(i=>i<tonos!.length);
      const tapaMetal = cara.pulido && !abertura && indices.length>=8 && indices.length===(paso || lados)
        && !pieza.superficie && !pieza.mandoInstrumento && !pieza.frente;
      if (ctx && tapaMetal && camara.haciaCamara) {
        const centro=escalar(indices.map(i=>pieza.vertices[i]).reduce(sumar),1/indices.length);
        const vista=camara.posicion ? unidad(restar(camara.posicion,centro)) : camara.haciaCamara;
        const colorTapa=tonoMetal(centro,normal,vista,color,1,focos,manos,vecinos);
        cara.color="rgb("+colorTapa.join(",")+")";
        if (indices.length%4===0) {
          const u=restar(a,centro), v=restar(pieza.vertices[indices[indices.length/4]],centro);
          cara.tejido=texturaTorno(ctx,vertices,u,v,vista);
        }
      } else if(barniz && indices[0]>=4*pieza.caras[0].length){
        cara.barniz=barniz;
      } else if (ctx && pieza.material && !suave) {
        const acabado = veta ?? acabadoInstrumento(ctx,pieza.material,vertices,proyectados,colores,pieza);
        if (acabado && "addColorStop" in acabado) cara.degradado = acabado;
        else if (acabado) {cara.tejido=acabado;if(pieza.material==="madera" || pieza.material==="laca") veta=acabado;}
      }
      if (ctx && pieza.acabado === "tela" && diametro > 68) cara.tejido = tejido(ctx);

      if (ctx && !pieza.sombraAros && !pieza.unionMuneca) for (const {centro,q,r,radio} of yemas) {
        const distancia = producto(normal,restar(centro,a));
        if (distancia < -.006 || distancia >= radio) continue;
        if ([0,1].some(k => vertices.every(v => v[k] < q[k]-r) || vertices.every(v => v[k] > q[k]+r))) continue;
        const sombra = ctx.createRadialGradient(q[0],q[1],0,q[0],q[1],r);
        sombra.addColorStop(0, `rgba(30,16,14,${.42*(1-Math.abs(distancia)/radio)})`);
        sombra.addColorStop(1, "rgba(30,16,14,0)");
        (cara.contactos ??= []).push(sombra);
      }
      if (pieza.luzFacial && ctx) {
        const luz=pieza.luzFacial;
        sombrear(ctx,cara,indices.map(i=>colores.map(c=>Math.min(255,Math.round(c*luz[i])))));
      } else if (suave && ctx) {
        const tintas=indices.map(i=>tonos![i]);
        // En la curva del brillo las dos diagonales pueden tener intensidades
        // distintas. Interpolar por triángulo conserva el color en las aristas.
        if ((cara.pulido || cara.superficieSuave) && tintas[0].some((c,k)=>Math.abs(c+tintas[2][k]-tintas[1][k]-tintas[3][k])>14)) {
          const diagonal = (i:number,j:number)=>Math.abs(tintas[i][1]-tintas[j][1]);
          const cortes = diagonal(0,2)<diagonal(1,3) ? [[0,1,2],[0,2,3]] : [[0,1,3],[1,2,3]];
          for(const corte of cortes) {
            const triangulo={...cara,contorno:corte.map(j=>vertices[j])};
            sombrear(ctx,triangulo,corte.map(j=>tintas[j]));
            caras.push(triangulo);
          }
          continue;
        }
        sombrear(ctx,cara,tintas);
      }
      caras.push(cara);
    }
  }
  return caras;
}

function pintarCaras(ctx: CanvasRenderingContext2D, caras: Cara[], seleccionado?: string, luces: CapaLuz[] = []) {
  const unionPrevia=ctx.lineJoin;
  caras.sort((a, b) => b.profundidad - a.profundidad);
  let siguiente = 0;
  for (const cara of caras) {
    while (siguiente < luces.length && luces[siguiente].profundidad >= cara.profundidad) luces[siguiente++].pintar();
    if(cara.abertura) { ctx.save(); trazado(ctx,cara.abertura); ctx.clip(); }
    trazado(ctx, cara.contorno);
    ctx.fillStyle = cara.barniz ?? cara.degradado ?? cara.color;
    ctx.fill();
    if (cara.tejido && !cara.mapaPiel) {
      ctx.fillStyle = cara.tejido;
      ctx.fill();
    }
    if (cara.contactos) for (const sombra of cara.contactos) {
      ctx.fillStyle = sombra;
      ctx.fill();
    }
    const activo = cara.elemento && cara.elemento.id === seleccionado;
    ctx.strokeStyle = activo ? "#64e6ff9e" : cara.barniz ?? cara.degradado ?? cara.color;
    ctx.lineJoin=cara.superficieSuave || cara.pulido ? "round" : unionPrevia;
    ctx.lineWidth = activo ? .78 : cara.barniz ? 1.65 : cara.superficieSuave ? 1.06 : cara.pulido ? .92 : .6;
    ctx.stroke();
    if (cara.mapaPiel && cara.tejido) {
      cara.tejido.setTransform(cara.mapaPiel);
      ctx.fillStyle=ctx.strokeStyle=cara.tejido;
      ctx.fill();
      ctx.lineWidth=.55;
      ctx.stroke();
    }
    if(cara.superficie) pintarSuperficie(ctx,cara.contorno,cara.superficie);
    if(cara.herraje) pintarHerraje(ctx,cara.contorno,cara.herraje);
    if (cara.panel) pintarPanel(ctx,cara.contorno,cara.panel);
    if (cara.mando) detallePanel(ctx,cara.mando,cara.contorno);
    if (cara.abertura) ctx.restore();
  }
  ctx.lineJoin=unionPrevia;
  while (siguiente < luces.length) luces[siguiente++].pintar();
}

function pintarApoyo(ctx: CanvasRenderingContext2D, camara: Camara, { x, y, radioX, radioY }: Apoyo, z = 0) {
  const centro = camara.proyectar([x, y, z]);
  const ejeX = camara.proyectar([x + radioX * 1.47, y, z]);
  const ejeY = camara.proyectar([x, y + radioY * 1.47, z]);
  if (!centro || !ejeX || !ejeY) return;
  ctx.save();
  ctx.transform(ejeX[0] - centro[0], ejeX[1] - centro[1], ejeY[0] - centro[0], ejeY[1] - centro[1], centro[0], centro[1]);
  const sombra = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  sombra.addColorStop(0, "#080d15ae");
  sombra.addColorStop(.63, "#080d156c");
  sombra.addColorStop(1, "#080d1500");
  ctx.fillStyle = sombra;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

/** Piso del recinto, con el contorno de las zonas y las sombras de lo que se apoya en él. */
function pisoDelRecinto(ctx: CanvasRenderingContext2D, camara: Camara, plano: Plano, visible: boolean, apoyos: readonly Apoyo[],
  tonos: (typeof TONOS)[keyof typeof TONOS]) {
  const { ancho, fondo, alturaEscenario } = plano;
  const z = -alturaEscenario - 0.002;
  const alcance = Math.max(ancho, fondo) * 0.46;
  const paso = ancho > 25 || fondo > 25 ? 5 : 1;
  // La rejilla del piso cubre el encuadre; el público que sigue más allá se ve en su propio tono.
  const { x0, x1, y0, y1 } = limitesEncuadre(plano);
  const inicioX = Math.min(-alcance, x0), finX = Math.max(ancho + alcance, x1);
  const inicioY = Math.min(-alcance, y0), finY = Math.max(fondo + alcance, y1);
  for (let x = Math.floor(inicioX / paso) * paso; x <= finX; x += paso) {
    if (visible) linea(ctx, camara, [x, inicioY, z], [x, finY, z], x % (paso * 5) === 0 ? tonos.mayor : tonos.menor, 0.8);
  }
  for (let y = Math.floor(inicioY / paso) * paso; y <= finY; y += paso) {
    if (visible) linea(ctx, camara, [inicioX, y, z], [finX, y, z], y === 0 ? tonos.cero : tonos.menor, 0.8);
  }
  const rotulo = tieneZonas(plano) ? dibujarZonas3d(ctx, camara, plano, z, tonos.frente, tonos === TONOS.documento) : undefined;
  for (const apoyo of apoyos) pintarApoyo(ctx, camara, apoyo, -alturaEscenario);
  return rotulo;
}

function tarimaPrincipal(ctx: CanvasRenderingContext2D, camara: Camara, plano: Plano, visible: boolean, apoyos: readonly Apoyo[],
  tonos: (typeof TONOS)[keyof typeof TONOS]) {
  const { ancho, fondo, alturaEscenario } = plano;
  const paso = ancho > 25 || fondo > 25 ? 5 : 1;
  // La losa y el canto frontal delimitan la plataforma principal.
  if (alturaEscenario > 0) {
    pintarCaras(ctx, superficie(camara, [caja(ancho / 2, fondo / 2, -alturaEscenario, ancho, fondo, alturaEscenario, tonos.losa)]));
  }
  const esquinas: Vector[] = [[0, 0, 0], [ancho, 0, 0], [ancho, fondo, 0], [0, fondo, 0]];
  const techo = esquinas.map(camara.proyectar);
  if (techo.every(punto => punto !== null)) {
    trazado(ctx, techo as Vector[]);
    const borde = camara.proyectar([ancho / 2, 0, 0]);
    const fondoPiso = camara.proyectar([ancho / 2, fondo, 0]);
    ctx.fillStyle = tonos.piso[1];
    if (borde && fondoPiso && Math.hypot(borde[0] - fondoPiso[0], borde[1] - fondoPiso[1]) > 1) {
      const luz = ctx.createLinearGradient(borde[0], borde[1], fondoPiso[0], fondoPiso[1]);
      luz.addColorStop(0, tonos.piso[0]);
      luz.addColorStop(0.42, tonos.piso[1]);
      luz.addColorStop(1, tonos.piso[2]);
      ctx.fillStyle = luz;
    }
    ctx.fill();
    ctx.save();
    ctx.clip();
    if (visible) {
      for (let x = paso; x < ancho; x += paso) linea(ctx, camara, [x, 0, 0], [x, fondo, 0], tonos.lineaPiso, 0.65);
      for (let y = paso; y < fondo; y += paso) linea(ctx, camara, [0, y, 0], [ancho, y, 0], tonos.lineaPiso, 0.65);
    }
    for (const apoyo of apoyos) pintarApoyo(ctx, camara, apoyo);
    ctx.restore();
  }
  esquinas.forEach((p, i) => linea(ctx, camara, p, esquinas[(i + 1) % 4], i === 0 ? tonos.frente : tonos.borde, i === 0 ? 2.2 : 0.85));
}

/** Largo máximo, en píxeles, de la guía de un rótulo en pantalla. Con la tarima lejos, los que no caben cerca se omiten hasta acercar la vista. */
const GUIA_ROTULO = 62;

function etiquetas(ctx: CanvasRenderingContext2D, camara: Camara, objetos: {elemento: Elemento; altura: number}[], opciones: Opciones,
  frente: boolean, siluetas: readonly CajaRotulo[]): Etiqueta[] {
  const elementos = objetos.map(o => o.elemento);
  const dibujadas: Etiqueta[] = [];
  const placas: (() => void)[] = [];
  const { ancho, alto, seleccionado, titulo } = opciones, documento = opciones.documento ?? titulo !== undefined;
  const tonos = TONOS[documento ? "documento" : "pantalla"];
  ctx.font = `600 ${ancho > 1000 ? 13 : 11}px ${letraDibujo(documento)}`;
  const ocupadas = [...siluetas];
  const posiciones = objetos.filter(({elemento}) => rotuloVisible(elemento.id === seleccionado, opciones.etiquetas)).map(({elemento,altura}) => {
    const montaje = montajeMusico(elemento, opciones.musicos);
    if (!montaje && !(elemento.tipo === "saxofonista" && musicoVisible(elemento, opciones.musicos)))
      return { elemento, altura, marca: camara.proyectar([elemento.x, elemento.y, elemento.z + altura]) };
    const proyectar = (p: Vector) => camara.proyectar(sumar(giroZ(p, elemento.giro), [elemento.x, elemento.y, elemento.z]));
    const coronilla = montaje?.coronilla ?? [0,0,altura] as Vector;
    const marca = proyectar(coronilla);
    const debajo = proyectar(sumar(coronilla, [0,0,-.22]));
    if (marca && debajo) {
      const radio = Math.max(6, Math.hypot(marca[0] - debajo[0], marca[1] - debajo[1]) * .66);
      ocupadas.push({ x: (marca[0] + debajo[0]) / 2 - radio, y: (marca[1] + debajo[1]) / 2 - radio, ancho: radio * 2, alto: radio * 2 });
    }
    return { elemento, marca, altura };
  });
  posiciones.sort((a, b) => Number(b.elemento.id === seleccionado) - Number(a.elemento.id === seleccionado) || (a.marca?.[2] ?? 0) - (b.marca?.[2] ?? 0));

  for (const { elemento, marca, altura } of posiciones) {
    const activo = elemento.id === seleccionado;
    const foto = fotoEnRotulo(activo, opciones.fotos ?? false, musicoVisible(elemento, opciones.musicos), titulo !== undefined)
      ? fotoEnVista(elemento)?.imagen : undefined;
    if (!marca) continue;
    if (marca[0] < 0 || marca[0] > ancho || marca[1] < 0 || marca[1] > alto) continue;
    const compacto = titulo === undefined && !activo && !frente;
    const base = compacto ? elemento.etiqueta.trim() || tipos[elemento.tipo].nombre
      : titulo === undefined ? etiquetaElemento(elemento) : etiquetaDocumento(elemento, true, opciones.musicos);
    const nombre = elemento.grupo ? `${base} · ${elemento.grupo}` : base;
    const inicioTexto = foto ? 47 : 12;
    const cota = frente ? `${conUnidad(elemento.z + altura)} ${texto("sobreTarima", titulo !== undefined)}` : "";
    const altoEtiqueta = frente ? 36 : foto ? 33 : 21;
    const w = Math.min(ancho - 10, compacto ? 188 : 320, Math.max(ctx.measureText(nombre).width, ctx.measureText(cota).width) + inicioTexto + 9);
    const caja = ubicarRotulo([marca[0], marca[1]], { ancho: w, alto: altoEtiqueta }, { ancho, alto, arriba: titulo === undefined ? 5 : 67 }, ocupadas,
      compacto ? GUIA_ROTULO : Infinity);
    if (caja) {
      const { x, y } = caja;
      const acento = activo ? tonos.activo : tipos[elemento.tipo].color;
      ctx.beginPath();
      ctx.moveTo(marca[0], marca[1]);
      ctx.lineTo(Math.max(x, Math.min(x + w, marca[0])), Math.max(y, Math.min(y + altoEtiqueta, marca[1])));
      ctx.strokeStyle = activo ? tonos.activo : tonos.guia;
      ctx.lineWidth = activo ? 1.6 : 1;
      ctx.stroke();
      ctx.fillStyle = acento;
      ctx.beginPath();
      ctx.arc(marca[0], marca[1], activo ? 3 : 1.8, 0, 2 * Math.PI);
      ctx.fill();
      // Primero todas las guías para que ninguna atraviese el texto de otra placa.
      placas.push(() => {
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x, y, w, altoEtiqueta, 4);
        ctx.fillStyle = activo ? tonos.placaActiva : tonos.placa;
        ctx.fill();
        ctx.strokeStyle = activo ? tonos.filoActivo : tonos.filo;
        ctx.stroke();
        if (elemento.grupo) {
          ctx.fillStyle = colorDeGrupo(elementos, elemento.grupo);
          ctx.fillRect(x, y + 3, 3, altoEtiqueta - 6);
        }
        if (foto) {
          const escala = Math.min(35 / foto.naturalWidth, 26 / foto.naturalHeight);
          const wFoto = foto.naturalWidth * escala, hFoto = foto.naturalHeight * escala;
          ctx.fillStyle = "#e9eef3";
          ctx.fillRect(x + 4, y + 3, 37, 27);
          ctx.drawImage(foto, x + 4 + (37 - wFoto) / 2, y + (altoEtiqueta - hFoto) / 2, wFoto, hFoto);
        } else {
          ctx.fillStyle = acento;
          ctx.fillRect(x + 5, y + 5, 3, altoEtiqueta - 10);
        }
        ctx.fillStyle = activo ? tonos.nombreActivo : tonos.nombre;
        ctx.textAlign = "left";
        let texto = nombre;
        while (texto.length > 2 && ctx.measureText(texto).width > w - inicioTexto - 6) texto = texto.endsWith("…") ? texto.slice(0, -2) + "…" : texto.slice(0, -1) + "…";
        ctx.fillText(texto, x + inicioTexto, y + (frente ? 13 : altoEtiqueta / 2 + 4), w - inicioTexto - 6);
        if (frente) {
          ctx.fillStyle = tonos.cota;
          ctx.fillText(cota, x + inicioTexto, y + 27, w - inicioTexto - 6);
        }
      });
      ocupadas.push(caja);
      dibujadas.push({ ...caja, elemento });
    }
  }
  for (const pintar of placas) pintar();
  return dibujadas;
}

function zonaDeObjeto(caras: readonly Cara[]): CajaRotulo[] {
  const tipo = caras[0]?.elemento?.tipo;
  if (!tipo || tipo === "tarima" || tipo === "alfombra" || tipo === "led" || tipo === "truss") return [];
  let izq = Infinity, arriba = Infinity, der = -Infinity, abajo = -Infinity;
  for (const cara of caras) for (const [x, y] of cara.contorno) {
    izq = Math.min(izq, x);
    der = Math.max(der, x);
    arriba = Math.min(arriba, y);
    abajo = Math.max(abajo, y);
  }
  const ancho = Math.min(130, (der - izq) * .82), alto = Math.min(108, (abajo - arriba) * .86);
  return [{ x: (izq + der - ancho) / 2, y: (arriba + abajo - alto) / 2, ancho, alto }];
}

// En pantalla, los tonos de tokens.css. El documento (PNG y PDF) conserva su paleta.
const TONOS = {
  documento: { fondo: ["#203246", "#111d2a", "#090f19"], mayor: "#294353", menor: "#1d303e", cero: "#315461", frente: "#57c3df", borde: "#62778f",
    losa: "#344051", piso: ["#363d48", "#464d5a", "#253043"], lineaPiso: "#86a3bb38",
    rotulo: "#8cd8e9", activo: "#91ebff", guia: "#a8bed199", placa: "#121c2bea", placaActiva: "#194252", filo: "#526475", filoActivo: "#67d5ee",
    nombre: "#dbe7f4", nombreActivo: "#eeffff", cota: "#a9c8d9" },
  pantalla: { fondo: ["#262421", "#1a1917", "#121212"], mayor: "#3a3732", menor: "#2a2825", cero: "#4a463f", frente: "#00b4ff", borde: "#7d776e",
    losa: "#3b3833", piso: ["#3a3733", "#494641", "#2a2825"], lineaPiso: "#aaa69d38",
    rotulo: "#aaa69d", activo: "#00b4ff", guia: "#aaa69d99", placa: "#121212ea", placaActiva: "#1c1b19", filo: "#4a463f", filoActivo: "#00b4ff",
    nombre: "#f8f7f4", nombreActivo: "#ffffff", cota: "#aaa69d" },
} as const;

export function dibujar3d(ctx: CanvasRenderingContext2D, plano: Plano, vista: Vista3d, opciones: Opciones) {
  const { ancho, alto, titulo } = opciones;
  const musicos = opciones.musicos ?? plano.mostrarMusicos ?? true;
  const volumenes: Vector[] = [];
  for (const e of plano.elementos) if (musicoVisible(e, musicos) && e.tipo !== "saxofonista") {
    const { min,max } = limitesMontaje(e);
    for (const x of [min[0],max[0]]) for (const y of [min[1],max[1]]) for (const z of [min[2],max[2]])
      volumenes.push(sumar(giroZ([x,y,z],e.giro),[e.x,e.y,e.z]));
  }
  const camara = opciones.camaraFija ?? crearCamara(plano, vista, ancho, alto, volumenes);
  // Medir antes de que el tendido añada conectores a las piezas del equipo.
  const objetos = plano.elementos.map(elemento => {
    const piezas = equipo(elemento, musicos, true);
    let altura = 0;
    for (const p of piezas) for (const v of p.vertices) altura = Math.max(altura, v[2] - elemento.z);
    return { elemento, piezas, altura };
  });
  const obstaculos = plano.cableado?.visible ? mapaApoyos(objetos,-plano.alturaEscenario) : new Set<number>();
  const tendidos = prepararTendidos(plano,objetos,obstaculos);
  const apoyos: Apoyo[] = [], apoyosFuera: Apoyo[] = [];
  for (const { elemento, piezas } of objetos) {
    if (elemento.tipo === "tarima" || elemento.tipo === "alfombra") continue;
    const nivel = pisoEn(plano, elemento.x, elemento.y);
    const apoyo = apoyoEnPiso(piezas, nivel);
    if (apoyo) (nivel < 0 ? apoyosFuera : apoyos).push(apoyo);
  }
  const enDocumento = opciones.documento ?? titulo !== undefined, tonos = TONOS[enDocumento ? "documento" : "pantalla"];
  const fondo = ctx.createRadialGradient(ancho * 0.5, alto * 0.37, 2, ancho * 0.5, alto * 0.47, Math.max(ancho, alto) * 0.71);
  fondo.addColorStop(0, tonos.fondo[0]);
  fondo.addColorStop(0.58, tonos.fondo[1]);
  fondo.addColorStop(1, tonos.fondo[2]);
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, ancho, alto);
  const rotuloZonas = pisoDelRecinto(ctx, camara, plano, opciones.guias, apoyosFuera, tonos);
  const focos = opciones.haces ? focosDelPlano(plano) : [];
  const porObjeto = objetos.map(({ elemento, piezas }) => superficie(camara, piezas, elemento, ctx, focos));
  // Lo que está en el piso, al otro lado de la tarima, se pinta antes que ella para que lo tape.
  const tapados = objetos.map(({ piezas }) => {
    if (!tieneZonas(plano) || !piezas.length) return false;
    const { min, max } = limitesPiezas(piezas);
    return detrasDeTarima(plano, camara, min, max);
  });
  const { luces, charcos } = representarHaces(ctx, camara, focos);
  for (const charco of charcos) if (charco.fuera) charco.pintar();
  const lucesTapadas: CapaLuz[] = [];
  if (tendidos.length) {
    for (const capa of cables3d(ctx, camara, plano, tendidos, obstaculos)) (capa.tapada ? lucesTapadas : luces).push(capa);
    lucesTapadas.sort((a, b) => b.profundidad - a.profundidad);
    luces.sort((a, b) => b.profundidad - a.profundidad);
  }
  const carasTapadas = porObjeto.filter((_, i) => tapados[i]).flat();
  pintarCaras(ctx, carasTapadas, opciones.seleccionado, lucesTapadas);
  tarimaPrincipal(ctx, camara, plano, opciones.guias, apoyos, tonos);
  const frente = camara.proyectar([plano.ancho / 2, -0.44, -plano.alturaEscenario]);
  const reservadas: CajaRotulo[] = [];
  if (frente) {
    ctx.font = `600 11px ${letraDibujo(enDocumento)}`;
    ctx.textAlign = "center";
    ctx.fillStyle = tonos.rotulo;
    ctx.fillText(texto("frente", enDocumento), frente[0], Math.min(alto - 9, frente[1] + 19));
    const anchoFrente = ctx.measureText(texto("frente", enDocumento)).width;
    reservadas.push({ x: frente[0] - anchoFrente / 2, y: Math.min(alto - 9, frente[1] + 19) - 11, ancho: anchoFrente, alto: 14 });
    // Izquierda y derecha se leen desde el público.
    const izquierda = camara.proyectar([0, -0.44, -plano.alturaEscenario]);
    const derecha = camara.proyectar([plano.ancho, -0.44, -plano.alturaEscenario]);
    if (izquierda && derecha && derecha[0] - izquierda[0] > (enDocumento ? 420 : 220)) {
      ctx.fillText(texto("izquierda", enDocumento), izquierda[0], Math.min(alto - 9, izquierda[1] + 19));
      ctx.fillText(texto("derecha", enDocumento), derecha[0], Math.min(alto - 9, derecha[1] + 19));
    }
  }
  const escucha = plano.retardos?.escucha;
  const oido = escucha && camara.proyectar([escucha.x, escucha.y, escucha.z]);
  if (escucha && oido) {
    linea(ctx, camara, [escucha.x, escucha.y, pisoEn(plano, escucha.x, escucha.y)], [escucha.x, escucha.y, escucha.z], "#ffd27a", 1.4);
    dibujarEscucha(ctx, oido[0], oido[1], texto("escucha", titulo !== undefined), false, enDocumento);
  }
  for (const charco of charcos) if (!charco.fuera) charco.pintar();
  const carasVisibles = porObjeto.filter((_, i) => !tapados[i]).flat();
  pintarCaras(ctx, carasVisibles, opciones.seleccionado, luces);
  // El último en pintarse es el primero que se toca.
  const caras = [...carasTapadas, ...carasVisibles];
  const siluetas = opciones.etiquetas || opciones.seleccionado ? porObjeto.flatMap(zonaDeObjeto) : [];
  const placas = etiquetas(ctx, camara, objetos, { ...opciones, musicos }, vista.modo === "frente", [...siluetas, ...(enDocumento ? [] : reservadas), ...(rotuloZonas ? [rotuloZonas] : [])]);
  if (titulo !== undefined) {
    ctx.textAlign = "left";
    ctx.font = `700 26px ${letraDibujo(enDocumento)}`;
    ctx.fillStyle = enDocumento ? "#e6f1ff" : tonos.nombre;
    ctx.fillText(titulo, 26, 36, ancho - 52);
    ctx.font = `500 13px ${letraDibujo(enDocumento)}`;
    ctx.fillStyle = enDocumento ? "#8ad9e8" : tonos.rotulo;
    ctx.fillText(`M-Sound · ${dimensionesDelPlano(plano, true)}`, 26, 58);
  }
  return {
    camara,
    seleccionar(punto: Pantalla) {
      const [x, y] = punto;
      const placa = placas.find(p => x >= p.x && x < p.x + p.ancho && y >= p.y && y < p.y + p.alto);
      if (placa) return placa.elemento;
      for (let i = caras.length - 1; i >= 0; i--) {
        if (contiene(punto, caras[i].contorno)) return caras[i].elemento;
      }
      return undefined;
    },
  };
}

// Reutilizar el patch de planta. Cada tramo corto participa en el orden de
// profundidad de la escena y no añade objetos seleccionables al montaje.
function cables3d(ctx: CanvasRenderingContext2D, camara: Camara, plano: Plano, tendidos:Tendido[], apoyos:Set<number>): CapaLuz[] {

  const capas: CapaLuz[] = [];
  const cruzar=indiceCruces(), conZonas=tieneZonas(plano);
  const rutas=tendidos.map(({suelo:linea,grupo,orden,mazo})=>{
    const camino:Vector[] = [linea[0]];
    for (let i=1;i<linea.length-1;i++) {
      const p=linea[i], antes=restar(linea[i-1],p), despues=restar(linea[i+1],p);
      const r=Math.min(.16,Math.hypot(...antes)/3,Math.hypot(...despues)/3);
      if (r<.001) { camino.push(p);continue; }
      const a=escalar(unidad(antes),r), b=escalar(unidad(despues),r);
      for(let j=0;j<=6;j++) {
        const t=j/6;
        camino.push(sumar(p,sumar(escalar(a,(1-t)**2),escalar(b,t*t))));
      }
    }
    camino.push(linea[linea.length-1]);
    const curvas=carril(holgura(camino,grupo,plano.cableado?.margenM),mazo?0:orden);
    // En el tramo sujeto la separación ya viene de la caja. Evitar que
    // el desplazamiento estéreo y la holgura vuelvan a juntar los cables.
    if(mazo){
      const fin=camino.at(-1)!,anterior=camino.at(-2)!;
      const d=restar(anterior,fin),l=Math.hypot(...d);
      if(l>.001){
        const eje=escalar(d,1/l);
        for(let j=curvas.length-2;j>=0;j--){
          const v=restar(curvas[j],fin),x=producto(v,eje);
          if(x<0 || x>Math.min(l,.29)) break;
          const peso=Math.max(0,Math.min(1,(x-.14)/.15));
          curvas[j]=sumar(fin,sumar(escalar(eje,x),escalar(restar(v,escalar(eje,x)),peso)));
        }
      }
    }
    const desvio=rodearApoyos(curvas,apoyos);
    // Redondear los nuevos vértices dentro del margen reservado al apoyo.
    const suave:Vector[]=[];
    desvio.forEach((p,j)=>{
      if(!j || j===desvio.length-1){suave.push(p);return;}
      const u=restar(desvio[j-1],p),v=restar(desvio[j+1],p);
      const r=Math.min(.055,Math.hypot(...u)/3,Math.hypot(...v)/3);
      if(r<.009 || Math.hypot(...sumar(unidad(u),unidad(v)))<.35){suave.push(p);return;}
      for(let k=0;k<=5;k++){
        const t=k/5;
        suave.push(sumar(p,sumar(escalar(unidad(u),r*(1-t)**2),escalar(unidad(v),r*t*t))));
      }
    });
    return bordeTarima(sobreTarimas(suave,plano.elementos,tieneZonas(plano) ? plano : undefined));
  });
  const organizar=organizarPiso(plano,apoyos,rutas);
  const mazos=new Map<Vector[],string>();
  for(const [indice,{color,origen,destino,grupo,puerto}] of tendidos.entries()){
    const marca=tendidos[indice].mazo;
    const {puntos,accesorios}=organizar(rutas[indice],puerto===grupo,!!marca);
    if(marca) mazos.set(puntos,marca);
    for(const pieza of accesorios) pintarAccesorio(ctx,camara,capas,pieza);
    const {puntos:piso,elevacion}=cruzar(puntos);
    const ruta=[...origen,...piso.map((p,i)=>sumar(p,[0,0,elevacion[i]])),...destino];
    for(let i=1;i<ruta.length;i++) {
      const inicio=ruta[i-1], delta=restar(ruta[i],inicio);
      const primeraCapa=capas.length;
      // La compensación de las baldosas incluye el inicio del arco del
      // mazo cuando el contacto está justo en el borde de una tarima.
      const j=i-origen.length;
      const contacto=j>0 && j<piso.length && Math.abs(piso[j][2]-piso[j-1][2])<1e-6;
      const arranque=marca && j>=piso.length && destino[0][2]>.01 &&
        Math.hypot(...restar(inicio,destino[0]))<.12;
      const sobreTablero=arranque || (contacto && piso[j][2]>.01);
      const puente=contacto ? Math.max(elevacion[j],elevacion[j-1]) : 0;
      // Mantener juntas las capas de color y borde en los tramos en fuga.
      const profundidadA=camara.proyectar(inicio)?.[2]??0;
      const profundidadB=camara.proyectar(ruta[i])?.[2]??profundidadA;
      const pasos=Math.ceil(Math.max(Math.hypot(...delta)/(sobreTablero ? .045:.12),
        Math.abs(profundidadA-profundidadB)/.011));
      for(let k=0;k<pasos;k++) {
        const a=camara.proyectar(sumar(inicio,escalar(delta,k/pasos)));
        const b=camara.proyectar(sumar(inicio,escalar(delta,(k+1)/pasos)));
        if(!a || !b) continue;
        // Proyectar el diámetro en vez del largo aparente del tramo.
        // Un cable que apunta hacia la cámara conserva su sección circular.
        const centro=sumar(inicio,escalar(delta,(k+.5)/pasos));
        const diametro=(d:Vector)=>{
          const q=camara.proyectar(sumar(centro,d));
          return q?Math.hypot(q[0]-(a[0]+b[0])/2,q[1]-(a[1]+b[1])/2):0;
        };
        const grosor=Math.max(2.1,Math.min(14,Math.hypot(diametro([.008,0,0]),diametro([0,.008,0]),diametro([0,0,.008]))/Math.SQRT2));
        const profundidad=(a[2]+b[2])/2-(sobreTablero ? .175:0);
        if(contacto){
          const sombra=(t:number)=>camara.proyectar(sumar(sumar(piso[j-1],escalar(restar(piso[j],piso[j-1]),t)),[.004,.003,-.007]));
          const s=sombra(k/pasos),f=sombra((k+1)/pasos);
          if(s && f) capas.push({profundidad:profundidad+.032,pintar(){
            ctx.save();ctx.lineCap="round";ctx.beginPath();
            ctx.moveTo(s[0],s[1]);ctx.lineTo(f[0],f[1]);
            ctx.lineWidth=grosor*1.65;ctx.strokeStyle="rgba(3,6,12,.17)";ctx.stroke();
            ctx.lineWidth=grosor*1.12;ctx.strokeStyle="rgba(3,6,12,.25)";ctx.stroke();ctx.restore();
          }});
        }
        // Separar borde, funda y reflejo en profundidad evita que la punta
        // redonda de un tramo corte el brillo continuo de su vecino.
        const trazo=(retraso:number,ancho:number,tinta:string,offset=0)=>{
          capas.push({profundidad:profundidad+retraso-puente*3,pintar(){
            ctx.save();ctx.lineCap="round";
            ctx.beginPath();ctx.moveTo(a[0]+offset,a[1]+offset);ctx.lineTo(b[0]+offset,b[1]+offset);
            ctx.strokeStyle=tinta;ctx.lineWidth=grosor*ancho;ctx.stroke();
            ctx.restore();
          }});
        };
        trazo(grosor>4 ? .024 : .012,1,"#080c13");
        if(grosor>4) trazo(.012,.74,["#302b40","#203c3b","#43362d","#21354a"][color%4]);
        trazo(0,.33,["#786995","#609f96","#c89562","#6499be"][color%4],-grosor*.09);

      }
      if(conZonas && detrasDeTarima(plano,camara,
        [Math.min(inicio[0],ruta[i][0]),Math.min(inicio[1],ruta[i][1])],[Math.max(inicio[0],ruta[i][0]),Math.max(inicio[1],ruta[i][1])]))
        for(let k=primeraCapa;k<capas.length;k++) capas[k].tapada=true;
    }
  }
  for(const amarre of atarMazos([...mazos.keys()],mazos)) pintarAccesorio(ctx,camara,capas,amarre);
  return capas;
}


// Recortar cada tramo contra las huellas locales de las tarimas giradas.
// Dos puntos en el mismo borde representan la caída vertical del cable.
// Con `escenario`, la tarima principal cuenta como una más y el piso es el que la rodea.
export function sobreTarimas(camino:Vector[], elementos:Elemento[], escenario?:Pick<Plano,"ancho"|"fondo"|"alturaEscenario">):Vector[] {
  const tarimas:Pick<Elemento,"x"|"y"|"z"|"giro"|"ancho"|"fondo"|"alto">[]=elementos.filter(e=>e.tipo==="tarima");
  const piso=escenario ? -escenario.alturaEscenario : 0;
  if (escenario) tarimas.push({x:escenario.ancho/2,y:escenario.fondo/2,z:piso,giro:0,ancho:escenario.ancho,fondo:escenario.fondo,alto:escenario.alturaEscenario});
  if (!tarimas.length) return camino;
  const ruta:Vector[]=[];
  for (let i=1;i<camino.length;i++) {
    const inicio=camino[i-1], delta=restar(camino[i],inicio);
    if (Math.hypot(...delta)<1e-8) continue;
    const cortes=new Set([0,1]);
    const intervalos=tarimas.flatMap(e=>{
      const origen=giroZ(restar(inicio,[e.x,e.y,0]),-e.giro);
      const direccion=giroZ(delta,-e.giro);
      let a=0,b=1;
      for (const k of [0,1]) {
        const mitad=(k===0?e.ancho:e.fondo)/2;
        if (Math.abs(direccion[k])<1e-9) {
          if (Math.abs(origen[k])>mitad) return [];
          continue;
        }
        const u=(-mitad-origen[k])/direccion[k],v=(mitad-origen[k])/direccion[k];
        a=Math.max(a,Math.min(u,v)); b=Math.min(b,Math.max(u,v));
      }
      if (a>=b) return [];
      cortes.add(a);cortes.add(b);
      return [{a,b,z:e.z+e.alto}];
    });
    const tramos=[...cortes].sort((a,b)=>a-b);
    for (let j=1;j<tramos.length;j++) {
      const a=tramos[j-1],b=tramos[j],t=(a+b)/2;
      const z=Math.max(piso,...intervalos.filter(p=>p.a<=t && t<=p.b).map(p=>p.z));
      for (const k of [a,b]) {
        const punto=sumar(inicio,escalar(delta,k));
        punto[2]+=z;
        if(!ruta.length || Math.hypot(...restar(punto,ruta[ruta.length-1]))>1e-8) ruta.push(punto);
      }
    }
  }
  return ruta;
}

// Caras cortas para intercalar la rampa con las sombras y la cubierta del cable.
function pintarAccesorio(ctx:CanvasRenderingContext2D,camara:Camara,capas:CapaLuz[],{tipo,centro,eje,ancho,marca}:Accesorio){
  const n:Vector=[-eje[1],eje[0],0];
  const punto=(x:number,y:number,z:number)=>camara.proyectar(sumar(centro,sumar(escalar(eje,x),[n[0]*y,n[1]*y,z])));
  const panel=(v:(Vector|null)[],color:string,orden=0)=>{
    if(!v.every(p=>p!==null)) return;
    const profundidad=v.reduce((s,p)=>s+p[2],0)/4-(centro[2]>.01?.175:0)-orden;
    capas.push({profundidad,pintar(){
      trazado(ctx,v);ctx.fillStyle=color;ctx.fill();
      ctx.lineWidth=.55;ctx.strokeStyle=color;ctx.stroke();
    }});
  };
  const cara=(x:number,X:number,y:number,Y:number,z:number,Z:number,color:string,orden=0)=>
    panel([punto(x,y,z),punto(X,y,z),punto(X,Y,Z),punto(x,Y,Z)],color,orden);
  const r=ancho/2;
  if(tipo==="velcro"){
    cara(-.015,.015,-r,r,.007,.007,"#141b23",.027);
    for(const lado of [-1,1]) cara(-.015,.015,lado*r,lado*(r+.004),.007,-.006,"#293340",.026);
    cara(-.012,.012,-r*.8,r*.7,.008,.008,"#434e59",.029);
    for(let i=-3;i<=3;i++) cara(i*.003,i*.003+.0008,-r*.7,r*.6,.009,.009,"#616974",.03);
    // Lengüeta solapada, costura y borde de identificación.
    cara(-.014,.014,r*.18,r+.005,.01,.008,"#202832",.037);
    for(let k=-2;k<=2;k++) cara(k*.005-.001,k*.005+.001,r*.36,r*.36+.001,.011,.011,"#939eaa",.039);
    cara(.008,.012,-r*.8,r+.003,.012,.012,marca??"#e9af45",.041);
    return;
  }
  for(const x of [-.256,.256]){
    for(const lado of [-1,1]){
      const y=lado*.043;
      panel([punto(x,y,.022),punto(x,lado*r,-.008),punto(x,lado*.023,-.008),punto(x,lado*.023,.01)],"#10161e",.006);
    }
    panel([punto(x,-.043,.022),punto(x,.043,.022),punto(x,.023,.01),punto(x,-.023,.01)],"#343942",.008);
  }
  for(let i=0;i<16;i++){
    const x=(i-8)*.032,X=x+.032;
    cara(x,X,-r-.005,r+.005,-.008,-.008,"rgba(5,9,15,.32)",-.085);
    for(const lado of [-1,1]){
      const y=lado*.043;
      cara(x,X,y,lado*r,.022,-.008,lado===1?"#232932":"#353d46");
      // Estrías inclinadas sobre cada faldón de goma.
      for(const d of [.003,.019]){
        const a=x+d;
        panel([punto(a,lado*.055,.019),punto(a+.006,lado*.055,.019),
          punto(a+.014,lado*.108,-.002),punto(a+.008,lado*.108,-.002)],"#10161d",.009);
        panel([punto(a+.006,lado*.055,.02),punto(a+.007,lado*.055,.02),
          punto(a+.015,lado*.108,-.001),punto(a+.014,lado*.108,-.001)],"#4a525a",.011);
      }
    }
    cara(x,X,-.043,.043,.022,.022,"#131921",.042);
    cara(x,X,-.035,.035,.024,.024,"#cc9026",.045);
    cara(x+.001,X-.001,-.031,.031,.025,.025,"#edb741",.047);
    for(const lado of [-1,1]){
      panel([punto(x+.007,lado*.025,.026),punto(x+.013,lado*.025,.026),
        punto(x+.025,0,.026),punto(x+.019,0,.026)],"#cf9227",.067);
      panel([punto(x+.013,lado*.025,.027),punto(x+.015,lado*.025,.027),
        punto(x+.027,0,.027),punto(x+.025,0,.027)],"#ffda70",.069);
      if(i===0 || i===15){
        const centro=x+.016;
        for(const [radio,tinta] of [[.005,"#232930"],[.003,"#879098"]] as const)
          panel(Array.from({length:8},(_,j)=>punto(centro+radio*Math.cos(j*Math.PI/4),
            lado*.022+radio*Math.sin(j*Math.PI/4),.028)),tinta,.08-radio);
      }
    }
  }
}
