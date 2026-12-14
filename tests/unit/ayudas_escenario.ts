// Escenarios de prueba compartidos por las pruebas del asistente. GEOMETRÍAS INVENTADAS.
import { readFileSync } from "node:fs";
import { leerEscenario, type Escenario, type FuentePuntualEscenario } from "../../compartido/core/escenario.ts";

/** El caso de 10 m frente a 13,43 m, tal como está en escenarios/. */
export function caso1013(): Escenario {
  const l = leerEscenario(readFileSync(new URL("../../escenarios/10m-frente-a-13-43m.msound.json", import.meta.url), "utf8"));
  if (!l.escenario) throw new Error(l.errores.join(" "));
  return l.escenario;
}

const caja = (id: string, nombre: string, x: number, y: number, retardo = 0): FuentePuntualEscenario =>
  ({ id, nombre, tipo: "puntual", posicion: { x, y, z: 2 }, retardo });

/**
 * Caja principal en (0, 0, 2) y refuerzo en (0, 10, 2); receptores a 1,2 m en y = 5, 15 y 25.
 * Solo variante A. Es el ejemplo del plan de la Etapa 5B.
 */
export function frenteCentroFondo(retardos: [number, number] = [0, 0]): Escenario {
  const base = caso1013();
  return {
    ...base, id: "frente-centro-fondo", nombre: "Frente, centro y fondo",
    receptores: [
      { id: "frente", nombre: "Frente", posicion: { x: 0, y: 5, z: 1.2 } },
      { id: "centro", nombre: "Centro", posicion: { x: 0, y: 15, z: 1.2 } },
      { id: "fondo", nombre: "Fondo", posicion: { x: 0, y: 25, z: 1.2 } },
    ],
    analisis: { tipo: "retardo" },
    variantes: { A: { nombre: "Base", fuentes: [caja("principal", "Principal", 0, 0, retardos[0]), caja("refuerzo", "Refuerzo", 0, 10, retardos[1])] } },
  };
}
