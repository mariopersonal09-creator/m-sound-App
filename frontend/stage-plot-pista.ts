import { aforoEstimado, limitesPlano, pisoEn, type Elemento, type Plano } from "./stage-plot-modelo.ts";

// Pista de baile: un piso bajo entre la tarima y el público. Sus medidas se cambian como las de cualquier equipo.

/** Metros cuadrados por invitado, contando que baila cerca de la mitad a la vez. Es una guía de banquetes, no una norma. */
export const PISTA_POR_PERSONA = 0.25;
/** Paso libre entre la tarima y la pista cuando el plano no reserva espacio adelante, en metros. */
const PASO = 1;
const LADO_MINIMO = 2, LADO_MAXIMO = 10, LADO_INICIAL = 5;
const aMedios = (metros: number) => Math.floor(metros * 2 + 1e-6) / 2;

/** Mide la pista según el público y la centra frente a la tarima. Devuelve el motivo si no hay espacio, sin cambiarla. */
export function ubicarPista(plano: Plano, pista: Elemento): string | undefined {
  const { x0, x1, y0 } = limitesPlano(plano), personas = aforoEstimado(plano), centro = plano.ancho / 2;
  const lado = personas ? Math.max(3, Math.min(LADO_MAXIMO, Math.round(Math.sqrt(personas * PISTA_POR_PERSONA) * 2) / 2)) : LADO_INICIAL;
  // Va en el borde del público. Si todo el frente es espacio libre, empieza a un paso de la tarima.
  const conPublico = -(plano.adelante ?? 0) - y0 > 1e-6, borde = conPublico ? Math.max(plano.adelante ?? 0, PASO) : PASO;
  // Deja al menos la mitad del fondo para las mesas.
  const libre = -y0 - borde, fondo = aMedios(Math.min(lado, conPublico ? Math.max(LADO_MINIMO, libre / 2) : libre));
  const ancho = aMedios(Math.min(lado, 2 * Math.min(centro - x0, x1 - centro)));
  if (fondo < LADO_MINIMO || fondo > libre + 1e-6 || ancho < LADO_MINIMO)
    return "No hay espacio frente a la tarima para la pista. Activa «Zona de público» o amplía «Alrededor de la tarima» por delante.";
  const y = -borde - fondo / 2;
  Object.assign(pista, { x: centro, y, z: pisoEn(plano, centro, y), giro: 0, ancho, fondo });
  return undefined;
}
