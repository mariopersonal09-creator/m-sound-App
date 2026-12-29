import { distribuirHoja, referenciasHoja } from "./stage-plot-hoja.ts";
import { planoVisible, recortarPlano, tipos, gruposEquipo, type Plano } from "./stage-plot-modelo.ts";
import { conNumerosDelDocumento, conUnidad, dibujarPlano, dimensionesDelPlano, haySimbolosSeparados, vistaEncuadrada } from "./stage-plot-lienzo.ts";
import { dibujarSimbolo, tamanoDeSimbolo } from "./stage-plot-planta.ts";
import { colorDePlano } from "./stage-plot-simbolos.ts";
import { doc, etiquetaDocumento, traducirNombre } from "./stage-plot-idioma.ts";
import { esSistemaPA } from "./stage-plot-line-array.ts";

export const avisoEscala = "La planta no cabe a esta escala. Elige Ajustada, cambia la orientación o delimita el área de impresión.";
const densidad = 2 * 96 / 25.4;
const tinta = "#152f40", gris = "#486273", regla = "#a6b7bb";

export function laminasPlanta(completo: Plano, conFotos = true, encimados: readonly (readonly [string, string])[] = []) {
  return conNumerosDelDocumento(() => laminasPlantaSinFormato(completo, conFotos, encimados));
}
function laminasPlantaSinFormato(completo: Plano, conFotos = true, encimados: readonly (readonly [string, string])[] = []) {
  const plano = recortarPlano(planoVisible(completo));
  const d = distribuirHoja(plano);
  if (!d.cabe) throw new Error(avisoEscala);
  const referencias = referenciasHoja(completo, plano);
  const porEquipo = new Map(referencias.map(referencia => [referencia.equipo.id, referencia]));
  const hojas: HTMLCanvasElement[] = [];
  let separados = false;
  const ajustes = plano.hoja ?? {};
  const escala = ajustes.escala && ajustes.escala !== "ajustada" ? "1:" + ajustes.escala : doc("ajustada");
  for (let pagina = 0; pagina < d.paginas; pagina++) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(d.ancho * densidad);
    canvas.height = Math.round(d.alto * densidad);
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", [doc("planoEnPlanta"), plano.nombre, doc("lamina"), pagina + 1, "/", d.paginas].join(" "));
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
    texto(doc("planoEnPlanta").toLocaleUpperCase(), 34, 4, 3.3, d.ancho - 75, true);
    texto(`${doc("lamina")} ${pagina + 1} / ${d.paginas}`, d.ancho - 32, 4, 3.2, 32);
    linea(6);
    const mitad = d.ancho * 0.54;
    const campos = [
      [doc("montaje"), plano.nombre, 0, 8, mitad - 4],
      [doc("contacto"), ajustes.contacto ?? "", 0, 21, mitad - 4],
      [doc("fecha"), ajustes.fecha ?? "", mitad, 8, (d.ancho - mitad) / 2 - 2],
      [doc("escalaHoja"), escala, (mitad + d.ancho) / 2, 8, (d.ancho - mitad) / 2],
      [doc("revision"), ajustes.revision ?? "", mitad, 21, d.ancho - mitad],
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
      dibujarPlano(ctx, plano, anchoGrafico, altoGrafico, undefined, true, conFotos, undefined, undefined, undefined, { vista, referencias: porEquipo }, encimados);
      separados = haySimbolosSeparados(plano, vista, true);
      ctx.restore();
    }
    const inicio = pagina ? d.primera + (pagina - 1) * d.porAnexo : 0;
    const filas = referencias.slice(inicio, inicio + (pagina ? d.porAnexo : d.primera));
    if (filas.length) {
      const leyenda = pagina ? { x: 0, y: d.cabecera, ancho: d.ancho, columnas: d.columnas } : d.leyenda;
      linea(leyenda.y, leyenda.x, leyenda.ancho);
      texto(doc("leyenda"), leyenda.x, leyenda.y + 5.6, 3.6, leyenda.ancho, true);
      const celda = leyenda.ancho / leyenda.columnas;
      filas.forEach(({ equipo, letra }, i) => {
        const x = leyenda.x + i % leyenda.columnas * celda;
        const cima = leyenda.y + d.tituloLeyenda + Math.floor(i / leyenda.columnas) * d.fila;
        ctx.fillStyle = tinta;
        ctx.fillRect(x, cima + 2.4, 7.2, 5.2);
        texto(letra, x + 1.1, cima + 6.1, 3.2, 5, true, "#ffffff");
        ctx.save();
        ctx.translate(x + 14, cima + 5);
        const [w, h] = tamanoDeSimbolo(equipo, 30, 28, 48, plano.mostrarMusicos);
        const escalaIcono = Math.min(8.5 / w, 8 / h);
        ctx.scale(escalaIcono, escalaIcono);
        dibujarSimbolo(ctx, equipo, w, h, { color: colorDePlano(equipo.tipo, true), impreso: true }, plano.mostrarMusicos);
        ctx.restore();
        texto(etiquetaDocumento(equipo, false, plano.mostrarMusicos), x + 21, cima + 4.3, 3.1, celda - 23, true);
        const detalle = [traducirNombre(tipos[equipo.tipo].nombre), equipo.z ? "Z " + conUnidad(equipo.z) : ""];
        texto([...new Set(detalle.filter(v => v && v !== etiquetaDocumento(equipo, false, plano.mostrarMusicos)))].join(" · "), x + 21, cima + 8.2, 2.7, celda - 23, false, gris);
      });
    }
    linea(d.alto - d.pie);
    const notas = [dimensionesDelPlano(plano, true)];
    if (plano.areaImpresion) notas.push(`${doc("areaDesde")} (${conUnidad(plano.areaImpresion.x)}, ${conUnidad(plano.areaImpresion.y)})`);
    if (separados && !pagina) notas.push(doc("posicionReal"));
    if (plano.elementos.some(e => e.z)) notas.push(doc("baseZ"));
    if (plano.elementos.some(esSistemaPA)) notas.push(doc("esquemaPACorto"));
    texto(notas.join(" · "), 0, d.alto - 5.1, 2.8, d.ancho - 60);
    if (plano.capas) texto(doc("capasVisibles") + " · " + (plano.capas.map(c => traducirNombre(gruposEquipo[c])).join(" · ") || doc("ninguna")), 0, d.alto - 1, 2.7, d.ancho - 55);
    // Barra de comprobación de hasta 40 mm, en unidades reales del montaje.
    const tramo = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].filter(n => n * d.mmPorMetro <= 40).pop() ?? 0.05;
    const largo = tramo * d.mmPorMetro;
    texto(conUnidad(tramo), d.ancho - largo, d.alto - 4.4, 2.8, 45);
    ctx.fillStyle = tinta;
    ctx.fillRect(d.ancho - largo, d.alto - 3, largo, 0.65);
    hojas.push(canvas);
  }
  return hojas;
}
