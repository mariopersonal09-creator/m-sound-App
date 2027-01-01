import { bordeTarima, poligonosTarima } from "./stage-plot-tarima.ts";
import { luzPrincipal } from "./stage-plot-acabado-3d.ts";
import type { Pieza } from "./stage-plot-equipo.ts";
import { cruz, escalar, giroZ, producto, restar, sumar, unidad, type Camara, type Lente, type Pantalla, type Vector } from "./stage-plot-espacio.ts";
import { ACABADO, Constructor, construirMalla, type Malla } from "./stage-plot-gl-malla.ts";
import { CELDAS, nivelPara, pixelEn, simplificar, type Nivel } from "./stage-plot-gl-niveles.ts";
import { pegadaALaCamara } from "./stage-plot-gente.ts";
import * as S from "./stage-plot-gl-shaders.ts";
import { PANTALLA, PANTALLA_ENCENDIDA, type Impreso } from "./stage-plot-gl-texturas.ts";
import type { Elemento, Plano } from "./stage-plot-modelo.ts";

// Dibujo del montaje con WebGL 2, sin bibliotecas. Usa las mismas piezas que el
// dibujo por caras y devuelve la imagen sobre el lienzo 2D, que sigue pintando
// el fondo, las zonas y los rótulos. Si no hay tarjeta gráfica disponible,
// `escenaGl` devuelve undefined y el visor usa el dibujo por caras.

export interface FocoGl { origen: Vector; suelo: Vector; lateral: Vector; radio: number; canales: number[] }
export interface CableGl { ruta: Vector[]; color: number }
export interface PanelGl { v: Vector[]; color: string; orden: number }
export interface MontajeGl {
  plano?: Plano;
  objetos: { elemento: Elemento; piezas: Pieza[]; musicos: boolean }[];
  cables: CableGl[];
  paneles: PanelGl[];
  focos: FocoGl[];
  /** Cambia solo cuando cambia algo que proyecta sombra. */
  clave: string;
  colores: { losa: string; piso: string; frente: string };
  guias: boolean;
  haces: boolean;
  seleccionado?: string;
  resaltados?: ReadonlySet<string>;
  detalle: number;
  porPartes?: boolean;
  /** Con la cámara en movimiento basta menos resolución; al soltar se redibuja completa. */
  movimiento?: boolean;
  /** Gente en la zona de público, en coordenadas del escenario. No se selecciona ni entra en el mapa de sombras. */
  gente?: readonly Malla[];
}

interface EnGpu { vao: WebGLVertexArrayObject; buferes: WebGLBuffer[]; malla: Malla; uso: number; niveles: { vao: WebGLVertexArrayObject; nivel: Nivel }[] }
/** Lo que se envió en el último cuadro: sirve para medir y para las pruebas. */
export interface CuadroGl { objetos: number; descartados: number; triangulos: number; completos: number; llamadas: number; niveles: number[] }
let ultimo: CuadroGl | undefined, conNiveles = true;
export const ultimoCuadro = () => ultimo;
/** Permite comparar la misma escena con y sin niveles de detalle. */
export const usarNiveles = (si: boolean) => { conNiveles = si; };
interface Destino { fbo: WebGLFramebuffer; textura?: WebGLTexture; ancho: number; alto: number }
interface Programa { id: WebGLProgram; u: (nombre: string) => WebGLUniformLocation | null }

const LADO_SOMBRA = 4096;
/** Sitio, componentes, tipo (FLOAT o UNSIGNED_BYTE) y si se normaliza. */
const ATRIBUTOS = [[0, 3, 0x1406, false], [1, 3, 0x1406, false], [2, 4, 0x1401, true], [3, 3, 0x1406, false], [4, 4, 0x1401, true]] as const;
let habilitado = true;
/** La preferencia «3D realista» del Stage Plot. */
export const usarGl = (si: boolean) => { habilitado = si; };
export const glActivo = () => habilitado && motor() !== undefined;
/** Si este navegador puede hacer el dibujo realista, aunque la casilla esté apagada. */
export const glDisponible = () => motor() !== undefined;
/** Falso mientras la tarjeta gráfica prepara los programas: el visor muestra el dibujo sencillo en vez de congelar la página. */
export const glListo = () => !habilitado || (motor()?.listo() ?? true);

let unico: Motor | undefined, intentado = false;
function motor(): Motor | undefined {
  if (unico?.perdido) { unico = undefined; intentado = false; }
  if (!intentado) {
    intentado = true;
    if (typeof document === "undefined") return;
    try { unico = Motor.crear(); } catch (error) { console.warn("3D realista no disponible:", error); }
  }
  return unico;
}

const PROGRAMAS = [
  ["escena", S.VERTICES, S.FRAGMENTOS], ["suelo", S.SUELO_V, S.SUELO_F], ["sombra", S.SOMBRA_V, S.SOMBRA_F], ["opaco", S.OPACO_V, S.OPACO_F],
  ["mascara", S.VERTICES, S.MASCARA_F], ["oclusion", S.PANTALLA_V, S.OCLUSION_F], ["difuminar", S.PANTALLA_V, S.DIFUMINAR_F],
  ["brillo", S.PANTALLA_V, S.BRILLO_F], ["revelado", S.PANTALLA_V, S.REVELADO_F],
] as const;

class Motor {
  perdido = false;
  pendiente = false;
  private programas = new Map<string, Programa>();
  private mallas = new WeakMap<Pieza[], Map<number, EnGpu>>();
  private vivas = new Set<EnGpu>();
  private texturas = new Map<string, WebGLTexture>();
  private destinos = new Map<string, Destino & { rb?: WebGLRenderbuffer[] }>();
  private vacia: WebGLTexture;
  private nada: WebGLVertexArrayObject;
  private escenario?: { clave: string; gpu: EnGpu };
  private gente?: { mallas: readonly Malla[]; gpus: EnGpu[] };
  private sombras?: { clave: string; fbo: WebGLFramebuffer; textura: WebGLTexture; matriz: Float32Array; texel: number };
  private cono: { vao: WebGLVertexArrayObject; cuenta: number };
  private cuadro: WebGLVertexArrayObject;
  private suelo: { vao: WebGLVertexArrayObject; bufer: WebGLBuffer };
  private turno = 0;
  /** Programas pedidos al abrir. Con esta extensión el navegador los prepara aparte y avisa cuando terminan. */
  private enCurso = new Map<string, WebGLProgram>();
  private paralelo: { readonly COMPLETION_STATUS_KHR: number } | null;
  private aniso: { ext: EXT_texture_filter_anisotropic; max: number } | undefined;

  static crear(): Motor | undefined {
    const lienzo = document.createElement("canvas");
    // Sin aceleración real el dibujo por caras es más rápido.
    const gl = lienzo.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, failIfMajorPerformanceCaveat: true, powerPreference: "high-performance" });
    if (!gl || !gl.getExtension("EXT_color_buffer_float")) return;
    gl.getExtension("OES_texture_float_linear");
    return new Motor(lienzo, gl);
  }

  private constructor(private lienzo: HTMLCanvasElement, private gl: WebGL2RenderingContext) {
    lienzo.addEventListener("webglcontextlost", () => { this.perdido = true; });
    this.paralelo = gl.getExtension("KHR_parallel_shader_compile");
    if (this.paralelo) for (const [nombre, v, f] of PROGRAMAS) this.enCurso.set(nombre, this.lanzar(v, f));
    const ext = gl.getExtension("EXT_texture_filter_anisotropic");
    if (ext) this.aniso = { ext, max: Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number) };
    this.vacia = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.vacia);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    this.nada = gl.createVertexArray()!;
    const tira: number[] = [];
    const pasos = 48, tramos = 10;
    for (let j = 0; j < tramos; j++) for (let i = 0; i < pasos; i++) {
      const a = i * 2 * Math.PI / pasos, b = (i + 1) * 2 * Math.PI / pasos, t = j / tramos, u = (j + 1) / tramos;
      tira.push(a, t, 0, b, t, 0, b, u, 0, a, t, 0, b, u, 0, a, u, 0);
    }
    this.cono = { vao: this.simple(new Float32Array(tira)).vao, cuenta: tira.length / 3 };
    this.cuadro = this.simple(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0])).vao;
    this.suelo = this.simple(new Float32Array(18));
  }

  private simple(datos: Float32Array) {
    const { gl } = this, vao = gl.createVertexArray()!, bufer = gl.createBuffer()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufer);
    gl.bufferData(gl.ARRAY_BUFFER, datos, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    return { vao, bufer };
  }

  /** Pide compilar y enlazar sin preguntar el resultado: preguntar obliga a esperar. */
  private lanzar(v: string, f: string): WebGLProgram {
    const { gl } = this, id = gl.createProgram()!;
    for (const [tipo, fuente] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
      const s = gl.createShader(tipo)!;
      gl.shaderSource(s, fuente);
      gl.compileShader(s);
      gl.attachShader(id, s);
    }
    gl.linkProgram(id);
    return id;
  }

  listo(): boolean {
    const { gl, paralelo } = this;
    if (!paralelo || this.perdido) return true;
    for (const id of this.enCurso.values()) if (!gl.getProgramParameter(id, paralelo.COMPLETION_STATUS_KHR)) return false;
    return true;
  }

  private programa(nombre: string, v: string, f: string): Programa {
    const previo = this.programas.get(nombre);
    if (previo) return previo;
    const { gl } = this, id = this.enCurso.get(nombre) ?? this.lanzar(v, f);
    this.enCurso.delete(nombre);
    if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(nombre + ": " + [...(gl.getAttachedShaders(id) ?? []).map(s => gl.getShaderInfoLog(s)), gl.getProgramInfoLog(id)].filter(Boolean).join(" "));
    const sitios = new Map<string, WebGLUniformLocation | null>();
    const p: Programa = { id, u: n => { if (!sitios.has(n)) sitios.set(n, gl.getUniformLocation(id, n)); return sitios.get(n)!; } };
    this.programas.set(nombre, p);
    return p;
  }

  private subir(malla: Malla): EnGpu {
    const { gl } = this, vao = gl.createVertexArray()!, buferes: WebGLBuffer[] = [];
    gl.bindVertexArray(vao);
    const atributo = (i: number, n: number, tipo: number, normalizado: boolean, datos: ArrayBufferView) => {
      const b = gl.createBuffer()!;
      buferes.push(b);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, tipo, normalizado, 0, 0);
    };
    atributo(...ATRIBUTOS[0], malla.posicion);
    atributo(...ATRIBUTOS[1], malla.normal);
    atributo(...ATRIBUTOS[2], malla.color);
    atributo(...ATRIBUTOS[3], malla.uv);
    atributo(...ATRIBUTOS[4], malla.material);
    const b = gl.createBuffer()!;
    buferes.push(b);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, malla.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const nuevo: EnGpu = { vao, buferes, malla, uso: this.turno, niveles: [] };
    this.vivas.add(nuevo);
    return nuevo;
  }

  /** Vértices compartidos y una lista de índices más corta. Se hace la primera vez que un equipo queda lejos. */
  private nivelDe(g: EnGpu, n: number): { vao: WebGLVertexArrayObject; grupos: Malla["grupos"]; cuenta: number } {
    if (!n) return { vao: g.vao, grupos: g.malla.grupos, cuenta: g.malla.indices.length };
    let hecho = g.niveles[n];
    if (!hecho) {
      const { gl } = this, nivel = simplificar(g.malla, CELDAS[n]), vao = gl.createVertexArray()!, b = gl.createBuffer()!;
      gl.bindVertexArray(vao);
      for (const [i, tam, tipo, normalizado] of ATRIBUTOS) {
        gl.bindBuffer(gl.ARRAY_BUFFER, g.buferes[i]);
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, tam, tipo, normalizado, 0, 0);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, nivel.indices, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      g.buferes.push(b);
      hecho = g.niveles[n] = { vao, nivel };
    }
    return { vao: hecho.vao, grupos: hecho.nivel.grupos, cuenta: hecho.nivel.indices.length };
  }

  private soltar(g: EnGpu) {
    for (const n of g.niveles) if (n) this.gl.deleteVertexArray(n.vao);
    for (const b of g.buferes) this.gl.deleteBuffer(b);
    this.gl.deleteVertexArray(g.vao);
    this.vivas.delete(g);
  }

  /** La malla vive mientras se use la misma lista de piezas; mover o girar un equipo no la rehace. */
  mallaDe(piezas: Pieza[], detalle: number): EnGpu {
    let niveles = this.mallas.get(piezas);
    if (!niveles) this.mallas.set(piezas, niveles = new Map());
    let g = niveles.get(detalle);
    if (!g || !this.vivas.has(g)) niveles.set(detalle, g = this.subir(construirMalla(piezas, detalle)));
    g.uso = this.turno;
    return g;
  }

  /** Las poses del estudio son temporales. No retener una malla de alta
   * resolución por fotograma hasta la limpieza general del visor. */
  liberarPiezas(piezas: Pieza[]) {
    for (const g of this.mallas.get(piezas)?.values() ?? []) if (this.vivas.has(g)) this.soltar(g);
    this.mallas.delete(piezas);
  }

  /** Al llegar los músicos nuevos, las mallas ya hechas se arman otra vez. */
  rehacer() { this.mallas = new WeakMap(); }

  lista(piezas: Pieza[], detalle: number) {
    const g = this.mallas.get(piezas)?.get(detalle);
    return !!g && this.vivas.has(g);
  }

  /** Malla y texturas de un equipo, sin pasarse de la hora dada. Devuelve false si quedó algo por hacer. */
  adelantar(piezas: Pieza[], detalle: number, hasta: number): boolean {
    if (!this.lista(piezas, detalle) && performance.now() > hasta) return false;
    for (const { textura: t } of this.mallaDe(piezas, detalle).malla.grupos) {
      if (!t || this.texturas.has(t.clave)) continue;
      if (performance.now() > hasta) return false;
      this.textura(t);
    }
    return true;
  }

  private textura(t: Impreso): WebGLTexture {
    const previa = this.texturas.get(t.clave);
    if (previa) return previa;
    const { gl } = this, lienzo = t.lienzo();
    if (!lienzo) return this.vacia;
    const id = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, id);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lienzo);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const eje of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, eje, t.repetir ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.ext.TEXTURE_MAX_ANISOTROPY_EXT, this.aniso.max);
    this.texturas.set(t.clave, id);
    return id;
  }

  /** Superficies de trabajo. Se rehacen cuando cambia el tamaño del visor. */
  private destino(nombre: string, ancho: number, alto: number, tipo: "color" | "gris" | "muestras" | "profundidad" | "mascara") {
    const previo = this.destinos.get(nombre), { gl } = this;
    if (previo?.ancho === ancho && previo.alto === alto) return previo;
    if (previo) {
      gl.deleteFramebuffer(previo.fbo);
      if (previo.textura) gl.deleteTexture(previo.textura);
      for (const r of previo.rb ?? []) gl.deleteRenderbuffer(r);
    }
    const fbo = gl.createFramebuffer()!, nuevo: Destino & { rb?: WebGLRenderbuffer[] } = { fbo, ancho, alto };
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    if (tipo === "muestras") {
      const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number);
      nuevo.rb = ([[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]] as const).map(([formato, punto]) => {
        const r = gl.createRenderbuffer()!;
        gl.bindRenderbuffer(gl.RENDERBUFFER, r);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, formato, ancho, alto);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, punto, gl.RENDERBUFFER, r);
        return r;
      });
    } else {
      const t = nuevo.textura = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      const formato = tipo === "color" ? gl.RGBA16F : tipo === "gris" ? gl.R8 : tipo === "mascara" ? gl.RGBA8 : gl.DEPTH_COMPONENT24;
      gl.texStorage2D(gl.TEXTURE_2D, 1, formato, ancho, alto);
      const filtro = tipo === "profundidad" ? gl.NEAREST : gl.LINEAR;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, tipo === "profundidad" ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    }
    this.destinos.set(nombre, nuevo);
    return nuevo;
  }

  private usar(p: Programa, uniformes: Record<string, number | readonly number[] | Float32Array>) {
    const { gl } = this;
    gl.useProgram(p.id);
    for (const [nombre, valor] of Object.entries(uniformes)) {
      const sitio = p.u(nombre);
      if (!sitio) continue;
      if (typeof valor === "number") gl.uniform1f(sitio, valor);
      else if (valor.length === 16) gl.uniformMatrix4fv(sitio, false, valor);
      else if (valor.length === 2) gl.uniform2fv(sitio, valor);
      else if (valor.length === 3) gl.uniform3fv(sitio, valor);
      else gl.uniform4fv(sitio, valor);
    }
  }

  private unir(p: Programa, nombre: string, unidadTextura: number, textura: WebGLTexture) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + unidadTextura);
    gl.bindTexture(gl.TEXTURE_2D, textura);
    gl.uniform1i(p.u(nombre), unidadTextura);
    gl.activeTexture(gl.TEXTURE0);
  }

  /** Tarima principal con su faldón, cables y accesorios del piso. */
  private mallaEscenario(m: MontajeGl): EnGpu | undefined {
    const clave = m.clave + JSON.stringify(m.colores);
    if (this.escenario?.clave === clave) return this.escenario.gpu;
    if (this.escenario) this.soltar(this.escenario.gpu);
    this.escenario = undefined;
    const malla = construirEscenario(m);
    if (!malla.indices.length) return;
    const gpu = this.subir(malla);
    this.escenario = { clave, gpu };
    return gpu;
  }

  /** La gente se sube una vez y se suelta cuando cambia el reparto. */
  private mallasGente(mallas: readonly Malla[]): readonly EnGpu[] {
    if (this.gente?.mallas !== mallas) {
      for (const g of this.gente?.gpus ?? []) if (this.vivas.has(g)) this.soltar(g);
      this.gente = undefined;
      if (mallas.length) this.gente = { mallas, gpus: mallas.map(m => this.subir(m)) };
    }
    const gpus = this.gente?.gpus ?? [];
    for (const g of gpus) g.uso = this.turno;
    return gpus;
  }

  private prepararSombras(m: MontajeGl, lista: { gpu: EnGpu; modelo: number[] }[], min: Vector, max: Vector) {
    const { gl } = this, clave = m.clave + "|" + m.detalle + "|" + lista.length;
    if (this.sombras?.clave === clave) return this.sombras;
    if (!this.sombras) {
      const textura = gl.createTexture()!, fbo = gl.createFramebuffer()!;
      gl.bindTexture(gl.TEXTURE_2D, textura);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, LADO_SOMBRA, LADO_SOMBRA);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, textura, 0);
      this.sombras = { clave: "", fbo, textura, matriz: new Float32Array(16), texel: 0 };
    }
    // Caja de la escena vista desde la luz.
    const u = unidad(cruz([0, 0, 1], luzPrincipal)), v = cruz(luzPrincipal, u), ejes = [u, v, luzPrincipal];
    const lim = ejes.map(() => [Infinity, -Infinity]);
    for (const x of [min[0], max[0]]) for (const y of [min[1], max[1]]) for (const z of [min[2], max[2]]) ejes.forEach((e, i) => {
      const d = producto(e, [x, y, z]);
      lim[i][0] = Math.min(lim[i][0], d); lim[i][1] = Math.max(lim[i][1], d);
    });
    const M = this.sombras.matriz;
    M.fill(0); M[15] = 1;
    ejes.forEach((e, i) => {
      const [a, b] = lim[i], s = 2 / Math.max(.01, b - a) * (i === 2 ? -1 : 1) * .995;
      for (let k = 0; k < 3; k++) M[k * 4 + i] = e[k] * s;
      M[12 + i] = -(a + b) / 2 * s;
    });
    // Penumbra de unos 2,2 cm, sin bajar de dos puntos del mapa.
    this.sombras.texel = Math.max(2 / LADO_SOMBRA, .050 / Math.max(lim[0][1] - lim[0][0], lim[1][1] - lim[1][0]));
    this.sombras.clave = clave;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sombras.fbo);
    gl.viewport(0, 0, LADO_SOMBRA, LADO_SOMBRA);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
    const p = this.programa("sombra", S.SOMBRA_V, S.SOMBRA_F);
    this.usar(p, { u_luz: M });
    for (const { gpu, modelo } of lista) {
      gl.uniform4fv(p.u("u_modelo"), modelo);
      gl.bindVertexArray(gpu.vao);
      gl.drawElements(gl.TRIANGLES, gpu.malla.indices.length, gl.UNSIGNED_INT, 0);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    return this.sombras;
  }

  dibujar(ctx: CanvasRenderingContext2D, lente: Lente, ancho: number, alto: number, m: MontajeGl) {
    const { gl } = this;
    this.turno++;
    const densidad = Math.min((ctx.getTransform().a || 1) * (m.movimiento ? .7 : 1), 4096 / Math.max(ancho, alto));
    const w = Math.max(1, Math.round(ancho * densidad)), h = Math.max(1, Math.round(alto * densidad));
    if (this.lienzo.width !== w) this.lienzo.width = w;
    if (this.lienzo.height !== h) this.lienzo.height = h;

    const lista: { gpu: EnGpu; modelo: number[]; id?: string; nivel: number }[] = [];
    const cuadro: CuadroGl = { objetos: 0, descartados: 0, triangulos: 0, completos: 0, llamadas: 0, niveles: CELDAS.map(() => 0) };
    const min: Vector = [Infinity, Infinity, Infinity], max: Vector = [-Infinity, -Infinity, -Infinity];
    const cubrir = (p: Vector) => { for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]); } };
    const inicio = performance.now();
    let faltan = 0;
    for (const { elemento: e, piezas } of m.objetos) {
      if (m.porPartes && performance.now() - inicio > 90 && !this.lista(piezas, m.detalle)) { faltan++; continue; }
      const gpu = this.mallaDe(piezas, m.detalle);
      if (!gpu.malla.indices.length) continue;
      const a = gpu.malla.min, b = gpu.malla.max, esquinas: Vector[] = [];
      for (const x of [a[0], b[0]]) for (const y of [a[1], b[1]]) for (const z of [a[2], b[2]]) esquinas.push(sumar(giroZ([x, y, z], e.giro), [e.x, e.y, e.z]));
      esquinas.forEach(cubrir);
      // Fuera de cámara (−1) sigue proyectando sombra, pero no se dibuja. El detalle depende del tamaño en pantalla.
      const pixel = pixelEn(lente, esquinas, ancho, alto), nivel = pixel === undefined ? -1 : conNiveles && m.plano ? nivelPara(pixel / densidad) : 0;
      lista.push({ gpu, modelo: [e.x, e.y, e.z, e.giro * Math.PI / 180], id: e.id, nivel });
      cuadro.objetos++; cuadro.completos += gpu.malla.indices.length / 3;
      if (nivel < 0) cuadro.descartados++; else cuadro.niveles[nivel]++;
    }
    const escenario = this.mallaEscenario(m);
    if (escenario) {
      escenario.uso = this.turno;
      lista.push({ gpu: escenario, modelo: [0, 0, 0, 0], nivel: 0 });
      cubrir(escenario.malla.min); cubrir(escenario.malla.max);
    }
    this.pendiente = faltan > 0;
    if (!lista.length) return;
    const nivel = m.plano ? -m.plano.alturaEscenario : 0;
    const sombras = this.prepararSombras(m, lista, min, max);
    // La gente entra después de las sombras: así el mapa conserva toda su finura en el escenario.
    const a0: Vector = [...min], b0: Vector = [...max];
    if (m.gente) for (const gpu of this.mallasGente(m.gente)) {
      const { min: a, max: b } = gpu.malla, esquinas: Vector[] = [];
      for (const x of [a[0], b[0]]) for (const y of [a[1], b[1]]) for (const z of [a[2], b[2]]) esquinas.push([x, y, z]);
      if (pegadaALaCamara(lente.origen, a, b) || pixelEn(lente, esquinas, ancho, alto) === undefined) continue;
      lista.push({ gpu, modelo: [0, 0, 0, 0], nivel: 0 });
      esquinas.forEach(p => { for (let k = 0; k < 3; k++) { a0[k] = Math.min(a0[k], p[k]); b0[k] = Math.max(b0[k], p[k]); } });
    }

    // Profundidad ajustada a la escena, para no perder precisión en los detalles.
    const centro = escalar(sumar(a0, b0), .5), radio = Math.hypot(...restar(b0, a0)) / 2, margen = m.plano ? 9 : .5;
    const hasta = producto(restar(lente.origen, centro), lente.atras);
    const cerca = Math.max(lente.distancia ? -1e3 : .05, hasta - radio - (m.plano ? 1 : .2)), lejos = hasta + radio + margen * 2;
    const camara = { u_ojo: lente.origen, u_derecha: lente.derecha, u_arriba: lente.arriba, u_atras: lente.atras,
      u_lente: [lente.foco, lente.cx, lente.cy, lente.distancia ?? 0], u_marco: [ancho, alto, cerca, lejos] };
    const focos = m.focos.slice(0, 16), ambiente = m.haces ? [.46, .42, 2.4] : [1, 1, 1.0];

    const escena = this.destino("escena", w, h, "muestras");
    gl.bindFramebuffer(gl.FRAMEBUFFER, escena.fbo);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
    const p = this.programa("escena", S.VERTICES, S.FRAGMENTOS);
    const plano = m.plano;
    const paso = plano ? (plano.ancho > 25 || plano.fondo > 25 ? 5 : 1) : 0;
    const comunes = { ...camara, u_luz: sombras.matriz, u_principal: luzPrincipal, u_texel: sombras.texel, u_ambiente: ambiente };
    this.usar(p, comunes);
    this.unir(p, "u_sombras", 1, sombras.textura);
    this.focos(p, focos);
    gl.uniform1i(p.u("u_textura"), 0);
    let laminas = false;
    for (const { gpu, modelo, nivel } of lista) {
      if (nivel < 0) continue;
      const visto = this.nivelDe(gpu, nivel);
      cuadro.triangulos += visto.cuenta / 3; cuadro.llamadas += visto.grupos.length;
      gl.uniform4fv(p.u("u_modelo"), modelo);
      gl.uniform4f(p.u("u_rejilla"), gpu === escenario ? paso : 0, plano?.ancho ?? 1, plano?.fondo ?? 1, m.guias ? 1 : 0);
      gl.bindVertexArray(visto.vao);
      for (const g of visto.grupos) {
        const t = g.textura === PANTALLA && m.haces ? PANTALLA_ENCENDIDA : g.textura;
        gl.bindTexture(gl.TEXTURE_2D, t ? this.textura(t) : this.vacia);
        if (t?.doble) { gl.disable(gl.CULL_FACE); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); laminas = true; } else { gl.enable(gl.CULL_FACE); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); }
        gl.drawElements(gl.TRIANGLES, g.cuenta, gl.UNSIGNED_INT, g.inicio * 4);
      }
    }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    if (laminas) {
      // Un triángulo en el fondo, visible solo donde ya hay algo delante.
      this.usar(this.programa("opaco", S.OPACO_V, S.OPACO_F), {});
      gl.colorMask(false, false, false, true); gl.depthMask(false); gl.depthFunc(gl.GREATER); gl.disable(gl.CULL_FACE);
      gl.bindVertexArray(this.nada); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.colorMask(true, true, true, true); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE);
    }
    if (plano) {
      const q = this.programa("suelo", S.SUELO_V, S.SUELO_F), z = nivel - .004;
      const [x0, y0, x1, y1] = [min[0] - margen, min[1] - margen, max[0] + margen, max[1] + margen];
      gl.bindBuffer(gl.ARRAY_BUFFER, this.suelo.bufer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z]), gl.DYNAMIC_DRAW);
      this.usar(q, { ...comunes, u_borde: [x0, y0, x1, y1], u_escena: [plano.ancho / 2, plano.fondo / 2, plano.ancho * .62 + 1.2, plano.fondo * .62 + 1.2] });
      this.unir(q, "u_sombras", 1, sombras.textura);
      this.focos(q, focos);
      gl.bindVertexArray(this.suelo.vao);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    if (focos.length) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE);
      const q = this.programa("haz", S.HAZ_V, S.HAZ_F), lentes = this.programa("lente", S.LENTE_V, S.LENTE_F);
      for (const f of focos) {
        const propios = { ...camara, u_origen: f.origen, u_destino: f.suelo, u_eje: f.lateral.slice(0, 2), u_radio: f.radio, u_color: f.canales };
        this.usar(q, propios);
        gl.bindVertexArray(this.cono.vao);
        gl.drawArrays(gl.TRIANGLES, 0, this.cono.cuenta);
        this.usar(lentes, { ...propios, u_radio: .62 });
        gl.bindVertexArray(this.cuadro);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      gl.disable(gl.BLEND); gl.depthMask(true);
    }

    // Resolver el suavizado de bordes en color y profundidad.
    const color = this.destino("color", w, h, "color"), profundidad = this.destino("profundidad", w, h, "profundidad");
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, escena.fbo);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, color.fbo);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, profundidad.fbo);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.CULL_FACE);

    const elegidos = m.seleccionado || m.resaltados?.size ? lista.filter(o => o.id !== undefined && (o.id === m.seleccionado || m.resaltados?.has(o.id))) : [];
    const mascara = this.destino("mascara", w, h, "mascara");
    if (elegidos.length) {
      gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, mascara.fbo);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendEquation(gl.MAX);
      const q = this.programa("mascara", S.VERTICES, S.MASCARA_F);
      this.usar(q, camara);
      this.unir(q, "u_profundidad", 0, profundidad.textura!);
      for (const elegido of elegidos) {
        gl.uniform4fv(q.u("u_modelo"), elegido.modelo);
        const visto = this.nivelDe(elegido.gpu, Math.max(0, elegido.nivel));
        gl.bindVertexArray(visto.vao);
        gl.drawElements(gl.TRIANGLES, visto.cuenta, gl.UNSIGNED_INT, 0);
      }
      gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
    }
    gl.disable(gl.DEPTH_TEST);
    const pasar = (fbo: WebGLFramebuffer | null, an: number, al: number, q: Programa, texturas: [string, WebGLTexture][], u: Record<string, number | readonly number[]>) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, an, al);
      this.usar(q, u);
      texturas.forEach(([nombre, t], i) => this.unir(q, nombre, i, t));
      gl.bindVertexArray(this.nada);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const marco = { u_lente: camara.u_lente, u_marco: camara.u_marco };
    const mitad = [Math.ceil(w / 2), Math.ceil(h / 2)] as const, cuarto = [Math.ceil(w / 4), Math.ceil(h / 4)] as const;
    const cruda = this.destino("oclusion", ...mitad, "gris"), suave = this.destino("oclusionSuave", w, h, "gris");
    pasar(cruda.fbo, ...mitad, this.programa("oclusion", S.PANTALLA_V, S.OCLUSION_F), [["u_profundidad", profundidad.textura!]], { ...marco, u_radio: m.plano ? .34 : Math.min(.34, radio * .22) });
    pasar(suave.fbo, w, h, this.programa("difuminar", S.PANTALLA_V, S.DIFUMINAR_F), [["u_oclusion", cruda.textura!], ["u_profundidad", profundidad.textura!]], marco);
    const claros = this.destino("claros", ...cuarto, "color"), borrosos = this.destino("borrosos", ...cuarto, "color");
    const brillo = this.programa("brillo", S.PANTALLA_V, S.BRILLO_F);
    pasar(claros.fbo, ...cuarto, brillo, [["u_color", color.textura!]], { u_paso: [0, 0] });
    // Pasos cortos primero: saltar puntos en la imagen sin difuminar deja una trama visible.
    for (const paso of m.haces ? [1, 1.5, 3] : [1]) {
      pasar(borrosos.fbo, ...cuarto, brillo, [["u_color", claros.textura!]], { u_paso: [paso / cuarto[0], 0] });
      pasar(claros.fbo, ...cuarto, brillo, [["u_color", borrosos.textura!]], { u_paso: [0, paso / cuarto[1]] });
    }
    pasar(null, w, h, this.programa("revelado", S.PANTALLA_V, S.REVELADO_F), [["u_color", color.textura!], ["u_oclusion", suave.textura!], ["u_brillo", claros.textura!], ["u_mascara", mascara.textura!]],
      { u_seleccion: elegidos.length ? 1 : 0, u_escala: densidad, u_luces: m.haces ? .55 : .10 });
    gl.bindVertexArray(null);
    // El aviso de pérdida llega después: sin esta consulta saldría un cuadro vacío.
    if (gl.isContextLost()) { this.perdido = true; return; }
    ultimo = cuadro;
    ctx.drawImage(this.lienzo, 0, 0, ancho, alto);

    // Liberar los modelos que llevan muchos cuadros fuera de la escena.
    if (this.turno % 120 === 0) for (const g of [...this.vivas]) if (this.turno - g.uso > 600) this.soltar(g);
  }

  private focos(p: Programa, focos: readonly FocoGl[]) {
    const { gl } = this;
    gl.uniform1i(p.u("u_focos"), focos.length);
    if (!focos.length) return;
    gl.uniform4fv(p.u("u_focoOrigen[0]"), focos.flatMap(f => [...f.origen, 0]));
    gl.uniform4fv(p.u("u_focoSuelo[0]"), focos.flatMap(f => [...f.suelo, f.radio]));
    gl.uniform3fv(p.u("u_focoColor[0]"), focos.flatMap(f => f.canales.map(c => c ** 1.6)));
    if (p.u("u_focoEje[0]")) gl.uniform2fv(p.u("u_focoEje[0]"), focos.flatMap(f => [f.lateral[0], f.lateral[1]]));
  }
}

/** Tarima, faldón plisado, cables como tubos y accesorios. Sin tarjeta gráfica: se prueba en Node. */
export function construirEscenario(m: Pick<MontajeGl, "plano" | "cables" | "paneles" | "colores">): Malla {
  const c = new Constructor(), rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  if (m.plano) {
    const { alturaEscenario: h } = m.plano;
    const tablero = { rugosidad: .5, metal: 0, tipo: ACABADO.tablero }, tela = { rugosidad: .92, metal: 0, tipo: ACABADO.tela };
    const canto = { rugosidad: .55, metal: 1, tipo: ACABADO.metal };
    for (const poligono of poligonosTarima(m.plano)) c.plano(poligono.map(([x, y]): Vector => [x, y, 0]), rgb(m.colores.piso), tablero);
    if (h > 0) {
      const ribete = Math.min(h * .25, .05), paño = rgb(m.colores.losa).map(x => x * .62);
      bordeTarima(m.plano).forEach(({ a: [ax, ay], b: [bx, by], frente }) => {
        const p: Vector = [ax, ay, 0], q: Vector = [bx, by, 0], largo = Math.hypot(q[0] - p[0], q[1] - p[1]), u = unidad(restar(q, p)), n: Vector = [u[1], -u[0], 0];
        const en = (s: number, z: number, sale: number): Vector => [p[0] + u[0] * s + n[0] * sale, p[1] + u[1] * s + n[1] * sale, z];
        // Perfil de aluminio del borde y, al frente, la línea que marca el lado del público.
        c.plano([en(0, -ribete, .006), en(largo, -ribete, .006), en(largo, 0, .006), en(0, 0, .006)], [104, 110, 118], canto);
        c.plano([en(0, 0, .006), en(largo, 0, .006), en(largo, 0, 0), en(0, 0, 0)], [104, 110, 118], canto);
        if (frente) c.plano([en(0, -ribete * .72, .0075), en(largo, -ribete * .72, .0075), en(largo, -ribete * .28, .0075), en(0, -ribete * .28, .0075)],
          rgb(m.colores.frente).map(x => x * .72), { rugosidad: .4, metal: 0, tipo: ACABADO.luz });
        // Pliegues de unos 14 cm que se abren hacia abajo.
        const pliegues = Math.max(2, Math.min(260, Math.round(largo / .14))), pasos = pliegues * 8, filas = [-ribete, -ribete - (h - ribete) * .35, -h];
        const onda = (i: number, k: number) => {
          const t = i / 8 * 2 * Math.PI, amplitud = [.007, .017, .026][k] * Math.min(1, h / .4) * (1 + .3 * Math.sin(i * .37));
          return -.022 + amplitud * Math.cos(t + .35 * Math.sin(i * .21) * k);
        };
        const punto = (i: number, k: number) => en(i / pasos * largo, filas[k], onda(i, k));
        const normal = (i: number, k: number) => {
          const d = (onda(i + 1, k) - onda(i - 1, k)) / (2 * largo / pasos);
          return unidad(sumar(n, escalar(u, -d)));
        };
        for (let k = 0; k < 2; k++) for (let i = 0; i < pasos; i++) {
          const fondo = (j: number) => paño.map(x => x * (.72 + .38 * Math.max(0, Math.cos(j / 8 * 2 * Math.PI) * .5 + .5)));
          c.poligono([punto(i, k + 1), punto(i + 1, k + 1), punto(i + 1, k), punto(i, k)], [normal(i, k + 1), normal(i + 1, k + 1), normal(i + 1, k), normal(i, k)],
            [fondo(i), fondo(i + 1), fondo(i + 1), fondo(i)], tela);
        }
      });
    }
  }
  const forros = ["#4d4760", "#36605d", "#6a553f", "#3a5878"], r = .0085, lados = 8;
  for (const { ruta, color } of m.cables) {
    const camino = ruta.filter((p, i) => !i || Math.hypot(...restar(p, ruta[i - 1])) > 1e-4);
    if (camino.length < 2) continue;
    let guia: Vector = [0, 0, 1];
    const aros = camino.map((p, i) => {
      const a = i ? unidad(restar(p, camino[i - 1])) : undefined, b = i + 1 < camino.length ? unidad(restar(camino[i + 1], p)) : undefined;
      let eje = a && b ? sumar(a, b) : (a ?? b)!;
      if (Math.hypot(...eje) < .05) eje = (b ?? a)!;
      eje = unidad(eje);
      let u = restar(guia, escalar(eje, producto(guia, eje)));
      if (Math.hypot(...u) < .1) u = cruz(eje, Math.abs(eje[0]) < .8 ? [1, 0, 0] : [0, 1, 0]);
      guia = u = unidad(u);
      const v = cruz(eje, u);
      return Array.from({ length: lados }, (_, k) => {
        const t = k * 2 * Math.PI / lados, n = sumar(escalar(u, Math.cos(t)), escalar(v, Math.sin(t)));
        return { n, p: sumar(sumar(p, [0, 0, r]), escalar(n, r)) };
      });
    });
    const tinta = rgb(forros[color % 4]);
    for (let i = 1; i < aros.length; i++) for (let k = 0; k < lados; k++) {
      const j = (k + 1) % lados, q = [aros[i - 1][k], aros[i - 1][j], aros[i][j], aros[i][k]];
      c.poligono(q.map(x => x.p), q.map(x => x.n), [tinta], { rugosidad: .45, metal: 0, tipo: ACABADO.mate });
    }
  }
  for (const { v, color, orden } of m.paneles) {
    if (!color.startsWith("#")) continue;
    const n = cruz(restar(v[1], v[0]), restar(v[2], v[0]));
    c.plano(n[2] < 0 ? [...v].reverse() : v, rgb(color), { rugosidad: .62, metal: 0, tipo: ACABADO.goma }, undefined, Math.max(0, orden) * .06);
  }
  return c.terminar();
}

/** Dibuja la escena sobre el lienzo 2D. Devuelve undefined si toca usar el dibujo por caras. */
export function escenaGl(ctx: CanvasRenderingContext2D, camara: Camara, ancho: number, alto: number, montaje: MontajeGl) {
  if (!habilitado || !camara.lente) return;
  const m = motor();
  if (!m) return;
  try {
    m.dibujar(ctx, camara.lente, ancho, alto, montaje);
  } catch (error) {
    console.error("3D realista:", error);
    habilitado = false;
    return;
  }
  if (m.perdido) return;
  const puestos = montaje.objetos.filter(o => m.lista(o.piezas, montaje.detalle)).map(({ elemento, piezas }) => ({ elemento, malla: m.mallaDe(piezas, montaje.detalle).malla }));
  return {
    pendiente: m.pendiente,
    siluetas: () => puestos.map(({ elemento: e, malla }) => ({ elemento: e,
      contorno: malla.extremos.map(p => camara.proyectar(sumar(giroZ(p, e.giro), [e.x, e.y, e.z]))).filter(p => p !== null) })),
    tocar: (punto: Pantalla) => tocar(puestos, camara.lente!, punto),
  };
}

/** Prepara modelos durante unos milisegundos sin dibujar. Devuelve true cuando ya están todos. */
export function adelantarMallas(objetos: readonly { piezas: Pieza[] }[], detalle: number, ms: number): boolean {
  const m = habilitado ? motor() : undefined, hasta = performance.now() + ms;
  if (!m) return true;
  for (const { piezas } of objetos) {
    if (!m.adelantar(piezas, detalle, hasta)) return false;
  }
  return true;
}

export function liberarPose(piezas: Pieza[]) { unico?.liberarPiezas(piezas); }
export function rehacerMallas() { unico?.rehacer(); }

/** Equipo más cercano bajo el cursor: rayo contra los triángulos. */
export function tocar(puestos: readonly { elemento: Elemento; malla: Malla }[], l: Lente, [x, y]: Pantalla): Elemento | undefined {
  const carta = sumar(escalar(l.derecha, (x - l.cx) / l.foco), escalar(l.arriba, (l.cy - y) / l.foco));
  const inicio = l.distancia ? sumar(l.origen, escalar(carta, l.distancia)) : l.origen, dir = l.distancia ? escalar(l.atras, -1) : restar(carta, l.atras);
  let mejor = Infinity, elegido: Elemento | undefined;
  for (const { elemento: e, malla } of puestos) {
    const o = giroZ(restar(inicio, [e.x, e.y, e.z]), -e.giro), d = giroZ(dir, -e.giro);
    let a = 0, b = mejor;
    for (let k = 0; k < 3; k++) {
      if (Math.abs(d[k]) < 1e-12) { if (o[k] < malla.min[k] || o[k] > malla.max[k]) b = -1; continue; }
      const u = (malla.min[k] - o[k]) / d[k], v = (malla.max[k] - o[k]) / d[k];
      a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v));
    }
    if (a > b) continue;
    const { posicion: p, indices } = malla;
    for (let i = 0; i < indices.length; i += 3) {
      const A = indices[i] * 3, B = indices[i + 1] * 3, C = indices[i + 2] * 3;
      const e1x = p[B] - p[A], e1y = p[B + 1] - p[A + 1], e1z = p[B + 2] - p[A + 2], e2x = p[C] - p[A], e2y = p[C + 1] - p[A + 1], e2z = p[C + 2] - p[A + 2];
      const hx = d[1] * e2z - d[2] * e2y, hy = d[2] * e2x - d[0] * e2z, hz = d[0] * e2y - d[1] * e2x, det = e1x * hx + e1y * hy + e1z * hz;
      if (det < 1e-14) continue;
      const sx = o[0] - p[A], sy = o[1] - p[A + 1], sz = o[2] - p[A + 2], u = (sx * hx + sy * hy + sz * hz) / det;
      if (u < 0 || u > 1) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
      if (v < 0 || u + v > 1) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) / det;
      if (t > 0 && t < mejor) { mejor = t; elegido = e; }
    }
  }
  return elegido;
}
