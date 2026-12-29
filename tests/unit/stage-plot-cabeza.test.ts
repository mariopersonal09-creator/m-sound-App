import { describe, expect, it } from "vitest";
import { claveDeRasgos, esculpir, marcoDeCabeza, modelarCabeza, rasgosDe, sobreLinea, tenderMelena } from "../../frontend/stage-plot-cabeza.ts";
import { montajeMusico, piezasLocales } from "../../frontend/stage-plot-equipo.ts";
import { construirMalla } from "../../frontend/stage-plot-gl-malla.ts";
import { elementoNuevo, estilosCabello, formasRostro, gorros, siluetas, type Apariencia, type Tipo } from "../../frontend/stage-plot-modelo.ts";

const musico = (tipo: Tipo, apariencia: Apariencia = {}, estatura = 1.75) => ({ ...elementoNuevo(tipo, 0, 0), musico: { visible: true, estatura, apariencia } });
const rostroDe = (tipo: Tipo, apariencia: Apariencia = {}, estatura = 1.75) => piezasLocales(musico(tipo, apariencia, estatura), true, true).find(p => p.cabeza)!;
const ancho = (v: number[][], z: number) => 2 * Math.max(...v.filter(p => Math.abs(p[2] - z) < .004).map(p => p[0]));

describe("Cabeza esculpida", { timeout: 30_000 }, () => {
  it("la sonrisa natural conserva los labios juntos y la sonrisa elegida se puede abrir", () => {
    const natural = rostroDe("acordeon").cabeza!;
    const amplia = rostroDe("acordeon", { expresion: "sonriente" }).cabeza!;
    expect(natural.gesto.sonrie).toBe(true);
    expect(rasgosDe(natural.apariencia, natural.gesto).boca.apertura).toBe(0);
    expect(rasgosDe(amplia.apariencia, amplia.gesto).boca.apertura).toBeGreaterThan(0);
    expect(claveDeRasgos(natural)).not.toBe(claveDeRasgos(amplia));
  });

  it("el párpado superior acompaña la mirada hacia el instrumento", () => {
    const {apariencia, gesto} = rostroDe("teclado").cabeza!;
    const centro = rasgosDe(apariencia, {...gesto, mirada: [0, 0]}).ojo;
    const bajo = rasgosDe(apariencia, {...gesto, mirada: [0, -.001]}).ojo;
    expect(bajo.arriba).toBeLessThan(centro.arriba);
    expect(bajo.arriba).toBeGreaterThan(0);
  });

  it.each(siluetas.flatMap(silueta => formasRostro.map(rostro => [silueta, rostro] as const)))("%s de rostro %s tiene proporciones humanas", (silueta, rostro) => {
    const { cara } = modelarCabeza(rostroDe("guitarra", { silueta, rostro }).cabeza!, false);
    expect(cara.v.flat().every(Number.isFinite) && cara.n.flat().every(Number.isFinite)).toBe(true);
    const pomulos = ancho(cara.v, 1.612), quijada = ancho(cara.v, 1.560), craneo = ancho(cara.v, 1.68);
    expect(pomulos).toBeGreaterThan(.125); expect(pomulos).toBeLessThan(.162);
    expect(craneo).toBeGreaterThan(.140); expect(craneo).toBeLessThan(.165);
    expect(quijada).toBeLessThan(pomulos);
    // La mejilla se recoge bajo el pómulo: con el mismo ancho hasta la boca se ve inflada.
    expect(ancho(cara.v, 1.575)).toBeLessThan(pomulos * .95);
    // La nariz es lo que más sobresale y la coronilla conserva la estatura.
    const punta = cara.v.reduce((a, b) => b[1] < a[1] ? b : a);
    expect(Math.abs(punta[0])).toBeLessThan(.003);
    expect(punta[2]).toBeGreaterThan(1.59); expect(punta[2]).toBeLessThan(1.62);
    expect(Math.max(...cara.v.map(p => p[2]))).toBeCloseTo(1.75, 2);
  });

  it.each(siluetas)("el perfil de %s tiene raíz de la nariz, surco del mentón y la proporción media de un rostro real", silueta => {
    const cabeza = rostroDe("teclado", { silueta }).cabeza!, gesto = { ...cabeza.gesto, sonrie: false, canta: false };
    const { cara } = modelarCabeza({ ...cabeza, gesto }, true), { zNariz, zBoca, zMenton } = rasgosDe(cabeza.apariencia, gesto);
    const frente = cara.v.filter(p => Math.abs(p[0]) < .001 && p[1] < -.05);
    const y = (z: number) => frente.reduce((a, b) => Math.abs(b[2] - z) < Math.abs(a[2] - z) ? b : a)[1];
    // Hacia adelante es −y: la frente sigue en la nariz sin retroceder, y el surco queda detrás del labio y del mentón.
    expect(y(1.645)).toBeLessThan(y(1.660) + .0005);
    // El surco es lo más hundido entre el labio inferior y el mentón.
    const surco = frente.filter(p => p[2] > zMenton + .002 && p[2] < zBoca - .012).reduce((p, q) => q[1] > p[1] ? q : p)[2];
    expect(y(surco)).toBeGreaterThan(y(zBoca - .0055) + .003);
    expect(y(surco)).toBeGreaterThan(Math.min(...frente.filter(p => p[2] < surco && p[2] > surco - .012).map(p => p[1])) + .0008);
    // Raíz a base de la nariz sobre base de la nariz a mentón: 0,74 y 0,75 en jóvenes de Cali (PMC7440945).
    const menton = Math.min(...frente.filter(p => p[1] < -.06).map(p => p[2])), hondo = (a: number, b: number) => frente.filter(p => p[2] > a && p[2] < b).reduce((p, q) => q[1] > p[1] ? q : p)[2];
    const base = hondo(zNariz - .012, zNariz), raiz = 1.645, relacion = (raiz - base) / (base - menton);
    expect(relacion).toBeGreaterThan(.70); expect(relacion).toBeLessThan(.86);
    let pelo = 1.68; while (sobreLinea(silueta, 0, -.09, pelo) < 0) pelo += .0005;
    // La frente mide casi lo mismo que la parte baja del rostro.
    expect(pelo - raiz).toBeGreaterThan(.055); expect(pelo - raiz).toBeLessThan(.075);
  });

  it("la cabeza femenina es más angosta y más corta de abajo que la masculina", () => {
    const medir = (silueta: "hombre" | "mujer") => {
      const cabeza = rostroDe("teclado", { silueta }).cabeza!, { cara } = modelarCabeza(cabeza, false), r = rasgosDe(cabeza.apariencia, cabeza.gesto);
      return { pomulos: ancho(cara.v, 1.612), abajo: r.zNariz - r.zMenton, ojos: r.ojo.x - r.ojo.ancho };
    };
    const h = medir("hombre"), m = medir("mujer");
    expect(h.pomulos - m.pomulos).toBeGreaterThan(.003);
    expect(h.abajo - m.abajo).toBeGreaterThan(.003);
    // Entre los lagrimales cabe casi un ojo, como en un rostro real.
    for (const r of [h, m]) { expect(2 * r.ojos).toBeGreaterThan(.0305); expect(2 * r.ojos).toBeLessThan(.0375); }
  });

  it("la mujer tiene frente vertical, ceja sin saliente, quijada en óvalo y cuello delgado", () => {
    const medir = (silueta: "hombre" | "mujer") => {
      const c = rostroDe("teclado", { silueta }).cabeza!, gesto = { ...c.gesto, sonrie: false, canta: false }, f = esculpir(rasgosDe(c.apariencia, gesto), gesto);
      const frente = (z: number) => { let y = -.15; while (f(0, y, z) > 0) y += .0001; return y; };
      const lado = (y: number, z: number) => { let x = .12; while (x > 0 && f(x, y, z) > 0) x -= .0002; return x; };
      return { inclinada: frente(1.700) - frente(1.660), quijada: lado(-.030, 1.560) / lado(-.030, 1.612), menton: lado(-.075, 1.545), cuello: lado(.026, 1.525) };
    };
    const h = medir("hombre"), m = medir("mujer");
    // Hacia atrás es +y: cuánto se devuelve la frente entre la ceja y el nacimiento del pelo.
    expect(m.inclinada).toBeLessThan(.0085); expect(h.inclinada).toBeGreaterThan(m.inclinada + .004);
    expect(m.quijada).toBeLessThan(h.quijada - .08);
    expect(m.menton).toBeLessThan(h.menton * .92);
    expect(m.cuello).toBeLessThan(h.cuello * .85); expect(m.cuello).toBeGreaterThan(h.cuello * .70);
  });

  it.each(siluetas)("%s: la oreja está cerrada en el centro y tiene pliegue, surco y borde", silueta => {
    const { oreja } = modelarCabeza(rostroDe("teclado", { silueta }).cabeza!, true), n = oreja.columnas;
    for (let j = 1; j < n; j++) expect(Math.hypot(...oreja.v[j].map((u, i) => u - oreja.v[0][i]))).toBeLessThan(1e-9);
    const sale = (a: number) => oreja.v.slice(0, 30 * n).reduce((m, p) => Math.hypot(p[1] - .0165 - .0168 * a, p[2] - 1.62) < Math.hypot(m[1] - .0165 - .0168 * a, m[2] - 1.62) ? p : m)[0];
    const pliegue = sale(.39), surco = sale(.72), borde = sale(.91);
    expect(surco).toBeLessThan((pliegue + borde) / 2 - .001);
    expect(pliegue - sale(-.14)).toBeGreaterThan(.006);
    expect([...oreja.v, ...oreja.n].flat().every(Number.isFinite)).toBe(true);
  });

  it.each(siluetas)("%s: el cuello tiene ancho humano, sin pliegues por detrás, y la camisa lo rodea", silueta => {
    const { cara } = modelarCabeza(rostroDe("teclado", { silueta }).cabeza!, true), n = cara.columnas;
    // De 9 a 10,5 cm en la mujer y de 10,5 a 12 cm en el hombre: más delgado, el cuello se ve largo.
    const medio = ancho(cara.v, 1.515);
    expect(medio).toBeGreaterThan(silueta === "mujer" ? .088 : .105); expect(medio).toBeLessThan(silueta === "mujer" ? .105 : .120);
    const r = (p: number[]) => Math.hypot(p[0], p[1] - .025);
    cara.v.forEach((a, i) => {
      if (a[2] > 1.59 || a[2] < 1.53 || a[1] < .015 || a[1] > .045) return;
      const j = i % n, b = cara.v[j === n - 1 ? i - n + 1 : i + 1], c = cara.v[j ? i - 1 : i + n - 1];
      expect(Math.abs(r(b) + r(c) - 2 * r(a))).toBeLessThan(.0004);
    });
    // Donde termina la tela, la piel queda por dentro del borde.
    for (const tipo of ["voz", "guitarra", "saxofon"] as const) {
      const piezas = piezasLocales(musico(tipo, { silueta }), true, true), rostro = piezas.find(p => p.cabeza)!, marco = marcoDeCabeza(rostro);
      const borde = piezas.find(p => p.unionCuello === "fin")!, lados = borde.anilloSuave!, filo = borde.vertices.slice(2 * lados, 3 * lados), centro = [0, 1].map(k => filo.reduce((s, p) => s + p[k], 0) / lados);
      const dentro = (p: number[]) => Math.min(...filo.map((q, i) => {
        const s = filo[(i + 1) % lados], ex = s[0] - q[0], ey = s[1] - q[1], lado = (u: number[]) => ex * (u[1] - q[1]) - ey * (u[0] - q[0]);
        return lado(p) * Math.sign(lado(centro)) / Math.hypot(ex, ey);
      }));
      for (const p of cara.v.filter(p => p[2] > 1.480 && p[2] < 1.488)) expect(dentro(marco.cuello(p as [number, number, number]))).toBeGreaterThan(0);
    }
  });

  it("la piel del cuello sigue sin cortes bajo la oreja", () => {
    for (const rostro of formasRostro) {
      const { cara } = modelarCabeza(rostroDe("teclado", { rostro }).cabeza!, true), n = cara.columnas;
      cara.v.forEach((a, i) => {
        const b = cara.v[i % n === n - 1 ? i - n + 1 : i + 1];
        if (a[2] < 1.59 && a[2] > 1.53 && a[1] > .015 && a[1] < .045) expect(Math.abs(Math.hypot(a[0], a[1] - .025) - Math.hypot(b[0], b[1] - .025))).toBeLessThan(.0015);
      });
    }
  });

  it.each(siluetas)("%s: los labios tienen volumen y el gesto mueve mejillas y mandíbula", silueta => {
    const base = rostroDe("teclado", { silueta }).cabeza!, quieto = { canta: false, sonrie: false, concentrado: false, viento: false, mirada: [0, 0] as [number, number] };
    const con = (expresion: "serena" | "sonriente", gesto = {}) => {
      const g = { ...quieto, ...gesto }, r = rasgosDe({ ...base.apariencia, expresion }, g), f = esculpir(r, g);
      return { r, sale: (x: number, z: number) => { let y = -.15; while (f(x, y, z) > 0) y += .00005; return -y; } };
    };
    const s = con("serena"), risa = con("sonriente", { sonrie: true }), canta = con("serena", { canta: true }), { boca, zBoca } = s.r;
    // La comisura queda más adentro que el labio y que la piel que la rodea en línea recta.
    const c = boca.ancho + .001, z = zBoca + boca.curva;
    expect(s.sale(c, z)).toBeLessThan((s.sale(c - .006, z) + s.sale(c + .006, z)) / 2);
    // Al sonreír la mejilla sale, el párpado de abajo sube y las comisuras se abren.
    expect(risa.sale(.038, 1.611) - s.sale(.038, 1.611)).toBeGreaterThan(.002);
    expect(risa.r.ojo.abajo).toBeLessThan(s.r.ojo.abajo * .75);
    expect(risa.r.boca.ancho).toBeGreaterThan(boca.ancho * 1.08);
    // Al cantar la mandíbula baja y la mejilla se estira hacia adentro.
    expect(s.r.zMenton - canta.r.zMenton).toBeGreaterThan(.005);
    expect(canta.sale(.039, 1.583)).toBeLessThan(s.sale(.039, 1.583) - .001);
  });

  it.each(siluetas)("%s: la piel cambia por zonas y la mejilla no tiene manchas de luz", silueta => {
    const { cara } = modelarCabeza(rostroDe("teclado", { silueta, expresion: "serena", cabello: "sin cabello" }).cabeza!, true);
    const color = (x: number, z: number) => {
      const i = cara.v.reduce((m, p, k) => p[1] < 0 && Math.hypot(p[0] - x, p[2] - z) < Math.hypot(cara.v[m][0] - x, cara.v[m][2] - z) ? k : m, cara.v.findIndex(p => p[1] < 0)), [r, g, b] = cara.color[i];
      return { rojo: r / g, azul: b / r };
    };
    const frente = color(0, 1.690), mejilla = color(.040, 1.609), quijada = color(.030, 1.550);
    expect(mejilla.rojo).toBeGreaterThan(frente.rojo * 1.02);
    expect(mejilla.rojo).toBeGreaterThan(quijada.rojo * 1.02);
    expect(quijada.azul).toBeGreaterThan(frente.azul * 1.02);
    // Entre puntos vecinos de la mejilla la luz gira poco: un salto se vería como una mancha.
    const n = cara.columnas;
    let peor = 1;
    cara.v.forEach((p, i) => {
      const q = i + n, w = i % n === n - 1 ? i - n + 1 : i + 1;
      if (p[1] > 0 || Math.abs(p[0]) < .046 || Math.abs(p[0]) > .062 || p[2] < 1.575 || p[2] > 1.610 || q >= cara.v.length) return;
      for (const k of [q, w]) peor = Math.min(peor, cara.n[i].reduce((s, u, j) => s + u * cara.n[k][j], 0));
    });
    expect(Math.acos(peor) * 180 / Math.PI).toBeLessThan(3);
  });

  it.each(formasRostro)("la boca abierta no rompe la malla en el rostro %s", rostro => {
    for (const tipo of ["voz", "acordeon"] as const) {
      const cabeza = rostroDe(tipo, { rostro, expresion: "sonriente" }).cabeza!, { cara } = modelarCabeza(cabeza, true);
      const { boca, zBoca } = rasgosDe(cabeza.apariencia, cabeza.gesto), n = cara.columnas;
      // Si el labio inferior tapa una fila, dos columnas vecinas caen en superficies distintas.
      for (let i = 0; i < cara.v.length; i++) {
        const a = cara.v[i], b = cara.v[i % n === n - 1 ? i - n + 1 : i + 1];
        if (a[1] < -.08 && Math.abs(a[0]) < boca.ancho * .7 && Math.abs(a[2] - zBoca) < .012) expect(Math.abs(a[2] - b[2])).toBeLessThan(.0018);
      }
    }
  });

  it.each(["guitarra", "voz", "teclado", "cajon", "trompeta", "acordeon"] as const)("sigue la postura de %s en todas las tallas", tipo => {
    for (const estatura of [1.2, 1.75, 2.2]) {
      const rostro = rostroDe(tipo, {}, estatura), { llevar } = marcoDeCabeza(rostro), n = rostro.anilloSuave!;
      let error = 0;
      rostro.cabeza!.neutros.forEach((v, i) => { if (i >= 6 * n) error = Math.max(error, Math.hypot(...llevar(v).map((x, k) => x - rostro.vertices[i][k]))); });
      expect(error).toBeLessThan(1e-9);
    }
  });

  it.each(["trompeta", "trombon", "saxofon"] as const)("los labios quedan junto a la boquilla de %s", tipo => {
    const montaje = montajeMusico(musico(tipo), true, true)!, rostro = montaje.cuerpo.find(p => p.cabeza)!, { llevar } = marcoDeCabeza(rostro);
    const { cara } = modelarCabeza(rostro.cabeza!, true);
    const labio = Math.min(...cara.v.filter(p => Math.abs(p[0]) < .006 && Math.abs(p[2] - 1.575) < .006).map(p => llevar(p)[1]));
    const boquilla = Math.max(...montaje.instrumento.flatMap(p => p.vertices.map(v => v[1])));
    expect(Math.abs(labio - boquilla)).toBeLessThan(.008);
  });

  it.each([false, true])("la melena continúa el cabello sin escalón (cerca: %s)", fina => {
    const piezas = piezasLocales(musico("guitarra", { cabello: "largo" }), true, true), rostro = piezas.find(p => p.cabeza)!, melena = piezas.find(p => p.melena)!;
    const { pelo, alturas } = modelarCabeza(rostro.cabeza!, fina), marco = marcoDeCabeza(rostro);
    const { malla: m, tapada } = tenderMelena(pelo!, alturas!, melena.vertices.map(marco.traer), fina), c = m.columnas;
    expect([...m.v, ...m.n].flat().every(Number.isFinite)).toBe(true);
    const atras = Math.round(c * .75), desde = pelo!.v.findIndex(p => p.every((x, k) => x === m.v[atras][k]));
    // Nace en el mismo punto del cabello y reemplaza lo que queda debajo.
    expect(desde % c).toBe(atras);
    expect(tapada([desde, desde + c])).toBe(true);
    expect(tapada([desde - c, desde])).toBe(false);
    // Por la nuca baja siempre y ningún tramo se sale de golpe.
    for (let k = 1; k < m.filas - 1; k++) {
      const [a, b] = [m.v[(k - 1) * c + atras], m.v[k * c + atras]];
      expect(b[2]).toBeLessThan(a[2]);
      expect(Math.abs(b[1] - a[1])).toBeLessThan(fina ? .006 : .012);
    }
    for (const p of melena.vertices) expect(Math.hypot(...marco.llevar(marco.traer(p)).map((x, k) => x - p[k]))).toBeLessThan(1e-9);
  });

  it.each(estilosCabello.flatMap(cabello => gorros.map(gorro => [cabello, gorro] as const)))("arma la malla con pelo %s y gorro %s", (cabello, gorro) => {
    const malla = construirMalla(piezasLocales(musico("voz", { cabello, gorro }), true, true));
    expect(malla.posicion.every(Number.isFinite) && malla.normal.every(Number.isFinite)).toBe(true);
    expect(malla.indices.every(i => i < malla.posicion.length / 3)).toBe(true);
    expect(malla.max[2]).toBeLessThan(2.05);
  });
});
