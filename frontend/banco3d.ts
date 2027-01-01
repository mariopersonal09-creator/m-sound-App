import { cargarPersonas } from "./stage-plot-personas.ts";
import { rehacerMallas } from "./stage-plot-gl.ts";
import { bancoMusicos, clavePerfiles, medidasPerfil, opcionesBanco, planoPerfil } from "./stage-plot-banco-musicos.ts";
import { leerPerfiles, type PerfilMusico } from "./stage-plot-biblioteca-musicos.ts";
import { detectarAcentos, type DestinoAudio, type Pista } from "./banco3d-audio.ts";
import { leerEnsayo, comparar, errores, fuerzas, rodillas, simultaneos, picosApoyo, repartoPies, tiemposDeApoyo, cambiosDeApoyo, type Ensayo } from "./banco3d-ensayo.ts";
import { bajoDePie, masaAveiro, patronesBajo, enMovimiento, escalaFlexion, oslo, referencias, limitesMedidas, type Ajustes, type Medidas, type TipoDinamico } from "./stage-plot-dinamica.ts";
// Banco de pruebas 3D: la misma escena del Stage Plot con cámara exacta, vistas fijas y capas de depuración.
// La vista vive en el hash de la dirección (#az=43&el=22…), así que un enlace repite la misma imagen.
// window.banco expone una API para pruebas automáticas (cargar, vista, capas, informe, png).
import { dibujar3d } from "./stage-plot-3d.ts";
import type { Vector, Vista3d } from "./stage-plot-espacio.ts";
import { CLAVE_PLANO, leerPlano, planoDemostracion3d, type Plano } from "./stage-plot-modelo.ts";
import { analizarPlano, type Informe } from "./banco3d-analisis.ts";

type Capas = { rotulos: boolean; guias: boolean; haces: boolean; musicos: boolean; titulo: boolean; ejes: boolean; cajas: boolean; contactos: boolean; cruces: boolean };
interface Estado { ciclo:number; fase:number; tempo:number; modo: Vista3d["modo"]; az: number; el: number; zoom: number; w: number; h: number; capas: Capas }

const CLAVE_BANCO = "msound:banco3d:plano";
const inicial: Estado = {
  ciclo:0, fase:-1, tempo:100, modo: "perspectiva", az: 27, el: 33, zoom: 1, w: 1600, h: 960,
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
  segundos=0;
  cambiar({ciclo:0,fase:activo()?0:-1,tempo:activo()?.bpm??estado.tempo});
}
selectorCSV.addEventListener("change",async()=>{
  const tipo=tipoMedidas.value as TipoDinamico,archivo=selectorCSV.files?.[0];
  selectorCSV.value="";
  if(!archivo) return;
  try{
    if(archivo.size>3000000) throw Error("El archivo supera los 3 MB.");
    const referencia=$<HTMLInputElement>("b-referencia").checked;
    const ensayo=leerEnsayo(await archivo.text(),tipo,referencia);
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
  const campos=["tiempo_s","cadera_mm",...(tipo==="guitarra"?[]:["cadera_z_mm",...rodillas]),"caja_mm",tipo==="acordeon"?"fuelle_mm":"mastil_deg",...fuerzas];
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
  acordeon:"Referencia corporal de 1,88 m y 95 kg. El acordeón del modelo pesa 4,6 kg por defecto.",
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
  const ciclo=estado.ciclo,duracion=240/ensayo.bpm;
  const inicio=Math.floor(segundos/duracion)*duracion;
  const audio=ensayo.soloReferencia && grabacion?.pista[tipo as "acordeon"|"bajo"] ? grabacion : undefined;
  if(audio && inicio+duracion>audio.buffer.duration+.00001){
    panel.textContent="El ciclo de audio está incompleto. Sitúa el cursor en un ciclo anterior.";
    return;
  }
  const elementos=plano.elementos.filter(e=>e.tipo===tipo && e.musico?.postura!=="sentado");
  const series=new Map<string,{nombre:string;filas:ReturnType<typeof comparar>[]}>();
  const picos=tiemposDeApoyo(ensayo);
  const cambios=cambiosDeApoyo(ensayo);
  const fondo=picos.find(p=>p.desdeDescensoMs===0);
  const eventos=[
    ...picos.map(p=>({...p,origen:"Muestra "+(p.fila+1)})),
    ...cambios.slice(0,8).map(c=>({...c,nombres:["Hacia el pie "+c.hacia],
      origen:c.hasta===c.desde+1 ? "Interpolación entre muestras "+(c.desde+1)+" y "+(c.hasta+1)
        : "Primer apoyo igual en la muestra "+(c.desde+2),
      desdeDescensoMs:fondo ? (c.segundos-fondo.segundos)*1000 : undefined}))
  ];
  const fases=[...Array.from({length:16},(_,i)=>i/16),...eventos.map(p=>p.fase)];
  for(const [i,fase] of fases.entries()){
    panel.textContent=i<16 ? "Evaluando fase "+(i+1)+" de 16…" : "Comparando picos y cambios de apoyo…";
    await new Promise<void>(resolver=>requestAnimationFrame(()=>resolver()));
    if(turno!==revision) return;
    const p=enMovimiento({...plano,elementos},fase,ensayo.bpm,ajustes,ensayos,ciclo,
      audio ? {pista:audio.pista,segundos:inicio+fase*duracion} : undefined);
    for(const f of analizarPlano(p,true).elementos){
      if(!f.equilibrio) continue;
      const serie=series.get(f.id)??{nombre:f.nombre,filas:[]};
      serie.filas.push(comparar(ensayo,fase,f.equilibrio));
      series.set(f.id,serie);
    }
  }
  panel.textContent=series.size?"16 fases · error absoluto medio, sesgo y máximo absoluto":"El plano no tiene un músico visible de pie para este instrumento.";
  for(const serie of series.values()){
    const titulo=document.createElement("strong");
    titulo.textContent=serie.nombre;
    panel.append(document.createElement("br"),titulo);
    if(!serie.filas[0]?.length || serie.filas.length!==fases.length){
      panel.append(" · Sin canales comparables en todas las fases de esta figura.");
      continue;
    }
    const uniformes=serie.filas.slice(0,16);
    const apoyos=uniformes.map(repartoPies);
    const resumenErrores=errores(uniformes);
    if(apoyos.every(a=>a.length===2)){
      const rango=(campo:"dato"|"modelo")=>{
        const valores=apoyos.map(a=>a[1][campo]);
        return numero(Math.max(...valores)-Math.min(...valores),2);
      };
      panel.append(document.createElement("br"),"Variación de carga del pie derecho en 16 fases (máximo − mínimo) · registro "+
        rango("dato")+" / modelo "+rango("modelo")+" puntos porcentuales");
      for(const r of errores(apoyos)) resumenErrores.push({...r,nombre:r.nombre.replace("(%)","(puntos porcentuales)")});
    }else if(ensayo.datos.pie_izq_n || ensayo.datos.pie_der_n){
      panel.append(document.createElement("br"),"Reparto omitido. Se necesitan ambas fuerzas y una carga total positiva en las 16 fases.");
    }
    for(const r of resumenErrores){
      const linea=document.createElement("div");
      linea.textContent=r.nombre+" · "+[r.absoluto,r.sesgo,r.maximo].map(v=>numero(v,2)).join(" / ");
      panel.append(linea);
    }
    if(picos.length) panel.append(document.createElement("br"),"Picos del CSV · registro / modelo al mismo instante");
    for(const [i,pico] of eventos.entries()){
      if(i===picos.length){
        panel.append(document.createElement("br"),"Cambios de apoyo · igualdad de fuerzas en el CSV");
        if(cambios.length>8) panel.append(document.createElement("br"),"Se muestran los primeros 8 de "+cambios.length+". Revisa si hay ruido en las fuerzas.");
      }
      const detalle=document.createElement("details"),resumen=document.createElement("summary");
      resumen.textContent=numero(1000*pico.segundos,1)+" ms · "+pico.nombres.join(" + ");
      detalle.append(resumen);
      const dt=pico.desdeDescensoMs;
      detalle.open=dt===0;
      const momento=document.createElement("div");
      momento.textContent=pico.origen+(dt===undefined ? "" : dt===0
        ? " · Máximo descenso de cadera"
        : " · "+numero(Math.abs(dt),1)+" ms "+(dt<0?"antes":"después")+" del máximo descenso");
      detalle.append(momento);
      const lecturas=serie.filas[16+i];
      for(const c of [...lecturas,...repartoPies(lecturas)]){
        const fila=document.createElement("div");
        fila.textContent=c.nombre+" · "+numero(c.dato,2)+" / "+numero(c.modelo,2);
        detalle.append(fila);
      }
      const ver=document.createElement("button");
      ver.type="button";
      ver.textContent="Ver esta postura en 3D";
      const instante=inicio+pico.segundos;
      ver.disabled=!!grabacion && instante>grabacion.buffer.duration;
      ver.addEventListener("click",()=>{
        pausa();
        if(grabacion) situarAudio(instante);
        cambiar({fase:pico.fase*100,ciclo,capas:{musicos:true}});
        lienzo.scrollIntoView({block:"nearest"});
      });
      detalle.append(ver);
      panel.append(detalle);
    }
  }
});
function mostrarMedidas(){
  limpiarComparacion();
  const tipo=tipoMedidas.value as TipoDinamico;
  const ensayo=ensayos[tipo];
  $("b-quitar").hidden=!ensayo;
  $("b-evaluar").hidden=!ensayo || !(ensayo.soloReferencia || [...fuerzas,...rodillas].some(k=>ensayo.datos[k]));
  $("b-evaluar").textContent=ensayo && cambiosDeApoyo(ensayo).length ? "Evaluar fases, picos y apoyos"
    : ensayo && picosApoyo(ensayo).length ? "Evaluar 16 fases y picos" : "Evaluar 16 fases";
  const modo=ensayo?.soloReferencia ? "Solo comparación · "+simultaneos.filter(k=>ensayo.datos[k]).length+"/5 canales de apoyo" : "Ensayo con movimiento";
  $("b-datos").textContent=ensayo ? modo+" · "+ensayo.n+" muestras · "+numero(ensayo.bpm)+" BPM. "+Object.keys(ensayo.datos).join(", ")+". Solo en esta sesión." : "Sin ensayo para este instrumento.";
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
      if(tipo==="bajo" && check.checked) ajustes.bajo!.klugarova=false;
      pausa(); mostrarMedidas(); cambiar({});
    });
    fila.append(check,tipo==="acordeon"?" Explorar flexión de codos":" Probar mástil a 35°");
    const nota=document.createElement("p");
    nota.className="sub";
    nota.textContent=tipo==="acordeon"
      ? "Medved y colaboradores registraron el codo derecho por encima de 100° durante el 83 % de la toma y el izquierdo hasta 60° durante el 53 %. Esta prueba eleva la caja 3 cm y abre el fuelle 7,5 cm adicionales a 1,75 m. Son ajustes de prueba."
      : "Inclinación aproximada en la foto frontal del estudio de bajo, figura 4a. El movimiento del CSV se suma a esta postura.";
    caja.append(fila,nota);
    if(tipo==="acordeon"){
      const filaMasa=document.createElement("label"), compararMasa=document.createElement("input");
      filaMasa.className="casilla";
      compararMasa.type="checkbox"; compararMasa.id="b-aveiro";
      compararMasa.checked=!!ajustes.acordeon?.aveiro;
      compararMasa.addEventListener("change",()=>{
        (ajustes.acordeon??={}).aveiro=compararMasa.checked;
        pausa(); mostrarMedidas(); cambiar({});
      });
      filaMasa.append(compararMasa," Probar masa media de Aveiro · 9,8 kg");
      const ayuda=document.createElement("p");
      ayuda.className="sub";
      ayuda.textContent="Solo cambia la masa del acordeón. Aveiro evaluó la postura antes de clase. Al desactivar se recupera la masa anterior.";
      caja.append(filaMasa,ayuda);
    }
    if(tipo==="bajo"){
      const opcion=document.createElement("label"),caso=document.createElement("input");
      opcion.className="casilla";
      caso.type="checkbox"; caso.id="b-klugarova";
      caso.checked=!!ajustes.bajo?.klugarova;
      caso.addEventListener("change",()=>{
        const a=ajustes.bajo??={};
        a.klugarova=caso.checked;
        if(caso.checked) a.estudio=false;
        pausa(); mostrarMedidas(); cambiar({});
      });
      opcion.append(caso," Klugarová · caso 4 de pie · 30°");
      const ayuda=document.createElement("p");
      ayuda.className="sub";
      ayuda.textContent="Bajo de 4,2 kg salvo que ingreses otra masa. Las rodillas, el descenso y las cargas por pie siguen siendo estimaciones.";
      caja.append(opcion,ayuda);
    }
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
    const sincronizado=document.createElement("input"), ritmo=document.createElement("label");
    sincronizado.type="checkbox"; sincronizado.id="b-sincronizar";
    sincronizado.checked=!!ajustes[tipo]?.sincronizar;
    sincronizado.disabled=gesto.disabled || !gesto.checked;
    ritmo.className="casilla";
    ritmo.append(sincronizado,tipo==="acordeon"?" Seguir la apertura del fuelle":" Seguir los acentos del bajo");
    sincronizado.addEventListener("change",()=>{
      (ajustes[tipo]??={}).sincronizar=sincronizado.checked;
      pausa(); mostrarMedidas(); cambiar({});
    });
    const sigue=sincronizado.checked && !sincronizado.disabled;
    const conAudio=grabacion?.pista[tipo] && (!ensayo || ensayo.soloReferencia);
    if(conAudio) ritmo.lastChild!.textContent=" Seguir acentos de la grabación";
    ayuda.textContent=conAudio && sigue ? "La cadera y las rodillas siguen la intensidad de los ataques del audio. La flexión es una estimación."
      : ensayo?.curvas.cadera_mm ? "El recorrido de cadera del CSV sustituye el gesto simulado."
      : sigue ? (tipo==="acordeon" ? "El gesto alcanza su máximo al abrir el fuelle." : "El patrón se repite cada cuatro pulsos al tempo elegido.")
        +(ensayo && !ensayo.soloReferencia?" Intensidad fija durante el ensayo.":" La intensidad varía suavemente en cuatro ciclos.")
      : gesto.checked ? "Parte del centro, alcanza la derecha en el tercer pulso y vuelve al centro. Ajusta el recorrido en Cadera lateral."
      : centrar.checked ? "Balanceo a ambos lados del centro." : "Postura original con apoyo derecho sostenido. Centra la cadera para activar el acento.";
    caja.append(opcion,etiqueta,ritmo);
    if(!(conAudio && sigue) && (!ensayo || ensayo.soloReferencia)){
      const fila=document.createElement("label"), flexionar=document.createElement("input");
      fila.className="casilla";
      flexionar.type="checkbox";
      flexionar.id="b-flexionar-patron";
      flexionar.disabled=gesto.disabled || !gesto.checked;
      flexionar.checked=!flexionar.disabled && !!ajustes[tipo]?.flexionarPatron;
      flexionar.addEventListener("change",()=>{
        (ajustes[tipo]??={}).flexionarPatron=flexionar.checked;
        limpiarComparacion(); pausa(); mostrarMedidas(); cambiar({});
      });
      fila.append(flexionar," Flexionar rodillas con el patrón");
      caja.append(fila);
      if(flexionar.checked){
        const opcionTempo=document.createElement("label"), adaptar=document.createElement("input");
        opcionTempo.className="casilla";
        adaptar.type="checkbox";
        adaptar.id="b-adaptar-flexion";
        adaptar.checked=!!ajustes[tipo]?.adaptarFlexion;
        adaptar.addEventListener("change",()=>{
          (ajustes[tipo]??={}).adaptarFlexion=adaptar.checked;
          pausa(); mostrarMedidas(); cambiar({});
        });
        opcionTempo.append(adaptar," Adaptar la flexión al tempo (experimental)");
        caja.append(opcionTempo);
        ayuda.textContent+=" El descenso de cadera es simulado y depende del recorrido lateral.";
        if(adaptar.checked){
          const escala=document.createElement("strong");
          escala.id="b-escala-flexion";
          escala.textContent=numero(100*escalaFlexion(estado.tempo),1)+" %";
          ayuda.append(" Descenso respecto a 100 BPM ",escala,". Hipótesis inspirada en movimientos de saxofonistas. Falta validarla en el dúo.");
        }
      }
    }
    if(tipo==="bajo" && sigue && !conAudio){
      const patron=document.createElement("select"), titulo=document.createElement("label");
      patron.id="b-patron"; titulo.className="campo";
      for(const p of patronesBajo) patron.add(new Option(p.split("").join(" y "),p));
      patron.value=ajustes.bajo?.patron??"3";
      patron.addEventListener("change",()=>{
        (ajustes.bajo??={}).patron=patron.value;
        limpiarComparacion(); pausa(); cambiar({});
      });
      titulo.append("Pulsos acentuados",patron); caja.append(titulo);
    }
    caja.append(ayuda);
  }
  $("b-origen").textContent=tipo==="bajo" && ajustes.bajo?.klugarova
    ? "Klugarová y colaboradores, tabla 1. Se usan el ángulo y la masa del bajo del caso 4. La talla y masa del músico se conservan del modelo."
    : origen[tipo];
  for(const k of campos){
    if(k==="fuelle" && tipo!=="acordeon") continue;
    const fila=document.createElement("label"), input=document.createElement("input");
    fila.className="campo";
    const [min,max]=limitesMedidas[k];
    Object.assign(input,{type:"number",id:"b-kg-mm-"+k,min,max,step:"any",
      placeholder:String(tipo==="bajo" && ajustes.bajo?.klugarova && k==="instrumento" ? bajoDePie.instrumento :
        tipo==="guitarra" && ajustes.guitarra?.oslo && k==="caja"?oslo.recorrido:referencias[tipo][k]),value:ajustes[tipo]?.[k]??""});
    if(tipo==="acordeon" && ajustes.acordeon?.aveiro && k==="instrumento"){
      input.disabled=true;
      input.value=String(masaAveiro);
    }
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
  else ajustes[tipo]={centrar:true,expresivo:true,sincronizar:true};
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
    a.sincronizar=p.has(tipo+"-ritmo") ? p.get(tipo+"-ritmo")==="1" : centro===null;
    a.flexionarPatron=p.get(tipo+"-flexion")==="1";
    a.adaptarFlexion=p.get(tipo+"-flexion-tempo")==="1";
    if(tipo==="bajo") a.patron=patronesBajo.find(v=>v===p.get("patron"))??"3";
    if(tipo==="bajo" && p.get("bajo-klugarova")==="1") a.klugarova=true;
    else if(p.get(tipo+"-estudio")==="1") a.estudio=true;
  }
  if(p.get("oslo")==="1") (ajustes.guitarra??={}).oslo=true;
  if(p.get("acordeon-aveiro")==="1") (ajustes.acordeon??={}).aveiro=true;
  mostrarMedidas();
  const capas = { ...inicial.capas };
  if (p.has("capas")) {
    const activas = new Set((p.get("capas") ?? "").split(","));
    for (const clave of Object.keys(capas) as (keyof Capas)[]) capas[clave] = activas.has(nombresCapas[clave]);
  }
  return {
    ciclo:Math.floor(limitar(n("ciclo",0),0,3)), fase:limitar(n("fase",-1),-1,100), tempo:limitar(n("tempo",100),60,140),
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
    p.set(tipo+"-ritmo",ajustes[tipo]?.sincronizar?"1":"0");
    if(ajustes[tipo]?.flexionarPatron) p.set(tipo+"-flexion","1");
    if(ajustes[tipo]?.adaptarFlexion) p.set(tipo+"-flexion-tempo","1");
    if(ajustes[tipo]?.estudio) p.set(tipo+"-estudio","1");
  }
  if(ajustes.guitarra?.oslo) p.set("oslo","1");
  if(ajustes.bajo?.klugarova) p.set("bajo-klugarova","1");
  if(ajustes.acordeon?.aveiro) p.set("acordeon-aveiro","1");
  if(ajustes.bajo?.patron) p.set("patron",ajustes.bajo.patron);
  if(estado.ciclo) p.set("ciclo",String(estado.ciclo));
  if(estado.fase>=0 && !grabacion) p.set("fase",String(estado.fase));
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
const archivoAudio=$<HTMLInputElement>("b-archivo-audio"),destino=$<HTMLSelectElement>("b-destino");
const posicion=$<HTMLInputElement>("b-posicion"),resultado=$("b-resultado-audio");
const timbre=$<HTMLInputElement>("b-timbre");
function mostrarTimbre(){
  $("b-control-timbre").hidden=$("b-ayuda-timbre").hidden=destino.value!=="mezcla";
}
let contexto:AudioContext|undefined,fuente:AudioBufferSourceNode|undefined;
let grabacion:{buffer:AudioBuffer;nombre:string;pista:Pista}|undefined;
// Al alternar el filtro, reutilizar los resultados de la misma grabación.
const lecturas=new WeakMap<AudioBuffer,Map<string,Pista>>();
let segundos=0,inicioAudio=0,solicitud=0;
function relojAudio(){
  if(!fuente || !contexto || !grabacion) return;
  // Seguir la muestra que llega a la salida, no la que se está preparando.
  const salida=contexto.getOutputTimestamp?.().contextTime;
  const reloj=salida && salida>0 ? salida : contexto.currentTime;
  segundos=limitar(reloj-inicioAudio,0,grabacion.buffer.duration);
}
function situarAudio(t:number){
  segundos=t;
  const ciclos=t*estado.tempo/240;
  estado.ciclo=Math.floor(ciclos)%4;
  estado.fase=(ciclos%1)*100;
}
function analizarAudio(buffer:AudioBuffer,nombre:string){
  const canales=Array.from({length:Math.min(2,buffer.numberOfChannels)},(_,i)=>buffer.getChannelData(i));
  pausa();
  const conservar=grabacion?.buffer===buffer;
  const filtro=destino.value==="mezcla" && timbre.checked;
  const opciones=lecturas.get(buffer)??new Map<string,Pista>();
  const clave=filtro?"timbre":destino.value;
  const pista=opciones.get(clave)??detectarAcentos(canales,buffer.sampleRate,destino.value as DestinoAudio,filtro);
  opciones.set(clave,pista);
  lecturas.set(buffer,opciones);
  grabacion={buffer,nombre,pista};
  posicion.max=String(buffer.duration);
  $("b-pista").hidden=false;
  resultado.textContent=nombre+(filtro?" · filtro activo":"")+" · "+Object.entries(pista).map(([k,v])=>(k==="bajo"?"Bajo":"Acordeón")+" "+v.length).join(" · ")+" acentos estimados.";
  if(!Object.values(pista).some(a=>a.length)) resultado.textContent+=" Sin acentos claros. Prueba otra fuente o revisa el filtro.";
  for(const tipo of ["acordeon","bajo"] as const){
    if(!pista[tipo]?.length) continue;
    if(ensayos[tipo] && !ensayos[tipo].soloReferencia) resultado.textContent+=" El CSV tiene prioridad en "+tipo+".";
    else if(!ajustes[tipo]?.centrar || !ajustes[tipo]?.expresivo || !ajustes[tipo]?.sincronizar)
      resultado.textContent+=" Activa el centrado, el acento derecho y la sincronización en Medidas por instrumento para "+tipo+".";
  }
  informeDe="";
  situarAudio(conservar ? segundos : 0); mostrarMedidas(); cambiar({});
}
archivoAudio.addEventListener("change",async()=>{
  const archivo=archivoAudio.files?.[0];
  if(!archivo) return;
  archivoAudio.value="";
  const id=++solicitud;
  destino.disabled=true;
  pausa();
  resultado.textContent="Analizando la grabación…";
  try{
    contexto??=new AudioContext();
    // Mantener la resolución de las ventanas independiente de la tarjeta de sonido.
    const lector=new OfflineAudioContext(2,1,44100);
    const buffer=await lector.decodeAudioData(await archivo.arrayBuffer());
    if(id===solicitud) analizarAudio(buffer,archivo.name);
  }catch{
    if(id===solicitud) resultado.textContent="No se pudo leer el audio. Prueba con WAV o MP3."+(grabacion?" Sigue activa la grabación anterior.":"");
  }finally{if(id===solicitud) destino.disabled=false;}
});
function revisarFuente(){
  mostrarTimbre();
  if(grabacion) analizarAudio(grabacion.buffer,grabacion.nombre);
}
destino.addEventListener("change",revisarFuente);
timbre.addEventListener("change",revisarFuente);
mostrarTimbre();
posicion.addEventListener("input",()=>{pausa();situarAudio(Number(posicion.value));cambiar({});});
$("b-sin-audio").addEventListener("click",()=>{
  solicitud++; destino.disabled=false; pausa(); grabacion=undefined; segundos=0;
  $("b-pista").hidden=true; resultado.textContent="Sin grabación.";
  informeDe=""; mostrarMedidas(); cambiar({fase:-1,ciclo:0});
});
function reproducirAudio(){
  if(!grabacion || !contexto) return;
  if(segundos>=grabacion.buffer.duration) situarAudio(0);
  const nodo=contexto.createBufferSource();
  nodo.buffer=grabacion.buffer;
  nodo.connect(contexto.destination);
  fuente=nodo;
  inicioAudio=contexto.currentTime-segundos;
  nodo.onended=()=>{
    if(fuente!==nodo || !grabacion) return;
    pausa(); situarAudio(grabacion.buffer.duration); cambiar({});
  };
  void contexto.resume().catch(()=>{
    if(fuente===nodo){pausa();resultado.textContent="El navegador bloqueó la reproducción.";}
  });
  nodo.start(0,segundos);
  tocar.textContent="Pausar";
  function avanzarAudio(){
    if(fuente!==nodo) return;
    relojAudio(); situarAudio(segundos); mostrarControles(); dibujar();
    if(fuente===nodo) cuadro=requestAnimationFrame(avanzarAudio);
  }
  cuadro=requestAnimationFrame(avanzarAudio);
}
let cuadro=0;
function pausa(){
  if(fuente){relojAudio(); situarAudio(segundos); fuente.onended=null; fuente.stop(); fuente.disconnect(); fuente=undefined;}
  cancelAnimationFrame(cuadro);
  cuadro=0;
  tocar.textContent="Reproducir";
}
tocar.addEventListener("click",()=>{
  if(cuadro){ pausa(); cambiar({}); return; }
  if(grabacion){ reproducirAudio(); return; }
  let anterior=performance.now(), porcentaje=estado.ciclo*100+Math.max(0,estado.fase);
  tocar.textContent="Pausar";
  function avanzar(ahora:number){
    porcentaje=(porcentaje+Math.max(0,ahora-anterior)*estado.tempo/2400)%400;
    anterior=ahora;
    const valor=Math.floor(porcentaje%100), ciclo=Math.floor(porcentaje/100);
    if(valor!==estado.fase || ciclo!==estado.ciclo){
      estado.ciclo=ciclo;
      estado.fase=valor;
      mostrarControles();
      dibujar();
    }
    cuadro=requestAnimationFrame(avanzar);
  }
  cuadro=requestAnimationFrame(avanzar);
});
fase.addEventListener("input",()=>{ pausa(); cambiar({fase:Number(fase.value)}); });
tempo.addEventListener("input",()=>{estado.tempo=Number(tempo.value);if(grabacion && estado.fase>=0) situarAudio(segundos);cambiar({});});
$("b-reposo").addEventListener("click",()=>{ pausa(); segundos=0; cambiar({fase:-1,ciclo:0}); });
function mostrarControles() {
  if(!estado.capas.musicos) pausa();
  tocar.disabled=fase.disabled=tempo.disabled=!estado.capas.musicos;
  if(grabacion){
    fase.disabled=true;
    posicion.value=String(segundos);
    $("b-segundos").textContent=segundos.toFixed(2)+" / "+grabacion.buffer.duration.toFixed(2)+" s";
  }
  if(activo()) tempo.disabled=true;
  fase.value=String(Math.max(0,estado.fase));
  tempo.value=String(estado.tempo);
  $("b-fase-v").textContent=estado.fase<0 ? "Reposo" : (estado.ciclo+1)+"/4 · "+Math.round(estado.fase)+" %";
  $("b-tempo-v").textContent=estado.tempo+" BPM";
  const escala=document.getElementById("b-escala-flexion");
  if(escala) escala.textContent=numero(100*escalaFlexion(estado.tempo),1)+" %";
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
  try { if (!document.body.dataset.interprete) sessionStorage.setItem(CLAVE_BANCO, JSON.stringify(nuevo)); } catch { /* Sin almacenamiento la vista sigue funcionando. */ }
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
const selectorMusico = $<HTMLSelectElement>("b-musico");
let personales:PerfilMusico[]=[];
try { personales=leerPerfiles(localStorage.getItem(clavePerfiles) ?? "[]"); }
catch { $("b-ayuda-musico").textContent="Tus perfiles locales no están disponibles. Puedes probar las plantillas."; }
const elegidoBanco=opcionesBanco(selectorMusico,personales,"Probar un intérprete…");
selectorMusico.onchange=()=>{
  const perfil=elegidoBanco();
  if (perfil) usarPlano(planoPerfil(perfil),medidasPerfil(perfil));
  selectorMusico.value="";
};
$("b-ejemplo").addEventListener("click", () => usarPlano(planoDemostracion3d(), "Ejemplo"));

// ─── Dibujo ───────────────────────────────────────────────────────────

function vista3d(): Vista3d {
  return { modo: estado.modo, azimut: estado.az * Math.PI / 180, elevacion: estado.el * Math.PI / 180, zoom: estado.zoom };
}

function actualizarInforme(plano:Plano) {
  const clave = `${segundos}|${JSON.stringify(plano)}|${JSON.stringify(ajustes)}|${estado.ciclo}|${estado.fase}|${estado.tempo}|${estado.capas.musicos}`;
  if (clave === informeDe && informe) return;
  informe = analizarPlano(plano, estado.capas.musicos);
  informeDe = clave;
  pintarInforme(informe);
}

const sincronia=$<HTMLCanvasElement>("b-sincronia");
function dibujarSincronia(){
  sincronia.hidden=!grabacion;
  if(!grabacion) return;
  const w=Math.max(270,sincronia.clientWidth),ratio=window.devicePixelRatio||1;
  if(sincronia.width!==Math.round(w*ratio) || sincronia.height!==Math.round(92*ratio)){
    sincronia.width=Math.round(w*ratio); sincronia.height=Math.round(92*ratio);
  }
  const ctx=sincronia.getContext("2d");
  if(!ctx) return;
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,92);
  const x0=90,x1=w-70,centro=(x0+x1)/2;
  ctx.font="12px 'DM Sans', 'Segoe UI', system-ui, sans-serif"; ctx.textAlign="center"; ctx.fillStyle="#aaa69d";
  ctx.fillText(segundos.toFixed(2)+" s",centro,16);
  ctx.fillText("Pie der.",w-36,16);
  if(w>420){ ctx.fillText("−1 s",x0,16); ctx.fillText("+1 s",x1-15,16); }
  for(const tipo of ["acordeon","bajo"] as const){
    const y=tipo==="bajo"?70:41, color=tipo==="bajo"?"#ffb265":"#51d7cf";
    const marca=grabacion.pista[tipo];
    ctx.textAlign="left"; ctx.fillStyle=color; ctx.fillText(tipo==="bajo"?"Bajo":"Acordeón",10,y+4);
    ctx.fillStyle="#34312d";ctx.fillRect(x0,y,x1-x0,1);
    if(marca) for(const a of marca){
      const d=a.t-segundos;
      if(d< -1) continue;
      if(d>1) break;
      const alto=6+16*a.fuerza;
      ctx.fillStyle=color;
      ctx.fillRect(centro+d*(x1-x0)/2-2,y-alto/2,4,alto);
    }
    const b=informe?.elementos.find(f=>f.tipo===tipo && f.equilibrio)?.equilibrio;
    ctx.textAlign="right";ctx.fillStyle=color;
    ctx.fillText(b?numero(100*(1-b.pieIzquierdo),1)+" %":"—",w-10,y+4);
  }
  ctx.fillStyle="#f8f7f4";ctx.fillRect(centro-.6,23,1.2,61);
}
function dibujar() {
  if (!plano) return;
  const reposo=estado.fase<0;
  const perfil=reposo ? {...ajustes,acordeon:{...ajustes.acordeon,sincronizar:false},bajo:{...ajustes.bajo,sincronizar:false}} : ajustes;
  const vista=!estado.capas.musicos ? plano : enMovimiento(plano,Math.max(0,estado.fase)/100,estado.tempo,perfil,reposo?{}:ensayos,estado.ciclo,grabacion && !reposo ? {pista:grabacion.pista,segundos} : undefined);
  actualizarInforme(vista);
  dibujarSincronia();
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
    const flexion=b.descenso!==undefined
      ? "<br>Descenso de cadera "+numero(b.descenso*1000,1)+" mm" : "";
    const rodillas=b.flexionRodillas ? "<br>Rodillas izq. / der. "+b.flexionRodillas.map(x=>numero(x,1)+"°").join(" / ") : "";
    return ["<tr><td>"+escapar(f.nombre)+flexion+rodillas+"</td>"+columnas.map(x=>"<td>"+numero(100*x,2)+" %</td>").join("")+"</tr>"];
  });
  const desglose=reparto.length ? `<h3>Carga estimada sobre el pie derecho</h3>
    <p class="sub">En la misma pose, cada columna añade un efecto. La primera usa la cintura como centro corporal. Compara el centro y el acento derecho en Medidas por instrumento.</p>
    <table><thead><tr><th>Músico</th><th>Solo postura</th><th>Con instrumento</th><th>Con aceleración</th></tr></thead><tbody>${reparto.join("")}</tbody></table>` : "";
  const diferencias=r.elementos.flatMap(f=>{
    const ensayo=ensayos[f.tipo as TipoDinamico];
    if(!ensayo || !f.equilibrio || estado.fase<0) return [];
    const lecturas=comparar(ensayo,estado.fase/100,f.equilibrio);
    return [...lecturas,...repartoPies(lecturas)].map(c=>
      `<tr><td>${escapar(f.nombre)}</td><td>${c.nombre}</td><td>${numero(c.dato,2)}</td><td>${numero(c.modelo,2)}</td><td>${numero(c.error,2)}</td></tr>`);
  });
  const contraste=diferencias.length ? `<h3>Comparación del ensayo</h3>
    <p class="sub">Lectura interpolada a la fase actual. La diferencia es el modelo menos el valor del CSV. El reparto requiere ambas fuerzas. Su diferencia se expresa en puntos porcentuales.</p>
    <table><thead><tr><th>Músico</th><th>Canal</th><th>CSV</th><th>Modelo</th><th>Diferencia</th></tr></thead><tbody>${diferencias.join("")}</tbody></table>` : "";
  const balance=cargas.length ? `<h3>Equilibrio estimado</h3>
    <p class="sub">Modelo ${estado.fase<0?"estático":"dinámico · "+estado.tempo+" BPM · "+Math.round(estado.fase)+" % del ciclo"} frontal con masas de referencia o ingresadas. Las fuerzas y los recorridos predeterminados son estimaciones. Los ángulos de codo se miden desde la extensión del brazo. La tensión sigue la dirección de la cinta y la carga vertical indica cuánto peso sostiene cada apoyo.</p>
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
const plantillaInicial=[...bancoMusicos().values()].flat().find(p=>p.instrumento===document.body.dataset.interprete);
if (plantillaInicial) usarPlano(planoPerfil(plantillaInicial),medidasPerfil(plantillaInicial),enlaceConCapas);
else if (guardado) cargarTexto(guardado, "Último plano del banco", enlaceConCapas);
else if (borrador) cargarTexto(borrador, "Borrador del Stage Plot", enlaceConCapas);
else usarPlano(planoDemostracion3d(), "Ejemplo", enlaceConCapas);
// El dibujo usa DM Sans: se repinta cuando la letra ya está lista.
void Promise.all(["400", "600", "700"].map(peso => document.fonts.load(`${peso} 12px 'DM Sans'`))).then(dibujar);

void cargarPersonas().then(listas=>{
  if (listas) { rehacerMallas(); dibujar(); }
  else $("b-ayuda-musico").textContent="No se pudieron cargar los modelos detallados. Se mantiene la vista simplificada.";
});
