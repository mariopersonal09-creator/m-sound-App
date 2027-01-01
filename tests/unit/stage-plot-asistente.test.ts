import { describe, expect, it } from "vitest";
import { prepararAdiciones } from "../../frontend/stage-plot-asistente.ts";
import { conMicrofonos } from "../../frontend/stage-plot-conjuntos.ts";
import { medidasPantalla } from "../../frontend/stage-plot-modulos.ts";
import { elementoNuevo, leerPlano, planoNuevo } from "../../frontend/stage-plot-modelo.ts";

describe("asistente de montaje", () => {
  it("aplica el ángulo al equipo indicado en una solicitud con varias referencias", () => {
    const { elementos } = prepararAdiciones("Agrega un teclado a la izquierda girado a 270° y dos monitores a 45 grados", planoNuevo());
    expect(elementos.map(e => e.giro)).toEqual([270, 45, 45]);
  });
  it("interpreta el ejemplo visible, separa unidades y mantiene los modelos al guardar", () => {
    const plano = planoNuevo();
    const { elementos } = prepararAdiciones("Agrega dos Shure SM58 al frente y una batería al fondo", plano);
    expect(plano.elementos).toHaveLength(0);
    expect(elementos.map(e => e.tipo)).toEqual(["voz", "voz", "bateria"]);
    expect(elementos[0].modeloComercial).toBe("Shure SM58");
    expect(elementos[0].y).toBeLessThan(elementos[2].y);
    expect(elementos[0].x).not.toBe(elementos[1].x);
    expect(leerPlano(JSON.stringify({ ...plano, elementos })).elementos).toEqual(elementos);
  });
  it("combina referencias del rider con iluminación y posiciones relativas al público", () => {
    const plano = planoNuevo();
    const { elementos } = prepararAdiciones("Pon el teclado Yamaha Montage 8 a la izquierda del escenario, 2 luces PAR LED a la derecha\ny un acordeón HOHNER Corona III al centro", plano);
    expect(elementos.map(e => e.tipo)).toEqual(["teclado", "parLed", "parLed", "acordeon"]);
    expect(elementos[0].referencia).toContain("Yamaha MONTAGE 8");
    expect(elementos[0].alturaSoporte).toBeGreaterThan(0);
    expect(elementos[0].x).toBeLessThan(elementos[1].x);
  });
  it("distribuye monitores a cada lado y admite equipos personalizados con su nombre original", () => {
    const plano = planoNuevo();
    const { elementos } = prepararAdiciones('2 monitores, uno a cada lado; un «Theremín de Andrés» al fondo y a la derecha', plano);
    expect(elementos.map(e => e.tipo)).toEqual(["monitor", "monitor", "otro"]);
    expect(elementos[0].x).toBeLessThan(plano.ancho * 0.3);
    expect(elementos[1].x).toBeGreaterThan(plano.ancho * 0.7);
    expect(elementos[2].etiqueta).toBe("Theremín de Andrés");
  });
  it("reutiliza un instrumento genérico para una referencia nueva solo al elegir esa opción", () => {
    const orden = "Agrega dos guitarras Suhr Modern al frente y un SM58";
    expect(() => prepararAdiciones(orden, planoNuevo())).toThrow("Agregar equipos");
    const { elementos } = prepararAdiciones(orden, planoNuevo(), true);
    expect(elementos.map(e => e.tipo)).toEqual(["guitarra", "guitarra", "voz"]);
    expect(elementos[0].etiqueta).toBe("guitarras Suhr Modern");
    expect(elementos[2].modeloComercial).toBe("Shure SM58");
  });
  it("admite nombres completos de backline con conjunciones y cantidades pospuestas", () => {
    const { elementos } = prepararAdiciones("Congas LP Classic 11¾″ y 12½″ + microfonos SM 57 x2", planoNuevo());
    expect(elementos).toHaveLength(3);
    expect(elementos[0].referencia).toContain("Congas LP Classic");
    expect(elementos[2].modeloComercial).toBe("Shure SM57");
  });
  it("conserva el plano completo ante texto desconocido, cantidades inválidas o falta de espacio", () => {
    const plano = planoNuevo();
    plano.elementos = [elementoNuevo("monitor", 1, 2)];
    const original = JSON.stringify(plano);
    for (const orden of ["", "un bajo y un aparato desconocido", "quita el bajo", "no agregues una batería", "0 monitores", "250 monitores"])
      expect(() => prepararAdiciones(orden, plano)).toThrow();
    expect(JSON.stringify(plano)).toBe(original);
  });
});

describe("pedidos por partes en el editor", () => {
  it("agrega solo lo conocido y deja cantidades, posición y giro para el segundo paso", () => {
    const plano = planoNuevo();
    const primera = prepararAdiciones("Un SM58 y dos guitarras Suhr Modern al frente, un Theremín Lunar a 30 grados", plano, false, true);
    expect(primera.elementos.map(e => e.modeloComercial)).toEqual(["Shure SM58"]);
    expect(primera.pendientes).toEqual(["dos guitarras Suhr Modern al frente", "un Theremín Lunar a 30 grados"]);
    plano.elementos.push(...primera.elementos);
    const resto = prepararAdiciones(primera.pendientes.join("\n"), plano, true, true);
    expect(resto.elementos.map(e => e.tipo)).toEqual(["guitarra", "guitarra", "otro"]);
    expect(resto.elementos[2].giro).toBe(30);
    expect(resto.elementos[0].y).toBeLessThan(plano.fondo / 2);
    expect(resto.pendientes).toEqual([]);
  });
  it("no inserta nada si todo es desconocido y sigue rechazando cantidades inválidas", () => {
    const plano = planoNuevo();
    expect(prepararAdiciones("un Theremín Lunar", plano, false, true)).toMatchObject({ elementos: [], pendientes: ["un Theremín Lunar"] });
    expect(() => prepararAdiciones("un SM58 y 0 monitores", plano, false, true)).toThrow();
  });
});

describe("palabras de un rider", () => {
  it("entiende trombones, cantantes, voz, atriles y amplificador de bajo", () => {
    const { elementos } = prepararAdiciones("2 trombones, 2 cantantes, 1 corista, 1 voz, 3 atriles, un amplificador de bajo", planoNuevo());
    expect(elementos.map(e => e.tipo)).toEqual(["trombon", "trombon", "voz", "voz", "voz", "voz", "atril", "atril", "atril", "cabezoteBajo"]);
    expect(elementos.filter(e => e.tipo === "voz").map(e => Boolean(e.musico))).toEqual([true, true, true, false]);
  });
});

describe("frases de montaje de un rider", () => {
  it("entiende subwoofers, side fill, in-ear, risers y set de congas", () => {
    const { elementos, pendientes } = prepararAdiciones(
      "2 subwoofers, 2 side fills, 1 sidefill, 5 sistemas de in-ear, 2 risers, 1 sobretarima, 1 set de congas", planoNuevo(), false, true);
    expect(pendientes).toEqual([]);
    expect(elementos.map(e => e.tipo)).toEqual(["sub", "sub", "pa", "pa", "pa", "inEar", "inEar", "inEar", "inEar", "inEar", "tarima", "tarima", "tarima", "congas"]);
    expect(elementos[2].etiqueta).toBe("Side fill");
  });
});

describe("frases de un rider vallenato", () => {
  const pide = (texto: string) => prepararAdiciones(texto, planoNuevo(), false, true);
  it("entiende el backline con marcas y tamaños, y anota lo que quitó", () => {
    const frases = ["1 timbal LP14/15", "1 juego de campanas LP", "1 bombo Yamaya DW, Mapex 22'", "1 redoblante 14'' con base alta",
      "3 bases de platillos Yamaha, DW, Mapex", "1 chaina Sabian, Zildjian 18'", "2 crahs Sabian Zildjian 18'", "1 tom 10'' con base alta",
      "1 floor tom 18'", "1 alfombra negra", "1 set de congas LP Galaxy", "1 soporte doble para congas", "1 planta de bajo Ampeg SVT-810E de 8x10",
      "1 soporte de teclado doble Hercules", "6 monitores de piso originales Meyer Sound"];
    for (const frase of frases) expect(pide(frase).pendientes, frase).toEqual([]);
    const [timbal] = pide("1 timbal LP14/15").elementos;
    expect([timbal.tipo, timbal.notas]).toEqual(["timbales", "Rider: timbal lp14/15"]);
    expect(pide("1 bombo DW y 2 congas").elementos.map(e => e.tipo)).toEqual(["bombo", "congas", "congas"]);
  });
  it("entiende luces, video, PA y los nombres propios del vallenato", () => {
    const tipos = (texto: string) => pide(texto).elementos.map(e => [e.tipo, e.etiqueta]);
    expect(tipos("34 móviles beam").length).toBe(34);
    expect(tipos("14 móviles led whas")[0][0]).toBe("wash");
    expect(tipos("04 strober, 06 mini brutos de 4 bombillas, 10 opti pares frontales").length).toBe(20);
    expect(tipos("2 coros, güira, bombardino")).toEqual([["voz", "Coro"], ["voz", "Coro"], ["guacharaca", "Güira"], ["bombardino", "Bombardino"]]);
    expect(pide("2 coros").elementos.every(e => e.musico)).toBe(true);
    const [pantalla] = pide("1 pantalla de led central de 7 mts de ancho x 4 mts de alto").elementos;
    expect([pantalla.tipo, pantalla.ancho, pantalla.alto]).toEqual(["led", 7, 4]);
    for (const frase of ["1 side fill estéreo", "2 pantallas laterales", "4 cabinas front", "2 escaleras", "3 cámaras"]) expect(pide(frase).pendientes, frase).toEqual([]);
    const lados = pide("1 side fill estéreo").elementos;
    expect(lados.length).toBe(2);
    expect((lados[0].x - 4) * (lados[1].x - 4)).toBeLessThan(0);
  });
});

describe("frases de un rider de gira", () => {
  const pide = (texto: string) => prepararAdiciones(texto, { ...planoNuevo(), ancho: 12, fondo: 10 }, false, true);
  const nombres = (texto: string) => { const r = pide(texto); expect(r.pendientes, texto).toEqual([]); return r.elementos.map(e => [e.tipo, e.etiqueta]); };
  it("lee la batería con número de pieza, medida y base", () => {
    expect(nombres("Bombo de 22” con pedal")).toEqual([["bombo", "Bombo 22″"], ["pedalBombo", "Pedal de bombo"]]);
    expect(nombres("2 bombos de 22” con pedal").map(e => e[0])).toEqual(["bombo", "bombo", "pedalBombo", "pedalBombo"]);
    expect(nombres("Tom 1 10”\nTom 2 12”\nTom floor 14”\nRedoblante con stand 14”\nHi hat con stand")).toEqual(
      [["tom", "Tom 1 10″"], ["tom", "Tom 2 12″"], ["tomPiso", "Floor tom 14″"], ["redoblante", "Redoblante 14″"], ["hiHat", "Hi-hat"]]);
    expect(nombres("1 platillo de 16” crash, 1 platillo de 20” ride")).toEqual([["platillo", "Crash 16″"], ["platillo", "Ride 20″"]]);
  });
  it("no toma por nombre lo que hay entre dos medidas, y respeta los nombres entre comillas", () => {
    expect(nombres('Tom 1 10", Tom 2 12"')).toEqual([["tom", "Tom 1 10″"], ["tom", "Tom 2 12″"]]);
    expect(prepararAdiciones('un "Monitor propio 2" y un bajo', planoNuevo(), true).elementos.map(e => e.etiqueta)).toEqual(["Monitor propio 2", "Bajo"]);
    expect(prepararAdiciones("un “Rack 12” y un bajo", planoNuevo(), true).elementos.map(e => e.etiqueta)).toEqual(["Rack 12", "Bajo"]);
  });
  it("lee medidas de tarimas, tapetes y pantallas", () => {
    const medidas = (t: string) => pide(t).elementos.map(e => [e.tipo, e.ancho, e.fondo, e.alto]);
    expect(medidas("sobretarima de 2,40 x 4,80 a 0,50")).toEqual([["tarima", 2.4, 4.8, 0.5]]);
    expect(medidas("sobretarima de 2,40 x 4,80 a 50 cm")).toEqual([["tarima", 2.4, 4.8, 0.5]]);
    expect(medidas("tapete de 2 x 2 para la batería")[0].slice(0, 3)).toEqual(["alfombra", 2, 2]);
    const [pantalla] = pide("1 pantalla pitch 4 de 4 x 6").elementos;
    expect([pantalla.ancho, pantalla.alto, pantalla.notas]).toEqual([4, 6, "Pitch 4 mm."]);
    // La app dibuja la pantalla por sus módulos: deben dar la misma medida, también si no es múltiplo de 50 cm.
    for (const [ancho, alto] of [[4, 6], [7, 4], [3.2, 1.9], [20, 8]]) {
      const [e] = pide(`1 pantalla de ${ancho} x ${alto}`).elementos;
      expect(medidasPantalla(e.pantalla!).ancho, `${ancho}`).toBeCloseTo(ancho, 2);
      expect(medidasPantalla(e.pantalla!).alto, `${alto}`).toBeCloseTo(alto, 2);
    }
    expect(pide("un riser de 2 x 2 a 45 grados").elementos[0]).toMatchObject({ giro: 45, alto: 0.3 });
  });
  it("nombra la voz líder, sus monitores y las consolas", () => {
    const [voz] = pide("voz líder").elementos;
    expect([voz.tipo, voz.etiqueta, Boolean(voz.musico)]).toEqual(["voz", "Voz líder", true]);
    expect(conMicrofonos([voz], planoNuevo())[0].entradas[0].senal).toBe("Voz líder");
    expect(nombres("2 monitores para el líder, subs side fill, consola de monitores, equipo de bajo Ampeg, 1 regleta")).toEqual(
      [["monitor", "Monitor líder"], ["monitor", "Monitor líder"], ["sub", "Sub side fill"], ["otro", "Consola de monitores"], ["gabineteBajo", "Equipo de bajo Ampeg"], ["energia", "Regleta"]]);
    expect(nombres("2 monitores para el líder y 3 guitarras").map(e => e[0])).toEqual(["monitor", "monitor", "guitarra", "guitarra", "guitarra"]);
    const ambiente = pide("2 micrófonos de ambiente").elementos;
    expect((ambiente[0].x - 6) * (ambiente[1].x - 6)).toBeLessThan(0);
  });
  it("distingue guitarras eléctricas y acústicas por su marca y modelo", () => {
    const guitarras = (t: string) => { const r = pide(t); expect(r.pendientes, t).toEqual([]); return r.elementos.map(e => [e.tipo, e.modeloComercial ?? e.etiqueta]); };
    for (const t of ["guitarra eléctrica Fender Stratocaster", "Stratocaster", "1 strato"]) expect(guitarras(t), t).toEqual([["guitarra", "Fender Stratocaster"]]);
    expect(guitarras("Telecaster, 1 Gibson Les Paul, guitarra eléctrica Ibanez RG550")).toEqual([["guitarra", "Fender Telecaster"], ["guitarra", "Gibson Les Paul"], ["guitarra", "Ibanez RG550"]]);
    expect(guitarras("guitarra electroacústica Taylor")).toEqual([["guitarraClasica", "Guitarra acústica Taylor"]]);
    expect(guitarras("guitarra electroacústica Taylor 814ce, guitarra acústica Martin D-28")).toEqual([["guitarraClasica", "Taylor 814ce"], ["guitarraClasica", "Martin D-28"]]);
    expect(nombres("2 Martin MAC 101")[0][0]).toBe("wash");
  });
  it("reconoce las luces por marca y modelo, y deja pendiente la que no conoce", () => {
    expect(nombres("1 Robe Robin Pointe, 1 Martin MAC 101, 1 Elation SixPar IP 300, 1 Elation Cuepix Blinder WW2, 1 Martin ZR-44")).toEqual(
      [["beam", "Robe Robin Pointe"], ["wash", "Martin MAC 101"], ["parLed", "Elation SixPar IP 300"], ["blinder", "Elation CUEPIX Blinder WW2"], ["maquinaHumo", "Martin ZR-44"]]);
    expect(pide("4 Robe Inventado").pendientes).toHaveLength(1);
  });
  it("las luces del catálogo entran con las medidas de fábrica", () => {
    const medida = (t: string) => { const [e] = pide(t).elementos; return [e.modeloComercial, e.ancho, e.fondo, e.alto]; };
    expect(medida("1 Robe Robin Pointe")).toEqual(["Robe Pointe", .365, .25, .575]);
    expect(medida("1 Martin MAC 101")).toEqual(["Martin MAC 101", .241, .241, .304]);
    expect(medida("1 Elation SixPar IP 200")).toEqual(["Elation SIXPAR 200IP", .313, .157, .3]);
    expect(medida("1 Atomic 3000")).toEqual(["Martin Atomic 3000 DMX", .425, .245, .24]);
    // Un pariente de otro tamaño no se confunde con el del catálogo.
    expect(medida("1 Robe MegaPointe")[0]).toBeUndefined();
  });
  it("pone los puentes en alto y reparte los motores entre ellos", () => {
    const { elementos, pendientes } = pide("6 motores de 1 ton\n1 puente de front de 12 mts\n1 puente de cenital de 12 mts\n1 puente de back de 12 mts\n1 teclado");
    expect(pendientes).toEqual([]);
    const puentes = elementos.filter(e => e.tipo === "truss"), motores = elementos.filter(e => e.etiqueta === "Motor 1 t");
    expect(puentes.map(e => [e.ancho, e.y])).toEqual([[12, 0.5], [12, 5], [12, 9.5]]);
    for (const p of puentes) expect(motores.filter(m => m.y === p.y).map(m => m.x)).toEqual([3, 9]);
    expect(motores.every(m => m.z > 6)).toBe(true);
    const teclado = elementos.find(e => e.tipo === "teclado")!;
    expect([teclado.x, teclado.y]).toEqual([6, 5]);
    expect(pide("2 motores").elementos.every(m => m.z === 0)).toBe(true);
  });
});

describe("luces de un rider", () => {
  it("entiende leko, seguidor, máquina de humo y consola de luces", () => {
    const { elementos, pendientes } = prepararAdiciones("4 lekos, 2 seguidores, 1 máquina de humo, 1 consola de luces", planoNuevo());
    expect(pendientes).toEqual([]);
    expect(elementos.map(e => e.tipo)).toEqual(["leko", "leko", "leko", "leko", "seguidor", "seguidor", "maquinaHumo", "consolaLuces"]);
  });
});

describe("medidas de tarima en el pedido", () => {
  const plano = () => ({ ...planoNuevo(), ancho: 12, fondo: 12 });
  const medidas = (orden: string) => prepararAdiciones(orden, plano()).elementos.filter(e => e.tipo === "tarima").map(e => [e.ancho, e.fondo, e.alto]);
  it("lee ancho, fondo y alto como vienen en un rider", () => {
    expect(medidas("Riser de 9,60 x 4,80")).toEqual([[9.6, 4.8, 0.3]]);
    expect(medidas("(01) sobretarima (riser) 9,60 X 4,80 X 60".slice(5))).toEqual([[9.6, 4.8, 0.6]]);
    expect(medidas("2 risers de 2,44 m por 1,22 m x 40 cm")).toEqual([[2.44, 1.22, 0.4], [2.44, 1.22, 0.4]]);
    expect(medidas("una tarima de 3x2 y un bajo")).toEqual([[3, 2, 0.3]]);
  });
  it("no confunde una cantidad pospuesta y rechaza medidas imposibles", () => {
    expect(prepararAdiciones("monitores x 2", plano()).elementos).toHaveLength(2);
    expect(() => prepararAdiciones("riser de 90 x 48", plano())).toThrow("tarimas");
  });
  it("no aparta los instrumentos de la tarima que se pidió con ellos", () => {
    const { elementos } = prepararAdiciones("un riser de 9,60 x 4,80, un teclado", plano());
    expect([elementos[1].x, elementos[1].y]).toEqual([6, 6]);
  });
});

describe("músicos del pedido escrito", () => {
  it("pone músico a cada instrumento, pero no a equipos ni a un micrófono de voz suelto", () => {
    const { elementos } = prepararAdiciones("un bajo, una batería, un teclado, un amplificador de bajo, 1 voz, 1 cantante", planoNuevo());
    expect(elementos.map(e => Boolean(e.musico))).toEqual([true, true, true, false, false, true]);
  });
});

describe("canales del pedido escrito", () => {
  it("da micrófono o DI y canal libre a cada entrada, sin monitores ni amplificadores", () => {
    const plano = planoNuevo();
    plano.canalesVacios = [2];
    const { elementos } = prepararAdiciones("2 trompetas, un teclado, un amplificador de bajo, 1 voz", plano);
    const todos = conMicrofonos(elementos, plano);
    expect(todos.map(e => e.tipo)).toEqual(["trompeta", "micInstrumento", "trompeta", "micInstrumento", "teclado", "di", "cabezoteBajo", "voz"]);
    expect(todos.flatMap(e => e.entradas.map(x => `${x.canal} ${x.senal}`))).toEqual(
      ["1 Trompeta 1", "3 Trompeta 2", "4 Teclado L", "5 Teclado R", "6 Voz"]);
    expect(todos[0].grupo).toBe(todos[1].grupo);
    expect(todos[2].grupo).not.toBe(todos[0].grupo);
    expect(leerPlano(JSON.stringify({ ...plano, elementos: todos })).elementos).toEqual(todos);

    plano.elementos = todos;
    const mas = conMicrofonos(prepararAdiciones("una trompeta, 2 teclados", plano).elementos, plano);
    expect(mas.flatMap(e => e.entradas.map(x => x.senal))).toEqual(
      ["Trompeta 3", "Teclado 2 L", "Teclado 2 R", "Teclado 3 L", "Teclado 3 R"]);
  });
});

describe("frases del rider de gira", () => {
  const pedir = (f: string) => prepararAdiciones(f, Object.assign(planoNuevo(), { ancho: 19.52, fondo: 14.62 })).elementos;
  it.each([
    ["bombo de 22", "bombo", "Bombo 22″"], ["tom 2 de 14", "tom", "Rack tom 14″"], ["tom de piso de 16", "tomPiso", "Floor tom 16″"],
    ["una base hi-hat", "baseHiHat", ""], ["tres bases para platillos", "basePlatillo", ""], ["sillín de batería", "sillaBateria", ""],
    ["tapete antideslizante", "alfombra", ""], ["2 cajas directas Radial J48", "di", ""], 
    ["guitarra electroacústica", "guitarraClasica", "Guitarra electroacústica"], ["amplificador Roland JC-120", "ampliGuitarra", "Roland JC-120"],
    ["banjo", "banjo", "Banjo"], ["eufonio", "bombardino", "Bombardino"], ["banjista", "banjo", "Banjo"], ["banquillo para el piano", "otro", "Banquillo de piano"], ["11 sillas", "otro", "Silla"],
    ["flicorno", "trompeta", "Flicorno"], ["trombón bajo", "trombon", "Trombón bajo"], ["2 saxofones altos", "saxofonista", ""],
    ["2 saxofones tenores", "saxofonista", ""], ["saxofón barítono", "saxofon", "Saxofón barítono"], ["1 drum fill", "monitor", "Drum fill"],
    ["consola de luces Grand MA3", "consolaLuces", ""], ["6 paneles de video", "led", ""], ["4 cabezas móviles", "wash", "Cabeza móvil"],
  ])("entiende «%s»", (frase, tipo, etiqueta) => {
    const [e] = pedir(frase);
    expect(e.tipo).toBe(tipo);
    if (etiqueta) expect(e.etiqueta).toMatch(etiqueta.includes("″") ? new RegExp(etiqueta.slice(-3)) : etiqueta);
  });
  it("el house mix queda a la distancia escrita, delante de la tarima", () => {
    expect(pedir("house mix a 25 metros")[0].y).toBe(-25);
  });
});
