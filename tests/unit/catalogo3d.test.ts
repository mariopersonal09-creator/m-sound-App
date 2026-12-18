import { describe, expect, it } from "vitest";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { equipo } from "../../frontend/stage-plot-equipo.ts";
import { elementoNuevo, planoNuevo, posturaDeMusico, tipos, type Elemento, type Tipo } from "../../frontend/stage-plot-modelo.ts";

const giros = [0, 90, -135] as const;
it.each(["pa", "sub"] as const)("mantiene circular el cono de %s al cambiar las medidas", tipo => {
  const e = elementoNuevo(tipo, 0, 0);
  for (const ancho of [e.ancho, .42, .9]) {
    const modelo = equipo({ ...e, ancho });
    const disco = modelo.find(p => p.vertices.length === 16 && p.caras.length === 1)!;
    const diametro = (i: number) => {
      const valores = disco.vertices.map(v => v[i]);
      return Math.max(...valores) - Math.min(...valores);
    };
    expect(diametro(0)).toBeGreaterThan(0);
    expect(diametro(0)).toBeCloseTo(diametro(2), 8);
  }
});
const ejes = ["ancho", "fondo", "alto"] as const;
type Eje = typeof ejes[number];
type Pose = "sin músico" | "pie" | "sentado";
type Caso = { tipo: Tipo; pose: Pose; giro: number; saxo?: "alto" | "tenor" };
type Desviacion = { medidas: Partial<Record<Eje, number>>; motivo: string };

// Medidas de la malla detallada del visor a giro cero, en metros. Las dimensiones del catálogo siguen
// describiendo el instrumento. Se registra cada eje que supera el 10 %.
const conocidos: Partial<Record<`${Tipo}:${Pose}`, Desviacion>> = {
  "voz:pie": { medidas: { ancho: 0.6195, fondo: 0.8141 }, motivo: "El vocalista añade el ancho de los brazos y el espacio detrás del micrófono." },
  "bateria:sentado": { medidas: { fondo: 2.0132 }, motivo: "El banco y el baterista se extienden por detrás del kit." },
  "bateriaCompacta:sentado": { medidas: { fondo: 1.5712 }, motivo: "El banco y el baterista se extienden por detrás del rack." },
  "bateriaMalla:sentado": { medidas: { fondo: 1.8071 }, motivo: "El banco y el baterista se extienden por detrás del rack." },
  "guitarra:pie": { medidas: { ancho: 1.0378, alto: 1.7458 }, motivo: "El codo derecho y el mástil amplían la huella del guitarrista de pie." },
  "bajo:pie": { medidas: { ancho: 1.1211, alto: 1.7485 }, motivo: "El codo derecho y el mástil amplían la huella del bajista." },
  "teclado:pie": { medidas: { fondo: 1.0413, alto: 1.7565 }, motivo: "El tecladista añade fondo al quedar detrás de las teclas y altura sobre el teclado." },
  "acordeon:pie": { medidas: { ancho: 0.983, fondo: 0.5596, alto: 1.7498 }, motivo: "Los codos y la altura amplían la caja. El dedo medio derecho arqueado delimita el frente." },
  "congas:pie": { medidas: { fondo: 0.8015, alto: 1.7548 }, motivo: "El percusionista se ubica detrás de los parches." },
  "congas:sentado": { medidas: { fondo: 1.0419, alto: 1.3657 }, motivo: "El banco y la figura agregan fondo y superan la altura de los parches." },
  "trompeta:pie": { medidas: { ancho: 0.5748, fondo: 0.8382, alto: 1.7501 }, motivo: "La figura sostiene la campana hacia el público con los brazos fuera del ancho del instrumento." },
  "percusion:pie": { medidas: { fondo: 0.8507, alto: 1.7548 }, motivo: "El percusionista se ubica detrás de los parches." },
  "percusion:sentado": { medidas: { fondo: 1.0911, alto: 1.3657 }, motivo: "El banco y la figura agregan fondo y superan la altura de los parches." },
  "congasTres:pie": { medidas: { fondo: 1.1388, alto: 1.7548 }, motivo: "El conguero se ubica detrás de los tres parches." },
  "congasTres:sentado": { medidas: { fondo: 1.3792, alto: 1.3657 }, motivo: "El banco y la figura agregan fondo detrás de las congas." },
  "bongo:pie": { medidas: { fondo: 0.7555, alto: 1.7548 }, motivo: "El bongosero se ubica detrás del bongó." },
  "bongo:sentado": { medidas: { fondo: 0.9960, alto: 1.3657 }, motivo: "El banco y la figura agregan fondo detrás del bongó." },
  "timbales:pie": { medidas: { fondo: 0.9265, alto: 1.7548 }, motivo: "El timbalero se ubica detrás de los timbales." },
  "pad:pie": { medidas: { fondo: 0.8811, alto: 1.7548 }, motivo: "El percusionista se ubica detrás del multipad." },
  "cajaVallenata:sentado": { medidas: { ancho: 0.5071, fondo: 1.0047, alto: 1.3657 }, motivo: "El cajero sentado detrás de la caja ocupa más que el tambor." },
  "tamborAlegre:sentado": { medidas: { ancho: 0.5484, fondo: 0.9747, alto: 1.3657 }, motivo: "El tamborero sentado detrás del tambor ocupa más que el tambor." },
  "cajon:sentado": { medidas: { ancho: 0.5922, fondo: 0.7743, alto: 1.3092 }, motivo: "Las rodillas abiertas del cajonero dejan pasar los antebrazos hacia la tapa." },
  "trombon:pie": { medidas: { ancho: 0.5030, fondo: 1.3640, alto: 1.7502 }, motivo: "El trombonista queda detrás de la vara, que se extiende hacia el público." },
  "saxofon:pie": { medidas: { ancho: 0.5631, fondo: 0.6826, alto: 1.7502 }, motivo: "El saxofón suelto se muestra con la figura del saxofonista." },
  "guacharaca:pie": { medidas: { ancho: 0.8208, fondo: 0.6349, alto: 1.7548 }, motivo: "La guacharaca va en las manos, cruzada frente al vientre del músico." },
  "campana:pie": { medidas: { ancho: 0.6555, fondo: 0.6279, alto: 1.7548 }, motivo: "La campana va en la mano, frente al pecho del músico." },
  "toys:pie": { medidas: { ancho: 0.6422, fondo: 0.5671, alto: 1.7548 }, motivo: "El codo se recoge para librar la percusión menor frente al pecho." },
};

function casosPorTipo(tipo: Tipo): Caso[] {
  const permiso = posturaDeMusico(tipo);
  const poses: Pose[] = ["sin músico"];
  if (permiso === "ambas") poses.push("pie", "sentado");
  else if (permiso) poses.push(permiso);
  const variantes = tipo === "saxofonista" ? ["alto", "tenor"] as const : [undefined];
  return giros.flatMap(giro => poses.flatMap(pose => variantes.map(saxo => ({ tipo, pose, giro, saxo }))));
}

function medir({ tipo, pose, giro, saxo }: Caso) {
  const elemento: Elemento = {
    ...elementoNuevo(tipo, 5, 5), giro,
    ...(saxo ? { saxo } : {}),
    ...(pose === "sin músico" ? (tipo === "saxofonista" ? { musico: { visible: false } } : {}) : { musico: { postura: pose } }),
  };
  const informe = analizarPlano({ ...planoNuevo(), ancho: 10, fondo: 10, elementos: [elemento] });
  return { elemento, informe };
}

const casos = (Object.keys(tipos) as Tipo[]).flatMap(casosPorTipo).map(caso => ({
  ...caso, nombre: caso.saxo ? `${caso.tipo} ${caso.saxo}` : caso.tipo,
}));

describe("Banco 3D · catálogo completo", () => {
  it.each(casos)("$nombre · $pose · $giro°", caso => {
    const { elemento, informe } = medir(caso);
    expect(informe.elementos).toHaveLength(1);
    const [ficha] = informe.elementos;
    // Verificar la envolvente contra los vértices dibujados, incluso al girar.
    const visibles = equipo(elemento, true, true).flatMap(p => p.vertices);
    for (const eje of [0,1,2]) {
      const valores = visibles.map(v => v[eje]);
      const limites = ficha.esquinas.map(v => v[eje]);
      expect(Math.min(...valores)).toBeGreaterThanOrEqual(Math.min(...limites) - 1e-8);
      expect(Math.max(...valores)).toBeLessThanOrEqual(Math.max(...limites) + 1e-8);
    }
    expect(ficha.piezas).toBeGreaterThan(0);
    expect(ficha.musico).toBe(caso.pose !== "sin músico");
    const piso = Math.min(...ficha.esquinas.map(([, , z]) => z));
    expect(piso, "z mínimo en metros").toBeGreaterThanOrEqual(-0.005);
    expect(informe.avisos).toEqual([]);
    expect(informe.cruces).toEqual([]);
    expect(informe.internos).toEqual([]);

    const exceso = Object.fromEntries(ejes.flatMap((eje, i) => {
      const medida = ficha.medidas[i];
      expect(Number.isFinite(medida) && medida > 0, eje).toBe(true);
      // Margen numérico para la ida y vuelta de la rotación, inferior a un nanómetro.
      return medida > elemento[eje] * 1.10 + 1e-10 ? [[eje, Number(medida.toFixed(4))]] : [];
    }));
    const conocido = conocidos[`${caso.tipo}:${caso.pose}`];
    expect(exceso, conocido?.motivo ?? "Ningún eje puede exceder el 10 %").toEqual(conocido?.medidas ?? {});

    const manos = informe.contactos.filter(c => c.que.startsWith("mano"));
    expect(manos.map(m => m.que)).toEqual(caso.pose === "sin músico" || caso.tipo === "voz" ? [] : ["mano 1 → contacto", "mano 2 → contacto"]);
    for (const mano of manos) expect(mano.distancia, mano.que).toBeLessThanOrEqual(0.03);
    const boquillas = informe.contactos.filter(c => c.que === "boquilla");
    expect(boquillas).toHaveLength(caso.pose !== "sin músico" && ["trompeta", "trombon", "saxofonista", "saxofon"].includes(caso.tipo) ? 1 : 0);
    for (const boquilla of boquillas) expect(boquilla.distancia).toBeLessThanOrEqual(0.03);
  });
});
