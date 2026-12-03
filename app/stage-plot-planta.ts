import { tipos, type Elemento, type Tipo } from "./stage-plot-modelo.ts";

/** Símbolos técnicos vistos desde arriba para la Planta 2D. A 0° el frente queda hacia abajo, hacia el público. */
export type Familia =
  | "bateria" | "tambor" | "tambores" | "platillo" | "cajon" | "guitarra" | "teclado" | "altavoz" | "sub" | "monitor"
  | "microfono" | "amplificador" | "luz" | "barraLuz" | "tarima" | "pantalla" | "truss" | "energia" | "acordeon"
  | "viento" | "percusionMenor" | "soporte" | "conexion" | "caja";

const familias: Partial<Record<Tipo, Familia>> = {
  bateria: "bateria", bateriaCompacta: "bateria", bateriaMalla: "bateria",
  bombo: "tambor", bomboAlto: "tambor", tom: "tambor", tomPiso: "tambor", redoblante: "tambor", redoblanteAlto: "tambor",
  timbalSolo: "tambor", tamborAlegre: "tambor", cajaVallenata: "tambor",
  congas: "tambores", congasTres: "tambores", timbales: "tambores", bongo: "tambores",
  platillo: "platillo", hiHat: "platillo", cajon: "cajon",
  guitarra: "guitarra", bajo: "guitarra", teclado: "teclado",
  pa: "altavoz", sub: "sub", monitor: "monitor",
  voz: "microfono", micInstrumento: "microfono", micJirafaCorta: "microfono", micAereo: "microfono", micPinza: "microfono", micInalambrico: "microfono",
  ampliGuitarra: "amplificador", gabineteBajo: "amplificador", cabezoteBajo: "amplificador",
  luz: "luz", parLed: "luz", beam: "luz", wash: "luz", blinder: "barraLuz", barraLed: "barraLuz",
  tarima: "tarima", alfombra: "tarima", led: "pantalla", truss: "truss", energia: "energia", acordeon: "acordeon",
  trompeta: "viento", trombon: "viento", saxofon: "viento",
  campana: "percusionMenor", guacharaca: "percusionMenor", toys: "percusionMenor", percusion: "percusionMenor", pad: "percusionMenor",
  basePlatillo: "soporte", baseRedoblante: "soporte", soporteTom: "soporte", pataTom: "soporte", baseHiHat: "soporte",
  pedalBombo: "soporte", sillaBateria: "soporte", pedalSustain: "soporte", baseTeclado: "soporte", baseGuitarra: "soporte",
  mesaPercusion: "soporte", atril: "soporte", baseCongas: "soporte", di: "conexion", caja: "conexion", inEar: "conexion",
};

export const familiaDe = (tipo: Tipo): Familia => familias[tipo] ?? "caja";

/** Estructuras que se dibujan a su tamaño real, debajo de los equipos. */
export const esEstructura = (tipo: Tipo) => ["tarima", "pantalla", "truss"].includes(familiaDe(tipo));

/** Tamaño en píxeles del símbolo: respeta la proporción real y se mantiene dentro de un rango legible. */
export function tamanoDeSimbolo(elemento: Elemento, escala: number, minimo: number, maximo: number): [number, number] {
  const ancho = Math.max(1, elemento.ancho * escala), fondo = Math.max(1, elemento.fondo * escala);
  if (esEstructura(elemento.tipo)) return [Math.max(12, ancho), Math.max(8, fondo)];
  const mayor = Math.max(ancho, fondo);
  const factor = Math.min(maximo, Math.max(minimo, mayor)) / mayor;
  // La guitarra se dibuja inclinada: su caja es compacta para que el número de canal quede pegado.
  if (familiaDe(elemento.tipo) === "guitarra") { const lado = Math.min(maximo, Math.max(minimo * 1.15, mayor)); return [lado * 0.82, lado]; }
  const corto = minimo * 0.55;
  return [Math.max(corto, ancho * factor), Math.max(corto, fondo * factor)];
}

export interface EstiloDeSimbolo {
  color: string;
  impreso: boolean;
}

export function dibujarSimbolo(ctx: CanvasRenderingContext2D, elemento: Elemento, ancho: number, alto: number, { color, impreso }: EstiloDeSimbolo) {
  const w = ancho / 2, h = alto / 2, r = Math.min(w, h);
  const relleno = color + (impreso ? "24" : "40");
  const suave = color + (impreso ? "12" : "1f");
  const fondo = impreso ? "#ffffff" : "#0f1b29";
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
    ctx.fillStyle = impreso ? "#14273a" : "#e6f1ff";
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

  switch (familiaDe(elemento.tipo)) {
    case "bateria": {
      caja(-w, -h, ancho, alto, 8, suave);
      circulo(0, h * 0.34, r * 0.38);                       // bombo
      circulo(-w * 0.42, -h * 0.02, r * 0.23);              // redoblante
      circulo(-w * 0.16, -h * 0.3, r * 0.2);                // toms
      circulo(w * 0.2, -h * 0.3, r * 0.2);
      circulo(w * 0.48, h * 0.06, r * 0.27);                // tom de piso
      circulo(-w * 0.68, -h * 0.46, r * 0.24, suave);       // platillos
      circulo(w * 0.68, -h * 0.46, r * 0.26, suave);
      circulo(0, -h * 0.74, r * 0.15);                      // silla
      break;
    }
    case "tambor": circulo(0, 0, r * 0.95); circulo(0, 0, r * 0.68, suave); break;
    case "tambores": {
      const n = elemento.tipo === "congasTres" ? 3 : 2;
      const radio = Math.min(h, w / n) * 0.96;
      for (let i = 0; i < n; i++) { const x = -w + (ancho / n) * (i + 0.5); circulo(x, 0, radio); circulo(x, 0, radio * 0.62, suave); }
      break;
    }
    case "platillo": circulo(0, 0, r * 0.95, suave); circulo(0, 0, r * 0.55, suave); circulo(0, 0, r * 0.12, color); break;
    case "cajon": caja(-r, -r, 2 * r, 2 * r, 2); circulo(0, r * 0.35, r * 0.28, fondo); break;
    case "guitarra": {
      const l = Math.max(w, h) * 0.98;
      ctx.rotate(-Math.PI / 5);
      caja(-l * 0.09, -l, l * 0.18, l * 1.15, 2, fondo);    // mástil
      caja(-l * 0.14, -l * 1.02, l * 0.28, l * 0.2, 2);     // clavijero
      circulo(0, l * 0.2, l * 0.3);
      circulo(0, l * 0.58, l * 0.4);
      ctx.beginPath(); ctx.ellipse(0, l * 0.44, l * 0.26, l * 0.24, 0, 0, Math.PI * 2); ctx.fillStyle = relleno; ctx.fill();
      circulo(0, l * 0.34, l * 0.1, fondo);
      break;
    }
    case "teclado": {
      base(); caja(-w, -h, ancho, alto, 3);
      const teclas = Math.max(6, Math.floor(ancho / 5));
      const top = -h + alto * 0.36;
      caja(-w + 2, top, ancho - 4, h - top - 2, 1, impreso ? "#ffffff" : "#dfeaf5");
      ctx.strokeStyle = impreso ? color : "#33485c"; ctx.lineWidth = 0.8;
      for (let i = 1; i < teclas; i++) { const x = -w + 2 + ((ancho - 4) / teclas) * i; raya(x, top, x, h - 2); if (i % 7 !== 3 && i % 7 !== 0) { ctx.fillStyle = impreso ? color : "#17293a"; ctx.fillRect(x - 1.4, top, 2.8, (h - top - 2) * 0.55); } }
      break;
    }
    case "altavoz": base(); caja(-w, -h, ancho, alto, 3); poligono([[-w * 0.62, h * 0.82], [-w * 0.28, -h * 0.5], [w * 0.28, -h * 0.5], [w * 0.62, h * 0.82]], suave); circulo(0, -h * 0.18, r * 0.2, color); break;
    case "sub": base(); caja(-w, -h, ancho, alto, 3); circulo(0, 0, r * 0.68, suave); circulo(0, 0, r * 0.3); break;
    case "monitor": poligono([[-w, h * 0.9], [-w * 0.66, -h * 0.9], [w * 0.66, -h * 0.9], [w, h * 0.9]], fondo); poligono([[-w, h * 0.9], [-w * 0.66, -h * 0.9], [w * 0.66, -h * 0.9], [w, h * 0.9]]); circulo(-w * 0.28, 0, r * 0.26, suave); circulo(w * 0.3, 0, r * 0.26, suave); break;
    case "microfono": {
      switch (elemento.tipo) {
        case "voz":
          disco(0, 0.18, 0.75, suave); segmento(-0.13, 0.34, 0.36, -0.46); disco(0.43, -0.58, 0.32, color);
          break;
        case "micInstrumento":
          tripode(0.1); segmento(0, 0.1, 0.44, -0.52); bloque(0.34, -0.8, 0.5, 0.31, color);
          break;
        case "micJirafaCorta":
          bloque(-0.75, 0.36, 1.5, 0.38, suave); segmento(-0.43, 0.37, 0.32, -0.31);
          bloque(0.18, -0.53, 0.58, 0.36, color);
          break;
        case "micAereo":
          tripode(0.23); segmento(0, 0.23, 0, -0.83); segmento(0, -0.83, 0.64, -0.83);
          bloque(0.47, -0.74, 0.34, 0.49, suave); segmento(0.48, -0.42, 0.8, -0.42);
          break;
        case "micPinza":
          silueta([[-0.72, -0.36], [0.46, -0.13], [-0.59, 0.52], [-0.13, 0.01]], suave);
          segmento(0.22, -0.07, 0.52, -0.56); disco(0.57, -0.64, 0.22, color);
          break;
        case "micInalambrico":
          ctx.rotate(-Math.PI / 6);
          silueta([[-0.3, -0.46], [0.3, -0.46], [0.21, 0.82], [-0.21, 0.82]], suave);
          disco(0, -0.48, 0.42, relleno); segmento(-0.3, -0.52, 0.3, -0.52);
          break;
      }
      break;
    }
    case "amplificador": {
      base(); caja(-w, -h, ancho, alto, 3);
      caja(-w * 0.86, h * 0.05, w * 1.72, h * 0.78, 2, suave);
      for (let i = 1; i < 5; i++) { const x = -w * 0.86 + (w * 1.72 / 5) * i; raya(x, h * 0.12, x, h * 0.76); }
      for (const x of [-0.5, -0.17, 0.17, 0.5]) circulo(w * x, -h * 0.5, Math.min(2.2, r * 0.14), color);
      break;
    }
    case "luz": {
      circulo(0, 0, r * 0.55);
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; raya(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, Math.cos(a) * r, Math.sin(a) * r); }
      circulo(0, 0, r * 0.2, color);
      break;
    }
    case "barraLuz": {
      base(); caja(-w, -h, ancho, alto, h);
      const n = elemento.tipo === "blinder" ? 4 : Math.max(4, Math.floor(ancho / 9));
      for (let i = 0; i < n; i++) circulo(-w + (ancho / n) * (i + 0.5), 0, Math.min(h * 0.55, ancho / n * 0.34), color);
      break;
    }
    case "tarima": {
      caja(-w, -h, ancho, alto, 3, suave);
      ctx.save(); ctx.beginPath(); ctx.rect(-w, -h, ancho, alto); ctx.clip();
      ctx.strokeStyle = color + "45"; ctx.lineWidth = 1;
      for (let d = -ancho; d < ancho + alto; d += 12) raya(-w + d, -h, -w + d - alto, h);
      ctx.restore();
      ctx.lineWidth = 2; raya(-w, h, w, h);
      break;
    }
    case "pantalla": caja(-w, -h, ancho, alto, 1, color + (impreso ? "70" : "90")); for (let x = -w + 14; x < w; x += 14) raya(x, -h, x, h); break;
    case "truss": {
      caja(-w, -h, ancho, alto, 1, suave);
      const paso = Math.max(8, alto);
      ctx.lineWidth = 1;
      for (let x = -w, i = 0; x < w - 1; x += paso, i++) raya(x, i % 2 ? h : -h, Math.min(w, x + paso), i % 2 ? -h : h);
      break;
    }
    case "energia": circulo(0, 0, r * 0.95); poligono([[r * 0.12, -r * 0.62], [-r * 0.38, r * 0.1], [-r * 0.02, r * 0.1], [-r * 0.14, r * 0.62], [r * 0.38, -r * 0.14], [r * 0.02, -r * 0.14]], color); break;
    case "acordeon": {
      base(); caja(-w, -h, w * 0.5, alto, 2); caja(w * 0.5, -h, w * 0.5, alto, 2);
      for (let i = 1; i < 6; i++) { const x = -w * 0.5 + (w / 6) * i; raya(x, -h * 0.8, x, h * 0.8); }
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
        bloque(-0.72, -0.79, 1.44, 1.58, suave);
        disco(0, -0.43, 0.31, fondo); disco(-0.29, 0.44, 0.14, color); disco(0.29, 0.44, 0.14, color);
        segmento(-0.43, 0.04, 0.43, 0.04);
      } else if (elemento.tipo === "caja") {
        bloque(-0.88, -0.76, 1.76, 1.52, suave);
        for (const x of [-0.53, 0, 0.53]) for (const y of [-0.36, 0.36]) disco(x, y, 0.19, fondo);
      } else {
        bloque(-0.62, -0.48, 1.24, 1.17, suave); segmento(-0.44, -0.46, -0.54, -0.89);
        bloque(-0.44, -0.21, 0.88, 0.37); disco(0.38, 0.43, 0.13, color);
        ctx.beginPath(); ctx.arc(w * 0.53, -h * 0.48, r * 0.25, -Math.PI / 2, 0); ctx.stroke();
      }
      break;
    }
    default: base(); caja(-w, -h, ancho, alto, 4); sigla(tipos[elemento.tipo].sigla);
  }
  ctx.restore();
}

/** Texto corto con los canales de un elemento: «6», «1·2» o «1–8». Vacío si no tiene. */
export function rotuloDeCanales(elemento: Elemento): string {
  const canales = elemento.entradas.map(entrada => entrada.canal).sort((a, b) => a - b);
  if (canales.length <= 2) return canales.join("·");
  const seguidos = canales.every((canal, i) => i === 0 || canal === canales[i - 1] + 1);
  return seguidos ? `${canales[0]}–${canales.at(-1)}` : `${canales.slice(0, 2).join("·")}+${canales.length - 2}`;
}
