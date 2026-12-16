// Lista de servicios que el frontend puede pedir al backend (POST /api/servicios/<grupo>/<nombre>).
// Solo lo que está aquí es accesible. Cada servicio recibe datos y devuelve datos (nada de
// funciones), y su tipo forma el contrato de la API que usa el frontend (.contrato/).

import * as arreglo from "./arreglo.ts";
import * as asistente from "./asistente.ts";
import * as calculadoras from "./calculadoras.ts";
import * as escenario from "./escenario.ts";
import * as interferencias from "./interferencias.ts";
import * as visor from "./visor.ts";

export const servicios = {
  calculadoras: {
    retardo: calculadoras.retardo,
    onda: calculadoras.onda,
    fase: calculadoras.fase,
    splPresion: calculadoras.splPresion,
    splDistancia: calculadoras.splDistancia,
    mapaCaja: calculadoras.mapaCaja,
    anchoCobertura: calculadoras.anchoCobertura,
  },
  interferencias: {
    receptor: interferencias.receptor,
    mapa: interferencias.mapa,
  },
  arreglo: {
    bandas: arreglo.bandas,
    calcular: arreglo.calcular,
    corte: arreglo.corte,
  },
  escenario: {
    abrir: escenario.abrir,
    escribir: escenario.escribir,
    reproducir: escenario.reproducir,
    alinear: escenario.alinear,
  },
  asistente: {
    interpretar: asistente.interpretar,
    leerMedicion: asistente.leerMedicion,
    responder: asistente.responder,
    verificar: asistente.verificar,
  },
  visor: {
    abrir: visor.abrir,
  },
};

export type Servicios = typeof servicios;
