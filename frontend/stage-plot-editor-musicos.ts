import { clavePerfiles, medidasPerfil, opcionesBanco } from "./stage-plot-banco-musicos.ts";
import { iniciarEstudio } from "./stage-plot-estudio.ts";
import { crearPerfil, instrumentos, leerPerfiles, nuevoPuesto, type PerfilMusico } from "./stage-plot-biblioteca-musicos.ts";
import { limitesMontaje, montajeMusico } from "./stage-plot-equipo.ts";
import { objetivoMicro } from "./stage-plot-interpretacion.ts";
import { admiteEnsayo, limitesInterpretacion, musicoVisible, posturaDeMusico, tipos, type Ajuste, type Elemento, type Interpretacion, type Tipo } from "./stage-plot-modelo.ts";

const CLAVE = clavePerfiles;
const campos = {
  torso: [["complexion","Complexión (%)"],["avance","Avance del torso (cm)"],["margen","Margen por lado (cm)"]],
  manos: [["X","Lateral (mm)"],["Y","Fondo (mm)"],["Z","Altura (mm)"]],
  dedos: [["0","Pulgar (mm)"],["1","Índice (mm)"],["2","Medio (mm)"],["3","Anular (mm)"],["4","Meñique (mm)"]],
  micro: [["distancia","Al frente (cm)"],["lateral","Lateral (cm)"],["altura","Altura relativa (cm)"]],
} as const;

export function iniciarPerfiles(app: {
  control: <T extends HTMLElement>(id: string) => T;
  actual: () => Elemento | undefined;
  avisar: (mensaje: string, error?: boolean) => void;
  insertar: (e: Elemento) => void;
  guardar: () => void;
}) {
  const { control, actual, avisar } = app;
  iniciarEstudio({ ...app, aplicar: ajustes => cambiar(a => Object.assign(a,ajustes)) });
  const selector = control<HTMLSelectElement>("perfil-musico"), instrumento = control<HTMLSelectElement>("instrumento-perfil");
  const nombre = control<HTMLInputElement>("nombre-perfil"), lado = control<HTMLSelectElement>("lado-mano");
  const ancla = control<HTMLSelectElement>("ancla-micro"), panel = control<HTMLDetailsElement>("panel-interpretacion");
  const laboratorio=document.createElement("a");
  laboratorio.textContent="Comparar micrófonos · graves";
  laboratorio.target="_blank";laboratorio.rel="noopener";
  laboratorio.hidden=true;
  control("controles-micro").after(laboratorio);
  let perfiles: PerfilMusico[] = [], disponible = true, ultimo = "";
  let versionLocal = "[]";
  try { versionLocal = localStorage.getItem(CLAVE) ?? "[]"; perfiles = leerPerfiles(versionLocal); }
  catch { disponible = false; }
  for (const tipo of instrumentos) instrumento.add(new Option(tipos[tipo].nombre,tipo));
  instrumento.value = "guitarraClasica";
  let elegido: () => PerfilMusico | undefined;
  function explicar() {
    const p = elegido(), tipo = instrumento.value as Tipo, postura = posturaDeMusico(tipo);
    control("borrar-perfil").hidden = !p || !perfiles.includes(p);
    control("ayuda-perfil").textContent = (postura === "ambas" ? "De pie o sentado" : postura === "pie" ? "De pie" : "Sentado")
      + (p && tipo !== p.instrumento ? " · Al cambiar de instrumento se restablecen las manos y el micrófono." : "")
      + (p ? " · "+medidasPerfil(p,tipo) : "")
      + (!disponible ? " · No se pudo leer la biblioteca local." : "");
  }
  function listar(indice = -1) {
    elegido = opcionesBanco(selector,perfiles,"Nuevo músico");
    selector.selectedIndex = indice+1;
    const perfil=elegido(); if (perfil) instrumento.value = perfil.instrumento;
    explicar();
  }
  listar();
  selector.onchange = () => { const perfil=elegido(); if (perfil) instrumento.value = perfil.instrumento; explicar(); };
  instrumento.onchange = explicar;
  control("agregar-perfil").onclick = () => app.insertar(nuevoPuesto(instrumento.value as Tipo,0,0,elegido()));
  function almacenar(lista: PerfilMusico[], indice: number, mensaje: string) {
    try {
      if (!disponible || (localStorage.getItem(CLAVE) ?? "[]") !== versionLocal)
        throw new Error("La biblioteca no está disponible o cambió en otra pestaña. Recarga antes de editarla.");
      const nueva = JSON.stringify(lista);
      localStorage.setItem(CLAVE,nueva);
      versionLocal = nueva;
      perfiles = lista;
      listar(indice);
      avisar(mensaje);
    } catch (error) { avisar(error instanceof Error ? error.message : "No se pudo guardar.",true); }
  }
  control("guardar-perfil").onclick = () => {
    const e = actual();
    if (!e) return;
    try {
      const perfil = crearPerfil(nombre.value,e);
      const i = perfiles.findIndex(p => p.nombre.toLowerCase() === perfil.nombre.toLowerCase());
      if (i >= 0 && !confirm("¿Reemplazar el perfil «" + perfiles[i].nombre + "»?")) return;
      const lista = perfiles.slice(), indice = i < 0 ? lista.length : i;
      lista[indice] = perfil;
      almacenar(lista,indice,"Perfil guardado en Biblioteca de músicos.");
    } catch (error) { avisar((error as Error).message,true); }
  };
  control("borrar-perfil").onclick = () => {
    const p = elegido();
    if (p && perfiles.includes(p) && confirm("¿Eliminar «" + p.nombre + "» de tu biblioteca? Los planos se conservarán."))
      almacenar(perfiles.filter(q => q !== p),-1,"Perfil eliminado.");
  };

  function cambiar(fn: (a: Interpretacion) => void) {
    const e = actual();
    if (!e || !musicoVisible(e)) return;
    const a = { ...e.musico?.interpretacion };
    fn(a);
    e.musico = { ...e.musico, interpretacion: Object.keys(a).length ? a : undefined };
    refrescar(e,true);
    app.guardar();
  }
  const entradas = new Map<HTMLInputElement,() => Ajuste>();
  for (const [grupo,lista] of Object.entries(campos)) {
    for (const [clave, titulo] of lista) {
      const id = () => ((grupo === "manos" || grupo === "dedos" ? lado.value : "")+clave) as Ajuste;
      const label = document.createElement("label"), input = document.createElement("input");
      label.className = "ms-ajuste";
      input.type = "number"; input.required = true;
      input.id = "musico-" + grupo + "-" + clave;
      const [min,max] = limitesInterpretacion[id()];
      input.min = String(min); input.max = String(max); input.step = "1";
      label.append(titulo,input);
      control("controles-" + grupo).append(label);
      entradas.set(input,id);
      input.onchange = () => {
        if (!input.validity.valid) {
          refrescar(actual(),true);
          avisar("Escribe un número entero entre " + min + " y " + max + ".",true);
          return;
        }
        cambiar(a => { a[id()] = input.valueAsNumber; });
      };
    }
  }
  lado.onchange = () => refrescar(actual(),true);
  ancla.onchange = () => cambiar(a => {
    if (ancla.value) a.micro = ancla.value as Interpretacion["micro"];
    else { delete a.micro; delete a.distancia; delete a.lateral; delete a.altura; }
  });
  control("restaurar-mano").onclick = () => cambiar(a => {
    for (const k of Object.keys(limitesInterpretacion) as Ajuste[]) if (k.startsWith(lado.value)) delete a[k];
  });
  control("restaurar-pose").onclick = () => cambiar(a => {
    for (const k of Object.keys(a) as (keyof Interpretacion)[]) delete a[k];
  });
  panel.ontoggle = () => medidas(actual());
  function medidas(e?: Elemento) {
    if (!e || !panel.open || panel.hidden || !musicoVisible(e)) return;
    const a = e.musico?.interpretacion ?? {}, margen = (a.margen ?? 0)/100;
    const { min, max } = limitesMontaje(e);
    const metros = (n: number) => n.toFixed(2).replace(".",",");
    control("area-puesto").textContent = "Puesto · " + metros(max[0]-min[0]+2*margen) + " × " + metros(max[1]-min[1]+2*margen) + " m";
    control("orientacion-puesto").textContent = "Giro " + e.giro + "° · 0° hacia el público";
    const m = montajeMusico(e,true,true);
    const z = m && a.micro ? objetivoMicro(m.juntas,a,m.instrumento).capsula[2] : m && e.tipo === "voz" ? m.juntas.boca[2] : undefined;
    control("altura-capsula").textContent = z === undefined ? "" : "Cápsula aprox. a " + metros(z) + " m sobre el puesto";
  }
  function refrescar(e: Elemento | undefined, visible: boolean) {
    panel.hidden = control("panel-guardar-perfil").hidden = !e || !musicoVisible(e,visible) || !posturaDeMusico(e.tipo);
    if (!e || panel.hidden) return;
    control("editar-gesto").hidden = !admiteEnsayo(e.tipo);
    laboratorio.hidden=e.tipo!=="guitarraClasica";
    if(!laboratorio.hidden){
      const a=e.musico?.interpretacion;
      const m=montajeMusico(e,true,true)?.juntas.guitarra;
      const escala=m?Math.hypot(...m.traste12.map((x,i)=>x-m.puente[i]))/.325:1;
      const query=new URLSearchParams({escala:escala.toFixed(3),clasica:a?.fase===undefined?"0":"1",
        distancia:String(a?.distancia??(a?.micro?10:25)),lateral:String(a?.lateral??0),altura:String(a?.altura??0)});
      laboratorio.href="./guitarra-acustica.html?"+query;
    }
    if (ultimo !== e.id) { nombre.value = ""; ultimo = e.id; }
    nombre.placeholder = e.etiqueta;
    const a = e.musico?.interpretacion ?? {};
    for (const [input,clave] of entradas) input.value = String(a[clave()] ?? (clave() === "distancia" ? 10 : 0));
    if (ancla.dataset.tipo !== e.tipo) {
      ancla.dataset.tipo = e.tipo;
      ancla.replaceChildren(new Option(e.tipo === "voz" ? "Atril automático" : "Sin guía",""), new Option("Boca","boca"));
      if (e.tipo === "guitarraClasica") ancla.append(new Option("Traste 12","traste12"), new Option("Roseta","roseta"), new Option("Puente","puente"));
      if (e.tipo !== "voz") ancla.append(new Option("Pecho","pecho"),new Option("Instrumento · entre manos","instrumento"));
    }
    ancla.value = a.micro ?? "";
    control("controles-micro").hidden = !a.micro;
    medidas(e);
  }
  return { refrescar, medidas };
}
