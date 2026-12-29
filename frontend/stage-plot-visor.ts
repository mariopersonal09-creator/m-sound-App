import { adelantarEscena, dibujar3d } from "./stage-plot-3d.ts";
import { glActivo, glListo } from "./stage-plot-gl.ts";
import { abrirDetalle } from "./stage-plot-primer-plano.ts";
import { ELEVACION_MAXIMA, ELEVACION_MINIMA, ZOOM_MAXIMO, ZOOM_MINIMO, copiarVista } from "./stage-plot-camaras.ts";
import { vistaInicial, type Camara, type Pantalla, type Vector, type Vista3d } from "./stage-plot-espacio.ts";
import { PASO_REJILLA, type Elemento, type Plano } from "./stage-plot-modelo.ts";

interface Acciones {
  plano: () => Plano;
  seleccionado: () => string;
  resaltados: () => ReadonlySet<string>;
  seleccionar: (id?: string) => void;
  multiple: () => boolean;
  marcado: (elemento: Elemento) => boolean;
  alternar: (elemento: Elemento) => void;
  mover: (elemento: Elemento, destino: Vector) => void;
  finalizar: (elemento: Elemento, origen: Vector, cancelar: boolean) => void;
}

interface Gesto {
  puntero: number;
  /** Esquina del lienzo al empezar: si la página se acomoda durante el gesto, el equipo no salta. */
  esquina: Pantalla;
  inicio: Pantalla;
  vista: Vista3d;
  movido: boolean;
  /** Lo que estaba elegido antes de tocar, por si el toque resulta ser un pellizco. */
  antes: string;
  /** Solo se alterna al soltar un toque corto, nunca durante el zoom. */
  alternar?: Elemento;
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
  /** Dedos sobre el lienzo. Con dos se acerca o se aleja, igual que en la planta. */
  private dedos = new Map<number, Pantalla>();
  private pellizco?: { distancia: number; zoom: number };
  private tarjeta?: ReturnType<typeof setTimeout>;
  /** Ya salió el dibujo realista: desde ahí no se vuelve al sencillo mientras se preparan modelos. */
  private realista = false;
  /** Lo que mostraba el último cuadro sencillo: solo se repite si cambió algo que se vea. */
  private pintado = "";
  /** Los músicos vienen en camino: preparar la escena antes sería hacerla dos veces. */
  esperandoMusicos = false;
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
      if (this.acciones.multiple() || evento.shiftKey) return;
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
      if (evento.key === "Escape" && !this.gesto && this.acciones.seleccionado()) { this.acciones.seleccionar(); return; }
      const direccion = teclas.get(evento.key);
      if (!direccion || this.gesto || evento.altKey || evento.metaKey) return;
      if (!evento.ctrlKey && this.moverConFlecha(direccion, evento.shiftKey)) { evento.preventDefault(); return; }
      if (this.vista.modo !== "perspectiva") return;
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
      const conGl = glActivo(), preparada = !conGl || glListo() && !this.esperandoMusicos && adelantarEscena(this.acciones.plano(), this.musicos, 60);
      if (!conGl) this.realista = false;
      // Mientras se prepara, se queda el cuadro que ya se ve completo.
      if (!preparada && !this.gesto && !this.navegando && this.tamano === `${ancho}×${alto}` && (this.realista || this.pintado === this.contenido())) return this.seguirPreparando();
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
        movimiento:this.navegando, porPartes:true, sencillo: !preparada && !this.realista,
      });
      if (preparada && conGl) this.realista = true;
      if (!preparada) this.pintado = this.contenido();
      if (this.escena.pendiente) this.pedirCuadro();
      else if (!preparada) this.seguirPreparando();
      this.duracion = performance.now() - inicio;
    });
  }

  private contenido() {
    return JSON.stringify([this.acciones.plano(), this.vista, this.acciones.seleccionado(), [...this.acciones.resaltados()], this.etiquetas, this.todosLosNombres, this.guias, this.haces, this.gente, this.musicos]);
  }

  /** Vuelve a intentarlo: enseguida si faltan modelos, o al rato si se espera a la tarjeta gráfica o a los músicos. */
  private seguirPreparando() {
    clearTimeout(this.tarjeta);
    this.tarjeta = setTimeout(() => this.pedirCuadro(), glListo() && !this.esperandoMusicos ? 0 : 50);
  }

  private esquina(): Pantalla {
    const { left, top } = this.lienzo.getBoundingClientRect();
    return [left, top];
  }

  /** Con un equipo elegido, las flechas lo mueven hacia ese lado de la pantalla, sin importar desde dónde se mire. */
  private moverConFlecha([sx, sy]: Pantalla, largo: boolean) {
    const plano = this.acciones.plano(), elemento = plano.elementos.find(e => e.id === this.acciones.seleccionado());
    const camara = this.escena?.camara;
    if (!elemento || !camara) return false;
    const origen: Vector = [elemento.x, elemento.y, elemento.z], centro = camara.proyectar(origen);
    if (!centro) return false;
    const paso = largo ? 1 : plano.rejilla ? PASO_REJILLA : 0.05;
    const ejes: Vector[] = this.vista.modo === "frente" ? [[1, 0, 0], [0, 0, 1]] : [[1, 0, 0], [0, 1, 0]];
    let mejor: Vector | undefined, parecido = 0;
    for (const eje of ejes) for (const signo of [1, -1]) {
      const punto = camara.proyectar([origen[0] + eje[0] * signo * 0.1, origen[1] + eje[1] * signo * 0.1, origen[2] + eje[2] * signo * 0.1]);
      if (!punto) continue;
      const dx = punto[0] - centro[0], dy = punto[1] - centro[1], avance = (dx * sx - dy * sy) / (Math.hypot(dx, dy) || 1);
      if (avance > parecido) { parecido = avance; mejor = [eje[0] * signo, eje[1] * signo, eje[2] * signo]; }
    }
    if (!mejor) return false;
    this.acciones.mover(elemento, [origen[0] + mejor[0] * paso, origen[1] + mejor[1] * paso, origen[2] + mejor[2] * paso]);
    this.acciones.finalizar(elemento, origen, false);
    return true;
  }

  private separacion() {
    const [a, b] = [...this.dedos.values()];
    return Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1]));
  }

  /** El segundo dedo deshace lo que hizo el primero: el equipo vuelve a su sitio y la selección no cambia. */
  private iniciarPellizco() {
    const gesto = this.gesto;
    this.gesto = undefined;
    delete this.lienzo.dataset.arrastre;
    if (gesto) {
      if (gesto.arrastre && gesto.movido) this.acciones.finalizar(gesto.arrastre.elemento, gesto.arrastre.origen, true);
      if (gesto.antes !== this.acciones.seleccionado()) this.acciones.seleccionar(gesto.antes || undefined);
      this.vista.azimut = gesto.vista.azimut; this.vista.elevacion = gesto.vista.elevacion;
    }
    this.pellizco = { distancia: this.separacion(), zoom: this.vista.zoom };
    this.navegar();
  }

  private iniciar(evento: PointerEvent) {
    if (evento.pointerType === "touch") {
      if (evento.isPrimary) { this.dedos.clear(); this.pellizco = undefined; }
      this.dedos.set(evento.pointerId, [evento.clientX, evento.clientY]);
      if (this.dedos.size === 2 && !this.pellizco) {
        evento.preventDefault();
        this.lienzo.setPointerCapture(evento.pointerId);
        this.iniciarPellizco();
      }
      if (this.dedos.size > 1) return;
    }
    if (this.gesto || !this.escena || !evento.isPrimary || evento.button !== 0) return;
    const esquina = this.esquina(), inicio: Pantalla = [evento.clientX - esquina[0], evento.clientY - esquina[1]];
    const camara = this.escena.camara;
    const elemento = this.escena.seleccionar(inicio);
    const eje = this.vista.modo === "frente" ? 1 : 2;
    const ancla = elemento && camara.desproyectar(inicio, eje, eje === 1 ? elemento.y : elemento.z);
    this.gesto = { puntero: evento.pointerId, esquina, inicio, vista: { ...this.vista }, movido: false, antes: this.acciones.seleccionado() };
    if (elemento) {
      const multiple = this.vista.modo === "perspectiva" && (evento.shiftKey || this.acciones.multiple());
      if (multiple) this.gesto.alternar = elemento;
      else this.acciones.seleccionar(elemento.id);
      if (ancla && (!multiple || this.acciones.marcado(elemento))) this.gesto.arrastre = { elemento, origen: [elemento.x, elemento.y, elemento.z], ancla, camara, eje };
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
    if (this.dedos.has(evento.pointerId)) this.dedos.set(evento.pointerId, [evento.clientX, evento.clientY]);
    if (this.pellizco) {
      if (this.dedos.size !== 2) return;
      this.vista.zoom = limitar(this.pellizco.zoom * this.separacion() / this.pellizco.distancia, ZOOM_MINIMO, ZOOM_MAXIMO);
      this.navegar();
      return;
    }
    const gesto = this.gesto;
    if (!gesto || gesto.puntero !== evento.pointerId) return;
    const posicion: Pantalla = [evento.clientX - gesto.esquina[0], evento.clientY - gesto.esquina[1]];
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
    this.dedos.delete(evento.pointerId);
    // El dedo que queda tras pellizcar no gira ni mueve nada hasta levantarlo.
    if (this.pellizco) {
      if (!this.dedos.size) { this.pellizco = undefined; this.refinar(); }
      return;
    }
    const gesto = this.gesto;
    if (!gesto || gesto.puntero !== evento.pointerId) return;
    this.gesto = undefined;
    delete this.lienzo.dataset.arrastre;
    if (gesto.arrastre && gesto.movido) this.acciones.finalizar(gesto.arrastre.elemento, gesto.arrastre.origen, cancelar);
    else if (!gesto.movido && !cancelar && gesto.alternar) this.acciones.alternar(gesto.alternar);
    else if (!gesto.movido && !cancelar && !gesto.arrastre) this.acciones.seleccionar();
    this.refinar();
  }
}
