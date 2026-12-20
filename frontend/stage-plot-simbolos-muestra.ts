import { gruposEquipo, medidasIniciales, tipos, type Elemento, type GrupoEquipo, type Tipo } from "./stage-plot-modelo.ts";
import { dibujarSimbolo, minimoVisualPlanta, tamanoDeSimbolo } from "./stage-plot-planta.ts";
import { colorDePlano } from "./stage-plot-simbolos.ts";

const catalogo = (Object.entries(gruposEquipo) as [GrupoEquipo, string][]).map(([grupo, nombre]) => ({
  nombre,
  tipos: (Object.keys(tipos) as Tipo[]).filter(tipo => tipos[tipo].grupo === grupo),
}));

function pintar(ctx: CanvasRenderingContext2D, tipo: Tipo, impreso: boolean, x: number, y: number) {
  const elemento: Elemento = { ...medidasIniciales(tipo), tipo, id: tipo, x: 0, y: 0, etiqueta: "", notas: "", entradas: [] };
  const escala = Math.min(50, 104 / elemento.ancho, 65 / elemento.fondo);
  const [ancho, alto] = tamanoDeSimbolo(elemento, escala, minimoVisualPlanta(tipo, 42), 104);
  ctx.save();
  ctx.translate(x, y);
  if (impreso) ctx.filter = "grayscale(1)";
  dibujarSimbolo(ctx, elemento, ancho, alto, { color: colorDePlano(tipo, impreso), impreso });
  ctx.restore();
}

const lienzos: { tipo: Tipo; canvas: HTMLCanvasElement }[] = [];
const main = document.getElementById("muestra-catalogo")!;
for (const grupo of catalogo) {
  const bloque = document.createElement("section");
  const titulo = document.createElement("h2");
  titulo.textContent = grupo.nombre;
  const rejilla = document.createElement("div");
  rejilla.className = "muestra-rejilla";
  for (const tipo of grupo.tipos) {
    const ficha = document.createElement("figure");
    ficha.className = "tarjeta";
    ficha.dataset.tipo = tipo;
    const canvas = document.createElement("canvas");
    const rotulo = document.createElement("figcaption");
    rotulo.textContent = tipos[tipo].nombre;
    canvas.width = 276;
    canvas.height = 148;
    canvas.setAttribute("aria-hidden", "true");
    ficha.append(canvas, rotulo);
    rejilla.append(ficha);
    lienzos.push({ tipo, canvas });
  }
  bloque.append(titulo, rejilla);
  main.append(bloque);
}

let impreso = false;
function representar(tinta: boolean) {
  document.body.toggleAttribute("data-tinta", tinta);
  for (const { tipo, canvas } of lienzos) {
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 138, 74);
    pintar(ctx, tipo, tinta, 69, 37);
  }
}

function elegir(tinta: boolean) {
  impreso = tinta;
  document.getElementById("paleta-pantalla")!.setAttribute("aria-pressed", String(!tinta));
  document.getElementById("paleta-tinta")!.setAttribute("aria-pressed", String(tinta));
  representar(tinta);
}

export function lienzoDeMuestra(tinta: boolean) {
  const columnas = 5, celda = 226, alto = 113, borde = 24, encabezado = 37;
  const ancho = columnas * celda + borde * 2;
  const altura = 90 + catalogo.reduce((suma, grupo) => suma + encabezado + Math.ceil(grupo.tipos.length / columnas) * alto, 0);
  const canvas = document.createElement("canvas");
  canvas.width = ancho * 2;
  canvas.height = altura * 2;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);
  const fondo = tinta ? "#ffffff" : "#121212", texto = tinta ? "#14273a" : "#f8f7f4";
  const letra = tinta ? "'Segoe UI', sans-serif" : "'DM Sans', 'Segoe UI', sans-serif";
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, ancho, altura);
  ctx.fillStyle = texto;
  ctx.font = `700 30px ${letra}`;
  ctx.fillText("M-Sound · Símbolos de Planta 2D", borde, 43);
  let y = 68;
  for (const grupo of catalogo) {
    ctx.font = `700 17px ${letra}`;
    ctx.fillText(grupo.nombre, borde, y + 18);
    y += encabezado;
    grupo.tipos.forEach((tipo, i) => {
      const x = borde + i % columnas * celda;
      const arriba = y + Math.floor(i / columnas) * alto;
      ctx.strokeStyle = tinta ? "#b1bfd0" : "#34312d";
      ctx.strokeRect(x, arriba, celda - 8, alto - 8);
      pintar(ctx, tipo, tinta, x + (celda - 8) / 2, arriba + 40);
      ctx.save();
      ctx.fillStyle = texto;
      ctx.font = `600 13px ${letra}`;
      ctx.textAlign = "center";
      ctx.fillText(tipos[tipo].nombre, x + (celda - 8) / 2, arriba + 91, celda - 20);
      ctx.restore();
    });
    y += Math.ceil(grupo.tipos.length / columnas) * alto;
  }
  return canvas;
}

document.getElementById("paleta-pantalla")!.addEventListener("click", () => elegir(false));
document.getElementById("paleta-tinta")!.addEventListener("click", () => elegir(true));
document.getElementById("descargar-muestra")!.addEventListener("click", () => {
  lienzoDeMuestra(impreso).toBlob(blob => {
    if (!blob) return;
    const enlace = document.createElement("a");
    enlace.href = URL.createObjectURL(blob);
    enlace.download = `msound-simbolos-${impreso ? "tinta" : "pantalla"}.png`;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  });
});
document.getElementById("imprimir-muestra")!.addEventListener("click", () => window.print());
window.addEventListener("beforeprint", () => representar(true));
window.addEventListener("afterprint", () => representar(impreso));
elegir(false);
