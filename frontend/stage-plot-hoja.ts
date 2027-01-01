import { esEfecto } from "./stage-plot-efectos.ts";
import { esVallaDelFrente, limitesEncuadre, tieneMusico, tipos, type Elemento, type Entrada, type Plano, type Zonas } from "./stage-plot-modelo.ts";

type Orientacion = "vertical" | "horizontal";
type PlanoDeHoja = Pick<Plano, "ancho" | "fondo" | "elementos" | "hoja"> & Zonas;

// La lámina se escala al encuadre: la tarima y lo que la rodea mandan; el resto del público puede quedar recortado.
const largoTotal = (plano: PlanoDeHoja) => { const { y0, y1 } = limitesEncuadre(plano, true); return y1 - y0; };
const anchoTotal = (plano: PlanoDeHoja) => { const { x0, x1 } = limitesEncuadre(plano, true); return x1 - x0; };

export interface AjustesHoja {
  fecha?: string;
  revision?: string;
  contacto?: string;
  papel?: "a4" | "carta";
  orientacion?: Orientacion;
  escala?: "ajustada" | "50" | "100";
}

export function leerHoja(valor: unknown): AjustesHoja {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) throw new Error("La configuración de la hoja no es válida.");
  const dato = valor as Record<string, unknown>;
  const hoja: AjustesHoja = {};
  for (const [campo, opciones] of [["papel", ["a4", "carta"]], ["orientacion", ["vertical", "horizontal"]], ["escala", ["ajustada", "50", "100"]]] as const) {
    if (dato[campo] === undefined) continue;
    if (!opciones.some(opcion => opcion === dato[campo])) throw new Error(`Opción de hoja inválida en ${campo}.`);
    Object.assign(hoja, { [campo]: dato[campo] });
  }
  for (const [campo, limite] of [["fecha", 10], ["revision", 60], ["contacto", 120]] as const) {
    const texto = dato[campo];
    if (texto === undefined || texto === "") continue;
    if (typeof texto !== "string" || texto.length > limite || Array.from(texto).some(c => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127))
      throw new Error(`Texto inválido en ${campo} de la hoja.`);
    hoja[campo] = texto.trim();
  }
  if (hoja.fecha) {
    const fecha = new Date(hoja.fecha + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(hoja.fecha) || !Number.isFinite(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== hoja.fecha)
      throw new Error("La fecha de la hoja no es válida.");
  }
  return hoja;
}

export interface Marco { x0: number; x1: number; y0: number; y1: number }

/** El rectángulo que ocupan los equipos, con un margen para que quepan sus rótulos. */
export function marcoDeEquipos(elementos: readonly Elemento[]): Marco | undefined {
  if (!elementos.length) return;
  // Una pantalla o una carpa en la orilla entra completa, no cortada por la mitad.
  const cajas = elementos.map(e => {
    const a = (e.giro ?? 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
    return { ...e, dx: Math.max(0.7, (e.ancho * c + e.fondo * s) / 2 + 0.2), dy: Math.max(0.7, (e.ancho * s + e.fondo * c) / 2 + 0.2) };
  });
  return { x0: Math.min(...cajas.map(e => e.x - e.dx)), x1: Math.max(...cajas.map(e => e.x + e.dx)), y0: Math.min(...cajas.map(e => e.y - e.dy)), y1: Math.max(...cajas.map(e => e.y + e.dy)) };
}

function maquetarHoja(plano: PlanoDeHoja, orientacion: Orientacion, cantidad = plano.elementos.length, marco?: Marco) {
  const hoja = plano.hoja ?? {};
  const [corto, largo] = hoja.papel === "carta" ? [215.9, 279.4] : [210, 297];
  const horizontal = orientacion === "horizontal";
  const ancho = (horizontal ? largo : corto) - 20;
  const alto = (horizontal ? corto : largo) - 20;
  const columnas = horizontal ? 3 : 2;
  const cabecera = 34, pie = 9, fila = 11, tituloLeyenda = 8, margenAncho = 20, margenAlto = 19;
  const altoCuerpo = alto - cabecera - pie;
  const fija = hoja.escala === "50" || hoja.escala === "100" ? 1000 / Number(hoja.escala) : undefined;

  function grafico(anchoGrafico: number, altoGrafico: number) {
    const maxima = Math.min((anchoGrafico - margenAncho) / anchoTotal(plano), (altoGrafico - margenAlto) / largoTotal(plano));
    const mmPorMetro = fija ?? maxima;
    return { anchoGrafico, altoGrafico, mmPorMetro, cabe: mmPorMetro <= maxima + 1e-8 };
  }

  const altoUtil = altoCuerpo - margenAlto;
  const reserva = fija ? altoUtil - largoTotal(plano) * fija : altoUtil * 0.38;
  const conLeyenda = !marco || cantidad <= columnas * 4;
  const necesarias = Math.ceil(cantidad / columnas), posibles = Math.max(0, Math.floor((reserva - tituloLeyenda) / fila));
  const sobreFilas = (n: number) => altoCuerpo - (n ? tituloLeyenda + n * fila : 0);
  let filas = !conLeyenda ? 0 : Math.min(4, necesarias, posibles);
  // Más de cuatro filas solo si así cabe toda la leyenda y el dibujo se encoge poco.
  if (!marco && !fija && necesarias > filas && tituloLeyenda + necesarias * fila <= altoUtil * 0.42
    && grafico(ancho, sobreFilas(necesarias)).mmPorMetro >= grafico(ancho, sobreFilas(filas)).mmPorMetro * 0.8) filas = necesarias;
  const altoGrafico = sobreFilas(filas);
  let dibujo = grafico(ancho, altoGrafico);
  let leyenda = { x: 0, y: cabecera + altoGrafico, ancho, columnas, capacidad: filas * columnas };

  // Con marco, la primera página es solo dibujo, ampliado a lo que ocupan los equipos.
  if (marco) {
    const ampliado = (anchoGrafico: number, altoGrafico: number) => ({ anchoGrafico, altoGrafico, cabe: true,
      mmPorMetro: Math.min((anchoGrafico - 12) / (marco.x1 - marco.x0), (altoGrafico - 12) / (marco.y1 - marco.y0)) });
    dibujo = ampliado(ancho, altoGrafico);
    // La leyenda va al costado si allí cabe entera y el dibujo no se encoge mucho: así no pasan unos renglones a otra página.
    const porColumna = Math.floor((altoCuerpo - tituloLeyenda) / fila), lados = Math.ceil(cantidad / porColumna);
    const anchoLeyenda = 75 * lados, lateral = ampliado(ancho - anchoLeyenda - 6, altoCuerpo);
    const minima = leyenda.capacidad >= cantidad ? dibujo.mmPorMetro : ampliado(ancho, altoCuerpo).mmPorMetro * (lados === 1 ? 0.6 : 0.8);
    if (horizontal && cantidad && lados <= 2 && lateral.mmPorMetro >= minima) {
      dibujo = lateral;
      leyenda = { x: ancho - anchoLeyenda, y: cabecera, ancho: anchoLeyenda, columnas: lados, capacidad: porColumna * lados };
    }
  }

  if (horizontal && cantidad && !marco) {
    const anchoLeyenda = 75, separacion = 6;
    const lateral = grafico(ancho - anchoLeyenda - separacion, altoCuerpo);
    const capacidad = Math.floor((altoCuerpo - tituloLeyenda) / fila);
    if (lateral.cabe && (!dibujo.cabe || lateral.mmPorMetro > dibujo.mmPorMetro
      || (lateral.mmPorMetro === dibujo.mmPorMetro && Math.min(capacidad, cantidad) > Math.min(leyenda.capacidad, cantidad)))) {
      dibujo = lateral;
      leyenda = { x: ancho - anchoLeyenda, y: cabecera, ancho: anchoLeyenda, columnas: 1, capacidad };
    }
  }

  const primera = Math.min(leyenda.capacidad, cantidad);
  const filasDeAnexo = Math.floor((altoCuerpo - tituloLeyenda) / fila), anexos = (n: number) => Math.ceil((cantidad - primera) / (filasDeAnexo * n));
  // En apaisado, una cuarta columna si ahorra la última página.
  const columnasDeAnexo = horizontal && anexos(columnas + 1) < anexos(columnas) ? columnas + 1 : columnas;
  const porAnexo = filasDeAnexo * columnasDeAnexo, paginas = 1 + anexos(columnasDeAnexo);
  return { orientacion, ancho, alto, cabecera, pie, fila, tituloLeyenda, columnas: columnasDeAnexo, leyenda, primera, porAnexo, paginas, ...dibujo };
}

/** Más rótulos que estos en una sola planta ya no se leen en una hoja. */
const MAX_ROTULOS = 50;
/** Soportes y sillas repetidos: se reconocen dibujados y van contados al pie, sin letra. */
const soportes: ReadonlySet<string> = new Set(["atril", "sillaBateria", "baseHiHat", "basePlatillo", "baseRedoblante", "baseGuitarra", "baseTeclado", "baseCongas"]);

type FilaDeLuces = "filaFrente" | "filaCentro" | "filaFondo";

/** Un código corto por aparato, de izquierda a derecha: la letra dice el modelo y el número, el lugar.
 * La leyenda queda con un renglón por modelo. */
export function numerarPorModelo(equipos: readonly Elemento[], nombre: (e: Elemento) => string) {
  const prefijos = new Map<string, string>(), grupos = new Map<string, Elemento[]>();
  for (const e of [...equipos].sort((a, b) => a.x - b.x || a.y - b.y)) {
    const n = nombre(e);
    if (!prefijos.has(n)) {
      const letras = n.normalize("NFD").replace(/[^a-zA-Z]/g, "").toUpperCase() || "X";
      const libre = [...letras.slice(1)].map(l => letras[0] + l);
      prefijos.set(n, [letras[0], ...libre].find(p => ![...prefijos.values()].includes(p)) ?? letras[0] + prefijos.size);
    }
    grupos.set(n, [...grupos.get(n) ?? [], e]);
  }
  return [...grupos].map(([n, lista]) => ({ prefijo: prefijos.get(n)!, equipos: lista.map((equipo, i) => ({ equipo, codigo: prefijos.get(n)! + (i + 1) })) }));
}

type Titulo = "planoEnPlanta" | "plantaAudio" | "plantaLuces" | "plantaEfectos" | "plantaControl" | "plantaMusicos" | "plantaEntradas" | "plantaMonitores";

/** Con luces en el plano, la planta se parte: el montaje sin ellas y, aparte, las luces con sus estructuras.
 * Un montaje grande se parte además en músicos, entradas y monitoreo: cada hoja rotula solo lo suyo. */
export function partesDeHoja<P extends PlanoDeHoja>(plano: P) {
  const deLuces = (e: Elemento) => e.tipo === "truss" || tipos[e.tipo].grupo === "iluminacion";
  // Los efectos llevan hoja propia, con los músicos sin rótulo: de ellos depende la distancia de seguridad.
  const efectos = plano.elementos.filter(esEfecto), sinEfectos = plano.elementos.filter(e => !esEfecto(e));
  const aparte = efectos.length > 0 && sinEfectos.length > 0, base = aparte ? sinEfectos : plano.elementos;
  const luces = base.filter(deLuces), resto = base.filter(e => !deLuces(e));
  // Lo que está al fondo del público (house mix, consola, seguidor) encogería todo el montaje: va nombrado al pie.
  const cuadro = limitesEncuadre({ ...plano, elementos: plano.elementos.filter(esVallaDelFrente) });
  const cerca = (e: Elemento) => e.x >= cuadro.x0 && e.x <= cuadro.x1 && e.y >= cuadro.y0 && e.y <= cuadro.y1;
  // Varios puestos entre el público (house mix, cámaras, switcher) piden su propia hoja: una línea al pie no dice cómo van.
  const entrePublico = base.filter(e => !cerca(e) && e.y < 0 && e.tipo !== "truss"), conControl = entrePublico.length >= 3 && entrePublico.length < base.length;
  const enControl = new Set(conControl ? entrePublico.map(e => e.id) : []);
  const parte = (titulo: Titulo, dibujados: Elemento[], propios = dibujados, sinRotulo: Elemento[] = []) => ({ titulo,
    plano: { ...plano, elementos: dibujados.filter(cerca) }, rotulados: propios.filter(cerca),
    lejos: propios.filter(e => !cerca(e) && !enControl.has(e.id)), sinRotulo: sinRotulo.filter(cerca), fila: undefined as FilaDeLuces | undefined });
  const conLuces = resto.length > 0 && luces.some(e => e.tipo !== "truss");
  const audio = conLuces ? resto : base;
  // De contexto, solo quien está a menos de 3 m de un efecto: los demás encogerían la hoja.
  const juntoAEfecto = (e: Elemento) => (tipos[e.tipo].grupo === "backline" || (e.tipo === "voz" && tieneMusico(e))) && efectos.some(f => Math.hypot(f.x - e.x, f.y - e.y) < 3);
  const deEfectos = aparte ? [parte("plantaEfectos", [...sinEfectos.filter(juntoAEfecto), ...efectos], efectos)] : [];
  const deControl = conControl ? [{ ...parte("plantaControl", []), plano: { ...plano, elementos: entrePublico }, rotulados: entrePublico }] : [];
  // Un rig grande va por estructuras: una hoja por cada franja de fondo, numerada y ampliada.
  const aparatos = luces.filter(e => e.tipo !== "truss" && cerca(e)).sort((a, b) => a.y - b.y);
  const franjas: Elemento[][] = [];
  for (const e of aparatos) {
    const ultima = franjas.at(-1);
    if (ultima && e.y - ultima.at(-1)!.y <= 1.5) ultima.push(e); else franjas.push([e]);
  }
  const porFranjas = () => franjas.map((franja, i) => {
    const y0 = franja[0].y, y1 = franja.at(-1)!.y, centro = (y0 + y1) / 2;
    const armazon = luces.filter(e => e.tipo === "truss" && e.y >= y0 - 0.75 && e.y <= y1 + 0.75);
    const p = parte("plantaLuces", [...franja, ...armazon], franja);
    return { ...p, fila: (centro < plano.fondo / 3 ? "filaFrente" : centro > plano.fondo * 2 / 3 ? "filaFondo" : "filaCentro") as FilaDeLuces,
      lejos: i ? [] : luces.filter(e => !cerca(e) && !enControl.has(e.id)) };
  });
  const deLaLuz = !conLuces ? [] : aparatos.length > MAX_ROTULOS && franjas.length > 1 ? porFranjas() : [parte("plantaLuces", luces)];
  if (audio.filter(cerca).length <= MAX_ROTULOS || !resto.length)
    return [parte(conLuces || aparte || conControl ? "plantaAudio" : "planoEnPlanta", audio), ...deLaLuz, ...deEfectos, ...deControl];

  const soporte = (e: Elemento) => soportes.has(e.tipo) || (e.tipo === "otro" && e.etiqueta === "Silla");
  const grupo = (e: Elemento) => tipos[e.tipo].grupo;
  const musico = (e: Elemento) => !soporte(e) && (grupo(e) === "backline" || e.tipo === "tarima" || (e.tipo === "voz" && tieneMusico(e)));
  // Quien canta o toca con canal propio sale en las dos: con su letra entre los músicos y con su canal entre las entradas.
  const entrada = (e: Elemento) => !soporte(e) && (!musico(e) || e.entradas.length > 0) && (grupo(e) === "microfonia" || e.tipo === "di" || e.entradas.length > 0);
  const otro = (e: Elemento) => !musico(e) && !soporte(e) && !entrada(e);
  const sueltos = audio.filter(soporte);
  const partes = [
    parte("plantaMusicos", audio.filter(e => musico(e) || soporte(e)), audio.filter(musico), sueltos),
    parte("plantaEntradas", audio.filter(e => entrada(e) || musico(e)), audio.filter(entrada)),
    parte("plantaMonitores", audio.filter(e => otro(e) || musico(e)), audio.filter(otro)),
  ];
  return [...partes.filter(p => p.rotulados.length || p.lejos.length), ...deLaLuz, ...deEfectos, ...deControl];
}

/** Milímetros útiles, descontados los márgenes de impresión de 10 mm por lado. */
export function distribuirHoja(plano: PlanoDeHoja, rotulos?: number, marco?: Marco) {
  if (marco) return maquetarHoja(plano, "horizontal", rotulos, marco);
  const explicita = plano.hoja?.orientacion;
  const orientacion = explicita ?? (anchoTotal(plano) > largoTotal(plano) ? "horizontal" : "vertical");
  const preferida = maquetarHoja(plano, orientacion, rotulos);
  if (preferida.cabe || explicita) return preferida;
  const alternativa = maquetarHoja(plano, orientacion === "horizontal" ? "vertical" : "horizontal", rotulos);
  return alternativa.cabe ? alternativa : preferida;
}

const MIN_PARA_ZONAS = 16;
/** Parte una hoja de entradas en fondo y frente cuando así el dibujo sale bastante más grande. Corta donde no hay entradas. */
export function zonasDeHoja<P extends PlanoDeHoja>(plano: P, rotulados: readonly Elemento[], delante = Infinity) {
  // «delante» es hasta dónde llega el dibujo hacia el público, para que quepa su letrero.
  const conFrente = (m: Marco | undefined) => m && { ...m, y0: Math.min(m.y0, delante) };
  const marco = conFrente(marcoDeEquipos(plano.elementos));
  if (!marco || rotulados.length < MIN_PARA_ZONAS) return;
  const ids = new Set(rotulados.map(e => e.id)), alturas = rotulados.map(e => e.y).sort((a, b) => a - b);
  const entera = distribuirHoja(plano, 0, marco).mmPorMetro;
  let mejor: { escala: number; zonas: { fila: FilaDeLuces; plano: P; rotulados: Elemento[]; marco: Marco }[] } | undefined;
  for (let i = 1; i < alturas.length; i++) {
    if (alturas[i] - alturas[i - 1] < 0.6) continue;
    const corte = (alturas[i] + alturas[i - 1]) / 2;
    const zonas = ([["filaFondo", (e: Elemento) => e.y > corte], ["filaFrente", (e: Elemento) => e.y <= corte]] as const).map(([fila, dentro]) => {
      const propios = rotulados.filter(dentro);
      // Los músicos de la otra zona quedan de contexto; sus micrófonos no, porque irían sin canal.
      return { fila, rotulados: propios, marco: fila === "filaFrente" ? conFrente(marcoDeEquipos(plano.elementos.filter(dentro)))! : marcoDeEquipos(plano.elementos.filter(dentro))!,
        plano: { ...plano, elementos: plano.elementos.filter(e => dentro(e) || !ids.has(e.id) || tipos[e.tipo].grupo === "backline") } };
    });
    const escala = Math.min(...zonas.map(z => distribuirHoja(z.plano, 0, z.marco).mmPorMetro));
    if (!mejor || escala > mejor.escala) mejor = { escala, zonas };
  }
  return mejor && mejor.escala >= entera * 1.25 ? mejor.zonas : undefined;
}

/** Un símbolo impreso mide unos 10 mm: si en el papel las luces van más juntas que esto, se montan unas sobre otras. */
const MIN_ENTRE_LUCES = 8.5;
/** Una fila de luces muy apretada va en dos láminas, izquierda y derecha, cada una al doble de tamaño. */
export function ladosDeFila<P extends PlanoDeHoja>(plano: P, luces: readonly Elemento[], enCuadro: readonly Elemento[] = plano.elementos) {
  const xs = luces.map(e => e.x).sort((a, b) => a - b), largo = xs[xs.length - 1] - xs[0];
  if (luces.length < MIN_PARA_ZONAS) return;
  const pasos = xs.slice(1).map((x, i) => x - xs[i]).sort((a, b) => a - b), paso = pasos[pasos.length >> 1];
  if (paso * distribuirHoja(plano, 0, marcoDeEquipos(enCuadro)).mmPorMetro >= MIN_ENTRE_LUCES) return;
  const centro = xs[0] + largo / 2;
  // Se corta cerca del centro; solo se aleja por un hueco claramente mayor, para no partir un grupo.
  const huecos = xs.slice(1).map((x, i) => ({ medio: (x + xs[i]) / 2, ancho: x - xs[i] }))
    .filter(h => Math.abs(h.medio - centro) <= largo / 6).sort((a, b) => Math.abs(a.medio - centro) - Math.abs(b.medio - centro));
  const mejor = huecos.reduce<typeof huecos[number] | undefined>((m, h) => !m || h.ancho > m.ancho * 1.5 ? h : m, undefined);
  const corte = mejor?.medio ?? centro;
  const ids = new Set(luces.map(e => e.id));
  return ([["ladoIzquierdo", (e: Elemento) => e.x <= corte], ["ladoDerecho", (e: Elemento) => e.x > corte]] as const).map(([lado, dentro]) => {
    const propios = luces.filter(dentro);
    return { lado, rotulados: propios, marco: marcoDeEquipos(propios)!, plano: { ...plano, elementos: plano.elementos.filter(e => !ids.has(e.id) || dentro(e)) } };
  });
}

function letraDeEquipo(posicion: number): string {
  let letra = "";
  for (let n = posicion + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    letra = String.fromCharCode(65 + (n - 1) % 26) + letra;
  }
  return letra;
}

/** Los canales en la lámina se resumen; la lista de entradas conserva cada canal. */
export function canalesDeHoja(entradas: ReadonlyArray<Pick<Entrada, "canal">>): string {
  const canales = [...new Set(entradas.map(entrada => entrada.canal))].sort((a, b) => a - b);
  if (!canales.length) return "";
  if (canales.length === 1) return "CH " + canales[0];
  if (canales.every((canal, i) => canal === canales[0] + i)) return "CH " + canales[0] + "–" + canales.at(-1);
  const resumen = canales.slice(0, 2).join("·");
  return "CH " + resumen + (canales.length > 2 ? "+" + (canales.length - 2) : "");
}

export interface ReferenciaHoja {
  equipo: Elemento;
  letra: string;
}

/** La referencia se conserva al ocultar una capa o imprimir un recorte del mismo montaje. */
export function referenciasHoja(completo: Plano, visible: Plano): ReferenciaHoja[] {
  const referencias = new Map(completo.elementos.map((equipo, i) => [equipo.id, { equipo, letra: letraDeEquipo(i) }]));
  // El equipo original conserva la identidad que usa la caché de fotos propias.
  return visible.elementos.map(equipo => referencias.get(equipo.id)!);
}
