import { describe, expect, it } from "vitest";
import { escenarios, planoDeEscenario } from "../../frontend/stage-plot-conjuntos.ts";
import { elementoNuevo, planoNuevo, type Elemento, type Plano, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { esDatoFaltante, esHallazgoDeCanales, giroHacia, resumenRevision, revisarPlano as revisarTodo } from "../../frontend/stage-plot-revision.ts";

/** Errores del montaje, sin los datos por completar, que se prueban al final. */
const revisarPlano = (plano: Plano) => revisarTodo(plano).filter(h => !esDatoFaltante(h));
const controles = (plano: Plano) => revisarPlano(plano).map(h => h.control);
const escenario = (id: string) => planoDeEscenario(escenarios.find(e => e.id === id)!);
const buscar = (plano: Plano, etiqueta: string) => {
  const e = plano.elementos.find(x => x.etiqueta === etiqueta);
  if (!e) throw new Error(`No está «${etiqueta}» en ${plano.nombre}`);
  return e;
};
const poner = (plano: Plano, tipo: Tipo, x: number, y: number, extra: Partial<Elemento> = {}) => {
  const e = Object.assign(elementoNuevo(tipo, x, y), extra);
  plano.elementos.push(e);
  return e;
};

describe("revisión del plano: escenarios de la biblioteca", () => {
  it.each(escenarios.map(e => [e.nombre, e.id]))("«%s» no tiene errores", (_, id) => {
    expect(revisarPlano(escenario(id))).toEqual([]);
  });

  it("no modifica el plano que revisa", () => {
    const plano = escenario("banda-5");
    const antes = JSON.stringify(plano);
    revisarPlano(plano);
    expect(JSON.stringify(plano)).toBe(antes);
  });
});

describe("revisión del plano: errores sembrados", () => {
  it("1 · canal repetido (alta) y su corrección deja canales únicos", () => {
    const plano = escenario("trio-acustico");
    buscar(plano, "Voz").entradas[0].canal = buscar(plano, "Mic. amplificador").entradas[0].canal;
    const [hallazgo] = revisarPlano(plano);
    expect(hallazgo).toMatchObject({ control: "canal-repetido", gravedad: "alta" });
    hallazgo.correccion!.aplicar(plano);
    const canales = plano.elementos.flatMap(e => e.entradas.map(x => x.canal));
    expect(new Set(canales).size).toBe(canales.length);
    expect(controles(plano)).toEqual([]);
  });

  it("2 · canal sin nombre de señal (baja)", () => {
    const plano = escenario("trio-acustico");
    buscar(plano, "Voz").entradas[0].senal = "  ";
    expect(revisarPlano(plano)).toEqual([expect.objectContaining({ control: "canal-sin-fuente", gravedad: "baja" })]);
  });

  it("3 · micrófono sin canal (media), salvo que el canal esté en el instrumento que capta", () => {
    const plano = planoNuevo();
    const mic = poner(plano, "micInstrumento", 5, 3);
    expect(controles(plano)).toEqual(["microfono-sin-canal"]);
    const ampli = poner(plano, "ampliGuitarra", 5, 3.9);
    ampli.entradas = [{ canal: 1, senal: "Guitarra" }];
    expect(controles(plano)).toEqual([]);
    mic.entradas = [{ canal: 2, senal: "Guitarra 2" }];
    expect(controles(plano)).toEqual([]);
  });

  it("4 · músicos sin ningún monitor (media)", () => {
    const plano = escenario("trio-acustico");
    plano.elementos = plano.elementos.filter(e => e.tipo !== "monitor");
    expect(controles(plano)).toEqual(["sin-monitores"]);
  });

  it("5 · músico sin monitor (media): la batería sin su monitor", () => {
    const plano = escenario("banda-5");
    plano.elementos = plano.elementos.filter(e => e.etiqueta !== "Monitor batería");
    const hallazgos = revisarPlano(plano);
    expect(hallazgos.map(h => h.control)).toEqual(["musico-sin-monitor"]);
    expect(hallazgos[0].elementos).toEqual([buscar(plano, "Batería").id]);
  });

  it("6 · monitor que no apunta a su músico (media) y su corrección lo gira", () => {
    const plano = escenario("saxo-pista");
    const monitor = buscar(plano, "Monitor saxo");
    monitor.giro = 0;
    expect(controles(plano)).toEqual(["musico-sin-monitor", "monitor-no-apunta"]);
    const hallazgo = revisarPlano(plano).find(h => h.control === "monitor-no-apunta")!;
    expect(hallazgo).toMatchObject({ control: "monitor-no-apunta", gravedad: "media", elementos: [monitor.id, buscar(plano, "Saxofonista").id] });
    hallazgo.correccion!.aplicar(plano);
    expect(Math.abs(((monitor.giro - 180) % 360 + 540) % 360 - 180)).toBeLessThan(20);
    expect(controles(plano)).toEqual([]);
  });

  it("7 · monitor sin músico cerca (baja)", () => {
    const plano = planoNuevo();
    poner(plano, "voz", 2, 1.5, { entradas: [{ canal: 1, senal: "Voz" }] });
    poner(plano, "monitor", 2, 0.75, { giro: 180 });
    poner(plano, "monitor", 9, 5, { etiqueta: "Monitor suelto" });
    expect(controles(plano)).toEqual(["monitor-sin-musico"]);
  });

  it("8 · equipos encimados (alta)", () => {
    const plano = escenario("trio-acustico");
    const guitarra = buscar(plano, "Guitarra");
    poner(plano, "teclado", guitarra.x, guitarra.y);
    expect(revisarPlano(plano)[0]).toMatchObject({ control: "equipos-encimados", gravedad: "alta" });
  });

  it("9 · equipo fuera de la tarima (alta)", () => {
    const plano = escenario("banda-5");
    const pa = buscar(plano, "Sub der.");
    pa.x = plano.ancho + 0.3;
    expect(controles(plano)).toContain("fuera-de-tarima");
    expect(revisarPlano(plano).find(h => h.control === "fuera-de-tarima")!.elementos).toEqual([pa.id]);
  });

  it("10 · PA asimétrico (baja)", () => {
    const plano = escenario("saxo-pista");
    buscar(plano, "PA der.").y += 1;
    expect(controles(plano)).toEqual(["pa-asimetrico"]);
  });

  it("10b · PA en un solo lado (media)", () => {
    const plano = escenario("saxo-pista"), derecho = buscar(plano, "PA der.");
    plano.elementos = plano.elementos.filter(e => e !== derecho);
    const [aviso] = revisarPlano(plano).filter(h => h.control === "pa-asimetrico");
    expect([aviso.gravedad, aviso.mensaje]).toEqual(["media", expect.stringContaining("a la izquierda")]);
    buscar(plano, "PA izq.").x = plano.ancho / 2;
    expect(controles(plano)).not.toContain("pa-asimetrico");
  });

  it("11 · voz delante del PA (alta)", () => {
    const plano = planoNuevo();
    poner(plano, "pa", 2, 3, { etiqueta: "PA izq." });
    poner(plano, "pa", 8, 3, { etiqueta: "PA der." });
    poner(plano, "voz", 2.6, 1.2, { entradas: [{ canal: 1, senal: "Voz" }] });
    poner(plano, "monitor", 2.6, 0.45, { giro: 180 });
    expect(controles(plano)).toEqual(["voz-delante-del-pa"]);
  });

  it("12 · cable más largo que el límite hasta la caja de escenario (media)", () => {
    const plano = planoNuevo();
    plano.ancho = 30;
    const caja = poner(plano, "caja", 0.5, 5.5);
    poner(plano, "micInstrumento", 29, 1, { entradas: [{ canal: 1, senal: "Percusión", patch: { cajaId: caja.id, puerto: 1 } }] });
    expect(controles(plano)).toEqual(["cable-largo"]);
  });

  it("13 · consumo por circuito: excedido (alta), alto (media) y sin circuito (baja)", () => {
    const plano = planoNuevo();
    plano.energia = { voltaje: 120, breaker: 20 };
    poner(plano, "pa", 1, 1, { vatios: 1500, circuito: "C1" });
    poner(plano, "pa", 9, 1, { vatios: 1500, circuito: "C1" });
    poner(plano, "sub", 1, 2.5, { vatios: 2000, circuito: "C2" });
    poner(plano, "sub", 9, 2.5, { vatios: 300 });
    const hallazgos = revisarPlano(plano).filter(h => h.control !== "pa-asimetrico");
    expect(hallazgos.map(h => [h.control, h.gravedad])).toEqual([
      ["circuito-excedido", "alta"], ["circuito-alto", "media"], ["consumo-sin-circuito", "baja"],
    ]);
  });
});

describe("revisión del plano: detalles", () => {
  it("ordena por gravedad y resume la cuenta", () => {
    const plano = escenario("trio-acustico");
    buscar(plano, "Voz").entradas[0].senal = "";
    buscar(plano, "Voz").entradas[0].canal = buscar(plano, "Mic. amplificador").entradas[0].canal;
    const hallazgos = revisarPlano(plano);
    expect(hallazgos.map(h => h.gravedad)).toEqual(["alta", "baja"]);
    expect(resumenRevision(hallazgos)).toBe("2 avisos: 1 alto, 1 bajo.");
    expect(resumenRevision([])).toMatch(/^Sin avisos/);
  });

  it("giroHacia sigue la convención del plano: 0° al público, 180° hacia el fondo", () => {
    expect(giroHacia([0, 1], [0, 0])).toBe(0);
    expect(giroHacia([0, 0], [0, 1])).toBe(180);
    expect(giroHacia([0, 0], [1, 0])).toBe(90);
    expect(giroHacia([0, 0], [-1, 0])).toBe(270);
  });

  it("revisa un plano grande en menos de medio segundo", () => {
    const plano = escenario("salsa");
    const inicio = performance.now();
    revisarPlano(plano);
    expect(performance.now() - inicio).toBeLessThan(500);
  });
});

it("solo los avisos de canales llevan a los canales del equipo", () => {
  const plano = planoNuevo();
  poner(plano, "voz", 4, 2, { entradas: [] });
  const hallazgos = revisarPlano(plano);
  expect(hallazgos.filter(esHallazgoDeCanales).map(h => h.control)).toEqual(["microfono-sin-canal"]);
  expect(hallazgos.length).toBeGreaterThan(1);
});

describe("revisión del plano: datos por completar", () => {
  const faltantes = (plano: Plano) => revisarTodo(plano).filter(esDatoFaltante);
  const nombres = (plano: Plano) => faltantes(plano).map(h => h.control);

  it("un plano vacío no reclama nada", () => expect(revisarTodo(planoNuevo())).toEqual([]));

  it("avisa caja de escenario, consumos y público, todos en gravedad baja", () => {
    const plano = planoNuevo();
    poner(plano, "voz", 5, 2, { entradas: [{ canal: 1, senal: "Voz" }] });
    const monitor = poner(plano, "monitor", 5, 1, { giro: 180 });
    expect(nombres(plano)).toEqual(["sin-caja-escenario", "consumo-sin-anotar", "sin-publico"]);
    expect(faltantes(plano).every(h => h.gravedad === "baja")).toBe(true);
    expect(faltantes(plano)[1].elementos).toEqual([monitor.id]);
  });

  it("cada aviso se va al completar su dato, y poner la caja sin conectarla no basta", () => {
    const plano = planoNuevo();
    const voz = poner(plano, "voz", 5, 2, { entradas: [{ canal: 7, senal: "Voz" }] });
    const monitor = poner(plano, "monitor", 5, 1, { giro: 180 });
    const caja = poner(plano, "caja", 1, 4);
    plano.publico = 10;
    monitor.vatios = 500;
    expect(nombres(plano)).toEqual(["canales-sin-puerto"]);
    expect(faltantes(plano)[0].mensaje).toContain("canal 7");
    voz.entradas[0].patch = { cajaId: caja.id, puerto: 1 };
    expect(nombres(plano)).toEqual([]);
  });

  it("no pide consumo a lo que no se enchufa y resume las listas largas", () => {
    const plano = planoNuevo();
    poner(plano, "atril", 2, 2);
    expect(nombres(plano)).toEqual(["sin-publico"]);
    for (let i = 0; i < 5; i++) poner(plano, "monitor", 1 + i * 2, 1, { etiqueta: `M${i + 1}` });
    expect(faltantes(plano)[0].mensaje).toContain("5 equipos: «M1», «M2», «M3» y 2 más");
  });
});
