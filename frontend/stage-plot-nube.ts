// Botones «Guardar en mi cuenta» y «Abrir de mi cuenta» del Stage Plot. Usan el backend; si la
// app se abrió sin él, avisan y el resto del editor sigue funcionando igual.

import * as api from "./api.ts";

export interface OpcionesNube {
  /** El plano actual, tal como se descarga con «Guardar plano». */
  contenido: () => unknown;
  nombre: () => string;
  /** Reemplaza el plano por el texto JSON dado. Devuelve false si la persona canceló. */
  abrir: (texto: string, mensaje: string) => boolean;
  avisar: (mensaje: string, error?: boolean) => void;
}

/** Clave del vínculo entre el borrador de este navegador y un plano de la cuenta. */
export const CLAVE_VINCULO_NUBE = "msound:stage-plot:nube";

/** Envío sin confirmar: puede que el servidor lo tenga aunque la respuesta se perdiera. */
export interface PendienteNube {
  /** El del plano vinculado o, en un alta (vínculo sin id), el que se eligió para el plano nuevo. */
  id: string;
  /** SHA-256 de cada versión enviada: basta para reconocerla sin guardar otra copia del plano. */
  huellas: string[];
  /** Solo en un alta: huella de la cuenta que la envió. Otra cuenta no reutiliza su ID. */
  cuenta?: string;
  /** Pestaña que lo envió. Otra pestaña no lo da por propio: no ha visto esa versión del plano. */
  pestana?: string;
}

/** El vínculo de una sola cuenta. */
export interface VinculoCuenta { id: string | null; revision?: number; pendiente?: PendienteNube }

export interface VinculoNube extends VinculoCuenta {
  /** SHA-256 del usuario con el que se guardó o abrió. Sin él (vínculos viejos) no se sabe de quién es. */
  cuenta?: string;
  /** El vínculo de este mismo borrador en otras cuentas, por huella de usuario: al volver a una no se duplica su plano. */
  otras?: Record<string, VinculoCuenta>;
}

/** Por qué un guardado tiene que crear otro plano: se pregunta antes y se dice después. */
export type MotivoNube = "borrado" | "otraCuenta" | "desconocido";
export type ConfirmarNube = (motivo: MotivoNube) => boolean | Promise<boolean>;
export interface GuardadoNube extends api.MetaDocumento { comoNuevo?: MotivoNube }

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const HUELLA = /^[0-9a-f]{64}$/;
// Cada entrada ocupa menos de 100 bytes: 20 cubre rachas largas de fallos y navegadores compartidos (fallos 16 y 25).
const MAX_HUELLAS = 20;
const MAX_CUENTAS = 20;

type Almacen = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function leerPendiente(dato: unknown, id: string | null): PendienteNube | undefined {
  if (!dato || typeof dato !== "object") return undefined;
  const { id: suyo, huellas, cuenta, pestana } = dato as Record<string, unknown>;
  if (typeof suyo !== "string" || (id ? suyo !== id : !UUID.test(suyo) || typeof cuenta !== "string")) return undefined;
  if (!Array.isArray(huellas) || !huellas.length || !huellas.every(h => typeof h === "string")) return undefined;
  return { id: suyo, huellas, ...(typeof cuenta === "string" ? { cuenta } : {}), ...(typeof pestana === "string" ? { pestana } : {}) };
}

function leerUno(datos: unknown): VinculoCuenta {
  if (!datos || typeof datos !== "object") return { id: null };
  const { id, revision, pendiente: dato } = datos as Record<string, unknown>;
  const vinculado = typeof id === "string" && id ? id : null;
  const pendiente = leerPendiente(dato, vinculado);
  if (!vinculado) return pendiente ? { id: null, pendiente } : { id: null };
  return { id: vinculado, revision: typeof revision === "number" && Number.isInteger(revision) ? revision : undefined, ...(pendiente ? { pendiente } : {}) };
}

const vacio = (v: VinculoCuenta) => !v.id && !v.pendiente;

/** Solo las últimas cuentas, sin vacíos: el vínculo no crece sin límite. */
function recortar(otras: Record<string, VinculoCuenta>): Record<string, VinculoCuenta> | undefined {
  const quedan = Object.entries(otras).filter(([cuenta, v]) => HUELLA.test(cuenta) && !vacio(v)).slice(-MAX_CUENTAS);
  return quedan.length ? Object.fromEntries(quedan) : undefined;
}

export function leerVinculo(almacen: Almacen): VinculoNube {
  try {
    const datos: unknown = JSON.parse(almacen.getItem(CLAVE_VINCULO_NUBE) ?? "null");
    if (!datos || typeof datos !== "object") return { id: null };
    const { cuenta, otras: dato } = datos as Record<string, unknown>;
    const otras = dato && typeof dato === "object" && !Array.isArray(dato)
      ? recortar(Object.fromEntries(Object.entries(dato).map(([c, v]) => [c, leerUno(v)]))) : undefined;
    return { ...leerUno(datos), ...(typeof cuenta === "string" && HUELLA.test(cuenta) ? { cuenta } : {}), ...(otras ? { otras } : {}) };
  } catch {
    return { id: null };
  }
}

/** Devuelve false si el navegador no lo guardó. */
export function escribirVinculo(almacen: Almacen, vinculo: VinculoNube): boolean {
  try {
    const { id, revision, pendiente, cuenta } = vinculo;
    const otras = recortar(vinculo.otras ?? {});
    if (!vacio(vinculo) || otras) almacen.setItem(CLAVE_VINCULO_NUBE, JSON.stringify({ id, revision, pendiente, cuenta, otras }));
    else almacen.removeItem(CLAVE_VINCULO_NUBE);
    return true;
  } catch {
    return false; // Sin almacenamiento local el vínculo dura lo que dure la página.
  }
}

/** PostgreSQL devuelve las claves en otro orden: se ordenan para que el mismo plano dé la misma huella. */
const ordenar = (valor: unknown): unknown => Array.isArray(valor) ? valor.map(ordenar)
  : valor && typeof valor === "object"
    ? Object.fromEntries(Object.entries(valor).sort(([a], [b]) => a < b ? -1 : 1).map(([clave, dato]) => [clave, ordenar(dato)]))
    : valor;

async function sha256(texto: string): Promise<string> {
  const bytes = new TextEncoder().encode(texto);
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), b => b.toString(16).padStart(2, "0")).join("");
}

export const huellaPlano = (nombre: string, contenido: unknown) => sha256(JSON.stringify([nombre.trim(), ordenar(contenido)]));

const estado = (error: unknown) => error instanceof api.ErrorApi ? error.estado : 0;
/** El servidor contestó que no lo guardó. Sin respuesta, o con un fallo suyo, no se sabe. */
const rechazado = (error: unknown) => estado(error) >= 400 && estado(error) < 500 && estado(error) !== 408;

/** Las pestañas comparten el vínculo: guardan de una en una, si el navegador lo permite. */
function enTurno<T>(tarea: () => Promise<T>): Promise<T> {
  const candados = (globalThis.navigator as Navigator | undefined)?.locks;
  return candados ? candados.request(CLAVE_VINCULO_NUBE, tarea) : tarea();
}

/**
 * Guarda el plano en la cuenta. `recordar` anota el envío antes de hacerlo y lo confirma después.
 * Si el anterior quedó sin respuesta, primero mira si llegó: así no se duplica el plano, no se toma
 * como ajeno un cambio propio y no se pisa el de otra persona.
 *
 * `vinculo` puede ser una función: se llama cuando le toca el turno a esta pestaña, para leer lo
 * último que dejó otra. `pestana` identifica a esta pestaña en los envíos pendientes.
 *
 * Nunca crea otro plano sin preguntar: si el vinculado se borró, es de otra cuenta o no se sabe de
 * quién es, llama a `confirmar` con el motivo. Si dice que no, no escribe nada y el vínculo no cambia.
 * Si dice que sí, crea un plano nuevo (con otro ID) y lo devuelve con `comoNuevo`.
 */
export async function guardarEnNube(
  vinculo: VinculoNube | (() => VinculoNube), nombre: string, plano: unknown, recordar: (v: VinculoNube) => void, pestana = "",
  confirmar: ConfirmarNube = () => false,
): Promise<GuardadoNube> {
  // El plano puede seguir cambiando mientras se espera al servidor: se trabaja con una copia.
  const contenido: unknown = JSON.parse(JSON.stringify(plano));
  return enTurno(() => guardarAhora(typeof vinculo === "function" ? vinculo() : vinculo, nombre, contenido, recordar, pestana, confirmar));
}

const noGuardado = () => new api.ErrorApi(409,
  "No se guardó en tu cuenta. El borrador sigue en este navegador; puedes descargarlo con «Guardar plano».");

async function preguntar(confirmar: ConfirmarNube, motivo: MotivoNube): Promise<void> {
  if (!await confirmar(motivo)) throw noGuardado();
}

const deUnaCuenta = ({ id, revision, pendiente }: VinculoCuenta): VinculoCuenta =>
  ({ id, ...(id ? { revision } : {}), ...(pendiente ? { pendiente } : {}) });

async function guardarAhora(
  vinculo: VinculoNube, nombre: string, contenido: unknown, recordar: (v: VinculoNube) => void, pestana: string,
  confirmar: ConfirmarNube,
): Promise<GuardadoNube> {
  if (!crypto.subtle) {
    // Por http desde otro equipo el navegador no calcula huellas: se guarda sin reconocer reenvíos
    // ni distinguir cuentas. Aun así, si el plano vinculado no está, se pregunta antes de crear otro.
    let comoNuevo: MotivoNube | undefined;
    const documento = await (vinculo.id
      ? api.actualizar("planos", vinculo.id, { nombre, contenido, revision: vinculo.revision }).catch(async (error: unknown) => {
        if (estado(error) !== 404) throw error;
        await preguntar(confirmar, comoNuevo = "desconocido");
        return api.crear("planos", contenido, nombre);
      })
      : api.crear("planos", contenido, nombre));
    recordar({ id: documento.id, revision: documento.revision, ...(vinculo.otras ? { otras: vinculo.otras } : {}) });
    return comoNuevo ? { ...documento, comoNuevo } : documento;
  }
  const huella = await huellaPlano(nombre, contenido);
  const usuario = await api.yo();
  if (!usuario) throw new api.ErrorApi(401, "Inicia sesión.");
  const cuenta = await sha256(usuario.usuario);
  // Si el servidor rechaza este envío, el vínculo vuelve a como estaba: también el pendiente de otra pestaña.
  const confirmado = vinculo;
  const otras: Record<string, VinculoCuenta> = { ...vinculo.otras };
  let previo = deUnaCuenta(vinculo);
  // Se sabe que el vínculo es de esta cuenta: si su plano falta, es que se borró.
  let propio = vinculo.cuenta === cuenta;
  let comoNuevo: MotivoNube | undefined;
  const dueno = vinculo.cuenta ?? (vinculo.id ? undefined : vinculo.pendiente?.cuenta);
  if (dueno && dueno !== cuenta) {
    // El vínculo es de otra cuenta: se aparta para ella y se usa el de esta, si este borrador ya tenía uno.
    otras[dueno] = previo;
    const suyo = otras[cuenta];
    delete otras[cuenta];
    if (suyo) {
      previo = suyo;
      propio = true;
    } else {
      await preguntar(confirmar, comoNuevo = "otraCuenta");
      previo = { id: null };
    }
  }
  const base = { cuenta, ...(recortar(otras) ? { otras: recortar(otras) } : {}) };
  const ajeno = previo.pendiente && previo.pendiente.pestana !== pestana;
  // Un envío de otra pestaña no se da por propio. En un alta se conserva su ID para no duplicar el plano.
  if (ajeno) previo = previo.id ? { id: previo.id, revision: previo.revision } : { id: null, pendiente: { ...previo.pendiente!, huellas: [] } };
  if (!previo.id && previo.pendiente?.cuenta !== cuenta) previo = { id: null };
  if (previo.pendiente) {
    const { id, huellas } = previo.pendiente;
    const remoto = await api.leer("planos", id).catch((error: unknown) => {
      if (estado(error) === 404) return null;
      throw error;
    });
    // Sin plano, o en la misma revisión de partida, el envío no llegó: se guarda como siempre.
    // (Si era un cambio y el plano ya no está, el envío lo dirá con un 404.)
    if (remoto && (!previo.id || remoto.documento.revision !== previo.revision)) {
      const { documento } = remoto;
      const guardada = await huellaPlano(documento.nombre, remoto.contenido);
      const siguiente = !previo.id || documento.revision === (previo.revision ?? NaN) + 1;
      // Lo guardado es lo mismo que se quiere guardar: se adopta sin escribir ni pisar nada.
      if (!siguiente || !(huellas.includes(guardada) || guardada === huella)) {
        throw new api.ErrorApi(409, "El plano cambió. Descarga una copia local antes de volver a abrirlo.");
      }
      previo = { id, revision: documento.revision };
      recordar({ ...previo, ...base });
      if (guardada === huella) return comoNuevo ? { ...documento, comoNuevo } : documento;
    }
  }

  const id = previo.id ?? previo.pendiente?.id ?? crypto.randomUUID();
  const anteriores = (previo.pendiente?.huellas ?? []).filter(h => h !== huella);
  recordar({ ...previo, pendiente: { id, huellas: [...anteriores, huella].slice(-MAX_HUELLAS), cuenta, pestana }, ...base });
  let documento: api.MetaDocumento;
  try {
    documento = previo.id
      ? await api.actualizar("planos", id, { nombre, contenido, revision: previo.revision })
      : await api.crear("planos", contenido, nombre, id);
  } catch (error) {
    if (rechazado(error)) recordar(confirmado);
    if (previo.id && estado(error) === 404) {
      // El servidor no distingue «se borró» de «es de otra cuenta»: tampoco lo revela.
      const motivo = propio ? "borrado" : "desconocido";
      await preguntar(confirmar, motivo);
      // Un plano nuevo con otro ID: el borrado no se resucita ni se toca el de otra cuenta.
      const nuevo = await guardarAhora({ id: null, ...base }, nombre, contenido, recordar, pestana, confirmar);
      return { ...nuevo, comoNuevo: motivo };
    }
    throw error;
  }
  recordar({ id: documento.id, revision: documento.revision, ...base });
  return comoNuevo ? { ...documento, comoNuevo } : documento;
}

/** Dura lo que la pestaña, también al recargar. Una pestaña duplicada hereda el mismo. */
function idPestana(): string {
  const clave = "msound:stage-plot:pestana";
  const nuevo = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36);
  try {
    let id = sessionStorage.getItem(clave);
    if (!id) sessionStorage.setItem(clave, id = nuevo());
    return id;
  } catch {
    return nuevo();
  }
}

const SIN_GUARDAR = "\n\nSi cancelas, no se guarda nada en la cuenta y el borrador sigue en este navegador.";
const PREGUNTAS: Record<MotivoNube, string> = {
  borrado: "El plano vinculado a este borrador se borró de la cuenta.\n¿Guardarlo como plano nuevo?" + SIN_GUARDAR,
  otraCuenta: "Este borrador está vinculado a un plano de otra cuenta, que no se va a tocar.\n¿Guardarlo como plano nuevo?" + SIN_GUARDAR,
  desconocido: "El plano vinculado a este borrador ya no está en la cuenta: se borró o es de otra cuenta.\n¿Guardarlo como plano nuevo?" + SIN_GUARDAR,
};
const AVISOS: Record<MotivoNube, string> = {
  borrado: "El anterior se había borrado.",
  otraCuenta: "El de la otra cuenta no cambió.",
  desconocido: "El anterior ya no estaba en la cuenta.",
};

function mensajeError(error: unknown): string {
  if (error instanceof api.ErrorApi && error.estado === 401) return "Inicia sesión en Mi cuenta para usar los planos del servidor.";
  return error instanceof Error ? error.message : "No se pudo hablar con el servidor.";
}

export function conectarNube(o: OpcionesNube): { olvidar: () => void; releer: () => void } {
  const guardar = document.getElementById("guardar-nube") as HTMLButtonElement;
  const abrir = document.getElementById("abrir-nube") as HTMLButtonElement;
  const dialogo = document.getElementById("dialogo-nube") as HTMLDialogElement;
  const lista = document.getElementById("nube-lista") as HTMLUListElement;
  const situacion = document.getElementById("nube-estado") as HTMLParagraphElement;

  // El plano del servidor que se está editando: «Guardar en mi cuenta» lo actualiza.
  // Se guarda junto al borrador para que una recarga no lo pierda y el siguiente
  // guardado no cree una copia nueva en la cuenta.
  let vinculo = leerVinculo(localStorage);
  // Si el navegador no pudo guardarlo, vale el de memoria; si no, el compartido, que otra pestaña pudo cambiar.
  let compartido = true;
  const recordar = (nuevo: VinculoNube) => {
    vinculo = nuevo;
    compartido = escribirVinculo(localStorage, nuevo);
  };
  const pestana = idPestana();

  async function abrirDocumento(id: string) {
    const { documento, contenido } = await api.leer("planos", id);
    // Se anota de qué cuenta es: si luego guarda otra en este navegador, no lo toca sin preguntar.
    const usuario = crypto.subtle ? await api.yo().catch(() => null) : null;
    const cuenta = usuario ? await sha256(usuario.usuario) : undefined;
    if (o.abrir(JSON.stringify(contenido), `Plano «${documento.nombre}» abierto desde tu cuenta.`)) {
      recordar({ id: documento.id, revision: documento.revision, ...(cuenta ? { cuenta } : {}) });
    }
  }

  guardar.addEventListener("click", async () => {
    guardar.disabled = true;
    try {
      // Si entretanto se abre otro plano, este guardado ya no cambia su vínculo.
      let propio = vinculo;
      const leer = () => propio = vinculo = compartido ? leerVinculo(localStorage) : vinculo;
      const documento = await guardarEnNube(leer, o.nombre(), o.contenido(), nuevo => {
        if (vinculo === propio) recordar(propio = nuevo);
      }, pestana, motivo => confirm(PREGUNTAS[motivo]));
      o.avisar(documento.comoNuevo
        ? `Se guardó como plano nuevo: «${documento.nombre}». ${AVISOS[documento.comoNuevo]}`
        : `Plano «${documento.nombre}» guardado en tu cuenta.`);
    } catch (error) {
      o.avisar(mensajeError(error), true);
    } finally {
      guardar.disabled = false;
    }
  });

  abrir.addEventListener("click", async () => {
    lista.replaceChildren();
    situacion.textContent = "Cargando tus planos…";
    dialogo.showModal();
    try {
      const documentos = await api.listar("planos");
      situacion.textContent = documentos.length ? "Elige un plano:" : "Todavía no hay planos guardados en tu cuenta.";
      for (const d of documentos) {
        const item = document.createElement("li");
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = `${d.nombre} · ${api.fechaCorta(d.actualizado)}`;
        b.addEventListener("click", async () => {
          dialogo.close();
          try {
            await abrirDocumento(d.id);
          } catch (error) {
            o.avisar(mensajeError(error), true);
          }
        });
        item.append(b);
        lista.append(item);
      }
    } catch (error) {
      situacion.textContent = mensajeError(error);
    }
  });

  // stage-plot.html?nube=<id> abre ese plano (enlace desde Mi cuenta).
  const pedido = new URLSearchParams(location.search).get("nube");
  if (pedido) {
    history.replaceState(null, "", location.pathname);
    abrirDocumento(pedido).catch(error => o.avisar(mensajeError(error), true));
  }

  return {
    olvidar: () => recordar({ id: null }),
    /** Relee el vínculo cuando otra pestaña lo cambió. */
    releer: () => { vinculo = leerVinculo(localStorage); compartido = true; },
  };
}
