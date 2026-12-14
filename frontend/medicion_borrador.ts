// Borrador de la sesión de medición en este navegador (IndexedDB, porque el audio no cabe en
// localStorage). Así una recarga o un cierre no borra las tomas. Nada sale del equipo.

const ALMACEN = "borrador";
const CLAVE_SESION = "sesion";

let base: Promise<IDBDatabase> | undefined;

function abrir(): Promise<IDBDatabase> {
  base ??= new Promise((listo, falla) => {
    const pedido = indexedDB.open("msound-medicion", 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(ALMACEN);
    pedido.onsuccess = () => listo(pedido.result);
    pedido.onerror = () => falla(pedido.error);
  });
  base.catch(() => { base = undefined; }); // el siguiente guardado vuelve a intentarlo
  return base;
}

/**
 * Reserva el borrador para esta pestaña: dos a la vez se pisarían las tomas. Se cumple cuando queda
 * libre, así que espera si lo tiene otra pestaña o si la página anterior aún no termina de cerrarse.
 */
export function reservarBorrador(): Promise<void> {
  if (!navigator.locks) return Promise.resolve();
  return new Promise(listo => void navigator.locks.request("msound-medicion", () => {
    listo();
    return new Promise(() => {}); // se suelta al cerrar la pestaña
  }));
}

/** Las tomas usan su posición como clave; la sesión, un texto. `undefined` si no hay borrador. */
export async function leerBorrador<S, T>(): Promise<{ sesion: S; tomas: T[] } | undefined> {
  const almacen = (await abrir()).transaction(ALMACEN).objectStore(ALMACEN);
  return new Promise((listo, falla) => {
    const sesion = almacen.get(CLAVE_SESION), tomas = almacen.getAll(IDBKeyRange.bound(0, Infinity));
    almacen.transaction.oncomplete = () => listo(sesion.result ? { sesion: sesion.result, tomas: tomas.result } : undefined);
    almacen.transaction.onabort = () => falla(almacen.transaction.error);
  });
}

/** Guarda la sesión y las tomas dadas, [posición, toma]. Con `reemplazar`, borra antes lo que había. */
export async function escribirBorrador<T>(sesion: unknown, tomas: [number, T][], reemplazar: boolean): Promise<void> {
  // «strict»: la toma queda en el disco aunque el equipo se apague de golpe.
  const tx = (await abrir()).transaction(ALMACEN, "readwrite", { durability: "strict" });
  return new Promise((listo, falla) => {
    tx.oncomplete = () => listo();
    tx.onabort = () => falla(tx.error);
    const almacen = tx.objectStore(ALMACEN);
    if (reemplazar) almacen.clear();
    almacen.put(sesion, CLAVE_SESION);
    for (const [posicion, toma] of tomas) almacen.put(toma, posicion);
  });
}
