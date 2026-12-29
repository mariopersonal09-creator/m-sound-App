import { describe, expect, it } from "vitest";
import { prepararAdiciones } from "../../frontend/stage-plot-asistente.ts";
import { elementoBackline, listasBackline } from "../../frontend/stage-plot-backline.ts";
import { equipo, limitesMontaje, montajeMusico } from "../../frontend/stage-plot-equipo.ts";
import { coordenadasEscenario, elementoEnPunto, vistaPlano } from "../../frontend/stage-plot-lienzo.ts";
import { elementoNuevo, leerPlano, planoNuevo, type Elemento, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { limitesPiezas, opcionesCodo } from "../../frontend/stage-plot-poses.ts";
import { ANTEBRAZO, HUMERO, refinarContorno, unirMangas } from "../../frontend/stage-plot-humano.ts";
import { analizarPlano, encoger, seCruzan, TOLERANCIA_CRUCE } from "../../frontend/banco3d-analisis.ts";
import { giroZ, type Vector } from "../../frontend/stage-plot-espacio.ts";

const casos: [Tipo, "pie" | "sentado"][] = [
  ["bateria","sentado"], ["guitarra","pie"], ["bajo","pie"], ["teclado","pie"],
  ["acordeon","pie"], ["congas","pie"], ["congas","sentado"], ["trompeta","pie"],
  ["percusion","pie"], ["percusion","sentado"], ["congasTres","pie"], ["congasTres","sentado"],
  ["bongo","pie"], ["bongo","sentado"], ["timbales","pie"], ["pad","pie"],
  ["cajaVallenata","sentado"], ["tamborAlegre","sentado"], ["cajon","sentado"],
  ["trombon","pie"], ["saxofon","pie"], ["guacharaca","pie"], ["campana","pie"], ["toys","pie"],
];
it.each(["voz","guitarra","acordeon","teclado","congas","bateriaMalla","saxofonista"] as const)(
  "%s conserva los dos puños y hombros al unir las mangas del visor", tipo => {
    const { cuerpo } = montajeMusico({ ...elementoNuevo(tipo,0,0), musico: { visible:true } })!;
    const vista = unirMangas(cuerpo);
    expect(vista.length).toBe(cuerpo.length-4);
    for (const brazo of cuerpo.filter(p => p.manga === "brazo")) {
      const manga = vista.find(p => p.vertices[0] === brazo.vertices[0])!;
      const inferior = cuerpo[cuerpo.indexOf(brazo)+2];
      expect(manga.vertices.slice(-10)).toEqual(expect.arrayContaining(inferior.vertices.slice(-10)));
      expect(manga.vertices.every(v => v.every(Number.isFinite))).toBe(true);
      expect(manga.caras.filter(f => f.length !== 4)).toHaveLength(2);
    }
  });
const distancia = (a: Vector,b: Vector) => Math.hypot(...a.map((v,i) => v-b[i]));
it.each(["voz","guitarra","acordeon","teclado","congas","bateriaMalla","saxofonista"] as const)(
  "%s mantiene las dos muñecas continuas y sin tapas internas al acercarse", tipo => {
    for (const estatura of [1.2,1.75,2.2]) {
      const m = montajeMusico({ ...elementoNuevo(tipo,0,0), saxo: "tenor", musico: { visible: true, estatura } })!;
      const brazos = m.cuerpo.filter(p => p.unionMuneca === "fin");
      const palmas = m.manos.filter(p => p.unionMuneca === "inicio");
      expect(brazos).toHaveLength(2);
      expect(palmas).toHaveLength(2);
      for (const i of [0,1]) for (const detalle of [false,true]) {
        const a = detalle ? refinarContorno(brazos[i]) : brazos[i];
        const b = detalle ? refinarContorno(palmas[i]) : palmas[i];
        const n = a.anilloSuave!;
        expect(a.vertices.slice(-n)).toEqual(b.vertices.slice(0,n));
        expect(a.caras.some(f => f.every(k => k >= a.vertices.length-n))).toBe(false);
        expect(b.caras.some(f => f.every(k => k < n))).toBe(false);
        expect([...a.vertices,...b.vertices].every(v => v.every(Number.isFinite))).toBe(true);
      }
    }
  });
it("al girar el codo para librar el instrumento mantiene las longitudes y la muñeca fija", () => {
  for (const escala of [.7, 1, 1.25]) {
    const hombro: Vector = [.178, .054, 1.4];
    const muñeca: Vector = [.178, .054 - .37*escala, 1.4 - .28*escala];
    const candidatos = opcionesCodo(hombro, muñeca, [.4, .2, -1], escala);
    expect(candidatos.length).toBeGreaterThan(1);
    for (const codo of candidatos) {
      expect(distancia(hombro,codo)).toBeCloseTo(HUMERO*escala, 6);
      expect(distancia(codo,muñeca)).toBeCloseTo(ANTEBRAZO*escala, 6);
    }
  }
});

it("el detalle de primer plano mantiene los vértices originales y los contactos del músico", () => {
  const figura = montajeMusico({ ...elementoNuevo("acordeon", 0, 0), musico: { visible: true } })!;
  const original = figura.cuerpo.find(p => p.anilloSuave)!;
  const copia = structuredClone(original);
  const detalle = refinarContorno(original);
  expect(detalle.vertices.length).toBe(2 * original.vertices.length);
  expect(detalle.vertices.filter((_,i) => i % 2 === 0)).toEqual(copia.vertices);
  expect(original).toEqual(copia);
});
it.each(["guitarra", "bajo", "acordeon", "teclado", "congas"] as const)(
  "%s conserva los diez dedos y las yemas alcanzan las dos zonas de contacto", tipo => {
    for (const estatura of [1.2, 1.75, 2.2]) {
      const m = montajeMusico({ ...elementoNuevo(tipo, 0, 0), musico: { visible: true, estatura } })!;
      // Cada dedo tiene siete anillos de ocho vértices; el último rodea la yema.
      const dedos = m.manos.filter(p => p.vertices.length === 7 * 8);
      expect(dedos).toHaveLength(10);
      expect(m.manos.every(p => p.vertices.every(v => v.every(Number.isFinite)))).toBe(true);
      m.contactos.forEach((contacto, i) => {
        const yemas = dedos.slice(i * 5, i * 5 + 5).flatMap(p => p.vertices.slice(-8));
        expect(Math.min(...yemas.map(v => distancia(v, contacto)))).toBeLessThan(.033);
      });
    }
  });
const caja = (p: Parameters<typeof limitesPiezas>[0][number]) => limitesPiezas([p]);
const distanciaCaja = (q: Vector,{ min,max }: ReturnType<typeof caja>) =>
  Math.hypot(...q.map((v,i)=>Math.max(min[i]-v,v-max[i],0)));

describe("Músicos en el escenario", () => {
  it("el cajonero toca el frente sin cruzar las piernas con los antebrazos",()=>{
    for(const estatura of [1.2,1.5,1.75,1.95,2.2]){
      const e={...elementoNuevo("cajon",0,0),musico:{estatura,postura:"sentado" as const,apariencia:{pantalon:"#b0322f"}}};
      const {cuerpo,manos,instrumento}=montajeMusico(e)!;
      const piernas=cuerpo.filter(p=>p.color==="#b0322f");
      expect(piernas).toHaveLength(4);
      for(const p of [...cuerpo.filter(p=>p.manga),...manos]){
        expect(piernas.some(l=>seCruzan(l.vertices,p.vertices)),estatura+" m "+p.manga).toBe(false);
      }
      const frente=limitesPiezas(instrumento).min[1];
      const dedos=manos.filter(p=>p.yema && !p.pulgar);
      expect(dedos).toHaveLength(8);
      for(const p of dedos) expect(Math.abs(caja(p).max[1]-frente)).toBeLessThan(.002);
      const detalle=equipo(e,true,true).filter(p=>p.color==="#b0322f");
      expect(detalle).toHaveLength(2);
      for(const p of detalle) expect(p.caras.filter(c=>c.length>4)).toHaveLength(2);
    }
  });
  it("muestra al vocalista de un SM58 guardado, frente a la cápsula, y permite ocultarlo", () => {
    const mic = { ...elementoNuevo("voz", 4, 3), modeloComercial: "Shure SM58", giro: 90 };
    const cargar = (elemento: Elemento) => leerPlano(JSON.stringify({ ...planoNuevo(), elementos: [elemento] })).elementos[0];
    const e = cargar(mic);
    const cantante = montajeMusico(e)!;
    const capsula = caja(cantante.instrumento.at(-1)!);
    expect(cantante.boca[0]).toBeCloseTo((capsula.min[0] + capsula.max[0]) / 2);
    expect(cantante.boca[1] - capsula.max[1]).toBeGreaterThan(.06);
    expect(cantante.boca[1]).toBeLessThan(cantante.coronilla[1]);
    expect(cantante.boca[2]).toBeCloseTo((capsula.min[2] + capsula.max[2]) / 2);
    expect(montajeMusico(e, false)).toBeUndefined();
    expect(montajeMusico(cargar({ ...e, musico: { visible: false } }))).toBeUndefined();
    expect(montajeMusico(cargar({ ...e, modeloComercial: "Sennheiser e 935" }))).toBeUndefined();
  });

  it("conserva el lado de las teclas al mostrar el intérprete en el teclado y en el MONTAGE 8", () => {
    const referencia = listasBackline.pipe.equipos.find(e => e.modelo === "montage")!;
    const instrumentos = [elementoNuevo("teclado", 0, 0), elementoBackline("pipe", referencia, 0, 0)];
    for (const [indice, e] of instrumentos.entries()) {
      e.giro = 90;
      const visibles = { ...e, musico: { visible: true } };
      const montaje = montajeMusico(visibles)!;
      const base = equipo(e);
      expect(equipo(visibles).slice(0, base.length)).toEqual(base);
      const tecla = montaje.instrumento.find(p => p.color === (indice === 0 ? "#e7e5d9" : "#eae7dc"))!;
      const { min, max } = caja(tecla);
      expect((min[1] + max[1]) / 2).toBeGreaterThan(0);
      expect(montaje.coronilla[1]).toBeGreaterThan(max[1]);
      expect(montaje.boca[1]).toBeLessThan(montaje.coronilla[1]);
    }
  });

  it.each(casos)("%s (%s): guarda pose y estatura; respeta planos sin músico", (tipo, postura) => {
    const e = elementoNuevo(tipo, 4, 3);
    const cargar = (elemento: Elemento) => leerPlano(JSON.stringify({ ...planoNuevo(), elementos: [elemento] })).elementos[0];
    expect(cargar(e)).toEqual(e);
    const combinado = { ...e, musico: { postura, estatura: 1.83 } };
    expect(cargar(combinado)).toEqual(combinado);
  });

  it.each(casos)("%s (%s): contactos, holgura del cuerpo y asiento", (tipo, postura) => {
    const e = { ...elementoNuevo(tipo,0,0), musico: { postura } };
    const m = montajeMusico(e)!;
    const instrumentos = m.instrumento.map(caja);
    expect(m.manosCentro).toHaveLength(2);
    m.manosCentro.forEach((p,i) => expect(distancia(p,m.contactos[i])).toBeLessThan(.03));
    for (const p of m.puntas ?? m.contactos) expect(Math.min(...instrumentos.map(b => distanciaCaja(p,b)))).toBeLessThan(.03);
    if (m.puntas) {
      expect(m.baquetas).toHaveLength(2);
      m.baquetas.forEach((p,i) => {
        const mitad = p.vertices.length / 2;
        const centros = [p.vertices.slice(0,mitad),p.vertices.slice(mitad)].map(v => [0,1,2].map(k =>
          v.reduce((s,a)=>s+a[k],0)/v.length) as Vector);
        expect(distancia(centros[0],m.puntas![i])).toBeLessThan(.03);
        // El mango atraviesa la mano y sobresale por detrás del centro de agarre.
        expect(distancia(centros[1],m.manosCentro[i])).toBeCloseTo(.028, 5);
        expect(distancia(centros[0],centros[1])).toBeCloseTo(distancia(centros[0],m.manosCentro[i])+.028, 5);
      });
    }
    if (["trompeta","trombon","saxofon"].includes(tipo)) expect(distancia(m.boca,m.boquilla!)).toBeLessThan(.03);
    // Cuerpo contra instrumento con el detector exacto del banco 3D (GJK con 3 mm de holgura).
    const encogidas = (piezas: typeof m.cuerpo) => piezas.map(p => encoger(p.vertices, TOLERANCIA_CRUCE));
    const objetos = encogidas(m.instrumento);
    expect(encogidas([...m.cuerpo,...m.asiento]).some(a => objetos.some(b => seCruzan(a,b)))).toBe(false);
    // El cajonero se sienta en el propio cajón.
    expect(m.asiento.length > 0).toBe(postura === "sentado" && tipo !== "cajon");
  });

  it.each(casos)("%s (%s): la pose aguanta estaturas de 1,20 a 2,20 m", (tipo, postura) => {
    for (const estatura of [1.2, 1.5, 1.95, 2.2]) {
      const e = { ...elementoNuevo(tipo,5,5), musico: { postura, estatura } };
      const informe = analizarPlano({ ...planoNuevo(), ancho: 10, fondo: 10, elementos: [e] });
      expect(informe.internos, `${estatura} m`).toEqual([]);
      expect(informe.avisos, `${estatura} m`).toEqual([]);
      for (const c of informe.contactos) expect(c.distancia, `${c.que} a ${estatura} m`).toBeLessThanOrEqual(.03);
      const coronilla = montajeMusico(e)!.coronilla[2];
      if (postura === "sentado") expect(coronilla, `${estatura} m`).toBeCloseTo(0, -1);
      else {
        // Quien no alcanza el instrumento se inclina: baja la cabeza, nunca estira los brazos.
        expect(coronilla, `${estatura} m`).toBeLessThan(estatura + .005);
        expect(coronilla, `${estatura} m`).toBeGreaterThan(estatura * .945);
      }
    }
  });

  it("las dos baterías de rider también sitúan las baquetas sobre parches reales", () => {
    for (const rider of ["pipe","country"] as const) {
      const modelo = listasBackline[rider].equipos.find(e => e.tipo === "bateria")!;
      const m = montajeMusico({ ...elementoBackline(rider,modelo,0,0), musico: {} })!;
      const parches = m.instrumento.filter(p => p.golpe).map(caja);
      expect(m.puntas).toHaveLength(2);
      for (const p of m.puntas!) expect(Math.min(...parches.map(b => distanciaCaja(p,b)))).toBeLessThan(.03);
    }
  });

  it("gira la figura con el instrumento y permite seleccionar por fuera de la caja original", () => {
    const e = { ...elementoNuevo("bateriaMalla",0,0), musico: {} };
    const v = equipo(e)[0].vertices[0];
    const primerVertice = giroZ(v,90);
    e.giro = 90;
    expect(equipo(e)[0].vertices[0]).toEqual(primerVertice);
    e.giro = 0;
    Object.assign(e,{ x:4, y:3 });
    const plano = { ...planoNuevo(), elementos: [e] };
    const vista = vistaPlano(plano,900,600), { max } = limitesMontaje(e);
    const [x,y] = [vista.izquierda+e.x*vista.escala,vista.arriba+vista.alto-(e.y+max[1]-.10)*vista.escala];
    expect(coordenadasEscenario(vista,x,y).y).toBeGreaterThan(e.y+e.fondo/2);
    expect(elementoEnPunto(plano,vista,x,y)).toBe(e);
  });

  it("valida instrumentos, estatura y postura y reconoce los pedidos por texto", () => {
    const cargar = (tipo: Tipo,musico: unknown) => leerPlano(JSON.stringify({ ...planoNuevo(), elementos: [{ ...elementoNuevo(tipo,0,0),musico }] }));
    expect(() => cargar("tom",{})).toThrow(/no admite mostrar músico/);
    expect(() => cargar("guitarra",{ postura:"sentado" })).toThrow(/postura/);
    expect(() => cargar("bajo",{ estatura:0 })).toThrow(/estatura/);
    expect(() => cargar("bajo",null)).toThrow(/músico/);
    const tipos = prepararAdiciones("un guitarrista, un bajista y unas congas con músico",planoNuevo()).elementos;
    expect(tipos.map(e=>e.tipo)).toEqual(["guitarra","bajo","congas"]);
    expect(tipos.every(e=>Boolean(e.musico))).toBe(true);
    const regionales = prepararAdiciones("un cajero, un guacharaquero, una tamborera, un cajonero, un timbalero, un bongosero, un percusionista, un trombonista, un saxofón con músico y un multipad con músico",planoNuevo()).elementos;
    expect(regionales.map(e=>e.tipo)).toEqual(["cajaVallenata","guacharaca","tamborAlegre","cajon","timbales","bongo","percusion","trombon","saxofon","pad"]);
    expect(regionales.every(e=>Boolean(e.musico))).toBe(true);
  });
});
