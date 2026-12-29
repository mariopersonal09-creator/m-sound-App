import { dibujar3d } from "./stage-plot-3d.ts";
import { abrirDetalle } from "./stage-plot-primer-plano.ts";
import { ELEVACION_MAXIMA, ELEVACION_MINIMA, ZOOM_MAXIMO, ZOOM_MINIMO, copiarVista } from "./stage-plot-camaras.ts";
import { vistaInicial, type Camara, type Pantalla, type Vector, type Vista3d } from "./stage-plot-espacio.ts";
import type { Elemento, Plano } from "./stage-plot-modelo.ts";

interface Acciones {
  plano: () => Plano;
  seleccionado: () => string;
  resaltados: () => ReadonlySet<string>;
  seleccionar: (id?: string) => void;
  mover: (elemento: Elemento, destino: Vector) => void;
  finalizar: (elemento: Elemento, origen: Vector, cancelar: boolean) => void;
}

interface Gesto {
  puntero: number;
  inicio: Pantalla;
  vista: Vista3d;
  movido: boolean;
  arrastre?: { elemento: Elemento; origen: Vector; ancla: Vector; camara: Camara; eje: 1 | 2 };
}

/** Un cuadro más lento que esto ya se nota al escribir: se agrupan las ediciones seguidas. */
const LENTO = 60;
const AGRUPAR_MS = 120;

const limitar = (n: number, minimo: number, maximo: number) => Math.max(minimo, Math.min(maximo, n));
const teclas = new Map<string, Pantalla>([["ArrowLeft", [-1, 0]], ["ArrowRight", [1, 0]], ["ArrowDown", [0, -1]], ["ArrowUp", [0, 1]]]);

export class VisorStage3d {
  vista: Vista3d = { ...vistaInicial };
  etiquetas = true;
  todosLosNombres = false;
  guias = true;
  haces = false;
  gente = false;
  fotos = true;
  musicos = true;
  private gesto?: Gesto;
  private escena?: ReturnType<typeof dibujar3d>;
  private frame = 0;
  /** Tamaño en CSS del último cuadro dibujado, para no repetirlo cuando el lienzo no cambió. */
  private tamano = "";
  /** Duración del último cuadro y espera pendiente para escenas lentas. */
  private duracion = 0;
  private espera?: ReturnType<typeof setTimeout>;
  private reposo?: ReturnType<typeof setTimeout>;
  private navegando = false;

  constructor(private lienzo: HTMLCanvasElement, private acciones: Acciones) {
    new ResizeObserver(() => {
      const { width, height } = lienzo.getBoundingClientRect();
      if (`${width}×${height}` !== this.tamano) this.renderizar();
    }).observe(lienzo);
    lienzo.addEventListener("pointerdown", evento => this.iniciar(evento));
    lienzo.addEventListener("dblclick",evento=>{
      const r=lienzo.getBoundingClientRect();
      const elegido=this.escena?.seleccionar([evento.clientX-r.left,evento.clientY-r.top]);
      if(elegido) abrirDetalle(elegido,this.musicos);
    });
    lienzo.addEventListener("pointermove", evento => this.mover(evento));
    lienzo.addEventListener("pointerup", evento => this.terminar(evento));
    lienzo.addEventListener("pointercancel", evento => this.terminar(evento, true));
    lienzo.addEventListener("lostpointercapture", evento => this.terminar(evento, true));
    lienzo.addEventListener("wheel", evento => {
      evento.preventDefault();
      this.zoom(Math.exp(limitar(evento.deltaY, -90, 90) * -0.003));
    }, { passive: false });
    lienzo.addEventListener("keydown", evento => {
      if(evento.key==="Enter" && !this.gesto && !evento.repeat){
        const e=this.acciones.plano().elementos.find(p=>p.id===this.acciones.seleccionado());
        if(e){evento.preventDefault();evento.stopPropagation();abrirDetalle(e,this.musicos)}
        return;
      }
      const direccion = teclas.get(evento.key);
      if (!direccion || this.vista.modo !== "perspectiva" || this.gesto) return;
      evento.preventDefault();
      this.orbitar(this.vista, direccion[0] * 18, direccion[1] * 13);
    });
  }

  zoom(factor: number) {
    if (this.gesto) return;
    this.vista.zoom = limitar(this.vista.zoom * factor, ZOOM_MINIMO, ZOOM_MAXIMO);
    this.navegar();
  }

  // Durante un gesto costoso aplazar el refinado de superficies. Reponer
  // el detalle también si el usuario pausa el gesto sin soltar el ratón.
  private navegar() {
    if(this.navegando || this.duracion>LENTO) {
      this.navegando=true;
      clearTimeout(this.reposo);
      this.reposo=setTimeout(()=>this.refinar(),160);
    }
    this.pedirCuadro();
  }

  private refinar(){
    clearTimeout(this.reposo);
    this.navegando=false;
    this.pedirCuadro();
  }

  encuadrar() {
    this.vista = { ...vistaInicial, modo: this.vista.modo };
    this.refinar();
  }

  /** Coloca una cámara guardada o sugerida. */
  mirar(vista: Vista3d) {
    this.vista = copiarVista(vista);
    this.refinar();
  }

  /**
   * Pide un cuadro. Si el último tardó más de LENTO ms y no hay un gesto en curso
   * (escribir una medida, pulsar varias veces), se espera a que lleguen las demás
   * ediciones y se dibuja una sola vez. Orbitar y arrastrar siguen cuadro a cuadro.
   */
  renderizar() {
    if (this.frame || this.lienzo.hidden) return;
    if (!this.gesto && this.duracion > LENTO) {
      clearTimeout(this.espera);
      this.espera = setTimeout(() => this.pedirCuadro(), AGRUPAR_MS);
      return;
    }
    this.pedirCuadro();
  }

  private pedirCuadro() {
    clearTimeout(this.espera);
    this.espera = undefined;
    if (this.frame || this.lienzo.hidden) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      const { width: ancho, height: alto } = this.lienzo.getBoundingClientRect();
      if (ancho <= 0 || alto <= 0) return;
      const inicio = performance.now();
      this.tamano = `${ancho}×${alto}`;
      const densidad = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(ancho * densidad), h = Math.round(alto * densidad);
      if (this.lienzo.width !== w) this.lienzo.width = w;
      if (this.lienzo.height !== h) this.lienzo.height = h;
      const ctx = this.lienzo.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(w / ancho, 0, 0, h / alto, 0, 0);
      this.escena = dibujar3d(ctx, this.acciones.plano(), this.vista, {
        ancho, alto, etiquetas: this.etiquetas, soloPrincipales: !this.todosLosNombres, guias: this.guias, haces: this.haces, gente: this.gente, fotos: this.fotos, musicos: this.musicos, seleccionado: this.acciones.seleccionado(),
        resaltados: this.acciones.resaltados(),
        camaraFija: this.gesto?.arrastre?.camara,
        movimiento:this.navegando, porPartes:true,
      });
      if (this.escena.pendiente) this.pedirCuadro();
      this.duracion = performance.now() - inicio;
    });
  }

  private ubicacion(evento: PointerEvent): Pantalla {
    const rect = this.lienzo.getBoundingClientRect();
    return [evento.clientX - rect.left, evento.clientY - rect.top];
  }

  private iniciar(evento: PointerEvent) {
    if (this.gesto || !this.escena || !evento.isPrimary || evento.button !== 0) return;
    const inicio = this.ubicacion(evento);
    const camara = this.escena.camara;
    const elemento = this.escena.seleccionar(inicio);
    const eje = this.vista.modo === "frente" ? 1 : 2;
    const ancla = elemento && camara.desproyectar(inicio, eje, eje === 1 ? elemento.y : elemento.z);
    this.gesto = { puntero: evento.pointerId, inicio, vista: { ...this.vista }, movido: false };
    if (elemento) {
      this.acciones.seleccionar(elemento.id);
      if (ancla) this.gesto.arrastre = { elemento, origen: [elemento.x, elemento.y, elemento.z], ancla, camara, eje };
    }
    this.lienzo.focus({ preventScroll: true });
    this.lienzo.dataset.arrastre = "";
    this.lienzo.setPointerCapture(evento.pointerId);
  }

  private orbitar(vista: Vista3d, dx: number, dy: number) {
    this.vista.azimut = (vista.azimut - dx * 0.007) % (2 * Math.PI);
    this.vista.elevacion = limitar(vista.elevacion + dy * 0.006, ELEVACION_MINIMA, ELEVACION_MAXIMA);
    this.navegar();
  }

  private mover(evento: PointerEvent) {
    const gesto = this.gesto;
    if (!gesto || gesto.puntero !== evento.pointerId) return;
    const posicion = this.ubicacion(evento);
    const dx = posicion[0] - gesto.inicio[0], dy = posicion[1] - gesto.inicio[1];
    if (!gesto.movido && Math.hypot(dx, dy) < 4) return;
    gesto.movido = true;
    if (gesto.arrastre) {
      const { elemento, origen, camara, eje, ancla } = gesto.arrastre;
      const punto = camara.desproyectar(posicion, eje, origen[eje]);
      if (punto) {
        this.acciones.mover(elemento, [origen[0] + punto[0] - ancla[0], origen[1] + punto[1] - ancla[1], origen[2] + punto[2] - ancla[2]]);
        this.navegar();
      }
    } else if (this.vista.modo === "perspectiva") this.orbitar(gesto.vista, dx, dy);
  }

  private terminar(evento: PointerEvent, cancelar = false) {
    const gesto = this.gesto;
    if (!gesto || gesto.puntero !== evento.pointerId) return;
    this.gesto = undefined;
    delete this.lienzo.dataset.arrastre;
    if (gesto.arrastre && gesto.movido) this.acciones.finalizar(gesto.arrastre.elemento, gesto.arrastre.origen, cancelar);
    else if (!gesto.movido && !cancelar && !gesto.arrastre) this.acciones.seleccionar();
    this.refinar();
  }
}
