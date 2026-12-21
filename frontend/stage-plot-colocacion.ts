import { alinearEnReceptor } from "../compartido/core/retardo.ts";
import { cabeEnPlano, elementoNuevo, type Elemento, type Plano, type Tipo } from "./stage-plot-modelo.ts";

/** Altavoces que se pueden colocar en serie. */
export const tiposDeSerie = ["pa", "sub", "monitor"] as const satisfies readonly Tipo[];
export type TipoDeSerie = typeof tiposDeSerie[number];

export type FormaDeSerie = "circulo" | "rectangulo" | "linea";

export const formasDeSerie: Record<FormaDeSerie, string> = {
  circulo: "Anillo circular",
  rectangulo: "Anillo rectangular",
  linea: "Línea recta (front fills o delays)",
};

export const MAX_SERIE = 16;

export interface PedidoDeSerie {
  forma: FormaDeSerie;
  tipo: TipoDeSerie;
  cantidad: number;
  /** Centro del anillo, o punto medio de la línea. */
  centro: readonly [number, number];
  /** Radio del círculo, medio lado del rectángulo o mitad del largo de la línea, en metros. */
  radio: number;
  /** Prefijo del nombre de cada caja: G1, G2… */
  prefijo: string;
  /** Nombre del grupo con el que se mueven juntas. */
  grupo: string;
}

/** Giro (en grados) para que el frente de un equipo mire en la dirección (dx, dy). A 0° mira hacia el público, o sea hacia −Y. */
export function giroHacia(dx: number, dy: number): number {
  const grados = Math.round(Math.atan2(dx, -dy) * 180 / Math.PI * 100) / 100;
  // El rango es (−180, 180]: media vuelta siempre se expresa como 180° y el cero nunca es negativo.
  return grados <= -180 ? grados + 360 : grados === 0 ? 0 : grados;
}

const redondear = (valor: number) => Math.round(valor * 1000) / 1000;

function puntosDelPerimetro(ancho: number, alto: number, cantidad: number): [number, number][] {
  const perimetro = 2 * (ancho + alto);
  return Array.from({ length: cantidad }, (_, i) => {
    // Se empieza en el centro del lado frontal y se recorre en sentido contrario a las agujas del reloj.
    let distancia = (i / cantidad) * perimetro + ancho / 2;
    distancia %= perimetro;
    const mitad: [number, number] = [-ancho / 2, -alto / 2];
    if (distancia <= ancho) return [mitad[0] + distancia, mitad[1]];
    distancia -= ancho;
    if (distancia <= alto) return [ancho / 2, mitad[1] + distancia];
    distancia -= alto;
    if (distancia <= ancho) return [ancho / 2 - distancia, alto / 2];
    return [mitad[0], alto / 2 - (distancia - ancho)];
  });
}

/**
 * Crea las cajas de un anillo o de una línea, ya orientadas y agrupadas.
 * Lanza un error con la causa si el pedido no es válido o si alguna caja quedaría fuera del escenario.
 */
export function crearSerieDeAltavoces(plano: Plano, pedido: PedidoDeSerie): Elemento[] {
  const { forma, tipo, centro, radio } = pedido;
  const cantidad = Math.floor(pedido.cantidad);
  if (!tiposDeSerie.includes(tipo)) throw new Error("Elige un tipo de altavoz.");
  if (!Number.isFinite(cantidad) || cantidad < 2 || cantidad > MAX_SERIE) throw new Error(`La cantidad debe estar entre 2 y ${MAX_SERIE}.`);
  if (!Number.isFinite(radio) || radio < 0.3 || radio > 50) throw new Error("La medida debe estar entre 0,3 y 50 m.");
  const [cx, cy] = centro;
  const posiciones: { x: number; y: number; giro: number }[] = [];
  if (forma === "linea") {
    for (let i = 0; i < cantidad; i++) {
      const x = cx - radio + (2 * radio * i) / (cantidad - 1);
      posiciones.push({ x, y: cy, giro: 0 });
    }
  } else {
    const puntos: [number, number][] = forma === "circulo"
      ? Array.from({ length: cantidad }, (_, i) => {
        const angulo = -Math.PI / 2 + (2 * Math.PI * i) / cantidad;
        return [radio * Math.cos(angulo), radio * Math.sin(angulo)] as [number, number];
      })
      : puntosDelPerimetro(2 * radio, 2 * radio * 0.66, cantidad);
    for (const [dx, dy] of puntos) posiciones.push({ x: cx + dx, y: cy + dy, giro: giroHacia(-dx, -dy) });
  }
  const fuera = posiciones.findIndex(({ x, y }) => !cabeEnPlano(plano, x, y));
  if (fuera >= 0) throw new Error("La serie no cabe en el escenario: reduce la medida o mueve el centro.");
  const prefijo = pedido.prefijo.trim().slice(0, 10) || "G";
  const grupo = pedido.grupo.trim().slice(0, 40) || "Serie";
  return posiciones.map((posicion, i) => ({
    ...elementoNuevo(tipo, redondear(posicion.x), redondear(posicion.y)),
    etiqueta: `${prefijo}${i + 1}`,
    giro: posicion.giro,
    grupo,
  }));
}

/** Altavoces que pueden servir de referencia o entrar en un grupo de retardos: los de serie y el line array. */
export function esCaja(e: Elemento) {
  return e.tipo === "lineArray" || tiposDeSerie.some(tipo => tipo === e.tipo);
}

/**
 * Retardo de cada caja del grupo, en ms.
 * Con punto de escucha usa el motor de M-Sound: iguala ahí las llegadas de la referencia y del grupo, y la
 * referencia también aparece porque puede ser ella la que deba esperar. Sin él, estima con la distancia entre cajas.
 * El margen se suma a todas menos a la referencia.
 */
export function calcularRetardos(plano: Plano) {
  const ajustes = plano.retardos;
  if (!ajustes || !ajustes.grupo) return [];
  const referencia = plano.elementos.find(e => e.id === ajustes.referencia && esCaja(e));
  if (!referencia) return [];
  const {temperatura, margenMs} = ajustes;
  if (!Number.isFinite(temperatura) || temperatura < -273.15 || !Number.isFinite(margenMs) || margenMs < 0)
    throw new Error("Temperatura o margen inválidos.");
  const velocidad = 331.3 + 0.606 * temperatura;
  const grupo = plano.elementos.filter(e => esCaja(e) && e.grupo === ajustes.grupo);
  if (ajustes.escucha && grupo.length) {
    const cajas = [referencia, ...grupo.filter(caja => caja !== referencia)];
    const { llegadas, ajustes: anadidos } = alinearEnReceptor(
      cajas.map(({ id, x, y, z }) => ({ nombre: id, posicion: { x, y, z } })),
      { nombre: "Escucha", posicion: ajustes.escucha }, velocidad);
    return cajas.map((caja, i) => ({
      caja, distancia: llegadas[i].distancia, retardo: anadidos[i].ajuste * 1000 + (caja === referencia ? 0 : margenMs),
    }));
  }
  return grupo.map(caja => {
    const distancia = Math.hypot(caja.x - referencia.x, caja.y - referencia.y, caja.z - referencia.z);
    const retardo = caja.id === referencia.id ? 0 : 1000 * distancia / velocidad + margenMs;
    return { caja, distancia, retardo };
  });
}

/** Primer nombre libre del tipo «Anillo 1», «Línea 2»… entre los grupos del plano. */
export function nombreDeGrupoLibre(plano: Plano, base: string): string {
  const usados = new Set(plano.elementos.map(elemento => elemento.grupo));
  let n = 1;
  while (usados.has(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}
