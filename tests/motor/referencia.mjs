// Responde con el núcleo TypeScript a una lista de pedidos, para compararlo con motor_acustico.
// Entrada: [{ funcion, args }]. Salida: [{ valor } | { error }], en el mismo orden.
import { readFileSync } from "node:fs";
import { leerEscenario } from "../../compartido/core/escenario.ts";
import { mapaLocal } from "../../compartido/core/escenario_mapa.ts";
import { alinearEscenario, reproducirArregloAB, reproducirRetardoAB } from "../../compartido/core/escenario_motor.ts";
import { diferenciaDeFase } from "../../compartido/core/fase.ts";
import { longitudDeOnda, velocidadSonidoPorTemperatura } from "../../compartido/core/onda.ts";
import { alinearEnReceptor } from "../../compartido/core/retardo.ts";
import { nivelADistancia, splDesdePresion } from "../../compartido/core/spl.ts";
import { ErrorDeEntrada } from "../../compartido/core/validacion.ts";

const funciones = {
  // Con una variación se envía solo la ruta y el valor nuevo, para no repetir el escenario entero.
  errores: (base, ruta, accion, valor) => {
    const e = structuredClone(base);
    if (ruta.length) {
      const padre = ruta.slice(0, -1).reduce((o, k) => o[k], e);
      const clave = ruta.at(-1);
      if (accion === "quitar") Array.isArray(padre) ? padre.splice(clave, 1) : delete padre[clave];
      else padre[clave] = valor;
    }
    return leerEscenario(JSON.stringify(e)).errores;
  },
  mapa: mapaLocal,
  retardoAB: reproducirRetardoAB,
  alinear: (e, receptor) => {
    const propuesta = alinearEscenario(e, receptor);
    return { propuesta, resultado: reproducirRetardoAB(propuesta) };
  },
  arregloAB: e => {
    const { mapaA, mapaB, ...resto } = reproducirArregloAB(e);
    return resto;
  },
  velocidad: velocidadSonidoPorTemperatura,
  onda: longitudDeOnda,
  fase: diferenciaDeFase,
  spl: splDesdePresion,
  nivel: nivelADistancia,
  retardo: alinearEnReceptor,
};

const { bases, pedidos } = JSON.parse(readFileSync(0, "utf8"));
console.log(JSON.stringify(pedidos.map(({ funcion, base, args }) => {
  try {
    return { valor: funciones[funcion](...(base === undefined ? [] : [bases[base]]), ...args) };
  } catch (error) {
    if (!(error instanceof ErrorDeEntrada)) throw error;
    return { error: error.message };
  }
})));
