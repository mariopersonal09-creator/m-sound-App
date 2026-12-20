import { leerEnsayo, comparar, errores, fuerzas, type Ensayo } from "./banco3d-ensayo.ts";
import { enMovimiento, oslo, referencias, limitesMedidas, type Ajustes, type Medidas, type TipoDinamico } from "./stage-plot-dinamica.ts";
// Banco de pruebas 3D: la misma escena del Stage Plot con cámara exacta, vistas fijas y capas de depuración.
// La vista vive en el hash de la dirección (#az=43&el=22…), así que un enlace repite la misma imagen.
// window.banco expone una API para pruebas automáticas (cargar, vista, capas, informe, png).
import { dibujar3d } from "./stage-plot-3d.ts";
import type { Vector, Vista3d } from "./stage-plot-espacio.ts";
import { CLAVE_PLANO, leerPlano, planoDemostracion3d, type Plano } from "./stage-plot-modelo.ts";
import { analizarPlano, type Informe } from "./banco3d-analisis.ts";

type Capas = { rotulos: boolean; guias: boolean; haces: boolean; musicos: boolean; titulo: boolean; ejes: boolean; cajas: boolean; contactos: boolean; cruces: boolean };
interface Estado { fase:number; tempo:number; modo: Vista3d["modo"]; az: number; el: number; zoom: number; w: number; h: number; capas: Capas }

const CLAVE_BANCO = "msound:banco3d:plano";
const inicial: Estado = {
  fase:-1, tempo:100, modo: "perspectiva", az: 27, el: 33, zoom: 1, w: 1600, h: 960,
  capas: { rotulos: true, guias: true, haces: false, musicos: true, titulo: false, ejes: true, cajas: false, contactos: true, cruces: true },
};
/** Vistas fijas en grados: ángulo 0 = desde el público, positivo = cámara hacia la DER. del público. */
const vistas: Record<string, Partial<Omit<Estado, "capas">>> = {
  frente: { modo: "frente", az: 0, el: 0 },
  publico: { modo: "perspectiva", az: 0, el: 18 },
  "tres-cuartos-der": { modo: "perspectiva", az: 43, el: 22 },
  "tres-cuartos-izq": { modo: "perspectiva", az: -43, el: 22 },
  "lado-der": { modo: "perspectiva", az: 90, el: 12 },
  "lado-izq": { modo: "perspectiva", az: -90, el: 12 },
  arriba: { modo: "perspectiva", az: 0, el: 89 },
  fondo: { modo: "perspectiva", az: 180, el: 22 },
};
const nombresCapas: Record<keyof Capas, string> = {
  rotulos: "rot", guias: "rej", haces: "haz", musicos: "mus", titulo: "tit", ejes: "ejes", cajas: "cajas", contactos: "cont", cruces: "cruces",
};

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const lienzo = $<HTMLCanvasElement>("b-lienzo");
const estadoTexto = $("b-estado");
const informeCaja = $("b-informe");
const numero = (n: number, decimales = 2) => n.toLocaleString("es-CO", { maximumFractionDigits: decimales, minimumFractionDigits: 0 });
const limitar = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

let estado: Estado = structuredClone(inicial);
let plano: Plano | undefined;
let informe: Informe | undefined;
let informeDe = "";
let ajustes:Ajustes={};
const ensayos:Partial<Record<TipoDinamico,Ensayo>>={};
const activo=()=>Object.values(ensayos)[0];
const selectorCSV=$<HTMLInputElement>("b-ensayo");
function refrescarEnsayo(){
  informeDe="";
  pausa();
  mostrarMedidas();
  cambiar({fase:activo()?0:-1,tempo:activo()?.bpm??estado.tempo});
}
selectorCSV.addEventListener("change",async()=>{
  const tipo=tipoMedidas.value as TipoDinamico,archivo=selectorCSV.files?.[0];
  selectorCSV.value="";
  if(!archivo) return;
  try{
    if(archivo.size>3000000) throw Error("El archivo supera los 3 MB.");
    const ensayo=leerEnsayo(await archivo.text(),tipo);
    if(Object.values(ensayos).some(e=>e.tipo!==tipo && Math.abs(e.bpm-ensayo.bpm)>.01))
      throw Error("Usa el mismo tempo o quita los otros ensayos.");
    ensayos[tipo]=ensayo;
    tipoMedidas.value=tipo;
    refrescarEnsayo();
  }catch(error){
    $("b-datos").textContent=(error instanceof Error?error.message:String(error))+(ensayos[tipo]?" Sigue activo el ensayo anterior.":"");
  }
});
$("b-quitar").addEventListener("click",()=>{
  delete ensayos[tipoMedidas.value as TipoDinamico];
  refrescarEnsayo();
});
$("b-plantilla").addEventListener("click",()=>{
  const tipo=tipoMedidas.value;
  const campos=["tiempo_s","cadera_mm","caja_mm",tipo==="acordeon"?"fuelle_mm":"mastil_deg",...fuerzas];
  const enlace=document.createElement("a");
  enlace.download="ensayo-"+tipo+".csv";
  enlace.href=URL.createObjectURL(new Blob([campos.join(";")+"\r\n"],{type:"text/csv"}));
  enlace.click();
  setTimeout(()=>URL.revokeObjectURL(enlace.href),1000);
});
const tiposDinamicos=Object.keys(referencias) as TipoDinamico[];
const campos=Object.keys(limitesMedidas) as (keyof Medidas)[];
const tipoMedidas=$<HTMLSelectElement>("b-tipo");
const nombres={musico:"Músico (kg)",instrumento:"Instrumento (kg)",cadera:"Cadera lateral (mm)",caja:"Caja vertical (mm)",fuelle:"Fuelle (mm)"};
const origen={
  acordeon:"Un acordeonista de 1,88 m y 95 kg. El modelo conserva el acordeón de 4,6 kg en lugar del de 13 kg del estudio.",
  guitarra:"Media de 25 guitarristas de 1,755 m y 73,8 kg. La guitarra de 3,5 kg es una estimación.",
  bajo:"Media de 15 bajistas de 1,73 m y 76 kg. Bajo de 4,5 kg del modelo biomecánico publicado."
};
let revision=0;
function limpiarComparacion(){
  revision++;
  $("b-errores").replaceChildren();
}
$("b-evaluar").addEventListener("click",async()=>{
  const tipo=tipoMedidas.value as TipoDinamico;
  const ensayo=ensayos[tipo];
  if(!plano || !ensayo) return;
  pausa();
  const panel=$("b-errores");
  const turno=++revision;
  const elementos=plano.elementos.filter(e=>e.tipo===tipo && e.musico?.postura!=="sentado");
  const series=new Map<string,{nombre:string;filas:ReturnType<typeof comparar>[]}>();
  for(let i=0;i<16;i++){
    panel.textContent="Evaluando fase "+(i+1)+" de 16…";
    await new Promise<void>(resolver=>requestAnimationFrame(()=>resolver()));
    if(turno!==revision) return;
    const p=enMovimiento({...plano,elementos},i/16,ensayo.bpm,ajustes,ensayos);
    for(const f of analizarPlano(p,true).elementos){
      if(!f.equilibrio) continue;
      const serie=series.get(f.id)??{nombre:f.nombre,filas:[]};
      serie.filas.push(comparar(ensayo,i/16,f.equilibrio));
      series.set(f.id,serie);
    }
  }
  panel.textContent=series.size?"16 fases · error absoluto medio, sesgo y máximo en N":"El plano no tiene un músico visible de pie para este instrumento.";
  for(const serie of series.values()){
    const titulo=document.createElement("strong");
    titulo.textContent=serie.nombre;
    panel.append(document.createElement("br"),titulo);
    for(const r of errores(serie.filas)){
      const linea=document.createElement("div");
      linea.textContent=r.nombre+" · "+[r.absoluto,r.sesgo,r.maximo].map(v=>numero(v,2)).join(" / ");
      panel.append(linea);
    }
  }
});
function mostrarMedidas(){
  limpiarComparacion();
  const tipo=tipoMedidas.value as TipoDinamico;
  const ensayo=ensayos[tipo];
  $("b-quitar").hidden=!ensayo;
  $("b-evaluar").hidden=!ensayo || !fuerzas.some(k=>ensayo.datos[k]);
  $("b-datos").textContent=ensayo ? ensayo.n+" muestras · "+numero(ensayo.bpm)+" BPM. "+Object.keys(ensayo.datos).join(", ")+". Solo en esta sesión." : "Sin ensayo para este instrumento.";
  const caja=$("b-valores");
  caja.replaceChildren();
  if(tipo==="guitarra"){
    const fila=document.createElement("label"),check=document.createElement("input");
    fila.className="casilla";
    check.type="checkbox"; check.id="b-oslo";
    check.checked=!!ajustes.guitarra?.oslo;
    check.addEventListener("change",()=>{
      (ajustes.guitarra??={}).oslo=check.checked;
      pausa(); mostrarMedidas(); cambiar({});
    });
    fila.append(check," Referencia de guitarra de Oslo");
    const nota=document.createElement("p");
    nota.className="sub";
    nota.textContent="Una toma de 1.199 cuadros. El puente recorre 6,3 mm y el mástil baja 0,21° por mm de ascenso. El CSV tiene prioridad.";
    caja.append(fila,nota);
  }
  if(tipo==="acordeon" || tipo==="bajo"){
    const fila=document.createElement("label"),check=document.createElement("input");
    fila.className="casilla";
    check.type="checkbox"; check.id="b-postura-estudio";
    check.checked=!!ajustes[tipo]?.estudio;
    check.addEventListener("change",()=>{
      (ajustes[tipo]??={}).estudio=check.checked;
      pausa(); mostrarMedidas(); cambiar({});
    });
    fila.append(check,tipo==="acordeon"?" Explorar flexión de codos":" Probar mástil a 35°");
    const nota=document.createElement("p");
    nota.className="sub";
    nota.textContent=tipo==="acordeon"
      ? "Medved y colaboradores registraron el codo derecho por encima de 100° durante el 83 % de la toma y el izquierdo hasta 60° durante el 53 %. Esta prueba eleva la caja 3 cm y abre el fuelle 7,5 cm adicionales a 1,75 m. Son ajustes de prueba."
      : "Inclinación aproximada en la foto frontal del estudio de bajo, figura 4a. El movimiento del CSV se suma a esta postura.";
    caja.append(fila,nota);
    const centrar=document.createElement("input"), opcion=document.createElement("label");
    centrar.type="checkbox"; centrar.id="b-centrar";
    centrar.checked=!!ajustes[tipo]?.centrar;
    centrar.addEventListener("change",()=>{
      (ajustes[tipo]??={}).centrar=centrar.checked;
      pausa(); mostrarMedidas(); cambiar({});
    });
    opcion.className="casilla";
    opcion.append(centrar," Centrar la cadera entre los pies");
    const ayuda=document.createElement("p");
    ayuda.className="sub";
    const gesto=document.createElement("input"), etiqueta=document.createElement("label");
    etiqueta.className="casilla";
    gesto.type="checkbox"; gesto.id="b-expresivo";
    gesto.checked=centrar.checked && !!ajustes[tipo]?.expresivo;
    gesto.disabled=!centrar.checked || !!ensayo?.curvas.cadera_mm;
    gesto.addEventListener("change",()=>{
      (ajustes[tipo]??={}).expresivo=gesto.checked;
      pausa(); mostrarMedidas(); cambiar({});
    });
    etiqueta.append(gesto," Acentuar el apoyo derecho");
    ayuda.textContent=ensayo?.curvas.cadera_mm ? "El recorrido de cadera del CSV sustituye el gesto simulado."
      : gesto.checked ? "Parte del centro, alcanza la derecha en el tercer pulso y vuelve al centro. Ajusta el recorrido en Cadera lateral."
      : centrar.checked ? "Balanceo a ambos lados del centro." : "Postura original con apoyo derecho sostenido. Centra la cadera para activar el acento.";
    caja.append(opcion,etiqueta,ayuda);
  }
  $("b-origen").textContent=origen[tipo];
  for(const k of campos){
    if(k==="fuelle" && tipo!=="acordeon") continue;
    const fila=document.createElement("label"), input=document.createElement("input");
    fila.className="campo";
    const [min,max]=limitesMedidas[k];
    Object.assign(input,{type:"number",id:"b-kg-mm-"+k,min,max,step:"any",
      placeholder:String(tipo==="guitarra" && ajustes.guitarra?.oslo && k==="caja"?oslo.recorrido:referencias[tipo][k]),value:ajustes[tipo]?.[k]??""});
    if(ensayo && (k==="cadera"||k==="caja"||k==="fuelle") && ensayo.curvas[(k+"_mm") as keyof Ensayo["curvas"]]){
      input.disabled=true;
      input.value="";
      input.placeholder="CSV";
    }
    input.addEventListener("change",()=>{
      if(!input.reportValidity()) return;
      const valores=ajustes[tipo]??={};
      if(input.value==="") delete valores[k];
      else valores[k]=input.valueAsNumber;
      limpiarComparacion(); pausa(); cambiar({});
    });
    fila.append(nombres[k],input);
    caja.append(fila);
  }
}
tipoMedidas.addEventListener("change",mostrarMedidas);
$("b-restaurar").addEventListener("click",()=>{
  const tipo=tipoMedidas.value as TipoDinamico;
  if(tipo==="guitarra") delete ajustes[tipo];
  else ajustes[tipo]={centrar:true,expresivo:true};
  pausa(); mostrarMedidas(); cambiar({});
});

// ─── Estado en la dirección ───────────────────────────────────────────

function leerHash(): Estado {
  const p = new URLSearchParams(location.hash.slice(1));
  const n = (clave: string, defecto: number) => { const v = Number(p.get(clave)); return p.has(clave) && Number.isFinite(v) ? v : defecto; };
  ajustes={};
  for(const tipo of tiposDinamicos) for(const k of campos){
    const clave=tipo+"-"+k;
    if(!p.get(clave)) continue;
    const [min,max]=limitesMedidas[k];
    (ajustes[tipo]??={})[k]=limitar(n(clave,referencias[tipo][k]),min,max);
  }
  for(const tipo of ["acordeon","bajo"] as const){
    const centro=p.get(tipo+"-centrar");
    const a=ajustes[tipo]??={};
    a.centrar=centro!=="0";
    a.expresivo=p.has(tipo+"-expresivo") ? p.get(tipo+"-expresivo")==="1" : centro===null;
    if(p.get(tipo+"-estudio")==="1") (ajustes[tipo]??={}).estudio=true;
  }
  if(p.get("oslo")==="1") (ajustes.guitarra??={}).oslo=true;
  mostrarMedidas();
  const capas = { ...inicial.capas };
  if (p.has("capas")) {
    const activas = new Set((p.get("capas") ?? "").split(","));
    for (const clave of Object.keys(capas) as (keyof Capas)[]) capas[clave] = activas.has(nombresCapas[clave]);
  }
  return {
    fase:limitar(n("fase",-1),-1,100), tempo:limitar(n("tempo",100),60,140),
    modo: p.get("modo") === "frente" ? "frente" : "perspectiva",
    az: n("az", inicial.az), el: limitar(n("el", inicial.el), 0, 89.9), zoom: limitar(n("zoom", inicial.zoom), 0.2, 4),
    w: limitar(Math.round(n("w", inicial.w)), 320, 4000), h: limitar(Math.round(n("h", inicial.h)), 240, 4000), capas,
  };
}

function escribirHash() {
  const capas = (Object.keys(estado.capas) as (keyof Capas)[]).filter(c => estado.capas[c]).map(c => nombresCapas[c]).join(",");
  const p = new URLSearchParams({ modo: estado.modo, az: String(estado.az), el: String(estado.el), zoom: String(estado.zoom), w: String(estado.w), h: String(estado.h), capas });
  for(const tipo of ["acordeon","bajo"] as const){
    p.set(tipo+"-centrar",ajustes[tipo]?.centrar?"1":"0");
    p.set(tipo+"-expresivo",ajustes[tipo]?.expresivo?"1":"0");
    if(ajustes[tipo]?.estudio) p.set(tipo+"-estudio","1");
  }
  if(ajustes.guitarra?.oslo) p.set("oslo","1");
  if(estado.fase>=0) p.set("fase",String(estado.fase));
  if(estado.tempo!==100) p.set("tempo",String(estado.tempo));
  for(const tipo of tiposDinamicos) for(const k of campos){
    const valor=ajustes[tipo]?.[k];
    if(valor!==undefined) p.set(tipo+"-"+k,String(valor));
  }
  history.replaceState(null, "", "#" + p.toString());
}

// ─── Controles ────────────────────────────────────────────────────────

const control = {
  modo: $<HTMLSelectElement>("b-modo"), az: $<HTMLInputElement>("b-az"), el: $<HTMLInputElement>("b-el"), zoom: $<HTMLInputElement>("b-zoom"),
  w: $<HTMLInputElement>("b-ancho"), h: $<HTMLInputElement>("b-alto"),
};
const casillas: Record<keyof Capas, HTMLInputElement> = {
  rotulos: $("b-rotulos"), guias: $("b-guias"), haces: $("b-haces"), musicos: $("b-musicos"), titulo: $("b-titulo"),
  ejes: $("b-ejes"), cajas: $("b-cajas"), contactos: $("b-contactos"), cruces: $("b-cruces"),
};

const fase=$<HTMLInputElement>("b-fase"), tempo=$<HTMLInputElement>("b-tempo");
const tocar=$<HTMLButtonElement>("b-tocar");
let cuadro=0;
function pausa(){
  cancelAnimationFrame(cuadro);
  cuadro=0;
  tocar.textContent="Reproducir";
}
tocar.addEventListener("click",()=>{
  if(cuadro){ pausa(); escribirHash(); return; }
  let anterior=performance.now(), porcentaje=Math.max(0,estado.fase);
  tocar.textContent="Pausar";
  function avanzar(ahora:number){
    porcentaje=(porcentaje+Math.max(0,ahora-anterior)*estado.tempo/2400)%100;
    anterior=ahora;
    const valor=Math.floor(porcentaje);
    if(valor!==estado.fase){
      estado.fase=valor;
      mostrarControles();
      dibujar();
    }
    cuadro=requestAnimationFrame(avanzar);
  }
  cuadro=requestAnimationFrame(avanzar);
});
fase.addEventListener("input",()=>{ pausa(); cambiar({fase:Number(fase.value)}); });
tempo.addEventListener("input",()=>cambiar({tempo:Number(tempo.value)}));
$("b-reposo").addEventListener("click",()=>{ pausa(); cambiar({fase:-1}); });
function mostrarControles() {
  if(!estado.capas.musicos) pausa();
  tocar.disabled=fase.disabled=tempo.disabled=!estado.capas.musicos;
  if(activo()) tempo.disabled=true;
  fase.value=String(Math.max(0,estado.fase));
  tempo.value=String(estado.tempo);
  $("b-fase-v").textContent=estado.fase<0 ? "Reposo" : estado.fase+" %";
  $("b-tempo-v").textContent=estado.tempo+" BPM";
  control.modo.value = estado.modo;
  control.az.value = String(estado.az); control.el.value = String(estado.el); control.zoom.value = String(estado.zoom);
  control.w.value = String(estado.w); control.h.value = String(estado.h);
  $("b-az-v").textContent = `${numero(estado.az, 1)}°`;
  $("b-el-v").textContent = `${numero(estado.el, 1)}°`;
  $("b-zoom-v").textContent = `× ${numero(estado.zoom)}`;
  const perspectiva = estado.modo === "perspectiva";
  control.az.disabled = control.el.disabled = !perspectiva;
  for (const clave of Object.keys(casillas) as (keyof Capas)[]) casillas[clave].checked = estado.capas[clave];
  for (const boton of document.querySelectorAll<HTMLButtonElement>("[data-vista]")) {
    const v = vistas[boton.dataset.vista!];
    const igual = v.modo === estado.modo && (estado.modo === "frente" || (v.az === estado.az && v.el === estado.el));
    boton.setAttribute("aria-pressed", String(igual));
  }
}

type Cambio = Partial<Omit<Estado, "capas">> & { capas?: Partial<Capas> };
function cambiar(parcial: Cambio) {
  estado = { ...estado, ...parcial, capas: { ...estado.capas, ...(parcial.capas ?? {}) } };
  estado.el = limitar(estado.el, 0, 89.9);
  estado.zoom = limitar(estado.zoom, 0.2, 4);
  estado.w = limitar(Math.round(estado.w), 320, 4000);
  estado.h = limitar(Math.round(estado.h), 240, 4000);
  escribirHash();
  mostrarControles();
  dibujar();
}

control.modo.addEventListener("change", () => cambiar({ modo: control.modo.value === "frente" ? "frente" : "perspectiva" }));
control.az.addEventListener("input", () => cambiar({ az: Number(control.az.value) }));
control.el.addEventListener("input", () => cambiar({ el: Number(control.el.value) }));
control.zoom.addEventListener("input", () => cambiar({ zoom: Number(control.zoom.value) }));
control.w.addEventListener("change", () => cambiar({ w: Number(control.w.value) }));
control.h.addEventListener("change", () => cambiar({ h: Number(control.h.value) }));
for (const clave of Object.keys(casillas) as (keyof Capas)[]) casillas[clave].addEventListener("change", () => cambiar({ capas: { [clave]: casillas[clave].checked } }));
for (const boton of document.querySelectorAll<HTMLButtonElement>("[data-vista]")) boton.addEventListener("click", () => cambiar({ ...vistas[boton.dataset.vista!], zoom: 1 }));
window.addEventListener("hashchange", () => { pausa(); estado = leerHash(); estado.tempo=activo()?.bpm??estado.tempo; mostrarControles(); dibujar(); });

// ─── Plano ────────────────────────────────────────────────────────────

/**
 * Carga un plano. La capa Músicos toma el interruptor general del propio plano, para que el banco revise
 * la misma geometría que muestra el editor. Solo al arrancar con un enlace que ya fija las capas se respeta el enlace.
 */
function usarPlano(nuevo: Plano, origen: string, respetarEnlace = false) {
  pausa();
  limpiarComparacion();
  plano = nuevo;
  informeDe = "";
  try { sessionStorage.setItem(CLAVE_BANCO, JSON.stringify(nuevo)); } catch { /* Sin almacenamiento la vista sigue funcionando. */ }
  const ocultos = nuevo.mostrarMusicos === false;
  estadoTexto.textContent = `${origen}: «${nuevo.nombre}», ${nuevo.elementos.length} elementos, ${numero(nuevo.ancho)} × ${numero(nuevo.fondo)} m${ocultos ? ", músicos ocultos en el plano" : ""}.`;
  if (!respetarEnlace && estado.capas.musicos !== !ocultos) {
    cambiar({ capas: { musicos: !ocultos } });
    return;
  }
  dibujar();
}

function cargarTexto(texto: string, origen: string, respetarEnlace = false) {
  try { usarPlano(leerPlano(texto), origen, respetarEnlace); }
  catch (error) { estadoTexto.textContent = `No se pudo abrir: ${error instanceof Error ? error.message : String(error)}`; }
}

$<HTMLInputElement>("b-abrir").addEventListener("change", async evento => {
  const archivo = (evento.target as HTMLInputElement).files?.[0];
  if (archivo) cargarTexto(await archivo.text(), archivo.name);
});
$("b-borrador").addEventListener("click", () => {
  const texto = localStorage.getItem(CLAVE_PLANO);
  if (texto) cargarTexto(texto, "Borrador del Stage Plot");
  else estadoTexto.textContent = "No hay borrador del Stage Plot en este navegador.";
});
$("b-ejemplo").addEventListener("click", () => usarPlano(planoDemostracion3d(), "Ejemplo"));

// ─── Dibujo ───────────────────────────────────────────────────────────

function vista3d(): Vista3d {
  return { modo: estado.modo, azimut: estado.az * Math.PI / 180, elevacion: estado.el * Math.PI / 180, zoom: estado.zoom };
}

function actualizarInforme(plano:Plano) {
  const clave = `${JSON.stringify(plano)}|${JSON.stringify(ajustes)}|${estado.fase}|${estado.tempo}|${estado.capas.musicos}`;
  if (clave === informeDe && informe) return;
  informe = analizarPlano(plano, estado.capas.musicos);
  informeDe = clave;
  pintarInforme(informe);
}

function dibujar() {
  if (!plano) return;
  const vista=!estado.capas.musicos ? plano : enMovimiento(plano,Math.max(0,estado.fase)/100,estado.tempo,ajustes,estado.fase<0?{}:ensayos);
  actualizarInforme(vista);
  const { w, h, capas } = estado;
  if (lienzo.width !== w) lienzo.width = w;
  if (lienzo.height !== h) lienzo.height = h;
  lienzo.style.aspectRatio = `${w} / ${h}`;
  const ctx = lienzo.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const escena = dibujar3d(ctx, vista, vista3d(), {
    ancho: w, alto: h, etiquetas: capas.rotulos, guias: capas.guias, haces: capas.haces, fotos: false, musicos: capas.musicos,
    titulo: capas.titulo ? plano.nombre : undefined, documento: false,
  });
  if (informe) depurar(ctx, escena.camara.proyectar, informe);
  document.body.dataset.listo = String(Date.now());
}

type Proyectar = (p: Vector) => Vector | null;

function etiqueta(ctx: CanvasRenderingContext2D, x: number, y: number, texto: string, color: string) {
  ctx.font = "600 13px 'DM Sans', 'Segoe UI', system-ui, sans-serif";
  const ancho = ctx.measureText(texto).width + 10;
  ctx.fillStyle = "rgba(18, 18, 18, 0.86)";
  ctx.fillRect(x, y - 16, ancho, 20);
  ctx.strokeStyle = color; ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y - 15.5, ancho - 1, 19);
  ctx.fillStyle = color;
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.fillText(texto, x + 5, y - 1);
}

function linea(ctx: CanvasRenderingContext2D, proyectar: Proyectar, a: Vector, b: Vector) {
  const pa = proyectar(a), pb = proyectar(b);
  if (!pa || !pb) return;
  ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
}

function marca(ctx: CanvasRenderingContext2D, proyectar: Proyectar, p: Vector, radio: number, color: string, relleno = false) {
  const q = proyectar(p);
  if (!q) return undefined;
  ctx.beginPath(); ctx.arc(q[0], q[1], radio, 0, Math.PI * 2);
  if (relleno) { ctx.fillStyle = color; ctx.fill(); }
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
  return q;
}

function depurar(ctx: CanvasRenderingContext2D, proyectar: Proyectar, r: Informe) {
  const { capas } = estado;
  ctx.save();
  if (capas.ejes) {
    ctx.lineWidth = 3;
    for (const [fin, color, texto] of [[[1, 0, 0], "#ff6b6b", "X → DER."], [[0, 1, 0], "#5be08a", "Y → FONDO"], [[0, 0, 1], "#6aa8ff", "Z ↑"]] as [Vector, string, string][]) {
      ctx.strokeStyle = color;
      linea(ctx, proyectar, [0, 0, 0], fin);
      const q = proyectar(fin);
      if (q) etiqueta(ctx, q[0] + 4, q[1] - 2, texto, color);
    }
    const o = proyectar([0, 0, 0]);
    if (o) etiqueta(ctx, o[0] - 40, o[1] + 22, "0, 0, 0", "#f8f7f4");
  }
  if (capas.cajas) {
    ctx.setLineDash([6, 4]);
    for (const f of r.elementos) {
      const color = f.musico ? "#ffb347" : "#58d6ff";
      ctx.strokeStyle = color; ctx.lineWidth = 1.5;
      const e = f.esquinas;
      for (let i = 0; i < 4; i++) {
        linea(ctx, proyectar, e[i], e[(i + 1) % 4]);
        linea(ctx, proyectar, e[i + 4], e[(i + 1) % 4 + 4]);
        linea(ctx, proyectar, e[i], e[i + 4]);
      }
      const arriba = proyectar(e[6]);
      if (arriba) etiqueta(ctx, arriba[0] + 4, arriba[1] - 4, `${f.nombre} · ${f.medidas.map(m => numero(m)).join(" × ")} m`, color);
    }
    ctx.setLineDash([]);
  }
  if(capas.contactos) for(const f of r.elementos){
    const b=f.equilibrio;
    if(!b) continue;
    ctx.save();
    ctx.strokeStyle=b.margen>=0 ? "#8ad9ff" : "#ff8a80";
    ctx.setLineDash([4,4]);
    linea(ctx,proyectar,b.centroConjunto,b.suelo);
    ctx.setLineDash([]);
    marca(ctx,proyectar,b.suelo,6,ctx.strokeStyle);
    marca(ctx,proyectar,b.centroConjunto,4,ctx.strokeStyle,true);
    marca(ctx,proyectar,b.centroInstrumento,5,"#ffd27a",true);
    ctx.restore();
  }
  if (capas.contactos) for (const c of r.contactos) {
    if (c.yema) { marca(ctx, proyectar, c.desde, 3, c.distancia <= .001 ? "#7fe0a0" : "#ff8a80", true); continue; }
    if (c.que === "boquilla") { marca(ctx, proyectar, c.desde, 6, "#ff6bd5", true); continue; }
    ctx.strokeStyle = "#ffe066"; ctx.lineWidth = 2;
    linea(ctx, proyectar, c.desde, c.hasta);
    marca(ctx, proyectar, c.desde, 6, "#58d6ff", true);
    const q = marca(ctx, proyectar, c.hasta, 5, "#ffe066");
    if (q) etiqueta(ctx, q[0] + 8, q[1] - 6, `${numero(c.distancia * 100, 1)} cm`, c.distancia <= 0.03 ? "#7fe0a0" : "#ff8a80");
  }
  if (capas.cruces) {
    const todos = [...r.cruces.map(c => ({ ...c, color: "#ff5f5f" })), ...r.internos.map(c => ({ ...c, color: "#ffb347" }))];
    todos.forEach((c, i) => {
      const q = marca(ctx, proyectar, c.lugar, 13, c.color);
      if (q) etiqueta(ctx, q[0] + 16, q[1] + 4, `${i + 1}`, c.color);
    });
    for (const a of r.avisos) {
      const q = marca(ctx, proyectar, a.lugar, 10, "#ffd27a");
      if (q) etiqueta(ctx, q[0] + 14, q[1] + 4, a.texto, "#ffd27a");
    }
  }
  ctx.restore();
}

function pintarInforme(r: Informe) {
  const filas = r.elementos.map(f => `<tr><td>${escapar(f.nombre)}</td><td>${f.tipo}</td><td>${f.posicion.map(v => numero(v)).join(" ; ")}</td><td>${numero(f.giro, 1)}°</td><td>${f.medidas.map(m => numero(m)).join(" × ")}</td><td>${f.piezas}</td></tr>`).join("");
  const todos = [...r.cruces, ...r.internos];
  const cruces = todos.length
    ? `<ul>${todos.map((c, i) => `<li class="${c.interno ? "ojo" : "mal"}"><b>${i + 1}.</b> ${escapar(c.nombreA)} ↔ ${escapar(c.nombreB)}: ${c.piezas} ${c.piezas === 1 ? "pieza se cruza" : "piezas se cruzan"}${c.interno ? " (dentro del músico: revisar si es un contacto buscado)" : ""}</li>`).join("")}</ul>`
    : `<p class="bien">Ninguna pieza atraviesa a otra (holgura de 3 mm).</p>`;
  const contactos = r.contactos.filter(c => c.que !== "boquilla");
  const cargas=r.elementos.flatMap(f=>{
    const b=f.equilibrio;
    if(!b) return [];
    const angulos=b.flexionCodos ? "<br>Codos izq. / der. "+b.flexionCodos.map(a=>numero(a,1)+"°").join(" / "):"";
    const comparacion=f.tipo==="acordeon" && ajustes.acordeon?.estudio && b.flexionCodos
      ? "<br>Izq. "+(b.flexionCodos[0]<=60?"≤ 60°":"&gt; 60°")+" · Der. "+(b.flexionCodos[1]>100?"&gt; 100°":"≤ 100°"):"";
    const mastil=b.inclinacionMastil===undefined ? "" : "<br>Mástil frontal "+numero(b.inclinacionMastil,1)+"°";
    const tensiones=b.tiras.map((t,i)=>b.tiras.length===1
      ? `Cuerno ${numero(t.inicio,1)} N · Culata ${numero(t.fin,1)} N`
      : `${i===0?"Der.":"Izq."} ${numero(t.inicio,1)} N`).join("<br>");
    const hombros=b.tiras.map((t,i)=>`${b.tiras.length===1||i===1?"Izq.":"Der."} ${numero(t.vertical,1)} N`);
    if(b.tiras.length===2) hombros.push(`Brazo izq. ${numero(b.apoyoBajos,1)} N`);
    const izq=Math.round(b.pieIzquierdo*1000)/10;
    const pies=b.pieIzquierdo>=0 && b.pieIzquierdo<=1 ? `${numero(izq,1)} % / ${numero(100-izq,1)} %<br>${numero(b.reaccion*b.pieIzquierdo,1)} N / ${numero(b.reaccion*(1-b.pieIzquierdo),1)} N` : "Fuera del eje de los pies";
    return [`<tr><td>${escapar(f.nombre)}<br>${numero(b.kg,1)} kg<br>Músico ${numero(b.masaMusico,1)} kg${angulos}${comparacion}${mastil}</td><td>${tensiones}</td><td>${hombros.join("<br>")}</td><td>${pies}</td><td class="${b.margen>=0?"bien":"mal"}">${numero(100*b.margen,1)} cm</td></tr>`];
  });
  const reparto=r.elementos.flatMap(f=>{
    const b=f.equilibrio;
    if(!b || (f.tipo!=="acordeon" && f.tipo!=="bajo")) return [];
    const columnas=[b.derechaPostura,b.derechaEstatica,1-b.pieIzquierdo];
    return ["<tr><td>"+escapar(f.nombre)+"</td>"+columnas.map(x=>"<td>"+numero(100*x,2)+" %</td>").join("")+"</tr>"];
  });
  const desglose=reparto.length ? `<h3>Carga estimada sobre el pie derecho</h3>
    <p class="sub">En la misma pose, cada columna añade un efecto. La primera usa la cintura como centro corporal. Compara el centro y el acento derecho en Medidas por instrumento.</p>
    <table><thead><tr><th>Músico</th><th>Solo postura</th><th>Con instrumento</th><th>Con aceleración</th></tr></thead><tbody>${reparto.join("")}</tbody></table>` : "";
  const diferencias=r.elementos.flatMap(f=>{
    const ensayo=ensayos[f.tipo as TipoDinamico];
    if(!ensayo || !f.equilibrio || estado.fase<0) return [];
    return comparar(ensayo,estado.fase/100,f.equilibrio).map(c=>
      `<tr><td>${escapar(f.nombre)}</td><td>${c.nombre}</td><td>${numero(c.dato,2)}</td><td>${numero(c.modelo,2)}</td><td>${numero(c.error,2)}</td></tr>`);
  });
  const contraste=diferencias.length ? `<h3>Fuerzas del ensayo · N</h3>
    <p class="sub">Lectura interpolada a la fase actual. La diferencia es el modelo menos el valor del CSV.</p>
    <table><thead><tr><th>Músico</th><th>Canal</th><th>CSV</th><th>Modelo</th><th>Diferencia</th></tr></thead><tbody>${diferencias.join("")}</tbody></table>` : "";
  const balance=cargas.length ? `<h3>Equilibrio estimado</h3>
    <p class="sub">Modelo ${estado.fase<0?"estático":"dinámico · "+estado.tempo+" BPM · "+estado.fase+" % del ciclo"} frontal con masas de referencia o ingresadas. Las fuerzas y los recorridos predeterminados son estimaciones. Los ángulos de codo se miden desde la extensión del brazo. La tensión sigue la dirección de la cinta y la carga vertical indica cuánto peso sostiene cada apoyo.</p>
    <table><thead><tr><th>Instrumento</th><th>Tensión</th><th>Carga vertical</th><th>Pies izq. / der.</th><th>Margen</th></tr></thead><tbody>${cargas.join("")}</tbody></table>
    <p class="sub">El punto dorado marca el centro de masa del instrumento. La línea punteada ${estado.fase<0?"proyecta el centro conjunto al piso":"une el centro conjunto con el centro de presión estimado en el piso"}. El margen mide la distancia al borde de apoyo de las suelas.</p>${desglose}${contraste}` : "";
  const tablaContactos = contactos.length
    ? `<table><thead><tr><th>Músico</th><th>Punto</th><th>Distancia</th></tr></thead><tbody>${contactos.map(c => `<tr><td>${escapar(c.nombre)}</td><td>${c.que}</td><td class="${c.distancia <= (c.yema ? .001 : .03) ? "bien" : "mal"}">${numero(c.distancia * 1000, 1)} mm</td></tr>`).join("")}</tbody></table>`
    : `<p class="sub">No hay músicos con puntos de contacto expuestos.</p>`;
  const avisos = r.avisos.length ? `<ul>${r.avisos.map(a => `<li class="ojo">${escapar(a.nombre)}: ${a.texto}</li>`).join("")}</ul>` : `<p class="bien">Nada bajo el piso ni fuera de la tarima.</p>`;
  informeCaja.innerHTML = `
    <h3>Cruces</h3>${cruces}
    ${balance}
    <h3>Contactos de manos</h3><p class="sub">Tolerancia de 1 mm para las yemas, incluidos los apoyos de pulgar en el mástil y los bordes del acordeón. La referencia general de cada mano admite 30 mm. La cuerda 1 es la más aguda. Los botones se cuentan desde arriba.</p>${tablaContactos}
    <h3>Piso y tarima</h3>${avisos}
    <h3>Elementos</h3>
    <table><thead><tr><th>Nombre</th><th>Tipo</th><th>x ; y ; z (m)</th><th>Giro</th><th>Medidas reales (m)</th><th>Piezas</th></tr></thead><tbody>${filas}</tbody></table>`;
}

function escapar(texto: string) {
  return texto.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

// ─── Exportar ─────────────────────────────────────────────────────────

$("b-png").addEventListener("click", () => {
  lienzo.toBlob(blob => {
    if (!blob) return;
    const enlace = document.createElement("a");
    enlace.href = URL.createObjectURL(blob);
    enlace.download = `${plano?.nombre ?? "plano"} - banco 3D.png`;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  }, "image/png");
});
$("b-enlace").addEventListener("click", async () => {
  pausa(); escribirHash();
  try { await navigator.clipboard.writeText(location.href); estadoTexto.textContent = activo() ? "Enlace copiado. Para reproducir las mediciones, carga también el CSV en el destino." : "Enlace de la vista copiado."; }
  catch { estadoTexto.textContent = `Copia este enlace: ${location.href}`; }
});

// ─── API para pruebas automáticas ─────────────────────────────────────

declare global {
  interface Window {
    banco: {
      cargar: (plano: string | Plano) => number;
      vista: (v: Partial<Pick<Estado, "modo" | "az" | "el" | "zoom" | "w" | "h">> | string) => Estado;
      capas: (c: Partial<Capas>) => Capas;
      informe: () => Informe | undefined;
      png: () => string;
    };
  }
}

window.banco = {
  cargar(fuente) {
    const nuevo = typeof fuente === "string" ? leerPlano(fuente) : leerPlano(JSON.stringify(fuente));
    usarPlano(nuevo, "API");
    return nuevo.elementos.length;
  },
  vista(v) {
    cambiar(typeof v === "string" ? { ...vistas[v], zoom: 1 } : v);
    return structuredClone(estado);
  },
  capas(c) { cambiar({ capas: c }); return { ...estado.capas }; },
  informe: () => informe && structuredClone(informe),
  png: () => lienzo.toDataURL("image/png"),
};

// ─── Arranque ─────────────────────────────────────────────────────────

const enlaceConCapas = new URLSearchParams(location.hash.slice(1)).has("capas");
estado = leerHash();
escribirHash();
mostrarControles();
const guardado = sessionStorage.getItem(CLAVE_BANCO);
const borrador = localStorage.getItem(CLAVE_PLANO);
if (guardado) cargarTexto(guardado, "Último plano del banco", enlaceConCapas);
else if (borrador) cargarTexto(borrador, "Borrador del Stage Plot", enlaceConCapas);
else usarPlano(planoDemostracion3d(), "Ejemplo", enlaceConCapas);
// El dibujo usa DM Sans: se repinta cuando la letra ya está lista.
void Promise.all(["400", "600", "700"].map(peso => document.fonts.load(`${peso} 12px 'DM Sans'`))).then(dibujar);
