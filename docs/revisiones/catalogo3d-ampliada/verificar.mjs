import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { analizarPlano } from "../app/banco3d-analisis.ts";
import { elementoBackline, listasBackline } from "../app/stage-plot-backline.ts";
import { alturaParalInicial, catalogoComercial, DBR12, medidasDBR12, nombreComercial } from "../app/stage-plot-marcas.ts";
import { alturaMontada, elementoNuevo, estaturaMaxima, estaturaMinima, leerPlano, planoDemostracion3d, planoNuevo, posturaDeMusico, tipos } from "../app/stage-plot-modelo.ts";

const local = ruta => new URL(ruta, import.meta.url);
const ejes = ["ancho", "fondo", "alto"];
const giros = [0, 90, -135];
const grupos = ["Medida personalizada", "Estatura personalizada", "Comercial", "Rider"];
const perfiles = [
  { nombre: "nominal", factores: [1, 1, 1] },
  { nombre: "compacto", factores: [.8, .8, .8] },
  { nombre: "ancho y alto", factores: [1.25, .75, 1.15] },
];

function configuraciones(elemento) {
  const postura = posturaDeMusico(elemento.tipo);
  const poses = [null, ...(postura === "ambas" ? ["pie", "sentado"] : postura ? [postura] : [])];
  const saxos = elemento.tipo === "saxofonista" ? ["alto", "tenor"] : [undefined];
  return poses.flatMap(pose => saxos.map(saxo => ({
    pose: (pose ?? "sin músico") + (saxo ? " · " + saxo : ""),
    elemento: { ...elemento, ...(saxo ? { saxo } : {}), ...(pose ? { musico: { postura: pose } }
      : elemento.tipo === "saxofonista" ? { musico: { visible: false } } : {}) },
  })));
}

function verificarElemento(configuracion, perfil, giro) {
  const elemento = { ...configuracion.elemento, giro };
  for (const [i, eje] of ejes.entries()) elemento[eje] = Math.max(.03, elemento[eje] * perfil.factores[i]);
  const plano = leerPlano(JSON.stringify({ ...planoNuevo(), ancho: 12, fondo: 12, elementos: [elemento] }));
  assert.deepEqual(plano.elementos[0], elemento);
  const { elementos: [ficha], avisos, internos, contactos } = analizarPlano(plano);
  assert.ok(ficha && ficha.piezas > 0 && ficha.medidas.every(v => Number.isFinite(v) && v > 0));
  const manos = contactos.filter(c => c.que.startsWith("mano"));
  assert.equal(manos.length, configuracion.pose.startsWith("sin músico") ? 0 : 2);
  const nominal = ejes.map(eje => elemento[eje]);
  const exceso = nominal.flatMap((v, i) => ficha.medidas[i] > 1.10 * v + 1e-10
    ? [{ eje: ejes[i], real: ficha.medidas[i], porcentaje: 100 * (ficha.medidas[i] / v - 1) }] : []);
  return {
    giro, nominal, reales: ficha.medidas, altoMontado: alturaMontada(elemento),
    zMin: Math.min(...ficha.esquinas.map(p => p[2])),
    avisos: avisos.map(a => a.texto), internos: internos.reduce((n, c) => n + c.piezas, 0),
    manos: manos.map(c => c.distancia), exceso, excesoAltoConSoporte: ficha.medidas[2] > 1.10 * alturaMontada(elemento) + 1e-10,
  };
}

function serie(grupo, referencia, elemento, medidas) {
  return configuraciones(elemento).flatMap(c => medidas.map(perfil => ({
    grupo, referencia, tipo: elemento.tipo, pose: c.pose, perfil: perfil.nombre, soporte: elemento.alturaSoporte,
    casos: giros.map(giro => verificarElemento(c, perfil, giro)),
  })));
}

const series = [];
for (const [tipo, ficha] of Object.entries(tipos)) {
  const base = elementoNuevo(tipo, 6, 6);
  series.push(...serie("Medida personalizada", ficha.nombre, base, perfiles.slice(1)));
  for (const c of configuraciones(base).filter(c => !c.pose.startsWith("sin músico"))) {
    for (const estatura of [estaturaMinima, estaturaMaxima]) {
      const elemento = tipo === "saxofonista" ? { ...c.elemento, alto: estatura }
        : { ...c.elemento, musico: { ...c.elemento.musico, estatura } };
      series.push({ grupo: "Estatura personalizada", referencia: ficha.nombre, tipo, pose: c.pose,
        perfil: estatura.toFixed(2) + " m", casos: giros.map(giro => verificarElemento({ ...c, elemento }, perfiles[0], giro)) });
    }
  }
}
for (const ficha of catalogoComercial) {
  const referencia = nombreComercial(ficha);
  const base = { ...elementoNuevo(ficha.tipo, 6, 6), modeloComercial: referencia };
  const variantes = referencia === DBR12
    ? [undefined, alturaParalInicial, 1.95].map(alturaSoporte => ({
      ...base, ...medidasDBR12, ...(alturaSoporte === undefined ? {} : { alturaSoporte }),
    }))
    : [base];
  for (const variante of variantes) series.push(...serie("Comercial", referencia, variante, perfiles));
}
for (const [rider, lista] of Object.entries(listasBackline)) for (const ficha of lista.equipos) {
  series.push(...serie("Rider", rider + " / " + ficha.nombre, elementoBackline(rider, ficha, 6, 6), perfiles));
}

// Aísla cada eje en ambos límites aceptados por el editor y verifica la reapertura.
for (const tipo of Object.keys(tipos)) for (const eje of ejes) for (const valor of [.03, 100]) {
  const e = { ...elementoNuevo(tipo, 6, 6), [eje]: valor };
  assert.equal(leerPlano(JSON.stringify({ ...planoNuevo(), elementos: [e] })).elementos[0][eje], valor);
}

function escena(nombre, plano) {
  const informe = analizarPlano(leerPlano(JSON.stringify(plano)));
  return { nombre, equipos: informe.elementos.length, cruces: informe.cruces, internos: informe.internos,
    avisos: informe.avisos, manos: informe.contactos.filter(c => c.que.startsWith("mano")) };
}
async function leer(ruta) {
  return leerPlano(await readFile(local(ruta), "utf8"));
}
const original = await leer("../../Evento saxofón/Evento saxofón.msound-stage.json");
const musicos = await leer("../revision-musicos/Montaje-siete-musicos.msound-stage.json");
const denso = await leer("../../Revisiones/Evidencia Stage Plot fase 1/montaje-prueba-36.stage-plot.json");
const montajes = [
  escena("Ejemplo 3D", planoDemostracion3d()),
  escena("Evento Noysiman", original),
  escena("Siete músicos", musicos),
  escena("Siete músicos ocultos", { ...musicos, mostrarMusicos: false }),
  escena("Montaje de 36 equipos", denso),
];
const izquierda = elementoNuevo("monitor", 2, 2), derecha = elementoNuevo("monitor", 4, 2);
const a = escena("Control separado", { ...planoNuevo(), elementos: [izquierda, derecha] });
const b = escena("Control superpuesto", { ...planoNuevo(), elementos: [izquierda, { ...derecha, x: 2.1, y: 2 }] });
assert.equal(a.cruces.length, 0);
assert.equal(b.cruces.length, 1);
montajes.push(a, b);

const casos = series.flatMap(s => s.casos);
const total = casos.length;
const numero = (n, d = 2) => n.toLocaleString("es-CO", { maximumFractionDigits: d });
const mm = n => numero(n * 1000, 1);
const vec = a => a.map(v => numero(v, 4)).join(" × ");
const detalle = series.map(s => {
  const [ejemplo] = s.casos;
  const z = Math.min(...s.casos.map(c => c.zMin));
  const manos = s.casos.flatMap(c => c.manos);
  const excede = ejemplo.exceso.map(e => e.eje + " +" + numero(e.porcentaje, 1) + " %").join(", ") || "—";
  return [s.referencia, s.perfil, s.pose + (s.soporte ? " · soporte " + numero(s.soporte) + " m" : ""),
    vec(ejemplo.nominal), vec(ejemplo.reales), mm(z), Math.max(...s.casos.map(c => c.internos)),
    manos.length ? numero(Math.max(...manos) * 100) : "—", excede];
});
const linea = celdas => "| " + celdas.join(" | ") + " |";
const texto = [
  "# Auditoría ampliada del catálogo 3D", "",
  "Los modelos se guardaron y reabrieron por `leerPlano`. En cada variante se comprobaron 0°, 90° y −135°, con las posturas habilitadas en el catálogo. Se midió la geometría de la aplicación frente a sus dimensiones declaradas.", "",
  "El perfil compacto reduce las tres dimensiones un 20 %. El perfil ancho y alto aumenta el ancho 25 %, reduce el fondo 25 % y aumenta el alto 15 %. Se aplica el mínimo del editor de 0,03 m por eje. Las pruebas de los límites del editor solo verifican escritura y reapertura de cada eje.", "",
  "## Resumen", "",
  linea(["Grupo", "Casos", "Z bajo −5 mm", "Cruce interno", "Mano > 3 cm", "Exceso dimensional > 10 %"]),
  linea(["---", "---:", "---:", "---:", "---:", "---:"]),
  ...grupos.map(grupo => {
    const filas = series.filter(s => s.grupo === grupo).flatMap(s => s.casos);
    return linea([grupo, filas.length, filas.filter(c => c.zMin < -.005).length, filas.filter(c => c.internos).length,
      filas.filter(c => c.manos.some(d => d > .03)).length, filas.filter(c => c.exceso.length).length]);
  }),
  "", "Los excesos dimensionales incluyen músico y soportes cuando existen. El JSON conserva también la comparación de altura con el soporte sumado.", "",
  "## Montajes con varios equipos", "",
  linea(["Montaje", "Equipos", "Pares en cruce", "Cruces internos", "Avisos"]),
  linea(["---", "---:", "---:", "---:", "---:"]),
  ...montajes.map(m => linea([m.nombre, m.equipos, m.cruces.length, m.internos.length, m.avisos.length])),
  ...montajes.filter(m => m.cruces.length || m.internos.length || m.avisos.length).flatMap(m => [
    "", "### " + m.nombre, "",
    ...m.cruces.map(c => "- " + c.nombreA + " × " + c.nombreB + " · " + c.piezas + " pares de piezas"),
    ...m.internos.map(c => "- " + c.nombreA + " · " + c.piezas + " pares de piezas en cruce interno"),
    ...m.avisos.map(a => "- " + a.nombre + " · " + a.texto),
  ]),
  ...grupos.flatMap(grupo => [
    "", "## " + grupo, "",
    linea(["Referencia", "Perfil", "Configuración", "Nominal A × F × H (m)", "Real A × F × H (m)", "Z mín. (mm)", "Pares internos máx.", "Mano máx. (cm)", "Excesos"]),
    linea(["---", "---", "---", "---", "---", "---:", "---:", "---:", "---"]),
    ...detalle.filter((_, i) => series[i].grupo === grupo).map(linea),
  ]), "",
].join("\n");
await writeFile(local("resultados.md"), texto);
await writeFile(local("mediciones.json"), JSON.stringify({ total, series, montajes }, null, 2) + "\n");
for (const grupo of grupos) {
  const s = series.filter(s => s.grupo === grupo).flatMap(s => s.casos);
  console.log(grupo, s.length, "piso", s.filter(c=>c.zMin<-.005).length, "internos", s.filter(c=>c.internos).length,
    "manos",s.filter(c=>c.manos.some(d=>d>.03)).length,"medidas",s.filter(c=>c.exceso.length).length);
}
for (const m of montajes) console.log(m.nombre, m.equipos, m.cruces.length, m.internos.length, m.avisos.length);
