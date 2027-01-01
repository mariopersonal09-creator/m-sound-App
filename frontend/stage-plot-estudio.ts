import { dibujarDetalle } from "./stage-plot-3d.ts";
import { glActivo, liberarPose } from "./stage-plot-gl.ts";
import { montajeMusico, piezasLocales } from "./stage-plot-equipo.ts";
import { camaraDetalle, encuadresDetalle } from "./stage-plot-primer-plano.ts";
import { pedidoDeMusicos } from "./stage-plot-figura.ts";
import { cargarPersonas } from "./stage-plot-personas.ts";
import { admiteEnsayo, tiposReferencia, type Elemento, type Interpretacion, type TipoReferencia } from "./stage-plot-modelo.ts";
import { lecturaReferencia, puestoReferencia, referencias } from "./stage-plot-referencias.ts";

interface Puente {
  control: <T extends HTMLElement>(id: string) => T;
  actual: () => Elemento | undefined;
  insertar: (e: Elemento) => void;
  aplicar: (ajustes: Interpretacion) => void;
}

const rad = Math.PI/180;
const limitar = (x:number, min:number, max:number) => Math.max(min,Math.min(max,x));
const nota = "Medidas aproximadas de la pose. Arrastra para girar y usa la rueda para acercar.";

export function iniciarEstudio({ control, actual, insertar, aplicar }: Puente) {
  const dialogo = control<HTMLDialogElement>("estudio-musicos"), canvas = control<HTMLCanvasElement>("em-lienzo");
  const barra = control<HTMLInputElement>("em-fase"), play = control<HTMLButtonElement>("em-play");
  const usar = control<HTMLButtonElement>("em-usar"), estado = control("em-estado");
  const tipos = control("em-tipos"), vistas = control("em-vistas");
  let tipo: TipoReferencia = "guitarraClasica", editando: Elemento | undefined;
  let toma: ReturnType<typeof encuadresDetalle>["tomas"][number];
  let zoom = 1, cuadro = 0, reproduciendo = false, sentido = 1, anterior = 0;
  let revision = 0, angulo = "";
  // Un solo ángulo en memoria. Las imágenes se calculan desde las articulaciones
  // de cada pose, nunca se deforma una fotografía ni se acumulan mallas en la GPU.
  const fotogramas = new Map<number,{ imagen:HTMLCanvasElement; filas:[string,string][] }>();
  const posicion = control<HTMLSelectElement>("em-posicion"), dedo = control<HTMLSelectElement>("em-dedo");
  function ajustes(fase:number): Interpretacion {
    return tipo === "guitarraClasica" ? { fase, posicionTraste:+posicion.value, pulsacion:+dedo.value } : {fase};
  }
  function muestra(fase: number): Elemento {
    const base = editando ?? puestoReferencia(tipo,fase);
    return { ...base, musico:{ ...base.musico, interpretacion:{ ...base.musico?.interpretacion, ...ajustes(fase) } } };
  }
  function pausa() {
    reproduciendo = false;
    play.textContent = "Reproducir gesto";
    play.setAttribute("aria-pressed","false");
  }
  function pedir(limpiar = false) {
    if (limpiar) fotogramas.clear();
    if (!cuadro && dialogo.open) cuadro = requestAnimationFrame(dibujar);
  }
  function dibujar(ahora:number) {
    cuadro = 0;
    if (!dialogo.open) return;
    if (reproduciendo) {
      if (ahora-anterior < referencias[tipo].segundos*50) { pedir(); return; }
      anterior = ahora;
      if (+barra.value >= 100) sentido = -1;
      if (+barra.value <= 0) sentido = 1;
      barra.value = String(limitar(5*Math.round(+barra.value/5)+sentido*5,0,100));
    }
    const fase = +barra.value;
    control("em-valor").textContent = fase+" %";
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const factor = Math.min(devicePixelRatio || 1, Math.sqrt(490000/(w*h)));
    const ancho = Math.round(w*factor), alto = Math.round(h*factor);
    if (canvas.width !== ancho || canvas.height !== alto) {
      canvas.width = ancho; canvas.height = alto; fotogramas.clear();
    }
    let foto = fotogramas.get(fase);
    if (!foto) {
      const e = muestra(fase), piezas = piezasLocales(e);
      const imagen = document.createElement("canvas");
      imagen.width = ancho; imagen.height = alto;
      try {
        const ctx = imagen.getContext("2d")!;
        dibujarDetalle(ctx,camaraDetalle(toma,ancho,alto,zoom),piezas,e,ancho,alto);
        foto = { imagen, filas:lecturaReferencia(e).filas };
        if (fotogramas.size >= 22) fotogramas.delete(fotogramas.keys().next().value!);
        fotogramas.set(fase,foto);
      } finally { liberarPose(piezas); }
    }
    canvas.getContext("2d")!.drawImage(foto.imagen,0,0);
    control("em-medidas").replaceChildren(...foto.filas.flatMap(([k,v]) => {
      const dt = document.createElement("dt"), dd = document.createElement("dd");
      dt.textContent = k; dd.textContent = v; return [dt,dd];
    }));
    if (reproduciendo) pedir();
  }

  function botones() {
    for (const b of vistas.querySelectorAll("button")) b.setAttribute("aria-pressed",String(b.dataset.grados === angulo));
  }
  function enfocar(vista:string) {
    angulo = vista;
    const e = muestra(50), { tomas } = encuadresDetalle(e,true);
    toma = { ...tomas[0] }; zoom = 1;
    if (vista === "mastil") {
      const mano = montajeMusico(e,true,true)!.juntas.manos[0].filter(p=>p.yema&&!p.pulgar);
      const puntos = mano.map(p=>p.vertices.at(-1)!);
      toma.centro = [0,1,2].map(i=>puntos.reduce((a,v)=>a+v[i],0)/puntos.length) as typeof toma.centro;
      toma.radio = .148; toma.giro = 18*rad; toma.altura = 12*rad;
    } else if (vista === "detalle") {
      const { foco,radio } = lecturaReferencia(e);
      toma.centro = foco; toma.radio = radio;
      toma.giro = (tipo === "guitarraClasica" ? -26 : tipo === "trompeta" ? 60 : referencias[tipo].giro)*rad;
      toma.altura = (tipo === "bateria" ? 58 : 11)*rad;
    } else {
      toma.giro = (vista === "arriba" ? 0 : +vista)*rad;
      toma.altura = (vista === "arriba" ? 89 : tipo === "bateria" ? 23 : 6)*rad;
      if (tipo === "bateria") toma.radio *= 1.17;
      else if (vista === "arriba" || vista === "90") toma.radio *= 1.12;
      else if (tipo === "guitarraClasica") toma.radio *= 1.07;
    }
    botones(); pedir(true);
  }
  function seleccionar(t:TipoReferencia) {
    pausa(); tipo = t; sentido = 1;
    control("em-guitarra").hidden = control("em-mastil").hidden = t !== "guitarraClasica";
    vistas.querySelector("button[data-grados=detalle]")!.textContent = t === "guitarraClasica" ? "Mano derecha" : "Detalle";
    posicion.value = String(editando?.musico?.interpretacion?.posicionTraste ?? 5);
    dedo.value = String(editando?.musico?.interpretacion?.pulsacion ?? 1);
    const r = referencias[t], e = muestra(r.ajustes.fase!);
    barra.value = String(editando?.musico?.interpretacion?.fase ?? r.ajustes.fase);
    control("em-valor").textContent = barra.value+" %";
    control("em-talla").textContent = (tipo === "guitarraClasica" || tipo === "bateria" ? "Sentado" : "De pie")
      +"  ·  "+ (e.musico?.estatura ?? 1.75).toFixed(2).replace(".",",")+" m";
    control("em-nombre").textContent = editando?.etiqueta || r.nombre;
    control("em-pista").textContent = r.observar;
    control("em-gesto").textContent = r.gesto;
    control("em-primero").textContent = r.extremos[0];
    control("em-ultimo").textContent = r.extremos[1];
    for (const b of tipos.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.tipo === tipo));
    enfocar(String(r.giro));
  }
  for (const t of tiposReferencia) {
    const b = document.createElement("button");
    b.type = "button"; b.dataset.tipo = t; b.textContent = referencias[t].nombre;
    b.onclick = () => seleccionar(t); tipos.append(b);
  }
  for (const b of vistas.querySelectorAll("button")) b.onclick = () => enfocar(b.dataset.grados!);
  posicion.onchange = () => { pausa(); enfocar("mastil"); };
  dedo.onchange = () => { pausa(); barra.value = "0"; enfocar("detalle"); };
  barra.oninput = () => { pausa(); pedir(); };
  play.onclick = () => {
    if (reproduciendo) { pausa(); return; }
    reproduciendo = true; anterior = 0;
    play.textContent = "Pausar gesto"; play.setAttribute("aria-pressed","true"); pedir();
  };
  function mover(x:number,y:number,k=1) {
    toma.giro += x; toma.altura = limitar(toma.altura+y,-1.42,1.56);
    zoom = limitar(zoom*k,.55,4);
    angulo = ""; botones(); pedir(true);
  }
  canvas.onpointerdown = ev => canvas.setPointerCapture(ev.pointerId);
  canvas.onpointermove = ev => {
    if (canvas.hasPointerCapture(ev.pointerId)) mover(-ev.movementX*.01,ev.movementY*.01);
  };
  canvas.onwheel = ev => { ev.preventDefault(); mover(0,0,Math.exp(-ev.deltaY*.001)); };
  canvas.onkeydown = ev => {
    const teclas: Record<string,[number,number,number?]> = { ArrowLeft:[-.12,0], ArrowRight:[.12,0], ArrowUp:[0,.1], ArrowDown:[0,-.1], "+":[0,0,1.15], "-":[0,0,1/1.15] };
    if (Object.hasOwn(teclas,ev.key)) { ev.preventDefault(); mover(...teclas[ev.key]); }
  };
  const resize = new ResizeObserver(()=>pedir(true));
  dialogo.addEventListener("keydown",ev => ev.stopPropagation());
  dialogo.addEventListener("close",() => {
    // El evento de cierre puede llegar después de reabrir la ficha para editar.
    if (dialogo.open) return;
    ++revision; pausa(); resize.disconnect(); cancelAnimationFrame(cuadro); cuadro = 0;
    fotogramas.clear(); editando = undefined;
  });
  control("em-cerrar").onclick = () => dialogo.close();
  usar.onclick = () => {
    const e = editando;
    const fase = +barra.value;
    if (e && actual() !== e) { estado.textContent = "Cambió la selección. Cierra y vuelve a abrir el estudio."; return; }
    dialogo.close();
    if (e) aplicar(ajustes(fase));
    else insertar(muestra(fase));
  };
  async function abrir(e?: Elemento) {
    const sesion = ++revision;
    editando = e;
    tipos.hidden = !!e;
    usar.textContent = e ? "Aplicar postura" : "Agregar al plano";
    play.disabled = true;
    estado.textContent = "Preparando el modelo 3D…";
    control("em-medidas").replaceChildren();
    canvas.getContext("2d")!.clearRect(0,0,canvas.width,canvas.height);
    dialogo.showModal();
    seleccionar(e && admiteEnsayo(e.tipo) ? e.tipo : "guitarraClasica");
    resize.observe(canvas);
    const { grupos, laminas } = pedidoDeMusicos(e ? [muestra(+barra.value)] : tiposReferencia.map(t => puestoReferencia(t, 0)));
    const realista = glActivo() && await cargarPersonas(grupos, laminas).catch(()=>false);
    if (sesion !== revision || !dialogo.open) return;
    play.disabled = false;
    estado.textContent = realista ? nota : "Vista simplificada. Activa Realista en 3D para examinar el rostro y los dedos.";
    pedir(true);
  }
  control("abrir-referencias").onclick = () => void abrir();
  control("editar-gesto").onclick = () => { const e = actual(); if (e && admiteEnsayo(e.tipo)) void abrir(e); };
}
