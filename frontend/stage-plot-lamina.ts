import { canalesDeHoja, distribuirHoja, ladosDeFila, marcoDeEquipos, numerarPorModelo, partesDeHoja, referenciasHoja, zonasDeHoja, type Marco } from "./stage-plot-hoja.ts";
import { limitesEncuadre, planoVisible, recortarPlano, tipos, gruposEquipo, tieneZonas, type Plano } from "./stage-plot-modelo.ts";
import { conNumerosDelDocumento, conUnidad, dibujarPlano, dimensionesDelPlano, haySimbolosSeparados, vistaEncuadrada } from "./stage-plot-lienzo.ts";
import { dibujarSimbolo, tamanoDeSimbolo } from "./stage-plot-planta.ts";
import { colorDePlano } from "./stage-plot-simbolos.ts";
import { doc, etiquetaDocumento, traducirNombre } from "./stage-plot-idioma.ts";
import { dibujarLogo } from "./stage-plot-imagenes.ts";
import { esSistemaPA } from "./stage-plot-line-array.ts";

export const avisoEscala = "La planta no cabe a esta escala. Elige Ajustada, cambia la orientación o delimita el área de impresión.";
const densidad = 2 * 96 / 25.4;
const tinta = "#152f40", gris = "#486273", regla = "#a6b7bb";

export function laminasPlanta(completo: Plano, conFotos = true, encimados: readonly (readonly [string, string])[] = []) {
  return conNumerosDelDocumento(() => laminasPlantaSinFormato(completo, conFotos, encimados));
}
function laminasPlantaSinFormato(completo: Plano, conFotos = true, encimados: readonly (readonly [string, string])[] = []) {
  const entero = recortarPlano(planoVisible(completo));
  // Todas las láminas van en el mismo papel: la orientación la decide el montaje completo.
  const { orientacion, cabe } = distribuirHoja(entero);
  if (!cabe) throw new Error(avisoEscala);
  // Las hojas de músicos y de entradas no necesitan los costados ni el público: sin ellos la tarima sale más grande.
  const soloTarima = (parte: ReturnType<typeof partesDeHoja<Plano>>[number]) =>
    (parte.titulo === "plantaMusicos" || parte.titulo === "plantaEntradas") && !parte.lejos.length
      && parte.plano.elementos.every(e => e.x >= 0 && e.x <= entero.ancho && e.y >= 0 && e.y <= entero.fondo)
      ? { ...parte, plano: { ...recortarPlano({ ...parte.plano, areaImpresion: { x: 0, y: 0, ancho: entero.ancho, fondo: entero.fondo } }), areaImpresion: undefined } }
      : parte;
  const libre = !entero.hoja?.orientacion && (entero.hoja?.escala ?? "ajustada") === "ajustada";
  // Entradas, monitores y filas de luces apretadas se acercan en dos láminas. La leyenda va una sola vez, al final.
  type Parte = ReturnType<typeof soloTarima>;
  type Zona = { marco: Marco; sitio: "filaFrente" | "filaCentro" | "filaFondo" | "ladoIzquierdo" | "ladoDerecho" };
  // Las filas de luces y los efectos se numeran por modelo: muchos aparatos iguales, un renglón en la leyenda.
  const numerada = (parte: Parte) => parte.fila !== undefined || parte.titulo === "plantaEfectos";
  const porZonas = (parte: Parte): (Parte & { zona?: Zona; leyenda: Parte["rotulados"] })[] => {
    const zonas = !libre ? undefined
      : numerada(parte) ? ladosDeFila(parte.plano, parte.rotulados, parte.fila ? undefined : parte.rotulados)?.map(z => ({ ...z, sitio: z.lado }))
      : parte.titulo === "plantaEntradas" || parte.titulo === "plantaMonitores"
        ? zonasDeHoja(parte.plano, parte.rotulados, parte.titulo === "plantaMonitores" && tieneZonas(parte.plano) ? -3.2 : undefined)?.map(z => ({ ...z, sitio: z.fila })) : undefined;
    return zonas ? zonas.map((z, i) => ({ ...parte, plano: z.plano, rotulados: z.rotulados, zona: { sitio: z.sitio, marco: z.marco }, lejos: i ? parte.lejos : [],
      leyenda: i ? parte.rotulados : [] })) : [{ ...parte, leyenda: parte.rotulados }];
  };
  const partesEnteras = partesDeHoja(entero).map(soloTarima);
  const partes = partesEnteras.flatMap(porZonas).map(parte => {
    // Músicos y entradas van apaisados y ampliados, salvo que se haya fijado escala u orientación.
    const ampliada = (parte.titulo === "plantaMusicos" || parte.titulo === "plantaEntradas" || numerada(parte))
      && libre;
    let marco = ampliada ? parte.zona?.marco ?? marcoDeEquipos(parte.titulo === "plantaEfectos" ? parte.rotulados : parte.plano.elementos) : undefined;
    // Los puestos del público se acercan: la distancia a la tarima va en la leyenda.
    if (libre && parte.titulo === "plantaControl") {
      marco = marcoDeEquipos(parte.rotulados);
      // Franja libre abajo para el letrero del público: sin ella pisa la carpa.
      if (marco) marco = { ...marco, y0: marco.y0 - 0.14 * Math.max(marco.y1 - marco.y0, (marco.x1 - marco.x0) * 0.6) };
    }
    if (parte.zona) marco = parte.zona.marco;
    else if (libre && parte.titulo === "plantaMonitores") {
      // El público vacío encoge esta hoja: se acerca a los equipos si se gana tamaño.
      const equipos = marcoDeEquipos(parte.plano.elementos);
      // Con público, deja una franja delante de la tarima para que su letrero no pise el del frente.
      const cercano: Marco | undefined = equipos && (tieneZonas(parte.plano) ? { ...equipos, y0: Math.min(equipos.y0, -3.2) } : equipos);
      const normal = distribuirHoja({ ...parte.plano, hoja: { ...entero.hoja, orientacion } }, parte.rotulados.length);
      if (cercano && distribuirHoja(parte.plano, parte.rotulados.length, cercano).mmPorMetro > normal.mmPorMetro * 1.1) marco = cercano;
    }
    // Las dos mitades de una fila comparten numeración: se numera la fila entera.
    const fila = numerada(parte) && partesEnteras.find(p => p.fila === parte.fila && p.rotulados.includes(parte.rotulados[0]));
    const modelos = fila ? numerarPorModelo(fila.rotulados, e => etiquetaDocumento(e)) : undefined;
    return { ...parte, marco, modelos, d: distribuirHoja({ ...parte.plano, hoja: { ...entero.hoja, orientacion } }, parte.leyenda.length ? modelos?.length ?? parte.leyenda.length : 0, marco) };
  });
  if (partes.some(parte => !parte.d.cabe)) throw new Error(avisoEscala);
  const total = partes.reduce((suma, parte) => suma + parte.d.paginas, 0);
  const hojas: HTMLCanvasElement[] = [];
  for (const { titulo, plano, rotulados, lejos, sinRotulo, marco, modelos, fila, zona, leyenda: enLeyenda, d } of partes) {
  const conSitio = (...sitios: (Zona["sitio"] | undefined)[]) => [titulo, ...sitios].flatMap(s => s ? doc(s) : []).join(" · ");
  const nombrar = (equipos: typeof rotulados) => {
  const porLetra = referenciasHoja(completo, { ...plano, elementos: equipos });
  // En la hoja de entradas cada equipo se llama por su canal, que es como se busca al conectar.
  const primerCanal = (e: typeof rotulados[number]) => Math.min(...e.entradas.map(x => x.canal), Infinity);
  const unidades = new Map(modelos?.flatMap(m => m.equipos).map(u => [u.equipo.id, u.codigo]));
  return modelos ? porLetra.map(({ equipo }) => ({ equipo, letra: unidades.get(equipo.id)! })) : titulo !== "plantaEntradas" ? porLetra : porLetra
    .map(({ equipo, letra }) => ({ equipo, letra: canalesDeHoja(equipo.entradas) || letra }))
    .sort((a, b) => primerCanal(a.equipo) - primerCanal(b.equipo));
  };
  const referencias = nombrar(rotulados);
  const porEquipo = new Map(referencias.map(referencia => [referencia.equipo.id, referencia]));
  // Numeradas, la leyenda lleva un renglón por modelo con su cantidad.
  // La altura solo se anota si todos los del modelo van a la misma.
  const renglones = modelos ? (enLeyenda.length ? modelos : []).map(({ prefijo, equipos }) => ({ letra: prefijo, cantidad: equipos.length,
    equipo: equipos.every(u => u.equipo.z === equipos[0].equipo.z) ? equipos[0].equipo : { ...equipos[0].equipo, z: 0 } }))
    : nombrar(enLeyenda).map(r => ({ ...r, cantidad: 0 }));
  let separados = false;
  const ajustes = plano.hoja ?? {};
  const escala = ajustes.escala && ajustes.escala !== "ajustada" ? "1:" + ajustes.escala : doc("ajustada");
  for (let pagina = 0; pagina < d.paginas; pagina++) {
    // La página de leyenda reúne las dos zonas: no lleva el nombre de una.
    const encabezado = conSitio(fila, pagina ? undefined : zona?.sitio);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(d.ancho * densidad);
    canvas.dataset.orientacion = d.orientacion;
    canvas.height = Math.round(d.alto * densidad);
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", [encabezado, plano.nombre, doc("lamina"), hojas.length + 1, "/", total].join(" "));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("El navegador no pudo dibujar la hoja.");
    ctx.scale(densidad, densidad);
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, d.ancho, d.alto);
    function texto(valor: string, x: number, y: number, tam: number, ancho: number, fuerte = false, color = tinta) {
      if (!ctx || !valor) return;
      ctx.font = `${fuerte ? 700 : 400} ${tam}px Arial, sans-serif`;
      ctx.fillStyle = color;
      ctx.fillText(valor, x, y, ancho);
    }
    function linea(y: number, x = 0, ancho = d.ancho) {
      if (!ctx) return;
      ctx.fillStyle = regla;
      ctx.fillRect(x, y, ancho, 0.25);
    }
    texto("M-SOUND", 0, 4, 3.7, 32, true);
    texto(encabezado.toLocaleUpperCase(), 34, 4, 3.3, d.ancho - 75, true);
    texto(`${doc("lamina")} ${hojas.length + 1} / ${total}`, d.ancho - 32, 4, 3.2, 32);
    linea(6);
    const mitad = d.ancho * 0.54, logo = dibujarLogo(ctx, plano, d.ancho, 20.5, 34, 11);
    const campos = [
      [doc("montaje"), plano.nombre, 0, 8, mitad - 4],
      [doc("contacto"), ajustes.contacto ?? "", 0, 21, mitad - 4],
      [doc("fecha"), ajustes.fecha ?? "", mitad, 8, (d.ancho - mitad) / 2 - 2],
      [doc("escalaHoja"), escala, (mitad + d.ancho) / 2, 8, (d.ancho - mitad) / 2],
      [doc("revision"), ajustes.revision ?? "", mitad, 21, d.ancho - mitad - (logo ? logo + 3 : 0)],
    ] as const;
    for (const [label, valor, x, y, w] of campos) {
      texto(label, x, y + 2, 2.6, w, false, gris);
      // Dos líneas incluso para direcciones de correo sin espacios.
      ctx.font = "bold 3.5px Arial";
      let corte = valor.length;
      while (corte > 1 && ctx.measureText(valor.slice(0, corte)).width > w) corte--;
      const espacio = valor.lastIndexOf(" ", corte);
      if (corte < valor.length && espacio > corte * 0.65) corte = espacio;
      texto(valor.slice(0, corte), x, y + 6.5, 3.5, w, true);
      texto(valor.slice(corte).trimStart(), x, y + 10.4, 3.2, w);
    }
    linea(d.cabecera - 1);
    if (!pagina) {
      ctx.save();
      ctx.translate(0, d.cabecera);
      ctx.scale(0.25, 0.25);
      const anchoGrafico = d.anchoGrafico * 4, altoGrafico = d.altoGrafico * 4;
      ctx.beginPath();
      ctx.rect(0, 0, anchoGrafico, altoGrafico);
      ctx.clip();
      const factor = d.mmPorMetro * 4;
      // Centrada en el encuadre: tarima, espacio alrededor y una franja del público; lo demás queda recortado por el clip.
      const vista = vistaEncuadrada(plano, 0, -8, anchoGrafico, altoGrafico, factor);
      if (marco) {
        const cuadro = limitesEncuadre(plano, true);
        vista.izquierda += ((cuadro.x0 + cuadro.x1) - (marco.x0 + marco.x1)) / 2 * factor;
        vista.arriba += 8 + ((marco.y0 + marco.y1) - (cuadro.y0 + cuadro.y1)) / 2 * factor;
      }
      dibujarPlano(ctx, plano, anchoGrafico, altoGrafico, undefined, true, conFotos, undefined, undefined, undefined, { vista, referencias: porEquipo }, encimados);
      separados = haySimbolosSeparados(plano, vista, true);
      ctx.restore();
    }
    const inicio = pagina ? d.primera + (pagina - 1) * d.porAnexo : 0;
    const filas = renglones.slice(inicio, inicio + (pagina ? d.porAnexo : d.primera));
    if (filas.length) {
      const leyenda = pagina ? { x: 0, y: d.cabecera, ancho: d.ancho, columnas: d.columnas } : d.leyenda;
      linea(leyenda.y, leyenda.x, leyenda.ancho);
      texto(doc("leyenda"), leyenda.x, leyenda.y + 5.6, 3.6, leyenda.ancho, true);
      const celda = leyenda.ancho / leyenda.columnas;
      filas.forEach(({ equipo, letra, cantidad }, i) => {
        const x = leyenda.x + i % leyenda.columnas * celda;
        const cima = leyenda.y + d.tituloLeyenda + Math.floor(i / leyenda.columnas) * d.fila;
        ctx.fillStyle = tinta;
        ctx.fillRect(x, cima + 2.4, 9.4, 5.2);
        texto(letra, x + 0.8, cima + 6, 2.8, 8, true, "#ffffff");
        ctx.save();
        ctx.translate(x + 14, cima + 5);
        const [w, h] = tamanoDeSimbolo(equipo, 30, 28, 48, plano.mostrarMusicos);
        const escalaIcono = Math.min(8.5 / w, 8 / h);
        ctx.scale(escalaIcono, escalaIcono);
        dibujarSimbolo(ctx, equipo, w, h, { color: colorDePlano(equipo.tipo, true), impreso: true }, plano.mostrarMusicos);
        ctx.restore();
        texto(etiquetaDocumento(equipo), x + 21, cima + 4.3, 3.1, celda - 23, true);
        const detalle = [cantidad ? "× " + cantidad : "", traducirNombre(tipos[equipo.tipo].nombre), titulo === "plantaControl" ? `${conUnidad(-equipo.y)} ${doc("delanteDeTarima")}` : equipo.z ? "Z " + conUnidad(equipo.z) : ""];
        texto([...new Set(detalle.filter(v => v && v !== etiquetaDocumento(equipo)))].join(" · "), x + 21, cima + 8.2, 2.7, celda - 23, false, gris);
      });
    }
    linea(d.alto - d.pie);
    const notas = [dimensionesDelPlano(plano, true)];
    // Ampliada, los letreros de fondo y frente pueden quedar fuera del cuadro.
    if (marco && !pagina) notas.unshift(doc("orientacionHoja"));
    if (plano.areaImpresion) notas.push(`${doc("areaDesde")} (${conUnidad(plano.areaImpresion.x)}, ${conUnidad(plano.areaImpresion.y)})`);
    if (separados && !pagina) notas.push(doc("posicionReal"));
    if (plano.elementos.some(e => e.z)) notas.push(doc("baseZ"));
    if (plano.elementos.some(esSistemaPA)) notas.push(doc("esquemaPACorto"));
    texto(notas.join(" · "), 0, d.alto - 5.1, 2.8, d.ancho - 60);
    const segunda: string[] = [];
    if (sinRotulo.length && !pagina) {
      const cuenta = new Map<string, number>();
      for (const e of sinRotulo) { const n = etiquetaDocumento(e); cuenta.set(n, (cuenta.get(n) ?? 0) + 1); }
      segunda.push(doc("sinRotulo") + ": " + [...cuenta].map(([n, c]) => `${c} × ${n}`).join(" · "));
    }
    if (lejos.length && !pagina) segunda.push(doc("fueraDelDibujo") + ": " + referenciasHoja(completo, { ...completo, elementos: lejos })
      .map(({ equipo, letra }) => `${letra} ${etiquetaDocumento(equipo)}${equipo.y < 0 ? ` (${conUnidad(-equipo.y)} ${doc("delanteDeTarima")})` : ""}`).join(" · "));
    if (plano.capas) segunda.push(doc("capasVisibles") + " · " + (plano.capas.map(c => traducirNombre(gruposEquipo[c])).join(" · ") || doc("ninguna")));
    texto(segunda.join(" · "), 0, d.alto - 1, 2.7, d.ancho - 55);
    // Barra de comprobación de hasta 40 mm, en unidades reales del montaje.
    const tramo = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].filter(n => n * d.mmPorMetro <= 40).pop() ?? 0.05;
    const largo = tramo * d.mmPorMetro;
    texto(conUnidad(tramo), d.ancho - largo, d.alto - 4.4, 2.8, 45);
    ctx.fillStyle = tinta;
    ctx.fillRect(d.ancho - largo, d.alto - 3, largo, 0.65);
    hojas.push(canvas);
  }
  }
  return hojas;
}
