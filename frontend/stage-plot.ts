import { atajosPasarela, formasPasarela, formasTarima, MAX_PASARELA, MAX_PASARELAS, MIN_PASARELA, nombresAtajo, nombresFormaTarima, nombresPieza, piezasDeAtajo, type FormaTarima, type Pasarela } from "./stage-plot-tarima.ts";
import "./version-nueva.ts";
import { ajustarTallaSaxo } from "./stage-plot-biblioteca-musicos.ts";
import { iniciarPerfiles } from "./stage-plot-editor-musicos.ts";
import { uuid } from "./huella.ts";
import { sinLoQueTapaDeFrente, musicoVisible,
  CLAVE_PLANO, esCubierta, sePisa, MAX_CANAL, MAX_CANTIDAD_RIDER, MAX_EQUIPOS_RIDER, MAX_ETIQUETA, seccionesRider, type EquipoRider, type RiderPropio, type SeccionRider, MAX_ELEMENTOS, MAX_ENTRADAS, MAX_FOTO, MAX_SALIDAS, MAX_Z, PASO_REJILLA, capaVisible, cabeEnPlano, coordenada, elementoNuevo, limitesPlano, pisoEn,
  esFotoLocal, esRiderBackline, etiquetaElemento, gruposEquipo, inventarioPlano, leerPlano, listaCanales, numeroDisponible, planoDemostracion3d,
  AREA_MINIMA, areaValida, girarGrupo, planoNuevo, planoVisible, recortarPlano, salidaNueva, salidasDeConsola, esTipoSalida, esModoSalida, modosSalida, tipos, tiposSalida, type Elemento, type Entrada, type GrupoEquipo, type Plano, type Tipo,
  MAX_RECINTO, moverCanalEnMezclas, textosDocumento, esPie, pieDelElemento, pies, estaturaInicial, posturaDeMusico, posturasDe, tieneMusico, zDeApoyo, nombreReferencia,
  acusticaDePie, aparienciaCompleta, aparienciaInicial, aparienciasRapidas, barbas, coloresCabello, coloresZapatos, disenosMusico, estilosCabello, expresiones, formasLabios, formasOjos, formasRostro, cortes, gorros, narices, prendas, siluetas, telas, tonosPiel,
  type Apariencia, type PuntoEscucha, enEscenario, densidadDePublico, densidades, espacioQueTapaPublico, esTipoPublico, formaDePublico, formasConAncho, formasConLado, formasPublico, type Zonas, recortarTexto,
} from "./stage-plot-modelo.ts";
import { puestos, aligerarPaginas, desdeElCentro, paginasDeCerca, zonasDeCerca } from "./stage-plot-cerca.ts";
import { conNumerosDelDocumento, coordenadasEscenario, conUnidad as medidaConUnidad, dibujarPlano, distanciaEntre, type Medicion, elementoEnPunto, elementosEnRectangulo, dimensionesDelPlano, manijaGiro, textoAforo, metros, usarUnidad, vistaPlano } from "./stage-plot-lienzo.ts";
import { acercarCamara, aplicarCamara, camaraEncuadrada, centroYDistancia, factorDeRueda, limitarCamara, rectanguloEntre, zoomMaximo, zoomMinimo, type Punto2d } from "./stage-plot-camara-2d.ts";
import { agruparSeleccion, bloqueDeSeleccion, copiarEnEspejo, duplicarSeleccion, eliminarSeleccion, moverSeleccion, ordenarSeleccion, unidadesDeSeleccion, type Alineacion, type Eje } from "./stage-plot-seleccion.ts";
import { ajustesCableado, filasDePatch, MAX_PUERTO, puertoDisponible, soltarPatchSinCaja } from "./stage-plot-cableado.ts";
import { cotaValida, longitudCota, MAX_COTAS } from "./stage-plot-cotas.ts";
import { canalesDeHoja, distribuirHoja, leerHoja, referenciasHoja } from "./stage-plot-hoja.ts";
import { cargueCsv, construirGuia, identificarGuia, listaDeCargue, reconocerVersion, revisionAnterior } from "./stage-plot-guia.ts";
import { avisoEscala, laminasPlanta } from "./stage-plot-lamina.ts";
import { dibujar3d } from "./stage-plot-3d.ts";
import { glDisponible, rehacerMallas, usarGl } from "./stage-plot-gl.ts";
import { pedidoDeMusicos } from "./stage-plot-figura.ts";
import { cargarPersonas, faltaronLaminas, type GrupoMusicos } from "./stage-plot-personas.ts";
import { csvDeConsola } from "./stage-plot-consola.ts";
import { cargarImagenesDelPlano } from "./stage-plot-imagenes.ts";
import { doc, pantalla, idiomaActual, etiquetaDocumento, nombreEnListaDeCanales, pieEnDocumento, tipoDeSalida, traducirNombre, usarIdioma, type Idioma } from "./stage-plot-idioma.ts";
import { vistaInicial, type Vista3d } from "./stage-plot-espacio.ts";
import { cajaDeElementos, camaraDe, clavesCamara, copiarVista, nombresCamara, type ClaveCamara } from "./stage-plot-camaras.ts";
import { juntarLaminas, laminaCliente, orientacionPresentacion, type Opcion } from "./stage-plot-presentacion.ts";
import { CLAVE_VERSIONES, MAX_VERSIONES, compararPlanos, crearVersion, esEstadoVersion, estadosVersion, leerVersiones, type Version } from "./stage-plot-versiones.ts";
import { calcularRetardos, esCaja, crearSerieDeAltavoces, formasDeSerie, nombreDeGrupoLibre, tiposDeSerie, type FormaDeSerie, type TipoDeSerie } from "./stage-plot-colocacion.ts";
import { apoyarEnTarimas, arrastrarEn3d, capturarPosturas, editarTarima, girarConCarga, moverEnGrupo, redimensionar, restaurarPosturas, type Postura } from "./stage-plot-movimiento.ts";
import { ajustesDeEnergia, cargasPorCircuito, vatiosTotales } from "./stage-plot-energia.ts";
import { ubicarPista } from "./stage-plot-pista.ts";
import { medioTramo, acomodarMovidos, colgadosDe, colgar, colgarConLugar, conColgados, enEjesDe, esSoporte, huecoLibre, puedeColgar, repartirColgados, soporteCercano, soporteDe, soporteElegido } from "./stage-plot-colgado.ts";
import { aplicarPantalla, moduloInicial, pantallaPara, repartoDeModulos, type PantallaLed } from "./stage-plot-modulos.ts";
import { cambiarPantalla, cantidadDeLuces, esLuz, lucesDe, lucesIguales, nombreDePantalla, pantallaDeCatalogo, repartirLuces } from "./stage-plot-sitio.ts";
import { cambiarArreglo, editarArreglos, editarLados, ladosDe, parejaDe, separarPareja, unirPareja } from "./stage-plot-pareja.ts";
import { crearPortico, nombreDeEstructura, desnivelDeTorres, editarPortico, errorDePortico, medidasDePortico, medidasInicialesCubo, medidasInicialesPortico, piezasDe, porticoDe, porticosDe, rangosPortico, separarPortico, type CampoPortico, type ErrorPortico, type PedidoPortico } from "./stage-plot-portico.ts";
import { analizarPlano } from "./banco3d-analisis.ts";
import { repartirPersonas } from "./stage-plot-reparto.ts";
import { Historial } from "./stage-plot-historial.ts";
import { aplicarListaDeCanales } from "./stage-plot-lista.ts";
import { VisorStage3d } from "./stage-plot-visor.ts";
import { dibujarIlustracion, tieneSilueta } from "./stage-plot-ilustraciones.ts";
import { cargarFotos, cargarFotosPropias, creditosDeFotos, fotoDeEquipo, type CreditoFoto } from "./stage-plot-simbolos.ts";
import { conjuntos, conMicrofonos, crearConjunto, crearSistemaPA, escenarios, planoDeEscenario, sistemasPA } from "./stage-plot-conjuntos.ts";
import { montajeCharanga } from "./stage-plot-charanga.ts";
import { nombreRiderEnIngles, elementoBackline, listasBackline, referenciaDeEquipo } from "./stage-plot-backline.ts";
import { estadoDeFila, canalesLibresDelRider, conCanalesVacios, copiarRider, faltaMicrofono, inventarioDelRider, leerCanales, riderDelPlano, textoDeCanales, tiposDeSeccion, titulosSeccion, type FilaRider } from "./stage-plot-rider.ts";
import { alturaParalInicial, arregloDeModelo, catalogoComercial, conParal, esDBR12, fichaComercial, medidasDBR12, medidasDeFabricante, nombreComercial } from "./stage-plot-marcas.ts";
import { LIMITE_FICHA, leerFicha, proponerFicha, type FichaMusico } from "./stage-plot-ficha.ts";
import { ampliarAlFrente, EquipoSinCatalogo, prepararAdiciones } from "./stage-plot-asistente.ts";
import { encajeDeMezcla, esHallazgoDeCanales, paresEncimados, resumenRevision, revisarPlano, type Gravedad, type Hallazgo, type ParEncimado } from "./stage-plot-revision.ts";
import { conectarNube } from "./stage-plot-nube.ts";
import { enModoSimple, iniciarModoSimple } from "./stage-plot-simple.ts";
import { detalleArreglo, repartoDeCajas, esSistemaPA, rolesPAEnIngles, ALTURA_COLGADO_INICIAL, AVISO_ESQUEMA_PA, MAX_CAJAS_ARREGLO, arregloInicial, clonarArreglo, conCajas, esRolPA, etiquetaConRol, geometriaArreglo, leerAngulos, palabrasDeBusqueda, rolesDe, rolesPA, textoAngulos, tieneRoles } from "./stage-plot-line-array.ts";

function control<T extends HTMLElement>(id: string): T {
  const nodo = document.getElementById(id);
  if (!nodo) throw new Error(`Falta el control ${id}.`);
  return nodo as T;
}

const nombre = control<HTMLInputElement>("nombre-plano");
const ancho = control<HTMLInputElement>("ancho-plano");
const fondo = control<HTMLInputElement>("fondo-plano");
const altura = control<HTMLInputElement>("altura-plano");
const publico = control<HTMLInputElement>("publico-plano");
const publicoActivo = control<HTMLInputElement>("publico-activo");
const alrededorActivo = control<HTMLInputElement>("alrededor-activo");
const ladoIzquierdo = control<HTMLInputElement>("izquierda-plano");
const ladoDerecho = control<HTMLInputElement>("derecha-plano");
const formaPublico = control<HTMLSelectElement>("forma-publico");
const ladoPublico = control<HTMLSelectElement>("lado-publico");
const anchoPublico = control<HTMLInputElement>("ancho-publico");
const tipoPublico = control<HTMLSelectElement>("tipo-publico");
const densidadPublico = control<HTMLInputElement>("densidad-publico");
const pasilloPublico = control<HTMLInputElement>("pasillo-publico");
const preferencialPublico = control<HTMLInputElement>("preferencial-publico");
const atras = control<HTMLInputElement>("atras-plano");
const adelante = control<HTMLInputElement>("adelante-plano");
const rejilla = control<HTMLInputElement>("ajustar-rejilla");
const notas = control<HTMLTextAreaElement>("notas-plano");
const seleccion = control<HTMLSelectElement>("elementos-plano");
const etiqueta = control<HTMLInputElement>("etiqueta-elemento");
const x = control<HTMLInputElement>("x-elemento");
const y = control<HTMLInputElement>("y-elemento");
const z = control<HTMLInputElement>("z-elemento");
const alturaSoporte = control<HTMLInputElement>("altura-soporte");
const campoGiro = control<HTMLInputElement>("giro-elemento");
const rotacion = control<HTMLFieldSetElement>("rotacion-objeto");
const deslizadorGiro = control<HTMLInputElement>("giro-deslizador");
const lecturaGiro = control<HTMLOutputElement>("giro-lectura");
const propiedades3d = [[z, "z"],
  [control<HTMLInputElement>("ancho-elemento"), "ancho"], [control<HTMLInputElement>("fondo-elemento"), "fondo"],
  [control<HTMLInputElement>("alto-elemento"), "alto"]] as const;
const notasElemento = control<HTMLTextAreaElement>("notas-elemento");
const entradas = control("entradas-elemento");
const archivo = control<HTMLInputElement>("archivo-plano");
const lienzo = control<HTMLCanvasElement>("lienzo-plano");
const lienzo3d = control<HTMLCanvasElement>("lienzo-3d");
const estado = control("estado-plano");
const botonAgregarEntrada = control<HTMLButtonElement>("agregar-entrada");

const CLAVE_UNIDAD = "msound:stage-plot:unidad";
const unidadVista = control<HTMLSelectElement>("unidad-vista");
try {
  if (localStorage.getItem(CLAVE_UNIDAD) === "ft") unidadVista.value = "ft";
} catch { /* Sin almacenamiento local se usan metros. */ }
usarUnidad(unidadVista.value === "ft" ? "ft" : "m");

let temporizadorAviso: ReturnType<typeof setTimeout> | undefined;
let revisionPendiente: ReturnType<typeof setTimeout> | undefined;
// El aviso es una notificación flotante: los mensajes normales se retiran solos; los errores quedan hasta el siguiente aviso.
/** Atajo de una letra: solo sobre el escenario o en el panel del elemento, sin Ctrl/Alt/Cmd, fuera de campos de texto y sin diálogos abiertos.
 * Las listas del panel del elemento aceptan el atajo, para seguir girando o cambiando músicos tras usarlas. */
function teclaDeAtajo(evento: KeyboardEvent) {
  if (evento.ctrlKey || evento.altKey || evento.metaKey || evento.isComposing) return false;
  const destino = evento.target;
  if (!(destino instanceof Element) || !destino.closest(".plot-superficie, .plot-inspector")) return false;
  if (destino instanceof HTMLTextAreaElement || (destino instanceof HTMLElement && destino.isContentEditable)) return false;
  if (destino instanceof HTMLInputElement && !["checkbox", "radio", "range", "button", "color"].includes(destino.type)) return false;
  return !document.querySelector("dialog[open]");
}

const sitioAviso = document.createComment("Avisos del plano");
estado.before(sitioAviso);
function avisar(mensaje: string, error = false) {
  sitioAviso.after(estado);
  clearTimeout(temporizadorAviso);
  estado.textContent = mensaje;
  estado.dataset.error = String(error);
  if (mensaje && error) {
    const cerrar = document.createElement("button");
    cerrar.type = "button";
    cerrar.textContent = "Cerrar";
    cerrar.setAttribute("aria-label", "Cerrar el aviso");
    const origen = document.activeElement;
    const zona = origen?.closest(".plot-acciones, .plot-superficie, .plot-herramientas, .plot-seleccion, fieldset, label, form, .plot-varios, .plot-panel");
    if (zona && !zona.contains(sitioAviso)) zona.after(estado);
    cerrar.addEventListener("click", () => {
      avisar("");
      if (origen instanceof HTMLElement && origen.isConnected) origen.focus({ preventScroll: true });
    });
    estado.append(cerrar);
    estado.scrollIntoView({ block: "nearest" });
  }
  if (mensaje && !error) temporizadorAviso = setTimeout(() => { estado.textContent = ""; }, 6000);
}

let campoRechazado: HTMLInputElement | undefined;
/** Dice junto al campo qué se escribió y qué se admite. El plano conserva la medida anterior. */
function rechazarMedida(campo: HTMLInputElement, escrito: string, admite: string) {
  limpiarMedida();
  const zona = campo.closest("label")!.parentElement!, nota = document.createElement("p");
  nota.id = "medida-rechazada";
  nota.className = "plot-medida-rechazada";
  nota.setAttribute("role", "alert");
  nota.textContent = `${escrito ? `«${escrito}» no sirve` : "Falta un número"}. ${admite}`;
  zona.append(nota);
  campo.setAttribute("aria-invalid", "true");
  campo.setAttribute("aria-describedby", nota.id);
  campo.addEventListener("input", limpiarMedida, { once: true });
  campoRechazado = campo;
}
function limpiarMedida() {
  document.getElementById("medida-rechazada")?.remove();
  campoRechazado?.removeAttribute("aria-invalid");
  campoRechazado?.removeAttribute("aria-describedby");
  campoRechazado = undefined;
}
const admiteMedida = (campo: HTMLInputElement) => `Va de ${campo.min} a ${campo.max} m, con hasta dos decimales.`;

/** Si el escenario no está a la vista (en celular, al agregar desde la biblioteca), el aviso ofrece ir a verlo. */
function ofrecerVerEscenario() {
  if (estado.dataset.error === "true" || !estado.textContent) return;
  const superficie = lienzo3d.hidden ? lienzo : lienzo3d;
  const { top, bottom } = superficie.getBoundingClientRect();
  if (Math.min(bottom, innerHeight) - Math.max(top, 0) >= Math.min(bottom - top, innerHeight) / 2) return;
  const ver = document.createElement("button");
  ver.type = "button";
  ver.textContent = "Ver";
  ver.setAttribute("aria-label", "Ver en el escenario");
  ver.addEventListener("click", () => {
    superficie.scrollIntoView({ block: "center" });
    superficie.focus({ preventScroll: true });
    avisar("");
  });
  estado.append(ver);
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => { estado.textContent = ""; }, 10000);
}

function recuperarBorrador() {
  try {
    const borrador = localStorage.getItem(CLAVE_PLANO);
    if (borrador) {
      const recuperado = leerPlano(borrador);
      avisar("Borrador recuperado de este navegador.");
      return { plano: recuperado, borrador: true };
    }
  } catch {
    avisar("El borrador no está disponible. Puedes abrir o guardar planos como archivos.", true);
    return { plano: planoNuevo(), borrador: false };
  }
  avisar("Montaje de ejemplo cargado. Usa Nuevo plano para comenzar desde cero.");
  return { plano: planoDemostracion3d(), borrador: false };
}

// Se llena al final, cuando ya existen las funciones que necesita.
let modoSimple: { refrescar(): void } | undefined;
const inicio = recuperarBorrador();
const historial = new Historial();
let restaurando = false;
let plano = inicio.plano;
let respaldo = JSON.stringify(inicio.borrador ? planoNuevo() : plano);
let idSeleccionado = "";
let marcados = new Set<string>();
let modoMultiple = false;
let camaraPlanta = camaraEncuadrada;
let medicion: Medicion | undefined;
let midiendo = false;
let definiendoArea = false;
let poniendoCota = false;
let inicioCota: Punto2d | undefined;
let cursorCota: Punto2d | undefined;
let posturas3d: Postura[] | undefined;
/** Pórtico en vista previa: se dibuja con el montaje, pero no entra al plano, al historial ni a los documentos. */
let previaPortico: Elemento[] = [];
/** Centro del pórtico en previa cuando empezó el arrastre. */
let anclaPrevia: { x: number; y: number } | undefined;
const esPrevia = (id: string) => previaPortico.some(e => e.id === id);
const planoEnPantalla = () => {
  const visible = planoVisible(plano);
  return previaPortico.length ? { ...visible, elementos: [...visible.elementos, ...previaPortico] } : visible;
};
/** La previa, el pórtico completo del equipo elegido o la estructura a la que se engancharía el equipo que se arrastra. */
function piezasResaltadas(): Set<string> {
  if (previaPortico.length) return new Set(previaPortico.map(e => e.id));
  if (lienzo.hidden && !soloFrente() && marcados.size) return new Set(bloqueDeSeleccion(plano, marcados).map(e => e.id));
  const elemento = elementoActual(), portico = porticoDe(plano, elemento);
  const imantado = elemento && posturas3d?.length === 1 ? soporteCercano(plano, elemento) : undefined;
  return new Set([...(portico ? piezasDe(portico) : []), ...(imantado ? [imantado] : [])].map(e => e.id));
}
const visor = new VisorStage3d(lienzo3d, {
  plano: planoEnPantalla,
  seleccionado: () => idSeleccionado,
  resaltados: piezasResaltadas,
  multiple: () => !soloFrente() && (modoMultiple || marcados.size > 0),
  marcado: e => bloqueDeSeleccion(plano, marcados, false).some(p => p.id === e.id),
  alternar: e => { if (!esPrevia(e.id)) alternarSeleccion(e); },
  seleccionar: id => { if (!id || !esPrevia(id)) seleccionar(id); },
  mover(elemento, destino) {
    if (anclaPrevia || esPrevia(elemento.id)) {
      moverPrevia(destino[0] - elemento.x, destino[1] - elemento.y);
      return;
    }
    if (!soloFrente() && marcados.size) {
      posturas3d ??= bloqueDeSeleccion(plano, marcados).map(({ id, x, y, z, giro }) => ({ id, x, y, z, giro }));
      restaurarPosturas(plano, posturas3d);
      const { x0, x1, y0, y1 } = limitesPlano(plano);
      const dx = coordenada(destino[0], x1, plano.rejilla, x0) - elemento.x;
      const dy = coordenada(destino[1], y1, plano.rejilla, y0) - elemento.y;
      restaurarPosturas(plano, moverSeleccion(plano, marcados, [dx, dy]));
      visor.renderizar();
      return;
    }
    posturas3d ??= capturarPosturas(plano, elemento);
    const zInicial = posturas3d.find(postura => postura.id === elemento.id)?.z ?? elemento.z;
    arrastrarEn3d(plano, elemento, destino, zInicial);
    mostrarPosicion(elemento);
    visor.renderizar();
  },
  finalizar(elemento, [px, py, pz], cancelar) {
    if (anclaPrevia) {
      if (cancelar) moverPrevia(0, 0);
      anclaPrevia = undefined;
      return;
    }
    const antes = posturas3d;
    posturas3d = undefined;
    if (cancelar) {
      if (antes) restaurarPosturas(plano, antes);
      mostrarPosicion(elemento);
      repintar();
    } else if (elemento.x !== px || elemento.y !== py || elemento.z !== pz) persistir(acomodarTrasMover((antes ?? []).map(postura => postura.id)));
  },
});

/** Otra pestaña guardó su borrador después del último guardado de esta. */
let cambioEnOtraPestana = false;
/** Versión con la que se está comparando el plano en «Qué cambió». */
let versionComparada: Version | undefined;
/** Cámara de presentación que se está viendo, a la que se guardaría la vista. */
let camaraActiva: ClaveCamara | undefined;

function persistir(mensaje = "Borrador guardado en este navegador.") {
  plano.elementos = soltarPatchSinCaja(plano.elementos);
  actualizarCableado();
  actualizarRetardos();
  actualizarEnergia();
  actualizarMedidas();
  if (!restaurando) anotarCambio();
  programarRevision();
  if (versionComparada) mostrarCambios(versionComparada);
  try {
    localStorage.setItem(CLAVE_PLANO, JSON.stringify(plano));
    nube.anotarBorrador();
    if (cambioEnOtraPestana) mensaje = "Borrador guardado desde esta pestaña: reemplazó los cambios de la otra.";
    cambioEnOtraPestana = false;
    avisar(mensaje);
  } catch {
    avisar("No se pudo guardar el borrador. Usa Guardar plano para conservar los cambios.", true);
  }
}

function elementoActual() {
  return plano.elementos.find(elemento => elemento.id === idSeleccionado);
}

let arrancado = false;
let musicosPedidos: Promise<unknown> = Promise.resolve();
const gruposPedidos = new Set<GrupoMusicos>(), laminasPedidas = new Set<string>(), esperas = new Set<symbol>();
function musicosQueFaltan(planos: readonly Plano[]) {
  const { grupos, laminas } = pedidoDeMusicos(planos.flatMap(p => p.elementos.filter(e => musicoVisible(e, p.mostrarMusicos ?? true))));
  return { grupos: grupos.filter(g => !gruposPedidos.has(g)), laminas: laminas.filter(n => !laminasPedidas.has(n)) };
}
const faltanMusicos = (planos: readonly Plano[]) => Object.values(musicosQueFaltan(planos)).some(x => x.length > 0);
/** Los músicos modelados pesan varios MB: se piden al ver el 3D o al preparar un documento, y solo los que el plano muestre: hombre, mujer o guitarrista,
 * cada uno con las láminas de su rostro, su cabello y su ropa. Mientras llegan se ve el dibujo anterior y al llegar se cambian solos. */
function pedirMusicos(enDocumento = false, planos: readonly Plano[] = [plano]): Promise<unknown> {
  if (lienzo3d.hidden && !enDocumento) return musicosPedidos;
  const { grupos, laminas } = musicosQueFaltan(planos);
  if (!grupos.length && !laminas.length || !glDisponible()) return musicosPedidos;
  // Se espera la primera vez y cuando solo faltan láminas, que son livianas. Si luego se agrega alguien distinto, aparece de una vez con el dibujo anterior.
  const espera = !gruposPedidos.size || !grupos.length ? Symbol() : undefined;
  const soltar = () => { if (espera) esperas.delete(espera); visor.esperandoMusicos = esperas.size > 0; };
  for (const g of grupos) gruposPedidos.add(g);
  for (const n of laminas) laminasPedidas.add(n);
  if (espera) esperas.add(espera);
  visor.esperandoMusicos = esperas.size > 0;
  // Con una conexión lenta se muestra el dibujo realista sin esperarlos más.
  const tope = espera ? setTimeout(soltar, 5000) : undefined;
  const pedido = cargarPersonas(grupos, laminas).then(listos => {
    clearTimeout(tope);
    soltar();
    if (listos && (faltaronLaminas() || grupos.length)) rehacerMallas();
    repintar();
  });
  return musicosPedidos = Promise.all([musicosPedidos, pedido]);
}

function repintar() {
  if (arrancado) void pedirMusicos();
  control("pista-vacia").hidden = plano.elementos.length + previaPortico.length > 0;
  control("lectura-portico").textContent = previaPortico.length ? `Vista previa · ${control("aviso-portico").textContent}` : "";
  if (!lienzo3d.hidden) {
    visor.renderizar();
    return;
  }
  const { width, height } = lienzo.getBoundingClientRect();
  if (width <= 0 || height <= 0) return;
  const densidad = window.devicePixelRatio || 1;
  const pixelesX = Math.max(1, Math.round(width * densidad));
  const pixelesY = Math.max(1, Math.round(height * densidad));
  if (lienzo.width !== pixelesX) lienzo.width = pixelesX;
  if (lienzo.height !== pixelesY) lienzo.height = pixelesY;
  const ctx = lienzo.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(pixelesX / width, 0, 0, pixelesY / height, 0, 0);
  const seleccion = marcados.size ? bloqueDeSeleccion(plano, marcados) : [];
  const arrastre = gestoPlanta?.tipo === "equipo" && gestoPlanta.movido && control<HTMLInputElement>("guias-planta").checked
    ? new Set(gestoPlanta.antes.map(postura => postura.id)) : undefined;
  dibujarPlano(ctx, planoEnPantalla(), width, height, idSeleccionado, false, visor.fotos, medicion, rectanguloDeArea(), {
    camara: camaraPlanta, seleccion: new Set([...seleccion.map(equipo => equipo.id), ...piezasResaltadas()]), mostrarGiro: !marcados.size && !modoMultiple,
    rectangulo: gestoPlanta?.tipo === "seleccion" && gestoPlanta.movido ? rectanguloEntre(gestoPlanta.inicio, gestoPlanta.ultimo) : undefined,
    arrastrados: arrastre, inicioCota, rotulos: visor.etiquetas, rejilla: visor.guias, esencial: enModoSimple(),
    cotaPrevia: inicioCota && cursorCota && distanciaEntre(inicioCota, cursorCota) > 0 ? { a: inicioCota, b: cursorCota } : undefined,
  }, undefined, encimados.filter(par => par.firma === firmaDePar(par.ids)).map(par => par.ids));
}

/** Equipos encimados en la última revisión. La firma descarta el aviso apenas se mueve uno de los dos. */
let encimados: { ids: ParEncimado; firma: string }[] = [];
function firmaDePar(ids: ParEncimado) {
  return JSON.stringify(ids.map(id => {
    const e = plano.elementos.find(elemento => elemento.id === id);
    return e && [e.x, e.y, e.z, e.giro, e.ancho, e.fondo, e.alto, e.musico];
  }));
}

function actualizarSelector() {
  const { elementos } = planoVisible(plano);
  if (!elementos.some(elemento => elemento.id === idSeleccionado)) {
    idSeleccionado = elementos.find(elemento => marcados.has(elemento.id))?.id ?? "";
  }
  seleccion.replaceChildren(new Option("Seleccionar elemento", ""));
  for (const elemento of elementos) seleccion.add(new Option(elemento.grupo ? `${etiquetaElemento(elemento)} · ${elemento.grupo}` : etiquetaElemento(elemento), elemento.id));
  seleccion.disabled = elementos.length === 0;
  seleccion.value = idSeleccionado;
  actualizarVarios();
}

/** Los campos muestran centímetros; el plano conserva la posición exacta, por ejemplo tras alinear. */
const aCentimetros = (valor: number) => String(Math.round(valor * 100) / 100 + 0);

function mostrarPosicion(elemento: Elemento) {
  const { x0, x1, y0, y1 } = limitesPlano(plano);
  for (const [campo, minimo, maximo] of [[x, x0, x1], [y, y0, y1]] as const) { campo.min = String(minimo); campo.max = String(maximo); }
  z.min = String(pisoEn(plano, elemento.x, elemento.y));
  x.value = aCentimetros(elemento.x);
  y.value = aCentimetros(elemento.y);
  z.value = aCentimetros(elemento.z);
}

function campoEntrada(nombre: string, entrada: HTMLInputElement | HTMLSelectElement) {
  const label = document.createElement("label");
  label.append(nombre, entrada);
  return label;
}

function controlesDePatch(equipo: Elemento, entrada: Entrada) {
  const campos = document.createElement("div");
  campos.className = "plot-par-patch";
  const caja = document.createElement("select");
  const puerto = document.createElement("input");
  const cajas = plano.elementos.filter(e => e.tipo === "caja" && e !== equipo);
  caja.add(new Option(cajas.length ? "Sin asignar" : "Agrega una caja de escenario", ""));
  for (const e of cajas) caja.add(new Option(etiquetaElemento(e), e.id));
  caja.disabled = !cajas.length;
  puerto.type = "number";
  puerto.min = "1";
  puerto.max = String(MAX_PUERTO);
  puerto.step = "1";
  puerto.required = true;
  const mostrar = () => {
    caja.value = entrada.patch?.cajaId ?? "";
    puerto.disabled = !entrada.patch;
    puerto.value = entrada.patch ? String(entrada.patch.puerto) : "";
  };
  const guardar = () => {
    mostrar();
    repintar();
    persistir();
  };
  caja.addEventListener("change", () => {
    if (!caja.value) {
      delete entrada.patch;
      guardar();
      return;
    }
    const libre = puertoDisponible(plano, caja.value, entrada);
    if (libre === undefined) {
      mostrar();
      avisar("Esa caja no tiene puertos disponibles.", true);
      return;
    }
    entrada.patch = { cajaId: caja.value, puerto: libre };
    guardar();
  });
  puerto.addEventListener("change", () => {
    if (!entrada.patch) return;
    const libre = puertoDisponible(plano, caja.value, entrada, puerto.valueAsNumber);
    if (libre === undefined) {
      avisar("El puerto está ocupado en esa caja o está fuera del rango.", true);
      mostrar();
      return;
    }
    entrada.patch = { cajaId: caja.value, puerto: libre };
    guardar();
  });
  mostrar();
  campos.append(campoEntrada("Caja de escenario", caja), campoEntrada("Puerto", puerto));
  return campos;
}

/** Micrófono de un canal. Lo usan el panel del elemento y la lista de canales. */
function selectorDeMicrofono(elemento: Elemento, entrada: Entrada, alCambiar: () => void) {
  const micro = document.createElement("select");
  micro.add(new Option(tipos[elemento.tipo].grupo === "microfonia" && elemento.modeloComercial
    ? `Del elemento · ${elemento.modeloComercial}` : "Sin asignar", ""));
  for (const ficha of catalogoComercial.filter(ficha => tipos[ficha.tipo].grupo === "microfonia")) {
    micro.add(new Option(nombreComercial(ficha), nombreComercial(ficha)));
  }
  micro.value = entrada.microfono ?? "";
  micro.addEventListener("change", () => {
    if (micro.value) entrada.microfono = micro.value;
    else delete entrada.microfono;
    alCambiar();
    persistir();
  });
  return micro;
}

/** Pie y 48 V de un canal. Los usan el panel del elemento y la lista de canales. */
function selectorDePie(elemento: Elemento, entrada: Entrada, alCambiar: () => void) {
  const pie = document.createElement("select"), propio = pieDelElemento(elemento);
  pie.add(new Option(propio ? `Del elemento · ${pies[propio]}` : "Sin definir", ""));
  for (const [clave, nombre] of Object.entries(pies)) pie.add(new Option(nombre, clave));
  pie.value = entrada.pie ?? "";
  pie.addEventListener("change", () => {
    if (esPie(pie.value)) entrada.pie = pie.value;
    else delete entrada.pie;
    alCambiar();
    persistir();
  });
  return pie;
}
function casillaDeFantasma(entrada: Entrada, alCambiar: () => void) {
  const casilla = document.createElement("input");
  casilla.type = "checkbox";
  casilla.checked = entrada.fantasma === true;
  casilla.addEventListener("change", () => {
    if (casilla.checked) entrada.fantasma = true;
    else delete entrada.fantasma;
    alCambiar();
    persistir();
  });
  return casilla;
}

function actualizarEntradas(elemento: Elemento) {
  entradas.replaceChildren();
  botonAgregarEntrada.disabled = elemento.entradas.length >= MAX_ENTRADAS || numeroDisponible(plano) === undefined;
  elemento.entradas.forEach((entrada, indice) => {
    const fila = document.createElement("div");
    fila.className = "plot-entrada";
    const canal = document.createElement("input");
    canal.type = "number";
    canal.min = "1";
    canal.max = String(MAX_CANAL);
    canal.required = true;
    canal.value = String(entrada.canal);
    canal.addEventListener("change", () => {
      if (!canal.validity.valid) {
        canal.value = String(entrada.canal);
        avisar(`Ingresa un canal entero entre 1 y ${MAX_CANAL}.`, true);
        return;
      }
      const antes = entrada.canal;
      entrada.canal = canal.valueAsNumber;
      moverCanalEnMezclas(plano, antes, entrada.canal);
      actualizarSalidas();
      actualizarLista();
      repintar();
      botonAgregarEntrada.disabled = elemento.entradas.length >= MAX_ENTRADAS || numeroDisponible(plano) === undefined;
      persistir();
    });
    const senal = document.createElement("input");
    senal.maxLength = 70;
    senal.value = entrada.senal;
    senal.addEventListener("input", () => {
      entrada.senal = senal.value;
      actualizarLista();
      persistir();
    });
    const quitar = document.createElement("button");
    quitar.type = "button";
    quitar.textContent = "×";
    quitar.setAttribute("aria-label", `Quitar entrada ${indice + 1}`);
    quitar.addEventListener("click", () => {
      elemento.entradas.splice(indice, 1);
      actualizarEntradas(elemento);
      actualizarLista();
      repintar();
      persistir();
      (entradas.children[indice]?.querySelector("input") ?? botonAgregarEntrada).focus();
    });
    fila.append(campoEntrada("Canal", canal), campoEntrada("Señal", senal), quitar);
    const micro = selectorDeMicrofono(elemento, entrada, actualizarLista);
    const microCanal = campoEntrada("Micrófono del canal", micro);
    microCanal.className = "plot-micro-canal";
    const conPie = document.createElement("div");
    conPie.className = "plot-par-pie";
    conPie.append(campoEntrada("Pie", selectorDePie(elemento, entrada, actualizarLista)), campoEntrada("48 V", casillaDeFantasma(entrada, actualizarLista)));
    fila.append(microCanal, conPie, controlesDePatch(elemento, entrada));
    entradas.append(fila);
  });
}

function seleccionar(id = "") {
  if (id === idSeleccionado && seleccion.value === id && !marcados.size) return;
  marcados.clear();
  idSeleccionado = id;
  mostrarInspector();
  mostrarCreditos();
  repintar();
}

const selectorGrupo = control<HTMLSelectElement>("grupo-elemento");
function actualizarGrupos(elemento: Elemento) {
  const nombres = [...new Set(plano.elementos.flatMap(otro => (otro.grupo ? [otro.grupo] : [])))].sort((a, b) => a.localeCompare(b, "es"));
  selectorGrupo.replaceChildren(new Option("Sin grupo", ""), ...nombres.map(nombre => new Option(nombre, nombre)), new Option("Nuevo grupo…", "\u0000nuevo"));
  selectorGrupo.value = elemento.grupo ?? "";
  selectorGrupo.disabled = Boolean(porticoDe(plano, elemento));
  selectorGrupo.title = selectorGrupo.disabled ? "Las piezas de la estructura van juntas. Usa «Separar piezas» para soltarlas." : "";
}

selectorGrupo.addEventListener("change", () => {
  const elemento = elementoActual();
  if (!elemento) return;
  let nombre = selectorGrupo.value;
  if (nombre === "\u0000nuevo") {
    const existentes = new Set(plano.elementos.map(otro => otro.grupo));
    let n = 1;
    while (existentes.has(`Grupo ${n}`)) n++;
    nombre = recortarTexto((window.prompt("Nombre del grupo (por ejemplo, Batería):", `Grupo ${n}`) ?? "").trim(), 40);
  }
  if (nombre) elemento.grupo = nombre;
  else delete elemento.grupo;
  actualizarGrupos(elemento);
  persistir(nombre ? `${etiquetaElemento(elemento)} ahora está en «${nombre}». Los miembros se mueven juntos.` : undefined);
});

/** Donde el inspector queda debajo del escenario, estos botones llevan a editar el equipo y regresan al mismo sitio. */
function actualizarAccesoInspector(elemento: Elemento | undefined) {
  const editar = control<HTMLButtonElement>("editar-seleccionado");
  editar.hidden = !elemento;
  control("volver-escenario").hidden = !elemento;
  if (elemento) editar.textContent = `Editar ${etiquetaElemento(elemento)}`;
}
let desplazamientoEscenario = 0;
control("editar-seleccionado").addEventListener("click", () => {
  desplazamientoEscenario = window.scrollY;
  control("titulo-elemento").scrollIntoView({ block: "start" });
  control("volver-escenario").focus({ preventScroll: true });
});
control("volver-escenario").addEventListener("click", () => {
  window.scrollTo({ top: desplazamientoEscenario });
  control("editar-seleccionado").focus({ preventScroll: true });
});

function mostrarInspector() {
  modoSimple?.refrescar();
  mostrarCamaras();
  actualizarSelector();
  const elemento = elementoActual();
  const varios = !soloFrente() && marcados.size > 0;
  mostrarGiro(elemento);
  actualizarFotoEnInspector();
  control<HTMLButtonElement>("quitar-elemento").disabled = !elemento || varios;
  control("propiedades-elemento").hidden = !elemento || varios;
  control("elemento-vacio").hidden = Boolean(elemento);
  actualizarAccesoInspector(varios ? undefined : elemento);
  editorMusicos.refrescar(varios ? undefined : elemento,visor.musicos);
  if (!elemento || varios) return;
  etiqueta.value = elemento.etiqueta;
  actualizarGrupos(elemento);
  mostrarConsumo(elemento);
  const selector = control<HTMLSelectElement>("modelo-comercial");
  const opciones = catalogoComercial.filter(ficha => ficha.tipo === elemento.tipo);
  control("campo-modelo-comercial").hidden = !opciones.length || Boolean(elemento.referencia);
  control("campo-saxo").hidden = elemento.tipo !== "saxofonista";
  control<HTMLSelectElement>("saxo-musico").value = elemento.saxo ?? "alto";
  const posturas = posturasDe(elemento);
  const conMusico = tieneMusico(elemento);
  control("campo-mostrar-musico").hidden = !posturas;
  for (const [id, valor] of [["con-musico", true], ["sin-musico", false]] as const) {
    const boton = control<HTMLButtonElement>(id);
    boton.setAttribute("aria-pressed", String(conMusico === valor));
    boton.disabled = !visor.musicos;
  }
  control("aviso-musicos").hidden = visor.musicos;
  control("campo-postura-musico").hidden = !visor.musicos || !conMusico || posturas !== "ambas";
  control<HTMLSelectElement>("postura-musico").value = elemento.musico?.postura ?? "pie";
  control("campo-estatura-musico").hidden = !visor.musicos || !conMusico || !posturas;
  control<HTMLInputElement>("estatura-musico").value = String(elemento.musico?.estatura ?? (elemento.tipo === "saxofonista" ? elemento.alto : estaturaInicial));
  control("campo-apariencia-musico").hidden = !visor.musicos || !conMusico || !posturas;
  const apariencia = aparienciaCompleta(elemento.musico?.apariencia);
  mostrarApariencia(apariencia);
  selector.replaceChildren(new Option("Sin modelo especificado", ""));
  for (const ficha of opciones) selector.add(new Option(nombreComercial(ficha), nombreComercial(ficha)));
  selector.value = elemento.modeloComercial ?? "";
  const ficha = fichaComercial(elemento.modeloComercial);
  const detalle = control("detalle-modelo-comercial");
  detalle.replaceChildren();
  detalle.hidden = !ficha;
  if (ficha) {
    const enlace = document.createElement("a");
    enlace.href = ficha.ficha;
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    enlace.textContent = "Ficha del fabricante";
    detalle.append(ficha.uso + ". ", enlace);
  }
  notasElemento.value = elemento.notas;
  mostrarPosicion(elemento);
  for (const [campo, propiedad] of propiedades3d) campo.value = String(elemento[propiedad]);
  const montado = elemento.alturaSoporte !== undefined;
  control("campo-paral-pa").hidden = !esDBR12(elemento);
  control<HTMLInputElement>("paral-pa").checked = montado;
  control("rotulo-altura-soporte").textContent = esDBR12(elemento) ? "Altura del paral hasta la base de la caja (m)" : "Apoyo (m)";
  alturaSoporte.value = montado ? String(elemento.alturaSoporte) : "";
  control("campo-altura-soporte").hidden = !montado;
  control("rotulo-alto-elemento").textContent = montado ? "Alto del cuerpo (m)" : "Alto (m)";
  const referencia = referenciaDeEquipo(elemento);
  const nota = control("nota-dimensiones");
  nota.textContent = referencia?.notaMedidas ?? (referencia?.casco ? "Cotas de catálogo o del rider. Puedes ajustar el modelo." : "");
  nota.hidden = !nota.textContent;
  mostrarSistemaPA(elemento);
  mostrarEstructura(elemento);
  actualizarEntradas(elemento);
}

function actualizarFotoEnInspector() {
  const elemento = elementoActual();
  const foto = elemento ? fotoDeEquipo(elemento, Boolean(lienzo3d.hidden)) : undefined;
  const figura = control("vista-foto-elemento");
  figura.hidden = !foto;
  control("quitar-foto").hidden = !elemento?.foto;
  control("quitar-foto-planta").hidden = !elemento?.fotoPlanta;
  if (foto && elemento) {
    const imagen = control<HTMLImageElement>("foto-elemento");
    imagen.src = foto.imagen.src;
    imagen.alt = etiquetaElemento(elemento);
    control("tipo-foto-elemento").textContent = foto.planta ? (foto.propia ? "Foto propia desde arriba" : "Foto de referencia desde arriba")
      : foto.propia ? "Foto propia" : "Foto de referencia del tipo de equipo";
  }
}

/** Fotos que hay que acreditar. En la planta en pantalla solo se ve la del seleccionado; con `seleccion` en null (exportar o imprimir) salen todas. */
function fotosDelMontaje(planta = Boolean(lienzo3d.hidden), seleccion: string | null = idSeleccionado) {
  const equipos = planoVisible(plano).elementos;
  return creditosDeFotos(planta && seleccion !== null ? equipos.filter(e => e.id === seleccion) : equipos, planta);
}

function enlaceCredito(url: string, texto: string) {
  const a = document.createElement("a");
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = texto;
  return a;
}

function contenidoCreditos(creditos: CreditoFoto[]) {
  return creditos.map(foto => {
    const item = document.createElement("li");
    item.append(enlaceCredito(foto.fuente, foto.titulo), ` · ${doc("autor")} · ${foto.autor} · ${doc("licencia")} · `, enlaceCredito(foto.enlaceLicencia, foto.licencia));
    return item;
  });
}

function mostrarCreditos() {
  const fotos = fotosDelMontaje();
  control("rotulo-creditos-fotos").textContent = doc("creditosFotos");
  control("creditos-fotos").hidden = !fotos.length || !visor.fotos;
  control("lista-creditos-fotos").replaceChildren(...contenidoCreditos(fotos));
}

async function refrescarFotos() {
  await Promise.all([cargarFotos(), cargarFotosPropias(plano.elementos), cargarImagenesDelPlano(plano)]);
  ponerMiniaturas();
  actualizarFotoEnInspector();
  mostrarCreditos();
  repintar();
  if (dialogoHoja.open) actualizarPrevia();
}

async function jpegLocal(archivo: File, tamanos = [320, 250, 190, 145, 100], limite = MAX_FOTO): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(archivo.type) || archivo.size > 15 * 1024 * 1024) {
    throw new Error("Elige una foto JPG, PNG o WebP de hasta 15 MB.");
  }
  const foto = await createImageBitmap(archivo);
  const lienzoFoto = document.createElement("canvas");
  const ctx = lienzoFoto.getContext("2d");
  try {
    if (!ctx || !foto.width || !foto.height) throw new Error("No se pudo leer la foto.");
    for (const maximo of tamanos) {
      const escala = Math.min(1, maximo / Math.max(foto.width, foto.height));
      lienzoFoto.width = Math.max(1, Math.round(foto.width * escala));
      lienzoFoto.height = Math.max(1, Math.round(foto.height * escala));
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, lienzoFoto.width, lienzoFoto.height);
      ctx.drawImage(foto, 0, 0, lienzoFoto.width, lienzoFoto.height);
      const jpeg = lienzoFoto.toDataURL("image/jpeg", 0.76);
      if (esFotoLocal(jpeg, limite)) return jpeg;
    }
    throw new Error("La foto es demasiado pesada para guardarla en el plano.");
  } finally {
    foto.close();
  }
}

/** Muestra en los paneles el logo, los textos y la imagen del recinto que tiene el plano. */
function sincronizarDocumento() {
  const vista = control<HTMLImageElement>("vista-logo");
  vista.hidden = control("quitar-logo").hidden = !plano.logo;
  if (plano.logo) vista.src = plano.logo; else vista.removeAttribute("src");
  control("poner-logo").textContent = plano.logo ? "Cambiar logo" : "Poner logo";
  for (const clave of textosDocumento) control<HTMLTextAreaElement>(`texto-${clave}`).value = plano.textos?.[clave] ?? "";
  const r = plano.recinto;
  control("ajustes-recinto").hidden = control("quitar-recinto").hidden = !r;
  control("poner-recinto").textContent = r ? "Cambiar imagen" : "Poner imagen";
  if (r) for (const campo of camposRecinto) control<HTMLInputElement>(`recinto-${campo}`).value = String(campo === "opacidad" ? Math.round(r.opacidad * 100) : r[campo]);
}
const camposRecinto = ["ancho", "x", "y", "giro", "opacidad"] as const;
for (const clave of textosDocumento) {
  const area = control<HTMLTextAreaElement>(`texto-${clave}`);
  area.addEventListener("input", () => {
    const textos = { ...plano.textos, [clave]: area.value };
    if (!area.value.trim()) delete textos[clave];
    if (Object.keys(textos).length) plano.textos = textos; else delete plano.textos;
    persistir();
  });
}
for (const campo of camposRecinto) {
  const entrada = control<HTMLInputElement>(`recinto-${campo}`);
  entrada.addEventListener("change", () => {
    if (!plano.recinto) return;
    if (!entrada.validity.valid) { sincronizarDocumento(); avisar(entrada.validationMessage || "Revisa esa medida.", true); return; }
    plano.recinto = { ...plano.recinto, [campo]: campo === "opacidad" ? entrada.valueAsNumber / 100 : entrada.valueAsNumber };
    persistir();
    repintar();
  });
}
/** Abre el archivo, lo reduce y lo deja en el plano que estaba abierto al elegirlo. */
function alElegirImagen(cual: "logo" | "recinto", reducir: (archivo: File) => Promise<string>, poner: (imagen: string) => void) {
  const entrada = control<HTMLInputElement>(`archivo-${cual}`);
  control(`poner-${cual}`).addEventListener("click", () => entrada.click());
  entrada.addEventListener("change", async () => {
    const archivo = entrada.files?.[0], destino = plano;
    entrada.value = "";
    if (!archivo) return;
    try {
      const imagen = await reducir(archivo);
      if (destino !== plano) return;
      poner(imagen);
      await cargarImagenesDelPlano(plano);
      sincronizarDocumento();
      persistir();
      repintar();
    } catch (error) {
      avisar(error instanceof Error ? error.message : "No se pudo cargar la imagen.", true);
    }
  });
  control(`quitar-${cual}`).addEventListener("click", () => {
    delete plano[cual];
    sincronizarDocumento();
    control(`poner-${cual}`).focus();
    persistir();
    repintar();
  });
}
alElegirImagen("logo", archivo => jpegLocal(archivo), imagen => { plano.logo = imagen; });
alElegirImagen("recinto", archivo => jpegLocal(archivo, [1600, 1280, 1000, 800, 600, 400], MAX_RECINTO), imagen => {
  // De entrada cubre la tarima y un poco más; el ancho real lo da quien conoce el sitio.
  plano.recinto = { ...(plano.recinto ?? { x: plano.ancho / 2, y: plano.fondo / 2, ancho: Math.round(plano.ancho * 1.5), giro: 0, opacidad: 0.5 }), imagen };
});
sincronizarDocumento();

const archivoFoto = control<HTMLInputElement>("archivo-foto");
let destinoFoto: { elemento: Elemento; campo: "foto" | "fotoPlanta" } | undefined;
for (const [id, quitar, campo] of [["adjuntar-foto", "quitar-foto", "foto"], ["adjuntar-foto-planta", "quitar-foto-planta", "fotoPlanta"]] as const) {
  control(id).addEventListener("click", () => {
    const elemento = elementoActual();
    if (!elemento) return;
    destinoFoto = { elemento, campo };
    archivoFoto.click();
  });
  control(quitar).addEventListener("click", () => {
    const elemento = elementoActual();
    if (!elemento?.[campo]) return;
    delete elemento[campo];
    persistir();
    void refrescarFotos();
  });
}
archivoFoto.addEventListener("change", async () => {
  const archivo = archivoFoto.files?.[0];
  const destino = destinoFoto;
  destinoFoto = undefined;
  archivoFoto.value = "";
  if (!archivo || !destino) return;
  const { elemento, campo } = destino;
  try {
    const foto = await jpegLocal(archivo);
    if (!plano.elementos.includes(elemento)) return;
    elemento[campo] = foto;
    persistir("Foto propia guardada en el plano.");
    await refrescarFotos();
  } catch (error) {
    avisar(error instanceof Error ? error.message : "No se pudo cargar la foto.", true);
  }
});

/** Fila editable de la lista de canales. Cambia el mismo dato que el panel del elemento. */
function filaDeCanal(elemento: Elemento, entrada: Entrada) {
  const fila = document.createElement("tr");
  const clave = `${elemento.id}/${elemento.entradas.indexOf(entrada)}`;
  const enPanel = () => { if (elemento === elementoActual()) { actualizarEntradas(elemento); notasElemento.value = elemento.notas; } };
  const nombreFila = `del canal ${entrada.canal}, ${etiquetaElemento(elemento)}`;
  const poner = (campo: HTMLElement, titulo: string, cual: string) => {
    campo.dataset.campo = `${clave}/${cual}`;
    campo.setAttribute("aria-label", `${titulo} ${nombreFila}`);
    fila.insertCell().append(campo);
  };
  const canal = document.createElement("input");
  canal.type = "number";
  canal.min = "1";
  canal.max = String(MAX_CANAL);
  canal.required = true;
  canal.value = String(entrada.canal);
  canal.addEventListener("change", () => {
    if (!canal.validity.valid) {
      canal.value = String(entrada.canal);
      avisar(`Ingresa un canal entero entre 1 y ${MAX_CANAL}.`, true);
      return;
    }
    const antes = entrada.canal;
    entrada.canal = canal.valueAsNumber;
    moverCanalEnMezclas(plano, antes, entrada.canal);
    actualizarSalidas();
    enPanel();
    repintar();
    persistir();
    // La fila cambia de puesto cuando el foco ya pasó al campo siguiente.
    setTimeout(actualizarLista);
  });
  poner(canal, "Número", "canal");
  const senal = document.createElement("input");
  senal.maxLength = 70;
  senal.value = entrada.senal;
  senal.placeholder = etiquetaElemento(elemento);
  senal.addEventListener("input", () => { entrada.senal = senal.value; enPanel(); persistir(); });
  poner(senal, "Señal", "senal");
  const ir = document.createElement("button");
  ir.type = "button";
  ir.className = "plot-enlace";
  ir.textContent = etiquetaElemento(elemento);
  ir.title = "Ir al equipo";
  ir.addEventListener("click", () => irAlEquipo(elemento.id));
  fila.insertCell().append(ir);
  poner(selectorDeMicrofono(elemento, entrada, enPanel), "Micrófono", "microfono");
  poner(selectorDePie(elemento, entrada, enPanel), "Pie", "pie");
  poner(casillaDeFantasma(entrada, enPanel), "48 V", "fantasma");
  const notas = document.createElement("input");
  notas.maxLength = notasElemento.maxLength > 0 ? notasElemento.maxLength : 240;
  notas.value = elemento.notas;
  notas.dataset.notas = elemento.id;
  notas.title = "Notas del equipo. Si tiene varios canales, son las mismas en todos.";
  notas.addEventListener("input", () => {
    elemento.notas = notas.value;
    for (const otra of document.querySelectorAll<HTMLInputElement>("#filas-canales [data-notas]")) if (otra !== notas && otra.dataset.notas === elemento.id) otra.value = notas.value;
    enPanel();
    persistir();
  });
  poner(notas, "Notas", "notas");
  return fila;
}

function actualizarLista() {
  if (plano.salidas?.length) actualizarSalidas();
  const canales = listaCanales(plano);
  const filas = control("filas-canales");
  const repetidos = new Set<number>();
  const enfocado = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>("#filas-canales [data-campo]")?.dataset.campo;
  filas.replaceChildren();
  canales.forEach(({ elemento, entrada }, indice) => {
    if (canales[indice - 1]?.entrada.canal === entrada.canal) repetidos.add(entrada.canal);
    filas.append(filaDeCanal(elemento, entrada));
  });
  canales.forEach(({ entrada }, indice) => {
    if (repetidos.has(entrada.canal)) filas.children[indice].querySelector("input")!.setAttribute("aria-invalid", "true");
  });
  const vacios = canalesLibresDelRider(plano);
  if (vacios.length) {
    const deEquipos = canales.map((c, i) => ({ canal: c.entrada.canal, fila: filas.children[i] }));
    filas.replaceChildren(...conCanalesVacios(deEquipos, vacios, canal => {
      const fila = document.createElement("tr");
      fila.className = "canal-vacio";
      for (const dato of [canal, "Vacío", "—", "—", "—", "", ""]) fila.insertCell().textContent = String(dato);
      return fila;
    }));
  }
  const campoEnfocado = enfocado && filas.querySelector<HTMLElement>(`[data-campo="${CSS.escape(enfocado)}"]`);
  if (campoEnfocado) {
    campoEnfocado.focus();
    if (campoEnfocado instanceof HTMLInputElement && campoEnfocado.type !== "checkbox") campoEnfocado.select();
  }
  control("canales-vacio").hidden = canales.length + vacios.length > 0;
  control("tabla-canales").hidden = canales.length + vacios.length === 0;
  control("conteo-canales").textContent = (canales.length === 1 ? "1 entrada" : `${canales.length} entradas`) + (vacios.length ? ` · ${vacios.length} ${vacios.length === 1 ? "vacío" : "vacíos"}` : "");
  const aviso = control("canales-repetidos");
  aviso.hidden = repetidos.size === 0;
  aviso.textContent = repetidos.size ? `Canales repetidos: ${[...repetidos].join(", ")}.` : "";
}

const columnasPatch = ["cajaEscenario", "puerto", "canal", "senal", "equipo", "longitudCable"] as const;
const margenCable = control<HTMLInputElement>("margen-cable");
const capaCableado = control<HTMLInputElement>("capa-cableado");

/** Filas de la lista de canales para los documentos (PNG y hoja impresa): una sola fuente para que no difieran. */
function filasCanalesDocumento() {
  const letras = new Map(referenciasHoja(plano, plano).map(({ equipo, letra }) => [equipo.id, letra]));
  const filas = listaCanales(plano).map(({ elemento, entrada }) => {
    const equipo = nombreEnListaDeCanales(elemento, idiomaActual());
    const microfono = entrada.microfono || (tipos[elemento.tipo].grupo === "microfonia" ? elemento.modeloComercial : "");
    const pie = entrada.pie ?? pieDelElemento(elemento);
    return { canal: entrada.canal, fila: {
      pie: pie ? pieEnDocumento(pie) : "", fantasma: entrada.fantasma ? doc("si") : "",
      canal: canalesDeHoja([entrada]), letra: letras.get(elemento.id) ?? "—", senal: entrada.senal.trim() || equipo,
      equipo, microfono: microfono || "—", sinMicro: faltaMicrofono(elemento, entrada), notas: elemento.notas.trim(),
    } };
  });
  return conCanalesVacios(filas, canalesLibresDelRider(plano), canal =>
    ({ canal: canalesDeHoja([{ canal }]), letra: "—", senal: doc("canalVacio"), equipo: "—", microfono: "—", pie: "", fantasma: "", sinMicro: false, notas: "" }));
}
/** «SM57 · Jirafa corta · 48 V», para las hojas que no tienen una columna por dato. */
const conPieY48 = (microfono: string, { pie, fantasma }: { pie: string; fantasma: string }) =>
  [microfono, pie, fantasma && doc("fantasma")].filter(Boolean).join(" · ").replace(/^— · /, "");

function datosPatch(documento: boolean) {
  const nombre = documento ? etiquetaDocumento : etiquetaElemento;
  const formato = new Intl.NumberFormat(documento && idiomaActual() === "en" ? "en" : "es-CO", { maximumFractionDigits: 2 });
  return filasDePatch(plano).map(({ caja, equipo, entrada, puerto, metros }) => ({ caja, datos: [
    nombre(caja), String(puerto), String(entrada.canal), entrada.senal.trim() || nombre(equipo), nombre(equipo), formato.format(metros),
  ] }));
}

function tablaDePatch(documento = false) {
  const filas = datosPatch(documento);
  if (!filas.length) return;
  const t = documento ? doc : pantalla;
  const tabla = document.createElement("table");
  tabla.setAttribute("aria-label", t("patch"));
  const encabezado = tabla.createTHead().insertRow();
  for (const columna of columnasPatch) {
    const celda = document.createElement("th");
    celda.scope = "col";
    celda.textContent = t(columna);
    encabezado.append(celda);
  }
  let cajaActual: Elemento | undefined;
  let cuerpo: HTMLTableSectionElement | undefined;
  for (const { caja, datos } of filas) {
    if (caja !== cajaActual) {
      cajaActual = caja;
      cuerpo = tabla.createTBody();
    }
    const fila = cuerpo!.insertRow();
    for (const dato of datos) fila.insertCell().textContent = dato;
  }
  return tabla;
}

function actualizarCableado() {
  const ajustes = ajustesCableado(plano);
  capaCableado.checked = ajustes.visible;
  if (margenCable !== document.activeElement) margenCable.value = String(ajustes.margenM);
  const tabla = tablaDePatch();
  const cantidad = tabla ? tabla.rows.length - 1 : 0;
  control("conteo-patch").textContent = cantidad ? `· ${cantidad} ${cantidad === 1 ? "entrada" : "entradas"}` : "";
  control("tabla-patch").replaceChildren(tabla ?? "Todavía no hay entradas asignadas a una caja.");
}

capaCableado.addEventListener("change", () => {
  plano.cableado = { ...ajustesCableado(plano), visible: capaCableado.checked };

  repintar();
  persistir();
});
margenCable.addEventListener("change", () => {
  if (!margenCable.reportValidity()) {
    margenCable.value = String(ajustesCableado(plano).margenM);
    return;
  }
  plano.cableado = { ...ajustesCableado(plano), margenM: margenCable.valueAsNumber };
  persistir("Margen de cable actualizado.");
});

function actualizarSalidas() {
  const salidas = plano.salidas ?? [];
  // Si el equipo vinculado ya no está en el escenario, el vínculo se suelta.
  for (const salida of salidas) if (salida.elementoId && !plano.elementos.some(elemento => elemento.id === salida.elementoId)) delete salida.elementoId;
  const filas = control("filas-salidas");
  filas.replaceChildren();
  salidas.forEach((salida, indice) => {
    const fila = document.createElement("tr");
    const numero = document.createElement("td");
    numero.textContent = String(indice + 1);
    fila.append(numero);
    const campoTexto = (valor: string, etiqueta: string, maximo: number, clave: "nombre" | "destino" | "notas") => {
      const celda = document.createElement("td");
      const entrada = document.createElement("input");
      entrada.value = valor;
      entrada.maxLength = maximo;
      entrada.setAttribute("aria-label", `${etiqueta} de la mezcla ${indice + 1}`);
      entrada.addEventListener("input", () => { salida[clave] = entrada.value; persistir(); });
      celda.append(entrada);
      return celda;
    };
    const tipo = document.createElement("td");
    const selector = document.createElement("select");
    selector.setAttribute("aria-label", `Tipo de la mezcla ${indice + 1}`);
    for (const [clave, nombre] of Object.entries(tiposSalida)) selector.add(new Option(nombre, clave));
    selector.value = salida.tipo;
    selector.addEventListener("change", () => {
      if (esTipoSalida(selector.value)) salida.tipo = selector.value;
      actualizarSalidas();
      persistir();
    });
    tipo.append(selector);
    const modo = document.createElement("td");
    const selectorModo = document.createElement("select");
    selectorModo.setAttribute("aria-label", `Modo de la mezcla ${indice + 1}`);
    selectorModo.add(new Option("—", ""));
    for (const [clave, nombre] of Object.entries(modosSalida)) selectorModo.add(new Option(nombre, clave));
    selectorModo.value = salida.modo ?? "";
    selectorModo.addEventListener("change", () => {
      if (esModoSalida(selectorModo.value)) salida.modo = selectorModo.value;
      else delete salida.modo;
      persistir();
    });
    modo.append(selectorModo);
    const equipo = document.createElement("td");
    const selectorEquipo = document.createElement("select");
    selectorEquipo.setAttribute("aria-label", `Equipo de la mezcla ${indice + 1}`);
    selectorEquipo.title = "El aparato que reproduce la mezcla, o el instrumento o la voz del músico que la recibe.";
    selectorEquipo.add(new Option("Sin equipo", ""));
    // Solo se ofrecen equipos que encajan con el tipo de mezcla. Un vínculo anterior que no encaja se conserva a la vista para poder cambiarlo.
    const grupos = [
      { titulo: tiposSalida[salida.tipo], encaje: "altavoz" },
      { titulo: "Músico que la recibe", encaje: "musico" },
      { titulo: "No encaja con esta mezcla", encaje: undefined },
    ] as const;
    for (const { titulo, encaje } of grupos) {
      const opciones = plano.elementos.filter(elemento => encajeDeMezcla(salida.tipo, elemento) === encaje
        && (encaje !== undefined || elemento.id === salida.elementoId));
      if (!opciones.length) continue;
      const grupo = document.createElement("optgroup");
      grupo.label = titulo;
      for (const elemento of opciones) grupo.append(new Option(etiquetaElemento(elemento), elemento.id));
      selectorEquipo.append(grupo);
    }
    selectorEquipo.value = salida.elementoId ?? "";
    selectorEquipo.addEventListener("change", () => {
      if (selectorEquipo.value) salida.elementoId = selectorEquipo.value;
      else delete salida.elementoId;
      const seleccionado = elementoActual();
      if (seleccionado) mostrarSistemaPA(seleccionado);
      persistir();
    });
    equipo.append(selectorEquipo);
    const quitar = document.createElement("td");
    const boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = "×";
    boton.title = `Quitar la mezcla ${indice + 1}`;
    boton.setAttribute("aria-label", `Quitar la mezcla ${indice + 1}`);
    boton.addEventListener("click", () => {
      plano.salidas = salidas.filter(otra => otra !== salida);
      if (!plano.salidas.length) delete plano.salidas;
      actualizarSalidas();
      // El foco sigue en la lista para poder quitar varias seguidas con el teclado.
      const botones = filas.querySelectorAll<HTMLButtonElement>("button");
      (botones[Math.min(indice, botones.length - 1)] ?? control("agregar-salida")).focus();
      persistir(`Se quitó la mezcla ${indice + 1}.`);
    });
    quitar.append(boton);
    const canales = document.createElement("td"), campoCanales = document.createElement("input");
    campoCanales.value = textoDeCanales(salida.canales ?? []);
    campoCanales.placeholder = "1-4, 8";
    campoCanales.setAttribute("aria-label", `Canales que lleva la mezcla ${indice + 1}`);
    campoCanales.addEventListener("change", () => {
      try {
        const numeros = leerCanales(campoCanales.value);
        if (numeros.length) salida.canales = numeros; else delete salida.canales;
        campoCanales.value = textoDeCanales(numeros);
        persistir();
      } catch (error) {
        campoCanales.value = textoDeCanales(salida.canales ?? []);
        avisar(error instanceof Error ? error.message : "Revisa los canales de la mezcla.", true);
      }
    });
    canales.append(campoCanales);
    fila.append(campoTexto(salida.nombre, "Nombre", 70, "nombre"), tipo, modo, equipo, campoTexto(salida.destino, "Destino", 70, "destino"), canales, campoTexto(salida.notas, "Notas", 240, "notas"), quitar);
    filas.append(fila);
  });
  control("salidas-vacio").hidden = salidas.length > 0;
  control("tabla-salidas").hidden = salidas.length === 0;
  control("conteo-salidas").textContent = salidas.length === 1 ? "1 mezcla" : `${salidas.length} mezclas`;
  control<HTMLButtonElement>("agregar-salida").disabled = salidas.length >= MAX_SALIDAS;
  // El inspector muestra qué mezcla alimenta al equipo seleccionado.
  const seleccionado = elementoActual();
  if (seleccionado) mostrarSistemaPA(seleccionado);
}

control("agregar-salida").addEventListener("click", () => {
  const salidas = plano.salidas ??= [];
  if (salidas.length >= MAX_SALIDAS) return;
  salidas.push(salidaNueva(salidas.length + 1));
  actualizarSalidas();
  persistir();
  control("filas-salidas").lastElementChild?.querySelector("input")?.focus();
});

let versiones: Version[] = [];
try { versiones = leerVersiones(localStorage.getItem(CLAVE_VERSIONES)); } catch { /* Sin almacenamiento local no hay versiones. */ }
const formatoFecha = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" });

/** Guarda la lista propuesta. Si el navegador la rechaza, la lista visible no cambia y devuelve false. */
function guardarVersiones(propuesta: Version[], mensaje?: string): boolean {
  try {
    localStorage.setItem(CLAVE_VERSIONES, JSON.stringify(propuesta));
  } catch {
    avisar("No se guardó el cambio en las versiones: el navegador se quedó sin espacio. Quita alguna versión o usa Guardar plano.", true);
    return false;
  }
  versiones = propuesta;
  if (mensaje) avisar(mensaje);
  return true;
}

function mostrarCambios(version: Version) {
  versionComparada = version;
  const cambios = compararPlanos(leerPlano(version.contenido), plano);
  control("titulo-cambios-version").textContent = `Qué cambió desde «${version.nombre}»`;
  control("detalle-cambios-version").replaceChildren(...(cambios.length ? cambios : ["Sin cambios respecto a esta versión."]).map(texto => {
    const item = document.createElement("li");
    item.textContent = texto;
    return item;
  }));
  control("cambios-version").hidden = false;
}

function actualizarVersiones() {
  const lista = control("lista-versiones");
  lista.replaceChildren();
  for (const version of versiones) {
    const item = document.createElement("li");
    const nombre = document.createElement("strong");
    nombre.textContent = version.nombre;
    const fecha = document.createElement("span");
    fecha.className = "sub";
    fecha.textContent = `Revisión ${version.numero} · ${formatoFecha.format(new Date(version.fecha))}`;
    const estadoVersion = document.createElement("select");
    estadoVersion.setAttribute("aria-label", `Estado de «${version.nombre}»`);
    for (const [clave, texto] of Object.entries(estadosVersion)) estadoVersion.add(new Option(texto, clave));
    estadoVersion.value = version.estado;
    estadoVersion.dataset.estado = version.estado;
    estadoVersion.addEventListener("change", () => {
      if (!esEstadoVersion(estadoVersion.value)) return;
      const estadoNuevo = estadoVersion.value;
      if (guardarVersiones(versiones.map(otra => (otra === version ? { ...otra, estado: estadoNuevo } : otra)))) actualizarVersiones();
      else estadoVersion.value = version.estado;
    });
    const accion = (texto: string, alHacer: () => void) => {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.textContent = texto;
      boton.setAttribute("aria-label", `${texto} «${version.nombre}»`);
      boton.addEventListener("click", alHacer);
      return boton;
    };
    item.append(nombre, fecha, estadoVersion,
      accion("Qué cambió", () => mostrarCambios(version)),
      accion("Restaurar", () => reemplazar(leerPlano(version.contenido), `Versión «${version.nombre}» restaurada.`, true)),
      accion("Eliminar", () => {
        if (!window.confirm(`¿Eliminar la versión «${version.nombre}»? No se puede deshacer.`)) return;
        if (!guardarVersiones(versiones.filter(otra => otra !== version), `Versión «${version.nombre}» eliminada.`)) return;
        if (versionComparada?.id === version.id) {
          versionComparada = undefined;
          control("cambios-version").hidden = true;
        }
        actualizarVersiones();
      }));
    lista.append(item);
  }
  control("versiones-vacio").hidden = versiones.length > 0;
  control("conteo-versiones").textContent = versiones.length ? `· ${versiones.length}` : "";
  control<HTMLButtonElement>("guardar-version").disabled = versiones.length >= MAX_VERSIONES;
}

const selectorEstadoVersion = control<HTMLSelectElement>("estado-version");
for (const [clave, texto] of Object.entries(estadosVersion)) selectorEstadoVersion.add(new Option(texto, clave));
control("guardar-version").addEventListener("click", () => {
  const campoNombre = control<HTMLInputElement>("nombre-version");
  const estadoElegido = esEstadoVersion(selectorEstadoVersion.value) ? selectorEstadoVersion.value : "borrador";
  const version = crearVersion(plano, campoNombre.value || plano.nombre || `Versión ${versiones.length + 1}`, estadoElegido, new Date(), versiones);
  if (!guardarVersiones([version, ...versiones].slice(0, MAX_VERSIONES), `Versión «${version.nombre}» guardada como ${estadosVersion[version.estado].toLowerCase()}.`)) return;
  campoNombre.value = "";
  actualizarVersiones();
});
actualizarVersiones();

const formaSerie = control<HTMLSelectElement>("forma-serie");
const tipoSerie = control<HTMLSelectElement>("tipo-serie");
for (const [clave, texto] of Object.entries(formasDeSerie)) formaSerie.add(new Option(texto, clave));
for (const tipo of tiposDeSerie) tipoSerie.add(new Option(tipos[tipo].nombre, tipo));
formaSerie.addEventListener("change", () => {
  control("rotulo-radio-serie").textContent = formaSerie.value === "circulo" ? "Radio (m)" : formaSerie.value === "rectangulo" ? "Medio lado (m)" : "Mitad del largo (m)";
});
control<HTMLFormElement>("formulario-serie").addEventListener("submit", evento => {
  evento.preventDefault();
  try {
    const forma = formaSerie.value as FormaDeSerie;
    const seleccionado = elementoActual();
    const centro: [number, number] = seleccionado ? [seleccionado.x, seleccionado.y] : [plano.ancho / 2, plano.fondo / 2];
    const grupo = nombreDeGrupoLibre(plano, forma === "linea" ? "Línea" : "Anillo");
    const cajas = crearSerieDeAltavoces(plano, {
      forma, tipo: tipoSerie.value as TipoDeSerie, centro, grupo,
      cantidad: control<HTMLInputElement>("cantidad-serie").valueAsNumber,
      radio: control<HTMLInputElement>("radio-serie").valueAsNumber,
      prefijo: control<HTMLInputElement>("prefijo-serie").value,
    });
    insertarVarios(cajas);
    persistir(`${cajas.length} cajas colocadas en «${grupo}». Se mueven y giran juntas.`);
  } catch (error) {
    avisar(error instanceof Error ? error.message : "No se pudo colocar la serie.", true);
  }
});

// Pórtico por medidas: los mismos campos sirven para crearlo y para editarlo después.
const camposDePortico: [CampoPortico, string][] = [["anchoExterior", "Ancho exterior (m)"], ["fondoExterior", "Fondo exterior (m)"], ["alturaLibre", "Altura libre (m)"],
  ["profundidad", "Profundidad del truss (m)"], ["seccion", "Alto de la sección (m)"], ["torreAncho", "Ancho de la torre (m)"], ["torreFondo", "Fondo de la torre (m)"]];
const camposDeSitio: [CampoPortico, string][] = [["x", "Centro X (m)"], ["y", "Centro Y (m)"], ["giro", "Giro (°)"]];
function crearCamposDePortico(contenedor: string, prefijo: string, lista: [CampoPortico, string][]) {
  const campos = new Map<CampoPortico, HTMLInputElement>();
  for (const [clave, rotulo] of lista) {
    const campo = document.createElement("input");
    campo.type = "number";
    campo.id = prefijo + clave;
    campo.step = "any";
    if (Object.hasOwn(rangosPortico, clave)) [campo.min, campo.max] = rangosPortico[clave as keyof typeof rangosPortico].slice(0, 2).map(String);
    control(contenedor).append(campoEntrada(rotulo, campo));
    campos.set(clave, campo);
  }
  return campos;
}
const camposCrear = crearCamposDePortico("campos-portico", "portico-", [...camposDePortico, ...camposDeSitio]);
const camposEditar = crearCamposDePortico("campos-editar-portico", "editar-portico-", camposDePortico);

function mostrarErrorPortico(campos: Map<CampoPortico, HTMLInputElement>, aviso: string, error?: ErrorPortico) {
  for (const [clave, campo] of campos) {
    if (clave === error?.campo) { campo.setAttribute("aria-invalid", "true"); campo.setAttribute("aria-describedby", aviso); }
    else { campo.removeAttribute("aria-invalid"); campo.removeAttribute("aria-describedby"); }
  }
  const nota = control(aviso);
  nota.dataset.error = String(Boolean(error));
  nota.textContent = error?.mensaje ?? "";
}
const formaPortico = control<HTMLSelectElement>("forma-portico");
const esCubo = () => formaPortico.value.startsWith("cubo");
const conRefuerzo = () => formaPortico.value.endsWith("Refuerzo");
/** El fondo exterior solo existe en la estructura con techo. */
const mostrarFondoExterior = (campos: Map<CampoPortico, HTMLInputElement>, visible: boolean) => { campos.get("fondoExterior")!.closest("label")!.hidden = !visible; };
const leerPedidoPortico = (): PedidoPortico => ({ ...(conRefuerzo() ? { intermedia: true } : {}), ...Object.fromEntries([...camposCrear].filter(([clave]) => clave !== "fondoExterior" || esCubo()).map(([clave, campo]) => [clave, campo.valueAsNumber])) as unknown as PedidoPortico });
function ponerPedidoPortico(pedido: Partial<PedidoPortico>) {
  for (const [clave, valor] of Object.entries(pedido)) camposCrear.get(clave as CampoPortico)!.value = String(valor);
}
const medidasDelPlano = () => `${plano.ancho} × ${plano.fondo}`;
/** Plano para el que se eligió el sitio de los campos: con otro ancho o fondo, se vuelve a sugerir. */
let planoDelSitio = "";
function sugerirSitioPortico() {
  planoDelSitio = medidasDelPlano();
  ponerPedidoPortico({ x: plano.ancho / 2, y: esCubo() ? plano.fondo / 2 : Math.max(plano.fondo / 2, Math.round((plano.fondo - 0.5) * 100) / 100), giro: 0 });
}
function sugerirPortico() {
  mostrarFondoExterior(camposCrear, esCubo());
  if (esCubo()) { ponerPedidoPortico(medidasInicialesCubo(plano)); sugerirSitioPortico(); return; }
  const anchoExterior = Math.max(1, Math.min(medidasInicialesPortico.anchoExterior, Math.floor(plano.ancho * 2) / 2));
  ponerPedidoPortico({ ...medidasInicialesPortico, anchoExterior });
  sugerirSitioPortico();
}

let choquesPendientes: ReturnType<typeof setTimeout> | undefined;
/** Rehace la previa con lo que dicen los campos. Si no se puede armar, conserva la última válida y explica qué corregir. */
function actualizarPreviaPortico() {
  const pedido = leerPedidoPortico(), error = errorDePortico(plano, pedido);
  mostrarErrorPortico(camposCrear, "aviso-portico", error);
  clearTimeout(choquesPendientes);
  if (!error) {
    try {
      previaPortico = crearPortico(plano, pedido);
      const alto = pedido.alturaLibre + pedido.seccion, paso = pedido.anchoExterior - 2 * pedido.torreAncho;
      control("aviso-portico").textContent = `Paso libre entre torres: ${metros(paso)} m${pedido.fondoExterior === undefined ? "" : ` de frente y ${metros(pedido.fondoExterior - 2 * pedido.torreFondo)} m de lado`}. Alto total: ${metros(alto)} m.`;
      choquesPendientes = setTimeout(avisarChoquesDePrevia, 150);
    } catch (fallo) {
      const nota = control("aviso-portico");
      nota.dataset.error = "true";
      nota.textContent = fallo instanceof Error ? fallo.message : "No se pudo armar la estructura.";
    }
  }
  repintar();
}
function avisarChoquesDePrevia() {
  if (!previaPortico.length) return;
  // Solo se miran los equipos cercanos: revisar todo el montaje en cada cambio se notaría en un equipo lento.
  const radio = (e: Elemento) => Math.hypot(e.ancho, e.fondo) / 2 + 1;
  const cerca = plano.elementos.filter(e => !sePisa(e.tipo) && previaPortico.some(p => Math.hypot(e.x - p.x, e.y - p.y) <= radio(e) + radio(p)));
  const cruces = analizarPlano({ ...plano, elementos: [...cerca, ...previaPortico] }).cruces;
  const nombres = [...new Set(cruces.flatMap(({ a, b }) => esPrevia(a) === esPrevia(b) ? [] : [esPrevia(a) ? b : a]))]
    .map(id => etiquetaElemento(cerca.find(e => e.id === id)!));
  if (nombres.length) control("aviso-portico").textContent += ` Se cruza con ${nombres.slice(0, 3).join(", ")}${nombres.length > 3 ? ` y ${nombres.length - 3} más` : ""}.`;
  control("lectura-portico").textContent = `Vista previa · ${control("aviso-portico").textContent}`;
}
function moverPrevia(dx: number, dy: number) {
  const pedido = leerPedidoPortico();
  anclaPrevia ??= { x: pedido.x, y: pedido.y };
  const { x0, x1, y0, y1 } = limitesPlano(plano);
  ponerPedidoPortico(dx || dy ? { x: coordenada(anclaPrevia.x + dx, x1, plano.rejilla, x0), y: coordenada(anclaPrevia.y + dy, y1, plano.rejilla, y0) } : anclaPrevia);
  actualizarPreviaPortico();
}
function mostrarAccionesPortico(conPrevia: boolean) {
  control("ver-portico").hidden = conPrevia;
  control("acciones-portico").hidden = !conPrevia;
  control("barra-portico").hidden = !conPrevia;
}
function cerrarPrevia() {
  clearTimeout(choquesPendientes);
  const habia = previaPortico.length > 0;
  previaPortico = [];
  anclaPrevia = undefined;
  mostrarAccionesPortico(false);
  mostrarErrorPortico(camposCrear, "aviso-portico");
  if (habia) repintar();
}
sugerirPortico();
formaPortico.addEventListener("change", () => {
  const conPrevia = previaPortico.length > 0;
  cerrarPrevia();
  sugerirPortico();
  if (conPrevia) control("ver-portico").click();
});
control("ver-portico").addEventListener("click", () => {
  if (planoDelSitio !== medidasDelPlano()) sugerirSitioPortico();
  actualizarPreviaPortico();
  if (!previaPortico.length) { [...camposCrear.values()].find(campo => campo.ariaInvalid === "true")?.focus(); return; }
  mostrarAccionesPortico(true);
  control("titulo-escenario").closest("section")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  avisar(`Vista previa: ${nombreDeEstructura(esCubo()).toLowerCase()}${conRefuerzo() ? " con refuerzo" : ""}. Arrástrala para ubicarla; nada cambia en el plano hasta que la crees.`);
});
for (const [clave, campo] of camposCrear) campo.addEventListener("input", () => {
  if (clave === "x" || clave === "y" || clave === "giro") planoDelSitio = medidasDelPlano();
  if (previaPortico.length) actualizarPreviaPortico();
  else if (control("aviso-portico").dataset.error === "true") mostrarErrorPortico(camposCrear, "aviso-portico", errorDePortico(plano, leerPedidoPortico()));
});
for (const id of ["cancelar-portico", "cancelar-portico-aqui"]) control(id).addEventListener("click", () => {
  cerrarPrevia();
  avisar("Vista previa cancelada. El plano no cambió.");
});
window.addEventListener("keydown", evento => {
  if (evento.key !== "Escape" || !previaPortico.length || anclaPrevia || document.querySelector("dialog[open]")) return;
  evento.preventDefault();
  cerrarPrevia();
  avisar("Vista previa cancelada. El plano no cambió.");
});
control<HTMLFormElement>("formulario-portico").addEventListener("submit", evento => {
  evento.preventDefault();
  // Entrar en un campo sin vista previa la abre; se crea solo lo que ya se vio.
  if (!previaPortico.length) { control("ver-portico").click(); return; }
  const pedido = leerPedidoPortico(), error = errorDePortico(plano, pedido);
  mostrarErrorPortico(camposCrear, "aviso-portico", error);
  if (error) { camposCrear.get(error.campo)?.focus(); return; }
  try {
    const piezas = crearPortico(plano, pedido);
    cerrarPrevia();
    // Queda elegida la última: la viga de adelante, para que lo que se agregue cuelgue al frente.
    const frente = piezas.find(e => e.estructura?.pieza === "travesano")!;
    insertarVarios([...piezas.filter(e => e !== frente), frente], `«${frente.grupo}» lista. Elige una luz, un line array o una pantalla en el catálogo para colgarla de ella.`);
    sugerirPortico();
  } catch (fallo) {
    avisar(fallo instanceof Error ? fallo.message : "No se pudo crear la estructura.", true);
  }
});

const nombreDeSoporte = (soporte: Elemento) => porticoDe(plano, soporte)?.atras ? `${etiquetaElemento(soporte)} de «${soporte.grupo}»` : soporte.grupo ? `«${soporte.grupo}»` : etiquetaElemento(soporte);
/** Las piezas que se quitan con esta: un pórtico o un cubo sale completo. */
function piezasJuntas(id: string): string[] {
  const portico = porticoDe(plano, plano.elementos.find(e => e.id === id));
  return portico ? piezasDe(portico).map(e => e.id) : [id];
}

/** Pórtico, estructura de la que cuelga y equipos colgados del elemento seleccionado. */
function mostrarEstructura(elemento: Elemento) {
  const portico = porticoDe(plano, elemento), soporte = soporteDe(plano, elemento);
  control("editar-portico").hidden = !portico;
  mostrarPareja(elemento);
  mostrarErrorPortico(camposEditar, "aviso-editar-portico");
  if (portico) {
    const medidas = medidasDePortico(portico);
    for (const [clave, campo] of camposEditar) campo.value = String(medidas[clave] ?? "");
    mostrarFondoExterior(camposEditar, Boolean(portico.atras));
    control("titulo-editar-portico").textContent = nombreDeEstructura(!!portico.atras);
  }
  const motivo = portico ? "Sale de las medidas de la estructura." : "";
  for (const [campo, eje] of propiedades3d) {
    const deSoporte = eje === "z" && soporte ? "La altura la da la estructura de la que cuelga." : "";
    const deModulos = elemento.pantalla && (eje === "ancho" || eje === "alto") ? "Sale de los módulos de la pantalla." : "";
    if (campo.readOnly && elemento.arreglo && eje !== "z") continue;
    campo.readOnly = Boolean(motivo || deSoporte || deModulos);
    campo.title = motivo || deSoporte || deModulos;
  }
  const borde = control<HTMLInputElement>("colgado-arreglo");
  borde.readOnly = Boolean(soporte);
  borde.title = soporte ? "La altura la da la estructura de la que cuelga." : "";

  const soportes = plano.elementos.filter(esSoporte);
  control("campo-colgado").hidden = !puedeColgar(elemento) || (!soportes.length && !elemento.colgadoDe);
  const selector = control<HTMLSelectElement>("colgado-de");
  selector.replaceChildren(new Option("Nada (suelto)", ""), ...soportes.map(s => new Option(s.grupo ? `${etiquetaElemento(s)} · ${s.grupo}` : etiquetaElemento(s), s.id)),
    ...(elemento.colgadoDe && !soporte ? [new Option("Estructura que ya no está", elemento.colgadoDe)] : []));
  selector.value = elemento.colgadoDe ?? "";
  const base = soporteElegido(plano, elemento), colgados = base ? colgadosDe(plano, base).length : 0;
  control("campo-colgados").hidden = !colgados;
  if (base) control("conteo-colgados").textContent = `${colgados === 1 ? "Cuelga 1 equipo" : `Cuelgan ${colgados} equipos`} de ${nombreDeSoporte(base)}.`;
  control<HTMLButtonElement>("repartir-colgados").disabled = colgados < 2;
  const luces = base ? lucesDe(plano, base).length : 0;
  control("repartir-luces").hidden = !luces || luces === colgados;
  control("campo-cantidad-luces").hidden = !soporte || !esLuz(elemento);
  if (soporte && esLuz(elemento)) control<HTMLInputElement>("cantidad-luces").value = String(lucesIguales(plano, soporte, elemento).length);
  mostrarPantalla(elemento);
}

const camposPantalla = { columnas: control<HTMLInputElement>("columnas-pantalla"), filas: control<HTMLInputElement>("filas-pantalla"),
  ancho: control<HTMLInputElement>("ancho-modulo"), alto: control<HTMLInputElement>("alto-modulo") };
function mostrarPantalla(elemento: Elemento) {
  control("panel-pantalla").hidden = elemento.tipo !== "led";
  if (elemento.tipo !== "led") return;
  const { pantalla } = elemento;
  control("campos-pantalla").hidden = !pantalla;
  control("aviso-pantalla").textContent = "";
  control("alternar-modulos").textContent = pantalla ? "Usar medidas libres" : "Armar por módulos";
  if (pantalla) {
    camposPantalla.columnas.value = String(pantalla.columnas);
    camposPantalla.filas.value = String(pantalla.filas);
    camposPantalla.ancho.value = String(pantalla.modulo.ancho);
    camposPantalla.alto.value = String(pantalla.modulo.alto);
    control("resumen-pantalla").textContent = `${nombreDePantalla(pantalla)}. Escribe la medida del módulo que vas a usar; peso y consumo no se calculan.`;
  } else {
    const propuesta = pantallaPara(elemento.ancho, elemento.alto);
    control("resumen-pantalla").textContent = `Hoy mide ${metros(elemento.ancho)} × ${metros(elemento.alto)} m sin módulos. Por módulos de ${metros(moduloInicial.ancho)} × ${metros(moduloInicial.alto)} m quedaría de ${propuesta.columnas} × ${propuesta.filas}: ${nombreDePantalla(propuesta)}.`;
  }
}
function ponerPantalla(pantalla: PantallaLed) {
  const elemento = elementoActual();
  if (elemento?.tipo !== "led") return;
  let avisos: string[];
  try {
    avisos = cambiarPantalla(plano, elemento, pantalla);
  } catch (fallo) {
    const motivo = fallo instanceof Error ? fallo.message : "Revisa los módulos de la pantalla.";
    mostrarInspector();
    control("aviso-pantalla").textContent = `${motivo} La pantalla no cambió.`;
    avisar(motivo, true);
    return;
  }
  mostrarInspector();
  control("aviso-pantalla").textContent = avisos.join(" ");
  actualizarInventario();
  repintar();
  persistir([`Pantalla de ${pantalla.columnas} × ${pantalla.filas}: ${nombreDePantalla(pantalla)}.`, avisos[0] ?? "", avisos.length > 1 ? `Hay ${avisos.length} avisos de espacio en el panel.` : ""].filter(Boolean).join(" "));
}
for (const campo of Object.values(camposPantalla)) campo.addEventListener("change", () => {
  const actual = elementoActual()?.pantalla;
  if (!actual) return;
  ponerPantalla({ columnas: camposPantalla.columnas.valueAsNumber, filas: camposPantalla.filas.valueAsNumber,
    modulo: { ancho: camposPantalla.ancho.valueAsNumber, alto: camposPantalla.alto.valueAsNumber } });
});
control("alternar-modulos").addEventListener("click", () => {
  const elemento = elementoActual();
  if (elemento?.tipo !== "led") return;
  if (!elemento.pantalla) { ponerPantalla(pantallaPara(elemento.ancho, elemento.alto)); return; }
  delete elemento.pantalla;
  mostrarInspector();
  actualizarInventario();
  repintar();
  persistir("La pantalla conserva su tamaño y ya no se cuenta por módulos.");
});
/** Una pantalla del catálogo nace por módulos y, si va a una estructura, con las columnas que quepan. */
function armarPantallaNueva(elemento: Elemento, soporte?: Elemento) {
  if (elemento.tipo !== "led" || elemento.modeloComercial || elemento.pantalla) return;
  elemento.pantalla = pantallaDeCatalogo(soporte && 2 * medioTramo(plano, soporte));
  aplicarPantalla(elemento);
}

for (const [clave, campo] of camposEditar) campo.addEventListener("change", () => {
  const portico = porticoDe(plano, elementoActual());
  if (!portico) return;
  const error = conColgados(plano, () => editarPortico(plano, portico, { [clave]: campo.valueAsNumber }));
  if (error) {
    mostrarErrorPortico(camposEditar, "aviso-editar-portico", { campo: camposEditar.has(error.campo) ? error.campo : clave, mensaje: error.mensaje });
    return;
  }
  mostrarInspector();
  actualizarInventario();
  repintar();
  persistir(`«${portico.grupo}»: medidas actualizadas.`);
});
control("separar-portico").addEventListener("click", () => {
  const portico = porticoDe(plano, elementoActual());
  if (!portico) return;
  plano.elementos = separarPortico(plano, portico);
  recargarFotosPropias();
  mostrarInspector();
  actualizarLista();
  repintar();
  persistir(`«${portico.grupo}» quedó en ${piezasDe(portico).length} piezas sueltas, en el mismo sitio.`);
});
control<HTMLSelectElement>("colgado-de").addEventListener("change", evento => {
  const elemento = elementoActual(), id = (evento.currentTarget as HTMLSelectElement).value;
  if (!elemento) return;
  const soporte = plano.elementos.find(e => e.id === id && esSoporte(e));
  let mensaje: string;
  if (soporte) {
    // Al colgarlo de otra estructura se busca un sitio libre; en la misma conserva el suyo.
    const [largo, costado] = enEjesDe(soporte, elemento.x, elemento.y), debajo = Math.abs(costado) <= 0.5 && Math.abs(largo) <= soporte.ancho / 2;
    const prueba = debajo ? elemento : { ...elemento, x: soporte.x, y: soporte.y, giro: soporte.giro };
    const destino = huecoLibre({ ...plano, elementos: plano.elementos.filter(e => e !== elemento) }, soporte, prueba);
    const giro = elemento.giro;
    if (!debajo) elemento.giro = soporte.giro;
    const motivo = destino === undefined ? "No queda espacio libre en esa estructura." : colgar(plano, elemento, soporte, destino);
    if (motivo) { elemento.giro = giro; mostrarInspector(); avisar(motivo, true); return; }
    mensaje = `${etiquetaElemento(elemento)} quedó colgado de ${nombreDeSoporte(soporte)}.`;
  } else {
    delete elemento.colgadoDe;
    mensaje = `${etiquetaElemento(elemento)} quedó suelto, a la misma altura.`;
  }
  mostrarInspector();
  repintar();
  persistir(mensaje);
});
control("repartir-colgados").addEventListener("click", () => {
  const elemento = elementoActual();
  const soporte = elemento && soporteElegido(plano, elemento);
  if (!soporte) return;
  const motivo = repartirColgados(plano, soporte);
  if (motivo) { avisar(motivo, true); return; }
  mostrarInspector();
  repintar();
  persistir("Equipos repartidos con el mismo espacio entre ellos.");
});

control("repartir-luces").addEventListener("click", () => {
  const elemento = elementoActual();
  const soporte = elemento && soporteElegido(plano, elemento);
  if (!soporte) return;
  const motivo = repartirLuces(plano, soporte);
  if (motivo) { avisar(motivo, true); return; }
  mostrarInspector();
  repintar();
  persistir("Luces repartidas en el espacio libre. Lo demás quedó en su sitio.");
});
control<HTMLInputElement>("cantidad-luces").addEventListener("change", evento => {
  const elemento = elementoActual(), soporte = elemento && soporteDe(plano, elemento);
  if (!elemento || !soporte) return;
  try {
    const { nuevas, quitadas } = cantidadDeLuces(plano, soporte, elemento, (evento.currentTarget as HTMLInputElement).valueAsNumber);
    recargarFotosPropias();
    mostrarInspector();
    actualizarLista();
    actualizarInventario();
    mostrarCreditos();
    repintar();
    persistir(nuevas.length ? `Se agregaron ${nuevas.length} y las luces quedaron repartidas.` : quitadas.length ? `Se quitaron ${quitadas.length} y las demás quedaron repartidas.` : "Luces repartidas.");
  } catch (fallo) {
    mostrarInspector();
    avisar(fallo instanceof Error ? fallo.message : "No se pudo cambiar la cantidad de luces.", true);
  }
});

/** Después de mover: lo colgado se reacomoda en su estructura o se suelta, y un equipo solo se engancha a la que tenga encima. */
function acomodarTrasMover(ids: string[]): string | undefined {
  const pasos = acomodarMovidos(plano, plano.elementos.filter(e => ids.includes(e.id)));
  if (pasos.length) { mostrarInspector(); repintar(); }
  const enElAire = porticosDe(plano).filter(portico => ids.includes(portico.travesano.id) && desnivelDeTorres(plano, portico) > 0.001);
  return [...pasos.map(({ e, paso }) => paso === "colgado" ? `${etiquetaElemento(e)} se enganchó a ${nombreDeSoporte(soporteDe(plano, e)!)}.`
    : `${etiquetaElemento(e)} se soltó de la estructura y conserva su altura.`),
  ...enElAire.map(({ grupo }) => `Las torres de «${grupo}» quedaron en pisos distintos. Muévelo para que todas apoyen al mismo nivel.`)].join(" ") || undefined;
}
/** Un equipo colgado que cambió de tamaño sigue pegado a su estructura; si ya no cabe, se suelta y se explica. */
function reengancharTrasMedir(elemento: Elemento): string | undefined {
  const soporte = soporteDe(plano, elemento), motivo = soporte && colgar(plano, elemento, soporte);
  if (!motivo) return;
  delete elemento.colgadoDe;
  return `${motivo} Quedó suelto.`;
}

/** Duplica el pórtico completo, o lo que esté unido al elemento, con lo que cuelga. */
function duplicarConjunto(elemento: Elemento) {
  const equipos = bloqueDeSeleccion(plano, new Set([elemento.id]));
  const copias = duplicarSeleccion(plano, equipos, equipos.map(() => uuid()));
  if (!copias) { avisar(`El conjunto no se puede duplicar dentro del espacio del plano o supera el límite de ${MAX_ELEMENTOS} equipos.`, true); return; }
  agregarCopias(copias, copias[equipos.indexOf(elemento)], `Se duplicaron ${copias.length} equipos.`);
}
function agregarCopias(copias: Elemento[], elegida: Elemento, mensaje: string) {
  plano.elementos.push(...copias);
  seleccionar(elegida.id);
  actualizarLista();
  actualizarInventario();
  mostrarCreditos();
  persistir(mensaje);
  if (copias.some(equipo => equipo.foto || equipo.fotoPlanta)) void refrescarFotos();
}
control("duplicar-espejo").addEventListener("click", () => {
  const elemento = elementoActual();
  if (!elemento) return;
  // Un equipo colgado se copia solo; una pieza de un conjunto o una estructura llevan lo que tienen unido.
  const soporte = soporteDe(plano, elemento), conjunto = bloqueDeSeleccion(plano, new Set([(soporte ?? elemento).id]));
  const copiar = (equipos: Elemento[], mensaje?: string) => {
    const copias = copiarEnEspejo(plano, equipos);
    agregarCopias(copias, copias[equipos.indexOf(elemento)], mensaje ?? (copias.length === 1 ? "Copia creada al lado opuesto." : `Se copiaron ${copias.length} equipos al lado opuesto.`));
  };
  try {
    copiar(soporte ? [elemento] : conjunto);
  } catch (fallo) {
    // Sin estructura al otro lado, se copia la propia con todo lo que cuelga. Si tampoco cabe, vale el primer motivo.
    if (soporte && conjunto.includes(elemento)) try {
      copiar(conjunto, `Al otro lado no había estructura: se copió ${nombreDeSoporte(soporte)} con lo que cuelga.`);
      return;
    } catch { /* se explica abajo */ }
    avisar(fallo instanceof Error ? fallo.message : "No se pudo copiar al lado opuesto.", true);
  }
});

function nombresPersonalizados(modelo: { nombre: string; elementos: Elemento[] }) {
  return [...new Set(modelo.elementos.map(elemento => elemento.etiqueta.trim())
    .filter(nombre => nombre && nombre !== modelo.nombre && nombre !== tipos[modelo.elementos[0].tipo].nombre))];
}

function rotuloRider(nombre: string) {
  return idiomaActual() === "en" ? nombreRiderEnIngles(nombre) ?? traducirNombre(nombre) : nombre;
}
/** Cuántos equipos agrega «Poner». Un line array se pide por cajas, pero se pone un arreglo. */
const porPoner = (fila: FilaRider) => fila.tipo === "lineArray" ? 1 : fila.rider - fila.colocados;
const tituloDeSeccion = (seccion: SeccionRider) => titulosSeccion[seccion][idiomaActual() === "en" ? 1 : 0];
/** Con `poner`, cada equipo pendiente de un rider propio trae un botón para llevarlo al plano. */
function tablaRider(rider: NonNullable<ReturnType<typeof inventarioDelRider>>, poner?: (fila: FilaRider) => void) {
  const tabla = document.createElement("table");
  tabla.className = "plot-tabla-rider";
  tabla.setAttribute("aria-label", rotuloRider(rider.nombre));
  const encabezado = tabla.createTHead().insertRow();
  for (const titulo of [doc("equipo"), doc("unidades")]) {
    const celda = document.createElement("th");
    celda.scope = "col";
    celda.textContent = titulo;
    encabezado.append(celda);
  }
  const cuerpo = tabla.createTBody();
  let seccion: SeccionRider | undefined;
  for (const equipo of rider.equipos) {
    if (equipo.seccion && equipo.seccion !== seccion) {
      seccion = equipo.seccion;
      const titulo = cuerpo.insertRow(), celda = document.createElement("th");
      titulo.className = "rider-seccion";
      celda.colSpan = 2;
      celda.scope = "colgroup";
      celda.textContent = tituloDeSeccion(seccion);
      titulo.append(celda);
    }
    const fila = cuerpo.insertRow();
    fila.dataset.estado = equipo.reserva ? "reserva" : equipo.colocados < equipo.rider ? "pendiente" : "completo";
    for (const dato of [rotuloRider(equipo.nombre), equipo.rider || equipo.reserva || "—"]) {
      fila.insertCell().textContent = String(dato);
    }
    // El documento solo dice qué se pide. Lo que falta por ubicar se avisa en la app, junto al botón «Poner».
    const detalle = [equipo.reserva && doc("respaldo"), equipo.notas, poner && equipo.colocados < equipo.rider && `${estadoDeFila(equipo)} por poner en el plano`, poner && equipo.porTipo && "Contado por tipo: confirma el modelo."].filter(Boolean).join(" · ");
    if (detalle) {
      const nota = document.createElement("small");
      nota.textContent = detalle;
      fila.cells[0].append(nota);
    }
    if (poner && equipo.tipo && equipo.colocados < equipo.rider) {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "rider-poner";
      boton.textContent = porPoner(equipo) > 1 ? `Poner ${porPoner(equipo)}` : "Poner";
      boton.setAttribute("aria-label", `Poner ${equipo.nombre} en el plano${porPoner(equipo) > 1 ? `: ${porPoner(equipo)}` : ""}`);
      boton.addEventListener("click", () => poner(equipo));
      fila.cells[0].prepend(boton);
    }
  }
  return tabla;
}

function actualizarInventario() {
  const inventario = control("inventario-plano");
  const cantidad = plano.elementos.length;
  const conteo = control("conteo-inventario");
  const resumen = cantidad === 1 ? "1 elemento" : `${cantidad} elementos`;
  if (conteo.textContent !== resumen) conteo.textContent = resumen;
  control("inventario-vacio").hidden = cantidad !== 0;
  const grupos = inventarioPlano(plano).map(grupo => {
    const seccion = document.createElement("section");
    seccion.className = "plot-inventario-grupo";
    seccion.dataset.grupo = grupo.grupo;
    const titulo = document.createElement("h3");
    titulo.textContent = grupo.nombre;
    const lista = document.createElement("ul");
    for (const modelo of grupo.modelos) {
      const item = document.createElement("li");
      item.dataset.tipo = modelo.tipo;
      const fila = document.createElement("div");
      fila.className = "plot-inventario-modelo";
      const nombreModelo = document.createElement("span");
      nombreModelo.textContent = conParal(modelo.nombre, modelo.elementos[0], "es");
      const unidades = document.createElement("b");
      unidades.textContent = `×${modelo.unidades}`;
      unidades.setAttribute("aria-label", modelo.pantallas.length ? `${modelo.unidades} ${modelo.unidades === 1 ? "módulo" : "módulos"}` : modelo.arreglos.length ? `${modelo.unidades} ${modelo.unidades === 1 ? "caja" : "cajas"}` : `${modelo.unidades} ${modelo.unidades === 1 ? "unidad" : "unidades"}`);
      fila.append(nombreModelo, unidades);
      item.append(fila);
      const nombres = [repartoDeCajas(modelo.arreglos), repartoDeModulos(modelo.pantallas), ...nombresPersonalizados(modelo)].filter(Boolean);
      if (nombres.length) {
        const detalle = document.createElement("p");
        detalle.className = "plot-inventario-nombres";
        detalle.textContent = nombres.join(" · ");
        item.append(detalle);
      }
      lista.append(item);
    }
    seccion.append(titulo, lista);
    return seccion;
  });
  inventario.replaceChildren(...grupos);
  const rider = inventarioDelRider(plano);
  control("editar-rider").textContent = rider ? "Editar rider" : "+ Crear rider";
  control("inventario-rider").hidden = !rider;
  control("titulo-inventario-rider").textContent = rider ? `Rider · ${rotuloRider(rider.nombre)}` : "Rider";
  control("detalle-inventario-rider").replaceChildren(...(rider ? [tablaRider(rider, ponerDelRider)] : []));
}

function refrescarPlano() {
  cerrarPrevia();
  actualizarRetardos();
  actualizarEnergia();
  descartarFicha();
  ultimoPedido = new Set();
  deshacerAsistente.hidden = true;
  personalizadosAsistente.hidden = true;
  respuestaAsistente.hidden = true;
  nombre.value = plano.nombre;
  sincronizarMusicos();
  sincronizarHoja();
  ancho.value = String(plano.ancho);
  fondo.value = String(plano.fondo);
  altura.value = String(plano.alturaEscenario);
  sincronizarZonas();
  rejilla.checked = plano.rejilla;
  notas.value = plano.notas;
  sincronizarDocumento();
  // Si se quitó el filtro del rider, deshacer un cambio no lo vuelve a poner.
  if (riderFiltrado !== plano.rider) {
    riderFiltrado = plano.rider;
    filtroBackline.value = plano.rider ?? "";
    filtroGrupo.disabled = Boolean(plano.rider);
  }
  filtrarBiblioteca();
  sincronizarCategorias();
  actualizarCapas();
  actualizarMedidas();
  mostrarInspector();
  actualizarLista();
  actualizarSalidas();
  actualizarArea();
  actualizarCotas();
  actualizarCableado();
  actualizarInventario();
  mostrarCreditos();
  repintar();
  void refrescarFotos();
}

function actualizarMedidas() {
  const medidas = dimensionesDelPlano(plano), [tamano, tarima, ...zonas] = medidas.split(" · "), resto = document.createElement("span");
  resto.className = "plot-medidas-resto";
  resto.textContent = zonas.length ? " · " + zonas.join(" · ") : "";
  control("medidas-plano").replaceChildren(`${tamano} · ${tarima}`, resto);
  control("medidas-plano").title = zonas.length ? medidas : "";
  mostrarAforo();
}

function poderReemplazar() {
  return respaldo === JSON.stringify(plano) || window.confirm("¿Reemplazar el plano actual? Los cambios que no hayas guardado en un archivo se perderán.");
}

/** Devuelve false si la persona canceló y el plano actual sigue igual. */
function reemplazar(nuevo: Plano, mensaje: string, desdeArchivo = false): boolean {
  // Sin cambios desde el último archivo no se pregunta: se dice por qué, para que no parezca un reemplazo accidental.
  const yaGuardado = respaldo === JSON.stringify(plano) && plano.elementos.length > 0;
  if (!poderReemplazar()) return false;
  if (yaGuardado) mensaje += " El anterior no tenía cambios sin guardar en archivo; Deshacer lo recupera.";
  cancelarGestoPlanta();
  plano = nuevo;
  respaldo = JSON.stringify(desdeArchivo ? nuevo : planoNuevo());
  idSeleccionado = "";
  marcados.clear();
  activarSeleccionMultiple(false);
  activarMedicion(false);
  activarArea(false);
  activarCota(false);
  camaraPlanta = camaraEncuadrada;
  actualizarZoomPlanta();
  soltarCamara();
  visor.encuadrar();
  refrescarPlano();
  persistir(mensaje);
  return true;
}

function mostrarConsumo(elemento: Elemento) {
  control<HTMLInputElement>("vatios-elemento").value = elemento.vatios === undefined ? "" : String(elemento.vatios);
  control<HTMLInputElement>("circuito-elemento").value = elemento.circuito ?? "";
}

function tablaEnergia(documento = false) {
  const cargas = cargasPorCircuito(plano);
  if (!cargas.length) return;
  const t = documento ? doc : pantalla;
  const n = new Intl.NumberFormat(documento && idiomaActual() === "en" ? "en" : "es-CO", { maximumFractionDigits: 1 });
  const tabla = document.createElement("table");
  tabla.className = "plot-tabla-energia";
  const encabezado = tabla.createTHead().insertRow();
  for (const clave of ["circuito", "equipos", "consumo", "corriente", "usoBreaker"] as const) {
    const celda = document.createElement("th");
    celda.scope = "col";
    celda.textContent = t(clave);
    encabezado.append(celda);
  }
  const cuerpo = tabla.createTBody();
  for (const carga of cargas) {
    const fila = cuerpo.insertRow();
    fila.dataset.estado = carga.estado;
    const nota = carga.estado === "alto" ? ` · ${t("cargaAlta")}` : carga.estado === "excedido" ? ` · ${t("cargaExcedida")}` : "";
    const equipos = carga.equipos.map(elemento => (documento ? etiquetaDocumento(elemento) : etiquetaElemento(elemento))).join(", ");
    for (const dato of [carga.circuito || t("sinCircuito"), equipos, n.format(carga.vatios), n.format(carga.amperios), carga.circuito ? `${n.format(carga.uso * 100)} %${nota}` : "—"]) {
      fila.insertCell().textContent = dato;
    }
  }
  return tabla;
}

function actualizarEnergia() {
  const ajustes = ajustesDeEnergia(plano);
  const voltaje = control<HTMLInputElement>("voltaje-energia"), breaker = control<HTMLInputElement>("breaker-energia");
  if (document.activeElement !== voltaje) voltaje.value = String(ajustes.voltaje);
  if (document.activeElement !== breaker) breaker.value = String(ajustes.breaker);
  control("tabla-energia").replaceChildren(tablaEnergia() ?? "Ningún equipo tiene consumo escrito todavía.");
  const total = vatiosTotales(plano);
  control("total-energia").textContent = total ? `${new Intl.NumberFormat("es-CO").format(total)} W en total` : "";
  const problemas = cargasPorCircuito(plano).filter(carga => carga.estado === "alto" || carga.estado === "excedido");
  const aviso = control("aviso-energia");
  aviso.hidden = !problemas.length;
  aviso.textContent = problemas.length ? `Revisa la carga de: ${problemas.map(carga => carga.circuito).join(", ")}.` : "";
  control("circuitos-usados").replaceChildren(...[...new Set(plano.elementos.flatMap(elemento => (elemento.circuito ? [elemento.circuito] : [])))].map(nombre => new Option(nombre, nombre)));
}

for (const [id, campo] of [["voltaje-energia", "voltaje"], ["breaker-energia", "breaker"]] as const) {
  control<HTMLInputElement>(id).addEventListener("change", () => {
    const entrada = control<HTMLInputElement>(id);
    if (!entrada.reportValidity()) return;
    plano.energia = { ...ajustesDeEnergia(plano), [campo]: entrada.valueAsNumber };
    persistir();
  });
}
control<HTMLInputElement>("vatios-elemento").addEventListener("change", () => {
  const elemento = elementoActual(), entrada = control<HTMLInputElement>("vatios-elemento");
  if (!elemento || !entrada.reportValidity()) return;
  if (entrada.value === "") delete elemento.vatios;
  else elemento.vatios = entrada.valueAsNumber;
  persistir();
});
control<HTMLInputElement>("circuito-elemento").addEventListener("change", () => {
  const elemento = elementoActual();
  if (!elemento) return;
  const nombre = recortarTexto(control<HTMLInputElement>("circuito-elemento").value.trim(), 20);
  if (nombre) elemento.circuito = nombre;
  else delete elemento.circuito;
  persistir();
});

function estaEscribiendo() {
  const activo = document.activeElement;
  return activo instanceof HTMLTextAreaElement || (activo instanceof HTMLInputElement && activo.type === "text");
}

function actualizarHistorial() {
  control<HTMLButtonElement>("deshacer-plano").disabled = !historial.puedeDeshacer;
  control<HTMLButtonElement>("rehacer-plano").disabled = !historial.puedeRehacer;
}

function anotarCambio() {
  historial.registrar(JSON.stringify(plano), { escribiendo: estaEscribiendo() });
  actualizarHistorial();
}

function viajarEnElHistorial(direccion: "deshacer" | "rehacer") {
  cancelarGestoPlanta();
  const estado = direccion === "deshacer" ? historial.deshacer() : historial.rehacer();
  if (estado === undefined) return;
  if (poniendoCota) activarCota(false);
  restaurando = true;
  try {
    plano = leerPlano(estado);
    if (!plano.elementos.some(elemento => elemento.id === idSeleccionado)) idSeleccionado = "";
    refrescarPlano();
    persistir(direccion === "deshacer" ? "Cambio deshecho." : "Cambio rehecho.");
  } catch (error) {
    avisar(error instanceof Error ? error.message : "No se pudo recuperar ese estado.", true);
  } finally {
    restaurando = false;
    actualizarHistorial();
  }
}

control("deshacer-plano").addEventListener("click", () => viajarEnElHistorial("deshacer"));
control("rehacer-plano").addEventListener("click", () => viajarEnElHistorial("rehacer"));
window.addEventListener("keydown", evento => {
  if (!(evento.ctrlKey || evento.metaKey) || evento.altKey || estaEscribiendo()) return;
  // En los campos numéricos y de búsqueda manda el deshacer propio del navegador.
  if (evento.target instanceof HTMLInputElement && !["checkbox", "range"].includes(evento.target.type)) return;
  const tecla = evento.key.toLowerCase();
  const direccion = tecla === "z" ? (evento.shiftKey ? "rehacer" : "deshacer") : tecla === "y" ? "rehacer" : undefined;
  if (!direccion) return;
  evento.preventDefault();
  viajarEnElHistorial(direccion);
});

function filtrarVarios() {
  const palabras = textoBusqueda(control<HTMLInputElement>("buscar-varios").value).split(/\s+/);
  const filas = control("lista-varios").querySelectorAll("label");
  let visibles = 0;
  for (const fila of filas) {
    const nombre = textoBusqueda(fila.textContent ?? "");
    fila.hidden = !palabras.every(p => nombre.includes(p));
    if (!fila.hidden) visibles++;
  }
  control("resultado-varios").textContent = visibles ? visibles + " de " + filas.length + " · Marcados " +
    control("lista-varios").querySelectorAll("input:checked").length : "Sin coincidencias. Prueba otro nombre.";
}
control("buscar-varios").addEventListener("input", filtrarVarios);

function actualizarVarios() {
  const lista = control("lista-varios");
  const elementos = planoVisible(plano).elementos;
  const visibles = new Set(elementos.map(equipo => equipo.id));
  marcados = new Set([...marcados].filter(id => visibles.has(id)));
  const marcadosEnLista = soloFrente() ? marcados : new Set(bloqueDeSeleccion(plano, marcados, false).map(equipo => equipo.id));
  const enfocado = (document.activeElement as HTMLInputElement | null)?.dataset.equipo;
  lista.replaceChildren(...elementos.map(elemento => {
    const rotulo = document.createElement("label");
    const casilla = document.createElement("input");
    casilla.type = "checkbox";
    casilla.dataset.equipo = elemento.id;
    casilla.checked = marcadosEnLista.has(elemento.id);
    casilla.addEventListener("change", () => {
      if (!soloFrente()) alternarSeleccion(elemento, marcados);
      else {
        if (casilla.checked) marcados.add(elemento.id);
        else marcados.delete(elemento.id);
        filtrarVarios();
      }
    });
    rotulo.append(casilla, elemento.grupo ? `${etiquetaElemento(elemento)} · ${elemento.grupo}` : etiquetaElemento(elemento));
    return rotulo;
  }));
  filtrarVarios();
  if (enfocado) lista.querySelector<HTMLInputElement>(`input[data-equipo="${CSS.escape(enfocado)}"]`)?.focus({ preventScroll: true });
  actualizarAccionesSeleccion();
}

function recargarFotosPropias() {
  if (plano.elementos.some(elemento => elemento.foto || elemento.fotoPlanta)) void refrescarFotos();
}

function agruparMarcados(nombre: string | undefined) {
  const elegidos = nombre && !soloFrente() ? bloqueDeSeleccion(plano, idsSeleccionados(), false)
    : plano.elementos.filter(elemento => marcados.has(elemento.id));
  if (nombre !== undefined && elegidos.length < 2) { avisar("Marca al menos dos elementos para agruparlos.", true); return; }
  if (!elegidos.length) { avisar("Marca los elementos que quieres sacar de su grupo.", true); return; }
  plano.elementos = agruparSeleccion(plano, new Set(elegidos.map(elemento => elemento.id)), nombre);
  recargarFotosPropias();
  if (soloFrente() || !nombre) marcados.clear();
  mostrarInspector();
  repintar();
  persistir(nombre ? `${elegidos.length} elementos agrupados en «${nombre}».` : `${elegidos.length} elementos salieron de su grupo.`);
}

control("agrupar-varios").addEventListener("click", () => {
  const campo = control<HTMLInputElement>("nombre-varios");
  let n = 1;
  while (plano.elementos.some(elemento => elemento.grupo === `Grupo ${n}`)) n++;
  agruparMarcados(recortarTexto(campo.value.trim(), 40) || `Grupo ${n}`);
  campo.value = "";
});
control("desagrupar-varios").addEventListener("click", () => agruparMarcados(undefined));

function idsSeleccionados(): ReadonlySet<string> {
  return marcados.size ? marcados : new Set(idSeleccionado ? [idSeleccionado] : []);
}

function aplicarSeleccion(ids: ReadonlySet<string>, preferido = idSeleccionado) {
  marcados = new Set(ids);
  idSeleccionado = marcados.has(preferido) ? preferido : [...marcados][0] ?? "";
  mostrarInspector();
  mostrarCreditos();
  repintar();
}

function alternarSeleccion(elemento: Elemento, base = idsSeleccionados()) {
  const ids = new Set(base);
  const unidad = bloqueDeSeleccion(plano, new Set([elemento.id]), false);
  if (unidad.some(equipo => ids.has(equipo.id))) {
    for (const equipo of unidad) ids.delete(equipo.id);
  } else ids.add(elemento.id);
  aplicarSeleccion(ids, elemento.id);
}

function soloFrente() {
  return lienzo.hidden && visor.vista.modo === "frente";
}

function actualizarAccionesSeleccion() {
  const herramientas = control("acciones-seleccion");
  herramientas.hidden = soloFrente() || (!modoMultiple && !marcados.size);
  if (herramientas.hidden) return;
  const ids = idsSeleccionados();
  const cantidad = bloqueDeSeleccion(plano, ids, false).length;
  const transportados = bloqueDeSeleccion(plano, ids).length - cantidad;
  const unidades = unidadesDeSeleccion(plano, ids).length;
  control("conteo-seleccion").textContent = `${cantidad} ${cantidad === 1 ? "seleccionado" : "seleccionados"}${transportados ? ` · ${transportados} que los acompañan` : ""}`;
  control<HTMLButtonElement>("agrupar-seleccion").disabled = unidades < 2 && cantidad < 2;
  control<HTMLButtonElement>("duplicar-seleccion").disabled = !cantidad;
  control<HTMLButtonElement>("eliminar-seleccion").disabled = !cantidad;
  control<HTMLButtonElement>("limpiar-seleccion").disabled = !cantidad;
  control<HTMLSelectElement>("alinear-seleccion").disabled = unidades < 2;
  control<HTMLSelectElement>("distribuir-seleccion").disabled = unidades < 3;
}

control("agrupar-seleccion").addEventListener("click", () => {
  const sugerido = nombreDeGrupoLibre(plano, "Grupo");
  const respuesta = window.prompt("Nombre del grupo:", sugerido)?.trim();
  const grupo = respuesta === undefined ? undefined : recortarTexto(respuesta, 40);
  if (grupo) agruparMarcados(grupo);
});
control("limpiar-seleccion").addEventListener("click", () => aplicarSeleccion(new Set()));
control("duplicar-seleccion").addEventListener("click", () => {
  const ids = idsSeleccionados();
  const equipos = bloqueDeSeleccion(plano, ids);
  const copias = duplicarSeleccion(plano, equipos, equipos.map(() => uuid()));
  if (!copias) { avisar(`La selección no se puede duplicar dentro del escenario o supera el límite de ${MAX_ELEMENTOS} equipos.`, true); return; }
  plano.elementos.push(...copias);
  aplicarSeleccion(new Set(copias.filter((_, i) => ids.has(equipos[i].id)).map(equipo => equipo.id)));
  actualizarLista();
  actualizarInventario();
  persistir(`Se duplicaron ${copias.length} equipos.`);
  if (copias.some(equipo => equipo.foto || equipo.fotoPlanta)) void refrescarFotos();
});
for (const id of ["alinear-seleccion", "distribuir-seleccion"]) {
  const campo = control<HTMLSelectElement>(id);
  campo.addEventListener("change", () => {
    const orden = campo.value as Alineacion | Eje | "";
    campo.value = "";
    if (!orden) return;
    const cambios = ordenarSeleccion(plano, idsSeleccionados(), orden);
    if (!cambios) { avisar("La operación no cabe dentro de los bordes o no hay espacio entre las huellas.", true); return; }
    if (!cambios.length) return;
    restaurarPosturas(plano, cambios);
    mostrarInspector();
    repintar();
    persistir(orden === "x" || orden === "y" ? "Selección distribuida: queda el mismo espacio entre los bordes."
      : orden === "centro" ? "Centros alineados, sin ajustar a la rejilla."
      : `Bordes alineados ${{ izquierda: "a la izquierda", derecha: "a la derecha", frente: "al frente", fondo: "al fondo" }[orden]}, contando el giro y sin ajustar a la rejilla.`);
  });
}

const coordenadasDeEscucha = ({ x, y, z }: PuntoEscucha) => `X ${metros(x)}, Y ${metros(y)}, Z ${metros(z)} m`;

function tablaRetardos(documento = false) {
  const filas = calcularRetardos(plano);
  if (!filas.length) return;
  const t = documento ? doc : pantalla;
  const n = new Intl.NumberFormat(documento && idiomaActual() === "en" ? "en" : "es-CO", {minimumFractionDigits:2, maximumFractionDigits:2});
  const tabla = document.createElement("table"), encabezado = tabla.createTHead().insertRow();
  for (const clave of ["equipo", plano.retardos?.escucha ? "distanciaEscucha" : "distancia", "retardo"] as const) {
    const th = document.createElement("th"); th.scope = "col"; th.textContent = t(clave); encabezado.append(th);
  }
  const cuerpo = tabla.createTBody();
  for (const {caja, distancia, retardo} of filas) {
    const fila = cuerpo.insertRow();
    for (const v of [documento ? etiquetaDocumento(caja) : etiquetaElemento(caja), n.format(distancia), n.format(retardo)]) fila.insertCell().textContent = v;
  }
  return tabla;
}

const camposEscucha = [["ret-x", "x"], ["ret-y", "y"], ["ret-z", "z"]] as const;

/** Punto de partida: al centro y al final de la zona de público, a la altura del oído de alguien de pie en el piso. */
function escuchaInicial(): PuntoEscucha {
  return { x: plano.ancho / 2, y: limitesPlano(plano).y0, z: Math.round((1.6 - plano.alturaEscenario) * 100) / 100 };
}

function actualizarRetardos() {
  const ref = control<HTMLSelectElement>("ret-ref"), grupos = control<HTMLSelectElement>("ret-grupo");
  const cajas = plano.elementos.filter(esCaja);
  const nombres = [...new Set(cajas.map(e => e.grupo).filter((g): g is string => Boolean(g)))];
  const r = plano.retardos;
  if (r && !cajas.some(e => e.id === r.referencia)) r.referencia = "";
  if (r && !nombres.includes(r.grupo)) r.grupo = "";
  ref.replaceChildren(new Option("Elegir caja", ""), ...cajas.map(e => new Option(etiquetaElemento(e),e.id)));
  grupos.replaceChildren(new Option("Elegir grupo", ""), ...nombres.map(g => new Option(g,g)));
  ref.value = r?.referencia ?? ""; grupos.value = r?.grupo ?? "";
  control<HTMLInputElement>("ret-temp").value = String(r?.temperatura ?? 20);
  control<HTMLInputElement>("ret-margen").value = String(r?.margenMs ?? 0);
  const escucha = r?.escucha;
  control<HTMLInputElement>("ret-escucha").checked = Boolean(escucha);
  for (const campo of document.querySelectorAll<HTMLElement>(".ret-punto")) campo.hidden = !escucha;
  for (const [id, eje] of camposEscucha) {
    const campo = control<HTMLInputElement>(id);
    campo.disabled = !escucha;
    if (escucha) campo.value = String(escucha[eje]);
  }
  const { x0, x1, y0, y1 } = limitesPlano(plano);
  for (const [id, atributo, valor] of [["ret-x", "min", x0], ["ret-x", "max", x1], ["ret-y", "min", y0], ["ret-y", "max", y1]] as const)
    control(id).setAttribute(atributo, String(valor));
  control("ret-aviso").textContent = pantalla(escucha ? "avisoEscucha" : "avisoRetardo");
  const tabla = tablaRetardos();
  control("ret-tabla").replaceChildren(tabla ?? "Elige una referencia y un grupo de altavoces.");
}
for (const id of ["ret-ref","ret-grupo","ret-temp","ret-margen","ret-escucha","ret-x","ret-y","ret-z"]) control(id).addEventListener("change", () => {
  const temp = control<HTMLInputElement>("ret-temp"), margen = control<HTMLInputElement>("ret-margen");
  if (!temp.reportValidity() || !margen.reportValidity() ||
    !camposEscucha.every(([campo]) => control<HTMLInputElement>(campo).reportValidity())) { actualizarRetardos(); return; }
  const valor = (campo: string) => control<HTMLInputElement>(campo).valueAsNumber;
  const escucha = !control<HTMLInputElement>("ret-escucha").checked ? undefined
    : plano.retardos?.escucha ? { x: valor("ret-x"), y: valor("ret-y"), z: valor("ret-z") } : escuchaInicial();
  plano.retardos = { referencia:control<HTMLSelectElement>("ret-ref").value, grupo:control<HTMLSelectElement>("ret-grupo").value,
    temperatura:temp.valueAsNumber, margenMs:margen.value ? margen.valueAsNumber : 0, ...(escucha ? { escucha } : {}) };
  actualizarRetardos();
  repintar();
  persistir();
});

const archivoFicha = control<HTMLInputElement>("ficha-archivo");
const confirmarFicha = control<HTMLButtonElement>("ficha-confirmar");
let fichaPendiente: FichaMusico | undefined, propuestaMostrada = "", lecturaFicha = 0;
function descartarFicha() {
  lecturaFicha++; fichaPendiente = undefined; propuestaMostrada = ""; archivoFicha.value = "";
  confirmarFicha.hidden = true; control("ficha-propuesta").textContent = "";
}
function describirFicha(f: FichaMusico) {
  const p = proponerFicha(f, plano);
  return [f.musico, tipos[f.instrumento].nombre, f.referencia, f.microfono && "Micrófono preferido · " + f.microfono,
    ...p.entradas.map(c => `Canal ${c.canal} · ${c.senal}${c.canal !== c.solicitado ? " (solicitado " + c.solicitado + ", ocupado)" : ""}${c.voz ? " → micrófono de voz aparte" : ""}`),
    p.monitor ? `${tipos[p.monitor].nombre} · mezcla ${p.mezcla}` : "Sin monitor"].filter(Boolean).join(" / ");
}
archivoFicha.addEventListener("change", async () => {
  const archivo = archivoFicha.files?.[0];
  descartarFicha();
  if (!archivo) return;
  const turno = lecturaFicha;
  try {
    if (archivo.size > LIMITE_FICHA) throw new Error("La ficha supera 32 KiB.");
    const f = leerFicha(await archivo.text());
    if (turno !== lecturaFicha) return;
    propuestaMostrada = describirFicha(f); fichaPendiente = f;
    control("ficha-propuesta").textContent = propuestaMostrada; confirmarFicha.hidden = false;
  } catch (e) { if (turno === lecturaFicha) control("ficha-propuesta").textContent = e instanceof Error ? e.message : "Ficha inválida."; }
});
confirmarFicha.addEventListener("click", () => {
  const f = fichaPendiente;
  if (!f) return;
  try {
    const resumen = describirFicha(f);
    if (resumen !== propuestaMostrada) {
      propuestaMostrada = resumen; control("ficha-propuesta").textContent = "El montaje cambió. Revisa nuevamente · " + resumen; return;
    }
    const p = proponerFicha(f, plano), pos = posicionInicial();
    const instrumento = elementoNuevo(f.instrumento,pos.x,pos.y);
    instrumento.etiqueta = f.referencia || tipos[f.instrumento].nombre;
    instrumento.notas = [f.musico, f.microfono && "Micrófono preferido · " + f.microfono].filter(Boolean).join(" · ");
    const micro = fichaComercial(f.microfono);
    instrumento.entradas = p.entradas.filter(c => !c.voz).map(c => ({canal:c.canal, senal:c.senal,
      ...(micro && tipos[micro.tipo].grupo === "microfonia" ? {microfono:nombreComercial(micro)} : {})}));
    const nuevos = [instrumento];
    // La voz del músico va en su propio micrófono, delante del instrumento. El micrófono preferido es el del instrumento.
    const voces = p.entradas.filter(c => c.voz);
    voces.forEach((c, i) => {
      const voz = elementoNuevo("voz", Math.max(0, Math.min(plano.ancho, pos.x + (i - (voces.length - 1) / 2) * 0.6)), Math.max(0, pos.y - 0.75));
      voz.etiqueta = c.senal;
      voz.notas = f.musico;
      voz.entradas = [{ canal: c.canal, senal: c.senal }];
      nuevos.push(voz);
    });
    if (p.monitor && p.mezcla) {
      const monitor = elementoNuevo(p.monitor, pos.x, Math.max(0, pos.y - (voces.length ? 1.5 : 0.75)));
      monitor.notas = f.musico; nuevos.push(monitor);
      const salida = salidaNueva(p.mezcla);
      salida.tipo = f.monitor === "inear" ? "inear" : "cuna"; salida.destino = f.musico; salida.elementoId = monitor.id;
      (plano.salidas ??= []).push(salida);
    }
    insertarVarios(nuevos);
    descartarFicha(); control("ficha-propuesta").textContent = "Ficha agregada · " + f.musico;
  } catch (e) { control("ficha-propuesta").textContent = e instanceof Error ? e.message : "Revisa la propuesta."; }
});

function posicionInicial() {
  const candidatos = [0.5, 0.25, 0.75, 0.125, 0.375, 0.625, 0.875];
  const visible = lienzo.hidden ? lienzo3d : lienzo;
  const vista = vistaPlano(plano, visible.clientWidth, visible.clientHeight);
  let mejor = { x: plano.ancho / 2, y: plano.fondo / 2 };
  let mayorDistancia = -1;
  for (const fy of candidatos) {
    for (const fx of candidatos) {
      const px = coordenada(fx * plano.ancho, plano.ancho, plano.rejilla);
      const py = coordenada(fy * plano.fondo, plano.fondo, plano.rejilla);
      const distancia = Math.min(...plano.elementos.map(item => Math.hypot(item.x - px, item.y - py))) * vista.escala;
      if (distancia > 65) return { x: px, y: py };
      if (distancia > mayorDistancia) {
        mejor = { x: px, y: py };
        mayorDistancia = distancia;
      }
    }
  }
  return mejor;
}

function insertarVarios(elementos: Elemento[], mensaje?: string) {
  if (plano.elementos.length + elementos.length > MAX_ELEMENTOS) {
    avisar(`El plano admite hasta ${MAX_ELEMENTOS} elementos.`, true);
    return;
  }
  for (const elemento of elementos) {
    const grupo = tipos[elemento.tipo].grupo;
    if (plano.capas && !capaVisible(plano, grupo)) plano.capas.push(grupo);
  }
  actualizarCapas();
  repartirPersonas(plano.elementos, elementos);
  plano.elementos.push(...elementos);
  // Lo que cae sobre una tarima queda apoyado en ella; una altura propia o una estructura se respetan.
  for (const elemento of elementos) if (elemento.tipo !== "tarima" && !elemento.colgadoDe) apoyarEnTarimas(plano, elemento);
  seleccionar(elementos[elementos.length - 1].id);
  actualizarLista();
  actualizarInventario();
  mostrarCreditos();
  persistir(mensaje ?? (elementos.length === 1 ? `Se agregó «${etiquetaElemento(elementos[0])}».` : `Se agregaron ${elementos.length} equipos.`));
  ofrecerVerEscenario();
}

function insertar(elemento: Elemento, mensaje?: string) { insertarVarios([elemento], mensaje); }

/** Un equipo del catálogo que se puede colgar va a la estructura elegida (o a la del equipo elegido), en el sitio libre más cercano al centro. */
function insertarDelCatalogo(elemento: Elemento) {
  if (elemento.tipo === "pistaBaile") {
    const motivo = ubicarPista(plano, elemento);
    if (motivo) { avisar(motivo, true); return; }
    insertar(elemento, `Pista de ${metros(elemento.ancho)} × ${metros(elemento.fondo)} m frente a la tarima. Cambia sus medidas en el panel del elemento.`);
    return;
  }
  // Un techo nace del tamaño del escenario y centrado sobre él.
  if (esCubierta(elemento.tipo) && elemento.tipo.startsWith("techo")) {
    Object.assign(elemento, { ancho: plano.ancho, fondo: plano.fondo, x: plano.ancho / 2, y: plano.fondo / 2 });
    insertar(elemento, `${etiquetaElemento(elemento)} de ${metros(elemento.ancho)} × ${metros(elemento.fondo)} m sobre el escenario. Cambia sus medidas en el panel del elemento.`);
    return;
  }
  const elegido = elementoActual(), soporte = elegido && soporteElegido(plano, elegido);
  armarPantallaNueva(elemento, soporte);
  if (soporte && puedeColgar(elemento)) {
    Object.assign(elemento, { x: soporte.x, y: soporte.y, giro: soporte.giro });
    const { motivo, repartidos } = plano.elementos.length < MAX_ELEMENTOS ? colgarConLugar(plano, soporte, elemento) : {};
    if (!motivo) {
      insertar(elemento, `${etiquetaElemento(elemento)} quedó colgado de ${nombreDeSoporte(soporte)}.${repartidos ? " Los demás equipos se repartieron para hacerle lugar." : ""}`);
      return;
    }
    const posicion = posicionInicial();
    Object.assign(elemento, posicion, { giro: 0 });
    insertar(elemento, `${motivo} ${etiquetaElemento(elemento)} se agregó en el escenario.`);
    return;
  }
  insertar(elemento);
}

const asistente = control<HTMLFormElement>("asistente-plano");
const pedidoAsistente = control<HTMLTextAreaElement>("pedido-asistente");
const respuestaAsistente = control("respuesta-asistente");
const personalizadosAsistente = control<HTMLButtonElement>("personalizados-asistente");
const deshacerAsistente = control<HTMLButtonElement>("deshacer-asistente");
let ultimoPedido = new Set<string>();
let capasAntesDelPedido: GrupoEquipo[] | undefined;
let capasDespuesDelPedido: string | undefined;
function aplicarPedido(admitirPersonalizados = false) {
  respuestaAsistente.hidden = false;
  personalizadosAsistente.hidden = true;
  try {
    const pedido = prepararAdiciones(pedidoAsistente.value, plano, admitirPersonalizados, true);
    const { resumen, pendientes } = pedido;
    const elementos = conMicrofonos(pedido.elementos, plano);
    const canales = elementos.reduce((n, e) => n + e.entradas.length, 0);
    const detalle = resumen + (canales ? ` (con ${canales} ${canales === 1 ? "canal" : "canales"})` : "");
    if (pendientes.length) {
      pedidoAsistente.value = pendientes.join("\n");
      personalizadosAsistente.hidden = false;
      respuestaAsistente.dataset.error = String(!elementos.length);
      respuestaAsistente.textContent = (elementos.length ? "Agregado al escenario · " + detalle + ". " : "")
        + "No encontré en «Agregar equipos» " + pendientes.map(p => "«" + p + "»").join(", ")
        + ". ¿Quieres corregir lo pendiente o usar modelos genéricos?";
      if (!elementos.length) { pedidoAsistente.focus({ preventScroll: true }); return; }
    } else {
      respuestaAsistente.dataset.error = "false";
      respuestaAsistente.textContent = "Agregado al escenario · " + detalle;
      pedidoAsistente.value = "";
    }
    for (const elemento of elementos) { aplicarMedidasDelModelo(elemento); armarPantallaNueva(elemento); if (elemento.tipo === "pistaBaile") ubicarPista(plano, elemento); }
    capasAntesDelPedido = plano.capas?.slice();
    if (ampliarAlFrente(plano, elementos)) sincronizarZonas();
    insertarVarios(elementos);
    capasDespuesDelPedido = JSON.stringify(plano.capas);
    ultimoPedido = new Set(elementos.map(e => e.id));
    deshacerAsistente.hidden = false;
  } catch (error) {
    respuestaAsistente.dataset.error = "true";
    respuestaAsistente.textContent = error instanceof Error ? error.message : "No se pudo agregar el pedido.";
    personalizadosAsistente.hidden = !(error instanceof EquipoSinCatalogo);
  }
  pedidoAsistente.focus({ preventScroll: true });
}
asistente.addEventListener("submit", evento => {
  evento.preventDefault();
  aplicarPedido();
});
personalizadosAsistente.addEventListener("click", () => aplicarPedido(true));
control<HTMLFormElement>("lista-rider").addEventListener("submit", evento => {
  evento.preventDefault();
  const texto = control<HTMLTextAreaElement>("texto-lista"), respuesta = control<HTMLParagraphElement>("respuesta-lista");
  respuesta.hidden = false;
  try {
    const { nuevos, creados, actualizados, ignoradas } = aplicarListaDeCanales(texto.value, plano);
    const detalle = `Lista cargada: ${creados} ${creados === 1 ? "canal nuevo" : "canales nuevos"} y ${actualizados} ${actualizados === 1 ? "actualizado" : "actualizados"}.`;
    respuesta.dataset.error = "false";
    respuesta.textContent = detalle + (ignoradas.length ? ` Sin número de canal, no entraron: ${ignoradas.map(l => "«" + l + "»").join(", ")}.` : "");
    if (nuevos.length) insertarVarios(nuevos, detalle);
    else { actualizarLista(); persistir(detalle); }
  } catch (error) {
    respuesta.dataset.error = "true";
    respuesta.textContent = error instanceof Error ? error.message : "No se pudo cargar la lista.";
  }
});
deshacerAsistente.addEventListener("click", () => {
  plano.elementos = plano.elementos.filter(e => !ultimoPedido.has(e.id));
  if (JSON.stringify(plano.capas) === capasDespuesDelPedido) {
    if (capasAntesDelPedido) plano.capas = capasAntesDelPedido;
    else delete plano.capas;
    actualizarCapas();
  }
  const seleccionado = elementoActual();
  if (ultimoPedido.has(idSeleccionado) || (seleccionado && !capaVisible(plano, tipos[seleccionado.tipo].grupo))) seleccionar();
  else { mostrarInspector(); repintar(); }
  ultimoPedido.clear();
  deshacerAsistente.hidden = true;
  personalizadosAsistente.hidden = true;
  respuestaAsistente.hidden = false;
  respuestaAsistente.dataset.error = "false";
  respuestaAsistente.textContent = "Se deshizo el último pedido.";
  actualizarLista();
  actualizarInventario();
  mostrarCreditos();
  persistir();
  pedidoAsistente.focus({ preventScroll: true });
});
pedidoAsistente.addEventListener("input", () => {
  personalizadosAsistente.hidden = true;
  respuestaAsistente.hidden = true;
});

// Revisar el plano: controles con reglas fijas sobre el plano actual.
const listaRevision = control<HTMLOListElement>("lista-revision");
const resumenRevisionPlano = control("resumen-revision");
const botonContinuar = control("continuar-guardar");
const nombresGravedad: Record<Gravedad, string> = { alta: "Alta", media: "Media", baja: "Baja" };

function programarRevision() {
  clearTimeout(revisionPendiente);
  revisionPendiente = setTimeout(revisarPlanoActual, 250);
}

function irAlEquipo(id: string) {
  const elemento = plano.elementos.find(e => e.id === id);
  if (!elemento) return;
  if (definiendoArea) activarArea(false);
  const grupo = tipos[elemento.tipo].grupo;
  if (plano.capas && !capaVisible(plano, grupo)) { plano.capas.push(grupo); actualizarCapas(); }
  seleccionar(id);
  control("titulo-escenario").closest("section")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

/** Los canales se editan en el panel «Elemento»: deja el cursor en la primera entrada o en «Añadir canal». */
function irALosCanales(id: string) {
  irAlEquipo(id);
  control("titulo-canales-elemento").scrollIntoView({ block: "center" });
  (entradas.querySelector("input") ?? botonAgregarEntrada).focus({ preventScroll: true });
}

function corregirHallazgo(hallazgo: Hallazgo) {
  hallazgo.correccion?.aplicar(plano);
  // Una corrección puede cambiar el público: sus campos y las medidas del encabezado se leen del plano.
  sincronizarZonas();
  actualizarMedidas();
  mostrarInspector();
  actualizarLista();
  actualizarInventario();
  repintar();
  persistir("Corrección aplicada: " + hallazgo.correccion?.texto.toLowerCase() + ".");
  revisarPlanoActual();
  resumenRevisionPlano.focus({ preventScroll: true });
}

function filaDeHallazgo(hallazgo: Hallazgo) {
  const fila = document.createElement("li");
  fila.dataset.gravedad = hallazgo.gravedad;
  const gravedad = document.createElement("span");
  gravedad.className = "plot-gravedad";
  gravedad.textContent = nombresGravedad[hallazgo.gravedad];
  const mensaje = document.createElement("span");
  mensaje.className = "plot-hallazgo";
  mensaje.textContent = hallazgo.mensaje;
  const acciones = document.createElement("span");
  acciones.className = "plot-hallazgo-acciones";
  const [primero] = hallazgo.elementos;
  if (primero && plano.elementos.some(e => e.id === primero)) {
    const ir = document.createElement("button");
    ir.type = "button";
    const deCanales = esHallazgoDeCanales(hallazgo);
    ir.textContent = deCanales ? "Ir a los canales" : "Ir al equipo";
    ir.addEventListener("click", () => (deCanales ? irALosCanales : irAlEquipo)(primero));
    acciones.append(ir);
  }
  if (hallazgo.correccion) {
    const corregir = document.createElement("button");
    corregir.type = "button";
    corregir.className = "plot-primario";
    corregir.textContent = hallazgo.correccion.texto;
    corregir.addEventListener("click", () => corregirHallazgo(hallazgo));
    acciones.append(corregir);
  }
  fila.append(gravedad, mensaje, acciones);
  return fila;
}

function revisarPlanoActual() {
  clearTimeout(revisionPendiente);
  const hallazgos = revisarPlano(plano);
  const habia = encimados.length;
  encimados = paresEncimados(hallazgos).map(ids => ({ ids, firma: firmaDePar(ids) }));
  if ((habia || encimados.length) && !lienzo.hidden) repintar();
  resumenRevisionPlano.textContent = resumenRevision(hallazgos);
  resumenRevisionPlano.dataset.error = String(hallazgos.some(h => h.gravedad === "alta"));
  listaRevision.replaceChildren(...hallazgos.map(filaDeHallazgo));
  listaRevision.hidden = hallazgos.length === 0;
  // La revisión avisa, no bloquea: con avisos abiertos también se puede seguir.
  botonContinuar.textContent = hallazgos.length ? "Aceptar avisos y continuar" : "Continuar";
  return hallazgos;
}

/** Antes de sacar el documento, recuerda los avisos altos. La persona decide si sigue. */
function aceptarAvisosAltos() {
  const altos = revisarPlanoActual().filter(h => h.gravedad === "alta");
  if (!altos.length) return true;
  const lista = altos.slice(0, 5).map(h => `• ${h.mensaje}`).join("\n");
  return window.confirm(`El plano tiene ${altos.length === 1 ? "1 aviso alto" : `${altos.length} avisos altos`} sin resolver:\n\n${lista}${altos.length > 5 ? `\n• y ${altos.length - 5} más` : ""}\n\n¿Sacar el documento de todos modos?`);
}
botonContinuar.addEventListener("click", irAEntrega);
function irAEntrega() {
  control("titulo-guardar").scrollIntoView({ block: "center" });
  control("titulo-guardar").focus({ preventScroll: true });
}
control("revisar-plano").addEventListener("click", revisarPlanoActual);
pedidoAsistente.addEventListener("keydown", evento => {
  if (evento.key === "Enter" && !evento.isComposing && (evento.ctrlKey || evento.metaKey)) {
    evento.preventDefault();
    if (!evento.repeat) asistente.requestSubmit();
  }
});

const biblioteca = control("biblioteca-plano");
const filtroGrupo = control<HTMLSelectElement>("grupo-biblioteca");
const filtroMarca = control<HTMLSelectElement>("marca-biblioteca");
const filtroTexto = control<HTMLInputElement>("buscar-biblioteca");
const filtroBackline = control<HTMLSelectElement>("lista-backline");
let riderFiltrado: Plano["rider"];
const grupos = Object.keys(gruposEquipo) as GrupoEquipo[];
const capas = new Map<GrupoEquipo, HTMLInputElement>();
for (const grupo of grupos) {
  const campo = document.createElement("input");
  campo.type = "checkbox";
  campo.dataset.capa = grupo;
  campo.addEventListener("change", () => cambiarCapas(grupos.filter(capa => capas.get(capa)?.checked)));
  const rotulo = campoEntrada(gruposEquipo[grupo], campo);
  rotulo.prepend(campo);
  control("capas-escenario").append(rotulo);
  capas.set(grupo, campo);
}

function actualizarCapas() {
  for (const [grupo, campo] of capas) campo.checked = capaVisible(plano, grupo);
  const visibles = grupos.filter(grupo => capaVisible(plano, grupo)).length;
  control("resumen-capas").textContent = visibles === grupos.length ? "" : `· ${visibles} de ${grupos.length} capas`;
  control<HTMLButtonElement>("capas-todas").disabled = grupos.every(grupo => capaVisible(plano, grupo));
  control<HTMLButtonElement>("capas-ninguna").disabled = plano.capas?.length === 0;
}

function cambiarCapas(activas: GrupoEquipo[]) {
  if (activas.length === grupos.length) delete plano.capas;
  else plano.capas = activas;
  const seleccionado = elementoActual();
  if (seleccionado && !capaVisible(plano, tipos[seleccionado.tipo].grupo)) idSeleccionado = "";
  actualizarCapas();
  mostrarInspector();
  mostrarCreditos();
  repintar();
  persistir();
}

control("capas-todas").addEventListener("click", () => cambiarCapas(grupos));
control("capas-ninguna").addEventListener("click", () => cambiarCapas([]));

function textoBusqueda(texto: string) {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim()
    .replace(/\belectric[ao]s?\b/g, "electronica");
}

function iconoDeTipo(tipo: Tipo) {
  const sigla = document.createElement("span");
  sigla.className = "plot-tipo-icono";
  sigla.style.setProperty("--tipo-color", tipos[tipo].color);
  sigla.textContent = tipos[tipo].sigla;
  sigla.setAttribute("aria-hidden", "true");
  return sigla;
}

/** Cambia la sigla de cada equipo de la biblioteca por su foto de referencia, cuando ya cargó. */
function ponerMiniaturas() {
  for (const boton of biblioteca.querySelectorAll<HTMLButtonElement>("button[data-foto-tipo]")) {
    const icono = boton.querySelector(".plot-tipo-icono");
    if (!icono) continue;
    const muestra = elementoNuevo(boton.dataset.fotoTipo as Tipo, 0, 0);
    if (boton.dataset.fotoModelo) muestra.modeloComercial = boton.dataset.fotoModelo;
    if (tieneSilueta(muestra)) {
      const lienzo = document.createElement("canvas"), ctx = lienzo.getContext("2d");
      if (!ctx) continue;
      lienzo.width = lienzo.height = 96;
      lienzo.className = "plot-tipo-foto";
      lienzo.setAttribute("aria-hidden", "true");
      ctx.translate(48, 48);
      dibujarIlustracion(ctx, muestra.tipo, 92, 92, muestra.modeloComercial);
      icono.replaceWith(lienzo);
      continue;
    }
    const foto = fotoDeEquipo(muestra);
    if (!foto) continue;
    const imagen = new Image();
    imagen.src = foto.imagen.src;
    imagen.alt = "";
    imagen.className = "plot-tipo-foto";
    imagen.decoding = "async";
    icono.replaceWith(imagen);
  }
}

/** Tarimas de medidas habituales: el mismo elemento, ya con su tamaño y su nombre. */
const tarimasListas = [
  { nombre: "Praticable 2,44 × 1,22", etiqueta: "Praticable", medidas: { ancho: 2.44, fondo: 1.22, alto: 0.4 }, busqueda: "tarima modular modulo riser" },
  { nombre: "Ala para PA", etiqueta: "Ala PA", medidas: { ancho: 2, fondo: 1.5, alto: 0.6 }, busqueda: "tarima lateral sonido wing" },
];

function botonDeTarima({ nombre, etiqueta, medidas, busqueda }: (typeof tarimasListas)[number]) {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "plot-tipo";
  boton.dataset.busqueda = textoBusqueda(`${nombre} ${busqueda} ${gruposEquipo.montaje}`);
  boton.append(iconoDeTipo("tarima"), nombre);
  boton.addEventListener("click", () => {
    const posicion = posicionInicial();
    insertarDelCatalogo(Object.assign(elementoNuevo("tarima", posicion.x, posicion.y), medidas, { etiqueta }));
  });
  return boton;
}

/** Entrada del catálogo que abre la vista previa de una estructura con sus medidas sugeridas. */
function botonDeEstructura(forma: "portico" | "porticoRefuerzo" | "cubo" | "cuboRefuerzo") {
  const boton = document.createElement("button"), conTecho = forma.startsWith("cubo"), refuerzo = forma.endsWith("Refuerzo");
  boton.type = "button";
  boton.className = "plot-tipo";
  boton.dataset.estructura = forma;
  // Se encuentra también por los nombres que usa la gente de montaje, aunque no se muestren.
  boton.dataset.busqueda = textoBusqueda(`estructura por medidas truss torres ${conTecho ? "con techo 4 cuatro cubo cuadrada carpa ground support" : "de frente 2 dos pórtico"} ${gruposEquipo.montaje}`);
  const icono = document.createElement("span");
  icono.className = "plot-tipo-icono";
  icono.style.setProperty("--tipo-color", tipos.truss.color);
  icono.setAttribute("aria-hidden", "true");
  icono.innerHTML = `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="${conTecho ? "M3 21V9h12v12M3 9l6-5h12l-6 5M21 4v12M9 4v5" : "M4 20V6h16v14"}"/></svg>`;
  boton.append(icono, `${nombreDeEstructura(conTecho)} (${conTecho ? refuerzo ? "4 torres y viga central" : "4 torres" : refuerzo ? "3 torres" : "2 torres"})`);
  boton.addEventListener("click", () => {
    cerrarPrevia();
    formaPortico.value = forma;
    sugerirPortico();
    control<HTMLDetailsElement>("panel-portico").open = true;
    control("ver-portico").click();
  });
  return boton;
}

for (const [grupo, titulo] of Object.entries(gruposEquipo)) {
  filtroGrupo.add(new Option(titulo, grupo));
  const panel = document.createElement("section");
  panel.className = "plot-grupo";
  panel.dataset.grupo = grupo;
  const encabezado = document.createElement("h3");
  encabezado.textContent = titulo;
  panel.append(encabezado);
  biblioteca.append(panel);
  if (grupo === "montaje") for (const forma of ["portico", "porticoRefuerzo", "cubo", "cuboRefuerzo"] as const) panel.append(botonDeEstructura(forma));
  if (grupo === "montaje") panel.append(...tarimasListas.map(botonDeTarima));
  for (const [tipo, ficha] of Object.entries(tipos).filter(([, ficha]) => ficha.grupo === grupo)) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "plot-tipo";
    boton.dataset.tipo = tipo;
    boton.dataset.busqueda = textoBusqueda(`${ficha.nombre} ${ficha.sigla} ${titulo} ${tipo === "saxofonista" ? "músico saxo alto tenor" : ""} ${palabrasDeBusqueda[tipo] ?? ""}`);
    boton.dataset.fotoTipo = tipo;
    boton.append(iconoDeTipo(tipo as Tipo), ficha.nombre);
    boton.addEventListener("click", () => {
      const posicion = posicionInicial();
      insertarDelCatalogo(elementoNuevo(tipo as Tipo, posicion.x, posicion.y));
    });
    panel.append(boton);
  }
  for (const ficha of catalogoComercial.filter(ficha => tipos[ficha.tipo].grupo === grupo)) {
    const nombre = nombreComercial(ficha);
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "plot-tipo";
    boton.dataset.marca = ficha.marca;
    boton.dataset.fotoTipo = ficha.tipo;
    boton.dataset.fotoModelo = nombre;
    boton.dataset.busqueda = textoBusqueda([nombre, ficha.modelo.replace(/[^a-z0-9]/gi, ""), ficha.uso, tipos[ficha.tipo].nombre, titulo, palabrasDeBusqueda[ficha.tipo] ?? ""].join(" "));
    boton.append(iconoDeTipo(ficha.tipo), nombre);
    boton.title = ficha.uso;
    boton.addEventListener("click", () => {
      const posicion = posicionInicial();
      const elemento = elementoNuevo(ficha.tipo, posicion.x, posicion.y);
      elemento.modeloComercial = nombre;
      aplicarMedidasDelModelo(elemento);
      insertarDelCatalogo(elemento);
    });
    panel.append(boton);
  }
}

for (const lista of Object.keys(listasBackline).filter(esRiderBackline)) {
  const ficha = listasBackline[lista];
  filtroBackline.add(new Option(ficha.nombre, lista));
  const panel = document.createElement("section");
  panel.className = "plot-grupo";
  panel.dataset.lista = lista;
  panel.hidden = true;
  for (const equipo of ficha.equipos) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "plot-tipo";
    boton.dataset.busqueda = textoBusqueda(`${equipo.nombre} ${tipos[equipo.tipo].nombre}`);
    const marcaRider = equipo.nombre.match(/\b(Yamaha|DW|Sabian|Ampeg|LP|Fender)\b/i)?.[0];
    if (marcaRider) boton.dataset.marca = marcaRider;
    boton.dataset.fotoTipo = equipo.tipo;
    boton.append(iconoDeTipo(equipo.tipo), `${equipo.nombre}${equipo.cantidad > 1 ? ` · ×${equipo.cantidad} en la lista` : ""}`);
    boton.dataset.reserva = String(Boolean(equipo.reserva));
    if (equipo.incluye?.length) boton.title = `Incluye ${equipo.incluye.map(([nombre, cantidad]) => `${cantidad} × ${nombre}`).join(", ")}`;
    boton.addEventListener("click", () => {
      if (equipo.reserva) {
        control<HTMLDetailsElement>("inventario-rider").open = true;
        avisar(`${equipo.nombre} figura en el inventario como respaldo.`);
        return;
      }
      const posicion = posicionInicial();
      insertar(elementoBackline(lista, equipo, posicion.x, posicion.y));
    });
    panel.append(boton);
    if (marcaRider && !equipo.reserva && !biblioteca.querySelector(`button[data-referencia-general="${CSS.escape(equipo.nombre)}"]`)) {
      const general = boton.cloneNode(true) as HTMLButtonElement;
      general.replaceChildren(iconoDeTipo(equipo.tipo), equipo.nombre);
      general.dataset.referenciaGeneral = equipo.nombre;
      general.addEventListener("click", () => {
        const posicion = posicionInicial();
        insertar(elementoBackline(lista, equipo, posicion.x, posicion.y));
      });
      biblioteca.querySelector(`section[data-grupo="${tipos[equipo.tipo].grupo}"]`)?.append(general);
    }
  }
  biblioteca.append(panel);
}

// Categorías como botones: cambian el mismo filtro que la lista de «Filtros».
const categorias = control("categorias-biblioteca");
for (const [valor, titulo] of [["", "Todo"], ...Object.entries(gruposEquipo)] as [string, string][]) {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.dataset.grupo = valor;
  chip.textContent = titulo;
  chip.setAttribute("aria-pressed", String(valor === ""));
  chip.addEventListener("click", () => {
    filtroGrupo.value = valor;
    filtroGrupo.dispatchEvent(new Event("change"));
  });
  categorias.append(chip);
}
function sincronizarCategorias() {
  for (const chip of categorias.querySelectorAll<HTMLButtonElement>("button")) {
    chip.setAttribute("aria-pressed", String(!filtroBackline.value && chip.dataset.grupo === filtroGrupo.value));
    chip.disabled = filtroGrupo.disabled;
  }
}

// Pestañas: equipos sueltos, conjuntos (pre-posiciones) y escenarios completos.
const pestanas = ["equipos", "conjuntos", "escenarios"] as const;
function mostrarPestana(nombre: typeof pestanas[number], enfocar = false) {
  for (const otra of pestanas) {
    const boton = control<HTMLButtonElement>("pestana-" + otra);
    const activa = otra === nombre;
    boton.setAttribute("aria-selected", String(activa));
    boton.tabIndex = activa ? 0 : -1;
    control("vista-" + otra).hidden = !activa;
    if (activa) dibujarMiniaturas(control("vista-" + otra));
    if (activa && enfocar) boton.focus();
  }
}
pestanas.forEach((nombre, i) => {
  const boton = control<HTMLButtonElement>("pestana-" + nombre);
  boton.addEventListener("click", () => mostrarPestana(nombre));
  boton.addEventListener("keydown", evento => {
    const paso = evento.key === "ArrowRight" ? 1 : evento.key === "ArrowLeft" ? -1 : 0;
    if (!paso) return;
    evento.preventDefault();
    mostrarPestana(pestanas[(i + paso + pestanas.length) % pestanas.length], true);
  });
});

/** Miniatura en perspectiva con el mismo dibujo 3D de la vista principal. Se dibuja al abrir su pestaña. */
const miniaturasPendientes = new Map<HTMLCanvasElement, () => Plano>();
function miniatura(crear: () => Plano) {
  const lienzoMini = document.createElement("canvas");
  lienzoMini.className = "plot-miniatura";
  lienzoMini.setAttribute("aria-hidden", "true");
  miniaturasPendientes.set(lienzoMini, crear);
  return lienzoMini;
}
function dibujarMiniaturas(contenedor: HTMLElement) {
  for (const lienzoMini of contenedor.querySelectorAll<HTMLCanvasElement>("canvas.plot-miniatura")) {
    const crear = miniaturasPendientes.get(lienzoMini);
    if (!crear) continue;
    miniaturasPendientes.delete(lienzoMini);
    const [ancho, alto] = [220, 124];
    lienzoMini.width = ancho * 2; lienzoMini.height = alto * 2;
    const ctx = lienzoMini.getContext("2d");
    if (!ctx) continue;
    ctx.scale(2, 2);
    const muestra = crear(), pintar = () => {
      try {
        dibujar3d(ctx, muestra, { modo: "perspectiva", azimut: 0.42, elevacion: 0.5, zoom: 1 },
          { ancho, alto, etiquetas: false, guias: false, haces: false, fotos: false, musicos: true });
      } catch { /* La tarjeta sigue sirviendo sin dibujo. */ }
    };
    // Con los modelos ya en uso, la miniatura espera las láminas de sus músicos; no baja modelos nuevos.
    const laminas = gruposPedidos.size ? pedidoDeMusicos(muestra.elementos.filter(e => musicoVisible(e) && gruposPedidos.has(aparienciaCompleta(e.musico?.apariencia).silueta))).laminas : [];
    if (laminas.length) void cargarPersonas([], laminas).then(pintar); else pintar();
  }
}

/** Plano pequeño que contiene solo el conjunto, para su miniatura. */
function planoDeMuestra(conjunto: typeof conjuntos[number]) {
  const base = planoNuevo();
  const piezas = crearConjunto(conjunto, base, 5, 3);
  const radio = (e: Elemento) => Math.max(e.ancho, e.fondo) / 2;
  const x0 = Math.min(...piezas.map(e => e.x - radio(e))), x1 = Math.max(...piezas.map(e => e.x + radio(e)));
  const y0 = Math.min(...piezas.map(e => e.y - radio(e))), y1 = Math.max(...piezas.map(e => e.y + radio(e)));
  const muestra = planoNuevo();
  Object.assign(muestra, { ancho: +(x1 - x0 + 0.6).toFixed(2), fondo: +(y1 - y0 + 0.6).toFixed(2), alturaEscenario: 0.25 });
  muestra.elementos = piezas.map(e => ({ ...e, x: e.x - x0 + 0.3, y: e.y - y0 + 0.3 }));
  return muestra;
}

function tarjeta(titulo: string, descripcion: string, dibujo: HTMLElement, accion: () => void) {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "plot-tarjeta";
  const nombre = document.createElement("strong");
  nombre.textContent = titulo;
  const texto = document.createElement("span");
  texto.textContent = descripcion;
  boton.append(dibujo, nombre, texto);
  boton.addEventListener("click", accion);
  return boton;
}

for (const conjunto of conjuntos) {
  control("lista-conjuntos").append(tarjeta(conjunto.nombre, conjunto.descripcion, miniatura(() => planoDeMuestra(conjunto)), () => {
    const posicion = posicionInicial();
    const nuevos = crearConjunto(conjunto, plano, posicion.x, posicion.y);
    repartirPersonas(plano.elementos, nuevos, true);
    insertarVarios(nuevos);
    if (plano.elementos.includes(nuevos[0])) {
      const canales = nuevos.flatMap(e => e.entradas.map(x => x.canal));
      avisar(`${conjunto.nombre}: ${nuevos.length} elementos en el grupo «${nuevos[0].grupo}»`
        + (canales.length ? `, ${canales.length === 1 ? "canal" : "canales"} ${canales.join(", ")}.` : "."));
      ofrecerVerEscenario();
    }
  }));
}

for (const sistema of sistemasPA) {
  const muestra = () => Object.assign(planoNuevo(), { ancho: 6, fondo: 2.5, elementos: crearSistemaPA(sistema, { ...planoNuevo(), ancho: 6, fondo: 2.5 }) });
  control("lista-sistemas-pa").append(tarjeta(sistema.nombre, sistema.descripcion, miniatura(muestra), () => {
    const nuevos = crearSistemaPA(sistema, plano);
    insertarVarios(nuevos);
    if (!plano.elementos.includes(nuevos[0])) return;
    avisar(`${sistema.nombre}: ${nuevos.length} equipos en el grupo «${nuevos[0].grupo}», ${enEscenario(plano, nuevos[0].x, nuevos[0].y) ? "en las esquinas de la tarima" : "en el piso, a los lados de la tarima"}.`);
    ofrecerVerEscenario();
  }));
}

const montajes = [...escenarios.map(e => ({ nombre: e.nombre, descripcion: e.descripcion, crear: () => planoDeEscenario(e) })), montajeCharanga];
for (const escenario of montajes) {
  control("lista-escenarios").append(tarjeta(escenario.nombre, escenario.descripcion,
    miniatura(escenario.crear), () => {
      reemplazar(escenario.crear(), `Escenario «${escenario.nombre}» cargado. Ajusta posiciones, canales y medidas.`);
    }));
}

const marcasDisponibles = new Set(Array.from(biblioteca.querySelectorAll<HTMLElement>("[data-marca]"), boton => boton.dataset.marca!));
for (const marca of [...marcasDisponibles].sort()) filtroMarca.add(new Option(marca, marca));

/** Marca y rider no se ven en los botones de categoría: aquí se dice cuál está puesto y se quita con un toque. */
function mostrarFiltrosActivos() {
  const puestos = [filtroBackline, filtroMarca].filter(filtro => filtro.value);
  const caja = control("filtros-activos");
  caja.hidden = !puestos.length;
  caja.replaceChildren(...puestos.map(filtro => {
    const nombreFiltro = filtro.selectedOptions[0].textContent!;
    const boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = `${nombreFiltro} ×`;
    boton.setAttribute("aria-label", `Quitar el filtro ${nombreFiltro}`);
    boton.title = filtro === filtroBackline ? "Ver todo el catálogo. El rider del plano no cambia." : "Quitar el filtro de marca";
    boton.addEventListener("click", () => {
      filtro.value = "";
      filtro.dispatchEvent(new Event("change"));
      filtroTexto.focus({ preventScroll: true });
    });
    return boton;
  }));
}
control("buscar-en-todo").addEventListener("click", () => {
  filtroMarca.value = "";
  filtroGrupo.value = "";
  filtroGrupo.dispatchEvent(new Event("change"));
  filtroTexto.focus({ preventScroll: true });
});

function filtrarBiblioteca() {
  const palabras = textoBusqueda(filtroTexto.value).split(/\s+/).filter(Boolean);
  let visibles = 0;
  for (const grupo of biblioteca.querySelectorAll<HTMLElement>(".plot-grupo")) {
    // Con un rider elegido se ven sus equipos; al escribir, se busca en ellos y en todo el catálogo.
    const coincideGrupo = filtroBackline.value
      ? filtroBackline.value === grupo.dataset.lista || (palabras.length > 0 && !grupo.dataset.lista)
      : !grupo.dataset.lista && (!filtroGrupo.value || filtroGrupo.value === grupo.dataset.grupo);
    let visiblesGrupo = 0;
    for (const equipo of grupo.querySelectorAll("button")) {
      equipo.hidden = !coincideGrupo || Boolean(filtroMarca.value && filtroMarca.value !== equipo.dataset.marca)
        || !palabras.every(palabra => equipo.dataset.busqueda?.includes(palabra));
      if (!equipo.hidden) visiblesGrupo++;
    }
    grupo.hidden = !visiblesGrupo;
    visibles += visiblesGrupo;
  }
  const conFiltro = Boolean(filtroMarca.value || (filtroGrupo.value && !filtroBackline.value));
  control("biblioteca-vacia").textContent = visibles ? "" : palabras.length ? `No hay equipos con «${filtroTexto.value.trim()}»${conFiltro ? " en este filtro" : ""}.` : "No hay equipos con ese filtro.";
  control("biblioteca-vacia").hidden = visibles > 0;
  control("buscar-en-todo").hidden = visibles > 0 || !conFiltro;
  mostrarFiltrosActivos();
  const activos = [filtroGrupo, filtroMarca, filtroBackline].filter(filtro => filtro.value).length;
  control("resumen-filtros").textContent = activos ? `· ${activos} activo${activos > 1 ? "s" : ""}` : "";
  biblioteca.scrollTop = 0;
}

filtroGrupo.addEventListener("change", () => { filtrarBiblioteca(); sincronizarCategorias(); });
filtroMarca.addEventListener("change", filtrarBiblioteca);
filtroTexto.addEventListener("input", filtrarBiblioteca);
filtroBackline.addEventListener("change", () => {
  filtroGrupo.disabled = Boolean(filtroBackline.value);
  filtrarBiblioteca();
  sincronizarCategorias();
  if (plano.riderPropio) {
    if (filtroBackline.value) avisar("Catálogo filtrado. El plano conserva su rider propio.");
  } else if (esRiderBackline(filtroBackline.value)) {
    plano.rider = riderFiltrado = filtroBackline.value;
    actualizarInventario();
    persistir(`Rider seleccionado · ${listasBackline[plano.rider].nombre}.`);
  }
});
control("quitar-rider").addEventListener("click", () => {
  if (plano.riderPropio && !window.confirm("¿Quitar el rider propio del plano? Puedes recuperarlo con Deshacer.")) return;
  delete plano.rider;
  delete plano.riderPropio;
  riderFiltrado = undefined;
  filtroBackline.value = "";
  filtroGrupo.disabled = false;
  filtrarBiblioteca();
  actualizarInventario();
  persistir();
  filtroBackline.focus();
});

nombre.addEventListener("input", () => { plano.nombre = nombre.value; persistir(); });
control("csv-consola").addEventListener("click", () => {
  if (!listaCanales(plano).length) { avisar("Todavía no hay canales en la lista.", true); return; }
  descargar(new Blob([csvDeConsola(plano)], { type: "text/csv;charset=utf-8" }), `${nombreArchivo()}-canales.csv`);
});
notas.addEventListener("input", () => { plano.notas = notas.value; persistir(); });
rejilla.addEventListener("change", () => { plano.rejilla = rejilla.checked; persistir(); });
unidadVista.addEventListener("change", () => {
  usarUnidad(unidadVista.value === "ft" ? "ft" : "m");
  try { localStorage.setItem(CLAVE_UNIDAD, unidadVista.value); } catch { /* La preferencia solo vale en esta sesión. */ }
  actualizarMedidas();
  actualizarCotas();
  repintar();
});

for (const [campo, dimension] of [[ancho, "ancho"], [fondo, "fondo"], [altura, "alturaEscenario"]] as const) {
  campo.addEventListener("change", () => {
    if (!campo.validity.valid) {
      const escrito = campo.value;
      campo.value = String(plano[dimension]);
      rechazarMedida(campo, escrito, admiteMedida(campo));
      return;
    }
    if (!confirmarReduccion({ ...plano, [dimension]: campo.valueAsNumber })) {
      campo.value = String(plano[dimension]);
      return;
    }
    const { equipos, escuchaFuera } = ajustarPlano(() => { plano[dimension] = campo.valueAsNumber; });
    if (dimension !== "alturaEscenario") {
      if (poniendoCota) activarCota(false);
      if (plano.cotas) {
        plano.cotas = plano.cotas.filter(cota => cotaValida(cota, plano));
        if (!plano.cotas.length) delete plano.cotas;
        actualizarCotas();
      }
    }
    if (plano.areaImpresion && !areaValida(plano.areaImpresion, plano)) {
      delete plano.areaImpresion;
      actualizarArea();
    }
    actualizarMedidas();
    mostrarInspector();
    repintar();
    const movidos = [equipos ? `${equipos} ${equipos === 1 ? "equipo" : "equipos"}` : "", escuchaFuera ? "el punto de escucha" : ""].filter(Boolean).join(" y ");
    persistir(movidos ? `Se movió al borde: ${movidos}. Volver a la medida anterior no los devuelve; usa Deshacer.` : undefined);
  });
}

/** Avisa qué quedaría fuera con el plano ya cambiado. Recibe el plano completo: en `conZonas` una zona quitada no trae su campo. Devuelve false si la persona cancela. */
function confirmarReduccion(nuevo: Plano) {
  const escucha = plano.retardos?.escucha;
  const fuera = plano.elementos.filter(e => !cabeEnPlano(nuevo, e.x, e.y)).map(e => etiquetaElemento(e));
  if (escucha && !cabeEnPlano(nuevo, escucha.x, escucha.y)) fuera.push("el punto de escucha");
  const cotas = plano.cotas?.filter(cota => !cotaValida(cota, nuevo)).length ?? 0;
  const pierdeArea = Boolean(plano.areaImpresion && !areaValida(plano.areaImpresion, nuevo));
  const partes: string[] = [];
  if (fuera.length) partes.push(`Pasan al borde más cercano: ${fuera.slice(0, 4).join(", ")}${fuera.length > 4 ? ` y ${fuera.length - 4} más` : ""}.`);
  if (cotas) partes.push(`Se ${cotas === 1 ? "borra 1 cota" : `borran ${cotas} cotas`}.`);
  if (pierdeArea) partes.push("Se quita el área de impresión.");
  return !partes.length || window.confirm(`Con esa medida hay cosas que quedan fuera del plano.\n\n${partes.join("\n")}\n\n¿Cambiar la medida?`);
}

/** Cambia medidas o zonas. Los equipos y la escucha que quedarían fuera se llevan al borde, y cada equipo conserva su apoyo. */
function ajustarPlano(cambiar: () => void) {
  const equipos = redimensionar(plano, cambiar);
  const escucha = plano.retardos?.escucha;
  const escuchaFuera = Boolean(escucha) && !cabeEnPlano(plano, escucha!.x, escucha!.y);
  if (escucha) {
    const { x0, x1, y0, y1 } = limitesPlano(plano);
    escucha.x = Math.max(x0, Math.min(x1, escucha.x));
    escucha.y = Math.max(y0, Math.min(y1, escucha.y));
  }
  actualizarRetardos();
  return { equipos, escuchaFuera };
}

/** El aforo depende también de la tarima y del espacio alrededor. */
function mostrarAforo() {
  const aforo = textoAforo(plano);
  control("aforo-publico").textContent = plano.tipoPublico ? `Aforo ${aforo || "0 personas"}. Estimado por área, descontando solo la pista de baile; no reemplaza el aforo autorizado.` : "";
}

/** La gente solo se dibuja en 3D y donde hay zona de público. */
function mostrarCasillaGente() {
  control("casilla-gente").hidden = !plano.publico || !lienzo.hidden || visor.vista.modo !== "perspectiva";
}

// En el celular las medidas se despliegan con un botón, para que la tarima quede arriba.
control("ver-ajustes").addEventListener("click", () => {
  const abierto = control("ajustes-plano").classList.toggle("abierto");
  control("ver-ajustes").setAttribute("aria-expanded", String(abierto));
});

// Las medidas de cada zona se abren encima del plano: se cierran al tocar fuera o con Escape.
const medidasDeZona = [...document.querySelectorAll<HTMLDetailsElement>(".plot-medidas-zona")];
document.addEventListener("pointerdown", evento => {
  for (const panel of medidasDeZona) if (panel.open && !panel.contains(evento.target as Node)) panel.open = false;
});
for (const panel of medidasDeZona) panel.addEventListener("keydown", evento => {
  if (evento.key !== "Escape" || !panel.open) return;
  evento.stopPropagation();
  panel.open = false;
  panel.querySelector("summary")!.focus();
});

/** Las medidas siguen escritas al apagar una zona, para recuperarlas al encenderla de nuevo. */
function sincronizarZonas() {
  sincronizarTarima();
  publicoActivo.checked = Boolean(plano.publico);
  publicoActivo.setAttribute("aria-checked", String(publicoActivo.checked));
  const forma = formaDePublico(plano);
  for (const campo of document.querySelectorAll<HTMLElement>(".campo-publico")) campo.hidden = !plano.publico;
  control("campo-publico").hidden = !plano.publico;
  if (!plano.publico) control<HTMLDetailsElement>("medidas-publico").open = false;
  mostrarCasillaGente();
  for (const campo of document.querySelectorAll<HTMLElement>(".campo-publico-lado")) campo.hidden = !plano.publico || !formasConLado.includes(forma);
  for (const campo of document.querySelectorAll<HTMLElement>(".campo-publico-ancho")) campo.hidden = !plano.publico || !formasConAncho.includes(forma);
  for (const campo of document.querySelectorAll<HTMLElement>(".campo-publico-densidad")) campo.hidden = !plano.publico || !plano.tipoPublico;
  if (plano.publico) {
    publico.value = String(plano.publico);
    formaPublico.value = forma;
    ladoPublico.value = plano.ladoPublico ?? "derecha";
    anchoPublico.value = String(plano.anchoPublico ?? 0);
    tipoPublico.value = plano.tipoPublico ?? "";
    if (plano.tipoPublico) densidadPublico.value = String(densidadDePublico(plano));
    pasilloPublico.value = String(plano.pasilloPublico ?? 0);
    preferencialPublico.value = String(plano.preferencial ?? 0);
  }
  mostrarAforo();
  const alrededor = Boolean(plano.ladoIzquierdo || plano.ladoDerecho || plano.atras || plano.adelante);
  alrededorActivo.checked = alrededor;
  alrededorActivo.setAttribute("aria-checked", String(alrededor));
  for (const campo of document.querySelectorAll<HTMLElement>(".campo-alrededor")) campo.hidden = !alrededor;
  if (!alrededor) control<HTMLDetailsElement>("medidas-alrededor").open = false;
  if (alrededor) {
    ladoIzquierdo.value = String(plano.ladoIzquierdo ?? 0);
    ladoDerecho.value = String(plano.ladoDerecho ?? 0);
    atras.value = String(plano.atras ?? 0);
    adelante.value = String(plano.adelante ?? 0);
  }
}

/** Dice si hay equipos, escucha o cotas donde `fuera` es verdadero. */
function hayAlgoEn(fuera: (x: number, y: number) => boolean) {
  const escucha = plano.retardos?.escucha;
  return plano.elementos.some(e => fuera(e.x, e.y)) || Boolean(escucha && fuera(escucha.x, escucha.y)) ||
    Boolean(plano.cotas?.some(({ a, b }) => fuera(...a) || fuera(...b)));
}

/** Zonas del plano tras aplicar `medidas`: 0 quita la medida. */
const conZonas = (medidas: Partial<Zonas>) => {
  const nuevo: Plano = { ...plano, ...medidas };
  for (const zona of camposZona) if (!nuevo[zona]) delete nuevo[zona];
  return nuevo;
};
const fueraDe = (nuevo: Plano) => (x: number, y: number) => !cabeEnPlano(nuevo, x, y);

publicoActivo.addEventListener("change", () => {
  if (publicoActivo.checked) {
    cambiarZonas(zonaPublicoDeCampos(), "Zona de público");
    control<HTMLDetailsElement>("medidas-publico").open = Boolean(plano.publico);
    return;
  }
  if (hayAlgoEn(fueraDe(conZonas({ publico: 0 }))) && !window.confirm("¿Quitar la zona de público? Los equipos y el punto de escucha que están en ella pasarán al borde más cercano, y sus cotas se borrarán.")) {
    sincronizarZonas();
    return;
  }
  cambiarZonas({ publico: 0 }, "Zona de público");
});

/** Medidas del público tal como están escritas en sus campos. */
function zonaPublicoDeCampos(): Partial<Zonas> {
  const forma = formasPublico.find(f => f === formaPublico.value) ?? "frontal";
  const tipo = esTipoPublico(tipoPublico.value) ? tipoPublico.value : undefined;
  const densidad = densidadPublico.valueAsNumber;
  return {
    publico: publico.valueAsNumber,
    formaPublico: forma === "frontal" ? undefined : forma,
    ladoPublico: formasConLado.includes(forma) && ladoPublico.value === "izquierda" ? "izquierda" : undefined,
    anchoPublico: formasConAncho.includes(forma) && anchoPublico.valueAsNumber >= 1 ? anchoPublico.valueAsNumber : undefined,
    tipoPublico: tipo,
    // Solo se guarda la densidad escrita a mano; la de referencia depende del tipo.
    densidadPublico: tipo && densidad !== densidades[tipo] ? densidad : undefined,
    pasilloPublico: pasilloPublico.valueAsNumber,
    preferencial: preferencialPublico.valueAsNumber,
  };
}

for (const campo of [publico, anchoPublico, formaPublico, ladoPublico, tipoPublico, densidadPublico, pasilloPublico, preferencialPublico]) campo.addEventListener("change", () => {
  if (campo instanceof HTMLInputElement && !campo.validity.valid) {
    const escrito = campo.value;
    sincronizarZonas();
    rechazarMedida(campo, escrito, campo === densidadPublico ? `Va de ${campo.min} a ${campo.max} personas por m².` : admiteMedida(campo));
    return;
  }
  if (campo === anchoPublico && anchoPublico.valueAsNumber > 0 && anchoPublico.valueAsNumber < 1) {
    const escrito = campo.value;
    sincronizarZonas();
    rechazarMedida(campo, escrito, "Va de 1 a 200 m; con 0 ocupa todo el plano.");
    return;
  }
  // Cada tipo empieza con su densidad de referencia.
  if (campo === tipoPublico && esTipoPublico(tipoPublico.value)) densidadPublico.value = String(densidades[tipoPublico.value]);
  const medidas = zonaPublicoDeCampos();
  if (!confirmarReduccion(conZonas(medidas))) {
    sincronizarZonas();
    return;
  }
  cambiarZonas(medidas, "Zona de público");
  // Quien elige el tipo de público espera verlo: se enciende la casilla «Gente» de la vista 3D.
  const gente = control<HTMLInputElement>("gente-3d");
  if (campo === tipoPublico && plano.tipoPublico && !gente.checked) gente.click();
});

// El panel de medidas de una zona se corre a la izquierda cuando no cabe en la ventana.
for (const panel of medidasDeZona) panel.addEventListener("toggle", () => {
  const caja = panel.querySelector<HTMLElement>(":scope > div")!;
  caja.style.left = "";
  if (!panel.open) return;
  const sobra = caja.getBoundingClientRect().right - document.documentElement.clientWidth + 8;
  if (sobra > 0) caja.style.left = `${-sobra}px`;
});

// P abre las medidas del público (y lo enciende si estaba apagado); otra vez, las cierra.
window.addEventListener("keydown", evento => {
  if (evento.key.toLowerCase() !== "p" || evento.repeat || evento.ctrlKey || evento.altKey || evento.metaKey || evento.isComposing) return;
  const panel = control<HTMLDetailsElement>("medidas-publico");
  const foco = evento.target;
  // Vale también recién abierta la página y desde el interruptor o el propio panel.
  if (!teclaDeAtajo(evento) && !(foco === document.body || foco === publicoActivo || (foco instanceof Node && panel.contains(foco)))) return;
  if (document.querySelector("dialog[open]")) return;
  evento.preventDefault();
  if (panel.open) {
    panel.open = false;
    (lienzo3d.hidden ? lienzo : lienzo3d).focus({ preventScroll: true });
    return;
  }
  // El modo Simple no muestra el público: se pasa a Avanzado.
  if (enModoSimple()) control("modo-avanzado").click();
  if (!publicoActivo.checked) publicoActivo.click();
  if (!plano.publico) return;
  panel.open = true;
  tipoPublico.focus();
});

alrededorActivo.addEventListener("change", () => {
  const campos = [ladoIzquierdo, ladoDerecho, atras, adelante];
  if (alrededorActivo.checked) {
    // Con todas las medidas en cero el interruptor no tendría efecto.
    if (!campos.some(campo => campo.valueAsNumber)) for (const campo of campos) campo.value = "3";
    cambiarZonas({ ladoIzquierdo: ladoIzquierdo.valueAsNumber, ladoDerecho: ladoDerecho.valueAsNumber, atras: atras.valueAsNumber, adelante: adelante.valueAsNumber }, "Zona alrededor de la tarima");
    control<HTMLDetailsElement>("medidas-alrededor").open = !control("medidas-alrededor").hidden;
    return;
  }
  if (hayAlgoEn(fueraDe(conZonas({ ladoIzquierdo: 0, ladoDerecho: 0, atras: 0, adelante: 0 }))) &&
    !window.confirm("¿Quitar el espacio alrededor de la tarima? Los equipos y el punto de escucha que queden fuera pasarán al borde más cercano, y sus cotas se borrarán.")) {
    sincronizarZonas();
    return;
  }
  cambiarZonas({ ladoIzquierdo: 0, ladoDerecho: 0, atras: 0, adelante: 0 }, "Zona alrededor de la tarima");
});

for (const [campo, zona] of [[ladoIzquierdo, "ladoIzquierdo"], [ladoDerecho, "ladoDerecho"], [atras, "atras"], [adelante, "adelante"]] as const) campo.addEventListener("change", () => {
  if (!campo.validity.valid) {
    const escrito = campo.value;
    campo.value = String(plano[zona] ?? 0);
    rechazarMedida(campo, escrito, admiteMedida(campo));
    return;
  }
  if (!confirmarReduccion(conZonas({ [zona]: campo.valueAsNumber }))) {
    campo.value = String(plano[zona] ?? 0);
    return;
  }
  cambiarZonas({ [zona]: campo.valueAsNumber }, "Zona alrededor de la tarima");
});

const formaTarima = control<HTMLSelectElement>("forma-tarima"), agregarPasarela = control<HTMLSelectElement>("agregar-pasarela"), listaPasarelas = control("lista-pasarelas");
formaTarima.replaceChildren(...formasTarima.map(f => new Option(nombresFormaTarima[f], f)));
agregarPasarela.append(...atajosPasarela.map(a => new Option(nombresAtajo[a], a)));

/** Devuelve false si la persona prefiere no perder lo que quedaría fuera. */
function cambiarTarima(forma: FormaTarima, pasarelas: Pasarela[], hecho: string): boolean {
  const nueva = { forma: forma === "rectangular" ? undefined : forma, pasarelas: pasarelas.length ? pasarelas : undefined };
  if (!confirmarReduccion({ ...plano, ...nueva })) { sincronizarTarima(); return false; }
  aplicarZonas(() => {
    if (nueva.forma) plano.forma = nueva.forma; else delete plano.forma;
    if (nueva.pasarelas) plano.pasarelas = nueva.pasarelas; else delete plano.pasarelas;
  }, hecho);
  return true;
}

/** Una ficha por pieza. Si solo cambió una medida se conservan los campos, para no quitar el foco. */
function sincronizarTarima() {
  formaTarima.value = plano.forma ?? "rectangular";
  const piezas = plano.pasarelas ?? [];
  agregarPasarela.value = "";
  agregarPasarela.disabled = piezas.length >= MAX_PASARELAS;
  const medidas = [["x", "Centro en X (m)", 0, plano.ancho], ["ancho", "Ancho (m)", MIN_PASARELA, MAX_PASARELA], ["largo", "Largo (m)", MIN_PASARELA, MAX_PASARELA], ["desde", "Separación del frente (m)", 0, MAX_PASARELA]] as const;
  if (listaPasarelas.children.length !== piezas.length) listaPasarelas.replaceChildren(...piezas.map((_, i) => {
    const ficha = document.createElement("fieldset"), titulo = document.createElement("legend"), clase = document.createElement("label"), elegir = document.createElement("select"), quitar = document.createElement("button");
    titulo.textContent = `Pieza ${i + 1}`;
    elegir.append(...formasPasarela.map(f => new Option(nombresPieza[f], f)));
    const actual = () => (plano.pasarelas ?? []).map(p => ({ ...p }));
    elegir.addEventListener("change", () => {
      const nuevas = actual();
      nuevas[i].forma = formasPasarela.find(f => f === elegir.value) ?? "recta";
      cambiarTarima(plano.forma ?? "rectangular", nuevas, "Pieza del frente cambiada");
    });
    clase.append("Forma", elegir);
    quitar.type = "button";
    quitar.textContent = "Quitar";
    quitar.setAttribute("aria-label", `Quitar la pieza ${i + 1}`);
    quitar.addEventListener("click", () => {
      if (cambiarTarima(plano.forma ?? "rectangular", actual().filter((__, j) => j !== i), "Pieza del frente quitada")) agregarPasarela.focus();
    });
    ficha.append(titulo, clase, quitar, ...medidas.map(([medida, rotulo]) => {
      const etiqueta = document.createElement("label"), campo = document.createElement("input");
      campo.type = "number"; campo.step = "0.01"; campo.required = true; campo.dataset.medida = medida;
      campo.addEventListener("change", () => {
        const nuevas = actual();
        if (!campo.validity.valid) {
          const escrito = campo.value;
          campo.value = String(nuevas[i][medida] ?? 0);
          rechazarMedida(campo, escrito, admiteMedida(campo));
          return;
        }
        nuevas[i][medida] = campo.valueAsNumber;
        if (!nuevas[i].desde) delete nuevas[i].desde;
        cambiarTarima(plano.forma ?? "rectangular", nuevas, "Pieza del frente cambiada");
      });
      etiqueta.append(rotulo, campo);
      return etiqueta;
    }));
    return ficha;
  }));
  piezas.forEach((pieza, i) => {
    const ficha = listaPasarelas.children[i];
    ficha.querySelector("select")!.value = pieza.forma;
    for (const [medida, , minimo, maximo] of medidas) {
      const campo = ficha.querySelector<HTMLInputElement>(`[data-medida="${medida}"]`)!;
      campo.min = String(minimo); campo.max = String(maximo); campo.value = String(pieza[medida] ?? 0);
    }
  });
}

formaTarima.addEventListener("change", () => {
  cambiarTarima(formasTarima.find(f => f === formaTarima.value) ?? "rectangular", plano.pasarelas ?? [], "Forma de la tarima cambiada");
});
agregarPasarela.addEventListener("change", () => {
  const atajo = atajosPasarela.find(a => a === agregarPasarela.value), nuevas = atajo ? piezasDeAtajo(atajo, plano) : [];
  const todas = [...(plano.pasarelas ?? []), ...nuevas];
  if (todas.length > MAX_PASARELAS) {
    agregarPasarela.value = "";
    avisar(`Caben hasta ${MAX_PASARELAS} piezas al frente de la tarima.`);
    return;
  }
  if (atajo) cambiarTarima(plano.forma ?? "rectangular", todas, "Pieza del frente agregada");
});

const camposZona = ["publico", "formaPublico", "ladoPublico", "anchoPublico", "tipoPublico", "densidadPublico", "pasilloPublico", "preferencial", "ladoIzquierdo", "ladoDerecho", "atras", "adelante"] as const;

function cambiarZonas(medidas: Partial<Zonas>, nombreZona: string) {
  aplicarZonas(() => {
    const nuevo = conZonas(medidas);
    for (const zona of camposZona) {
      if (nuevo[zona] !== undefined) Object.assign(plano, { [zona]: nuevo[zona] });
      else delete plano[zona];
    }
    // Sin público no se guarda nada de él.
    if (!plano.publico) for (const zona of camposZona.slice(1, 8)) delete plano[zona];
  }, `${nombreZona} ${Object.values(medidas).some(Boolean) ? "cambiada" : "quitada"}`);
}

/** Cambia las zonas o la forma de la tarima y pone al día todo lo que depende de ellas. */
function aplicarZonas(cambiar: () => void, hecho: string) {
  const { equipos, escuchaFuera } = ajustarPlano(cambiar);
  sincronizarZonas();
  if (poniendoCota) activarCota(false);
  if (plano.cotas) {
    plano.cotas = plano.cotas.filter(cota => cotaValida(cota, plano));
    if (!plano.cotas.length) delete plano.cotas;
    actualizarCotas();
  }
  actualizarMedidas();
  mostrarInspector();
  repintar();
  const movidos = [equipos ? `${equipos} ${equipos === 1 ? "equipo" : "equipos"}` : "", escuchaFuera ? "el punto de escucha" : ""].filter(Boolean).join(" y ");
  const tapado = espacioQueTapaPublico(plano);
  const sinSitio = tapado ? ` El espacio alrededor ocupa ${metros(tapado)} m y no deja sitio al público${!["frontal", "lateral"].includes(formaDePublico(plano)) ? " en todos sus lados" : ""}: escribe más de ${metros(tapado)} en «Hasta».` : "";
  persistir(movidos || sinSitio ? `${movidos ? `${hecho}. Se movió a su borde: ${movidos}. Revisa los retardos; puedes deshacerlo.` : "Borrador guardado."}${sinSitio}` : undefined);
}

function aplicarMedidasDelModelo(elemento: Elemento) {
  if (esDBR12(elemento)) Object.assign(elemento, medidasDBR12, { alturaSoporte: alturaParalInicial });
  const medidas = elemento.modeloComercial ? medidasDeFabricante[elemento.modeloComercial] : undefined;
  if (!medidas) return;
  if (elemento.arreglo) cambiarArreglo(plano, elemento, arregloDeModelo(elemento.arreglo, elemento.modeloComercial!));
  else Object.assign(elemento, medidas);
}

const nombresDeRol = Object.values(rolesPA) as string[];

/** Rol, mezcla y line array del equipo seleccionado. */
function mostrarSistemaPA(elemento: Elemento) {
  const roles = rolesDe(elemento.tipo);
  control("campo-sistema-pa").hidden = !roles.length;
  const selectorRol = control<HTMLSelectElement>("rol-pa");
  selectorRol.replaceChildren(new Option("Sin rol", ""), ...roles.map(rol => new Option(rolesPA[rol], rol)));
  selectorRol.value = elemento.rol ?? "";
  const selectorMezcla = control<HTMLSelectElement>("mezcla-pa");
  const salidas = plano.salidas ?? [];
  const propia = salidas.find(salida => salida.elementoId === elemento.id);
  selectorMezcla.replaceChildren(new Option(salidas.length ? "Sin mezcla" : "Crea la mezcla en Salidas y monitoreo", ""),
    ...salidas.map((salida, i) => new Option(`${i + 1}. ${salida.nombre || `Mezcla ${i + 1}`} · ${tiposSalida[salida.tipo]}${salida.elementoId && salida.elementoId !== elemento.id ? " (ya vinculada a otro equipo)" : ""}`, salida.id)));
  selectorMezcla.value = propia?.id ?? "";
  selectorMezcla.disabled = !salidas.length;
  const nota = control("nota-mezcla-pa");
  nota.textContent = propia && !encajeDeMezcla(propia.tipo, elemento) ? `Una mezcla de tipo ${tiposSalida[propia.tipo]} no suele ir a este equipo: revisa el tipo en Salidas y monitoreo.` : "";
  nota.hidden = !nota.textContent;
  const arreglo = elemento.arreglo;
  control("panel-line-array").hidden = !arreglo;
  for (const id of ["ancho-elemento", "fondo-elemento", "alto-elemento"]) {
    const campo = control<HTMLInputElement>(id);
    campo.readOnly = Boolean(arreglo);
    campo.title = arreglo ? "Sale de las cajas y los ángulos del line array." : "";
  }
  if (!arreglo) return;
  const g = geometriaArreglo(arreglo);
  control<HTMLSelectElement>("montaje-arreglo").value = arreglo.montaje;
  control<HTMLInputElement>("cajas-arreglo").value = String(arreglo.cajas);
  control("campo-colgado-arreglo").hidden = arreglo.montaje !== "volado";
  control<HTMLInputElement>("colgado-arreglo").value = String(Math.round((elemento.z + elemento.alto) * 1000) / 1000);
  control<HTMLInputElement>("inclinacion-arreglo").value = String(arreglo.inclinacion);
  control<HTMLInputElement>("ancho-caja-arreglo").value = String(arreglo.caja.ancho);
  control<HTMLInputElement>("alto-caja-arreglo").value = String(arreglo.caja.alto);
  control<HTMLInputElement>("fondo-caja-arreglo").value = String(arreglo.caja.fondo);
  const angulos = control<HTMLInputElement>("angulos-arreglo");
  angulos.value = textoAngulos(arreglo.angulos);
  angulos.disabled = arreglo.cajas < 2;
  angulos.placeholder = arreglo.cajas < 2 ? "Una caja no lleva ángulos" : "Ej.: 1 2 3 4";
  const grados = (valor: number) => valor.toLocaleString("es-CO", { maximumFractionDigits: 2 });
  control("resumen-arreglo").textContent = `${arreglo.cajas} caja${arreglo.cajas === 1 ? "" : "s"} · apertura total ${grados(g.apertura)}° · alto ${metros(g.alto)} m · fondo ${metros(g.fondo)} m${arreglo.montaje === "volado" ? ` · borde inferior a ${metros(elemento.z)} m` : ""}. La última caja apunta ${grados(Math.abs(g.cajas.at(-1)!.inclinacion))}° hacia ${g.cajas.at(-1)!.inclinacion >= 0 ? "abajo" : "arriba"}.`;
  control("aviso-esquema-pa").textContent = AVISO_ESQUEMA_PA + (elemento.modeloComercial ? " Las medidas de la caja son del fabricante; los ángulos son los que escribas." : " Caja genérica: medidas típicas de 2 × 10″, no de un modelo.");
}

control<HTMLSelectElement>("rol-pa").addEventListener("change", evento => {
  const elemento = elementoActual();
  if (!elemento || !tieneRoles(elemento.tipo)) return;
  const valor = (evento.currentTarget as HTMLSelectElement).value;
  const rol = esRolPA(valor) && rolesDe(elemento.tipo).includes(valor) ? valor : undefined;
  if (rol) elemento.rol = rol;
  else delete elemento.rol;
  elemento.etiqueta = etiquetaConRol(elemento.etiqueta, [tipos[elemento.tipo].nombre, ...nombresDeRol], rol, tipos[elemento.tipo].nombre);
  mostrarInspector();
  actualizarLista();
  actualizarInventario();
  repintar();
  persistir();
});

control<HTMLSelectElement>("mezcla-pa").addEventListener("change", evento => {
  const elemento = elementoActual();
  if (!elemento) return;
  const id = (evento.currentTarget as HTMLSelectElement).value;
  for (const salida of plano.salidas ?? []) {
    if (salida.elementoId === elemento.id && salida.id !== id) delete salida.elementoId;
    if (salida.id === id) salida.elementoId = elemento.id;
  }
  mostrarInspector();
  actualizarSalidas();
  persistir();
});

const alcanceArreglo = control<HTMLSelectElement>("alcance-arreglo");
/** Los lados que cambian con el panel: el elegido o, si tiene pareja y así se pidió, los dos. */
const ladosElegidos = (elemento: Elemento) => ladosDe(plano, elemento, alcanceArreglo.value === "ambos");
const nombreDeLado = (e: Elemento) => e.etiqueta.trim() || etiquetaElemento(e);
const conLados = (lados: Elemento[], aviso?: string) =>
  lados.length > 1 ? [`Cambio aplicado a los dos lados${new Set(lados.map(nombreDeLado)).size > 1 ? `: ${lados.map(nombreDeLado).join(" y ")}` : ""}.`, aviso].filter(Boolean).join(" ") : aviso;
function editarPanelArreglo(aplicar: (lados: Elemento[]) => string | undefined) {
  const elemento = elementoActual();
  if (!elemento?.arreglo) return;
  const lados = ladosElegidos(elemento);
  let aviso: string | undefined;
  try {
    aviso = aplicar(lados);
  } catch (error) {
    avisar(error instanceof Error ? error.message : "Revisa los datos del line array.", true);
    mostrarInspector();
    return;
  }
  mostrarInspector();
  actualizarLista();
  actualizarInventario();
  repintar();
  persistir(conLados(lados, aviso));
}
const editarArreglo = (cambio: (arreglo: NonNullable<Elemento["arreglo"]>) => NonNullable<Elemento["arreglo"]>) =>
  editarPanelArreglo(lados => editarArreglos(plano, lados, cambio));

function mostrarPareja(elemento: Elemento) {
  const otros = plano.elementos.filter(e => e.arreglo && e !== elemento), pareja = parejaDe(plano, elemento);
  control("campo-pareja").hidden = !elemento.arreglo || !otros.length;
  const selector = control<HTMLSelectElement>("pareja-arreglo");
  selector.replaceChildren(new Option("Ninguno", ""), ...otros.map(e => new Option(e.grupo ? `${etiquetaElemento(e)} · ${e.grupo}` : etiquetaElemento(e), e.id)));
  selector.value = pareja?.id ?? "";
  control("campo-alcance-arreglo").hidden = !pareja;
  const nota = control("nota-pareja");
  const distintos = pareja && (pareja.arreglo!.cajas !== elemento.arreglo!.cajas || pareja.arreglo!.montaje !== elemento.arreglo!.montaje || pareja.modeloComercial !== elemento.modeloComercial);
  nota.hidden = !distintos;
  if (distintos) nota.textContent = `Los lados son distintos: aquí hay ${elemento.arreglo!.cajas} caja${elemento.arreglo!.cajas === 1 ? "" : "s"} y en ${nombreDeLado(pareja)}, ${pareja.arreglo!.cajas}.`;
}
control<HTMLSelectElement>("pareja-arreglo").addEventListener("change", evento => {
  const elemento = elementoActual(), id = (evento.currentTarget as HTMLSelectElement).value;
  if (!elemento?.arreglo) return;
  const otro = plano.elementos.find(e => e.id === id && e.arreglo);
  if (otro) unirPareja(plano, elemento, otro);
  else separarPareja(plano, elemento);
  mostrarInspector();
  persistir(otro ? `${nombreDeLado(elemento)} y ${nombreDeLado(otro)} son los dos lados del PA. Sus medidas no cambiaron.` : `${nombreDeLado(elemento)} se edita solo.`);
});

const campoDelArreglo = (id: string, aplicar: (valor: number, arreglo: NonNullable<Elemento["arreglo"]>) => NonNullable<Elemento["arreglo"]>, rango: string) => {
  const campo = control<HTMLInputElement>(id);
  campo.addEventListener("change", () => {
    if (!campo.validity.valid) { avisar(`Ingresa un valor entre ${rango}.`, true); mostrarInspector(); return; }
    editarArreglo(arreglo => aplicar(campo.valueAsNumber, arreglo));
  });
};
campoDelArreglo("cajas-arreglo", (n, a) => conCajas(a, n), `1 y ${MAX_CAJAS_ARREGLO} cajas`);
campoDelArreglo("inclinacion-arreglo", (grados, a) => ({ ...a, inclinacion: grados }), "−20° y 20°");
campoDelArreglo("ancho-caja-arreglo", (m, a) => ({ ...a, caja: { ...a.caja, ancho: m } }), "0,1 y 3 m");
campoDelArreglo("alto-caja-arreglo", (m, a) => ({ ...a, caja: { ...a.caja, alto: m } }), "0,05 y 2 m");
campoDelArreglo("fondo-caja-arreglo", (m, a) => ({ ...a, caja: { ...a.caja, fondo: m } }), "0,1 y 2 m");
control<HTMLSelectElement>("montaje-arreglo").addEventListener("change", evento => {
  const elemento = elementoActual();
  if (!elemento?.arreglo) return;
  const montaje = (evento.currentTarget as HTMLSelectElement).value === "apilado" ? "apilado" : "volado";
  // Al cambiar de montaje se reparten de nuevo los ángulos y la altura: apilado va al piso, volado cuelga con el borde a 6 m.
  editarPanelArreglo(lados => editarLados(lados, lado => {
    if (lado.arreglo!.montaje === montaje) return undefined;
    cambiarArreglo(plano, lado, { ...arregloInicial(montaje, lado.arreglo!.cajas, lado.arreglo!.caja) });
    const piso = zDeApoyo(plano, lado);
    delete lado.colgadoDe;
    lado.z = montaje === "apilado" ? piso : Math.max(piso, Math.round((ALTURA_COLGADO_INICIAL - lado.alto) * 1000) / 1000);
    return undefined;
  }));
});
control<HTMLInputElement>("colgado-arreglo").addEventListener("change", evento => {
  const campo = evento.currentTarget as HTMLInputElement;
  editarPanelArreglo(lados => editarLados(lados, lado => {
    // Al otro lado, lo que cuelga de una estructura o va apilado conserva su altura.
    if (soporteDe(plano, lado) || lado.arreglo!.montaje !== "volado") return undefined;
    const z = Math.round((campo.valueAsNumber - lado.alto) * 1000) / 1000, piso = pisoEn(plano, lado.x, lado.y);
    if (!campo.validity.valid || z < piso)
      throw new Error(`El borde superior va de ${metros(piso + lado.alto)} a 40 m, medidos desde el piso de la tarima. El arreglo mide ${metros(lado.alto)} m de alto.`);
    lado.z = z;
    return undefined;
  }));
});
control<HTMLInputElement>("angulos-arreglo").addEventListener("change", evento => {
  const texto = (evento.currentTarget as HTMLInputElement).value;
  editarArreglo(a => ({ ...a, angulos: leerAngulos(texto, a.cajas - 1) }));
});
control("ir-line-array").addEventListener("click", () => {
  filtroTexto.value = "line array";
  filtroTexto.dispatchEvent(new Event("input", { bubbles: true }));
  filtroTexto.scrollIntoView({ block: "center" });
  filtroTexto.focus({ preventScroll: true });
});

seleccion.addEventListener("change", () => seleccionar(seleccion.value));
const editorMusicos = iniciarPerfiles({
  control, actual: elementoActual, avisar,
  insertar: e => {
    if (plano.elementos.length >= MAX_ELEMENTOS) { avisar("No caben más elementos en el plano.",true); return; }
    Object.assign(e,posicionInicial());
    if (!visor.musicos) { plano.mostrarMusicos = true; sincronizarMusicos(); }
    insertar(e);
  },
  guardar: () => { repintar(); persistir(); },
});
const posturaMusico = control<HTMLSelectElement>("postura-musico");
const estaturaMusico = control<HTMLInputElement>("estatura-musico");
for (const [id, otro, visible] of [["con-musico", "sin-musico", true], ["sin-musico", "con-musico", false]] as const) {
  const boton = control<HTMLButtonElement>(id);
  boton.addEventListener("click", () => {
    const e = elementoActual();
    if (!e || !visor.musicos || !posturaDeMusico(e.tipo) || tieneMusico(e) === visible) return;
    e.musico = { ...e.musico, visible };
    repartirPersonas(plano.elementos, [e]);
    mostrarInspector();
    mostrarCreditos();
    repintar();
    persistir();
  });
  boton.addEventListener("keydown", evento => {
    if (evento.key !== "ArrowLeft" && evento.key !== "ArrowRight") return;
    evento.preventDefault();
    const destino = control<HTMLButtonElement>(otro);
    destino.focus();
    destino.click();
  });
}
posturaMusico.addEventListener("change", () => {
  const e = elementoActual();
  if (!e?.musico || posturasDe(e) !== "ambas") return;
  e.musico.postura = posturaMusico.value === "sentado" ? "sentado" : "pie";
  editorMusicos.medidas(e);
  repintar();
  persistir();
});
estaturaMusico.addEventListener("change", () => {
  const e = elementoActual();
  if (!e || !tieneMusico(e)) return;
  if (!estaturaMusico.validity.valid) {
    estaturaMusico.value = String(e.musico?.estatura ?? (e.tipo === "saxofonista" ? e.alto : estaturaInicial));
    avisar("Ingresa una estatura entre 1,20 y 2,20 m.", true);
    return;
  }
  e.musico = { ...e.musico, estatura: estaturaMusico.valueAsNumber };
  if (e.tipo === "saxofonista") {
    ajustarTallaSaxo(e,estaturaMusico.valueAsNumber);
    mostrarInspector();
  }
  editorMusicos.medidas(e);
  repintar();
  persistir();
});
const camposApariencia = [["silueta-musico", "silueta"], ["prenda-musico", "prenda"], ["corte-musico", "corte"], ["tela-musico", "tela"], ["piel-musico", "piel"],
  ["expresion-musico", "expresion"],
  ["rostro-musico", "rostro"], ["nariz-musico", "nariz"], ["labios-musico", "labios"], ["ojos-musico", "ojos"], ["barba-musico", "barba"],
  ["cabello-musico", "cabello"], ["color-cabello-musico", "colorCabello"], ["gorro-musico", "gorro"],
  ["camisa-musico", "camisa"], ["pantalon-musico", "pantalon"], ["zapatos-musico", "zapatos"]] as const;
const mayuscula = (t: string) => t[0].toUpperCase() + t.slice(1);
for (const [id, opciones] of [["silueta-musico", siluetas], ["prenda-musico", prendas], ["corte-musico", cortes], ["tela-musico", telas], ["piel-musico", Object.keys(tonosPiel)],
  ["expresion-musico", expresiones],
  ["rostro-musico", formasRostro], ["nariz-musico", narices], ["labios-musico", formasLabios], ["ojos-musico", formasOjos], ["barba-musico", barbas],
  ["cabello-musico", estilosCabello], ["color-cabello-musico", Object.keys(coloresCabello)], ["gorro-musico", gorros]] as const)
  for (const valor of opciones) control<HTMLSelectElement>(id).add(new Option(mayuscula(valor), valor));
for (const [nombre, color] of Object.entries(coloresZapatos)) control<HTMLSelectElement>("zapatos-musico").add(new Option(mayuscula(nombre), color));
const selectorDiseno = control<HTMLSelectElement>("diseno-musico");
selectorDiseno.add(new Option("Personalizado", ""));
selectorDiseno.add(new Option("Inicial", "inicial"));
for (const [i, d] of disenosMusico.entries()) selectorDiseno.add(new Option(d.nombre, String(i)));
/** Nombre del diseño listo que coincide con la apariencia, si alguno coincide. */
const disenoDe = (a: Required<Apariencia>) =>
  disenosMusico.findIndex(d => JSON.stringify(aparienciaCompleta(d.apariencia)) === JSON.stringify(a));
function mostrarApariencia(a: Required<Apariencia>) {
  for (const [id, clave] of camposApariencia) control<HTMLSelectElement | HTMLInputElement>(id).value = a[clave];
  control<HTMLInputElement>("gafas-musico").checked = a.gafas;
  const i = disenoDe(a);
  selectorDiseno.value = i >= 0 ? String(i) : JSON.stringify(a) === JSON.stringify(aparienciaInicial) ? "inicial" : "";
}
function cambiarApariencia(cambio: Apariencia) {
  const e = elementoActual();
  if (!e || !posturaDeMusico(e.tipo)) return;
  e.musico = { ...e.musico, apariencia: { ...e.musico?.apariencia, ...cambio } };
  mostrarApariencia(aparienciaCompleta(e.musico.apariencia));
  editorMusicos.medidas(e);
  repintar();
}
for (const [id, clave] of camposApariencia) {
  const campo = control<HTMLSelectElement | HTMLInputElement>(id);
  campo.addEventListener(campo instanceof HTMLInputElement ? "input" : "change", () =>
    cambiarApariencia({ [clave]: campo.value } as Apariencia));
  campo.addEventListener("change", () => persistir());
}
control<HTMLInputElement>("gafas-musico").addEventListener("change", evento => {
  cambiarApariencia({ gafas: (evento.currentTarget as HTMLInputElement).checked });
  persistir();
});
selectorDiseno.addEventListener("change", () => {
  const e = elementoActual();
  const diseno = selectorDiseno.value === "inicial" ? { nombre: "Inicial", apariencia: aparienciaInicial } : disenosMusico[Number(selectorDiseno.value)];
  if (!e || !posturaDeMusico(e.tipo) || selectorDiseno.value === "" || !diseno) return;
  e.musico = { ...e.musico, apariencia: { ...diseno.apariencia } };
  cambioDeMusicos(`Diseño «${diseno.nombre}» puesto en ${etiquetaElemento(e)}. Puedes cambiar cualquier campo.`);
});
control("apariencia-a-todos").addEventListener("click", () => {
  const e = elementoActual();
  if (!e || !posturaDeMusico(e.tipo)) return;
  const apariencia = aparienciaCompleta(e.musico?.apariencia);
  const otros = plano.elementos.filter(o => o !== e && posturaDeMusico(o.tipo));
  if (!otros.length) { avisar("No hay otros instrumentos con músico en el plano.", true); return; }
  for (const o of otros) o.musico = { ...o.musico, apariencia: { ...apariencia } };
  cambioDeMusicos(`Apariencia de ${etiquetaElemento(e)} aplicada a ${otros.length} músico${otros.length === 1 ? "" : "s"} más. Ctrl+Z la deshace.`);
});
control<HTMLSelectElement>("saxo-musico").addEventListener("change", evento => {
  const elemento = elementoActual();
  if (elemento?.tipo !== "saxofonista") return;
  elemento.saxo = (evento.currentTarget as HTMLSelectElement).value === "tenor" ? "tenor" : "alto";
  repintar();
  persistir();
});
control<HTMLSelectElement>("modelo-comercial").addEventListener("change", evento => {
  const elemento = elementoActual();
  if (!elemento || elemento.referencia) return;
  const nuevo = (evento.currentTarget as HTMLSelectElement).value;
  const lados = ladosElegidos(elemento);
  const sueltos = lados.flatMap(lado => {
    if (esDBR12(lado)) delete lado.alturaSoporte;
    if (nuevo) lado.modeloComercial = nuevo;
    else delete lado.modeloComercial;
    aplicarMedidasDelModelo(lado);
    return reengancharTrasMedir(lado) ?? [];
  });
  mostrarInspector();
  actualizarLista();
  actualizarInventario();
  repintar();
  persistir(conLados(lados, sueltos.join(" ") || undefined));
});
etiqueta.addEventListener("input", () => {
  const elemento = elementoActual();
  if (!elemento) return;
  elemento.etiqueta = etiqueta.value;
  actualizarSelector();
  actualizarLista();
  actualizarInventario();
  repintar();
  persistir();
});
notasElemento.addEventListener("input", () => {
  const elemento = elementoActual();
  if (!elemento) return;
  elemento.notas = notasElemento.value;
  actualizarLista();
  persistir();
});
const vuelta = (grados: number) => ((grados % 360) + 360) % 360;

function mostrarGiro(elemento?: Elemento) {
  rotacion.disabled = !elemento;
  const angulo = elemento?.giro ?? 0;
  campoGiro.value = String(angulo);
  const grados = angulo === 360 ? 360 : vuelta(angulo);
  deslizadorGiro.value = String(grados);
  lecturaGiro.value = elemento ? `${grados}°` : "—";
}

function girarA(grados: number, guardar: boolean) {
  const elemento = elementoActual();
  if (!elemento) return;
  if (!girarConCarga(plano, elemento, grados)) {
    mostrarGiro(elemento);
    mostrarPosicion(elemento);
    repintar();
    avisar("El grupo o la carga de la tarima no caben en el escenario con ese giro.", true);
    return;
  }
  if (elemento.grupo || elemento.tipo === "tarima") {
    apoyarEnTarimas(plano, elemento);
    mostrarPosicion(elemento);
  }
  mostrarGiro(elemento);
  editorMusicos.medidas(elemento);
  repintar();
  if (guardar) persistir();
}

function girarPaso(paso: number) {
  const elemento = elementoActual();
  if (!elemento) return;
  const grados = vuelta(elemento.giro) + paso;
  girarA(grados === 360 ? 360 : vuelta(grados), true);
}

control("giro-menos").addEventListener("click", () => girarPaso(-15));
control("giro-mas").addEventListener("click", () => girarPaso(15));
deslizadorGiro.addEventListener("input", () => girarA(deslizadorGiro.valueAsNumber, false));
deslizadorGiro.addEventListener("change", () => girarA(deslizadorGiro.valueAsNumber, true));
campoGiro.addEventListener("change", () => {
  if (campoGiro.validity.valid) girarA(campoGiro.valueAsNumber, true);
  else {
    const escrito = campoGiro.value;
    mostrarGiro(elementoActual());
    rechazarMedida(campoGiro, escrito, "Va de −360° a 360°, sin decimales.");
  }
});
// R gira el objeto seleccionado desde el escenario o desde el panel (también con el músico puesto),
// salvo mientras se escribe en un campo o hay un diálogo abierto.
window.addEventListener("keydown", evento => {
  if (evento.key.toLowerCase() !== "r" || !teclaDeAtajo(evento) || !elementoActual()) return;
  if ((!soloFrente() && (modoMultiple || marcados.size)) || midiendo || poniendoCota || definiendoArea || gestoPlanta || multitactil) return;
  evento.preventDefault();
  girarPaso(evento.shiftKey ? -15 : 15);
});

for (const [campo, eje] of [[x, "x"], [y, "y"], ...propiedades3d] as const) {
  campo.addEventListener("change", () => {
    const elemento = elementoActual();
    if (!elemento) return;
    if (!campo.validity.valid) {
      const escrito = campo.value;
      campo.value = aCentimetros(elemento[eje]);
      rechazarMedida(campo, escrito, `Va de ${metros(Number(campo.min))} a ${metros(Number(campo.max))} m.`);
      return;
    }
    const [x0, y0] = [elemento.x, elemento.y];
    const juntos = bloqueDeSeleccion(plano, new Set([elemento.id])).map(e => e.id);
    if (elemento.tipo === "tarima" && eje !== "x" && eje !== "y") {
      if (!editarTarima(plano, elemento, eje, campo.valueAsNumber)) {
        campo.value = String(elemento[eje]);
        avisar(`La carga superaría la altura máxima de ${MAX_Z} m.`, true);
        return;
      }
    } else if (eje === "x" || eje === "y") elemento[eje] = campo.valueAsNumber;
    else conColgados(plano, () => { elemento[eje] = campo.valueAsNumber; });
    if (eje === "alto" && elemento.tipo === "saxofonista") {
      if (elemento.musico) delete elemento.musico.estatura;
      estaturaMusico.value = String(elemento.alto);
    }
    editorMusicos.medidas(elemento);
    let mensaje: string | undefined;
    if (eje === "x" || eje === "y") {
      moverEnGrupo(plano, elemento, x0, y0);
      apoyarEnTarimas(plano, elemento);
      mensaje = acomodarTrasMover(juntos);
      mostrarPosicion(elemento);
    } else if (elemento.colgadoDe) {
      mensaje = reengancharTrasMedir(elemento);
      mostrarPosicion(elemento);
    }
    repintar();
    persistir(mensaje);
  });
}

control<HTMLInputElement>("paral-pa").addEventListener("change", evento => {
  const elemento = elementoActual();
  if (!elemento || !esDBR12(elemento)) return;
  if ((evento.currentTarget as HTMLInputElement).checked) elemento.alturaSoporte = alturaParalInicial;
  else delete elemento.alturaSoporte;
  mostrarInspector();
  actualizarInventario();
  repintar();
  persistir();
});

alturaSoporte.addEventListener("change", () => {
  const elemento = elementoActual();
  if (!elemento || elemento.alturaSoporte === undefined) return;
  if (!alturaSoporte.validity.valid) {
    alturaSoporte.value = String(elemento.alturaSoporte);
    avisar("Ingresa una altura de apoyo entre 0,05 y 3 m.", true);
    return;
  }
  elemento.alturaSoporte = alturaSoporte.valueAsNumber;
  actualizarInventario();
  repintar();
  persistir();
});

botonAgregarEntrada.addEventListener("click", () => {
  const elemento = elementoActual();
  const canal = numeroDisponible(plano);
  if (!elemento || elemento.entradas.length >= MAX_ENTRADAS || canal === undefined) return;
  elemento.entradas.push({ canal, senal: "" });
  actualizarEntradas(elemento);
  actualizarLista();
  persistir();
  entradas.lastElementChild?.querySelectorAll("input")[1]?.focus();
});
control("duplicar-elemento").addEventListener("click", () => {
  const elemento = elementoActual();
  if (!elemento) return;
  if (porticoDe(plano, elemento)) { duplicarConjunto(elemento); return; }
  const soporte = soporteDe(plano, elemento), largo = soporte && huecoLibre(plano, soporte, elemento);
  if (soporte && largo !== undefined) {
    const copia: Elemento = { ...elemento, id: uuid(), entradas: [], ...(elemento.arreglo ? { arreglo: clonarArreglo(elemento.arreglo) } : {}) };
    delete copia.parejaDe;
    if (!colgar(plano, copia, soporte, largo)) {
      insertar(copia, `La copia quedó colgada de ${nombreDeSoporte(soporte)}.`);
      if (copia.foto || copia.fotoPlanta) void refrescarFotos();
      return;
    }
  }
  const posicion = posicionInicial();
  // La copia aparece sobre el escenario aunque el original esté en el piso de alrededor.
  const copia: Elemento = { ...elemento, ...posicion, z: Math.max(pisoEn(plano, posicion.x, posicion.y), elemento.z), id: uuid(), entradas: [],
    ...(elemento.arreglo ? { arreglo: clonarArreglo(elemento.arreglo) } : {}) };
  // Una copia suelta no hereda el pórtico ni la estructura de la que colgaba el original.
  if (copia.estructura) { delete copia.estructura; delete copia.grupo; }
  delete copia.colgadoDe;
  delete copia.parejaDe;
  insertar(copia);
  if (copia.foto || copia.fotoPlanta) void refrescarFotos();
});

function quitarSeleccion() {
  cancelarGestoPlanta();
  const varios = !soloFrente() && (marcados.size > 0 || modoMultiple);
  const ids = varios ? bloqueDeSeleccion(plano, idsSeleccionados(), false).map(equipo => equipo.id)
    : idSeleccionado ? piezasJuntas(idSeleccionado) : [];
  quitarEquipos(ids);
}

function quitarEquipos(ids: string[]) {
  if (!ids.length) return;
  const huerfanos = plano.elementos.filter(e => !ids.includes(e.id) && e.colgadoDe && ids.includes(e.colgadoDe)).length;
  const mensaje = (ids.length === 1 ? "Se quitó el equipo del escenario." : 'Se quitaron ' + ids.length + ' equipos del escenario.')
    + (huerfanos ? ` ${huerfanos === 1 ? "Queda 1 equipo que colgaba" : `Quedan ${huerfanos} equipos que colgaban`} de ahí, sin soporte: mira la revisión del plano.` : "");
  plano.elementos = eliminarSeleccion(plano, new Set(ids));
  // En Simple la mezcla nació con la cuña: se va con ella.
  if (enModoSimple() && plano.salidas) {
    plano.salidas = plano.salidas.filter(s => !s.elementoId || !ids.includes(s.elementoId));
    actualizarSalidas();
  }
  recargarFotosPropias();
  seleccionar();
  actualizarLista();
  actualizarInventario();
  mostrarCreditos();
  persistir(mensaje);
  (lienzo3d.hidden ? lienzo : lienzo3d).focus({ preventScroll: true });
}

control("eliminar-seleccion").addEventListener("click", quitarSeleccion);
control("quitar-elemento").addEventListener("click", quitarSeleccion);
document.addEventListener("keydown", evento => {
  if (evento.key !== "Backspace" && evento.key !== "Delete") return;
  if (evento.defaultPrevented || evento.isComposing || evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
  const foco = evento.target;
  if (foco instanceof HTMLElement && (foco.isContentEditable || foco.closest("input, textarea, select, [role=textbox]"))) return;
  if (!elementoActual() || gestoPlanta || pellizco || lienzo3d.matches(":active")) return;
  evento.preventDefault();
  if (!evento.repeat) quitarSeleccion();
});

const botonMedir = control<HTMLButtonElement>("medir-plano");
const botonArea = control<HTMLButtonElement>("area-impresion");
const botonQuitarArea = control<HTMLButtonElement>("quitar-area");
const botonMultiple = control<HTMLButtonElement>("seleccion-multiple");
const botonCota = control<HTMLButtonElement>("agregar-cota");
const verCotas = control<HTMLInputElement>("mostrar-cotas");
const guiasPlanta = control<HTMLInputElement>("guias-planta");
const claveGuiasPlanta = "msound:stage-plot:guias-planta";
try { guiasPlanta.checked = localStorage.getItem(claveGuiasPlanta) !== "false"; } catch { /* La preferencia queda en memoria. */ }

function actualizarCotas() {
  const cotas = plano.cotas ?? [];
  verCotas.checked = !plano.ocultarCotas;
  botonCota.disabled = cotas.length >= MAX_COTAS;
  control("panel-cotas").hidden = lienzo.hidden || !cotas.length;
  control("conteo-cotas").textContent = `· ${cotas.length}`;
  control("lista-cotas").replaceChildren(...cotas.map((cota, i) => {
    const fila = document.createElement("li");
    const punto = ([x, y]: Punto2d) => `(${medidaConUnidad(x)}, ${medidaConUnidad(y)})`;
    const quitar = document.createElement("button");
    quitar.type = "button";
    quitar.textContent = "Quitar";
    quitar.setAttribute("aria-label", `Quitar cota ${i + 1}`);
    quitar.addEventListener("click", () => {
      const restantes = cotas.filter((_, indice) => indice !== i);
      if (restantes.length) plano.cotas = restantes;
      else delete plano.cotas;
      actualizarCotas();
      repintar();
      persistir("Cota eliminada.");
      (control("lista-cotas").querySelectorAll("button")[Math.min(i, restantes.length - 1)] ?? botonCota).focus({ preventScroll: true });
    });
    fila.append(`${medidaConUnidad(longitudCota(cota))} · ${punto(cota.a)} a ${punto(cota.b)}`, quitar);
    return fila;
  }));
}

/** En pantallas angostas las herramientas se deslizan de lado: deja a la vista el botón que acaba de aparecer, sin mover la página. */
function mostrarEnLaFila(boton: HTMLElement) {
  const fila = boton.parentElement;
  if (!fila) return;
  const sobra = boton.getBoundingClientRect().right - fila.getBoundingClientRect().right;
  if (sobra > 0) fila.scrollLeft += sobra;
}

function activarCota(activa: boolean) {
  cancelarGestoPlanta();
  poniendoCota = activa;
  inicioCota = undefined;
  cursorCota = undefined;
  botonCota.setAttribute("aria-pressed", String(activa));
  control("cancelar-cota").hidden = !activa;
  if (activa) mostrarEnLaFila(control("cancelar-cota"));
  if (activa) {
    if (midiendo) activarMedicion(false);
    if (definiendoArea) activarArea(false);
    if (modoMultiple) activarSeleccionMultiple(false);
    avisar("Marca el primer punto de la cota. Esc para cancelar.");
  }
  repintar();
}

function marcarCota(punto: Punto2d) {
  if (!inicioCota) {
    inicioCota = punto;
    cursorCota = undefined;
    avisar("Marca el segundo punto de la cota. Esc para cancelar.");
    return;
  }
  const cota = { a: inicioCota, b: punto };
  if (!cotaValida(cota, plano)) {
    avisar("Separa los puntos de la cota al menos 1 cm.", true);
    return;
  }
  if ((plano.cotas?.length ?? 0) >= MAX_COTAS) return;
  (plano.cotas ??= []).push(cota);
  activarCota(false);
  actualizarCotas();
  persistir("Cota guardada · " + medidaConUnidad(longitudCota(cota)) + (plano.ocultarCotas ? ". Las cotas están ocultas: marca «Mostrar e imprimir cotas» para verlas." : "."));
}

botonCota.addEventListener("click", () => activarCota(!poniendoCota));
control("cancelar-cota").addEventListener("click", () => activarCota(false));
verCotas.addEventListener("change", () => {
  if (verCotas.checked) delete plano.ocultarCotas;
  else plano.ocultarCotas = true;
  repintar();
  persistir();
});
guiasPlanta.addEventListener("change", () => {
  try { localStorage.setItem(claveGuiasPlanta, String(guiasPlanta.checked)); } catch { /* La preferencia queda en memoria. */ }
  repintar();
});

function marcoPlanta() {
  const rect = lienzo.getBoundingClientRect();
  const base = vistaPlano(plano, rect.width, rect.height);
  return { rect, base, vista: aplicarCamara(base, rect.width, rect.height, camaraPlanta) };
}

function puntoDeLienzo(evento: MouseEvent, rect: DOMRect): Punto2d {
  return [evento.clientX - rect.left, evento.clientY - rect.top];
}

function puntoDeEscenario(punto: Punto2d, ajustar = false): Punto2d {
  const { x, y } = coordenadasEscenario(marcoPlanta().vista, ...punto);
  // El área de impresión solo cubre la tarima.
  const { x0, x1, y0, y1 } = limitesPlano(definiendoArea ? { ancho: plano.ancho, fondo: plano.fondo } : plano);
  if (ajustar) return [coordenada(x, x1, plano.rejilla, x0), coordenada(y, y1, plano.rejilla, y0)];
  return [Math.max(x0, Math.min(x1, x)), Math.max(y0, Math.min(y1, y))];
}

function rectanguloDeArea() {
  if (gestoPlanta?.tipo !== "area") return plano.areaImpresion;
  const caja = rectanguloEntre(gestoPlanta.a, gestoPlanta.b);
  return { x: caja.x, y: caja.y, ancho: caja.ancho, fondo: caja.alto };
}

function actualizarArea() {
  botonQuitarArea.hidden = !plano.areaImpresion;
  botonArea.setAttribute("aria-pressed", String(definiendoArea));
}

function activarArea(activa: boolean) {
  cancelarGestoPlanta();
  definiendoArea = activa;
  if (activa) {
    if (poniendoCota) activarCota(false);
    if (modoMultiple) activarSeleccionMultiple(false);
    if (midiendo) activarMedicion(false);
    avisar("Arrastra sobre el plano para marcar el área que se imprime. Esc para cancelar.");
  }
  actualizarArea();
  repintar();
}

function activarMedicion(activa: boolean) {
  cancelarGestoPlanta();
  midiendo = activa;
  botonMedir.setAttribute("aria-pressed", String(activa));
  if (activa) {
    if (poniendoCota) activarCota(false);
    if (modoMultiple) activarSeleccionMultiple(false);
    if (definiendoArea) activarArea(false);
    avisar("Marca dos puntos del plano para medir la distancia. Esc para salir.");
  } else medicion = undefined;
  repintar();
}

function activarSeleccionMultiple(activa: boolean) {
  cancelarGestoPlanta();
  modoMultiple = activa;
  if (!activa && marcados.size) {
    marcados.clear();
    mostrarInspector();
  }
  botonMultiple.setAttribute("aria-pressed", String(activa));
  if (activa) {
    if (poniendoCota) activarCota(false);
    if (midiendo) activarMedicion(false);
    if (definiendoArea) activarArea(false);
    if (!marcados.size && idSeleccionado) aplicarSeleccion(new Set([idSeleccionado]));
  }
  control("ayuda-plano").textContent = activa
    ? "Toca equipos o arrastra un rectángulo para marcarlos. Arrastra un equipo marcado para mover la selección."
    : "Rueda o pellizca para acercar. Arrastra el fondo para desplazar la vista. Usa Mayús + clic, Mayús + arrastre o el botón Seleccionar varios. Un punto unido a un símbolo marca su posición real.";
  actualizarAccionesSeleccion();
  repintar();
}

botonMultiple.addEventListener("click", () => activarSeleccionMultiple(!modoMultiple));
botonMedir.addEventListener("click", () => {
  if (lienzo.hidden) control("vista-planta").click();
  activarMedicion(!midiendo);
});
botonArea.addEventListener("click", () => {
  if (lienzo.hidden) control("vista-planta").click();
  activarArea(!definiendoArea);
});
botonQuitarArea.addEventListener("click", () => {
  activarArea(false);
  delete plano.areaImpresion;
  actualizarArea();
  repintar();
  persistir("Se quitó el área de impresión. Se imprime todo el escenario.");
});

type InicioGesto = { puntero: number; inicio: Punto2d; ultimo: Punto2d; movido: boolean };
type GestoPlanta = InicioGesto & (
  | { tipo: "area"; a: Punto2d; b: Punto2d }
  | { tipo: "medir" }
  | { tipo: "cota" }
  | { tipo: "fondo"; camara: typeof camaraPlanta }
  | { tipo: "seleccion"; equipo?: Elemento }
  | { tipo: "giro"; equipo: Elemento; antes: Postura[]; anguloInicial: number; giroInicial: number }
  | { tipo: "previa"; ancla: { x: number; y: number } }
  | { tipo: "equipo"; equipo: Elemento; antes: Postura[]; ids: ReadonlySet<string>; ancla: { x: number; y: number }; alternar: boolean }
);

let gestoPlanta: GestoPlanta | undefined;
const puntosTactiles = new Map<number, Punto2d>();
let multitactil = false;
let pellizco: { dedos: [number, number]; centro: Punto2d; distancia: number; camara: typeof camaraPlanta } | undefined;
let framePlanta = 0;

function repintarGesto() {
  if (framePlanta) return;
  framePlanta = requestAnimationFrame(() => {
    framePlanta = 0;
    repintar();
  });
}

function actualizarZoomPlanta() {
  control<HTMLButtonElement>("acercar-plano").disabled = !lienzo.hidden && camaraPlanta.zoom >= zoomMaximo;
  control<HTMLButtonElement>("alejar-plano").disabled = !lienzo.hidden && camaraPlanta.zoom <= zoomMinimo;
}

function zoomDePlanta(factor: number, punto?: Punto2d) {
  if (gestoPlanta || multitactil) return;
  const { base, rect } = marcoPlanta();
  const ancla = punto ?? [rect.width / 2, rect.height / 2];
  camaraPlanta = acercarCamara(base, rect.width, rect.height, camaraPlanta, ancla, ancla, factor);
  actualizarZoomPlanta();
  repintarGesto();
}

function cancelarGestoPlanta() {
  const gesto = gestoPlanta;
  gestoPlanta = undefined;
  pellizco = undefined;
  if (!gesto) return;
  if (gesto.tipo === "previa") { moverPrevia(0, 0); anclaPrevia = undefined; }
  if (gesto.tipo === "equipo" || gesto.tipo === "giro") {
    restaurarPosturas(plano, gesto.antes);
    const elemento = elementoActual();
    if (elemento) mostrarPosicion(elemento);
    mostrarGiro(elemento);
  }
  lienzo.style.cursor = "";
  repintar();
}

function coincidenPosturas(antes: Postura[]) {
  return antes.every(postura => {
    const equipo = plano.elementos.find(e => e.id === postura.id);
    return equipo && equipo.x === postura.x && equipo.y === postura.y && equipo.z === postura.z && equipo.giro === postura.giro;
  });
}

function cambiarPosicionSeleccion(gesto: Extract<GestoPlanta, { tipo: "equipo" }>, vista: ReturnType<typeof vistaPlano>) {
  const destino = coordenadasEscenario(vista, ...gesto.ultimo);
  restaurarPosturas(plano, gesto.antes);
  const { equipo, ancla } = gesto;
  const dx = destino.x - ancla.x, dy = destino.y - ancla.y;
  const { x0, x1, y0, y1 } = limitesPlano(plano);
  const delta: Punto2d = [
    Math.abs(dx) < 1e-9 ? 0 : coordenada(equipo.x + dx, x1, plano.rejilla, x0) - equipo.x,
    Math.abs(dy) < 1e-9 ? 0 : coordenada(equipo.y + dy, y1, plano.rejilla, y0) - equipo.y,
  ];
  restaurarPosturas(plano, moverSeleccion(plano, gesto.ids, delta));
  const elemento = elementoActual();
  if (elemento) mostrarPosicion(elemento);
  repintarGesto();
}

lienzo.addEventListener("wheel", evento => {
  evento.preventDefault();
  const rect = lienzo.getBoundingClientRect();
  zoomDePlanta(factorDeRueda(evento.deltaY, evento.deltaMode, rect.height), puntoDeLienzo(evento, rect));
}, { passive: false });

lienzo.addEventListener("pointerdown", evento => {
  if (evento.button !== 0) return;
  const { rect, vista, base } = marcoPlanta();
  const inicio = puntoDeLienzo(evento, rect);
  if (evento.pointerType === "touch") {
    puntosTactiles.set(evento.pointerId, inicio);
    lienzo.setPointerCapture(evento.pointerId);
    if (puntosTactiles.size >= 2 && !pellizco) {
      cancelarGestoPlanta();
      multitactil = true;
      const [[primero, a], [segundo, b]] = [...puntosTactiles];
      pellizco = { ...centroYDistancia(a, b), dedos: [primero, segundo], camara: limitarCamara(base, rect.width, rect.height, camaraPlanta) };
    }
  }
  if (!evento.isPrimary || gestoPlanta || multitactil) return;
  evento.preventDefault();
  lienzo.focus({ preventScroll: true });
  lienzo.setPointerCapture(evento.pointerId);
  const gesto: InicioGesto = { puntero: evento.pointerId, inicio, ultimo: inicio, movido: false };
  if (definiendoArea) {
    const punto = puntoDeEscenario(inicio, true);
    gestoPlanta = { ...gesto, tipo: "area", a: punto, b: punto };
    repintarGesto();
    return;
  }
  if (midiendo || poniendoCota) {
    gestoPlanta = { ...gesto, tipo: poniendoCota ? "cota" : "medir" };
    return;
  }
  const seleccionado = elementoActual();
  const equipo = elementoEnPunto(planoEnPantalla(), vista, ...inicio, idSeleccionado, visor.fotos);
  if (equipo && esPrevia(equipo.id)) {
    gestoPlanta = { ...gesto, tipo: "previa", ancla: coordenadasEscenario(vista, ...inicio) };
    lienzo.style.cursor = "grabbing";
    return;
  }
  if (seleccionado && !marcados.size && !modoMultiple && !evento.shiftKey) {
    const m = manijaGiro(vista, seleccionado);
    // Sobre el símbolo de otro equipo, la manija solo gana dentro de su círculo dibujado (7 px):
    // así agarrar al vecino no gira el seleccionado. En un espacio libre conserva el margen de 11 px.
    const alcance = equipo && equipo.id !== seleccionado.id ? 8 : 11;
    if (Math.hypot(inicio[0] - m.x, inicio[1] - m.y) <= alcance) {
      gestoPlanta = { ...gesto, tipo: "giro", equipo: seleccionado, antes: capturarPosturas(plano, seleccionado),
        giroInicial: seleccionado.giro, anguloInicial: Math.atan2(m.cy - inicio[1], inicio[0] - m.cx) };
      lienzo.style.cursor = "grabbing";
      return;
    }
  }
  const ids = idsSeleccionados();
  const dentroDeSeleccion = equipo && bloqueDeSeleccion(plano, ids).some(e => e.id === equipo.id);
  if (evento.shiftKey || (modoMultiple && !dentroDeSeleccion)) {
    gestoPlanta = { ...gesto, tipo: "seleccion", equipo };
    lienzo.style.cursor = "crosshair";
  } else if (equipo) {
    const elegidos = dentroDeSeleccion ? ids : new Set([equipo.id]);
    const antes = bloqueDeSeleccion(plano, elegidos).map(({ id, x, y, z, giro }) => ({ id, x, y, z, giro }));
    gestoPlanta = { ...gesto, tipo: "equipo", equipo, antes, ids: elegidos, ancla: coordenadasEscenario(vista, ...inicio), alternar: modoMultiple };
    lienzo.style.cursor = "grabbing";
  } else {
    gestoPlanta = { ...gesto, tipo: "fondo", camara: limitarCamara(base, rect.width, rect.height, camaraPlanta) };
    lienzo.style.cursor = "grabbing";
  }
});

function avanzarGesto(gesto: GestoPlanta, punto: Punto2d, marco: ReturnType<typeof marcoPlanta>) {
  const [dx, dy] = [punto[0] - gesto.inicio[0], punto[1] - gesto.inicio[1]];
  if (!gesto.movido && Math.hypot(dx, dy) < 4) return;
  if (gesto.movido && punto[0] === gesto.ultimo[0] && punto[1] === gesto.ultimo[1]) return;
  gesto.movido = true;
  gesto.ultimo = punto;
  switch (gesto.tipo) {
    case "fondo":
      camaraPlanta = limitarCamara(marco.base, marco.rect.width, marco.rect.height,
        { ...gesto.camara, dx: gesto.camara.dx + dx, dy: gesto.camara.dy + dy });
      break;
    case "area":
      gesto.b = puntoDeEscenario(punto, true);
      break;
    case "giro": {
      restaurarPosturas(plano, gesto.antes);
      const m = manijaGiro(marco.vista, gesto.equipo);
      if (Math.hypot(punto[0] - m.cx, punto[1] - m.cy) < 3) {
        mostrarGiro(gesto.equipo);
        mostrarPosicion(gesto.equipo);
        break;
      }
      const angulo = Math.atan2(m.cy - punto[1], punto[0] - m.cx);
      girarA(vuelta(Math.round(gesto.giroInicial + (angulo - gesto.anguloInicial) * 180 / Math.PI)), false);
      return;
    }
    case "equipo":
      cambiarPosicionSeleccion(gesto, marco.vista);
      return;
    case "previa": {
      const destino = coordenadasEscenario(marco.vista, ...punto);
      moverPrevia(destino.x - gesto.ancla.x, destino.y - gesto.ancla.y);
      return;
    }
    case "medir":
    case "cota":
    case "seleccion":
      break;
  }
  repintarGesto();
}

lienzo.addEventListener("pointermove", evento => {
  const marco = marcoPlanta();
  const punto = puntoDeLienzo(evento, marco.rect);
  if (puntosTactiles.has(evento.pointerId)) puntosTactiles.set(evento.pointerId, punto);
  if (multitactil) {
    if (!pellizco || !pellizco.dedos.includes(evento.pointerId)) return;
    const [a, b] = pellizco.dedos.map(id => puntosTactiles.get(id)!);
    const actual = centroYDistancia(a, b);
    if (pellizco.distancia < 1) {
      pellizco = { ...pellizco, ...actual };
      return;
    }
    camaraPlanta = acercarCamara(marco.base, marco.rect.width, marco.rect.height, pellizco.camara,
      pellizco.centro, actual.centro, actual.distancia / pellizco.distancia);
    actualizarZoomPlanta();
    repintarGesto();
    return;
  }
  if (gestoPlanta?.puntero === evento.pointerId) avanzarGesto(gestoPlanta, punto, marco);
  else if (!gestoPlanta) {
    lienzo.style.cursor = midiendo || definiendoArea || poniendoCota || modoMultiple || evento.shiftKey ? "crosshair" : "grab";
    if (poniendoCota && inicioCota && evento.pointerType !== "touch") {
      cursorCota = puntoDeEscenario(punto, true);
      repintarGesto();
    }
  }
});

function finalizarGesto(evento: PointerEvent, cancelar = false) {
  puntosTactiles.delete(evento.pointerId);
  if (multitactil && evento.pointerType === "touch") {
    if (pellizco?.dedos.includes(evento.pointerId)) pellizco = undefined;
    if (!puntosTactiles.size) multitactil = false;
    return;
  }
  const gesto = gestoPlanta;
  if (gesto?.puntero !== evento.pointerId) return;
  if (cancelar) { cancelarGestoPlanta(); return; }
  const marco = marcoPlanta();
  avanzarGesto(gesto, puntoDeLienzo(evento, marco.rect), marco);
  const area = gesto.tipo === "area" ? rectanguloDeArea() : undefined;
  gestoPlanta = undefined;
  lienzo.style.cursor = "";
  switch (gesto.tipo) {
    case "area":
      if (area && areaValida(area, plano)) {
        plano.areaImpresion = area;
        activarArea(false);
        persistir("Área de impresión guardada · " + medidaConUnidad(area.ancho) + " × " + medidaConUnidad(area.fondo) + ".");
      } else avisar("El área debe medir al menos " + AREA_MINIMA + " m por lado. Vuelve a arrastrar.", true);
      break;
    case "medir":
      if (!gesto.movido) {
        const marca = puntoDeEscenario(gesto.inicio);
        if (!medicion || medicion.b) medicion = { a: marca };
        else {
          medicion = { a: medicion.a, b: marca };
          avisar("Distancia: " + medidaConUnidad(distanciaEntre(medicion.a, marca)) + ".");
        }
      }
      break;
    case "cota":
      if (!gesto.movido) marcarCota(puntoDeEscenario(gesto.inicio, true));
      break;
    case "seleccion":
      if (gesto.movido) {
        const ids = elementosEnRectangulo(planoVisible(plano), marco.vista, rectanguloEntre(gesto.inicio, gesto.ultimo));
        if (ids.length) aplicarSeleccion(new Set([...idsSeleccionados(), ...ids]));
      } else if (gesto.equipo) alternarSeleccion(gesto.equipo);
      break;
    case "equipo":
      if (!gesto.movido && gesto.alternar) alternarSeleccion(gesto.equipo);
      else if (!gesto.movido || gesto.ids !== marcados) seleccionar(gesto.equipo.id);
      if (!coincidenPosturas(gesto.antes)) persistir(acomodarTrasMover(gesto.antes.map(postura => postura.id)));
      break;
    case "previa":
      anclaPrevia = undefined;
      break;
    case "giro":
      if (!coincidenPosturas(gesto.antes)) persistir();
      break;
    case "fondo":
      if (!gesto.movido) seleccionar();
      break;
  }
  repintarGesto();
}

lienzo.addEventListener("pointerup", evento => finalizarGesto(evento));
lienzo.addEventListener("pointercancel", evento => finalizarGesto(evento, true));
lienzo.addEventListener("lostpointercapture", evento => {
  if (lienzo.hasPointerCapture(evento.pointerId)) return;
  // Edge puede entregar la pérdida de captura anterior al comenzar el siguiente arrastre con el mismo puntero.
  if (evento.buttons && (gestoPlanta?.puntero === evento.pointerId || puntosTactiles.has(evento.pointerId))) {
    const { rect } = marcoPlanta();
    const [x, y] = puntoDeLienzo(evento, rect);
    if (x >= 0 && y >= 0 && x < rect.width && y < rect.height) {
      lienzo.setPointerCapture(evento.pointerId);
      if (lienzo.hasPointerCapture(evento.pointerId)) return;
    }
  }
  finalizarGesto(evento, true);
});
for (const tipo of ["pointerup", "pointercancel"] as const) {
  document.addEventListener(tipo, evento => {
    if (evento.target !== lienzo) finalizarGesto(evento, true);
  }, true);
}
lienzo.addEventListener("keydown", evento => {
  if (evento.key === "Escape") {
    if (gestoPlanta || pellizco) cancelarGestoPlanta();
    else if (definiendoArea) activarArea(false);
    else if (midiendo) activarMedicion(false);
    else if (poniendoCota) activarCota(false);
    else {
      aplicarSeleccion(new Set());
      if (modoMultiple) activarSeleccionMultiple(false);
    }
    return;
  }
  const ejes: Record<string, Punto2d> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowDown: [0, -1], ArrowUp: [0, 1] };
  const direccion = ejes[evento.key];
  if (!elementoActual() || !direccion || gestoPlanta || multitactil || midiendo || poniendoCota || definiendoArea) return;
  evento.preventDefault();
  const paso = evento.shiftKey ? 1 : (plano.rejilla ? PASO_REJILLA : 0.05);
  const cambios = moverSeleccion(plano, idsSeleccionados(), [direccion[0] * paso, direccion[1] * paso]);
  if (!cambios.length) return;
  restaurarPosturas(plano, cambios);
  const mensaje = acomodarTrasMover(cambios.map(cambio => cambio.id));
  mostrarPosicion(elementoActual()!);
  repintar();
  persistir(mensaje);
});

function nombreArchivo() {
  const limpio = plano.nombre.trim().replace(/[<>:"/\\|?*\x00-\x1f]/g, "-").replace(/[. ]+$/, "");
  return recortarTexto(limpio, 100) || "stage-plot";
}

function descargar(contenido: Blob, nombre: string) {
  const url = URL.createObjectURL(contenido);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function lienzoExportado(montaje3d = false, incluirCreditos = false, vista3d: Vista3d = visor.vista) {
  return conNumerosDelDocumento(() => lienzoExportadoSinFormato(montaje3d, incluirCreditos, vista3d));
}
function lienzoExportadoSinFormato(montaje3d = false, incluirCreditos = false, vista3d: Vista3d = visor.vista) {
  const creditos = incluirCreditos && montaje3d && visor.fotos ? fotosDelMontaje(false, null) : [];
  const textoCapas = plano.capas ? `${doc("capasVisibles")} · ${plano.capas.map(grupo => traducirNombre(gruposEquipo[grupo])).join(" · ") || doc("ninguna")}` : "";
  const altoCapas = textoCapas ? 26 : 0;
  const altoCreditos = creditos.length ? 34 + Math.ceil(creditos.length / 2) * 15 : 0;
  const visible = planoVisible(plano);
  const imagen = document.createElement("canvas");
  imagen.width = 2400;
  imagen.height = 1440 + (altoCapas + altoCreditos) * 2;
  const ctx = imagen.getContext("2d");
  if (!ctx) throw new Error("El navegador no pudo preparar la imagen del plano.");
  ctx.scale(2, 2);
  const ancho = imagen.width / 2, alto = 720;
  if (montaje3d) dibujar3d(ctx, vista3d.modo === "frente" ? sinLoQueTapaDeFrente(visible) : visible, vista3d, { ancho, alto, etiquetas: visor.etiquetas, soloPrincipales: !visor.todosLosNombres, guias: visor.guias, haces: visor.haces, gente: visor.gente,
    fotos: visor.fotos, titulo: plano.nombre.trim() || doc("tituloPlano") });
  else dibujarPlano(ctx, recortarPlano(visible), ancho, alto, undefined, true, visor.fotos, undefined, undefined, undefined, undefined, paresEncimados(revisarPlano(plano)));
  if (altoCapas || altoCreditos) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, alto, ancho, imagen.height / 2 - alto);
    ctx.textAlign = "left";
    ctx.fillStyle = "#14273a";
    ctx.font = "700 12px Inter, 'Segoe UI', sans-serif";
    if (textoCapas) ctx.fillText(textoCapas, 38, alto + 17, ancho - 76);
    if (creditos.length) {
      ctx.fillText(doc("creditosFotosPie"), 38, alto + altoCapas + 15);
      ctx.font = "10px Inter, 'Segoe UI', sans-serif";
      for (const [i, foto] of creditos.entries()) {
        ctx.fillText(`${foto.titulo} · ${foto.autor} · ${foto.licencia}`, 38 + (i % 2) * (ancho / 2 - 10), alto + altoCapas + 32 + Math.floor(i / 2) * 15, ancho / 2 - 45);
      }
    }
  }
  return imagen;
}

const nube = conectarNube({
  contenido: () => plano,
  nombre: () => plano.nombre.trim() || nombreArchivo(),
  abrir: (texto, mensaje) => reemplazar(leerPlano(texto), mensaje, true),
  avisar,
});
// Un borrador ilegible o ausente no puede seguir atado a un plano de la cuenta.
if (!inicio.borrador) nube.olvidar();

// Todas las pestañas comparten un borrador. Si otra lo cambia, esta lo dice antes de pisarlo.
window.addEventListener("storage", evento => {
  if (evento.key !== CLAVE_PLANO || !evento.newValue || evento.newValue === JSON.stringify(plano)) return;
  cambioEnOtraPestana = true;
  avisar("Este plano cambió en otra pestaña. Recarga esta página para ver esa versión; si sigues editando aquí, tus cambios reemplazarán los de la otra pestaña.", true);
});
// El vínculo con la cuenta se suelta solo si el plano de verdad se reemplazó.
control("nuevo-plano").addEventListener("click", () => { if (reemplazar(planoNuevo(), "Plano nuevo listo para editar.")) nube.olvidar(); });
control("ejemplo-plano").addEventListener("click", () => { if (reemplazar(planoDemostracion3d(), "Ejemplo de banda cargado.")) nube.olvidar(); });
control("abrir-plano").addEventListener("click", () => archivo.click());
control("guardar-plano").addEventListener("click", () => {
  const contenido = JSON.stringify(plano, null, 2);
  descargar(new Blob([contenido], { type: "application/json;charset=utf-8" }), `${nombreArchivo()}.msound-stage.json`);
  respaldo = JSON.stringify(plano);
  avisar("Descarga del plano editable iniciada.");
});
const atajos = control<HTMLDialogElement>("dialogo-atajos");
control("abrir-atajos").addEventListener("click", () => atajos.showModal());
atajos.addEventListener("keydown", evento => evento.stopPropagation());
control("ir-entrega").addEventListener("click", irAEntrega);
archivo.addEventListener("change", async () => {
  const elegido = archivo.files?.[0];
  archivo.value = "";
  if (!elegido) return;
  try {
    if (elegido.size > 5 * 1024 * 1024) throw new Error("El plano supera el tamaño máximo de 5 MB.");
    const leido = leerPlano(await elegido.text());
    if (reemplazar(leido, "Plano abierto.", true)) nube.olvidar();
  } catch (error) {
    avisar(error instanceof Error ? error.message : "No se pudo abrir el plano.", true);
  }
});
const CLAVE_IDIOMA = "msound:stage-plot:idioma";
const idiomaDocumento = control<HTMLSelectElement>("idioma-documento");
try {
  if (localStorage.getItem(CLAVE_IDIOMA) === "en") idiomaDocumento.value = "en";
} catch { /* Sin almacenamiento local el documento sale en español. */ }
usarIdioma(idiomaDocumento.value === "en" ? "en" : "es");
idiomaDocumento.addEventListener("change", () => {
  const idioma: Idioma = idiomaDocumento.value === "en" ? "en" : "es";
  usarIdioma(idioma);
  actualizarInventario();
  mostrarCreditos();
  try { localStorage.setItem(CLAVE_IDIOMA, idioma); } catch { /* La preferencia solo vale en esta sesión. */ }
});
const modoExportar = control<HTMLSelectElement>("modo-exportar");
const notasExportar: Record<string, string> = {
  vista: "Plano desde arriba, canales, monitores y corriente. Para imprimir.",
  detalle: "Lo del PDF corto, vistas 3D y de cerca por grupo.",
  hoja: "Planta con letras y todas las listas.",
};
function mostrarNotaExportar() { control("nota-exportar").textContent = notasExportar[modoExportar.value] ?? ""; }
modoExportar.addEventListener("change", mostrarNotaExportar);
mostrarNotaExportar();
const vistaFrente: Vista3d = { ...vistaInicial, modo: "frente" };
// La misma acción de impresión acompaña la vista previa y vuelve al panel al cerrarla.
const imprimir = control<HTMLButtonElement>("imprimir-plano");
function llevarImpresion(dialogo: HTMLDialogElement, salida: string, nombre: string) {
  control(salida).append(imprimir);
  imprimir.textContent = "Imprimir " + nombre + " / PDF";
  dialogo.addEventListener("close", () => {
    if (!dialogo.contains(imprimir)) return;
    imprimir.disabled = false;
    imprimir.textContent = "Imprimir / PDF";
    control("exportar-png").before(imprimir);
  }, { once: true });
}
const dialogoHoja = control<HTMLDialogElement>("dialogo-hoja");
const camposHoja = {
  fecha: control<HTMLInputElement>("hoja-fecha"), revision: control<HTMLInputElement>("hoja-revision"),
  contacto: control<HTMLInputElement>("hoja-contacto"), papel: control<HTMLSelectElement>("hoja-papel"),
  orientacion: control<HTMLSelectElement>("hoja-orientacion"), escala: control<HTMLSelectElement>("hoja-escala"),
};
const montajeHoja = control<HTMLInputElement>("hoja-montaje");
const paginaEstilo = document.createElement("style");
document.head.append(paginaEstilo);
let imprimirDesdeHoja = false;

function sincronizarHoja() {
  const h = plano.hoja ?? {};
  montajeHoja.value = plano.nombre;
  camposHoja.fecha.value = h.fecha ?? "";
  camposHoja.revision.value = h.revision ?? "";
  camposHoja.contacto.value = h.contacto ?? "";
  camposHoja.papel.value = h.papel ?? "a4";
  const { orientacion } = distribuirHoja(recortarPlano(planoVisible(plano)));
  camposHoja.orientacion.options[0].textContent = "Auto · " + orientacion;
  camposHoja.orientacion.value = h.orientacion ?? "";
  camposHoja.escala.value = h.escala ?? "ajustada";
  if (dialogoHoja.open) actualizarPrevia();
}

function actualizarPrevia() {
  const aviso = control("aviso-hoja"), paginas = control("paginas-hoja");
  try {
    paginas.replaceChildren(...laminasPlanta(plano, visor.fotos, paresEncimados(revisarPlano(plano))));
    aviso.textContent = "";
    imprimir.disabled = false;
  } catch (error) {
    aviso.textContent = error instanceof Error ? error.message : "No se pudo preparar la hoja.";
    paginas.replaceChildren();
    imprimir.disabled = true;
  }
}

function abrirHoja() {
  sincronizarHoja();
  if (!dialogoHoja.open) { llevarImpresion(dialogoHoja, "salida-hoja", "planta"); dialogoHoja.showModal(); }
  actualizarPrevia();
}

const dialogoCliente = control<HTMLDialogElement>("dialogo-cliente");
const opcionA = control<HTMLSelectElement>("cliente-a"), opcionB = control<HTMLSelectElement>("cliente-b");
const camarasCliente = [...document.querySelectorAll<HTMLInputElement>("[data-camara-cliente]")];
let laminasCliente: HTMLCanvasElement[] = [];
let turnoCliente = 0;

function opcionesCliente(): [Opcion, ...Opcion[]] {
  const abrir = (id: string): Opcion => {
    const version = versiones.find(v => v.id === id);
    return version ? { plano: leerPlano(version.contenido), version } : { plano };
  };
  return opcionB.value === "" ? [abrir(opcionA.value)] : [abrir(opcionA.value), abrir(opcionB.value)];
}
/** Dibuja una página por vez para que la ventana responda; un cambio nuevo cancela lo que faltaba. */
async function actualizarCliente() {
  const turno = ++turnoCliente, aviso = control("aviso-cliente"), paginas = control("paginas-cliente");
  const botones = ["imprimir-plano", "png-cliente"].map(id => control<HTMLButtonElement>(id));
  for (const boton of botones) boton.disabled = true;
  laminasCliente = [];
  paginas.replaceChildren();
  const claves = clavesCamara.filter(clave => camarasCliente.some(c => c.checked && c.dataset.camaraCliente === clave));
  if (!claves.length) { control("origen-camaras").textContent = ""; aviso.textContent = "Elige al menos una cámara."; return; }
  try {
    const opciones = opcionesCliente(), listas: HTMLCanvasElement[] = [];
    aviso.textContent = "Preparando los músicos…";
    await pedirMusicos(true, opciones.map(o => o.plano));
    if (turno !== turnoCliente || !dialogoCliente.open) return;
    const dueno = (clave: ClaveCamara) => opciones.findIndex(o => o.plano.camaras?.[clave]);
    control("origen-camaras").textContent = claves.map(clave => {
      const i = dueno(clave);
      return `${nombresCamara[clave]}: ${i < 0 ? "vista sugerida" : opciones.length > 1 ? `guardada en la opción ${"AB"[i]}` : "guardada"}.`;
    }).join(" ") + (opciones.length > 1 ? " Las dos opciones usan la misma cámara." : "");
    for (const [i, clave] of claves.entries()) {
      aviso.textContent = `Preparando ${i + 1} de ${claves.length}…`;
      await new Promise(listo => setTimeout(listo, 30));
      if (turno !== turnoCliente || !dialogoCliente.open) return;
      const lamina = laminaCliente(opciones, clave, visor.haces, plano.hoja?.papel);
      lamina.setAttribute("role", "img");
      lamina.setAttribute("aria-label", `Cámara ${nombresCamara[clave]}`);
      listas.push(lamina);
      paginas.append(lamina);
    }
    laminasCliente = listas;
    aviso.textContent = "";
    for (const boton of botones) boton.disabled = false;
  } catch (error) {
    if (turno === turnoCliente) aviso.textContent = error instanceof Error ? error.message : "No se pudo preparar la presentación.";
  }
}
function imprimirCliente(impresion: HTMLElement) {
  paginaEstilo.textContent = `@page cliente { size: ${plano.hoja?.papel === "carta" ? "letter" : "A4"} ${orientacionPresentacion(opcionB.value === "" ? 1 : 2)}; margin: 10mm; }`;
  impresion.replaceChildren(...laminasCliente.map(lamina => {
    const copia = document.createElement("canvas"), pagina = document.createElement("section");
    copia.width = lamina.width; copia.height = lamina.height;
    copia.getContext("2d")?.drawImage(lamina, 0, 0);
    copia.setAttribute("role", "img");
    copia.setAttribute("aria-label", lamina.getAttribute("aria-label") ?? "");
    pagina.className = "pagina-cliente";
    pagina.append(copia);
    return pagina;
  }));
  if (!laminasCliente.length) impresion.textContent = "La presentación todavía se está preparando. Espera a ver las imágenes y vuelve a imprimir.";
}
control("abrir-cliente").addEventListener("click", () => {
  const antes = [opcionA.value, opcionB.value];
  const listar = (campo: HTMLSelectElement, primera: HTMLOptionElement) => campo.replaceChildren(primera, ...versiones.map(v => new Option(`Rev. ${v.numero} · ${v.nombre}`, v.id)));
  listar(opcionA, new Option("Plano actual", "actual"));
  listar(opcionB, new Option("Sin comparar", ""));
  for (const [i, campo] of [opcionA, opcionB].entries()) if ([...campo.options].some(o => o.value === antes[i])) campo.value = antes[i];
  if (!dialogoCliente.open) { llevarImpresion(dialogoCliente, "salida-cliente", "presentación"); dialogoCliente.showModal(); }
  void actualizarCliente();
});
for (const campo of [opcionA, opcionB, ...camarasCliente]) campo.addEventListener("change", () => void actualizarCliente());
control("cerrar-cliente").addEventListener("click", () => dialogoCliente.close());
dialogoCliente.addEventListener("close", () => { turnoCliente++; laminasCliente = []; control("paginas-cliente").replaceChildren(); });
dialogoCliente.addEventListener("keydown", evento => evento.stopPropagation());
control("opciones-cliente").addEventListener("submit", evento => evento.preventDefault());
control("png-cliente").addEventListener("click", () => juntarLaminas(laminasCliente).toBlob(imagen => {
  if (!imagen) { control("aviso-cliente").textContent = "No se pudo exportar la presentación."; return; }
  descargar(imagen, `${nombreArchivo()}-cliente.png`);
  avisar("Descarga de la presentación iniciada.");
}, "image/png"));

const dialogoGuia = control<HTMLDialogElement>("dialogo-guia"), versionGuia = control<HTMLSelectElement>("version-guia");
function opcionGuia(): Opcion {
  const version = versiones.find(v => v.id === versionGuia.value);
  return version ? { plano: leerPlano(version.contenido), version } : reconocerVersion(plano, versiones);
}
function actualizarGuia() {
  const paginas = control("paginas-guia"), aviso = control("aviso-guia"), botones = ["imprimir-plano", "csv-guia"].map(id => control<HTMLButtonElement>(id));
  try {
    const opcion = opcionGuia();
    paginas.replaceChildren(...construirGuia(opcion, revisionAnterior(opcion.version, versiones)).paginas);
    control("estado-guia").textContent = opcion.version ? `Sale como revisión ${opcion.version.numero}.`
      : "Este plano todavía no es una versión guardada. Guárdalo en «Versiones del plano» para que la guía lleve número de revisión.";
    aviso.textContent = "";
    for (const boton of botones) boton.disabled = false;
  } catch (error) {
    paginas.replaceChildren();
    aviso.textContent = error instanceof Error ? error.message : "No se pudo preparar la guía.";
    for (const boton of botones) boton.disabled = true;
  }
}
function imprimirGuia(impresion: HTMLElement) {
  const opcion = opcionGuia(), papel = plano.hoja?.papel === "carta" ? "letter" : "A4";
  const { paginas, orientacionPlanta, pie } = construirGuia(opcion, revisionAnterior(opcion.version, versiones));
  // El pie va dentro de una regla de estilo: las comillas y los saltos se escriben como código.
  const texto = pie.replace(/["\\\n\r<]/g, letra => `\\${letra.charCodeAt(0).toString(16)} `);
  const pies = `@bottom-left { content: "${texto}"; font: 8pt Arial, sans-serif; } @bottom-right { content: "${doc("pagina")} " counter(page) " / " counter(pages); font: 8pt Arial, sans-serif; }`;
  paginaEstilo.textContent = `@page guia-planta { size: ${papel} ${orientacionPlanta}; margin: 10mm; ${pies} }
    @page guia-elevacion { size: ${papel} landscape; margin: 10mm; ${pies} }
    @page guia-lista { size: ${papel} portrait; margin: 10mm 10mm 14mm; ${pies} }`;
  impresion.replaceChildren(...paginas);
}
control("abrir-guia").addEventListener("click", () => {
  // Siempre abre con el plano actual, para no imprimir por descuido una revisión vieja.
  versionGuia.replaceChildren(new Option("Plano actual", "actual"), ...versiones.map(v => new Option(`Rev. ${v.numero} · ${v.nombre}`, v.id)));
  if (!dialogoGuia.open) { llevarImpresion(dialogoGuia, "salida-guia", "guía"); dialogoGuia.showModal(); }
  actualizarGuia();
});
versionGuia.addEventListener("change", actualizarGuia);
control("cerrar-guia").addEventListener("click", () => dialogoGuia.close());
dialogoGuia.addEventListener("close", () => control("paginas-guia").replaceChildren());
dialogoGuia.addEventListener("keydown", evento => evento.stopPropagation());
control("opciones-guia").addEventListener("submit", evento => evento.preventDefault());
control("csv-guia").addEventListener("click", () => {
  const opcion = opcionGuia(), revision = opcion.version ? `rev-${opcion.version.numero}` : "sin-version";
  const csv = cargueCsv(listaDeCargue(opcion.plano), opcion.plano.nombre.trim() || doc("montaje"), identificarGuia(opcion));
  descargar(new Blob([csv], { type: "text/csv;charset=utf-8" }), `${nombreArchivo()}-cargue-${revision}.csv`);
  avisar("Descarga de la lista de cargue iniciada.");
});

// Editor del rider propio. Se guarda mientras se escribe, como las salidas y los canales.
const dialogoRider = control<HTMLDialogElement>("dialogo-rider"), nombreRider = control<HTMLInputElement>("nombre-rider");
const vaciosRider = control<HTMLInputElement>("canales-vacios-rider"), baseRider = control<HTMLSelectElement>("base-rider");
for (const lista of Object.keys(listasBackline).filter(esRiderBackline)) baseRider.add(new Option(`Copia de ${listasBackline[lista].nombre}`, lista));

function estadoRider(texto: string, error = false) {
  control("estado-rider").textContent = texto;
  control("estado-rider").classList.toggle("error", error);
}

/** Lleva al plano lo escrito. Las filas sin nombre todavía no cuentan. */
function guardarRider() {
  const equipos = [...control("secciones-rider").querySelectorAll<HTMLElement>(".rider-fila")].flatMap((fila): EquipoRider[] => {
    const campo = <T extends HTMLElement>(clave: string) => fila.querySelector<T>(`[data-campo="${clave}"]`)!;
    const texto = campo<HTMLInputElement>("nombre").value.trim(), cantidad = campo<HTMLInputElement>("cantidad");
    if (!texto) return [];
    const notasFila = campo<HTMLInputElement>("notas").value.trim();
    return [{
      nombre: texto, seccion: fila.dataset.seccion as SeccionRider, tipo: campo<HTMLSelectElement>("tipo").value as Tipo,
      cantidad: Math.max(1, Math.min(MAX_CANTIDAD_RIDER, Math.round(cantidad.valueAsNumber) || 1)),
      ...(campo<HTMLInputElement>("reserva").checked ? { reserva: true } : {}), ...(notasFila ? { notas: notasFila } : {}),
    }];
  });
  if (equipos.length || nombreRider.value.trim()) plano.riderPropio = { nombre: nombreRider.value.trim(), equipos };
  else delete plano.riderPropio;
  // El rider propio reemplaza a la lista incorporada de la que salió.
  delete plano.rider;
  filtroBackline.value = "";
  filtroGrupo.disabled = false;
  filtrarBiblioteca();
  sincronizarCategorias();
  actualizarInventario();
  persistir("Rider guardado en el plano.");
  estadoRider(`Guardado en el plano: ${equipos.length === 1 ? "1 equipo" : `${equipos.length} equipos`}.`);
}

function filaDeRider(seccion: SeccionRider, equipo?: EquipoRider) {
  const fila = document.createElement("div");
  fila.className = "rider-fila";
  fila.dataset.seccion = seccion;
  const entrada = (clave: string, etiqueta: string, valor: string, maximo: number) => {
    const campo = document.createElement("input");
    campo.dataset.campo = clave;
    campo.value = valor;
    campo.maxLength = maximo;
    campo.placeholder = etiqueta;
    campo.setAttribute("aria-label", etiqueta);
    return campo;
  };
  const nombreFila = entrada("nombre", "Equipo, marca o modelo", equipo?.nombre ?? "", 120);
  const notasFila = entrada("notas", "Notas", equipo?.notas ?? "", 240);
  const tipo = document.createElement("select");
  tipo.dataset.campo = "tipo";
  tipo.setAttribute("aria-label", "Tipo de equipo");
  const opciones = tiposDeSeccion(seccion);
  if (equipo && !opciones.includes(equipo.tipo)) opciones.unshift(equipo.tipo);
  for (const opcion of opciones) tipo.add(new Option(opcion === "otro" ? "Otro" : tipos[opcion].nombre, opcion));
  // Una fila nueva empieza en «Otro», para no contar equipos de un tipo que nadie eligió.
  tipo.value = equipo?.tipo ?? "otro";
  const cantidad = entrada("cantidad", "Cantidad", String(equipo?.cantidad ?? 1), 3);
  cantidad.type = "number";
  cantidad.min = "1";
  cantidad.max = String(MAX_CANTIDAD_RIDER);
  const rotulo = document.createElement("label"), reserva = document.createElement("input");
  reserva.type = "checkbox";
  reserva.dataset.campo = "reserva";
  reserva.checked = Boolean(equipo?.reserva);
  rotulo.title = "De repuesto: se lleva, pero no se monta";
  rotulo.append(reserva, "Respaldo");
  const quitar = document.createElement("button");
  quitar.type = "button";
  quitar.textContent = "✕";
  quitar.setAttribute("aria-label", "Quitar este equipo del rider");
  quitar.addEventListener("click", () => {
    const vecina = (fila.nextElementSibling ?? fila.previousElementSibling)?.querySelector<HTMLElement>("input, button") ?? fila.parentElement?.querySelector<HTMLElement>(".plot-anadir");
    fila.remove();
    guardarRider();
    vecina?.focus();
  });
  let sugerido = "";
  tipo.addEventListener("change", () => {
    // Elegir el tipo pone su nombre si no se ha escrito otro.
    if (tipo.value !== "otro" && (!nombreFila.value.trim() || nombreFila.value === sugerido)) nombreFila.value = sugerido = tipos[tipo.value as Tipo].nombre;
  });
  fila.append(nombreFila, tipo, cantidad, rotulo, notasFila, quitar);
  fila.addEventListener("change", evento => {
    if (evento.target === cantidad) cantidad.value = String(Math.max(1, Math.min(MAX_CANTIDAD_RIDER, Math.round(cantidad.valueAsNumber) || 1)));
    guardarRider();
  });
  return fila;
}

function pintarRider(rider: RiderPropio) {
  nombreRider.value = rider.nombre;
  control("secciones-rider").replaceChildren(...seccionesRider.map(seccion => {
    const grupo = document.createElement("fieldset"), titulo = document.createElement("legend"), agregar = document.createElement("button");
    grupo.dataset.seccion = seccion;
    titulo.textContent = titulosSeccion[seccion][0];
    agregar.type = "button";
    agregar.className = "plot-anadir";
    agregar.textContent = "+ Añadir equipo";
    agregar.setAttribute("aria-label", `Añadir equipo a ${titulosSeccion[seccion][0]}`);
    agregar.addEventListener("click", () => {
      if (control("secciones-rider").querySelectorAll(".rider-fila").length >= MAX_EQUIPOS_RIDER) { estadoRider(`El rider admite hasta ${MAX_EQUIPOS_RIDER} equipos.`, true); return; }
      const fila = filaDeRider(seccion);
      agregar.before(fila);
      fila.querySelector("input")!.focus();
    });
    grupo.append(titulo, ...rider.equipos.filter(e => e.seccion === seccion).map(e => filaDeRider(seccion, e)), agregar);
    return grupo;
  }));
}

function abrirRider(foco?: HTMLElement) {
  pintarRider(plano.riderPropio ?? (plano.rider ? copiarRider(plano.rider) : { nombre: "", equipos: [] }));
  vaciosRider.value = textoDeCanales(plano.canalesVacios ?? []);
  baseRider.value = "";
  estadoRider(plano.rider ? `Al cambiar un equipo se guarda una copia propia. La lista de ${listasBackline[plano.rider].nombre} no cambia.` : "Los cambios se guardan solos en este plano.");
  dialogoRider.showModal();
  foco?.focus();
}

/** Lleva al plano los equipos que faltan, con el nombre que tienen en el rider. Con una estructura elegida, los que se cuelgan van a ella. */
function ponerDelRider(fila: FilaRider) {
  const faltan = porPoner(fila), caben = Math.min(faltan, MAX_ELEMENTOS - plano.elementos.length);
  if (caben < 1) { avisar(`El plano admite hasta ${MAX_ELEMENTOS} elementos.`, true); return; }
  // Un solo paso de Deshacer para todos.
  const antes = restaurando;
  restaurando = true;
  try {
    for (let i = 0; i < caben; i++) {
      const posicion = posicionInicial(), elemento = elementoNuevo(fila.tipo!, posicion.x, posicion.y);
      elemento.etiqueta = fila.nombre.slice(0, MAX_ETIQUETA);
      insertarDelCatalogo(elemento);
    }
  } finally { restaurando = antes; }
  if (caben > 1 || caben < faltan) persistir(`${fila.nombre} ×${caben} en el plano.${caben < faltan ? ` No cupieron ${faltan - caben}: el plano admite hasta ${MAX_ELEMENTOS} elementos.` : ""}`);
  else anotarCambio();
}

control("editar-rider").addEventListener("click", () => abrirRider());
control("editar-canales-vacios").addEventListener("click", () => abrirRider(vaciosRider));
control("cerrar-rider").addEventListener("click", () => dialogoRider.close());
dialogoRider.addEventListener("keydown", evento => evento.stopPropagation());
nombreRider.addEventListener("change", guardarRider);
vaciosRider.addEventListener("change", () => {
  try {
    const canales = leerCanales(vaciosRider.value);
    if (canales.length) plano.canalesVacios = canales; else delete plano.canalesVacios;
    vaciosRider.value = textoDeCanales(canales);
    actualizarLista();
    persistir("Canales vacíos actualizados.");
    const usados = canales.filter(canal => !canalesLibresDelRider(plano).includes(canal));
    if (usados.length) estadoRider(`Ojo: el plano ya usa ${usados.length === 1 ? "el canal" : "los canales"} ${textoDeCanales(usados)}.`, true);
    else estadoRider(canales.length ? `Canales vacíos: ${vaciosRider.value}.` : "Sin canales vacíos.");
  } catch (error) {
    estadoRider(error instanceof Error ? error.message : "Revisa los canales vacíos.", true);
  }
});
baseRider.addEventListener("change", () => {
  const base = baseRider.value;
  baseRider.value = "";
  if (!base) return;
  if (control("secciones-rider").querySelector(".rider-fila") && !window.confirm("¿Reemplazar los equipos de este rider? Puedes recuperarlos con Deshacer.")) return;
  pintarRider(esRiderBackline(base) ? copiarRider(base) : base === "plano" ? riderDelPlano(plano) : { nombre: "", equipos: [] });
  guardarRider();
});

control("configurar-hoja").addEventListener("click", abrirHoja);
control("cerrar-hoja").addEventListener("click", () => dialogoHoja.close());
dialogoHoja.addEventListener("keydown", evento => evento.stopPropagation());
control("opciones-hoja").addEventListener("submit", evento => evento.preventDefault());
montajeHoja.addEventListener("change", () => {
  plano.nombre = nombre.value = montajeHoja.value;
  persistir();
  actualizarPrevia();
});
for (const [campo, entrada] of Object.entries(camposHoja)) {
  entrada.addEventListener("change", () => {
    try {
      const ajustes = leerHoja({ ...plano.hoja, [campo]: entrada.value || undefined });
      if (Object.keys(ajustes).length) plano.hoja = ajustes;
      else delete plano.hoja;
      persistir();
      sincronizarHoja();
    } catch (error) {
      sincronizarHoja();
      control("aviso-hoja").textContent = error instanceof Error ? error.message : "Revisa los datos del cajetín.";
    }
  });
}

function partirTexto(ctx: CanvasRenderingContext2D, texto: string, ancho: number) {
  const lineas: string[] = [];
  let actual = "";
  for (const palabra of texto.split(/\s+/).filter(Boolean)) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (actual && ctx.measureText(prueba).width > ancho) { lineas.push(actual); actual = palabra; } else actual = prueba;
  }
  if (actual) lineas.push(actual);
  return lineas;
}

/** Cajas de PA, line arrays y equipos con rol: rol, detalle, equipo y mezcla que los alimenta, en el idioma del documento. */
function filasSistemaPA(): string[][] {
  const idioma = idiomaActual();
  return plano.elementos.filter(e => esSistemaPA(e) || e.rol).map(e => {
    const salidas = plano.salidas ?? [];
    const indice = salidas.findIndex(salida => salida.elementoId === e.id);
    const mezcla = indice < 0 ? "—" : `${indice + 1} · ${salidas[indice].nombre}`;
    const rol = e.rol ? (idioma === "en" ? rolesPAEnIngles[e.rol] : rolesPA[e.rol]) : "—";
    const detalle = e.arreglo ? detalleArreglo(e.arreglo, e.z, e.alto, idioma, medidaConUnidad) : nombreReferencia(e) || traducirNombre(tipos[e.tipo].nombre);
    // El detalle del arreglo es el texto más largo: va en la columna ancha de la hoja.
    return [rol, detalle, etiquetaDocumento(e), mezcla];
  });
}

/** Notas de los equipos. La misma nota en varios equipos sale una sola vez, con todos sus nombres. */
function notasDeEquipos(): string[] {
  const porNota = new Map<string, string[]>();
  for (const elemento of plano.elementos) {
    const nota = elemento.notas.trim();
    if (nota) porNota.set(nota, [...(porNota.get(nota) ?? []), etiquetaDocumento(elemento)]);
  }
  return [...porNota].map(([nota, equipos]) => {
    const cuenta = new Map<string, number>();
    for (const nombre of equipos) cuenta.set(nombre, (cuenta.get(nombre) ?? 0) + 1);
    return `${[...cuenta].map(([nombre, veces]) => veces > 1 ? `${nombre} ×${veces}` : nombre).join(", ")} — ${nota}`;
  });
}

/** Hoja única: planta, vista de frente, inventario, lista de canales, salidas y notas. */
function hojaCompletaPng() {
  return conNumerosDelDocumento(() => hojaCompletaPngSinFormato());
}
function hojaCompletaPngSinFormato() {
  const laminas = laminasPlanta(plano, visor.fotos, paresEncimados(revisarPlano(plano)));
  const frente = lienzoExportado(true, true, vistaFrente);
  const margen = 76, ancho = frente.width;
  const altoLamina = Math.round(laminas[0].height * ancho / laminas[0].width);
  const altoPlanta = altoLamina * laminas.length;
  const tinta = "#14273a", tenue = "#415974";
  type Bloque = { texto: string; titulo?: boolean; columnas?: string[]; encabezado?: boolean };
  const bloques: Bloque[] = [];
  const inventario = inventarioPlano(plano);
  if (inventario.length) {
    bloques.push({ texto: tituloDeAnexo("inventario"), titulo: true });
    for (const grupo of inventario) {
      const equipos = grupo.modelos.map(modelo => {
        const nombres = [repartoDeCajas(modelo.arreglos, idiomaActual()), repartoDeModulos(modelo.pantallas, idiomaActual()), ...nombresPersonalizados(modelo)].filter(Boolean);
        return `${conParal(rotuloRider(modelo.nombre), modelo.elementos[0], idiomaActual())} ×${modelo.unidades}${nombres.length ? ` (${nombres.join(", ")})` : ""}`;
      });
      bloques.push({ texto: `${traducirNombre(grupo.nombre)}. ${equipos.join(" · ")}` });
    }
  }
  const rider = inventarioDelRider(plano);
  if (rider) {
    bloques.push({ texto: `${doc("rider")} · ${rotuloRider(rider.nombre)}`, titulo: true }, { texto: "", columnas: [doc("unidades"), doc("equipo"), doc("notas"), ""], encabezado: true });
    let seccion: SeccionRider | undefined;
    for (const fila of rider.equipos) {
      if (fila.seccion && fila.seccion !== seccion) bloques.push({ texto: tituloDeSeccion(seccion = fila.seccion) });
      // Una nota larga no cabe en su columna sin apretarse: va en su propia línea.
      const notas = fila.notas ?? "", larga = notas.length > 50;
      bloques.push({ texto: "", columnas: [String(fila.rider || fila.reserva), rotuloRider(fila.nombre), larga ? "" : notas, fila.reserva ? doc("respaldo") : ""] });
      if (larga) bloques.push({ texto: notas });
    }
  }
  const sistemaPA = filasSistemaPA();
  if (sistemaPA.length) {
    bloques.push({ texto: doc("sistemaPA"), titulo: true }, { texto: "", columnas: [doc("rolPA"), doc("detallePA"), doc("equipo"), doc("mezcla")], encabezado: true });
    for (const fila of sistemaPA) bloques.push({ texto: "", columnas: fila });
    bloques.push({ texto: doc("avisoEsquemaPA") });
  }
  const canales = filasCanalesDocumento();
  if (canales.length) {
    // Mismos datos que la lista impresa: la letra de la planta va junto al canal para no añadir columnas.
    bloques.push({ texto: tituloDeAnexo("canales"), titulo: true }, { texto: "", columnas: [`${doc("canal")} · ${doc("referencia")}`, doc("senal"), doc("equipo"), doc("microfono")], encabezado: true });
    for (const fila of canales) bloques.push({ texto: "", columnas: [`${fila.canal} · ${fila.letra}`, fila.senal, fila.equipo, conPieY48(fila.microfono, fila)] });
  }
  if (plano.salidas?.length) {
    bloques.push({ texto: doc("salidas"), titulo: true }, { texto: "", columnas: [`${doc("mezcla")} · ${doc("salidaConsola")}`, doc("nombre"), doc("tipo"), doc("equipoYDestino")], encabezado: true });
    const consola = salidasDeConsola(plano.salidas);
    plano.salidas.forEach((salida, i) => {
      const equipoVinculado = plano.elementos.find(elemento => elemento.id === salida.elementoId);
      const destino = [equipoVinculado ? etiquetaDocumento(equipoVinculado) : "", salida.destino].filter(Boolean).join(" · ");
      bloques.push({ texto: "", columnas: [`${i + 1} · ${consola[i]}`, salida.nombre, tipoDeSalida(salida.tipo, true, salida.modo), destino || "—"] });
    });
  }
  const patch = datosPatch(true);
  if (patch.length) {
    bloques.push({ texto: doc("patch"), titulo: true });
    bloques.push({ texto: `${doc("margenCable")} · ${ajustesCableado(plano).margenM} m` });
    let cajaActual: Elemento | undefined;
    for (const { caja, datos } of patch) {
      if (caja !== cajaActual) {
        cajaActual = caja;
        bloques.push({ texto: datos[0] }, { texto: "", columnas: [`${doc("puerto")} · ${doc("canal")}`, doc("senal"), doc("equipo"), doc("longitudCable")], encabezado: true });
      }
      bloques.push({ texto: "", columnas: [`${datos[1]} · ${datos[2]}`, datos[3], datos[4], datos[5]] });
    }
  }
  const retardos = calcularRetardos(plano);
  if (retardos.length) {
    bloques.push({ texto: doc("retardos"), titulo: true }, { texto: "", columnas: ["#", doc("equipo"), doc(plano.retardos?.escucha ? "distanciaEscucha" : "distancia"), doc("retardo")], encabezado: true });
    const dos = new Intl.NumberFormat(idiomaActual() === "en" ? "en" : "es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    retardos.forEach(({ caja, distancia, retardo }, i) => bloques.push({ texto: "", columnas: [String(i + 1), etiquetaDocumento(caja), dos.format(distancia), dos.format(retardo)] }));
    const escucha = plano.retardos?.escucha;
    bloques.push({ texto: escucha ? `${doc("escucha")} · ${coordenadasDeEscucha(escucha)}. ${doc("avisoEscucha")}` : doc("avisoRetardo") });
  }
  const cargas = cargasPorCircuito(plano);
  if (cargas.length) {
    const ajustes = ajustesDeEnergia(plano);
    const uno = new Intl.NumberFormat(idiomaActual() === "en" ? "en" : "es-CO", { maximumFractionDigits: 1 });
    bloques.push({ texto: `${doc("energia")} · ${ajustes.voltaje} V · ${ajustes.breaker} A`, titulo: true },
      { texto: "", columnas: [doc("circuito"), doc("equipos"), `${doc("consumo")} · ${doc("corriente")}`, doc("usoBreaker")], encabezado: true });
    for (const carga of cargas) {
      const nota = carga.estado === "alto" ? ` · ${doc("cargaAlta")}` : carga.estado === "excedido" ? ` · ${doc("cargaExcedida")}` : "";
      bloques.push({ texto: "", columnas: [carga.circuito || doc("sinCircuito"), carga.equipos.map(elemento => etiquetaDocumento(elemento)).join(", "),
        `${uno.format(carga.vatios)} W · ${uno.format(carga.amperios)} A`, carga.circuito ? `${uno.format(carga.uso * 100)} %${nota}` : "—"] });
    }
    bloques.push({ texto: doc("avisoEnergia") });
  }
  // Igual que en la impresión: las notas del montaje y luego las de cada equipo («requiere phantom»).
  const conNotas = notasDeEquipos();
  if (plano.notas.trim() || conNotas.length) bloques.push({ texto: doc("notasMontaje"), titulo: true });
  if (plano.notas.trim()) bloques.push({ texto: plano.notas.trim() });
  for (const nota of conNotas) bloques.push({ texto: nota });
  const columnasX = [margen, margen + 170, margen + 920, margen + 1560];
  const maquetar = (ctx: CanvasRenderingContext2D, dibujar: boolean, desde: number) => {
    let y = desde;
    for (const bloque of bloques) {
      if (bloque.titulo) {
        y += 30;
        ctx.font = "700 34px Inter, 'Segoe UI', sans-serif";
        if (dibujar) { ctx.fillStyle = tinta; ctx.fillText(bloque.texto, margen, y + 30); }
        y += 52;
      } else if (bloque.columnas) {
        ctx.font = `${bloque.encabezado ? "700" : "500"} 26px Inter, 'Segoe UI', sans-serif`;
        if (dibujar) {
          ctx.fillStyle = tinta;
          bloque.columnas.forEach((dato, i) => ctx.fillText(dato, columnasX[i], y + 24, (columnasX[i + 1] ?? ancho - margen) - columnasX[i] - 20));
        }
        y += 38;
      } else {
        ctx.font = "26px Inter, 'Segoe UI', sans-serif";
        for (const linea of partirTexto(ctx, bloque.texto, ancho - margen * 2)) {
          if (dibujar) { ctx.fillStyle = tenue; ctx.fillText(linea, margen, y + 24); }
          y += 38;
        }
      }
    }
    return y + 40;
  };
  const medida = document.createElement("canvas").getContext("2d");
  if (!medida) throw new Error("El navegador no pudo preparar la hoja.");
  const altoTexto = maquetar(medida, false, 0);
  const hoja = document.createElement("canvas");
  hoja.width = ancho;
  hoja.height = altoPlanta + frente.height + altoTexto;
  const ctx = hoja.getContext("2d");
  if (!ctx) throw new Error("El navegador no pudo preparar la hoja.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, hoja.width, hoja.height);
  laminas.forEach((lamina, indice) => ctx.drawImage(lamina, 0, indice * altoLamina, ancho, altoLamina));
  ctx.drawImage(frente, 0, altoPlanta);
  ctx.textAlign = "left";
  maquetar(ctx, true, altoPlanta + frente.height);
  return hoja;
}

control("exportar-png").addEventListener("click", async () => {
  if (!aceptarAvisosAltos()) return;
  if (modoExportar.value === "hoja") {
    try {
      await Promise.all([refrescarFotos(), pedirMusicos(true)]);
      hojaCompletaPng().toBlob(imagen => {
        if (!imagen) { avisar("No se pudo exportar la hoja.", true); return; }
        descargar(imagen, `${nombreArchivo()}-hoja.png`);
        avisar("Descarga de la hoja completa iniciada.");
      }, "image/png");
    } catch (error) {
      avisar(error instanceof Error ? error.message : "No se pudo exportar la hoja.", true);
    }
    return;
  }
  try {
    const montaje3d = !lienzo3d.hidden;
    const destino = `${nombreArchivo()}${montaje3d ? visor.vista.modo === "frente" ? "-frente" : "-3d" : ""}.png`;
    if (!montaje3d || visor.fotos) await refrescarFotos();
    if (montaje3d) await pedirMusicos();
    lienzoExportado(montaje3d, true).toBlob(imagen => {
      if (!imagen) {
        avisar("No se pudo exportar el PNG.", true);
        return;
      }
      descargar(imagen, destino);
      avisar("Descarga del PNG iniciada.");
    }, "image/png");
  } catch (error) {
    avisar(error instanceof Error ? error.message : "No se pudo exportar el PNG.", true);
  }
});

/** Los anexos cubren todo el montaje aunque la planta oculte capas: el título lo aclara. */
function tituloDeAnexo(clave: "inventario" | "canales") {
  if (!plano.capas) return doc(clave);
  return doc(clave === "inventario" ? "inventarioCompleto" : "canalesCompleto");
}

/** Título y tabla que no se parten entre dos hojas mientras quepan en una. */
function listaSencilla(nombre: string, columnas: string[], filas: string[][]) {
  const seccion = document.createElement("section"), titulo = document.createElement("h2"), tabla = document.createElement("table");
  seccion.className = "lista-sencilla";
  titulo.textContent = nombre;
  const encabezado = tabla.createTHead().insertRow(), cuerpo = tabla.createTBody();
  for (const columna of columnas) {
    const celda = document.createElement("th");
    celda.scope = "col";
    celda.textContent = columna;
    encabezado.append(celda);
  }
  for (const datos of filas) {
    const fila = cuerpo.insertRow();
    for (const dato of datos) fila.insertCell().textContent = dato;
  }
  seccion.append(titulo, tabla);
  return seccion;
}
/** Un bloque por músico, con el mismo número de la planta: sus canales, con qué se captan y su monitor. */
function tablaDeMusicos(filas: ReturnType<typeof filasCanalesDocumento>) {
  const en = idiomaActual() === "en", seccion = document.createElement("section"), titulo = document.createElement("h2"), tabla = document.createElement("table");
  seccion.className = "tabla-musicos";
  titulo.textContent = en ? "Who is who" : "Quién es quién";
  const cabeza = tabla.createTHead().insertRow();
  for (const columna of [en ? "No." : "N.º", en ? "Musician" : "Músico", doc("canal"), doc("instrumento"), doc("microfonoODi"), "Monitor"]) {
    const celda = document.createElement("th");
    celda.scope = "col";
    celda.textContent = columna;
    cabeza.append(celda);
  }
  const usadas = new Set<(typeof filas)[number]>();
  const bloque = (numero: string, nombre: string, suyas: typeof filas, monitor: string) => {
    const cuerpo = tabla.createTBody();
    const renglones = suyas.map(({ canal, senal, equipo, microfono, sinMicro, notas, ...captacion }) =>
      [String(canal), senal, [conPieY48(sinMicro ? doc("porDefinir") : microfono === "—" ? equipo : microfono, captacion), notas].filter(n => n && n !== "—").join(" · ") || "—"]);
    if (!renglones.length) renglones.push(["—", "—", "—"]);
    renglones.forEach((datos, i) => {
      const fila = cuerpo.insertRow();
      const unida = (texto: string) => {
        const celda = fila.insertCell();
        celda.rowSpan = renglones.length;
        celda.textContent = texto;
      };
      if (!i) { unida(numero); unida(nombre); }
      for (const dato of datos) fila.insertCell().textContent = dato;
      if (!i) unida(monitor);
    });
  };
  for (const puesto of puestos(planoVisible(plano))) {
    const suyas = filas.filter(f => puesto.canales.includes(Number(String(f.canal).replace(/\D/g, ""))) && !usadas.has(f));
    for (const f of suyas) usadas.add(f);
    bloque(String(puesto.numero), traducirNombre(puesto.nombre), suyas, puesto.mezclas.join(", ") || "—");
  }
  // Canales vacíos u otros sin equipo en el escenario.
  const resto = filas.filter(f => !usadas.has(f));
  if (resto.length) bloque("—", "—", resto, "—");
  seccion.append(titulo, tabla);
  return seccion;
}
/** El PDF sencillo ya trae una planta con nombres: la de letras solo sale si se delimitó un área o si no hay músicos ni instrumentos. */
const imprimePlanta = () => lienzo3d.hidden && (Boolean(plano.areaImpresion) || !zonasDeCerca(planoVisible(plano)).length);
function prepararImpresion() {
  return conNumerosDelDocumento(() => prepararImpresionSinFormato());
}
function prepararImpresionSinFormato() {
  const impresion = control("plano-impreso");
  if (dialogoCliente.open) { imprimirCliente(impresion); return; }
  if (dialogoGuia.open) { imprimirGuia(impresion); return; }
  const desdeConfiguracion = imprimirDesdeHoja || dialogoHoja.open;
  const hoja = !desdeConfiguracion && modoExportar.value === "hoja";
  const d = (hoja || desdeConfiguracion || imprimePlanta()) ? distribuirHoja(recortarPlano(planoVisible(plano))) : undefined;
  const horizontal = (d?.orientacion ?? plano.hoja?.orientacion) === "horizontal";
  paginaEstilo.textContent = `
    @page {
      size: ${plano.hoja?.papel === "carta" ? "letter" : "A4"} ${horizontal ? "landscape" : "portrait"}; margin: 10mm;
      @bottom-right { content: "${doc("pagina")} " counter(page) " / " counter(pages); font: 9pt Arial, sans-serif; }
    }
    @page planta { @bottom-right { content: none; } }
    @page girada { size: ${plano.hoja?.papel === "carta" ? "letter" : "A4"} ${horizontal ? "portrait" : "landscape"}; margin: 10mm; @bottom-right { content: none; } }
    @page cerca { size: ${plano.hoja?.papel === "carta" ? "letter" : "A4"} landscape; }
  `;
  impresion.replaceChildren();
  // Reemplazan a la vista 3D con todos los rótulos, que en montajes grandes no se deja leer.
  const cerca = desdeConfiguracion ? [] : cercaPreparadas ?? paginasDeCerca(plano, modoExportar.value === "detalle");
  if (d) {
    if (!d.cabe) { impresion.textContent = avisoEscala; return; }
    impresion.style.setProperty("--ancho-hoja", d.ancho + "mm");
    impresion.style.setProperty("--alto-hoja", d.alto + "mm");
    for (const lamina of laminasPlanta(plano, visor.fotos, paresEncimados(revisarPlano(plano)))) {
      lamina.className = "lamina-planta";
      const pagina = document.createElement("section");
      pagina.className = "pagina-planta";
      // Una lámina con otra orientación que el resto va en su propio tipo de página.
      if (lamina.dataset.orientacion && (lamina.dataset.orientacion === "horizontal") !== horizontal) {
        pagina.classList.add("girada");
        pagina.style.setProperty("--ancho-hoja", lamina.width / 2 + "px");
        pagina.style.setProperty("--alto-hoja", lamina.height / 2 + "px");
      }
      // Relación exacta 2:1 entre píxeles del canvas y píxeles CSS al imprimir.
      lamina.style.width = lamina.width / 2 + "px";
      lamina.style.height = lamina.height / 2 + "px";
      pagina.append(lamina);
      impresion.append(pagina);
    }
  } else if (!cerca.length) {
    const diagrama = lienzoExportado(true);
    diagrama.setAttribute("role", "img");
    diagrama.setAttribute("aria-label", doc("tituloPlano"));
    impresion.append(diagrama);
  }
  if (hoja) {
    const frente = lienzoExportado(true, false, vistaFrente);
    frente.setAttribute("role", "img");
    frente.setAttribute("aria-label", doc("planoDeFrente"));
    impresion.append(frente);
  }
  impresion.append(...cerca);
  // El PDF sencillo lleva lo que se usa al montar; «Completo» y la planta configurada agregan todas las listas.
  const completa = hoja || desdeConfiguracion, rider = inventarioDelRider(plano);
  const grupos = completa || !rider ? inventarioPlano(plano) : [];
  if (grupos.length) {
    const inventario = document.createElement("section");
    inventario.className = "plot-inventario-impreso";
    const titulo = document.createElement("h2");
    titulo.textContent = tituloDeAnexo("inventario");
    inventario.append(titulo);
    for (const grupo of grupos) {
      const fila = document.createElement("p");
      const encabezado = document.createElement("strong");
      encabezado.textContent = `${traducirNombre(grupo.nombre)}. `;
      // En la hoja corta no se le pide a nadie lo que trae el músico.
      const pedidos = grupo.modelos.filter(modelo => completa || modelo.tipo !== "acordeon");
      if (!pedidos.length) continue;
      const equipos = pedidos.map(modelo => {
        const nombres = [repartoDeCajas(modelo.arreglos, idiomaActual()), repartoDeModulos(modelo.pantallas, idiomaActual()), ...nombresPersonalizados(modelo)].filter(Boolean);
        // En la hoja corta basta con qué y cuántos: el dónde está en la tabla.
        return `${conParal(rotuloRider(modelo.nombre), modelo.elementos[0], idiomaActual())} ×${modelo.unidades}${completa && nombres.length ? ` (${nombres.join(", ")})` : ""}`;
      });
      fila.append(encabezado, equipos.join(" · "));
      inventario.append(fila);
    }
    if (!completa && plano.elementos.some(e => e.tipo === "acordeon")) {
      const propio = document.createElement("p");
      propio.textContent = idiomaActual() === "en" ? "The band brings its own accordion." : "El acordeón lo llevan los músicos.";
      inventario.append(propio);
    }
    impresion.append(inventario);
  }
  if (rider) {
    const titulo = document.createElement("h2");
    titulo.textContent = `${doc("rider")} · ${rotuloRider(rider.nombre)}`;
    impresion.append(titulo, tablaRider(rider));
  }
  const canales = listaCanales(plano), filasDeCanales = filasCanalesDocumento();
  if (filasDeCanales.length && !completa) {
    // Tres columnas, como en los riders de los artistas. La hoja completa conserva equipo, referencia y notas aparte.
    impresion.append(tablaDeMusicos(filasDeCanales));
  }
  if (filasDeCanales.length && completa) {
    const anexo = document.createElement("section");
    anexo.className = "canales-impresos";
    // Las letras de referencia solo se entienden con la planta al lado.
    const campos = (["canal", "referencia", "senal", "equipo", "microfono", "pie", "fantasma", "notas"] as const)
      // El pie y los 48 V solo ocupan columna si algún canal los dice.
      .filter(campo => campo === "referencia" ? d : campo === "pie" || campo === "fantasma" ? filasDeCanales.some(f => f[campo]) : true);
    const tabla = document.createElement("table");
    const encabezado = tabla.createTHead();
    const membrete = document.createElement("div");
    const montaje = document.createElement("strong");
    montaje.textContent = plano.nombre.trim() || doc("montaje");
    const titulo = document.createElement("h2");
    titulo.textContent = tituloDeAnexo("canales");
    membrete.append(montaje, titulo);
    const repetidos = [...new Set(canales.filter((c, i) => canales[i - 1]?.entrada.canal === c.entrada.canal).map(c => c.entrada.canal))];
    if (repetidos.length) {
      const aviso = document.createElement("p");
      aviso.className = "aviso";
      aviso.textContent = `${doc("canalesRepetidos")}: ${repetidos.join(", ")}.`;
      membrete.append(aviso);
    }
    const cabecera = encabezado.insertRow();
    for (const clave of campos) {
      const celda = document.createElement("th");
      celda.scope = "col";
      celda.textContent = doc(clave);
      cabecera.append(celda);
    }
    // El modelo ya tiene su columna.
    const sinMicrofono = (equipo: string, microfono: string) => microfono && equipo.endsWith(` · ${microfono}`) ? equipo.slice(0, -microfono.length - 3) : equipo;
    const cuerpo = tabla.createTBody();
    for (const datos of filasDeCanales) {
      const fila = cuerpo.insertRow();
      for (const campo of campos) fila.insertCell().textContent = String(campo === "equipo" ? sinMicrofono(datos.equipo, datos.microfono) : datos[campo === "referencia" ? "letra" : campo]);
    }
    // El título va fuera de la tabla: si la lista sigue en otra hoja, solo se repiten los nombres de las columnas.
    anexo.append(membrete, tabla);
    impresion.append(anexo);
  }
  // Con canales, las mezclas ya van en el renglón de cada músico.
  if (plano.salidas?.length && !completa && !filasDeCanales.length) {
    impresion.append(listaSencilla(doc("salidas"), [doc("mezcla"), doc("nombre"), doc("tipo")], plano.salidas.map((salida, i) =>
      [`M${i + 1}`, salida.nombre, [tipoDeSalida(salida.tipo, true, salida.modo), salida.destino, salida.notas].filter(Boolean).join(" · ")])));
  }
  // El músico o quien mezcla monitores lee qué va en cada mezcla sin cruzar dos tablas.
  const conCanales = (plano.salidas ?? []).flatMap((salida, i) => salida.canales?.length ? [{ salida, i }] : []);
  if (conCanales.length) {
    const nombres = new Map(listaCanales(plano).map(({ elemento, entrada }) => [entrada.canal, entrada.senal.trim() || etiquetaDocumento(elemento)]));
    impresion.append(listaSencilla(doc("canalesPorMezcla"), [doc("mezcla"), doc("nombre"), doc("canalesDeMezcla")], conCanales.map(({ salida, i }) =>
      [`M${i + 1}`, [salida.nombre, salida.destino].filter(Boolean).join(" · "), salida.canales!.map(c => `${c} ${nombres.get(c) ?? ""}`.trim()).join(", ")])));
  }
  if (!completa) impresion.append(corrienteSencilla());
  if (plano.salidas?.length && completa) {
    const titulo = document.createElement("h2");
    titulo.textContent = doc("salidas");
    const tabla = document.createElement("table");
    tabla.innerHTML = `<thead><tr>${(["mezcla", "salidaConsola", "nombre", "tipo", "equipo", "destino", "notas"] as const).map(clave => `<th>${doc(clave)}</th>`).join("")}</tr></thead>`;
    const cuerpo = document.createElement("tbody");
    const consola = salidasDeConsola(plano.salidas);
    plano.salidas.forEach((salida, indice) => {
      const fila = document.createElement("tr");
      const equipoVinculado = plano.elementos.find(elemento => elemento.id === salida.elementoId);
      for (const dato of [indice + 1, consola[indice], salida.nombre, tipoDeSalida(salida.tipo, true, salida.modo), equipoVinculado ? etiquetaDocumento(equipoVinculado) : "—", salida.destino || "—", salida.notas]) {
        const celda = document.createElement("td");
        celda.textContent = String(dato);
        fila.append(celda);
      }
      cuerpo.append(fila);
    });
    tabla.append(cuerpo);
    impresion.append(titulo, tabla);
  }
  const patch = completa ? tablaDePatch(true) : undefined;
  if (patch) {
    const titulo = document.createElement("h2"), margen = document.createElement("p");
    titulo.textContent = doc("patch");
    const formato = new Intl.NumberFormat(idiomaActual() === "en" ? "en" : "es-CO", { maximumFractionDigits: 2 });
    margen.textContent = `${doc("margenCable")} · ${formato.format(ajustesCableado(plano).margenM)} m`;
    impresion.append(titulo, margen, patch);
  }
  const sistemaPA = completa ? filasSistemaPA() : [];
  if (sistemaPA.length) {
    const titulo = document.createElement("h2"), aviso = document.createElement("p"), tabla = document.createElement("table");
    titulo.textContent = doc("sistemaPA");
    aviso.textContent = doc("avisoEsquemaPA");
    const encabezado = tabla.createTHead().insertRow();
    for (const texto of [doc("rolPA"), doc("detallePA"), doc("equipo"), doc("mezcla")]) {
      const celda = document.createElement("th");
      celda.textContent = texto;
      encabezado.append(celda);
    }
    const cuerpo = tabla.createTBody();
    for (const fila of sistemaPA) {
      const tr = cuerpo.insertRow();
      for (const dato of fila) tr.insertCell().textContent = dato;
    }
    impresion.append(titulo, aviso, tabla);
  }
  const retardosImpresos = completa ? tablaRetardos(true) : undefined;
  if (retardosImpresos && plano.retardos) {
    const titulo = document.createElement("h2"), resumen = document.createElement("p");
    titulo.textContent = doc("retardos");
    const r = plano.retardos;
    const ref = plano.elementos.find(e => e.id === r.referencia)!;
    resumen.textContent = `${doc("referencia")} · ${etiquetaDocumento(ref)} · ${doc("grupo")} · ${r.grupo} · ${r.temperatura} °C · ${doc("margen")} ${r.margenMs} ms. ${r.escucha ? `${doc("escucha")} · ${coordenadasDeEscucha(r.escucha)}. ${doc("avisoEscucha")}` : doc("avisoRetardo")}`;
    impresion.append(titulo,resumen,retardosImpresos);
  }
  const energiaImpresa = completa ? tablaEnergia(true) : undefined;
  if (energiaImpresa) {
    const titulo = document.createElement("h2"), resumen = document.createElement("p");
    titulo.textContent = doc("energia");
    const ajustes = ajustesDeEnergia(plano);
    resumen.textContent = `${ajustes.voltaje} V · ${ajustes.breaker} A. ${doc("avisoEnergia")}`;
    impresion.append(titulo, resumen, energiaImpresa);
  }
  const elementosConNotas = completa ? notasDeEquipos() : [];
  if (plano.notas.trim() || elementosConNotas.length) {
    const titulo = document.createElement("h2");
    titulo.textContent = doc("notasMontaje");
    impresion.append(titulo);
    if (plano.notas.trim()) {
      const parrafo = document.createElement("p");
      parrafo.textContent = plano.notas.trim();
      impresion.append(parrafo);
    }
    for (const nota of elementosConNotas) {
      const parrafo = document.createElement("p");
      parrafo.textContent = nota;
      impresion.append(parrafo);
    }
  }
  for (const clave of textosDocumento) {
    const contenido = plano.textos?.[clave]?.trim();
    if (!contenido) continue;
    const seccion = document.createElement("section"), titulo = document.createElement("h2"), parrafo = document.createElement("p");
    seccion.className = "texto-documento";
    titulo.textContent = doc(clave);
    parrafo.textContent = contenido;
    seccion.append(titulo, parrafo);
    impresion.append(seccion);
  }
  // En el PDF corto el backline va al final: primero lo que se usa al conectar.
  const porTraer = completa ? null : impresion.querySelector(".plot-inventario-impreso");
  if (porTraer) impresion.append(porTraer);
}

/** Dónde queda cada punto de corriente y, si hay consumos anotados, la carga de cada circuito. */
function corrienteSencilla() {
  const tomas = plano.elementos.filter(e => e.tipo === "energia");
  const titulo = idiomaActual() === "en" ? "Power points" : "Puntos de corriente";
  const seccion = listaSencilla(titulo, idiomaActual() === "en" ? ["Point", "Where (seen by the audience)", "Circuit"] : ["Punto", "Dónde (visto desde el público)", "Circuito"],
    tomas.map((e, i) => [String(i + 1), `${desdeElCentro(plano, e.x)} · ${medidaConUnidad(e.y)} ${idiomaActual() === "en" ? "from the front" : "del frente"}`, e.circuito || "—"]));
  if (!tomas.length) {
    const aviso = document.createElement("p");
    aviso.textContent = idiomaActual() === "en" ? "No power points drawn on the plan." : "No hay puntos de corriente dibujados en el plano.";
    seccion.querySelector("table")!.replaceWith(aviso);
  }
  const cargas = cargasPorCircuito(plano);
  if (cargas.length) {
    const resumen = document.createElement("p");
    resumen.textContent = `${doc("energia")}: ${cargas.map(c => `${c.circuito || doc("sinCircuito")} ${c.vatios} W`).join(" · ")}. ${doc("avisoEnergia")}`;
    seccion.append(resumen);
  }
  return seccion;
}

/** Las vistas de cerca ya aligeradas. Si se imprime con Ctrl+P no están y se dibujan en el momento. */
let cercaPreparadas: HTMLElement[] | undefined;
async function imprimirDocumento(desdeHoja: boolean) {
  if ((desdeHoja || imprimePlanta() || modoExportar.value === "hoja") && !distribuirHoja(recortarPlano(planoVisible(plano))).cabe) {
    abrirHoja();
    return;
  }
  if (!aceptarAvisosAltos()) return;
  if (dialogoHoja.open) dialogoHoja.close();
  await Promise.all([refrescarFotos(), pedirMusicos(true)]);
  imprimirDesdeHoja = desdeHoja;
  if (!desdeHoja) {
    avisar("Preparando las vistas del montaje…");
    // Deja que el aviso se pinte antes de dibujar.
    await new Promise(listo => window.setTimeout(listo, 60));
    cercaPreparadas = await aligerarPaginas(paginasDeCerca(plano, modoExportar.value === "detalle"));
    avisar("Documento listo.");
  }
  window.print();
}
imprimir.addEventListener("click", () => {
  if (dialogoCliente.open || dialogoGuia.open) window.print();
  else void imprimirDocumento(dialogoHoja.open);
});
window.addEventListener("afterprint", () => { imprimirDesdeHoja = false; cercaPreparadas = undefined; });
window.addEventListener("beforeprint", prepararImpresion);
// El navegador no espera al imprimir con Ctrl+P: si faltan los músicos, primero se traen.
window.addEventListener("keydown", evento => {
  if (evento.key.toLowerCase() !== "p" || !(evento.ctrlKey || evento.metaKey) || evento.altKey || evento.shiftKey || !faltanMusicos([plano]) || !glDisponible()) return;
  evento.preventDefault();
  avisar("Preparando las vistas del montaje…");
  void pedirMusicos(true).then(() => { avisar("Documento listo."); window.print(); });
});

const vistas = [["vista-3d", "perspectiva"], ["vista-frente", "frente"], ["vista-planta", "planta"]] as const;
for (const [id, modo] of vistas) control(id).addEventListener("click", () => {
  const planta = modo === "planta";
  if (planta === lienzo.hidden) {
    cancelarGestoPlanta();
    if (!planta) {
      activarMedicion(false);
      activarArea(false);
      activarCota(false);
    }
  }
  if (modo === "frente" || soloFrente()) activarSeleccionMultiple(false);
  if (!planta && modo !== visor.vista.modo) {
    visor.vista.modo = modo;
    soltarCamara();
    visor.encuadrar();
  }
  control("camaras-plano").hidden = planta;
  lienzo.hidden = !planta;
  mostrarCasillaGente();
  lienzo3d.hidden = planta;
  lienzo3d.setAttribute("aria-label", modo === "frente" ? "Vista frontal del escenario. Las flechas mueven el equipo elegido a los lados o cambian su altura." : "Vista 3D del escenario. Las flechas mueven el equipo elegido; sin equipo elegido, giran la cámara.");
  control("ayuda-plano").hidden = !planta;
  control("ayuda-3d").hidden = planta;
  avisarRespaldo(planta);
  control("ayuda-3d").textContent = (modo === "frente" ? "Arrastra un equipo para cambiar su posición lateral o su altura." : "Arrastra el fondo para girar o un equipo para moverlo.") + " Rueda o pellizca para acercar. Doble clic o Enter para ver el detalle 3D.";
  botonMultiple.hidden = modo === "frente";
  botonCota.hidden = !planta;
  control("opciones-planta").hidden = !planta;
  control("opciones-3d").hidden = planta;
  actualizarZoomPlanta();
  actualizarCotas();
  mostrarInspector();
  mostrarCreditos();
  for (const [opcion] of vistas) control(opcion).setAttribute("aria-pressed", String(opcion === id));
  repintar();
});
control("acercar-plano").addEventListener("click", () => lienzo.hidden ? visor.zoom(1.22) : zoomDePlanta(1.22));
control("alejar-plano").addEventListener("click", () => lienzo.hidden ? visor.zoom(1 / 1.22) : zoomDePlanta(1 / 1.22));
control("encuadrar-plano").addEventListener("click", () => {
  if (lienzo.hidden) { soltarCamara(); visor.encuadrar(); return; }
  cancelarGestoPlanta();
  camaraPlanta = camaraEncuadrada;
  actualizarZoomPlanta();
  repintar();
});
// Cámaras de presentación: las guardadas van dentro del plano, así que cada versión conserva las suyas.
function soltarCamara() { camaraActiva = undefined; mostrarCamaras(); }
function mostrarCamaras() {
  for (const boton of document.querySelectorAll<HTMLButtonElement>("[data-camara]")) {
    const clave = boton.dataset.camara as ClaveCamara;
    boton.setAttribute("aria-pressed", String(clave === camaraActiva));
    boton.title = plano.camaras?.[clave] ? "Cámara guardada en este plano" : "Vista sugerida: acomódala y guárdala";
  }
  control("guardar-camara").hidden = !camaraActiva;
  if (camaraActiva) control("guardar-camara").textContent = `Guardar vista en ${nombresCamara[camaraActiva]}`;
  control("restablecer-camara").hidden = !camaraActiva || !plano.camaras?.[camaraActiva];
  control("enfocar-seleccion").hidden = !elementoActual();
}
function verCamara(clave: ClaveCamara) {
  const vista = camaraDe(plano, clave), boton = control(vista.modo === "frente" ? "vista-frente" : "vista-3d");
  if (visor.vista.modo !== vista.modo) boton.click();
  camaraActiva = clave;
  visor.mirar(vista);
  mostrarCamaras();
}
for (const boton of document.querySelectorAll<HTMLButtonElement>("[data-camara]")) boton.addEventListener("click", () => {
  const clave = boton.dataset.camara as ClaveCamara;
  verCamara(clave);
  avisar(plano.camaras?.[clave] ? `Cámara ${nombresCamara[clave]}.` : `Cámara ${nombresCamara[clave]} sugerida. Acomoda la vista y pulsa Guardar.`);
});
control("guardar-camara").addEventListener("click", () => {
  if (!camaraActiva) return;
  plano.camaras = { ...plano.camaras, [camaraActiva]: copiarVista(visor.vista) };
  persistir(`Cámara ${nombresCamara[camaraActiva]} guardada en el plano.`);
  mostrarCamaras();
});
control("restablecer-camara").addEventListener("click", () => {
  if (!camaraActiva || !plano.camaras) return;
  const { [camaraActiva]: _quitada, ...resto } = plano.camaras;
  if (Object.keys(resto).length) plano.camaras = resto; else delete plano.camaras;
  persistir(`La cámara ${nombresCamara[camaraActiva]} volvió a la sugerida.`);
  verCamara(camaraActiva);
});
control("enfocar-seleccion").addEventListener("click", () => {
  const elemento = elementoActual();
  if (!elemento) return;
  // Un pórtico se mira completo; lo demás, con el grupo al que pertenece.
  const juntos = elemento.grupo ? plano.elementos.filter(e => e.grupo === elemento.grupo) : [elemento];
  visor.mirar({ ...visor.vista, zoom: 1, enfoque: cajaDeElementos(juntos, visor.musicos) });
  if (!camaraActiva) camaraActiva = "detalle";
  mostrarCamaras();
});
mostrarCamaras();
// Rótulos, Rejilla y Fotos valen para 3D, Frente y Planta 2D, y se recuerdan en este navegador.
const CLAVE_MOSTRAR = "msound:stage-plot:mostrar";
let preferenciasMostrar: Record<string, boolean> = {};
try {
  const guardadas: unknown = JSON.parse(localStorage.getItem(CLAVE_MOSTRAR) ?? "{}");
  if (guardadas && typeof guardadas === "object") preferenciasMostrar = guardadas as Record<string, boolean>;
} catch { /* Preferencias dañadas: se usan las de fábrica. */ }
for (const [id, propiedad] of [["rotulos-3d", "etiquetas"], ["nombres-3d", "todosLosNombres"], ["guias-3d", "guias"], ["haces-3d", "haces"], ["gente-3d", "gente"], ["fotos-escenario", "fotos"]] as const) {
  const campo = control<HTMLInputElement>(id);
  if (typeof preferenciasMostrar[propiedad] === "boolean" && propiedad !== "haces") {
    campo.checked = preferenciasMostrar[propiedad];
    visor[propiedad] = campo.checked;
  }
  campo.addEventListener("change", () => {
    visor[propiedad] = campo.checked;
    if (propiedad !== "haces") {
      preferenciasMostrar[propiedad] = campo.checked;
      try { localStorage.setItem(CLAVE_MOSTRAR, JSON.stringify(preferenciasMostrar)); } catch { /* La preferencia queda en memoria. */ }
    }
    mostrarCreditos();
    repintar();
    if (propiedad === "fotos") void refrescarFotos();
  });
}
const casillaRealista = control<HTMLInputElement>("realista-3d");
/** Sin tarjeta gráfica los músicos salen en su versión sencilla: se dice por qué y cómo arreglarlo. */
function avisarRespaldo(planta: boolean) {
  const puede = glDisponible(), encendida = control<HTMLInputElement>("realista-3d").checked;
  control("aviso-respaldo").hidden = planta || puede && encendida;
  control("activar-realista").hidden = !puede;
  control("texto-respaldo").textContent = puede ? "Estás viendo el dibujo sencillo: la casilla «Realista» está apagada."
    : "Estás viendo el dibujo sencillo: este navegador no está usando la tarjeta gráfica. Activa la aceleración gráfica en la configuración del navegador y vuelve a abrir M-Sound.";
}
control("activar-realista").addEventListener("click", () => { casillaRealista.checked = true; casillaRealista.dispatchEvent(new Event("change")); });
casillaRealista.checked = preferenciasMostrar.realista !== false;
usarGl(casillaRealista.checked);
casillaRealista.addEventListener("change", () => {
  usarGl(casillaRealista.checked);
  preferenciasMostrar.realista = casillaRealista.checked;
  try { localStorage.setItem(CLAVE_MOSTRAR, JSON.stringify(preferenciasMostrar)); } catch { /* La preferencia queda en memoria. */ }
  avisarRespaldo(false);
  repintar();
});
avisarRespaldo(lienzo3d.hidden === true);
if (!visor.fotos || !visor.etiquetas || !visor.guias || visor.gente || visor.todosLosNombres) { mostrarCreditos(); repintar(); }
const interruptorMusicos = control<HTMLInputElement>("musicos-escenario");
function sincronizarMusicos() {
  visor.musicos = plano.mostrarMusicos ?? true;
  interruptorMusicos.checked = visor.musicos;
  interruptorMusicos.setAttribute("aria-checked", String(visor.musicos));
  control("estado-musicos").textContent = visor.musicos ? "Con músicos" : "Sin músicos";
}
interruptorMusicos.addEventListener("change", () => {
  plano.mostrarMusicos = interruptorMusicos.checked;
  sincronizarMusicos();
  mostrarInspector();
  mostrarCreditos();
  repintar();
  persistir();
});
// Teclas de músicos: M los pone o quita en todos los instrumentos, I solo en el seleccionado y U cambia su apariencia.
const conMusicoPosible = () => plano.elementos.filter(e => posturaDeMusico(e.tipo));
function cambioDeMusicos(mensaje: string) {
  sincronizarMusicos();
  mostrarInspector();
  mostrarCreditos();
  repintar();
  persistir();
  avisar(mensaje);
}
window.addEventListener("keydown", evento => {
  const tecla = evento.key.toLowerCase();
  if (!["m", "i", "u"].includes(tecla) || !teclaDeAtajo(evento) || (evento.repeat && tecla !== "u")) return;
  evento.preventDefault();
  if (tecla === "m") {
    const instrumentos = conMusicoPosible();
    if (!instrumentos.length) { avisar("Ningún equipo del plano admite músico.", true); return; }
    if (visor.musicos && instrumentos.every(tieneMusico)) {
      plano.mostrarMusicos = false;
      cambioDeMusicos("Músicos ocultos en todo el plano.");
    } else {
      plano.mostrarMusicos = true;
      const nuevos = instrumentos.filter(e => !tieneMusico(e));
      for (const e of instrumentos) e.musico = { ...e.musico, visible: true };
      repartirPersonas(plano.elementos, nuevos);
      cambioDeMusicos(`Músico puesto en ${instrumentos.length === 1 ? "el instrumento" : `los ${instrumentos.length} instrumentos`} que lo admiten.`);
    }
    return;
  }
  const e = elementoActual();
  if (!e) { avisar("Selecciona primero un instrumento.", true); return; }
  if (!posturaDeMusico(e.tipo)) { avisar(`${etiquetaElemento(e)} no admite músico.`, true); return; }
  const visible = visor.musicos && tieneMusico(e);
  if (tecla === "i") {
    if (!visor.musicos) plano.mostrarMusicos = true;
    e.musico = { ...e.musico, visible: !visible };
    if (!visible) repartirPersonas(plano.elementos, [e]);
    cambioDeMusicos(visible ? `Músico quitado de ${etiquetaElemento(e)}.` : `Músico puesto en ${etiquetaElemento(e)}.`);
    return;
  }
  if (!visible) { avisar("Este instrumento no tiene músico. Pulsa I para ponerlo.", true); return; }
  const actual = JSON.stringify(aparienciaCompleta(e.musico?.apariencia));
  const indice = aparienciasRapidas.findIndex(a => JSON.stringify(aparienciaCompleta(a)) === actual);
  const n = aparienciasRapidas.length;
  const siguiente = (indice < 0 ? 0 : indice + (evento.shiftKey ? n - 1 : 1)) % n;
  const a = aparienciasRapidas[siguiente];
  e.musico = { ...e.musico, apariencia: { ...a } };
  cambioDeMusicos(`Apariencia ${siguiente + 1} de ${n}: ${siguiente === 0 ? "la inicial" : `diseño «${disenosMusico[siguiente - 1].nombre}»`}.`);
});
// La vista 3D tiene su propio observador: ocultar la planta no debe redibujarla otra vez.
new ResizeObserver(() => { if (!lienzo.hidden) repintar(); }).observe(lienzo);
refrescarPlano();
revisarPlanoActual();
// Conserva los enlaces guardados antes del cambio de navegación.
if (location.hash === "#conectar") control("titulo-canales").scrollIntoView();
if (location.hash === "#entregar") control("titulo-revision").scrollIntoView();
modoSimple = iniciarModoSimple({
  plano: () => plano,
  seleccionado: elementoActual,
  elegir: seleccionar,
  quitar: quitarEquipos,
  puntoEnPlano: (clientX, clientY) => {
    const caja = lienzo.getBoundingClientRect();
    const { x, y } = coordenadasEscenario(marcoPlanta().vista, clientX - caja.left, clientY - caja.top);
    return { x: coordenada(x, plano.ancho, plano.rejilla), y: coordenada(y, plano.fondo, plano.rejilla) };
  },
  repintar,
  insertar(elementos) {
    repartirPersonas(plano.elementos, elementos, true);
    insertarVarios(elementos);
  },
  guardar() {
    actualizarSalidas();
    persistir();
    modoSimple?.refrescar();
    repintar();
  },
});

// El estado con el que se abre la página es el primer punto del historial.
anotarCambio();

// Ya se sabe si abre en planta o en 3D.
arrancado = true;
void pedirMusicos();

// El dibujo usa DM Sans: se repinta cuando la letra ya está lista.
void Promise.all(["600", "700"].map(peso => document.fonts.load(`${peso} 12px 'DM Sans'`))).then(repintar);
