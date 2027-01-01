import { prepararAdiciones } from "../../frontend/stage-plot-asistente.ts";
import { conMicrofonos } from "../../frontend/stage-plot-conjuntos.ts";
import { montajeMusico } from "../../frontend/stage-plot-equipo.ts";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { compararPlanos } from "../../frontend/stage-plot-versiones.ts";
import { describe, expect, it } from "vitest";
import { elementoNuevo, leerPlano, planoNuevo, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { aplicarListaDeCanales, leerLineas, microfonoDeCatalogo, pieDeLista } from "../../frontend/stage-plot-lista.ts";

// Tal como llega al copiar la tabla de un PDF: columnas separadas por un solo espacio.
const rider = `CH DESCRIPTION MIC TYPE MIC STAND Position
1 Bass AKG D112 Straight Piano Riser
2 Bass DI Countryman Type 85 o Radial JVD N/A Piano Riser
16 T-Bone Beta 58/Sen 421 Boom Brass Riser
17 T-Bone Beta 58/Sen 421 Boom Brass Riser
24 Vocal 1 ( E) Shure UR/58 Boom Floor
30 Talk Back SM 58 FOH`;
const plano = () => ({ ...planoNuevo(), ancho: 12, fondo: 12 });

describe("pie y 48 V de cada canal", () => {
  it("los lee de la lista pegada, con columnas o sin ellas", () => {
    const { lineas } = leerLineas("1 Bombo Beta 52 short boom\n2\tPiano L\tDI\tN/A\t48V\n3 | OH L | KM184 | Boom | +48 V\n4 | Bajo | | Boom\n5 Snare SM57 sin 48V");
    expect(lineas.map(l => [l.senal, l.microfono, pieDeLista(l.atril), l.fantasma])).toEqual([
      ["Bombo", "Beta 52", "jirafaCorta", undefined], ["Piano L", "DI", "ninguno", true], ["OH L", "KM184", "jirafa", true],
      ["Bajo", "", "jirafa", undefined], ["Snare", "SM57", undefined, undefined],
    ]);
  });
  it("quedan en el plano, viajan en el archivo y no se borran si la lista no los nombra", () => {
    const p = plano();
    p.elementos = aplicarListaDeCanales("1 Bombo Beta 52 short boom 48V", p).nuevos;
    aplicarListaDeCanales("1 Bombo Beta 52", p);
    expect(leerPlano(JSON.stringify(p)).elementos[0].entradas[0]).toMatchObject({ canal: 1, pie: "jirafaCorta", fantasma: true });
  });
  it("un plano anterior o con un valor extraño se abre sin ellos", () => {
    const p = plano(), e = elementoNuevo("di", 2, 2);
    e.entradas = [{ canal: 1, senal: "Piano", pie: "toString", fantasma: "sí" } as never, { canal: 2, senal: "Bajo" }];
    p.elementos = [e];
    expect(leerPlano(JSON.stringify(p)).elementos[0].entradas).toEqual([{ canal: 1, senal: "Piano" }, { canal: 2, senal: "Bajo" }]);
  });
  it("la comparación de versiones muestra el cambio", () => {
    const antes = plano(), e = elementoNuevo("di", 2, 2);
    e.entradas = [{ canal: 1, senal: "Piano" }];
    antes.elementos = [e];
    const ahora = structuredClone(antes);
    Object.assign(ahora.elementos[0].entradas[0], { pie: "mesa", fantasma: true });
    expect(compararPlanos(antes, ahora).join()).toContain("(pie: de mesa, 48 V)");
  });
});

describe("lista de canales de un rider", () => {
  it("separa señal, micrófono y atril aunque lleguen pegados", () => {
    const { lineas, ignoradas } = leerLineas(rider);
    expect(ignoradas).toEqual(["CH DESCRIPTION MIC TYPE MIC STAND Position"]);
    expect(lineas.map(l => [l.canal, l.senal, l.microfono])).toEqual([
      [1, "Bass", "AKG D112"], [2, "Bass", "DI Countryman Type 85 o Radial JVD"], [16, "T-Bone", "Beta 58/Sen 421"],
      [17, "T-Bone", "Beta 58/Sen 421"], [24, "Vocal 1 ( E)", "Shure UR/58"], [30, "Talk Back", "SM 58"],
    ]);
  });
  it("reconoce columnas con tabulador o barra y los micrófonos del catálogo", () => {
    expect(leerLineas("3\tPiano L\tDI\n4 | Piano R | DI").lineas.map(l => [l.senal, l.microfono])).toEqual([["Piano L", "DI"], ["Piano R", "DI"]]);
    expect(["Beta 57 / D22", "SM58 / D-112", "AKG414/SM81", "Sm 58 (vox)", "Shure UR/58"].map(microfonoDeCatalogo))
      .toEqual(["Shure BETA 57A", "Shure SM58", "Shure SM81", "Shure SM58", undefined]);
  });
  it("crea la captación junto a su instrumento y deja un plano que se puede guardar", () => {
    const p = plano();
    p.elementos = [elementoNuevo("trombon", 3, 9), elementoNuevo("trombon", 5, 9)];
    const { nuevos, creados } = aplicarListaDeCanales(rider, p);
    expect(creados).toBe(6);
    expect(nuevos.map(e => e.tipo)).toEqual(["micInstrumento", "di", "micInstrumento", "micInstrumento", "voz", "caja"]);
    expect([nuevos[2].x, nuevos[3].x]).toEqual([3, 5]);
    p.elementos.push(...nuevos);
    expect(leerPlano(JSON.stringify(p)).elementos.flatMap(e => e.entradas.map(x => x.canal)).sort((a, b) => a - b)).toEqual([1, 2, 16, 17, 24, 30]);
  });
  it("entiende las palabras de un rider vallenato", () => {
    const p = plano();
    p.elementos = [elementoNuevo("cajaVallenata", 4, 7), elementoNuevo("guacharaca", 6, 7)];
    const { nuevos } = aplicarListaDeCanales("8 Overheat L e614\n12 Guira Beta 57\n13 Caja Beta 57\n14 Key L D.I\n17 SQ R D.J\n21 Lead D6000\n32 Talback Manager Beta 58", p);
    expect(nuevos.map(e => e.tipo)).toEqual(["micAereo", "micInstrumento", "micInstrumento", "di", "di", "voz", "caja"]);
    expect([nuevos[1].x, nuevos[2].x]).toEqual([6, 4]);
    expect(nuevos[3].entradas[0].senal).toBe("Key L");
  });
  it("reconoce los micrófonos del rider vallenato", () => {
    const pares = [["SENNHEISER E602", "Sennheiser e 602-II"], ["SENNHEISER E614", "Sennheiser e 614"], ["SENNHEISER E604", "Sennheiser e 604"],
      ["SHURE ULXD4 DPA 4099", "DPA 4099"], ["SENNHEISER D6000", "Sennheiser SKM 6000"], ["SHURE ULXD4 B58 SHURE", "Shure BETA 58A"]];
    for (const [escrito, esperado] of pares) expect(microfonoDeCatalogo(escrito), escrito).toBe(esperado);
  });
  it("no monta micrófonos encima de equipos ni fuera de su tarima", () => {
    const p = plano();
    const tarima = Object.assign(elementoNuevo("tarima", 6, 7.9), { ancho: 6, fondo: 2.4, alto: 1 });
    const arriba = (tipo: "congas" | "timbales", x: number) => Object.assign(elementoNuevo(tipo, x, 7.3), { z: 1 });
    p.elementos = [tarima, arriba("congas", 4), arriba("timbales", 7)];
    p.elementos.push(...aplicarListaDeCanales("1 Conga Hi SM57\n2 Conga Low SM57\n3 Timbal Hi SM57\n4 Timbal Low SM57\n5 Overheat L e614\n6 Spare SM58", p).nuevos);
    const informe = analizarPlano(p), nuevos = new Set(p.elementos.slice(3).map(e => e.id));
    expect(informe.cruces.filter(c => nuevos.has(c.a) || nuevos.has(c.b))).toEqual([]);
    expect(informe.avisos.filter(a => nuevos.has(a.elemento))).toEqual([]);
    // El overhead sin batería queda con los timbales, no en una orilla.
    const oh = p.elementos.find(e => e.tipo === "micAereo")!;
    expect(Math.hypot(oh.x - 7, oh.y - 7.3)).toBeLessThan(2.5);
  });
  it("al repetirla actualiza los canales sin duplicar equipos", () => {
    const p = plano();
    p.elementos.push(...aplicarListaDeCanales("1 Voz SM58", p).nuevos);
    const otra = aplicarListaDeCanales("1 Voz líder Beta 58", p);
    expect([otra.creados, otra.actualizados, otra.nuevos.length]).toEqual([0, 1, 0]);
    expect(p.elementos[0].entradas[0]).toMatchObject({ canal: 1, senal: "Voz líder", microfono: "Shure BETA 58A" });
  });
  it("no toca el plano si la lista está vacía o repite un canal", () => {
    const p = plano(), antes = JSON.stringify(p);
    expect(() => aplicarListaDeCanales("sin números", p)).toThrow("No encontré canales");
    expect(() => aplicarListaDeCanales("1 Voz\n1 Bajo", p)).toThrow("dos veces");
    expect(JSON.stringify(p)).toBe(antes);
  });
});

describe("micrófono cuando la lista no lo dice", () => {
  it("la voz entra con SM58 y el instrumento con SM57; lo que diga la lista se respeta y la caja directa no lleva", () => {
    const p = plano();
    p.elementos.push(...aplicarListaDeCanales("1 Snare\n2 Bass DI\n3 Guira Beta 57\n25 Coro 1\n26 Coro 2 Beta 58", p).nuevos);
    expect(p.elementos.flatMap(e => e.entradas).sort((a, b) => a.canal - b.canal).map(e => e.microfono))
      .toEqual(["Shure SM57", undefined, "Shure BETA 57A", "Shure SM58", "Shure BETA 58A"]);
    expect(() => leerPlano(JSON.stringify(p))).not.toThrow();
  });
});

describe("cajas directas y nombres cortos de un rider", () => {
  it("la caja directa se reconoce por el nombre del canal o por su modelo, y va junto a quien toca", () => {
    const p = plano();
    p.elementos.push(elementoNuevo("ampliGuitarra", 3, 6), elementoNuevo("guitarra", 8, 3));
    const nuevos = aplicarListaDeCanales("14 GTR 1\tAKG C414\n16 GTR D.I. 1\tRADIAL J78\n17 GTRD.I. 2\tCaja directa\n18 Bass D.I.1", p).nuevos;
    expect(nuevos.map(e => [e.tipo, e.etiqueta])).toEqual([["micInstrumento", "Mic. GTR 1"], ["di", "DI GTR 1"], ["di", "DI GTR 2"], ["di", "DI Bass 1"]]);
    expect(Math.abs(nuevos[0].x - 3)).toBeLessThan(1.5);
    expect(Math.abs(nuevos[1].x - 8)).toBeLessThan(1.5);
    expect(nuevos.slice(1).flatMap(e => e.entradas).some(x => x.microfono)).toBe(false);
  });
  it("hi hat, OHL, banjo y «Tombones» encuentran su equipo", () => {
    const p = plano();
    const banjo = Object.assign(elementoNuevo("guitarra", 9, 5), { etiqueta: "Banjo" });
    p.elementos.push(elementoNuevo("hiHat", 2, 8), elementoNuevo("bombo", 4, 8), elementoNuevo("trombon", 7, 8), banjo);
    const nuevos = aplicarListaDeCanales("4 Hi hat\n8 OHL\n18 Banjo\n21 Tombones 1", p).nuevos;
    expect(nuevos[1].tipo).toBe("micAereo");
    [2, 4, 9, 7].forEach((x, i) => expect(Math.abs(nuevos[i].x - x)).toBeLessThan(1.5));
  });
});

describe("micrófonos del rider de gira", () => {
  it("se reconocen como los escribe el rider", () => {
    expect(["Sennheiser Md 421", "Sennheiser Md4 21", "AKG P170", "AKG C414", "Telefunken M80"].map(microfonoDeCatalogo))
      .toEqual(["Sennheiser MD 421-II", "Sennheiser MD 421-II", "AKG P170", "AKG C414 XLS", "Telefunken M80"]);
  });
});

describe("lista sobre un set de batería completo", () => {
  const conSet = () => { const p = { ...plano(), ancho: 15, fondo: 15 }; p.elementos = [elementoNuevo("bateria", 7.5, 10)]; return p; };
  it("deja redoblante, toms y hi hat junto al set", () => {
    const { nuevos } = aplicarListaDeCanales("1 Kick in Beta 91\n2 Redoblante SM57\n3 Snare top SM57\n4 HH SM81\n5 Hi hat SM81\n6 Tom 1 Beta 56\n7 Floor tom Beta 56\n8 OH-L SM81", conSet());
    for (const e of nuevos) expect(Math.hypot(e.x - 7.5, e.y - 10), e.etiqueta).toBeLessThan(2.4);
  });
  it("toma Whirlwind como caja directa y «Spare Mic» como micrófono", () => {
    const { nuevos } = aplicarListaDeCanales("10 Bajo Whirlwind IMP 2\n27 Spare Mic Proveemos", conSet());
    expect(nuevos.map(e => e.tipo)).toEqual(["di", "micInstrumento"]);
    expect(nuevos[0].entradas[0]).toEqual({ canal: 10, senal: "Bajo" });
  });
  it("el micrófono de reserva es igual al que se pidió para la voz líder o para el instrumento que nombre", () => {
    const reserva = (lista: string) => { const e = aplicarListaDeCanales(lista, plano()).nuevos.find(x => /spare|reserva/i.test(x.etiqueta))!; return [e.tipo, e.entradas[0].microfono]; };
    expect(reserva("1 Coro 1 SM58\n2 Voz lider Beta 58A\n3 Spare Mic Proveemos")).toEqual(["voz", "Shure BETA 58A"]);
    expect(reserva("1 Spare Mic\n2 Lider Proveemos")).toEqual(["voz", "Shure SM58"]);
    expect(reserva("1 Trompeta SM81\n2 Voz SM58\n3 Mic reserva trompeta")).toEqual(["micInstrumento", "Shure SM81"]);
    expect(reserva("1 Voz SM58\n2 Spare Mic Beta 57")[1]).toBe("Shure BETA 57A");
    expect(reserva("1 Trompeta SM81\n2 Spare Mic")).toEqual(["micInstrumento", "Shure SM57"]);
    const nota = aplicarListaDeCanales("1 Voz lider Beta 58A\n2 Spare Mic", plano()).nuevos.at(-1)!.notas;
    expect(nota).toBe("Reserva: igual al de «Voz lider» (CH 1).");
  });
});

describe("cuerdas de un mariachi o una banda popular", () => {
  it("deja la caja directa de vihuela y requintos con quien toca", () => {
    const p = { ...plano(), ancho: 15, fondo: 15 }, en = (x: number, etiqueta: string) => Object.assign(elementoNuevo("guitarra", x, 7), { etiqueta });
    const [vihuela, req1, req2] = [en(3, "Vihuela"), en(7, "Requinto 1"), en(11, "Requinto 2")];
    p.elementos = [req1, req2, vihuela];
    const { nuevos } = aplicarListaDeCanales("14 Vihuela D.I\n15 Requinto 1 D.I\n16 Requinto 2 D.I", p);
    nuevos.forEach((e, i) => expect(Math.hypot(e.x - [vihuela, req1, req2][i].x, e.y - 7), e.etiqueta).toBeLessThan(1.5));
  });
});

describe("vihuela y requinto son instrumentos propios", () => {
  it("se piden por su nombre y entran con caja directa y canal", () => {
    for (const [frase, tipo] of [["vihuela", "vihuela"], ["2 requintos", "requinto"], ["un vihuelista", "vihuela"]] as const) {
      const r = prepararAdiciones(frase, planoNuevo(), false, true);
      expect(r.pendientes, frase).toEqual([]);
      expect(r.elementos.filter(e => e.tipo === tipo).length, frase).toBe(frase.startsWith("2") ? 2 : 1);
      const dis = conMicrofonos(r.elementos, planoNuevo()).filter(e => e.tipo === "di");
      expect(dis.flatMap(e => e.entradas).length, frase).toBe(frase.startsWith("2") ? 2 : 1);
    }
  });
  it("tienen músico en 3D y dibujo en el plano", () => {
    for (const tipo of ["vihuela", "requinto"] as const) {
      const e = elementoNuevo(tipo, 3, 3);
      e.musico = {};
      expect(montajeMusico(e), tipo).toBeDefined();
    }
  });
});

describe("captación de la guitarra acústica", () => {
  const captada = (etiqueta: string, modeloComercial?: string) => {
    const p = plano(), g = Object.assign(elementoNuevo("guitarraClasica", 5, 4), { etiqueta, ...(modeloComercial ? { modeloComercial } : {}) });
    return conMicrofonos([g], p).slice(1).map(e => e.tipo);
  };
  it("la electroacústica va por caja directa y la clásica con micrófono", () => {
    expect([captada("Guitarra electroacústica"), captada("Guitarra acústica Taylor"), captada("Mi guitarra", "Taylor 814ce")]).toEqual([["di"], ["di"], ["di"]]);
    expect([captada("Guitarra clásica"), captada("Guitarra acústica Martin", "Martin D-28")]).toEqual([["micInstrumento"], ["micInstrumento"]]);
  });
});

describe("micrófonos de batería del catálogo", () => {
  it("Beta 91, Beta 56 y TG D57 se reconocen como los escribe un rider", () => {
    expect(["Shure Beta 91", "BETA 91A", "Beta 56", "Beyerdynamic TG D57c", "TGD57"].map(microfonoDeCatalogo))
      .toEqual(["Shure BETA 91A", "Shure BETA 91A", "Shure BETA 56A", "beyerdynamic TG D57", "beyerdynamic TG D57"]);
    expect(leerLineas("3 Tom 1 TG D57 short boom").lineas[0]).toMatchObject({ senal: "Tom 1", microfono: "TG D57" });
  });
});

describe("quién canta cada canal", () => {
  const en = (tipo: Tipo, x: number, y: number, etiqueta: string) => Object.assign(elementoNuevo(tipo, x, y), { etiqueta });
  it("el coro de un músico es de ese músico y el líder, del cantante", () => {
    const p = plano();
    const [lider, req1, req2, vihuela, teclado] = [en("voz", 6, 2, "Ana Ruiz"), en("requinto", 4, 5, "Requinto 1"), en("requinto", 8, 5, "Requinto 2"),
      en("vihuela", 10, 6, "Vihuela"), en("teclado", 2, 4, "Teclado")];
    p.elementos = [req2, req1, vihuela, teclado, lider];
    const r = aplicarListaDeCanales("14 Vihuela Whirlwind IMP 2\n21 Coro 1 Vihuela SM 58/ E 835\n22 Coro 2 Requinto 1 SM 58\n23 Coro 3 Requinto 2 SM 58\n24 Coro 4 Piano SM 58\n26 Lider Proveemos", p);
    expect(r.nuevos.map(e => e.etiqueta)).toEqual(["DI Vihuela", "Coro 1 Vihuela", "Coro 2 Requinto 1", "Coro 3 Requinto 2", "Coro 4 Piano"]);
    expect([vihuela, req1, req2, teclado, lider].map(e => e.entradas.map(x => x.canal))).toEqual([[], [], [], [], [26]]);
    // Cada coro tiene su micrófono, sin otra persona, junto a quien toca.
    [vihuela, req1, req2, teclado].forEach((m, i) => {
      const mic = r.nuevos[i + 1];
      expect([mic.tipo, mic.musico?.visible, mic.entradas[0].canal]).toEqual(["voz", false, 21 + i]);
      expect(Math.hypot(mic.x - m.x, mic.y - m.y)).toBeLessThan(1.3);
    });
    expect(Math.abs(r.nuevos[0].x - 10)).toBeLessThan(1.5);
    expect(lider.entradas[0]).toEqual({ canal: 26, senal: "Lider", microfono: "Shure SM58" });
    expect(lider.notas).toContain("Proveemos");
  });
  it("sin nadie a quien darlo, pone un micrófono; un coro no le quita el canal al cantante", () => {
    const p = plano();
    const lider = en("voz", 6, 2, "Ana Ruiz");
    p.elementos = [lider];
    const r = aplicarListaDeCanales("1 Coro 1\n2 Coro 2 Requinto 3\n3 Lead guitar\n4 Voz lider", p);
    expect(r.nuevos.map(e => e.tipo)).toEqual(["voz", "voz", "micInstrumento"]);
    expect(lider.entradas.map(x => x.canal)).toEqual([4]);
  });
  it("si la lista no se puede aplicar, nadie recibe canal", () => {
    const p = plano();
    p.elementos = [en("voz", 6, 2, "Ana Ruiz")];
    expect(() => aplicarListaDeCanales("1 Lider\n1 Bajo", p)).toThrow();
    expect(p.elementos[0].entradas).toEqual([]);
  });
  it("un condensador o un mini jack sin modelo no se vuelven SM57", () => {
    const { nuevos } = aplicarListaDeCanales("28 Ambiente L Condensador\n30 VIDEO L Mini jack", plano());
    expect(nuevos.map(e => [e.entradas[0].senal, e.entradas[0].microfono])).toEqual([["Ambiente L", undefined], ["VIDEO L", undefined]]);
  });
});
