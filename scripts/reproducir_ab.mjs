// Reproduce desde la terminal, sin navegador y sin IA, las cifras A/B de un escenario de retardos
// y verifica la propuesta guardada. Etapa 5B. No instala nada: Node (v22.6 o posterior) ejecuta
// directamente el núcleo en TypeScript.
//
// Uso (desde msound-app):
//   node scripts/reproducir_ab.mjs escenarios/10m-frente-a-13-43m.msound.json
//
// Salida: 0 si se lee y la propuesta coincide (o no hay nada que verificar); 1 si el archivo
// tiene errores; 2 si la propuesta guardada NO coincide con el motor.

import { readFileSync } from "node:fs";

const nucleo = nombre => new URL(`../compartido/core/${nombre}.ts`, import.meta.url).href;
const { leerEscenario } = await import(nucleo("escenario"));
const { reproducirRetardoAB } = await import(nucleo("escenario_motor"));
const { verificarPropuesta } = await import(nucleo("asistente_verificacion"));

const ms = s => `${(s * 1000).toFixed(3).replace(".", ",")} ms`;
const ruta = process.argv[2];
if (!ruta) {
  console.error("Uso: node scripts/reproducir_ab.mjs <archivo.msound.json>");
  process.exit(1);
}

let texto;
try {
  texto = readFileSync(ruta, "utf8");
} catch (error) {
  console.error(`No se pudo leer «${ruta}»: ${error.message}`);
  process.exit(1);
}
const lectura = leerEscenario(texto);
if (!lectura.escenario) {
  console.error(`«${ruta}» no se puede abrir:`);
  for (const e of lectura.errores) console.error(`  - ${e}`);
  process.exit(1);
}
const e = lectura.escenario;
if (e.analisis.tipo !== "retardo") {
  console.error(`Esta herramienta reproduce escenarios de retardos; «${e.nombre}» es de tipo «${e.analisis.tipo}».`);
  process.exit(1);
}

const r = reproducirRetardoAB(e);
console.log(`Escenario: ${e.nombre} (${e.id}), c = ${String(r.velocidad).replace(".", ",")} m/s`);
console.log("");
console.log(r.filas[0].despues ? "Receptor | Separación A → B | Llega primero en B" : "Receptor | Separación en A | Llega primero");
for (const f of r.filas) {
  if (f.despues) {
    const primera = f.empateDespues ? "empate" : r.nombres[f.despues.primera];
    console.log(`${f.receptorNombre} | ${ms(f.antes.separacion)} → ${ms(f.despues.separacion)} | ${primera}`);
  } else {
    console.log(`${f.receptorNombre} | ${ms(f.antes.separacion)} | ${f.empateAntes ? "empate" : r.nombres[f.antes.primera]}`);
  }
}
if (r.filas[0].despues) {
  console.log("");
  console.log("Caja | Retardo A | Retardo B | Añadido");
  for (const a of r.ajustes) {
    console.log(`${a.nombre} | ${a.retardoA === undefined ? "—" : ms(a.retardoA)} | ${a.retardoB === undefined ? "—" : ms(a.retardoB)} | ${a.anadido === undefined ? "—" : ms(a.anadido)}`);
  }
}
const v = verificarPropuesta(e);
console.log("");
console.log(`Verificación sin IA: ${v.mensaje}`);
for (const d of v.diferencias) console.log(`  - ${d}`);
process.exit(v.estado === "no_coincide" ? 2 : 0);
