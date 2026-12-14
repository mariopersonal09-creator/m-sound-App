import { describe, expect, it } from "vitest";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { elementoNuevo, planoNuevo, posturaDeMusico, tipos, type Elemento, type Tipo } from "../../frontend/stage-plot-modelo.ts";

const giros = [0, 90, -135] as const;
const ejes = ["ancho", "fondo", "alto"] as const;
type Eje = typeof ejes[number];
type Pose = "sin músico" | "pie" | "sentado";
type Caso = { tipo: Tipo; pose: Pose; giro: number; saxo?: "alto" | "tenor" };
type Desviacion = { medidas: Partial<Record<Eje, number>>; motivo: string };

// Medidas de la malla completa, en metros. Las dimensiones del catálogo siguen
// describiendo el instrumento. Se registra cada eje que supera el 10 %.
const conocidos: Partial<Record<`${Tipo}:${Pose}`, Desviacion>> = {
  "voz:pie": { medidas: { ancho: 0.598, fondo: 0.7721 }, motivo: "El vocalista añade el ancho de los brazos y el espacio detrás del micrófono." },
  "bateria:sentado": { medidas: { fondo: 1.9790 }, motivo: "El banco y el baterista se extienden por detrás del kit." },
  "bateriaCompacta:sentado": { medidas: { fondo: 1.5712 }, motivo: "El banco y el baterista se extienden por detrás del rack." },
  "bateriaMalla:sentado": { medidas: { fondo: 1.8071 }, motivo: "El banco y el baterista se extienden por detrás del rack." },
  "guitarra:pie": { medidas: { alto: 1.7500 }, motivo: "La estatura del guitarrista supera la altura del instrumento en su base." },
  "bajo:pie": { medidas: { ancho: 1.0201, alto: 1.7500 }, motivo: "El mástil de lado y la estatura del bajista amplían la caja." },
  "teclado:pie": { medidas: { fondo: 1.0406, alto: 1.7500 }, motivo: "El tecladista añade fondo al quedar detrás de las teclas y altura sobre el teclado." },
  "acordeon:pie": { medidas: { ancho: 0.9118, fondo: 0.7544, alto: 1.7500 }, motivo: "Los codos, el cuerpo y la altura del acordeonista amplían la caja." },
  "congas:pie": { medidas: { fondo: 0.8026, alto: 1.7500 }, motivo: "El percusionista se ubica detrás de los parches." },
  "congas:sentado": { medidas: { fondo: 1.0419, alto: 1.3600 }, motivo: "El banco y la figura agregan fondo y superan la altura de los parches." },
  "trompeta:pie": { medidas: { ancho: 0.5955, fondo: 0.8440, alto: 1.7500 }, motivo: "La figura sostiene la campana hacia el público con los brazos fuera del ancho del instrumento." },
  "percusion:pie": { medidas: { fondo: 0.8518, alto: 1.75 }, motivo: "El percusionista se ubica detrás de los parches." },
  "percusion:sentado": { medidas: { fondo: 1.0911, alto: 1.36 }, motivo: "El banco y la figura agregan fondo y superan la altura de los parches." },
  "congasTres:pie": { medidas: { fondo: 1.1245, alto: 1.75 }, motivo: "El conguero se ubica detrás de los tres parches." },
  "congasTres:sentado": { medidas: { fondo: 1.3639, alto: 1.36 }, motivo: "El banco y la figura agregan fondo detrás de las congas." },
  "bongo:pie": { medidas: { fondo: 0.8085, alto: 1.75 }, motivo: "El bongosero se ubica detrás del bongó." },
  "bongo:sentado": { medidas: { fondo: 1.0478, alto: 1.36 }, motivo: "El banco y la figura agregan fondo detrás del bongó." },
  "timbales:pie": { medidas: { fondo: 0.9021, alto: 1.75 }, motivo: "El timbalero se ubica detrás de los timbales." },
  "pad:pie": { medidas: { fondo: 0.8822, alto: 1.75 }, motivo: "El percusionista se ubica detrás del multipad." },
  "cajaVallenata:sentado": { medidas: { ancho: 0.5942, fondo: 1.0047, alto: 1.36 }, motivo: "El cajero sentado detrás de la caja ocupa más que el tambor." },
  "tamborAlegre:sentado": { medidas: { ancho: 0.5934, fondo: 0.9651, alto: 1.36 }, motivo: "El tamborero sentado detrás del tambor ocupa más que el tambor." },
  "cajon:sentado": { medidas: { ancho: 0.5934, fondo: 0.7743, alto: 1.303 }, motivo: "El cajonero sentado encima, con las piernas al frente." },
  "trombon:pie": { medidas: { ancho: 0.6024, fondo: 1.362, alto: 1.75 }, motivo: "El trombonista queda detrás de la vara, que se extiende hacia el público." },
  "saxofon:pie": { medidas: { ancho: 0.5734, fondo: 0.6799, alto: 1.75 }, motivo: "El saxofón suelto se muestra con la figura del saxofonista." },
  "guacharaca:pie": { medidas: { ancho: 0.6079, fondo: 0.5213, alto: 1.75 }, motivo: "La guacharaca va en las manos, cruzada frente al vientre del músico." },
  "campana:pie": { medidas: { ancho: 0.6076, fondo: 0.6296, alto: 1.75 }, motivo: "La campana va en la mano, frente al pecho del músico." },
  "toys:pie": { medidas: { ancho: 0.6083, fondo: 0.5682, alto: 1.75 }, motivo: "La percusión menor va en las manos, frente al pecho del músico." },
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
