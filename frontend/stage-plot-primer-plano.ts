import { dibujarDetalle } from "./stage-plot-3d.ts";
import { montajeMusico, piezasLocales, type Pieza } from "./stage-plot-equipo.ts";
import { cruz, escalar, producto, restar, sumar, type Camara, type Vector } from "./stage-plot-espacio.ts";
import { etiquetaElemento, type Elemento } from "./stage-plot-modelo.ts";
import { limitesPiezas } from "./stage-plot-poses.ts";

interface Encuadre { nombre:string; centro:Vector; radio:number; giro:number; altura:number }

/** Trabajar en las coordenadas locales evita cambiar el giro o la posición del plano. */
export function encuadresDetalle(e:Elemento,musicos:boolean){
  const piezas=piezasLocales(e,musicos,true);
  const montaje=montajeMusico(e,musicos,true);
  const tomas:Encuadre[]=[];
  function agregar(nombre:string,grupo:Pieza[],giro:number,altura:number,margen=1.18){
    if(!grupo.length) return;
    const {min,max}=limitesPiezas(grupo);
    const centro=escalar(sumar(min,max),.5);
    const radio=.5*margen*Math.max(.05,...restar(max,min));
    tomas.push({nombre,centro,radio,giro:giro*Math.PI/180,altura:altura*Math.PI/180});
  }
  agregar("Completo",piezas,-13,12,1.26);
  if(e.tipo==="lineArray"){
    agregar("Marco",piezas.filter(p=>p.detalleArreglo==="marco"),42,34,1.52);
    agregar("Herrajes",piezas.filter(p=>p.detalleArreglo==="costado").slice(0,8),55,12,1.52);
    agregar("Puente",piezas.filter(p=>p.detalleArreglo==="puente").slice(0,1),68,6,2.6);
  }
  if(montaje){
    const teclado=e.tipo==="teclado", tambor=e.tipo==="cajaVallenata" || e.tipo==="congas";
    agregar("Instrumento",montaje.instrumento,-12,teclado ? 38 : tambor ? 27 : 14,1.19);
    agregar("Rostro",piezas.filter(p=>p.acabado==="rostro" || p.acabado==="pelo"),12,5,1.43);
    const palmas=piezas.filter(p=>p.unionMuneca==="inicio");
    // Los brazos del modelo se generan empezando por el izquierdo del músico.
    for(const [i,p] of palmas.entries()){
      const grupo=[p,...piezas.slice(piezas.indexOf(p)+1,piezas.indexOf(p)+6).filter(q=>q.yema)];
      const giro=teclado ? (i ? -130 : 130) : i ? -21 : 26;
      agregar(i ? "Mano derecha" : "Mano izquierda",grupo,giro,teclado ? 50 : tambor ? 42 : 18,1.85);
    }
  }
  // Reutilizar la geometría en posición de tocar. Volver a armar el instrumento
  // sin intérprete lo movería a su soporte y cambiaría el punto de vista.
  return {piezas,tomas,instrumento:montaje?.instrumento};
}

/** Desplazamiento en fracciones del lienzo. Al cambiar el zoom se mantiene
 * bajo el puntero la misma cuerda, botón o tecla en ambas proyecciones. */
export function centrarZoom(previo:number,nuevo:number,centro:[number,number],puntero:[number,number]):[number,number]{
  if(nuevo<=1) return [0,0];
  const limite=(nuevo-1)/2;
  const eje=(c:number,p:number)=>Math.min(limite,Math.max(-limite,p+(c-p)*nuevo/previo));
  return [eje(centro[0],puntero[0]),eje(centro[1],puntero[1])];
}

export function camaraDetalle(t:Encuadre,ancho:number,alto:number,zoom:number,desplazamiento:[number,number]=[0,0]):Camara {
  const {giro,altura,centro,radio}=t;
  const frente:Vector=[Math.sin(giro)*Math.cos(altura),-Math.cos(giro)*Math.cos(altura),Math.sin(altura)];
  const derecha:Vector=[Math.cos(giro),Math.sin(giro),0], arriba=cruz(frente,derecha);
  const distancia=Math.max(2.7,radio*6);
  const foco=distancia*Math.min(ancho,alto)*zoom/(2*radio);
  const posicion=sumar(centro,escalar(frente,distancia));
  const cx=ancho*(.5+desplazamiento[0]),cy=alto*(.5+desplazamiento[1]);
  return {posicion,haciaCamara:frente,
    lente:{origen:posicion,derecha,arriba,atras:frente,foco,cx,cy},
    proyectar(p){
      const v=restar(p,centro),z=distancia-producto(v,frente);
      if(z<.035) return null;
      return [cx+producto(v,derecha)*foco/z,cy-producto(v,arriba)*foco/z,z];
    },
    visible:(n,p)=>producto(n,restar(posicion,p))>.0001,
    // La inspección es de solo lectura y no traslada equipos.
    desproyectar:()=>null,
  };
}

export function abrirDetalle(e:Elemento,musicos=true){
  const {piezas,tomas,instrumento}=encuadresDetalle(e,musicos);
  if(!tomas.length) return;
  const dialogo=document.createElement("dialog");
  dialogo.className="detalle-modelo";
  dialogo.setAttribute("aria-label","Detalle 3D de "+etiquetaElemento(e));
  dialogo.innerHTML=`
    <style>
      dialog.detalle-modelo[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto;box-sizing:border-box;width:min(1160px,96vw);height:min(880px,94dvh);max-width:96vw;max-height:94dvh;margin:auto;padding:0;background:#111821;color:#edf5ff;border:1px solid #42556b;border-radius:14px;overflow:hidden;font:15px/1.4 "Segoe UI",system-ui,sans-serif}
      dialog.detalle-modelo::backdrop{background:#01070ddb}
      .detalle-modelo .barra-detalle{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px 16px}
      .detalle-modelo strong{margin-right:auto;max-width:72%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:17px}
      .detalle-modelo .vistas-detalle{display:flex;flex-wrap:wrap;gap:4px}
      .detalle-modelo button{background:#1d2a39;color:#d4e3f0;border:1px solid #344353;padding:7px 12px;min-height:35px;min-width:36px;border-radius:7px;font:inherit;cursor:pointer}
      .detalle-modelo button:hover{background:#34475d}
      .detalle-modelo button[aria-pressed=true]{background:#a1e6ff;color:#082034;border-color:#a1e6ff}
      .detalle-modelo button:focus-visible,.detalle-modelo canvas:focus-visible{outline:2px solid #9ae2ff;outline-offset:-2px}
      .detalle-modelo canvas{object-fit:contain;width:100%;height:100%;min-width:0;min-height:0;touch-action:none;cursor:grab}
      .detalle-modelo canvas:active{cursor:grabbing}
      .detalle-modelo small{font-size:13px;color:#a3b7ca;margin-left:auto}
      @media(max-width:800px){.detalle-modelo small{display:none}.detalle-modelo .barra-detalle{padding:8px}.detalle-modelo button{font-size:13px;padding:6px 8px}}
    </style>
    <div class="barra-detalle"><strong></strong><button aria-label="Alejar">−</button><button aria-label="Acercar">+</button>
    <button aria-label="Restablecer la cámara">Encuadrar</button>
    <button aria-pressed="false">Solo instrumento</button><button aria-label="Cerrar detalle">Cerrar</button></div>
    <canvas tabindex="0" aria-label="Modelo 3D. Arrastra o usa las flechas para girar. Usa más y menos para ajustar el zoom."></canvas>
    <div class="barra-detalle"><div class="vistas-detalle" role="group" aria-label="Encuadre"></div><small>Arrastra para girar · Rueda para acercar</small></div>`;
  dialogo.querySelector("strong")!.textContent=etiquetaElemento(e);
  const lienzo=dialogo.querySelector("canvas")!;
  const [menos,mas,reiniciar,aislar,cerrar]=dialogo.querySelectorAll("button");
  aislar.hidden=!instrumento?.length;
  const grupo=dialogo.querySelector(".vistas-detalle")!;
  let toma={...tomas[0]}, indice=0, zoom=1, cuadro=0;
  let centro:[number,number]=[0,0],solo=false;
  let espera:ReturnType<typeof setTimeout>|undefined;
  let moviendo=false;
  function pedir(rapido=false){
    moviendo=rapido;
    clearTimeout(espera);
    if(rapido) espera=setTimeout(()=>pedir(),180);
    if(cuadro) return;
    cuadro=requestAnimationFrame(()=>{
      cuadro=0;
      const {width:w,height:h}=lienzo.getBoundingClientRect();
      const ctx=lienzo.getContext("2d");
      if(!ctx || !w || !h || !dialogo.open) return;
      const d=Math.min(2,window.devicePixelRatio||1);
      if(lienzo.width!==Math.round(w*d)) lienzo.width=Math.round(w*d);
      if(lienzo.height!==Math.round(h*d)) lienzo.height=Math.round(h*d);
      ctx.setTransform(lienzo.width/w,0,0,lienzo.height/h,0,0);
      dibujarDetalle(ctx,camaraDetalle(toma,w,h,zoom,centro),solo && instrumento ? instrumento : piezas,e,w,h,moviendo);
    });
  }
  function mostrarSolo(activo:boolean){
    solo=activo;
    aislar.setAttribute("aria-pressed",String(solo));
  }
  function elegir(i:number){
    indice=i;toma={...tomas[i]};zoom=1;centro=[0,0];
    if(toma.nombre!=="Instrumento") mostrarSolo(false);
    Array.from(grupo.children).forEach((b,k)=>b.setAttribute("aria-pressed",String(k===i)));
    pedir();
  }
  tomas.forEach((t,i)=>{
    const b=document.createElement("button");
    b.textContent=t.nombre;b.onclick=()=>elegir(i);grupo.append(b);
  });
  aislar.onclick=()=>{
    if(!instrumento?.length) return;
    if(toma.nombre!=="Instrumento") elegir(tomas.findIndex(t=>t.nombre==="Instrumento"));
    mostrarSolo(!solo);
    pedir();
  };
  function acercar(factor:number,puntero?:[number,number]){
    const nuevo=Math.max(.55,Math.min(6,zoom*factor));
    centro=centrarZoom(zoom,nuevo,centro,puntero ?? [0,0]);
    zoom=nuevo;pedir(!!puntero);
  }
  menos.onclick=()=>acercar(.8);mas.onclick=()=>acercar(1.25);
  cerrar.onclick=()=>dialogo.close();reiniciar.onclick=()=>elegir(indice);
  let gesto:{id:number;x:number;y:number}|undefined;
  function girar(dx:number,dy:number){
    toma.giro-=dx*.009;
    toma.altura=Math.min(1.52,Math.max(-1.52,toma.altura+dy*.008));
    pedir(true);
  }
  lienzo.onwheel=ev=>{
    ev.preventDefault();
    const r=lienzo.getBoundingClientRect();
    acercar(Math.exp(-Math.sign(ev.deltaY)*.16),[(ev.clientX-r.left)/r.width-.5,(ev.clientY-r.top)/r.height-.5]);
  };
  lienzo.onpointerdown=ev=>{
    if(ev.button!==0 || !ev.isPrimary) return;
    gesto={id:ev.pointerId,x:ev.clientX,y:ev.clientY};
    lienzo.setPointerCapture(ev.pointerId);
  };
  lienzo.onpointermove=ev=>{
    if(gesto?.id!==ev.pointerId) return;
    girar(ev.clientX-gesto.x,ev.clientY-gesto.y);
    gesto.x=ev.clientX;gesto.y=ev.clientY;
  };
  lienzo.onlostpointercapture=ev=>{if(gesto?.id===ev.pointerId){gesto=undefined;pedir()}};
  dialogo.onkeydown=ev=>{
    ev.stopPropagation();
    if(ev.key==="+" || ev.key==="=") acercar(1.25);
    else if(ev.key==="-") acercar(.8);
    else if(ev.key.startsWith("Arrow")) {
      ev.preventDefault();
      girar(ev.key==="ArrowLeft" ? -15 : ev.key==="ArrowRight" ? 15 : 0,
        ev.key==="ArrowUp" ? 15 : ev.key==="ArrowDown" ? -15 : 0);
    }
  };
  const observar=new ResizeObserver(()=>pedir());
  dialogo.onclose=()=>{
    clearTimeout(espera);cancelAnimationFrame(cuadro);observar.disconnect();dialogo.remove();
  };
  document.body.append(dialogo);dialogo.showModal();
  observar.observe(lienzo);elegir(0);
}
