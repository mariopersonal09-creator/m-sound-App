import { acusticaDePie, aparienciaCompleta, disenosMusico, posturaDeMusico, tieneMusico, type Apariencia, type Elemento, type Tipo } from "./stage-plot-modelo.ts";

/** Diseños que mejor le quedan a cada instrumento; los demás siguen detrás. */
const gusto: Partial<Record<Tipo, string>> = {
  acordeon: "Vallenato", guacharaca: "Vallenato", cajaVallenata: "Vallenato", tamborAlegre: "Vallenato",
  congas: "Salsa", congasTres: "Salsa", bongo: "Salsa", timbales: "Salsa", campana: "Salsa", percusion: "Salsa", trombon: "Salsa",
  violin: "Gala", viola: "Gala", violonchelo: "Vallenato", contrabajo: "Jazz", guitarraClasica: "Gala", clarinete: "Gala", flauta: "Gala",
  trompeta: "Gala", bombardino: "Vallenato", saxofon: "Jazz", saxofonista: "Jazz", teclado: "Jazz", voz: "Gala",
  guitarra: "Rock", bajo: "Rock", vihuela: "Gala", requinto: "Gala", banjo: "Rock", bateria: "Rock", bateriaMalla: "Rock", bateriaCompacta: "Rock",
};
/** Vestuarios cuya camisa queda a menos de 1,6 a 1 del instrumento, medido en la escena el 2026-12-25: van de últimos. */
const evita: Partial<Record<Tipo, readonly string[]>> = {
  saxofonista: ["Rock", "Salsa", "Casual", "Jazz (mujer)", "Rock (mujer)", "Salsa (mujer)", "Gala (mujer)", "Casual (mujer)"],
  timbales: ["Salsa", "Jazz (mujer)", "Salsa (mujer)", "Gala (mujer)"],
  flauta: ["Salsa", "Casual", "Jazz (mujer)", "Rock (mujer)", "Salsa (mujer)", "Gala (mujer)", "Casual (mujer)"],
  trombon: ["Salsa", "Casual", "Jazz (mujer)", "Rock (mujer)", "Salsa (mujer)", "Gala (mujer)", "Casual (mujer)"],
  percusion: ["Salsa", "Casual", "Jazz (mujer)", "Salsa (mujer)", "Gala (mujer)"],
  guitarraClasica: ["Vallenato", "Jazz", "Rock", "Gala", "Vallenato (mujer)", "Rock (mujer)", "Casual (mujer)"],
  bongo: ["Salsa", "Casual", "Jazz (mujer)", "Rock (mujer)", "Salsa (mujer)", "Gala (mujer)", "Casual (mujer)"],
  violonchelo: ["Rock", "Salsa", "Casual", "Jazz (mujer)", "Rock (mujer)", "Salsa (mujer)", "Gala (mujer)", "Casual (mujer)"],
  saxofon: ["Salsa", "Jazz (mujer)", "Salsa (mujer)", "Gala (mujer)"],
  congasTres: ["Vallenato", "Jazz", "Gala", "Vallenato (mujer)", "Salsa"],
  bateria: ["Rock", "Salsa", "Casual", "Jazz (mujer)", "Rock (mujer)", "Salsa (mujer)", "Gala (mujer)", "Casual (mujer)"],
  violin: ["Salsa", "Jazz (mujer)", "Salsa (mujer)"],
  viola: ["Salsa", "Jazz (mujer)"],
  congas: ["Salsa", "Jazz (mujer)"],
  clarinete: ["Salsa"],
  vihuela: ["Vallenato", "Jazz", "Rock", "Gala", "Vallenato (mujer)", "Casual (mujer)"],
  requinto: ["Vallenato", "Jazz", "Gala", "Vallenato (mujer)"],
};
const rasgos = ["silueta", "piel", "cabello", "colorCabello", "gorro", "corte", "camisa", "camisa"] as const;
const parecido = (a: Required<Apariencia>, b: Required<Apariencia>) => rasgos.filter(r => a[r] === b[r]).length / rasgos.length;
const iguales = (a: Required<Apariencia>, b: Required<Apariencia>) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Da una persona distinta a cada músico nuevo que aún no tiene apariencia: la que menos se parece a los que ya están, y más a los vecinos.
 * No toca a los músicos que ya estaban en el plano ni a quien ya tiene su apariencia. Con `cambiarRepetidos`, también
 * cambia a los nuevos que llegan idénticos a otro, como al agregar dos veces el mismo grupo.
 */
export function repartirPersonas(presentes: readonly Elemento[], nuevos: readonly Elemento[], cambiarRepetidos = false): void {
  const vestidos = presentes.filter(e => tieneMusico(e) && posturaDeMusico(e.tipo) && !nuevos.includes(e));
  for (const e of nuevos) {
    if (!posturaDeMusico(e.tipo) || !tieneMusico(e)) continue;
    const otros = vestidos.map(o => ({ a: aparienciaCompleta(o.musico?.apariencia), cerca: Math.hypot(o.x - e.x, o.y - e.y) < 3 }));
    vestidos.push(e);
    const propia = e.musico?.apariencia;
    if (propia && !(cambiarRepetidos && otros.some(o => iguales(o.a, aparienciaCompleta(propia))))) continue;
    const preferido = acusticaDePie(e) ? "Acústico" : gusto[e.tipo];
    const costo = (a: Required<Apariencia>, nombre: string, orden: number) =>
      otros.reduce((s, o) => s + parecido(a, o.a) ** 3 * (o.cerca ? 4 : 2) + (iguales(a, o.a) ? 12 : 0), 0) + (preferido && nombre.startsWith(preferido) ? 0 : .5) + (evita[e.tipo]?.includes(nombre) ? 6 : 0) + orden * .01;
    const mejor = disenosMusico.map((d, i) => ({ a: d.apariencia, c: costo(d.apariencia, d.nombre, i) })).reduce((x, y) => y.c < x.c ? y : x);
    e.musico = { ...e.musico, visible: true, apariencia: { ...mejor.a } };
  }
}
