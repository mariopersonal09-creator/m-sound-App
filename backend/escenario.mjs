import { calcularEscenario } from "./rutas/calculos.ts";
// Frontera de proceso para FastAPI. Usa el mismo lector y las mismas migraciones que la app.
import { leerEscenario } from "../compartido/core/escenario.ts";
import { procedenciaRetardo, TOLERANCIA_EMPATE } from "../compartido/core/escenario_motor.ts";
import { prepararMapa } from "../compartido/core/escenario_mapa.ts";
import { ErrorDeEntrada } from "../compartido/core/validacion.ts";

function ejecutar({ operacion, datos, receptorId, variante }) {
  const { escenario, errores } = leerEscenario(JSON.stringify(datos));
  if (!escenario) return { errores };
  if (operacion === "ab") {
    if (escenario.analisis.tipo === "interferencia") return { errores: ["Abre la interferencia en Escenario guardado."] };
    return calcularEscenario(escenario);
  }
  if (operacion === "validar") return { escenario };
  if (operacion === "mapa") {
    const mapa = prepararMapa(escenario, variante);
    if (mapa.tipo === "arreglo") {
      if (mapa.fuentes.some(f => !f.directividad.polar)) {
        return { estado: 501, errores: ["El perfil requiere el motor local de arreglos."] };
      }
      mapa.fuentes = mapa.fuentes.map(({ directividad, ...f }) => ({
        ...f, polar: directividad.polar, alturaLinea: directividad.tamano ?? 0,
      }));
    }
    return mapa;
  }
  if (operacion !== "alinear" || escenario.analisis.tipo !== "retardo") {
    return { errores: ["Se requiere un escenario de retardos."] };
  }
  receptorId ??= escenario.analisis.receptorAlineacionId;
  const receptor = escenario.receptores.find(r => r.id === receptorId);
  if (!receptor) return { errores: ["Selecciona un receptor del escenario."] };
  const fuentes = escenario.variantes.A.fuentes;
  if (fuentes.length * escenario.receptores.length > 20000) {
    return { estado: 413, errores: ["Se admiten hasta 20.000 pares de fuente y receptor."] };
  }
  if (fuentes.some(f => f.tipo !== "puntual")) return { errores: ["Se requieren cajas puntuales."] };
  escenario.variantes.B = { nombre: "Alineada en " + receptor.nombre, fuentes: structuredClone(fuentes) };
  escenario.analisis.receptorAlineacionId = receptorId;
  escenario.analisis.consulta = { accion: "alinear_en", receptorId, origen: "menu" };
  return { escenario, tolerancia: TOLERANCIA_EMPATE, procedencia: procedenciaRetardo(escenario) };
}

let entrada = "";
process.stdin.setEncoding("utf8");
for await (const parte of process.stdin) entrada += parte;
try {
  const resultado = ejecutar(JSON.parse(entrada));
  process.stdout.write(JSON.stringify(resultado, (_, valor) => {
    if (typeof valor === "number" && !Number.isFinite(valor)) {
      throw new ErrorDeEntrada("Resultado", "Se excedió el rango numérico.");
    }
    return valor;
  }));
} catch (error) {
  if (!(error instanceof ErrorDeEntrada)) throw error;
  process.stdout.write(JSON.stringify({ errores: [error.message] }));
}
