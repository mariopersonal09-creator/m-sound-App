import { tieneSilueta } from "./stage-plot-ilustraciones.ts";
import { esFotoLocal, tipos, type Elemento, type Tipo } from "./stage-plot-modelo.ts";
import { referenciaDeEquipo } from "./stage-plot-backline.ts";

export interface CreditoFoto {
  archivo: string;
  titulo: string;
  autor: string;
  licencia: string;
  enlaceLicencia: string;
  fuente: string;
}

interface Foto extends CreditoFoto {
  imagen: HTMLImageElement;
}

const fotos = new Map<Tipo, Foto>();
const fotosPlanta = new Map<Tipo, Foto>();
const fotosModelo = new Map<string, Foto>();
const fotosPropias = new WeakMap<Elemento, Partial<Record<"foto" | "fotoPlanta", { datos: string; imagen: HTMLImageElement }>>>();
let carga: Promise<void> | undefined;
const ruta = "./fotos-equipo/";
const tinta = { audio: "#086391", backline: "#875315", montaje: "#2b714f", microfonia: "#087280", iluminacion: "#6549a0", efectos: "#a1401f" };

export function colorDePlano(tipo: Tipo, impreso: boolean) {
  return impreso ? tinta[tipos[tipo].grupo] : tipos[tipo].color;
}

export const orientables = new Set<Tipo>(["pa", "monitor", "led", "luz", "parLed", "beam", "wash", "blinder", "barraLed", "leko", "seguidor", "teclado", "pianoCola", "bateria"]);

export function cargarFotos(): Promise<void> {
  carga ??= (async () => {
    const paquete = document.getElementById("fotos-portatiles")?.textContent;
    const recursos = paquete ? JSON.parse(paquete) : undefined;
    const catalogo: Partial<Record<Tipo, CreditoFoto & { planta?: CreditoFoto; modelos?: Record<string, CreditoFoto> }>> =
      recursos?.catalogo ?? await (await fetch(ruta + "catalogo.json")).json();
    const pendientes = new Map<string, Promise<HTMLImageElement>>();
    async function cargar<T extends string>(clave: T, credito: CreditoFoto, destino: Map<T, Foto>) {
      if (!/^[a-z0-9-]+\.(webp|png|jpg)$/.test(credito.archivo)) return;
      let imagen = pendientes.get(credito.archivo);
      if (!imagen) {
        const recurso = new Image();
        // Las fotos del catálogo esperan: primero va lo que se ve en el escenario.
        recurso.fetchPriority = "low";
        recurso.src = recursos?.imagenes[credito.archivo] ?? ruta + credito.archivo;
        imagen = recurso.decode().then(() => recurso);
        pendientes.set(credito.archivo, imagen);
      }
      destino.set(clave, { ...credito, imagen: await imagen });
    }
    await Promise.allSettled(Object.entries(catalogo).flatMap(([tipo, credito]) => {
      if (!Object.hasOwn(tipos, tipo)) return [];
      return [cargar(tipo as Tipo, credito, fotos), ...(credito.planta ? [cargar(tipo as Tipo, credito.planta, fotosPlanta)] : []),
        ...Object.entries(credito.modelos ?? {}).map(([modelo, foto]) => cargar(modelo, foto, fotosModelo))];
    }));
  })().catch(() => { /* El plano sigue operativo con las huellas y los rótulos. */ });
  return carga;
}

export function fotoDeEquipo(elemento: Elemento, planta = false) {
  const propias = fotosPropias.get(elemento);
  if (planta && propias?.fotoPlanta && propias.fotoPlanta.datos === elemento.fotoPlanta) {
    return { imagen: propias.fotoPlanta.imagen, propia: true, planta: true };
  }
  if (propias?.foto && propias.foto.datos === elemento.foto) return { imagen: propias.foto.imagen, propia: true, planta: false };
  if (tieneSilueta(elemento)) return;
  const cenital = planta && !elemento.referencia ? fotosPlanta.get(elemento.tipo) : undefined;
  const modelo = referenciaDeEquipo(elemento)?.modelo;
  const foto = cenital || (modelo && fotosModelo.get(modelo)) || fotos.get(elemento.tipo);
  return foto ? { imagen: foto.imagen, propia: false, planta: Boolean(cenital), credito: foto } : undefined;
}

export function fotoEnVista(elemento: Elemento, planta = false) {
  const foto = fotoDeEquipo(elemento, planta);
  // La foto de biblioteca de la trompeta está acostada. El montaje la muestra de pie.
  return elemento.tipo === "trompeta" && !foto?.propia ? undefined : foto;
}

export async function cargarFotosPropias(elementos: Elemento[]) {
  await Promise.allSettled(elementos.flatMap(elemento => (["foto", "fotoPlanta"] as const).map(async campo => {
    const datos = elemento[campo];
    if (!esFotoLocal(datos) || fotosPropias.get(elemento)?.[campo]?.datos === datos) return;
    const imagen = new Image();
    imagen.src = datos;
    await imagen.decode();
    if (elemento[campo] === datos) fotosPropias.set(elemento, { ...fotosPropias.get(elemento), [campo]: { datos, imagen } });
  })));
}

export function creditosDeFotos(elementos: Elemento[], planta = false): CreditoFoto[] {
  const creditos = new Map<string, CreditoFoto>();
  for (const elemento of elementos) {
    const foto = fotoEnVista(elemento, planta);
    if (foto && "credito" in foto && foto.credito) creditos.set(foto.credito.fuente, foto.credito);
  }
  return [...creditos.values()];
}
