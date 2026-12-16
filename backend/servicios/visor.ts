// Servicio del visor 3D (frontend/visor3d.html): lee el escenario, calcula la escena y arma toda
// su geometría (prismas de cajas y elementos, celdas de planta y corte, y el color de cada
// celda). La interfaz solo pone la cámara y dibuja.

import { puntoDelPlano } from "../core/corte.ts";
import { leerEscenario } from "../core/escenario.ts";
import { describirEspectro } from "../core/motor_arreglo.ts";
import { prepararVisor, type EscenaVisor } from "../core/visor3d_escena.ts";
import {
  celdasCorte, celdasPlanta, centroDe, colorDeNivel, escalonesLeyenda, prismaCaja, prismaElemento, puntaOrientacion,
} from "../core/visor3d_geometria.ts";

function geometria(s: EscenaVisor, referencia: number | undefined) {
  const color = (nivel: number) => (referencia === undefined ? "" : colorDeNivel(nivel, referencia));
  const planta = s.planta ? celdasPlanta(s.planta.xs, s.planta.ys, s.planta.niveles, s.planta.malla.paso, s.planta.malla.alturaOido) : [];
  const corte = s.corte ? celdasCorte(s.corte.us, s.corte.zs, s.corte.niveles, s.corte.malla.paso, (u, z) => puntoDelPlano(s.corte!.malla, u, z)) : [];
  return {
    /** En el mismo orden que s.cajas. La primera cara es el frente. */
    cajas: s.cajas.map(c => ({
      caras: prismaCaja(c.posicion, c.orientacion).map(cara => ({ ...cara, centro: centroDe(cara.esquinas) })),
      punta: c.orientacion ? puntaOrientacion(c.posicion, c.orientacion, 1.5) : undefined,
    })),
    /** En el mismo orden que s.elementos. */
    elementos: s.elementos.map(e => prismaElemento(e).map(cara => ({ ...cara, centro: centroDe(cara.esquinas) }))),
    planta: planta.map(c => ({ ...c, color: color(c.nivel) })),
    corte: corte.map(c => ({ ...c, color: color(c.nivel) })),
  };
}

export function abrir(texto: string) {
  const lectura = leerEscenario(texto);
  if (!lectura.escenario) return { errores: lectura.errores, visor: undefined };
  const visor = prepararVisor(lectura.escenario);
  return {
    errores: [] as string[],
    migradoDesde: lectura.migradoDesde,
    visor,
    geometria: { A: geometria(visor.A, visor.referencia), B: visor.B ? geometria(visor.B, visor.referencia) : undefined },
    leyenda: visor.referencia === undefined ? [] : escalonesLeyenda(visor.referencia),
    espectro: visor.condiciones ? describirEspectro(visor.condiciones.espectro).replace(/\.$/, "") : "",
  };
}
