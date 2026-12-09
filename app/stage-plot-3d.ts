import { caja, equipo, limitesMontaje, montajeMusico, type Pieza } from "./stage-plot-equipo.ts";
import { contiene, crearCamara, cruz, escalar, giroZ, restar, sumar, unidad, type Camara, type Pantalla, type Vector, type Vista3d } from "./stage-plot-espacio.ts";
import { apoyoEnPiso, fotoEnRotulo, iluminarCara, rotuloVisible, ubicarRotulo, type Apoyo, type CajaRotulo } from "./stage-plot-acabado-3d.ts";
import { alturaMontada, musicoVisible, etiquetaElemento, tipos, type Elemento, type Plano } from "./stage-plot-modelo.ts";
import { doc, etiquetaDocumento, texto } from "./stage-plot-idioma.ts";
import { colorDeGrupo, conUnidad, dimensionesDelPlano } from "./stage-plot-lienzo.ts";
import { fotoEnVista } from "./stage-plot-simbolos.ts";

interface Cara {
  contorno: Vector[];
  profundidad: number;
  color: string;
  elemento?: Elemento;
}

interface Etiqueta extends CajaRotulo {
  elemento: Elemento;
}

interface Opciones {
  ancho: number;
  alto: number;
  etiquetas: boolean;
  guias: boolean;
  haces?: boolean;
  fotos?: boolean;
  musicos?: boolean;
  /** Sin tarima las alturas se miden desde el piso del salón. */
  sinTarima?: boolean;
  camaraFija?: Camara;
  seleccionado?: string;
  titulo?: string;
}

const hacesPorTipo = {
  luz: { apertura: 0.25, color: "#c1c6ff" }, parLed: { apertura: 0.31, color: "#6edaff" }, beam: { apertura: 0.085, color: "#aee5ff" },
  wash: { apertura: 0.42, color: "#bb99ff" }, blinder: { apertura: 0.48, color: "#ffd191" }, barraLed: { apertura: 0.27, color: "#86bdff" },
};

function representarHaces(ctx: CanvasRenderingContext2D, camara: Camara, plano: Plano) {
  for (const equipo of plano.elementos) {
    if (!Object.hasOwn(hacesPorTipo, equipo.tipo)) continue;
    const { apertura, color } = hacesPorTipo[equipo.tipo as keyof typeof hacesPorTipo];
    const origen = sumar([equipo.x, equipo.y, equipo.z + equipo.alto * 0.56], giroZ([0, -equipo.fondo / 2, 0], equipo.giro));
    const frente = giroZ([0, -1, 0], equipo.giro);
    const lateral = giroZ([1, 0, 0], equipo.giro);
    const avance = Math.max(1.2, origen[2] * 0.88);
    const suelo = sumar([origen[0], origen[1], 0.007], escalar(frente, avance));
    if (suelo[0] < 0 || suelo[0] > plano.ancho || suelo[1] < 0 || suelo[1] > plano.fondo) suelo[2] = -plano.alturaEscenario + 0.007;
    const radio = avance * apertura;
    const emisor = camara.proyectar(origen);
    const centro = camara.proyectar(suelo);
    const izq = camara.proyectar(sumar(suelo, escalar(lateral, -radio)));
    const der = camara.proyectar(sumar(suelo, escalar(lateral, radio)));
    if (!emisor || !centro || !izq || !der || Math.hypot(emisor[0] - centro[0], emisor[1] - centro[1]) < 1) continue;
    const gradiente = ctx.createLinearGradient(emisor[0], emisor[1], centro[0], centro[1]);
    gradiente.addColorStop(0, color + "62");
    gradiente.addColorStop(1, color + "06");
    trazado(ctx, [emisor, izq, der]);
    ctx.fillStyle = gradiente;
    ctx.fill();
    const huella: Vector[] = [];
    for (let i = 0; i < 20; i++) {
      const angulo = 2 * Math.PI * i / 20;
      const destino = sumar(suelo, sumar(escalar(lateral, radio * Math.cos(angulo)), escalar(frente, radio * Math.sin(angulo) * 1.3)));
      const punto = camara.proyectar(destino);
      if (punto) huella.push(punto);
    }
    if (huella.length !== 20) continue;
    trazado(ctx, huella);
    ctx.fillStyle = color + "18";
    ctx.fill();
    ctx.strokeStyle = color + "75";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
}

function trazado(ctx: CanvasRenderingContext2D, contorno: Vector[]) {
  ctx.beginPath();
  ctx.moveTo(contorno[0][0], contorno[0][1]);
  for (const [x, y] of contorno.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
}

function linea(ctx: CanvasRenderingContext2D, camara: Camara, a: Vector, b: Vector, color: string, ancho = 1) {
  const inicio = camara.proyectar(a);
  const fin = camara.proyectar(b);
  if (!inicio || !fin) return;
  ctx.beginPath();
  ctx.moveTo(inicio[0], inicio[1]);
  ctx.lineTo(fin[0], fin[1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = ancho;
  ctx.stroke();
}

function superficie(camara: Camara, piezas: Pieza[], elemento?: Elemento): Cara[] {
  const caras: Cara[] = [];
  for (const pieza of piezas) {
    const proyectados = pieza.vertices.map(camara.proyectar);
    const rgb = Number.parseInt(pieza.color.slice(1), 16);
    const color = [rgb >> 16, (rgb >> 8) & 255, rgb & 255];
    for (const indices of pieza.caras) {
      const [a, b, c] = indices.map(i => pieza.vertices[i]);
      const normal = unidad(cruz(restar(b, a), restar(c, a)));
      if (!camara.visible(normal, a)) continue;
      const contorno = indices.map(i => proyectados[i]);
      if (contorno.some(punto => punto === null)) continue;
      const vertices = contorno as Vector[];
      const colores = iluminarCara(color, normal, pieza.brillo);
      caras.push({ contorno: vertices, profundidad: vertices.reduce((total, p) => total + p[2], 0) / vertices.length,
        color: `rgb(${colores.join(",")})`, elemento });
    }
  }
  return caras;
}

function pintarCaras(ctx: CanvasRenderingContext2D, caras: Cara[], seleccionado?: string) {
  caras.sort((a, b) => b.profundidad - a.profundidad);
  for (const cara of caras) {
    trazado(ctx, cara.contorno);
    ctx.fillStyle = cara.color;
    ctx.fill();
    const activo = cara.elemento && cara.elemento.id === seleccionado;
    ctx.strokeStyle = activo ? "#64e6ff9e" : cara.color;
    ctx.lineWidth = activo ? 0.78 : 0.6;
    ctx.stroke();
  }
}

function pintarApoyo(ctx: CanvasRenderingContext2D, camara: Camara, { x, y, radioX, radioY }: Apoyo) {
  const centro = camara.proyectar([x, y, 0]);
  const ejeX = camara.proyectar([x + radioX * 1.47, y, 0]);
  const ejeY = camara.proyectar([x, y + radioY * 1.47, 0]);
  if (!centro || !ejeX || !ejeY) return;
  ctx.save();
  ctx.transform(ejeX[0] - centro[0], ejeX[1] - centro[1], ejeY[0] - centro[0], ejeY[1] - centro[1], centro[0], centro[1]);
  const sombra = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  sombra.addColorStop(0, "#080d15ae");
  sombra.addColorStop(.63, "#080d156c");
  sombra.addColorStop(1, "#080d1500");
  ctx.fillStyle = sombra;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function piso(ctx: CanvasRenderingContext2D, camara: Camara, plano: Plano, visible: boolean, apoyos: readonly Apoyo[]) {
  const { ancho, fondo, alturaEscenario } = plano;
  const z = -alturaEscenario - 0.002;
  const alcance = Math.max(ancho, fondo) * 0.46;
  const paso = ancho > 25 || fondo > 25 ? 5 : 1;
  for (let x = -Math.ceil(alcance / paso) * paso; x <= ancho + alcance; x += paso) {
    if (visible) linea(ctx, camara, [x, -alcance, z], [x, fondo + alcance, z], x % (paso * 5) === 0 ? "#294353" : "#1d303e", 0.8);
  }
  for (let y = -Math.ceil(alcance / paso) * paso; y <= fondo + alcance; y += paso) {
    if (visible) linea(ctx, camara, [-alcance, y, z], [ancho + alcance, y, z], y === 0 ? "#315461" : "#1d303e", 0.8);
  }
  // La losa y el canto frontal delimitan la plataforma principal.
  if (alturaEscenario > 0) {
    pintarCaras(ctx, superficie(camara, [caja(ancho / 2, fondo / 2, -alturaEscenario, ancho, fondo, alturaEscenario, "#344051")]));
  }
  const esquinas: Vector[] = [[0, 0, 0], [ancho, 0, 0], [ancho, fondo, 0], [0, fondo, 0]];
  const techo = esquinas.map(camara.proyectar);
  if (techo.every(punto => punto !== null)) {
    trazado(ctx, techo as Vector[]);
    const borde = camara.proyectar([ancho / 2, 0, 0]);
    const fondoPiso = camara.proyectar([ancho / 2, fondo, 0]);
    ctx.fillStyle = "#454c56";
    if (borde && fondoPiso && Math.hypot(borde[0] - fondoPiso[0], borde[1] - fondoPiso[1]) > 1) {
      const luz = ctx.createLinearGradient(borde[0], borde[1], fondoPiso[0], fondoPiso[1]);
      luz.addColorStop(0, "#4b515a");
      luz.addColorStop(0.55, "#454b54");
      luz.addColorStop(1, "#343e4c");
      ctx.fillStyle = luz;
    }
    ctx.fill();
    ctx.save();
    ctx.clip();
    if (visible) {
      for (let x = paso; x < ancho; x += paso) linea(ctx, camara, [x, 0, 0], [x, fondo, 0], "#86a3bb38", 0.65);
      for (let y = paso; y < fondo; y += paso) linea(ctx, camara, [0, y, 0], [ancho, y, 0], "#86a3bb38", 0.65);
    }
    for (const apoyo of apoyos) pintarApoyo(ctx, camara, apoyo);
    ctx.restore();
  }
  esquinas.forEach((p, i) => linea(ctx, camara, p, esquinas[(i + 1) % 4], i === 0 ? "#57c3df" : "#62778f", i === 0 ? 2.2 : 0.85));
}

function etiquetas(ctx: CanvasRenderingContext2D, camara: Camara, elementos: Elemento[], opciones: Opciones,
  frente: boolean, siluetas: readonly CajaRotulo[]): Etiqueta[] {
  const dibujadas: Etiqueta[] = [];
  const { ancho, alto, seleccionado, titulo } = opciones;
  ctx.font = `600 ${ancho > 1000 ? 13 : 11}px Inter, 'Segoe UI', sans-serif`;
  const ocupadas = [...siluetas];
  const posiciones = elementos.filter(elemento => rotuloVisible(elemento.id === seleccionado, opciones.etiquetas)).map(elemento => {
    const montaje = montajeMusico(elemento, opciones.musicos);
    const altura = elemento.tipo === "saxofonista" && !musicoVisible(elemento, opciones.musicos)
      ? limitesMontaje(elemento, 0, opciones.musicos).max[2] : alturaMontada(elemento);
    if (!montaje && !(elemento.tipo === "saxofonista" && musicoVisible(elemento, opciones.musicos)))
      return { elemento, altura, marca: camara.proyectar([elemento.x, elemento.y, elemento.z + altura]) };
    const proyectar = (p: Vector) => camara.proyectar(sumar(giroZ(p, elemento.giro), [elemento.x, elemento.y, elemento.z]));
    const coronilla = montaje?.coronilla ?? [0,0,altura] as Vector;
    const marca = proyectar(coronilla);
    const debajo = proyectar(sumar(coronilla, [0,0,-.22]));
    if (marca && debajo) {
      const radio = Math.max(6, Math.hypot(marca[0] - debajo[0], marca[1] - debajo[1]) * .66);
      ocupadas.push({ x: (marca[0] + debajo[0]) / 2 - radio, y: (marca[1] + debajo[1]) / 2 - radio, ancho: radio * 2, alto: radio * 2 });
    }
    return { elemento, marca, altura: montaje ? limitesMontaje(elemento, 0, opciones.musicos).max[2] : altura };
  });
  posiciones.sort((a, b) => Number(b.elemento.id === seleccionado) - Number(a.elemento.id === seleccionado) || (a.marca?.[2] ?? 0) - (b.marca?.[2] ?? 0));

  for (const { elemento, marca, altura } of posiciones) {
    const activo = elemento.id === seleccionado;
    const foto = fotoEnRotulo(activo, opciones.fotos ?? false, musicoVisible(elemento, opciones.musicos), titulo !== undefined)
      ? fotoEnVista(elemento)?.imagen : undefined;
    if (!marca) continue;
    if (marca[0] < 0 || marca[0] > ancho || marca[1] < 0 || marca[1] > alto) continue;
    const base = titulo === undefined ? etiquetaElemento(elemento, true) : etiquetaDocumento(elemento, true, opciones.musicos);
    const nombre = elemento.grupo ? `${base} · ${elemento.grupo}` : base;
    const inicioTexto = foto ? 47 : 12;
    const cota = frente ? `${conUnidad(elemento.z + altura)} ${texto(opciones.sinTarima ? "sobrePiso" : "sobreTarima", titulo !== undefined)}` : "";
    const altoEtiqueta = frente ? 34 : foto ? 33 : 19;
    const w = Math.min(ancho - 10, foto ? 300 : 270, Math.max(ctx.measureText(nombre).width, ctx.measureText(cota).width) + inicioTexto + 9);
    const caja = ubicarRotulo([marca[0], marca[1]], { ancho: w, alto: altoEtiqueta }, { ancho, alto, arriba: titulo === undefined ? 5 : 67 }, ocupadas);
    if (caja) {
      const { x, y } = caja;
      const acento = activo ? "#91ebff" : tipos[elemento.tipo].color;
      ctx.beginPath();
      ctx.moveTo(marca[0], marca[1]);
      ctx.lineTo(Math.max(x, Math.min(x + w, marca[0])), Math.max(y, Math.min(y + altoEtiqueta, marca[1])));
      ctx.strokeStyle = activo ? "#91ebff" : "#89a0b982";
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(x, y, w, altoEtiqueta, 4);
      ctx.fillStyle = activo ? "#194252" : "#121c2bea";
      ctx.fill();
      ctx.strokeStyle = activo ? "#67d5ee" : "#526475";
      ctx.stroke();
      if (elemento.grupo) {
        ctx.fillStyle = colorDeGrupo(elementos, elemento.grupo);
        ctx.fillRect(x, y + 3, 3, altoEtiqueta - 6);
      }
      if (foto) {
        const escala = Math.min(35 / foto.naturalWidth, 26 / foto.naturalHeight);
        const wFoto = foto.naturalWidth * escala, hFoto = foto.naturalHeight * escala;
        ctx.fillStyle = "#e9eef3";
        ctx.fillRect(x + 4, y + 3, 37, 27);
        ctx.drawImage(foto, x + 4 + (37 - wFoto) / 2, y + (altoEtiqueta - hFoto) / 2, wFoto, hFoto);
      } else {
        ctx.fillStyle = acento;
        ctx.fillRect(x + 5, y + 8, 3, 3);
      }
      ctx.fillStyle = activo ? "#eeffff" : "#dbe7f4";
      ctx.textAlign = "left";
      let texto = nombre;
      while (texto.length > 2 && ctx.measureText(texto).width > w - inicioTexto - 6) texto = texto.endsWith("…") ? texto.slice(0, -2) + "…" : texto.slice(0, -1) + "…";
      ctx.fillText(texto, x + inicioTexto, y + (frente ? 13 : altoEtiqueta / 2 + 4), w - inicioTexto - 6);
      if (frente) {
        ctx.fillStyle = "#a9c8d9";
        ctx.fillText(cota, x + inicioTexto, y + 27, w - inicioTexto - 6);
      }
      ocupadas.push(caja);
      dibujadas.push({ ...caja, elemento });
    }
  }
  return dibujadas;
}

function zonaDeObjeto(caras: readonly Cara[]): CajaRotulo[] {
  const tipo = caras[0]?.elemento?.tipo;
  if (!tipo || tipo === "tarima" || tipo === "alfombra" || tipo === "led" || tipo === "truss") return [];
  let izq = Infinity, arriba = Infinity, der = -Infinity, abajo = -Infinity;
  for (const cara of caras) for (const [x, y] of cara.contorno) {
    izq = Math.min(izq, x);
    der = Math.max(der, x);
    arriba = Math.min(arriba, y);
    abajo = Math.max(abajo, y);
  }
  const ancho = Math.min(130, (der - izq) * .82), alto = Math.min(108, (abajo - arriba) * .86);
  return [{ x: (izq + der - ancho) / 2, y: (arriba + abajo - alto) / 2, ancho, alto }];
}

export function dibujar3d(ctx: CanvasRenderingContext2D, plano: Plano, vista: Vista3d, opciones: Opciones) {
  const { ancho, alto, titulo } = opciones;
  const musicos = opciones.musicos ?? plano.mostrarMusicos ?? true;
  const volumenes: Vector[] = [];
  for (const e of plano.elementos) if (musicoVisible(e, musicos) && e.tipo !== "saxofonista") {
    const { min,max } = limitesMontaje(e);
    for (const x of [min[0],max[0]]) for (const y of [min[1],max[1]]) for (const z of [min[2],max[2]])
      volumenes.push(sumar(giroZ([x,y,z],e.giro),[e.x,e.y,e.z]));
  }
  const camara = opciones.camaraFija ?? crearCamara(plano, vista, ancho, alto, volumenes);
  const objetos = plano.elementos.map(elemento => ({ elemento, piezas: equipo(elemento, musicos) }));
  const apoyos: Apoyo[] = [];
  for (const { elemento, piezas } of objetos) {
    if (elemento.tipo === "tarima" || elemento.tipo === "alfombra") continue;
    const apoyo = apoyoEnPiso(piezas);
    if (apoyo) apoyos.push(apoyo);
  }
  const fondo = ctx.createRadialGradient(ancho * 0.5, alto * 0.37, 2, ancho * 0.5, alto * 0.47, Math.max(ancho, alto) * 0.71);
  fondo.addColorStop(0, "#203246");
  fondo.addColorStop(0.58, "#111d2a");
  fondo.addColorStop(1, "#090f19");
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, ancho, alto);
  piso(ctx, camara, plano, opciones.guias, apoyos);
  const frente = camara.proyectar([plano.ancho / 2, -0.44, -plano.alturaEscenario]);
  if (frente) {
    ctx.font = "600 11px Inter, 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#8cd8e9";
    const enDocumento = titulo !== undefined;
    ctx.fillText(texto("frente", enDocumento), frente[0], Math.min(alto - 9, frente[1] + 19));
    // Izquierda y derecha se leen desde el público.
    const izquierda = camara.proyectar([0, -0.44, -plano.alturaEscenario]);
    const derecha = camara.proyectar([plano.ancho, -0.44, -plano.alturaEscenario]);
    if (izquierda && derecha && derecha[0] - izquierda[0] > (enDocumento ? 420 : 220)) {
      ctx.fillText(texto("izquierda", enDocumento), izquierda[0], Math.min(alto - 9, izquierda[1] + 19));
      ctx.fillText(texto("derecha", enDocumento), derecha[0], Math.min(alto - 9, derecha[1] + 19));
    }
  }
  if (opciones.haces) representarHaces(ctx, camara, plano);
  const porObjeto = objetos.map(({ elemento, piezas }) => superficie(camara, piezas, elemento));
  const caras = porObjeto.flat();
  pintarCaras(ctx, caras, opciones.seleccionado);
  const siluetas = opciones.etiquetas || opciones.seleccionado ? porObjeto.flatMap(zonaDeObjeto) : [];
  const placas = etiquetas(ctx, camara, plano.elementos, { ...opciones, musicos, sinTarima: plano.alturaEscenario === 0 }, vista.modo === "frente", siluetas);
  if (titulo !== undefined) {
    ctx.textAlign = "left";
    ctx.font = "700 26px Inter, 'Segoe UI', sans-serif";
    ctx.fillStyle = "#e6f1ff";
    ctx.fillText(titulo, 26, 36, ancho - 52);
    ctx.font = "500 13px Inter, 'Segoe UI', sans-serif";
    ctx.fillStyle = "#8ad9e8";
    ctx.fillText(`M-Sound · ${dimensionesDelPlano(plano, true)}`, 26, 58);
  }
  return {
    camara,
    seleccionar(punto: Pantalla) {
      const [x, y] = punto;
      const placa = placas.find(p => x >= p.x && x < p.x + p.ancho && y >= p.y && y < p.y + p.alto);
      if (placa) return placa.elemento;
      for (let i = caras.length - 1; i >= 0; i--) {
        if (contiene(punto, caras[i].contorno)) return caras[i].elemento;
      }
      return undefined;
    },
  };
}
