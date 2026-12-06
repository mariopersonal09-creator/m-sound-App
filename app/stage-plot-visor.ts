import { dibujar3d } from "./stage-plot-3d.ts";
import { vistaInicial, type Camara, type Pantalla, type Vector, type Vista3d } from "./stage-plot-espacio.ts";
import type { Elemento, Plano } from "./stage-plot-modelo.ts";

interface Acciones {
  plano: () => Plano;
  seleccionado: () => string;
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

const limitar = (n: number, minimo: number, maximo: number) => Math.max(minimo, Math.min(maximo, n));
const teclas = new Map<string, Pantalla>([["ArrowLeft", [-1, 0]], ["ArrowRight", [1, 0]], ["ArrowDown", [0, -1]], ["ArrowUp", [0, 1]]]);

export class VisorStage3d {
  vista = { ...vistaInicial };
  etiquetas = true;
  guias = true;
  haces = false;
  fotos = true;
  musicos = true;
  private gesto?: Gesto;
  private escena?: ReturnType<typeof dibujar3d>;
  private frame = 0;

  constructor(private lienzo: HTMLCanvasElement, private acciones: Acciones) {
    new ResizeObserver(() => this.renderizar()).observe(lienzo);
    lienzo.addEventListener("pointerdown", evento => this.iniciar(evento));
    lienzo.addEventListener("pointermove", evento => this.mover(evento));
    lienzo.addEventListener("pointerup", evento => this.terminar(evento));
    lienzo.addEventListener("pointercancel", evento => this.terminar(evento, true));
    lienzo.addEventListener("lostpointercapture", evento => this.terminar(evento, true));
    lienzo.addEventListener("wheel", evento => {
      evento.preventDefault();
      this.zoom(Math.exp(limitar(evento.deltaY, -90, 90) * -0.003));
    }, { passive: false });
    lienzo.addEventListener("keydown", evento => {
      const direccion = teclas.get(evento.key);
      if (!direccion || this.vista.modo !== "perspectiva" || this.gesto) return;
      evento.preventDefault();
      this.orbitar(this.vista, direccion[0] * 18, direccion[1] * 13);
    });
  }

  zoom(factor: number) {
    if (this.gesto) return;
    this.vista.zoom = limitar(this.vista.zoom * factor, 0.56, 2.75);
    this.renderizar();
  }

  encuadrar() {
    this.vista = { ...vistaInicial, modo: this.vista.modo };
    this.renderizar();
  }

  renderizar() {
    if (this.frame || this.lienzo.hidden) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      const { width: ancho, height: alto } = this.lienzo.getBoundingClientRect();
      if (ancho <= 0 || alto <= 0) return;
      const densidad = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(ancho * densidad), h = Math.round(alto * densidad);
      if (this.lienzo.width !== w) this.lienzo.width = w;
      if (this.lienzo.height !== h) this.lienzo.height = h;
      const ctx = this.lienzo.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(w / ancho, 0, 0, h / alto, 0, 0);
      this.escena = dibujar3d(ctx, this.acciones.plano(), this.vista, {
        ancho, alto, etiquetas: this.etiquetas, guias: this.guias, haces: this.haces, fotos: this.fotos, musicos: this.musicos, seleccionado: this.acciones.seleccionado(),
        camaraFija: this.gesto?.arrastre?.camara,
      });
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
    this.vista.elevacion = limitar(vista.elevacion + dy * 0.006, 0.13, 1.48);
    this.renderizar();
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
      if (punto) this.acciones.mover(elemento, [origen[0] + punto[0] - ancla[0], origen[1] + punto[1] - ancla[1], origen[2] + punto[2] - ancla[2]]);
    } else if (this.vista.modo === "perspectiva") this.orbitar(gesto.vista, dx, dy);
  }

  private terminar(evento: PointerEvent, cancelar = false) {
    const gesto = this.gesto;
    if (!gesto || gesto.puntero !== evento.pointerId) return;
    this.gesto = undefined;
    delete this.lienzo.dataset.arrastre;
    if (gesto.arrastre && gesto.movido) this.acciones.finalizar(gesto.arrastre.elemento, gesto.arrastre.origen, cancelar);
    else if (!gesto.movido && !cancelar && !gesto.arrastre) this.acciones.seleccionar();
    this.renderizar();
  }
}
