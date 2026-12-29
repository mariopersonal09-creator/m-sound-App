// Página Mi cuenta: sesión, planos y escenarios guardados en el backend.

import "./version-nueva.ts";
import * as api from "./api.ts";
import type { MetaDocumento, TipoDocumento } from "./api.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const abierta = $<HTMLDivElement>("c-abierta");
const formulario = $<HTMLFormElement>("c-formulario");
const nombre = $<HTMLInputElement>("c-nombre");
const clave = $<HTMLInputElement>("c-clave");
const cliente = $<HTMLInputElement>("c-cliente");
const direccion = $<HTMLInputElement>("c-direccion");
const mensaje = $<HTMLParagraphElement>("c-mensaje");
const seccionPlanos = $<HTMLElement>("c-seccion-planos");
const seccionEscenarios = $<HTMLElement>("c-seccion-escenarios");
const resultadoAB = $<HTMLDivElement>("c-ab");

function avisar(texto: string, error = false) {
  mensaje.textContent = texto;
  mensaje.dataset.error = String(error);
}

const textoError = (error: unknown) => (error instanceof Error ? error.message : "Algo salió mal.");

function elemento<K extends keyof HTMLElementTagNameMap>(etiqueta: K, texto?: string, clase?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(etiqueta);
  if (texto !== undefined) e.textContent = texto;
  if (clase) e.className = clase;
  return e;
}

function boton(texto: string, accion: () => void | Promise<void>, clase?: string): HTMLButtonElement {
  const b = elemento("button", texto, clase);
  b.type = "button";
  b.addEventListener("click", async () => {
    b.disabled = true;
    try {
      await accion();
    } catch (error) {
      avisar(textoError(error), true);
    } finally {
      b.disabled = false;
    }
  });
  return b;
}

function descargarJson(contenido: unknown, archivo: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(contenido, null, 2)], { type: "application/json;charset=utf-8" }));
  const a = elemento("a");
  a.href = url;
  a.download = archivo;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const nombreArchivo = (texto: string) => texto.replace(/[^\p{L}\p{N} ._-]+/gu, "").trim().replace(/\s+/g, "-") || "documento";

async function mostrarLista(tipo: TipoDocumento) {
  const cuerpo = $<HTMLTableSectionElement>(tipo === "planos" ? "c-planos" : "c-escenarios");
  const documentos = await api.listar(tipo);
  cuerpo.replaceChildren();
  if (!documentos.length) {
    const fila = elemento("tr");
    const celda = elemento("td", tipo === "planos" ? "Todavía no hay planos guardados." : "Todavía no hay escenarios guardados.", "vacio");
    celda.colSpan = 4;
    fila.append(celda);
    cuerpo.append(fila);
    return;
  }
  for (const d of documentos) cuerpo.append(filaDocumento(tipo, d));
}

function filaDocumento(tipo: TipoDocumento, d: MetaDocumento): HTMLTableRowElement {
  const fila = elemento("tr");
  const acciones = elemento("div", undefined, "acciones");
  if (tipo === "planos") {
    const abrir = elemento("a", "Abrir en Stage Plot");
    abrir.href = `./stage-plot.html?nube=${encodeURIComponent(d.id)}`;
    acciones.append(abrir);
  } else {
    acciones.append(boton("Calcular A/B", () => calcular(d)));
  }
  acciones.append(
    boton("Descargar", async () => {
      const { contenido } = await api.leer(tipo, d.id);
      descargarJson(contenido, `${nombreArchivo(d.nombre)}${tipo === "planos" ? ".msound-stage.json" : ".msound.json"}`);
    }),
    boton("Borrar", async () => {
      if (!confirm(`¿Borrar «${d.nombre}» de tu cuenta? No se puede deshacer.`)) return;
      await api.borrar(tipo, d.id, d.revision);
      avisar(`«${d.nombre}» borrado.`);
      await mostrarLista(tipo);
    }, "peligro"),
  );
  const accionesCelda = elemento("td");
  accionesCelda.append(acciones);
  fila.append(elemento("td", d.nombre), elemento("td", api.fechaCorta(d.actualizado)), elemento("td", api.tamano(d.bytes)), accionesCelda);
  return fila;
}

interface FilaRetardo {
  receptorNombre: string;
  antes: { separacion: number; primera: number };
  despues?: { separacion: number; primera: number };
  empateAntes?: boolean;
  empateDespues?: boolean;
}

const ms = (s: number) => `${(s * 1000).toFixed(3).replace(".", ",")} ms`;

async function calcular(d: MetaDocumento) {
  resultadoAB.replaceChildren(elemento("p", `Calculando «${d.nombre}» en el servidor…`, "sub"));
  const r = await api.calcularAB(d.id);
  const titulo = elemento("h3", `Cifras A/B · ${r.escenario.nombre}`);
  if (r.tipo === "retardo") {
    const datos = r.resultado as { nombres: string[]; filas: FilaRetardo[] };
    const conB = datos.filas.some(f => f.despues);
    const tabla = elemento("table");
    const cabecera = elemento("tr");
    for (const t of conB ? ["Receptor", "Separación en A", "Separación en B", "Llega primero en B"] : ["Receptor", "Separación en A", "Llega primero"]) {
      cabecera.append(elemento("th", t));
    }
    tabla.append(cabecera);
    for (const f of datos.filas) {
      const fila = elemento("tr");
      fila.append(elemento("td", f.receptorNombre), elemento("td", ms(f.antes.separacion)));
      if (conB && f.despues) {
        fila.append(elemento("td", ms(f.despues.separacion)), elemento("td", f.empateDespues ? "empate" : datos.nombres[f.despues.primera] ?? "—"));
      } else {
        fila.append(elemento("td", f.empateAntes ? "empate" : datos.nombres[f.antes.primera] ?? "—"));
      }
      tabla.append(fila);
    }
    const envoltura = elemento("div", undefined, "tabla-desplazable");
    envoltura.append(tabla);
    resultadoAB.replaceChildren(titulo, envoltura, elemento("p", "Calculado en el servidor, con el mismo modelo que usa la interfaz.", "procedencia"));
  } else {
    const detalle = elemento("details");
    detalle.append(elemento("summary", "Ver el resultado completo (JSON)"), elemento("pre", JSON.stringify(r.resultado, null, 2)));
    resultadoAB.replaceChildren(titulo, elemento("p", "Comparación de arreglos calculada en el servidor. Para verla con gráficos, abre el escenario en la página Escenario.", "sub"), detalle);
  }
}

async function mostrarSesion() {
  let usuario: api.UsuarioPublico | null;
  try {
    usuario = await api.yo();
  } catch (error) {
    formulario.hidden = true;
    avisar(textoError(error), true);
    return;
  }
  abierta.hidden = !usuario;
  document.body.classList.toggle("acceso", !usuario);
  if (usuario && modo !== "restablecer") $("titulo-cuenta").textContent = "Mi cuenta";
  $("c-perfil").textContent = [usuario?.nombreCompleto, usuario?.correo].filter(Boolean).join(" · ");
  $("c-usuario").textContent = "";
  formulario.hidden = !!usuario && modo !== "restablecer";
  seccionPlanos.hidden = seccionEscenarios.hidden = !usuario;
  resultadoAB.replaceChildren();
  if (!usuario) return;
  $<HTMLElement>("c-usuario").textContent = usuario.usuario;
  $("c-correo").hidden = !servidor.correo;
  $("c-correo-actual").textContent = usuario.correo ?? "sin registrar. Añádelo para poder recuperar tu contraseña.";
  try {
    await Promise.all([mostrarLista("planos"), mostrarLista("escenarios")]);
  } catch (error) {
    avisar(textoError(error), true);
  }
}

type Modo = "entrar" | "crear" | "recuperar" | "restablecer";
const AYUDA_CREAR = "Usuario: de 3 a 32 caracteres (letras sin tilde, números, punto o guion). Contraseña: mínimo 8 caracteres. Te recomendamos una frase larga y única.";
let modo: Modo = "entrar";
let servidor: { correo?: boolean; recuperacion?: boolean } = {};
let codigo = "";

/** Un solo formulario: cada modo muestra sus campos. Los ocultos se desactivan para que no exijan un valor. */
function ponerModo(nuevo: Modo) {
  modo = nuevo;
  $("titulo-cuenta").textContent = { entrar: "Iniciar sesión", crear: "Crear cuenta", recuperar: "Recuperar contraseña", restablecer: "Cambiar contraseña" }[modo];
  const conCorreo = modo === "recuperar" || modo === "crear";
  const ver = (campo: string, entrada: HTMLInputElement, visible: boolean) => {
    $(campo).hidden = entrada.disabled = !visible;
  };
  ver("c-campo-cliente", cliente, modo === "crear");
  ver("c-campo-nombre", nombre, modo === "entrar" || modo === "crear");
  ver("c-campo-clave", clave, modo !== "recuperar");
  ver("c-campo-correo", direccion, conCorreo);
  clave.autocomplete = modo === "entrar" ? "current-password" : "new-password";
  // Solo se exige en contraseñas nuevas: quien ya tenga una corta debe poder entrar.
  clave.minLength = modo === "entrar" ? 0 : 8;
  $("c-texto-clave").textContent = modo === "restablecer" ? "Contraseña nueva" : "Contraseña";
  $("c-entrar").textContent = { entrar: "Entrar", crear: "Crear cuenta", recuperar: "Enviar enlace", restablecer: "Guardar contraseña" }[modo];
  $("c-registrar").textContent = modo === "entrar" ? "Crear cuenta" : "Volver a entrar";
  $("c-olvido").hidden = modo !== "entrar" || !servidor.recuperacion;
  $("c-ayuda").textContent = {
    entrar: "La cuenta es opcional: sirve para guardar tus planos y escenarios en el servidor. Las herramientas funcionan sin ella.",
    crear: AYUDA_CREAR,
    recuperar: "Escribe el correo de tu cuenta. El enlace vence en 30 minutos.",
    restablecer: "Mínimo 8 caracteres. Se cerrarán las sesiones abiertas en otros equipos.",
  }[modo];
}

async function enviarFormulario() {
  const boton = $<HTMLButtonElement>("c-entrar");
  boton.disabled = true;
  try {
    if (modo === "recuperar") {
      await api.recuperar(direccion.value);
      ponerModo("entrar");
      avisar("Si ese correo tiene una cuenta, en unos minutos te llegará un enlace. Revisa también el correo no deseado.");
      return;
    }
    if (modo === "restablecer") {
      const { usuario } = await api.restablecer(codigo, clave.value);
      codigo = clave.value = "";
      ponerModo("entrar");
      nombre.value = usuario;
      avisar("Contraseña cambiada. Ya puedes entrar.");
      await mostrarSesion();
      return;
    }
    const usuario = modo === "entrar" ? await api.entrar(nombre.value, clave.value)
      : await api.registrar(nombre.value, clave.value, direccion.value, cliente.value);
    avisar(modo === "entrar" ? `Hola, ${usuario.usuario}.` : `Cuenta «${usuario.usuario}» creada.`);
    formulario.reset();
    location.replace("./index.html");
  } catch (error) {
    avisar(textoError(error), true);
    if (error instanceof api.ErrorApi && error.campo === "contrasena") clave.focus();
    else if (error instanceof api.ErrorApi && error.campo === "usuario") nombre.focus();
  } finally {
    boton.disabled = false;
  }
}

formulario.addEventListener("submit", evento => {
  evento.preventDefault();
  void enviarFormulario();
});
$<HTMLButtonElement>("c-registrar").addEventListener("click", () => {
  avisar("");
  ponerModo(modo === "entrar" ? "crear" : "entrar");
  clave.value = "";
  (modo === "crear" ? cliente : nombre).focus();
});
$<HTMLButtonElement>("c-olvido").addEventListener("click", () => {
  avisar("");
  ponerModo("recuperar");
  direccion.focus();
});
$<HTMLFormElement>("c-correo-formulario").addEventListener("submit", async evento => {
  evento.preventDefault();
  const nuevo = $<HTMLInputElement>("c-correo-nuevo"), actual = $<HTMLInputElement>("c-correo-clave");
  try {
    const { correo } = await api.cambiarCorreo(nuevo.value, actual.value);
    nuevo.value = "";
    $("c-correo-actual").textContent = correo;
    avisar("Correo de recuperación guardado.");
  } catch (error) {
    avisar(textoError(error), true);
  } finally {
    actual.value = "";
  }
});
$<HTMLButtonElement>("c-salir").addEventListener("click", async () => {
  try {
    await api.salir();
    formulario.reset();
    ponerModo("entrar");
    avisar("Sesión cerrada.");
  } catch (error) {
    avisar(textoError(error), true);
  }
  await mostrarSesion();
});

const subir = $<HTMLInputElement>("c-subir");
subir.addEventListener("change", async () => {
  const archivo = subir.files?.[0];
  subir.value = "";
  if (!archivo) return;
  try {
    if (archivo.size > 5 * 1024 * 1024) throw new Error("El escenario supera el tamaño máximo de 5 MB.");
    let contenido: unknown;
    try {
      contenido = JSON.parse(await archivo.text());
    } catch {
      throw new Error("El archivo no contiene un JSON válido.");
    }
    const documento = await api.crear("escenarios", contenido);
    avisar(`Escenario «${documento.nombre}» guardado en tu cuenta.`);
    await mostrarLista("escenarios");
  } catch (error) {
    const detalles = error instanceof api.ErrorApi && error.detalles?.length ? ` ${error.detalles.slice(0, 3).join(" · ")}` : "";
    avisar(textoError(error) + detalles, true);
  }
});

async function iniciar() {
  servidor = await api.capacidades();
  const enlace = /^#recuperar=([\w-]+)$/.exec(location.hash);
  if (enlace) {
    codigo = enlace[1];
    history.replaceState(null, "", location.pathname); // el código no se queda en la dirección ni en el historial
  }
  ponerModo(enlace ? "restablecer" : "entrar");
  await mostrarSesion();
}

void iniciar();
// El enlace puede abrirse en una pestaña que ya estaba en esta página.
addEventListener("hashchange", () => void iniciar());
