import {
  aparienciaCompleta, elementoNuevo, estaturaMinima, estaturaMaxima, leerPlano, planoNuevo, posturaDeMusico, tieneMusico, tipos,
  type Elemento, type Musico, type Tipo,
} from "./stage-plot-modelo.ts";

export const instrumentos = (Object.keys(tipos) as Tipo[]).filter(t => posturaDeMusico(t))
  .sort((a,b) => tipos[a].nombre.localeCompare(tipos[b].nombre, "es"));

export interface PerfilMusico {
  nombre: string;
  instrumento: Tipo;
  giro: number;
  musico: Musico;
  saxo?: Elemento["saxo"];
}

/** El perfil es independiente del puesto, de sus entradas y de sus coordenadas. */
export function crearPerfil(nombre: string, e: Elemento): PerfilMusico {
  if (!nombre.trim() || nombre.trim().length > 50 || !posturaDeMusico(e.tipo) || !tieneMusico(e))
    throw new Error("Selecciona un músico y escribe un nombre de hasta 50 caracteres.");
  const musico = structuredClone(e.musico ?? {});
  if (e.tipo === "saxofonista" && musico.estatura === undefined && e.alto >= estaturaMinima && e.alto <= estaturaMaxima)
    musico.estatura = e.alto;
  musico.visible = true;
  musico.apariencia = aparienciaCompleta(musico.apariencia);
  return { nombre: nombre.trim(), instrumento: e.tipo, giro: e.giro, musico, ...(e.saxo ? { saxo:e.saxo } : {}) };
}

/** Reutiliza el lector del proyecto para que una biblioteca dañada no evite abrir el plano. */
export function leerPerfiles(json: string): PerfilMusico[] {
  const lista: unknown = JSON.parse(json);
  if (!Array.isArray(lista)) throw new Error("Biblioteca de músicos no válida.");
  return lista.map(p => {
    if (typeof p?.nombre !== "string" || !instrumentos.includes(p.instrumento) || !p.musico)
      throw new Error("Perfil de músico no válido.");
    const base = elementoNuevo(p.instrumento,1,1);
    const plano = leerPlano(JSON.stringify({ ...planoNuevo(), elementos:[{ ...base, giro:p.giro, musico:p.musico, saxo:p.saxo }] }));
    return crearPerfil(p.nombre,plano.elementos[0]);
  });
}

export function nuevoPuesto(tipo: Tipo, x: number, y: number, perfil?: PerfilMusico) {
  const postura = posturaDeMusico(tipo);
  if (!postura) throw new Error("Este equipo no admite músico.");
  const e = elementoNuevo(tipo,x,y);
  e.musico = { visible:true };
  if (!perfil) return e;
  const m = structuredClone(perfil.musico);
  e.giro = perfil.giro;
  if (tipo === "saxofonista" && perfil.saxo) e.saxo = perfil.saxo;
  if (tipo !== perfil.instrumento) {
    if (postura !== "ambas") delete m.postura;
    else m.postura = m.postura ?? (posturaDeMusico(perfil.instrumento) === "sentado" ? "sentado" : "pie");
    // El nuevo agarre pertenece al instrumento. No trasladar digitaciones ni pies de micro.
    if (m.interpretacion) {
      const { complexion, avance, margen } = m.interpretacion;
      m.interpretacion = { complexion, avance, margen };
    }
  }
  e.musico = m;
  if (tipo === "saxofonista" && m.estatura) ajustarTallaSaxo(e,m.estatura);
  return e;
}

/** El saxofonista heredado guarda su talla en las dimensiones del conjunto. */
export function ajustarTallaSaxo(e: Elemento, altura: number) {
  const k = altura/e.alto;
  e.ancho *= k;
  e.fondo *= k;
  e.alto = altura;
}
