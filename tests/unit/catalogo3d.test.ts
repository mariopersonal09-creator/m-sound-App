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
  "voz:pie": { medidas: { ancho: 0.8295, fondo: 0.6774 }, motivo: "El pie del micrófono va a un costado del vocalista, que se ubica detrás y lo toma con la derecha." },
  "bateriaCompacta:sentado": { medidas: { fondo: 1.4712 }, motivo: "El banco y el baterista se extienden por detrás del rack." },
  "bateriaMalla:sentado": { medidas: { fondo: 1.7071 }, motivo: "El banco y el baterista se extienden por detrás del rack." },
  "guitarra:pie": { medidas: { ancho: 0.9997, alto: 1.7428 }, motivo: "El codo derecho y el mástil amplían la huella del guitarrista de pie." },
  "vihuela:pie": { medidas: { alto: 1.7428 }, motivo: "El músico de pie mide más que la casilla del instrumento, como en la guitarra." },
  "requinto:pie": { medidas: { alto: 1.7428 }, motivo: "El músico de pie mide más que la casilla del instrumento, como en la guitarra." },
  "banjo:pie": { medidas: { ancho: 0.9909, alto: 1.7428 }, motivo: "El codo derecho y el mástil amplían la huella, como en la guitarra." },
  "bombardino:pie": { medidas: { ancho: 0.6408, fondo: 0.5833, alto: 1.7617 }, motivo: "El catálogo mide el bombardino en su soporte; en las manos lo abrazan los dos brazos." },
  "bajo:pie": { medidas: { ancho: 1.0852, alto: 1.7463 }, motivo: "El codo derecho y el mástil amplían la huella del bajista." },
  "teclado:pie": { medidas: { fondo: 1.0403, alto: 1.7464 }, motivo: "El tecladista añade fondo al quedar detrás de las teclas y altura sobre el teclado." },
  "acordeon:pie": { medidas: { ancho: 0.6993, fondo: 0.5680, alto: 1.7488 }, motivo: "Los codos van junto a la caja y apenas la amplían. El dedo medio derecho arqueado delimita el frente." },
  "congas:pie": { medidas: { fondo: 0.8021, alto: 1.7494 }, motivo: "El percusionista se ubica detrás de los parches." },
  "congas:sentado": { medidas: { fondo: 1.0419, alto: 1.3590 }, motivo: "El banco y la figura agregan fondo y superan la altura de los parches." },
  "trompeta:pie": { medidas: { ancho: 0.4812, fondo: 0.8452, alto: 1.7501 }, motivo: "La figura sostiene la campana hacia el público con los brazos fuera del ancho del instrumento." },
  "percusion:pie": { medidas: { fondo: 0.8513, alto: 1.7494 }, motivo: "El percusionista se ubica detrás de los parches." },
  "percusion:sentado": { medidas: { fondo: 1.0911, alto: 1.3590 }, motivo: "El banco y la figura agregan fondo y superan la altura de los parches." },
  "congasTres:pie": { medidas: { fondo: 1.1394, alto: 1.7494 }, motivo: "El conguero se ubica detrás de los tres parches." },
  "congasTres:sentado": { medidas: { fondo: 1.3792, alto: 1.3511 }, motivo: "El banco y la figura agregan fondo detrás de las congas." },
  "bongo:pie": { medidas: { fondo: 0.7587, alto: 1.7494 }, motivo: "El bongosero se ubica detrás del bongó." },
  "bongo:sentado": { medidas: { fondo: 0.9977, alto: 1.3511 }, motivo: "El banco y la figura agregan fondo detrás del bongó." },
  "timbales:pie": { medidas: { fondo: 0.9272, alto: 1.7494 }, motivo: "El timbalero se ubica detrás de los timbales." },
  "pad:pie": { medidas: { ancho: 0.786, fondo: 0.8817, alto: 1.7494 }, motivo: "El percusionista se ubica detrás del multipad; las manos van por fuera de las baquetas." },
  "teclado:sentado": { medidas: { fondo: 1.0866, alto: 1.3608 }, motivo: "La banqueta y el tecladista se extienden por detrás de las teclas." },
  "pianoCola:sentado": { medidas: { fondo: 2.4085 }, motivo: "La banqueta y el pianista se extienden por detrás de las teclas." },
  "violin:pie": { medidas: { ancho: 0.7992, fondo: 0.659, alto: 1.8186 }, motivo: "El catálogo mide el violín en su soporte; en las manos va en diagonal con el arco." },
  "viola:pie": { medidas: { ancho: 0.8027, fondo: 0.8231, alto: 1.7467 }, motivo: "El catálogo mide la viola en su soporte; en las manos va en diagonal con el arco." },
  "violonchelo:sentado": { medidas: { ancho: 0.8401, fondo: 1.1894 }, motivo: "El arco sobresale a un lado; la silla queda detrás y la pica, adelante." },
  "contrabajo:pie": { medidas: { ancho: 0.8754, fondo: 0.8876 }, motivo: "El contrabajista toca girado hacia el instrumento, que queda a su lado." },
  "guitarraClasica:sentado": { medidas: { ancho: 0.9088, fondo: 0.7860, alto: 1.3906 }, motivo: "El guitarrista va en silla, con el mástil en diagonal y el banquito al frente." },
  "clarinete:pie": { medidas: { ancho: 0.4899, fondo: 0.7162, alto: 1.7617 }, motivo: "El catálogo mide el clarinete en su soporte; en las manos apunta adelante y abajo." },
  "flauta:pie": { medidas: { ancho: 0.7105, fondo: 0.395, alto: 1.7578 }, motivo: "El catálogo mide la flauta en su soporte; en las manos va atravesada." },
  "cajaVallenata:sentado": { medidas: { ancho: 0.7008, fondo: 0.7781, alto: 1.359 }, motivo: "El cajero sostiene la caja entre los muslos: las rodillas abiertas ocupan más que el tambor." },
  "tamborAlegre:sentado": { medidas: { ancho: 0.4794, fondo: 0.9747, alto: 1.3590 }, motivo: "El tamborero sentado detrás del tambor ocupa más que el tambor." },
  "cajon:sentado": { medidas: { ancho: 0.7126, fondo: 0.7743, alto: 1.2957 }, motivo: "Las rodillas abiertas del cajonero dejan pasar los antebrazos hacia la tapa." },
  "trombon:pie": { medidas: { ancho: 0.4565, fondo: 1.3594, alto: 1.7502 }, motivo: "El trombonista queda detrás de la vara, que se extiende hacia el público." },
  "saxofon:pie": { medidas: { ancho: 0.5411, fondo: 0.6256, alto: 1.7502 }, motivo: "El saxofón suelto se muestra con la figura del saxofonista." },
  "guacharaca:pie": { medidas: { ancho: 0.6152, fondo: 0.6567, alto: 1.7494 }, motivo: "La guacharaca va en las manos, casi parada y con la punta baja hacia el público." },
  "campana:pie": { medidas: { ancho: 0.6459, fondo: 0.6229, alto: 1.7494 }, motivo: "La campana va en la mano, frente al pecho del músico." },
  "toys:pie": { medidas: { ancho: 0.7072, fondo: 0.5546, alto: 1.7494 }, motivo: "El catálogo mide el juego en reposo; en las manos la pandereta y la maraca se abren a los lados." },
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
    expect(boquillas).toHaveLength(caso.pose !== "sin músico" && ["trompeta", "bombardino", "trombon", "saxofonista", "saxofon", "clarinete", "flauta"].includes(caso.tipo) ? 1 : 0);
    for (const boquilla of boquillas) expect(boquilla.distancia).toBeLessThanOrEqual(0.03);
  });
});
