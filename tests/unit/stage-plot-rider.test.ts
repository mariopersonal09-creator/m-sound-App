import { describe, expect, it } from "vitest";
import { listasBackline } from "../../frontend/stage-plot-backline.ts";
import { planoCharanga } from "../../frontend/stage-plot-charanga.ts";
import { listaDeCargue, pendientesDeGuia } from "../../frontend/stage-plot-guia.ts";
import { canalesDeZona, desdeElCentro, posicionesDeZona, zonasDeCerca } from "../../frontend/stage-plot-cerca.ts";
import { usarIdioma } from "../../frontend/stage-plot-idioma.ts";
import { conNumerosDelDocumento, metros } from "../../frontend/stage-plot-lienzo.ts";
import { palabrasDeBusqueda } from "../../frontend/stage-plot-line-array.ts";
import { elementoNuevo, leerPlano, numeroDisponible, planoNuevo, ridersBackline, tipos, type EquipoRider, type Plano, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { planoParaCliente } from "../../frontend/stage-plot-presentacion.ts";
import { revisarPlano } from "../../frontend/stage-plot-revision.ts";
import { estadoDeFila, canalesLibresDelRider, conCanalesVacios, copiarRider, faltaMicrofono, inventarioDelRider, leerCanales, riderDelPlano, seccionDeTipo, textoDeCanales, tiposDeSeccion } from "../../frontend/stage-plot-rider.ts";
import { compararPlanos } from "../../frontend/stage-plot-versiones.ts";

const reabrir = (plano: Plano) => leerPlano(JSON.stringify(plano));
const pide = (nombre: string, tipo: Tipo, cantidad = 1, extra: Partial<EquipoRider> = {}): EquipoRider => ({ nombre, tipo, cantidad, seccion: seccionDeTipo(tipo), ...extra });
const con = (equipos: EquipoRider[], ...elementos: [Tipo, string?][]): Plano => ({ ...planoNuevo(), riderPropio: { nombre: "Mi rider", equipos },
  elementos: elementos.map(([tipo, etiqueta], i) => ({ ...elementoNuevo(tipo, 1 + i, 1), ...(etiqueta ? { etiqueta } : {}) })) });
const colocados = (plano: Plano) => inventarioDelRider(plano)!.equipos.map(e => [e.nombre, e.colocados]);

describe("rider propio", () => {
  it("viaja en el plano con PA, luces, video, respaldos y notas", () => {
    const plano = con([pide("L-Acoustics K2", "lineArray", 16), pide("Beam 7R", "beam", 8, { notas: "En el truss" }), pide("Pantalla central", "led"),
      pide("Consola FOH", "otro", 1, { seccion: "audio" }), pide("SM58", "voz", 2, { reserva: true })]);
    expect(reabrir(plano).riderPropio).toEqual(plano.riderPropio);
  });

  it("reemplaza a la lista de la app y los planos viejos siguen abriendo igual", () => {
    expect(reabrir({ ...con([]), rider: "pipe" }).rider).toBeUndefined();
    expect(reabrir({ ...planoNuevo(), rider: "pipe" }).rider).toBe("pipe");
    expect(reabrir(planoNuevo())).not.toHaveProperty("riderPropio");
  });

  it.each([["nombre", " "], ["tipo", "toString"], ["seccion", "humo"], ["cantidad", 0], ["cantidad", 1.5], ["reserva", "si"]])("rechaza %s = %s", (campo, valor) => {
    const plano = con([{ ...pide("Subs", "sub"), [campo]: valor } as EquipoRider]);
    expect(() => reabrir(plano)).toThrow(/Equipo 1 del rider/);
  });

  it("cada tipo tiene una sección que lo ofrece", () => {
    for (const tipo of Object.keys(tipos) as Tipo[]) expect(tiposDeSeccion(seccionDeTipo(tipo)), tipo).toContain(tipo);
    expect([seccionDeTipo("led"), seccionDeTipo("beam"), seccionDeTipo("lineArray"), seccionDeTipo("pedalBombo")]).toEqual(["video", "luces", "audio", "backline"]);
  });

  it("cuenta por nombre, luego por tipo, y lo de tipo otro solo por nombre", () => {
    const plano = con([pide("Beta 58A", "voz", 1), pide("SM58", "voz", 2), pide("Consola FOH", "otro")], ["voz", "sm58"], ["voz"], ["voz"], ["otro"]);
    expect(colocados(plano)).toEqual([["Beta 58A", 1], ["SM58", 2], ["Consola FOH", 0]]);
    expect(inventarioDelRider(plano)!.equipos[0].porTipo).toBe(true);
    plano.elementos[3].etiqueta = "Consola FOH";
    expect(colocados(plano)[2]).toEqual(["Consola FOH", 1]);
  });

  it("un nombre más largo que la etiqueta del equipo también cuenta", () => {
    const largo = "Consola digital de sala con 48 entradas, 24 salidas y dos fuentes redundantes de poder";
    expect(colocados(con([pide(largo, "otro")], ["otro", largo.slice(0, 70)]))).toEqual([[largo, 1]]);
  });

  it("el respaldo no se cuenta como montado y sale en la lista de cargue", () => {
    const plano = con([pide("SM58 de respaldo", "voz", 2, { reserva: true })], ["voz"]);
    expect(inventarioDelRider(plano)!.equipos[0]).toMatchObject({ colocados: 0, rider: 0, reserva: 2 });
    expect(listaDeCargue(plano)).toContainEqual(expect.objectContaining({ grupo: "respaldo", cantidad: 2, nombre: "SM58 de respaldo" }));
  });

  it.each(ridersBackline)("copiar la lista %s conserva sus equipos y se puede guardar", lista => {
    const copia = copiarRider(lista);
    expect(copia.equipos.map(e => [e.nombre, e.cantidad])).toEqual(listasBackline[lista].equipos.map(e => [e.nombre, e.cantidad]));
    expect(reabrir({ ...planoNuevo(), riderPropio: copia }).riderPropio).toEqual(copia);
  });

  it("copiar el rider de la orquesta da el mismo conteo", () => {
    const plano = planoCharanga(), { rider, ...sinLista } = plano;
    const cuenta = (p: Plano) => Object.fromEntries(inventarioDelRider(p)!.equipos.map(e => [e.nombre, e.colocados]));
    expect(cuenta({ ...sinLista, riderPropio: copiarRider(rider!) })).toEqual(cuenta(plano));
  });

  it("un rider sacado del plano queda completo", () => {
    const plano = planoCharanga();
    delete plano.rider;
    plano.riderPropio = riderDelPlano(plano);
    for (const e of inventarioDelRider(plano)!.equipos) expect(e.colocados, e.nombre).toBe(e.rider);
    expect(reabrir(plano).riderPropio).toEqual(plano.riderPropio);
  });

  it("lo que falta sale en la revisión y en la guía, y no llega al cliente", () => {
    const plano = con([pide("Beam 7R", "beam", 8)], ["beam"]);
    expect(revisarPlano(plano).find(h => h.control === "rider-incompleto")).toMatchObject({ gravedad: "baja", mensaje: expect.stringContaining("Beam 7R (1 de 8)") });
    expect(pendientesDeGuia(plano).some(p => p.texto.includes("Beam 7R, 1 de 8"))).toBe(true);
    expect(JSON.stringify(planoParaCliente(plano))).not.toContain("Mi rider");
  });

  it("los cambios del rider se leen al comparar versiones", () => {
    const antes = con([pide("Beam 7R", "beam", 8)]), despues = con([pide("Beam 7R", "beam", 12)]);
    despues.canalesVacios = [6, 7];
    const cambios = compararPlanos(antes, despues).join("\n");
    expect(cambios).toContain("Beam 7R 8 → 12");
    expect(cambios).toContain("Canales vacíos: ninguno → 6, 7.");
  });
});

describe("canales vacíos", () => {
  it("La orquesta lista los 26 canales, con 6, 7, 8, 21 y 22 vacíos", () => {
    const plano = reabrir(planoCharanga());
    const usados = plano.elementos.flatMap(e => e.entradas.map(({ canal }) => ({ canal, fila: canal }))).sort((a, b) => a.canal - b.canal);
    expect(canalesLibresDelRider(plano)).toEqual([6, 7, 8, 21, 22]);
    expect(conCanalesVacios(usados, canalesLibresDelRider(plano), c => c)).toEqual(Array.from({ length: 26 }, (_, i) => i + 1));
  });

  it("no se asignan solos y avisan si un equipo los usa", () => {
    const plano: Plano = { ...planoNuevo(), canalesVacios: [1, 2] };
    expect(numeroDisponible(plano)).toBe(3);
    plano.elementos.push({ ...elementoNuevo("voz", 1, 1), entradas: [{ canal: 2, senal: "Voz" }] });
    expect(canalesLibresDelRider(plano)).toEqual([1]);
    const aviso = revisarPlano(plano).find(h => h.control === "canal-vacio-usado")!;
    expect(aviso.gravedad).toBe("media");
    aviso.correccion!.aplicar(plano);
    expect(plano.canalesVacios).toEqual([1]);
  });

  it("se escriben como en un rider", () => {
    expect(leerCanales("6-8, 21 y 22")).toEqual([6, 7, 8, 21, 22]);
    expect(leerCanales(" 8 , 6; 6 ")).toEqual([6, 8]);
    expect(leerCanales("")).toEqual([]);
    expect(textoDeCanales([6, 7, 8, 21, 22, 30])).toBe("6-8, 21, 22, 30");
    for (const malo of ["0", "8-6", "seis", "1000"]) expect(() => leerCanales(malo), malo).toThrow(/No entiendo/);
  });

  it("un plano con canales repetidos o desordenados se ordena al abrirlo", () => {
    expect(reabrir({ ...planoNuevo(), canalesVacios: [8, 6, 8] }).canalesVacios).toEqual([6, 8]);
    expect(() => reabrir({ ...planoNuevo(), canalesVacios: [0] })).toThrow(/canal vacío/);
  });
});

describe("documentos y catálogo", () => {
  it("los números van en el idioma del documento y la pantalla sigue en español", () => {
    try {
      usarIdioma("en");
      expect(conNumerosDelDocumento(() => [metros(6.24), metros(1200)])).toEqual(["6.24", "1,200"]);
      expect(metros(6.24)).toBe("6,24");
      expect(() => conNumerosDelDocumento(() => { throw new Error("x"); })).toThrow("x");
      expect(metros(6.24)).toBe("6,24");
    } finally { usarIdioma("es"); }
    expect(conNumerosDelDocumento(() => metros(6.24))).toBe("6,24");
  });

  it("la caja de escenario y la DI se encuentran por su nombre de uso", () => {
    for (const palabra of ["stage", "box", "medusa"]) expect(palabrasDeBusqueda.caja).toContain(palabra);
    for (const palabra of ["directa", "activa", "pasiva"]) expect(palabrasDeBusqueda.di).toContain(palabra);
  });
});

describe("estado del rider en palabras", () => {
  it.each([
    [{ rider: 1, colocados: 1, reserva: 0 }, "Completo", "Complete"],
    [{ rider: 2, colocados: 1, reserva: 0 }, "Falta 1", "1 missing"],
    [{ rider: 8, colocados: 0, reserva: 0 }, "Faltan 8", "8 missing"],
    [{ rider: 1, colocados: 3, reserva: 0 }, "Sobran 2", "2 extra"],
    [{ rider: 0, colocados: 0, reserva: 2 }, "Respaldo", "Spare"],
  ])("%j", (fila, es, en) => { expect(estadoDeFila(fila)).toBe(es); expect(estadoDeFila(fila, true)).toBe(en); });
});

describe("vistas de cerca", () => {
  const plano = planoCharanga(), zonas = zonasDeCerca(plano);
  it("cada instrumento sale en una sola zona y no hay demasiadas", () => {
    const vistos = zonas.flatMap(z => z.principales.map(e => e.id));
    expect(new Set(vistos).size).toBe(vistos.length);
    for (const tipo of ["congas", "timbales", "teclado", "contrabajo", "violin", "trompeta"]) expect(vistos).toContain(plano.elementos.find(e => e.tipo === tipo)!.id);
    expect(plano.elementos.filter(e => e.tipo === "voz" && e.musico?.visible).every(e => vistos.includes(e.id))).toBe(true);
    expect(zonas.length).toBeLessThanOrEqual(6);
  });
  it("todos los canales del escenario salen una vez", () => {
    const lista = zonas.flatMap(z => z.equipos.flatMap(e => e.entradas.map(i => i.canal))).sort((a, b) => a - b);
    expect(lista).toEqual(plano.elementos.flatMap(e => e.entradas.map(i => i.canal)).sort((a, b) => a - b));
  });
  it("las posiciones se miden desde el centro, vistas por el público", () => {
    expect([desdeElCentro(plano, 6.1), desdeElCentro(plano, 5.1), desdeElCentro(plano, 7.6)]).toEqual(["Centro", "1 m izq.", "1,5 m der."]);
    const zona = zonas.find(z => z.principales.some(e => e.tipo === "teclado"))!;
    expect(posicionesDeZona(plano, zona)).toContainEqual({ nombre: "Teclado", lugar: "4,7 m izq. · 2,6 m desde el frente" });
    expect(canalesDeZona(zona)).toContain("15 Key L · 16 Key R");
  });
  it("un plano vacío no agrega páginas", () => { expect(zonasDeCerca({ ...plano, elementos: [] })).toEqual([]); });
});

describe("Lista de canales: columna de micrófono o caja directa", () => {
  const sin = { canal: 1, senal: "Señal" };
  it("solo marca «por definir» lo que necesita micrófono y no lo tiene", () => {
    expect(faltaMicrofono(elementoNuevo("guitarra", 1, 1), sin)).toBe(true);
    expect(faltaMicrofono(elementoNuevo("guitarra", 1, 1), { ...sin, microfono: "Shure SM57" })).toBe(false);
    expect(faltaMicrofono(elementoNuevo("di", 1, 1), sin)).toBe(false);
    expect(faltaMicrofono(elementoNuevo("voz", 1, 1), sin)).toBe(false);
  });
});
