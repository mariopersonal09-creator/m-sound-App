import { describe, expect, it } from "vitest";
import { csvDeConsola, nombreCorto } from "../../frontend/stage-plot-consola.ts";
import { elementoNuevo, leerPlano, MAX_RECINTO, moverCanalEnMezclas, planoNuevo, recortarPlano, type Plano } from "../../frontend/stage-plot-modelo.ts";
import { planoParaCliente } from "../../frontend/stage-plot-presentacion.ts";
import { revisarPlano } from "../../frontend/stage-plot-revision.ts";
import { compararPlanos } from "../../frontend/stage-plot-versiones.ts";

const JPEG = "data:image/jpeg;base64,/9j/4AAQ";
const volver = (plano: object) => leerPlano(JSON.stringify(plano));

function conCanales(): Plano {
  const plano = planoNuevo(), a = elementoNuevo("voz", 2, 2), b = elementoNuevo("voz", 2, 2);
  a.entradas = [{ canal: 1, senal: "Voz líder", microfono: "Shure SM58", fantasma: true }];
  b.entradas = [{ canal: 3, senal: "Guitarra eléctrica 2" }];
  plano.elementos = [a, b];
  plano.salidas = [{ id: "m1", nombre: "Mon 1", tipo: "cuna", destino: "", notas: "", canales: [1, 3] }];
  return plano;
}

describe("logo, textos, recinto y canales de cada mezcla", () => {
  it("se guardan y se leen igual", () => {
    const plano = { ...conCanales(), logo: JPEG, recinto: { imagen: JPEG, x: 5, y: -2, ancho: 30, giro: 90, opacidad: 0.5 }, textos: { horarios: "14:00 Montaje\n20:00 Show" } };
    const leido = volver(plano);
    expect(leido).toMatchObject({ logo: JPEG, recinto: plano.recinto, textos: plano.textos });
    expect(leido.salidas![0].canales).toEqual([1, 3]);
  });
  it("un plano anterior sigue sin esos campos", () => {
    const leido = volver(planoNuevo());
    for (const campo of ["logo", "recinto", "textos"]) expect(leido).not.toHaveProperty(campo);
  });
  it("rechaza imágenes de fuera, muy pesadas y canales imposibles", () => {
    expect(() => volver({ ...planoNuevo(), logo: "https://sitio.com/logo.jpg" })).toThrow(/logo/);
    const recinto = { imagen: JPEG + "A".repeat(MAX_RECINTO), x: 0, y: 0, ancho: 10, giro: 0, opacidad: 1 };
    expect(() => volver({ ...planoNuevo(), recinto })).toThrow(/recinto/);
    const plano = conCanales();
    plano.salidas![0].canales = [1.5];
    expect(() => volver(plano)).toThrow();
  });
  it("ordena los canales de la mezcla y quita repetidos y textos vacíos", () => {
    const plano = conCanales();
    plano.salidas![0].canales = [3, 1, 3];
    expect(volver({ ...plano, textos: { repertorio: "  " } })).not.toHaveProperty("textos");
    expect(volver(plano).salidas![0].canales).toEqual([1, 3]);
  });
  it("el recinto se corre con el área de impresión y no llega al cliente", () => {
    const plano: Plano = { ...planoNuevo(), areaImpresion: { x: 2, y: 1, ancho: 4, fondo: 3 }, recinto: { imagen: JPEG, x: 5, y: 3, ancho: 20, giro: 0, opacidad: 1 }, textos: { hospitalidad: "Agua" } };
    expect(recortarPlano(plano).recinto).toMatchObject({ x: 3, y: 2 });
    expect(planoParaCliente(plano)).not.toHaveProperty("recinto");
    expect(planoParaCliente(plano)).not.toHaveProperty("textos");
  });
  it("los cambios se cuentan al comparar versiones", () => {
    expect(compararPlanos(planoNuevo(), { ...planoNuevo(), textos: { horarios: "1" } }).join()).toContain("horarios");
    const ahora = conCanales();
    ahora.salidas![0].canales = [1];
    expect(compararPlanos({ ...ahora, salidas: conCanales().salidas }, ahora).join()).toContain("monitor");
  });
});

describe("mezclas y cambios de canal", () => {
  it("la mezcla sigue a la señal al renumerarla", () => {
    const plano = conCanales();
    plano.elementos[1].entradas[0].canal = 9;
    moverCanalEnMezclas(plano, 3, 9);
    expect(plano.salidas![0].canales).toEqual([1, 9]);
  });
  it("no adivina si otra entrada conserva el número", () => {
    const plano = conCanales();
    plano.elementos[0].entradas.push({ canal: 3, senal: "Otra" });
    plano.elementos[1].entradas[0].canal = 9;
    moverCanalEnMezclas(plano, 3, 9);
    expect(plano.salidas![0].canales).toEqual([1, 3]);
  });
  it("avisa de un canal que no existe y lo corrige", () => {
    const plano = conCanales();
    plano.salidas![0].canales = [1, 40];
    const aviso = revisarPlano(plano).find(h => h.control === "mezcla-canal-inexistente")!;
    expect(aviso.mensaje).toContain("el canal 40");
    aviso.correccion!.aplicar(plano);
    expect(plano.salidas![0].canales).toEqual([1]);
  });
});

describe("nombres para la consola", () => {
  it("caben en doce letras sin tildes y conservan el final que distingue", () => {
    expect(nombreCorto("Voz líder")).toBe("Voz lider");
    expect(nombreCorto("Piano L")).toBe("Piano L");
    for (const n of ["Guitarra eléctrica 2", "Redoblante abajo", "Overhead izquierdo L", "Contrabajoelectrico", "Coro de la banda uno dos tres"]) expect(nombreCorto(n).length).toBeLessThanOrEqual(12);
    expect(nombreCorto("Guitarra eléctrica 1")).not.toBe(nombreCorto("Guitarra eléctrica 2"));
  });
  it("cada renglón coincide con el canal, con los vacíos en blanco", () => {
    const filas = csvDeConsola({ ...conCanales(), canalesVacios: [5] }).trim().split("\r\n");
    expect(filas).toHaveLength(6);
    expect(filas[1]).toMatch(/^1;"Voz lider";"Voz líder";"Shure SM58";"Sí";.*"M1"$/);
    expect(filas[2]).toBe('2;"";"";"";"";"";""');
    expect(filas[5]).toMatch(/^5;""/);
  });
});
