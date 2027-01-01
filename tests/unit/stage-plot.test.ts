import { describe, expect, it } from "vitest";
import { coordenadasEscenario, elementoEnPunto, vistaPlano } from "../../frontend/stage-plot-lienzo.ts";
import { alturaMontada, coordenada, elementoNuevo, gruposEquipo, inventarioPlano, leerPlano, listaCanales, numeroDisponible, planoDemostracion3d, planoEjemplo, planoNuevo, planoVisible, type GrupoEquipo } from "../../frontend/stage-plot-modelo.ts";
import { crearCamara, giroZ, vistaInicial, type Vector } from "../../frontend/stage-plot-espacio.ts";
import { equipo, huellasDeEquipo } from "../../frontend/stage-plot-equipo.ts";
import { elementoBackline, inventarioRider, listasBackline } from "../../frontend/stage-plot-backline.ts";
import { etiquetaElemento } from "../../frontend/stage-plot-modelo.ts";
import { catalogoComercial, nombreComercial } from "../../frontend/stage-plot-marcas.ts";

describe("referencias comerciales", () => {
  it("conserva los modelos al renombrar, distingue cantidades por referencia y guarda el micrófono del canal", () => {
    const plano = planoNuevo();
    const micro = elementoNuevo("micInstrumento", 2, 3);
    micro.etiqueta = "Guitarra izquierda";
    micro.modeloComercial = "Shure SM57";
    const otro = { ...micro, id: "segundo", modeloComercial: "Sennheiser e 609 silver" };
    const kit = elementoNuevo("bateria", 1, 2);
    kit.entradas.push({ canal: 1, senal: "Bombo", microfono: "AKG D112 MkII" });
    plano.elementos.push(micro, otro, { ...micro, id: "tercero" }, kit);
    const abierto = leerPlano(JSON.stringify(plano));
    expect(abierto).toEqual(plano);
    expect(etiquetaElemento(abierto.elementos[0])).toBe("Guitarra izquierda · Shure SM57");
    const inventario = inventarioPlano(abierto).find(grupo => grupo.grupo === "microfonia")!;
    expect(inventario.modelos.map(m => [m.nombre, m.elementos.length])).toEqual([["Sennheiser e 609 silver", 1], ["Shure SM57", 2]]);
    const forma = equipo(micro);
    micro.modeloComercial = otro.modeloComercial;
    expect(equipo(micro)).not.toEqual(forma);
    kit.entradas[0].microfono = "Yamaha YTR-2330";
    expect(() => leerPlano(JSON.stringify(plano))).toThrow("micrófono");
  });
  it("admite cada referencia en su tipo y permite abrir planos anteriores sin asignar marcas", () => {
    const plano = planoNuevo();
    for (const ficha of catalogoComercial) plano.elementos.push({ ...elementoNuevo(ficha.tipo, 1, 1), modeloComercial: nombreComercial(ficha) });
    plano.elementos.push(elementoNuevo("voz", 0, 0));
    expect(leerPlano(JSON.stringify(plano))).toEqual(plano);
    plano.elementos[0].modeloComercial = "HOHNER Corona III";
    expect(() => leerPlano(JSON.stringify(plano))).toThrow("incompatible");
  });
});

describe("capas y backline real", () => {
  it("mantiene cualquier combinación de capas al reabrir el archivo y conserva el inventario completo", () => {
    const plano = planoNuevo();
    const grupos = Object.keys(gruposEquipo) as GrupoEquipo[];
    for (const tipo of ["teclado", "voz", "beam", "criojet", "pa", "truss"] as const) plano.elementos.push(elementoNuevo(tipo, 2, 2));
    for (let combinacion = 0; combinacion < 2 ** grupos.length; combinacion++) {
      plano.capas = grupos.filter((_, i) => combinacion & (1 << i));
      const abierto = leerPlano(JSON.stringify(plano));
      expect(abierto.capas).toEqual(plano.capas);
      expect(planoVisible(abierto).elementos).toHaveLength(plano.capas.length);
      expect(inventarioPlano(abierto).reduce((total, grupo) => total + grupo.cantidad, 0)).toBe(grupos.length);
    }
    expect(() => leerPlano(JSON.stringify({ ...plano, capas: ["desconocida"] }))).toThrow("Capa del escenario desconocida");
  });

  it("contabiliza las piezas del kit, los herrajes incluidos y el redoblante de respaldo del rider", () => {
    const plano = { ...planoNuevo(), rider: "pipe" as const };
    const kit = elementoBackline("pipe", listasBackline.pipe.equipos[0], 4, 3);
    const teclado = elementoBackline("pipe", listasBackline.pipe.equipos.find(e => e.tipo === "teclado")!, 2, 3);
    plano.elementos = [kit, teclado];
    const abierto = leerPlano(JSON.stringify(plano));
    const lista = inventarioRider(abierto)!.equipos;
    expect(lista.find(e => e.nombre === 'Rack tom 10″')).toMatchObject({ colocados: 1, rider: 1, reserva: 0 });
    expect(lista.find(e => e.nombre === 'Redoblante 14″ de respaldo')).toMatchObject({ colocados: 0, rider: 0, reserva: 1 });
    expect(lista.find(e => e.nombre === 'Soporte para redoblante')).toMatchObject({ colocados: 1, rider: 2 });
    expect(lista.find(e => e.nombre === 'Soporte doble en X para teclado')?.colocados).toBe(1);
    expect(lista.find(e => e.nombre === 'Pedal sustain')?.colocados).toBe(1);
    expect(lista.find(e => e.nombre === 'Pedal DW para bombo')).toMatchObject({ colocados: 1, rider: 2 });
    expect(lista.find(e => e.nombre === 'Sabian AAX China 18″')).toMatchObject({ colocados: 1, rider: 1 });
    expect(lista.find(e => e.nombre === 'Soporte para platillo')).toMatchObject({ colocados: 5, rider: 6 });
    // Cinco tambores, el hi-hat y cinco platillos.
    expect(equipo(kit).filter(pieza => pieza.planta === "equipo")).toHaveLength(11);
    expect(abierto.elementos).toHaveLength(2);
  });

  it.each([
    ["elder", 27], ["charanga", 13],
  ] as const)("completa el rider %s al colocar sus equipos y conserva cada uno al reabrir el plano", (rider, total) => {
    const equipos = listasBackline[rider].equipos;
    expect(new Set(equipos.map(e => e.nombre)).size).toBe(equipos.length);
    expect(equipos.reduce((suma, e) => suma + e.cantidad, 0)).toBe(total);
    const incluidos = new Set(equipos.flatMap(e => (e.incluye ?? []).map(([nombre]) => nombre)));
    for (const nombre of incluidos) expect(equipos.some(e => e.nombre === nombre)).toBe(true);
    const plano = { ...planoNuevo(), rider };
    plano.elementos = equipos.filter(e => !incluidos.has(e.nombre))
      .flatMap(e => Array.from({ length: e.cantidad }, () => elementoBackline(rider, e, 3, 3)));
    const abierto = leerPlano(JSON.stringify(plano));
    expect(abierto).toEqual(plano);
    for (const e of abierto.elementos) expect(equipo(e).length).toBeGreaterThan(0);
    for (const e of inventarioRider(abierto)!.equipos) expect([e.nombre, e.colocados]).toEqual([e.nombre, e.rider]);
  });

  it("mueve y gira en bloque las congas y su soporte, conservando la altura independiente del apoyo", () => {
    const referencia = listasBackline.country.equipos.find(e => e.modelo === "lp290b")!;
    const congas = elementoBackline("country", referencia, 0, 0);
    const original = equipo(congas);
    expect(original.filter(pieza => pieza.planta === "equipo")).toHaveLength(2);
    expect(huellasDeEquipo(congas).filter(huella => huella.soporte)).toHaveLength(6);
    const movido = equipo({ ...congas, x: 3, y: 4, z: 0.25, giro: 90 });
    for (const [i, pieza] of original.entries()) {
      const [x, y, z] = pieza.vertices[0];
      expect(movido[i].vertices[0][0]).toBeCloseTo(3 - y);
      expect(movido[i].vertices[0][1]).toBeCloseTo(4 + x);
      expect(movido[i].vertices[0][2]).toBeCloseTo(z + 0.25);
    }
    const alto = (piezas: typeof original) => Math.max(...piezas.flatMap(pieza => pieza.vertices.map(p => p[2])));
    expect(alto(original)).toBeCloseTo(alturaMontada(congas));
    congas.alturaSoporte = 0.35;
    expect(alto(equipo(congas))).toBeCloseTo(0.35 + 0.762);
    expect(Math.min(...equipo(congas).flatMap(pieza => pieza.vertices.map(p => p[2])))).toBeCloseTo(0);
  });

  it("guarda por separado la foto de planta y conserva los planos con una foto de referencia propia", () => {
    const plano = planoNuevo();
    const teclado = elementoNuevo("teclado", 2, 2);
    teclado.foto = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
    teclado.fotoPlanta = "data:image/jpeg;base64,/9j/4AAQSkZJRw==";
    plano.elementos.push(teclado);
    expect(leerPlano(JSON.stringify(plano))).toEqual(plano);
    teclado.fotoPlanta = "https://example.com/equipo.jpg";
    expect(() => leerPlano(JSON.stringify(plano))).toThrow("foto de planta debe ser un JPEG local");
  });
});

describe("archivos editables de Stage Plot Designer", () => {
  it("actualiza el modelo horizontal anterior de la trompeta y conserva su ubicación y las medidas personalizadas", () => {
    const plano = planoNuevo();
    const anterior = { ...elementoNuevo("trompeta", 3, 2), z: 0.25, giro: 32, ancho: 0.24, fondo: 0.63, alto: 0.31 };
    plano.elementos = [anterior];
    expect(leerPlano(JSON.stringify(plano)).elementos[0]).toEqual({ ...anterior, ancho: 0.31, fondo: 0.34, alto: 0.63 });
    anterior.alto = 0.70;
    expect(leerPlano(JSON.stringify(plano)).elementos[0]).toEqual(anterior);
  });

  it("dibuja la base de la trompeta a ras de tarima y la campana por encima", () => {
    const trompeta = elementoNuevo("trompeta", 1, 2);
    const piezas = equipo(trompeta);
    const alturas = piezas.flatMap(pieza => pieza.vertices.map(p => p[2]));
    const borde = piezas.find(pieza => pieza.color === "#e5c077")!;
    expect(Math.min(...alturas)).toBeLessThan(0.04);
    expect(Math.max(...alturas)).toBeGreaterThan(0.59);
    expect(Math.min(...borde.vertices.map(p => p[2]))).toBeGreaterThan(0.065);
    expect(Math.max(...borde.vertices.map(p => p[2]))).toBeLessThan(0.1);
  });
  it("reabre el montaje completo con sus posiciones, notas y canales", () => {
    const plano = planoEjemplo();
    plano.elementos[0].notas = "Llevar base corta para el bombo";
    expect(leerPlano(JSON.stringify(plano))).toEqual(plano);
    expect(listaCanales(plano).map(({ entrada }) => entrada.canal)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(numeroDisponible(plano)).toBe(8);
  });

  it("rechaza versiones futuras y formatos de otras herramientas", () => {
    expect(() => leerPlano(JSON.stringify({ ...planoNuevo(), version: 4 }))).toThrow("versiones 1 a 3");
    expect(() => leerPlano(JSON.stringify({ ...planoNuevo(), formato: "msound-escenario" }))).toThrow("no es un plano");
  });

  it("conserva conflictos de canal para que el usuario los corrija y rechaza posiciones fuera del escenario", () => {
    const plano = planoEjemplo();
    plano.elementos[0].entradas[1].canal = 1;
    expect(listaCanales(leerPlano(JSON.stringify(plano))).slice(0, 2).map(({ entrada }) => entrada.canal)).toEqual([1, 1]);
    plano.elementos[0].x = plano.ancho + 1;
    expect(() => leerPlano(JSON.stringify(plano))).toThrow("Elemento 1: X");
  });

  it("migra archivos 2D sin perder coordenadas ni señales y completa la geometría", () => {
    const anterior = { formato: "msound-stage-plot", version: 1, nombre: "Prueba", ancho: 9, fondo: 5, rejilla: true, notas: "",
      elementos: [{ id: "voz-a", tipo: "voz", etiqueta: "Voz", x: 3, y: 1.3, notas: "Base alta", entradas: [{ canal: 9, senal: "Voz" }] }] };
    const plano = leerPlano(JSON.stringify(anterior));
    expect(plano.version).toBe(3);
    expect(plano.elementos[0]).toMatchObject({ ...anterior.elementos[0], z: 0, giro: 0, alto: 1.7 });
  });

  it("conserva altura, giro, dimensiones y los modelos del montaje 3D", () => {
    const plano = planoDemostracion3d();
    expect(leerPlano(JSON.stringify(plano))).toEqual(plano);
    expect(plano.elementos.find(item => item.tipo === "bateriaMalla")?.z).toBe(0.30);
    plano.elementos[0].z = -1;
    expect(() => leerPlano(JSON.stringify(plano))).toThrow("Z");
  });

  it("guarda una vuelta completa y conserva las orientaciones de archivos anteriores", () => {
    const plano = planoNuevo(), teclado = elementoNuevo("teclado", 3, 2);
    plano.elementos = [teclado];
    const inicio = equipo(teclado)[0].vertices[0];
    for (const giro of [-360, -90, 0, 181, 270, 359, 360]) {
      teclado.giro = giro;
      expect(leerPlano(JSON.stringify(plano)).elementos[0].giro).toBe(giro);
    }
    equipo(teclado)[0].vertices[0].forEach((v, i) => expect(v).toBeCloseTo(inicio[i]));
    teclado.giro = 361;
    expect(() => leerPlano(JSON.stringify(plano))).toThrow("giro");
  });

  it("conserva una foto propia en el plano y rechaza imágenes con rutas remotas", () => {
    const plano = planoNuevo();
    const pedal = elementoNuevo("pedalBombo", 2, 1);
    pedal.foto = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
    plano.elementos.push(pedal);
    expect(leerPlano(JSON.stringify(plano)).elementos[0].foto).toBe(pedal.foto);
    pedal.foto = "https://example.com/equipo.jpg";
    expect(() => leerPlano(JSON.stringify(plano))).toThrow("JPEG local");
  });

  it("agrupa los modelos nuevos por categoría sin perder nombres ni confundir las baterías", () => {
    const plano = planoNuevo();
    const malla = { ...elementoNuevo("bateriaMalla", 3, 4), etiqueta: "Batería principal" };
    plano.elementos = [malla, elementoNuevo("bateriaMalla", 6, 4), elementoNuevo("bateriaCompacta", 3, 1), elementoNuevo("micPinza", 2, 4), elementoNuevo("beam", 1, 4)];
    const inventario = inventarioPlano(leerPlano(JSON.stringify(plano)));
    expect(inventario.map(grupo => [grupo.grupo, grupo.cantidad])).toEqual([["backline", 3], ["microfonia", 1], ["iluminacion", 1]]);
    expect(inventario[0].modelos.find(modelo => modelo.tipo === "bateriaMalla")?.elementos.map(e => e.etiqueta))
      .toEqual(["Batería principal", "Batería electrónica de malla"]);
    expect(inventarioPlano(planoNuevo())).toEqual([]);
  });
});

describe("coordenadas del plano", () => {
  it("ubica el origen al frente izquierdo al cambiar el tamaño de la vista", () => {
    const plano = planoEjemplo();
    const voz = plano.elementos[3];
    for (const [ancho, alto] of [[800, 470], [320, 560]]) {
      const vista = vistaPlano(plano, ancho, alto);
      const frente = vista.arriba + vista.alto;
      expect(coordenadasEscenario(vista, vista.izquierda, frente)).toEqual({ x: 0, y: 0 });
      expect(elementoEnPunto(plano, vista, vista.izquierda + voz.x * vista.escala, frente - voz.y * vista.escala)).toBe(voz);
    }
  });

  it("ajusta a 25 cm cuando se activa la rejilla y mantiene objetos dentro del escenario", () => {
    expect(coordenada(1.14, 5, true)).toBe(1.25);
    expect(coordenada(1.14, 5, false)).toBe(1.14);
    expect(coordenada(7, 3.9, true)).toBe(3.9);
    expect(coordenada(-1, 5, false)).toBe(0);
  });

  it("distingue en planta una caja PA y el sub debajo, sin mover sus coordenadas", () => {
    const plano = planoNuevo();
    const sub = elementoNuevo("sub", 7, 2);
    const caja = { ...elementoNuevo("pa", 7, 2), z: 0.48 };
    plano.elementos = [caja, sub];
    const vista = vistaPlano(plano, 800, 470);
    const centroX = vista.izquierda + caja.x * vista.escala;
    const centroY = vista.arriba + vista.alto - caja.y * vista.escala;
    expect(elementoEnPunto(plano, vista, centroX - 17, centroY)).toBe(sub);
    expect(elementoEnPunto(plano, vista, centroX + 17, centroY)).toBe(caja);
    expect([sub.x, sub.y, caja.x, caja.y]).toEqual([7, 2, 7, 2]);
  });
});

describe("cámara del montaje en metros", () => {
  it("recupera la posición XYZ del equipo al proyectar y arrastrar en su plano", () => {
    const plano = planoDemostracion3d();
    const punto: Vector = [2, 3.75, 1.12];
    for (const [modo, eje] of [["perspectiva", 2], ["frente", 1]] as const) {
      const camara = crearCamara(plano, { ...vistaInicial, modo }, 890, 560);
      const proyeccion = camara.proyectar(punto)!;
      const retorno = camara.desproyectar([proyeccion[0], proyeccion[1]], eje, punto[eje]);
      punto.forEach((valor, indice) => expect(retorno?.[indice]).toBeCloseTo(valor, 8));
    }
    const giro = giroZ([0, -1, 0], 90);
    expect(giro[0]).toBeCloseTo(1);
    expect(giro[1]).toBeCloseTo(0);
  });
});
