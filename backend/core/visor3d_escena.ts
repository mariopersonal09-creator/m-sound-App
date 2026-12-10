// Del escenario (.msound.json) a la escena del visor 3D: cajas, elementos de arreglo,
// receptores, mapa de nivel en la audiencia y, si el escenario lo guarda, el corte vertical.
//
// Nada se calcula de otra manera: los niveles salen de mapaArreglo, mapaVariasCajas y
// corteVertical (con pruebas), a través de core/escenario_motor.ts. Si falta un dato, la
// escena lo dice en `avisos` en lugar de inventarlo.

import { ubicarElementos, type ConfiguracionArreglo, type ElementoUbicado } from "./arreglo.ts";
import type { Orientacion } from "./cobertura.ts";
import { corteVertical, puntoDelPlano, type MallaCorte } from "./corte.ts";
import { exigirEscenario, type Escenario, type FuenteArregloEscenario } from "./escenario.ts";
import { condicionesMapa, fuentesArreglo, fuentesInterferencia } from "./escenario_motor.ts";
import type { Punto3D } from "./geometria.ts";
import type { ModoSuma } from "./interferencia.ts";
import type { Malla } from "./mapa.ts";
import { mapaVariasCajas, type Espectro } from "./mapa_multi.ts";
import { mapaArreglo } from "./motor_arreglo.ts";
import { configuracionDesdePerfil } from "./perfil_arreglo.ts";
import type { Procedencia } from "./resultado.ts";
import { envolvente } from "./visor3d_geometria.ts";
import { ErrorDeEntrada } from "./validacion.ts";

export type NombreVariante = "A" | "B";

export interface CajaVisor {
  id: string;
  nombre: string;
  posicion: Punto3D;
  /** undefined si el escenario no trae la orientación (cajas sin datos acústicos). */
  orientacion?: Orientacion;
  /** s */
  retardo: number;
}

export interface ElementoVisor extends ElementoUbicado {
  arregloId: string;
  arregloNombre: string;
}

export interface ReceptorVisor { id: string; nombre: string; posicion: Punto3D }

export interface PlantaVisor {
  xs: Float64Array;
  ys: Float64Array;
  /** niveles[j·nx + i], dB */
  niveles: Float64Array;
  malla: Malla;
  zonaNombre: string;
  minimo: number;
  maximo: number;
  procedencia: Procedencia;
}

export interface CorteVisor {
  us: Float64Array;
  zs: Float64Array;
  niveles: Float64Array;
  malla: MallaCorte;
  minimo: number;
  maximo: number;
  procedencia: Procedencia;
}

export interface EscenaVisor {
  variante: NombreVariante;
  nombre: string;
  cajas: CajaVisor[];
  elementos: ElementoVisor[];
  receptores: ReceptorVisor[];
  planta?: PlantaVisor;
  corte?: CorteVisor;
  /** Lo que no se pudo mostrar y por qué. */
  avisos: string[];
}

export interface Condiciones {
  malla: Malla;
  zonaNombre: string;
  espectro: Espectro;
  modo: ModoSuma;
  corte?: MallaCorte;
}

export interface Visor {
  nombre: string;
  descripcion?: string;
  A: EscenaVisor;
  B?: EscenaVisor;
  condiciones?: Condiciones;
  /**
   * Nivel más alto en la audiencia entre A y B (dB). Los colores de A, de B y del corte se miden
   * desde aquí, para que la comparación sea justa. undefined si no hay mapa.
   */
  referencia?: number;
  /** Avisos comunes a A y B. */
  avisos: string[];
  /** Esquinas de lo que hay que encuadrar (m). */
  encuadre: { min: Punto3D; max: Punto3D };
}

const mensaje = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Configuración del arreglo tal como la arma fuentesArreglo (con o sin perfil). */
function configuracionDe(e: Escenario, f: FuenteArregloEscenario): ConfiguracionArreglo {
  const c = f.configuracion;
  if (f.perfilId) {
    const r = e.recursos.perfiles.find(p => p.id === f.perfilId);
    if (!r) throw new ErrorDeEntrada("Recursos", `Recursos: no existe el perfil «${f.perfilId}».`);
    return configuracionDesdePerfil(r.perfil, f.id, c.colgado, c.azimut, c.inclinacionSuperior, c.angulos);
  }
  return { ...c, nombre: f.id, altura: c.altura!, retrocesoCentro: c.retrocesoCentro ?? 0 };
}

/**
 * Zona, espectro y tipo de suma guardados en el análisis. Con `rangoNivel` se leen con
 * condicionesMapa; sin él (no hace falta para pintar) se leen los mismos campos.
 */
export function condicionesVisor(e: Escenario): { condiciones?: Condiciones; avisos: string[] } {
  exigirEscenario(e);
  const a = e.analisis;
  const zona = e.audiencia.find(z => z.id === a.zonaAudienciaId);
  const faltan = [
    ...(!zona ? ["la zona de audiencia"] : []),
    ...(!a.espectro ? ["el espectro (frecuencia o banda)"] : []),
    ...(!a.modoSuma ? ["el tipo de suma"] : []),
  ];
  if (faltan.length) {
    const texto = faltan.length > 1 ? `${faltan.slice(0, -1).join(", ")} ni ${faltan[faltan.length - 1]}` : faltan[0];
    return { avisos: [`Sin mapa de nivel: el escenario no guarda ${texto}.`] };
  }
  if (a.rangoNivel) {
    const k = condicionesMapa(e);
    return { condiciones: { malla: k.malla, zonaNombre: zona!.nombre, espectro: k.espectro, modo: k.modo, corte: k.corte }, avisos: [] };
  }
  return {
    condiciones: { malla: zona!.malla, zonaNombre: zona!.nombre, espectro: a.espectro!, modo: a.modoSuma!, corte: a.corte },
    avisos: [],
  };
}

/** Escena de una variante: geometría siempre; mapa y corte si hay datos para calcularlos. */
export function escenaVisor(e: Escenario, cual: NombreVariante, k?: Condiciones): EscenaVisor {
  exigirEscenario(e);
  const v = e.variantes[cual];
  if (!v) throw new ErrorDeEntrada("Variante", `Variante ${cual}: el escenario no la tiene.`);
  const avisos: string[] = [];
  const cajas: CajaVisor[] = [];
  const elementos: ElementoVisor[] = [];
  for (const f of v.fuentes) {
    if (f.tipo === "puntual") {
      cajas.push({ id: f.id, nombre: f.nombre, posicion: { ...f.posicion }, orientacion: f.acustica ? { ...f.acustica.orientacion } : undefined, retardo: f.retardo });
      if (!f.acustica) avisos.push(`${f.nombre}: el escenario no trae su orientación; se dibuja sin flecha.`);
    } else {
      for (const el of ubicarElementos(configuracionDe(e, f))) elementos.push({ ...el, arregloId: f.id, arregloNombre: f.nombre });
    }
  }
  const receptores = e.receptores.map(r => ({ id: r.id, nombre: r.nombre, posicion: { ...r.posicion } }));
  const escena: EscenaVisor = { variante: cual, nombre: v.nombre, cajas, elementos, receptores, avisos };
  if (!k) return escena;

  const c = e.ambiente.velocidadSonido;
  const soloArreglos = v.fuentes.every(f => f.tipo === "arreglo");
  const soloPuntualesConAcustica = v.fuentes.every(f => f.tipo === "puntual" && f.acustica);
  try {
    if (soloArreglos) {
      const m = mapaArreglo(fuentesArreglo(e, cual), k.malla, k.espectro, k.modo, c);
      escena.planta = { xs: m.xs, ys: m.ys, niveles: m.niveles, malla: m.malla, zonaNombre: k.zonaNombre, minimo: m.minimo, maximo: m.maximo, procedencia: m.procedencia };
    } else if (soloPuntualesConAcustica) {
      const m = mapaVariasCajas(fuentesInterferencia(e, cual), k.malla, k.espectro, k.modo, c);
      escena.planta = { xs: m.xs, ys: m.ys, niveles: m.niveles, malla: { ...k.malla }, zonaNombre: k.zonaNombre, minimo: m.minimo, maximo: m.maximo, procedencia: m.procedencia };
    } else {
      avisos.push("Sin mapa de nivel: la variante mezcla arreglos y cajas puntuales, o hay cajas sin datos acústicos.");
    }
  } catch (error) {
    avisos.push(`Sin mapa de nivel: ${mensaje(error)}`);
  }
  if (k.corte) {
    if (!soloArreglos) {
      avisos.push("Sin corte vertical: el motor solo calcula cortes de arreglos.");
    } else {
      try {
        const r = corteVertical(fuentesArreglo(e, cual), k.corte, k.espectro, k.modo, c);
        escena.corte = { us: r.us, zs: r.zs, niveles: r.niveles, malla: r.malla, minimo: r.minimo, maximo: r.maximo, procedencia: r.procedencia };
      } catch (error) {
        avisos.push(`Sin corte vertical: ${mensaje(error)}`);
      }
    }
  }
  return escena;
}

/** Esquinas del corte vertical en el espacio. */
export function esquinasCorte(m: MallaCorte): Punto3D[] {
  return [puntoDelPlano(m, m.uMin, m.zMin), puntoDelPlano(m, m.uMax, m.zMin), puntoDelPlano(m, m.uMax, m.zMax), puntoDelPlano(m, m.uMin, m.zMax)];
}

function puntosDe(s: EscenaVisor): Punto3D[] {
  const ps: Punto3D[] = [
    ...s.cajas.map(c => c.posicion),
    ...s.elementos.flatMap(el => [el.aristaSuperior, el.aristaInferior]),
    ...s.receptores.map(r => r.posicion),
  ];
  if (s.planta) {
    const m = s.planta.malla;
    ps.push({ x: m.xMin, y: m.yMin, z: m.alturaOido }, { x: m.xMax, y: m.yMax, z: m.alturaOido });
  }
  if (s.corte) ps.push(...esquinasCorte(s.corte.malla));
  return ps;
}

/** Prepara A y B (si existe) con las mismas condiciones y una referencia de color común. */
export function prepararVisor(e: Escenario): Visor {
  exigirEscenario(e);
  const { condiciones, avisos } = condicionesVisor(e);
  if (!e.analisis.corte) avisos.push("Sin corte vertical: el escenario no guarda ninguno.");
  const A = escenaVisor(e, "A", condiciones);
  const B = e.variantes.B ? escenaVisor(e, "B", condiciones) : undefined;
  if (!B) avisos.push("El escenario solo tiene la variante A.");
  const maximos = [A, B].map(s => s?.planta?.maximo).filter((x): x is number => x !== undefined && Number.isFinite(x));
  return {
    nombre: e.nombre, descripcion: e.descripcion, A, B, condiciones,
    referencia: maximos.length ? Math.max(...maximos) : undefined,
    avisos,
    encuadre: envolvente([...puntosDe(A), ...(B ? puntosDe(B) : [])]),
  };
}
