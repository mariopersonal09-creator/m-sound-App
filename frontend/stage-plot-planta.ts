import { boquillasDe } from "./stage-plot-efectos.ts";
import { modulosDeValla, PARED_VALLA } from "./stage-plot-estructuras.ts";
import { musicoVisible, tipos, type Elemento, type Tipo } from "./stage-plot-modelo.ts";
import { limitesMontaje, proyeccionesDelMontaje, usaProyeccionMusico } from "./stage-plot-equipo.ts";
import { dibujarIlustracion } from "./stage-plot-ilustraciones.ts";
import { esDBR12, huellaDBR12, piesParal } from "./stage-plot-marcas.ts";
import { geometriaArreglo } from "./stage-plot-line-array.ts";
import { peldanosDe } from "./stage-plot-estructuras.ts";

/** Símbolos técnicos vistos desde arriba para la Planta 2D. A 0° el frente queda hacia abajo, hacia el público. */
export type Familia =
  | "bateria" | "tambor" | "tambores" | "platillo" | "cajon" | "guitarra" | "teclado" | "altavoz" | "lineArray" | "sub" | "monitor"
  | "musico" | "microfono" | "amplificador" | "luz" | "barraLuz" | "tarima" | "pantalla" | "truss" | "energia" | "acordeon"
  | "viento" | "percusionMenor" | "soporte" | "conexion" | "caja" | "escalera" | "rampa" | "baranda" | "cubierta" | "torre" | "efecto" | "video";

const familias: Partial<Record<Tipo, Familia>> = {
  bateria: "bateria", bateriaCompacta: "bateria", bateriaMalla: "bateria",
  bombo: "tambor", bomboAlto: "tambor", tom: "tambor", tomPiso: "tambor", redoblante: "tambor", redoblanteAlto: "tambor",
  timbalSolo: "tambor", tamborAlegre: "tambor", djembe: "tambor", cajaVallenata: "tambor",
  congas: "tambores", congasTres: "tambores", timbales: "tambores", bongo: "tambores",
  platillo: "platillo", hiHat: "platillo", cajon: "cajon",
  guitarra: "guitarra", bajo: "guitarra", vihuela: "guitarra", requinto: "guitarra", banjo: "guitarra", teclado: "teclado",
  pa: "altavoz", lineArray: "lineArray", sub: "sub", monitor: "monitor",
  voz: "microfono", micInstrumento: "microfono", micJirafaCorta: "microfono", micAereo: "microfono", micPinza: "microfono", micInalambrico: "microfono",
  ampliGuitarra: "amplificador", gabineteBajo: "amplificador", cabezoteBajo: "amplificador",
  luz: "luz", parLed: "luz", beam: "luz", wash: "luz", blinder: "barraLuz", barraLed: "barraLuz", leko: "luz", seguidor: "luz", maquinaHumo: "luz", consolaLuces: "luz",
  tarima: "tarima", alfombra: "tarima", pistaBaile: "tarima", led: "pantalla", truss: "truss", energia: "energia", acordeon: "acordeon",
  violin: "guitarra", viola: "guitarra", violonchelo: "guitarra", contrabajo: "guitarra", guitarraClasica: "guitarra", clarinete: "viento", flauta: "viento",
  trompeta: "viento", trombon: "viento", bombardino: "viento", saxofon: "viento", saxofonista: "musico",
  campana: "percusionMenor", guacharaca: "percusionMenor", toys: "percusionMenor", cortinilla: "percusionMenor", percusion: "percusionMenor", pad: "percusionMenor",
  basePlatillo: "soporte", baseRedoblante: "soporte", soporteTom: "soporte", pataTom: "soporte", baseHiHat: "soporte",
  pedalBombo: "soporte", sillaBateria: "soporte", pedalSustain: "soporte", baseTeclado: "soporte", baseGuitarra: "soporte",
  mesaPercusion: "soporte", atril: "soporte", baseCongas: "soporte", di: "conexion", caja: "conexion", inEar: "conexion",
  escalera: "escalera", rampa: "rampa", baranda: "baranda", vallaPublico: "baranda", vallaPeatonal: "baranda",
  criojet: "efecto", lanzallamas: "efecto", chispas: "efecto", venturi: "efecto", canonConfeti: "efecto", pirotecnia: "efecto", cilindroCO2: "efecto", arcoEntrada: "truss", marcoPantalla: "truss",
  carpa: "cubierta", carpaCerrada: "cubierta", camaraVideo: "video", switcher: "video", casaConsolas: "cubierta", techoDosAguas: "cubierta", techoArco: "cubierta", techoInclinado: "cubierta",
  torreSonido: "torre", torreLuces: "torre",
};

export const familiaDe = (tipo: Tipo): Familia => familias[tipo] ?? "caja";

/** Estructuras que se dibujan a su tamaño real, debajo de los equipos. */
export const esEstructura = (tipo: Tipo) => ["tarima", "pantalla", "truss", "escalera", "rampa", "baranda", "cubierta", "torre"].includes(familiaDe(tipo));

export function minimoVisualPlanta(tipo: Tipo, minimo: number): number {
  return familiaDe(tipo) === "microfono" || tipo === "inEar" ? Math.round(minimo * 1.45) : minimo;
}

/** Tamaño en píxeles del símbolo: respeta la proporción real y se mantiene dentro de un rango legible. */
export function tamanoDeSimbolo(elemento: Elemento, escala: number, minimo: number, maximo: number, mostrarMusicos = true): [number, number] {
  const dbr = esDBR12(elemento);
  const proyectado = usaProyeccionMusico(elemento, mostrarMusicos);
  const [anchoReal, fondoReal] = proyectado ? marcoDeMusico(elemento, mostrarMusicos) : dbr ? huellaDBR12(elemento) : [elemento.ancho, elemento.fondo];
  if (musicoVisible(elemento, mostrarMusicos) && elemento.tipo !== "saxofonista") { minimo *= 1.55; maximo *= 1.8; }
  if (dbr && elemento.alturaSoporte !== undefined) { minimo *= 1.55; maximo *= 1.55; }
  const ancho = Math.max(1, anchoReal * escala), fondo = Math.max(1, fondoReal * escala);
  if (esEstructura(elemento.tipo)) return [Math.max(12, ancho), Math.max(8, fondo)];
  const mayor = Math.max(ancho, fondo);
  const factor = Math.min(maximo, Math.max(minimo, mayor)) / mayor;
  // La guitarra y el bajo se reconocen por el mástil; su símbolo reserva más alto que ancho.
  if (!proyectado && familiaDe(elemento.tipo) === "guitarra") { const lado = Math.min(maximo, Math.max(minimo * 1.15, mayor)); return [lado * 0.82, lado]; }
  const corto = minimo * 0.55;
  return [Math.max(corto, ancho * factor), Math.max(corto, fondo * factor)];
}

export interface EstiloDeSimbolo {
  color: string;
  impreso: boolean;
}

const materiales: Partial<Record<Familia, string>> = {
  tambores: "#b59473", tambor: "#a17856", platillo: "#cba771", cajon: "#ae8053",
  acordeon: "#796457", viento: "#c6a060", percusionMenor: "#a5825f",
  soporte: "#697277", microfono: "#515b61", luz: "#424a52", barraLuz: "#464f56",
};

function dibujarDBR12(ctx: CanvasRenderingContext2D, e: Elemento, ancho: number, alto: number, impreso: boolean) {
  const [huellaX, huellaY] = huellaDBR12(e);
  const sx = ancho / huellaX, sy = alto / huellaY;
  ctx.save();
  ctx.lineCap = "round";
  if (e.alturaSoporte !== undefined) {
    for (const [x, y] of piesParal) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(x * sx, -y * sy);
      ctx.strokeStyle = impreso ? "#373b3e" : "#aab2b5";
      ctx.lineWidth = Math.max(2, .032 * sx);
      ctx.stroke();
      ctx.fillStyle = impreso ? "#171a1c" : "#778186";
      ctx.fillRect(x * sx - 1.5, -y * sy - 1.5, 3, 3);
    }
  }
  const w = e.ancho * sx / 2, h = e.fondo * sy / 2;
  ctx.beginPath();
  ctx.moveTo(-w * .64, -h);
  ctx.lineTo(w * .64, -h);
  ctx.lineTo(w, h * .80);
  ctx.lineTo(w * .92, h);
  ctx.lineTo(-w * .92, h);
  ctx.lineTo(-w, h * .80);
  ctx.closePath();
  ctx.fillStyle = "#34383b";
  ctx.fill();
  ctx.strokeStyle = impreso ? "#17191a" : "#b5bcbe";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = "#111416";
  for (const lado of [-1, 1]) ctx.fillRect(lado * w * .70 - w * .055, -h * .29, w * .11, h * .54);
  ctx.fillRect(-w * .44, -h * .44, w * .88, h * .44);
  ctx.fillStyle = "#717779";
  ctx.fillRect(-w * .38, -h * .28, w * .76, h * .13);
  ctx.fillStyle = "#a5abad";
  ctx.fillRect(-w * .88, h * .70, w * 1.76, h * .18);
  ctx.restore();
}

function dibujarMusico(ctx: CanvasRenderingContext2D, ancho: number, alto: number, tenor: boolean) {
  ctx.save();
  ctx.scale(ancho / 64, alto / 70);
  ctx.lineCap = ctx.lineJoin = "round";
  const ovalo = (x: number, y: number, rx: number, ry: number, tono: string, giro = 0) => {
    ctx.fillStyle = tono;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, giro, 0, Math.PI * 2);
    ctx.fill();
  };
  const brazo = (lado: number, manoX: number, manoY: number) => {
    ctx.strokeStyle = "#778185";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(lado * 16, -6);
    ctx.quadraticCurveTo(lado * 32, 3, manoX, manoY);
    ctx.stroke();
    ctx.strokeStyle = "#475158";
    ctx.lineWidth = 6;
    ctx.stroke();
    ovalo(manoX, manoY, 3.4, 2.7, "#c8ab90");
  };
  ovalo(0, -6, 24, 11, "#8b9395");
  ovalo(0, -6, 22.8, 10, "#404b51");
  const campanaX = tenor ? -18 : -14, campanaY = tenor ? 25 : 21;
  ctx.beginPath();
  ctx.moveTo(0,3);
  ctx.quadraticCurveTo(-2,9,-5,14);
  ctx.bezierCurveTo(-8,29,campanaX,30,campanaX,campanaY);
  ctx.strokeStyle = "#815e34"; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = "#deba74"; ctx.lineWidth = 3; ctx.stroke();
  brazo(1,-2,11);
  brazo(-1,-8,tenor ? 21 : 18);
  ovalo(campanaX,campanaY,tenor ? 7.8 : 6,tenor ? 5.7 : 4.4,"#e4c278",-.42);
  ovalo(campanaX,campanaY,tenor ? 5.6 : 4.2,tenor ? 3.6 : 2.7,"#62472d",-.42);
  ovalo(0,-6,9.2,11.3,"#b79a83");
  ovalo(0,-8,9.3,9.7,"#494440");
  ctx.restore();
}

export function marcoDeMusico(e: Elemento, mostrarMusicos = true): [number, number] {
  const { min, max } = limitesMontaje(e, 0, mostrarMusicos);
  return [0,1].map(i => 2*Math.max(-min[i],max[i]) + .04) as [number,number];
}

function dibujarMontaje(ctx: CanvasRenderingContext2D, e: Elemento, ancho: number, alto: number, impreso: boolean, mostrarMusicos: boolean) {
  const [w,h] = marcoDeMusico(e, mostrarMusicos);
  ctx.save();
  ctx.lineWidth = .6;
  ctx.lineJoin = "round";
  for (const { puntos, color, humano } of proyeccionesDelMontaje(e, mostrarMusicos)) {
    ctx.beginPath();
    puntos.forEach(([x,y],i) => i ? ctx.lineTo(x*ancho/w,-y*alto/h) : ctx.moveTo(x*ancho/w,-y*alto/h));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = humano ? (impreso ? "#46494a" : "#a4adae") : (impreso ? "#363737" : "#a9a39c");
    ctx.stroke();
  }
  ctx.restore();
}

export function dibujarSimbolo(ctx: CanvasRenderingContext2D, elemento: Elemento, ancho: number, alto: number, { color: acento, impreso }: EstiloDeSimbolo, mostrarMusicos = true) {
  if (usaProyeccionMusico(elemento, mostrarMusicos)) return dibujarMontaje(ctx, elemento, ancho, alto, impreso, mostrarMusicos);
  if (elemento.tipo === "saxofonista") return dibujarMusico(ctx, ancho, alto, elemento.saxo === "tenor");
  if (esDBR12(elemento)) return dibujarDBR12(ctx, elemento, ancho, alto, impreso);
  if (dibujarIlustracion(ctx, elemento.tipo, ancho, alto, elemento.modeloComercial)) return;
  const familia = familiaDe(elemento.tipo);
  const w = ancho / 2, h = alto / 2, r = Math.min(w, h);
  const relleno = materiales[familia] ?? "#454e54";
  const suave = familia === "viento" ? "#987949" : "#606b70";
  const fondo = "#252c31";
  const color = impreso ? "#495158" : "#9ba6a8";
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = impreso ? 1.6 : 1.4;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const pintar = (color2: string = relleno) => { ctx.fillStyle = color2; ctx.fill(); ctx.stroke(); };
  const caja = (x: number, y: number, bw: number, bh: number, radio = 3, tinte = relleno) => { ctx.beginPath(); ctx.roundRect(x, y, bw, bh, Math.min(radio, bw / 2, bh / 2)); pintar(tinte); };
  const circulo = (x: number, y: number, radio: number, tinte = relleno) => { ctx.beginPath(); ctx.arc(x, y, Math.max(1, radio), 0, Math.PI * 2); pintar(tinte); };
  const raya = (x1: number, y1: number, x2: number, y2: number) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const poligono = (puntos: [number, number][], tinte = relleno) => { ctx.beginPath(); puntos.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); pintar(tinte); };
  const sigla = (texto: string, tam = Math.max(8, Math.min(13, r * 0.8))) => {
    ctx.fillStyle = "#f0f4f5";
    ctx.font = `700 ${tam}px ui-monospace, Consolas, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(texto, 0, 0.5, ancho - 3);
  };
  const base = () => caja(-w, -h, ancho, alto, 4, fondo);
  const segmento = (x1: number, y1: number, x2: number, y2: number) => raya(w * x1, h * y1, w * x2, h * y2);
  const silueta = (puntos: [number, number][], tinte = relleno) => poligono(puntos.map(([x, y]) => [w * x, h * y]), tinte);
  const disco = (x: number, y: number, radio: number, tinte = relleno) => circulo(w * x, h * y, r * radio, tinte);
  const bloque = (x: number, y: number, dx: number, dy: number, tinte = relleno) => caja(w * x, h * y, w * dx, h * dy, 3, tinte);
  const tripode = (y = 0) => {
    for (const [dx, dy] of [[-0.75, 0.64], [0.75, 0.64], [0, -0.72]]) segmento(0, y, dx, dy);
    disco(0, y, 0.16, color);
  };

  switch (familia) {
    case "tambor": {
      const tipo = elemento.tipo;
      if (tipo === "bombo" || tipo === "bomboAlto") {
        bloque(-.72, -.60, 1.44, 1.38);
        bloque(-.79, -.66, 1.58, .22, fondo); bloque(-.79, .64, 1.58, .22, fondo);
        for (const x of [-.52, .52]) segmento(x, .69, x * 1.55, .99);
        if (tipo === "bombo") bloque(-.14, -.98, .28, .32, suave);
        else segmento(-.67, -.60, -.90, -.90);
        break;
      }
      if (tipo === "djembe") {
        // Patas de la base y parche de cuero con la cuerda en zigzag alrededor.
        for (const [x, y] of [[-.68, -.68], [.68, -.68], [.68, .68], [-.68, .68]]) { raya(0, 0, r * x, r * y); circulo(r * x, r * y, r * .09, fondo); }
        disco(0, 0, .80, "#8a4b2c");
        disco(0, 0, .60, "#ead9b8");
        ctx.strokeStyle = "#e0d6c0";
        for (let i = 0; i < 24; i++) {
          const punto = (k: number) => [Math.cos(k * Math.PI / 12) * r * (k % 2 ? .77 : .64), Math.sin(k * Math.PI / 12) * r * (k % 2 ? .77 : .64)] as const;
          raya(...punto(i), ...punto(i + 1));
        }
        ctx.strokeStyle = color;
        break;
      }
      const dePiso = tipo === "tomPiso";
      if (dePiso) {
        for (const [x, y] of [[-.99, .48], [.99, .48], [0, -.99]]) {
          raya(0, 0, r * x, r * y);
          circulo(r * x, r * y, r * .08, fondo);
        }
      }
      const redoblante = tipo === "redoblante" || tipo === "redoblanteAlto";
      if (redoblante) {
        bloque(.62, -.25, .37, .5, "#9ca4a4");
        segmento(.88, -.17, .88, .17);
      }
      const alegre = tipo === "tamborAlegre";
      const radio = alegre ? .96 : dePiso ? .72 : .86;
      disco(0, 0, radio, alegre ? "#876447" : redoblante ? "#565e60" : "#a1aaa7");
      disco(0, 0, radio - .16, alegre ? "#e5cfaa" : "#f1ece1");
      const herrajes = alegre ? 7 : redoblante ? 8 : 5;
      ctx.strokeStyle = alegre || redoblante ? "#e0d6c0" : color;
      for (let i = 0; i < herrajes; i++) {
        const a = i * 2 * Math.PI / herrajes;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        raya(x * (radio - .07), y * (radio - .07), x * (radio + .04), y * (radio + .04));
      }
      ctx.strokeStyle = color;
      if (tipo === "tom") bloque(-.16, -.93, .32, .19, fondo);
      if (tipo === "timbalSolo") bloque(-.19, .76, .38, .18, "#858984");
      if (tipo === "redoblanteAlto") segmento(0, .81, 0, 1);
      break;
    }
    case "tambores": {
      const n = 2;
      const timbales = elemento.tipo === "timbales";
      const bongo = elemento.tipo === "bongo";
      const radio = Math.min(h, w / n) * .92;
      segmento(-.63, 0, .63, 0);
      for (let i = 0; i < n; i++) {
        const x = -w + (ancho / n) * (i + 0.5);
        const tamano = radio * (1 - (bongo ? .27 : .10) * i);
        circulo(x, 0, tamano, timbales ? "#adb6b5" : "#805e46");
        circulo(x, 0, tamano * .78, timbales ? "#eeeae1" : "#dbc49d");
      }
      if (timbales) bloque(-.19, -.94, .38, .33, "#515955");
      break;
    }
    case "platillo": {
      const doble = elemento.tipo === "hiHat";
      if (doble) bloque(-.15, .52, .30, .45, fondo);
      disco(0, doble ? -.13 : 0, doble ? .72 : .94);
      disco(0, doble ? -.13 : 0, doble ? .51 : .72, "#dcc296");
      disco(0, doble ? -.13 : 0, .18, "#a37c49");
      break;
    }
    case "microfono": {
      switch (elemento.tipo) {
        // Como en el 3D, con giro 0 la cápsula apunta al frente (abajo en la planta), hacia la fuente que capta.
        case "micInstrumento":
          tripode(0); segmento(0, -0.34, 0.2, 0.56); bloque(0.04, 0.52, 0.32, 0.44, "#32383e");
          segmento(.06, .86, .34, .86);
          break;
        case "micJirafaCorta":
          bloque(-0.75, -0.74, 1.5, 0.38, suave); segmento(-0.43, -0.37, 0.32, 0.31);
          bloque(0.18, 0.22, 0.64, 0.31, "#adb2b1");
          segmento(.63, .52, .63, .24);
          break;
        case "micAereo":
          tripode(-0.23); segmento(0, -0.23, 0, 0.83); segmento(0, 0.83, 0.64, 0.83);
          bloque(0.47, 0.25, 0.34, 0.49, suave); segmento(0.48, 0.42, 0.8, 0.42);
          break;
        case "micPinza":
          silueta([[-0.72, 0.36], [0.46, 0.13], [-0.59, -0.52], [-0.13, -0.01]], suave);
          segmento(0.22, 0.07, 0.52, 0.56); disco(0.57, 0.64, 0.22, color);
          break;
        case "micInalambrico":
          ctx.rotate(-Math.PI / 6);
          silueta([[-0.3, -0.46], [0.3, -0.46], [0.21, 0.82], [-0.21, 0.82]], suave);
          disco(0, -0.48, 0.42, "#c2c6c4");
          for (const y of [-.63, -.51, -.39]) segmento(-.26, y, .26, y);
          bloque(-.17, -.08, .34, .24, fondo);
          break;
      }
      break;
    }
    case "amplificador": {
      const combo = elemento.tipo === "ampliGuitarra";
      ctx.lineWidth = Math.min(1.4, r * .065);
      base();
      if (elemento.tipo === "gabineteBajo") {
        for (const x of [-.92, .68]) for (const y of [-.91, .58]) bloque(x, y, .24, .33, suave);
        bloque(-.58, .7, 1.16, .16, "#384556");
        break;
      }
      if (combo) {
        bloque(-.32, -.18, .64, .36, "#161c21");
        for (const x of [-.32, .23]) bloque(x, -.21, .09, .42, color);
      } else {
        for (const x of [-.79, .17]) for (let i = 0; i < 5; i++)
          segmento(x, -.58 + .21 * i, x + .62, -.58 + .21 * i);
      }
      bloque(-.91, .46, 1.82, .46, combo ? "#d6b073" : "#909ba4");
      ctx.strokeStyle = fondo;
      for (let i = 0; i < 8; i++) disco(-.77 + i * .22, .69, .074, i === 7 ? "#ff6b3f" : fondo);
      break;
    }
    case "luz": {
      const tipo = elemento.tipo;
      if (tipo === "parLed") {
        disco(0, 0, .86);
        disco(0, 0, .64, fondo);
        for (const [x, y] of [[0, -.32], [-.28, .14], [.28, .14], [0, .34]]) disco(x, y, .14, "#bbc3bc");
      } else if (tipo === "leko" || tipo === "seguidor") {
        bloque(-.38, -.90, .76, .70);
        bloque(-.24, -.20, .48, .62, suave);
        bloque(tipo === "leko" ? -.44 : -.32, .42, tipo === "leko" ? .88 : .64, .48, fondo);
        if (tipo === "seguidor") for (const x of [-.72, .72]) segmento(0, -.10, x, -.62);
      } else if (tipo === "maquinaHumo") {
        bloque(-.72, -.70, 1.44, 1.10);
        for (const [x, r] of [[-.24, .16], [0, .24], [.28, .18]]) disco(x, .66, r, "#bbc3bc");
      } else if (tipo === "consolaLuces") {
        bloque(-.92, -.72, 1.84, 1.44);
        for (const x of [-.6, -.3, 0, .3, .6]) segmento(x, -.55, x, -.05);
        for (const x of [-.72, .08]) bloque(x, .18, .64, .38, fondo);
      } else if (tipo === "luz") {
        bloque(-.60, -.76, 1.20, 1.44);
        for (const x of [-.69, .69]) segmento(x, -.38, x, .57);
        silueta([[-.64, .41], [.64, .41], [.83, .89], [-.83, .89]], fondo);
        segmento(-.48, .49, .48, .49);
      } else {
        const beam = tipo === "beam";
        bloque(-.82, -.81, 1.64, 1.25, fondo);
        for (const x of [-.69, .69]) bloque(x - .12, -.37, .24, .96, suave);
        bloque(beam ? -.31 : -.51, -.48, beam ? .62 : 1.02, 1.24);
        disco(0, .43, beam ? .23 : .39, "#a7b1b5");
        if (!beam) for (const x of [-.16, .16]) disco(x, .44, .11, "#d7dbd9");
      }
      break;
    }
    case "barraLuz": {
      base(); caja(-w, -h, ancho, alto, h);
      if (elemento.tipo === "blinder") {
        for (const x of [-.43, .43]) for (const y of [-.40, .40]) disco(x, y, .28, "#d7c6a6");
      } else {
        const n = Math.max(5, Math.floor(ancho / 9));
        for (let i = 0; i < n; i++) circulo(-w + (ancho / n) * (i + 0.5), 0, Math.min(h * .43, ancho / n * .28), "#bdc5c6");
      }
      break;
    }
    case "tarima": {
      ctx.strokeStyle = impreso ? "#8f989a" : "#46525a";
      if (elemento.tipo === "pistaBaile") {
        // Damero de módulos de cerca de 1 m.
        caja(-w, -h, ancho, alto, 1, impreso ? "#e9dfd2" : "#8a5c3640");
        const nx = Math.max(1, Math.min(30, Math.round(elemento.ancho))), ny = Math.max(1, Math.min(30, Math.round(elemento.fondo)));
        ctx.fillStyle = impreso ? "#d3c1aa" : "#a9794a66";
        for (let j = 0; j < ny; j++) for (let i = j % 2; i < nx; i += 2) ctx.fillRect(-w + ancho * i / nx, -h + alto * j / ny, ancho / nx, alto / ny);
        break;
      }
      const alfombra = elemento.tipo === "alfombra";
      if (alfombra) ctx.setLineDash([4, 3]);
      caja(-w, -h, ancho, alto, 3, impreso ? "#c3c6c51e" : "#707d8416");
      ctx.setLineDash([]);
      ctx.save(); ctx.beginPath(); ctx.rect(-w, -h, ancho, alto); ctx.clip();
      ctx.strokeStyle = impreso ? "#989fa530" : "#63747c38"; ctx.lineWidth = 1;
      if (alfombra) {
        for (let y = -h + 6; y < h; y += 9) raya(-w, y, w, y);
      } else {
        for (let d = 0; d < ancho + alto; d += 13) raya(-w + d, -h, -w + d - alto, h);
      }
      ctx.restore();
      if (!alfombra) raya(-w, h, w, h);
      break;
    }
    case "pantalla": caja(-w, -h, ancho, alto, 1, "#4f565c"); {
      // Con módulos, las rayas son sus uniones.
      const paso = elemento.pantalla ? ancho / elemento.pantalla.columnas : 14;
      if (paso >= 3) for (let x = -w + paso; x < w - 1; x += paso) raya(x, -h, x, h);
      break;
    }
    case "truss": {
      ctx.strokeStyle = impreso ? "#879397" : "#526168";
      caja(-w, -h, ancho, alto, 1, impreso ? "#b0b8bd36" : "#75828b26");
      const paso = Math.max(8, alto);
      ctx.lineWidth = 1;
      for (let x = -w, i = 0; x < w - 1; x += paso, i++) raya(x, i % 2 ? h : -h, Math.min(w, x + paso), i % 2 ? -h : h);
      break;
    }
    case "escalera": {
      // Peldaños y flecha hacia donde sube, que es el fondo.
      ctx.strokeStyle = impreso ? "#68767c" : "#8796a0";
      caja(-w, -h, ancho, alto, 1, impreso ? "#c3c6c533" : "#707d8430");
      ctx.lineWidth = 1;
      const n = peldanosDe(elemento.alto);
      for (let i = 1; i < n; i++) raya(-w, -h + alto * i / n, w, -h + alto * i / n);
      raya(0, h * .7, 0, -h * .7); raya(-w * .18, -h * .4, 0, -h * .7); raya(w * .18, -h * .4, 0, -h * .7);
      break;
    }
    case "rampa":
      ctx.strokeStyle = impreso ? "#68767c" : "#8796a0";
      caja(-w, -h, ancho, alto, 1, impreso ? "#c3c6c533" : "#707d8430");
      ctx.lineWidth = 1;
      // El lado alto queda al fondo.
      raya(-w, h, 0, -h); raya(w, h, 0, -h);
      break;
    case "baranda": {
      ctx.strokeStyle = impreso ? "#515c62" : "#aeb9c2";
      const frente = elemento.tipo === "vallaPublico" ? -alto * PARED_VALLA : 0, n = elemento.tipo === "vallaPublico" ? modulosDeValla(elemento.ancho) : elemento.tipo === "vallaPeatonal" ? Math.max(1, Math.round(elemento.ancho / 2.3)) : Math.max(1, Math.round(elemento.ancho));
      if (elemento.tipo === "vallaPublico") caja(-w, -h, ancho, alto, 1, impreso ? "#c3c6c526" : "#707d8420");
      ctx.lineWidth = 2;
      raya(-w, frente, w, frente);
      for (let i = 0; i <= n; i++) raya(-w + ancho * i / n, elemento.tipo === "vallaPublico" ? -h : frente - 3, -w + ancho * i / n, frente + 3);
      break;
    }
    case "efecto": {
      const n = boquillasDe(elemento), paso = 2 / n;
      const cada = (dibujo: (x: number) => void) => { for (let i = 0; i < n; i++) dibujo(-1 + paso * (i + 0.5)); };
      const claro = "#d7dcdb", oro = "#e0b436", fuego = "#d9633d";
      /** Estrella de destellos alrededor de la boquilla. */
      const rayos = (x: number, y: number, cuantos: number, r0: number, r1: number) => {
        for (let i = 0; i < cuantos; i++) { const a = Math.PI * 2 * i / cuantos; raya(w * x + r * r0 * Math.cos(a), h * y + r * r0 * Math.sin(a), w * x + r * r1 * Math.cos(a), h * y + r * r1 * Math.sin(a)); }
      };
      switch (elemento.tipo) {
        case "criojet":
          bloque(-.94, -.62, 1.88, 1.5);
          cada(x => { for (const [dx, dy, t] of [[-.30, -.30, .30], [.30, -.30, .30], [0, -.62, .34], [0, .02, .26]]) disco(x + dx / n, dy, t / Math.sqrt(n), claro); disco(x, -.16, .16 / Math.sqrt(n), fondo); });
          break;
        case "lanzallamas":
          bloque(-.94, -.94, 1.88, 1.88);
          cada(x => { const k = 1 / n; silueta([[x, -.78], [x + .34 * k, -.22], [x + .46 * k, .24], [x + .24 * k, .66], [x - .24 * k, .66], [x - .46 * k, .24], [x - .18 * k, -.10]], fuego); silueta([[x, -.02], [x + .20 * k, .30], [x + .10 * k, .56], [x - .10 * k, .56], [x - .20 * k, .30]], oro); });
          break;
        case "chispas":
          bloque(-.90, -.90, 1.80, 1.80);
          cada(x => { const k = 1 / Math.sqrt(n); silueta(Array.from({ length: 16 }, (_, i): [number, number] => { const a = Math.PI * i / 8, q = (i % 2 ? .26 : .74) * k; return [x + q * r / w * Math.cos(a), q * r / h * Math.sin(a)]; }), oro); disco(x, 0, .14 * k, claro); });
          break;
        case "venturi":
          bloque(-.84, -.20, 1.68, 1.10);
          silueta([[-.34, .62], [.34, .62], [.56, -.50], [-.56, -.50]], suave);
          for (const [x, y, c] of [[-.52, -.80, fuego], [-.10, -.92, claro], [.34, -.78, oro], [.70, -.94, claro]] as const) caja(w * x - r * .07, h * y - r * .07, r * .18, r * .14, 0, c);
          break;
        case "canonConfeti":
          bloque(-.80, .10, 1.60, .80);
          for (const x of [-.42, .42]) silueta([[x - .22, .50], [x + .22, .50], [x + .28, -.60], [x - .28, -.60]], suave);
          for (const [x, y, c] of [[-.55, -.84, oro], [-.05, -.80, fuego], [.50, -.88, claro]] as const) caja(w * x - r * .07, h * y - r * .07, r * .18, r * .14, 0, c);
          break;
        case "pirotecnia":
          bloque(-.94, -.94, 1.88, 1.88, suave);
          cada(x => { disco(x, 0, .46 / Math.sqrt(n), fuego); disco(x, 0, .20 / Math.sqrt(n), fondo); rayos(x, 0, 8, .52 / Math.sqrt(n), .78 / Math.sqrt(n)); });
          break;
        default:
          disco(0, 0, .92, "#8f999f"); disco(0, 0, .40, oro); segmento(0, 0, 0, -.70);
      }
      break;
    }
    case "video":
      if (elemento.tipo === "camaraVideo") {
        for (const [x, y] of [[-.88, .78], [.88, .78], [0, -.92]]) { segmento(0, 0, x, y); disco(x, y, .09); }
        bloque(-.30, -.28, .60, .82);
        silueta([[-.20, -.28], [.20, -.28], [.38, -.74], [-.38, -.74]], "#7acde8");
        disco(.02, .12, .13, "#c8402f");
      } else {
        bloque(-.96, -.90, 1.92, 1.80);
        for (const x of [-.82, -.36]) bloque(x, -.76, .42, .46, "#7acde8");
        bloque(-.82, -.08, .88, .78, fondo);
        for (const y of [.14, .46]) for (const x of [-.66, -.48, -.30, -.12]) disco(x, y, .09, y < .3 ? "#68b57c" : "#c8402f");
        bloque(.24, -.40, .58, .84, suave);
      }
      break;
    case "cubierta": {
      // Contorno punteado con sus columnas y la cumbrera: lo de abajo se ve.
      ctx.strokeStyle = impreso ? "#68767c" : "#8796a0";
      ctx.setLineDash([7, 5]);
      caja(-w, -h, ancho, alto, 1, impreso ? "#c3c6c50d" : "#707d840a");
      ctx.lineWidth = 1;
      if (elemento.tipo === "carpaCerrada" || elemento.tipo === "casaConsolas") {
        // Paredes de lona en tres lados; el abierto mira a la tarima.
        ctx.setLineDash([]); ctx.lineWidth = 2.4;
        raya(-w, -h, -w, h); raya(-w, h, w, h); raya(w, h, w, -h);
        ctx.setLineDash([7, 5]); ctx.lineWidth = 1;
      }
      if (elemento.tipo === "carpa" || elemento.tipo === "carpaCerrada" || elemento.tipo === "casaConsolas") { raya(-w, -h, w, h); raya(w, -h, -w, h); }
      else if (elemento.tipo === "techoInclinado") raya(-w, h - 4, w, h - 4);
      else raya(0, -h, 0, h);
      ctx.setLineDash([]);
      const lado = Math.max(4, Math.min(9, r * .12));
      for (const x of [-w, w - lado]) for (const y of [-h, h - lado]) ctx.fillRect(x, y, lado, lado);
      break;
    }
    case "torre": {
      ctx.strokeStyle = impreso ? "#515c62" : "#aeb9c2";
      caja(-w, -h, ancho, alto, 1, impreso ? "#b0b8bd26" : "#75828b1f");
      ctx.lineWidth = 1.2;
      if (elemento.tipo === "torreSonido") { raya(0, -h, 0, h); raya(-w, h * .6, w, h * .6); circulo(0, -h * .6, Math.min(w, h) * .2, "#8796a0"); }
      else { raya(0, 0, -w, h); raya(0, 0, w, h); raya(0, 0, 0, -h); raya(-w, 0, w, 0); }
      break;
    }
    case "energia":
      base();
      ctx.lineWidth = 1;
      bloque(-.84, -.89, 1.68, 1.78, "#456950");
      for (const x of [-.54, 0, .54]) bloque(x - .21, -.49, .42, .98, fondo);
      ctx.strokeStyle = impreso ? "#f0f4ee" : acento;
      ctx.lineWidth = .85;
      poligono([[r * .12, -r * .62], [-r * .38, r * .10], [-r * .02, r * .10],
        [-r * .14, r * .62], [r * .38, -r * .14], [r * .02, -r * .14]], "#eff4e9");
      break;
    case "acordeon": {
      ctx.lineWidth = Math.min(1.3, r * .08);
      bloque(-.54, -.78, 1.08, 1.56, "#313143");
      for (const x of [-.98, .52]) {
        bloque(x, -.94, .46, 1.88, "#ae463a");
        segmento(x + .07, -.67, x + .39, -.67);
        segmento(x + .07, .67, x + .39, .67);
      }
      ctx.strokeStyle = "#cfaa87";
      const n = ancho >= 68 ? 10 : 5;
      for (let i = 0; i < n; i++) {
        const x = (i + .5) / n - .5;
        segmento(x, -.82, x, .82);
      }
      break;
    }
    case "viento": {
      if (elemento.tipo === "saxofon") {
        silueta([[-0.76, -0.75], [-0.31, -0.88], [-0.07, -0.57], [-0.13, 0.38], [0.19, 0.61],
          [0.36, 0.37], [0.36, 0.06], [0.81, -0.03], [0.73, 0.57], [0.29, 0.87], [-0.29, 0.67], [-0.45, 0.36], [-0.38, -0.57]]);
        for (const y of [-0.24, 0.04, 0.31]) disco(-0.27, y, 0.065, color);
      } else if (elemento.tipo === "trombon") {
        bloque(-0.78, -0.73, 0.9, 1.62, suave);
        segmento(-0.15, -0.53, -0.15, 0.65); segmento(-0.75, 0.23, 0.1, 0.23);
        silueta([[0.12, -0.68], [0.33, -0.67], [0.79, -0.85], [0.79, -0.3], [0.33, -0.43], [0.12, -0.43]]);
      } else {
        bloque(-0.73, 0.11, 1.27, 0.48, suave);
        silueta([[-0.89, -0.31], [0.31, -0.31], [0.87, -0.71], [0.87, 0.26], [0.31, 0.03], [-0.89, 0.03]]);
        for (const x of [-0.44, -0.16, 0.12]) { segmento(x, -0.64, x, 0.43); disco(x, -0.62, 0.12, color); }
      }
      break;
    }
    case "percusionMenor": {
      switch (elemento.tipo) {
        case "guacharaca":
          bloque(-0.36, -0.88, 0.72, 1.76, suave);
          for (const y of [-0.61, -0.37, -0.13, 0.11, 0.35, 0.59]) segmento(-0.34, y, 0.34, y);
          segmento(-0.77, 0.75, 0.77, -0.56);
          break;
        case "campana":
          silueta([[-0.28, -0.71], [0.28, -0.71], [0.78, 0.72], [-0.78, 0.72]]);
          segmento(-0.6, 0.37, 0.6, 0.37); segmento(-0.16, -0.75, 0.16, -0.91);
          break;
        case "cortinilla":
          // Barra con campanillas de mayor a menor, como se reconoce de frente.
          segmento(0, -.93, 0, -.62);
          for (let i = 0; i < 12; i++) segmento(-.86 + i * .156, -.42, -.86 + i * .156, .88 - i * .092);
          bloque(-.97, -.70, 1.94, .32, "#8a4b2c");
          break;
        case "toys":
          for (const x of [-0.43, 0.43]) {
            disco(x, -0.43, 0.36, relleno); segmento(x, -0.07, x * 1.65, 0.8);
          }
          break;
        case "pad":
          base();
          for (const x of [-0.79, -0.22, 0.35]) for (const y of [-0.72, 0.1]) bloque(x, y, 0.44, 0.63, suave);
          break;
        default:
          bloque(-0.91, -0.8, 1.82, 1.6, suave);
          disco(-0.48, 0.05, 0.51); disco(0.36, -0.23, 0.4); disco(0.52, 0.46, 0.26);
      }
      break;
    }
    case "soporte": {
      switch (elemento.tipo) {
        case "basePlatillo": tripode(); segmento(-0.45, 0, 0.54, -0.52); disco(0.54, -0.52, 0.14); break;
        case "baseRedoblante": tripode(0.24); disco(0, -0.28, 0.51, suave); segmento(-0.31, -0.28, 0.31, -0.28); break;
        case "soporteTom": bloque(-0.86, -0.72, 0.46, 1.44, suave); segmento(-0.38, -0.2, 0.52, -0.2); disco(0.61, -0.2, 0.28); break;
        case "pataTom": segmento(-0.35, -0.83, -0.35, 0.43); segmento(-0.35, 0.43, 0.55, 0.71); disco(0.62, 0.74, 0.18, color); break;
        case "baseHiHat": tripode(-0.2); bloque(-0.26, 0.08, 0.52, 0.79, relleno); disco(0, -0.2, 0.31, suave); break;
        case "pedalBombo": silueta([[-0.42, -0.44], [0.42, -0.44], [0.62, 0.82], [-0.62, 0.82]]); segmento(0, 0.45, 0, -0.78); disco(0, -0.8, 0.24); break;
        case "sillaBateria": tripode(0.28); disco(0, -0.07, 0.69, fondo); disco(0, -0.07, 0.5, suave); break;
        case "pedalSustain": bloque(-0.72, -0.82, 1.44, 1.64, suave); bloque(-0.44, -0.1, 0.88, 0.69); segmento(-0.29, -0.48, 0.29, -0.48); break;
        case "baseTeclado": segmento(-0.79, -0.63, 0.79, 0.63); segmento(0.79, -0.63, -0.79, 0.63); bloque(-0.9, -0.85, 1.8, 0.31); bloque(-0.9, 0.55, 1.8, 0.31); break;
        case "baseGuitarra": silueta([[0, -0.79], [0.71, 0.64], [-0.71, 0.64]], suave); segmento(-0.71, 0.62, -0.71, 0.27); segmento(0.71, 0.62, 0.71, 0.27); break;
        case "mesaPercusion":
          bloque(-0.86, -0.69, 1.72, 1.38, suave);
          for (const x of [-0.71, 0.71]) for (const y of [-0.72, 0.72]) disco(x, y, 0.17);
          break;
        case "atril": tripode(0.24); silueta([[-0.7, -0.72], [0.7, -0.72], [0.78, -0.06], [-0.78, -0.06]]);
          segmento(-0.45, -0.52, 0.45, -0.52); segmento(-0.5, -0.29, 0.5, -0.29); break;
        case "baseCongas": segmento(-0.68, 0, 0.68, 0); disco(-0.43, 0, 0.43, suave); disco(0.43, 0, 0.43, suave);
          segmento(-0.43, 0.1, -0.73, 0.71); segmento(0.43, 0.1, 0.73, 0.71); break;
      }
      break;
    }
    case "conexion": {
      if (elemento.tipo === "di") {
        base(); ctx.lineWidth = 1;
        bloque(-.84, -.95, 1.68, 1.9, "#30739a");
        bloque(-.52, -.22, 1.04, .19, "#bfd5df");
        for (const x of [-.42, .42]) disco(x, .71, .15, fondo);
      } else if (elemento.tipo === "caja") {
        base(); ctx.lineWidth = 1;
        bloque(-.84, -.95, 1.68, 1.9, "#485764");
        for (const x of [-.56, 0, .56]) for (const y of [-.42, .42]) disco(x, y, .24, fondo);
      } else {
        bloque(-0.62, -0.48, 1.24, 1.17, suave); segmento(-0.44, -0.46, -0.54, -0.89);
        bloque(-0.44, -0.21, 0.88, 0.37, "#9eb0a8"); disco(0.38, 0.43, 0.13, color);
        ctx.beginPath(); ctx.arc(w * 0.53, -h * 0.48, r * 0.25, -Math.PI / 2, 0); ctx.stroke();
      }
      break;
    }
    case "lineArray": {
      // Vista desde arriba: la huella de todo el arreglo y una raya por el frente de cada caja, que deja ver la curva.
      caja(-w, -h, ancho, alto, 2, fondo);
      const arreglo = elemento.arreglo;
      if (arreglo) {
        const g = geometriaArreglo(arreglo);
        const aCanvas = (yLocal: number) => -yLocal / Math.max(1e-6, g.fondo / 2) * h;
        ctx.strokeStyle = impreso ? "#6c757b" : "#6f7b80";
        for (const c of g.cajas) for (const p of [c.frenteArriba, c.frenteAbajo]) raya(-w * 0.92, aCanvas(p[0]), w * 0.92, aCanvas(p[0]));
        ctx.strokeStyle = color;
      }
      // El frente del arreglo (hacia el público) con trazo grueso.
      ctx.lineWidth = impreso ? 3 : 2.6;
      raya(-w, h, w, h);
      ctx.lineWidth = impreso ? 1.6 : 1.4;
      sigla(`LA×${arreglo?.cajas ?? "?"}`, Math.max(8, Math.min(12, Math.min(w, h) * 0.9)));
      break;
    }
    default: base(); caja(-w, -h, ancho, alto, 4); sigla(tipos[elemento.tipo].sigla);
  }
  ctx.restore();
}
