import type { Elemento, Tipo } from "./stage-plot-modelo.ts";

export const DBR12 = "Yamaha DBR12";
export const medidasDBR12 = { ancho: 0.376, fondo: 0.348, alto: 0.601 } as const;
export const alturaParalInicial = 1.40;
export const esDBR12 = (e: Elemento) => e.tipo === "pa" && e.modeloComercial === DBR12;

// Huella de un paral genérico de tres patas, en metros desde el eje del tubo.
export const piesParal = [[0, 0.50], [-Math.sqrt(3) / 4, -0.25], [Math.sqrt(3) / 4, -0.25]] as const;
export function huellaDBR12(e: Elemento): [number, number] {
  return e.alturaSoporte === undefined ? [e.ancho, e.fondo] : [Math.max(e.ancho, Math.sqrt(3) / 2 + .04), Math.max(e.fondo, 1.04)];
}

export function conParal(nombre: string, e: Elemento, idioma: "es" | "en") {
  if (!esDBR12(e) || e.alturaSoporte === undefined) return nombre;
  const altura = e.alturaSoporte.toLocaleString(idioma === "es" ? "es-CO" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  return nombre + (idioma === "es" ? " · paral " : " · stand ") + altura + " m";
}

export interface ModeloComercial {
  marca: string;
  modelo: string;
  tipo: Tipo;
  uso: string;
  ficha: string;
}

function modelo(marca: string, nombre: string, tipo: Tipo, uso: string, ficha: string): ModeloComercial {
  return { marca, modelo: nombre, tipo, uso, ficha };
}

export const catalogoComercial = [
  modelo("Yamaha", "DBR12", "pa", "Caja PA activa de 12″ · 376 × 601 × 348 mm (ancho × alto × fondo) · 15,8 kg · vaso de 35 mm", "https://data.yamaha.com/files/download/other_assets/4/332514/VHN5580_DBR15_TS_En_B0_views.pdf"),
  modelo("RCF", "HDL 20-A", "lineArray", "Caja de line array activa de 2 × 10″ · 705 × 294 × 445 mm (ancho × alto × fondo) · 30,2 kg · ángulos entre cajas no verificados: tómalos del manual", "https://www.rcf.it/en/products/product-detail/hdl-20-a/"),
  modelo("NEXO", "GEO M10", "lineArray", "Caja de line array de 10″ · 531 × 288 × 355 mm (ancho × alto × fondo) · 21 kg · ángulos entre cajas no verificados: tómalos del manual", "https://www.nexo-sa.com/wp-content/uploads/GeoM10_datasheet_v1.7.pdf"),
  modelo("RCF", "SUB 8006-AS", "sub", "Subgrave activo de 2 × 18″ · 1109 × 709 × 700 mm (ancho × alto × fondo) · 96,4 kg", "https://www.rcf.it/en/products/product-detail/sub-8006-as/"),
  modelo("Shure", "SM58", "voz", "Voz principal y coros · dinámico cardioide", "https://www.shure.com/en-US/products/microphones/sm58"),
  modelo("Sennheiser", "e 935", "voz", "Voz principal y coros · dinámico cardioide", "https://www.sennheiser.com/en-us/catalog/products/microphones/e-935/e-935-009421"),
  modelo("Shure", "BETA 98H/C", "micPinza", "Trompeta, trombón y saxofón · condensador cardioide de pinza", "https://www.shure.com/en-US/products/microphones/beta_98h_c"),
  modelo("AKG", "D112 MkII", "micJirafaCorta", "Bombo y gabinete de bajo · dinámico cardioide", "https://www.akg.com/D112MkII-B.html"),
  modelo("Shure", "SM57", "micInstrumento", "Redoblante, percusión y amplificador · dinámico cardioide", "https://www.shure.com/en-US/products/microphones/sm57"),
  modelo("Shure", "BETA 52A", "micJirafaCorta", "Bombo · dinámico supercardioide", "https://www.shure.com/en-US/products/microphones/beta_52a"),
  modelo("Shure", "SM81", "micAereo", "Aéreo de batería, platillos y hi-hat · condensador cardioide", "https://www.shure.com/en-US/docs/guide/SM81"),
  modelo("Sennheiser", "e 604", "micPinza", "Toms y percusión · dinámico cardioide con pinza", "https://www.sennheiser.com/en-us/catalog/products/microphones/e-604-004519"),
  modelo("Sennheiser", "e 609 silver", "micInstrumento", "Gabinete de guitarra · dinámico supercardioide de captación lateral", "https://docs.cloud.sennheiser.com/en-us/evolution-wired/info-e609.html"),
  modelo("Roland", "TD-17KVX2", "bateriaMalla", "Batería electrónica con parches de malla", "https://www.roland.com/uk/products/td-17kvx2/"),
  modelo("Roland", "SPD-SX", "pad", "Pad de percusión electrónica y sampler", "https://www.roland.com/global/products/SPD-SX/"),
  modelo("HOHNER", "Corona III", "acordeon", "Acordeón diatónico de botones · vallenato", "https://hohner.de/en/instruments/accordions/diatonic/corona/corona-iii"),
  modelo("Yamaha", "YTR-2330", "trompeta", "Trompeta en si bemol", "https://usa.yamaha.com/musical-instruments/brass-woodwinds/products/trumpets/bb-trumpets/ytr-2330/"),
  modelo("Yamaha", "TRBX304", "bajo", "Bajo eléctrico de cuatro cuerdas", "https://usa.yamaha.com/musical-instruments/guitars-basses-amps/products/electric-basses/trbx/specs.html"),
  modelo("Yamaha", "Pacifica PAC112V", "guitarra", "Guitarra eléctrica", "https://usa.yamaha.com/products/musical_instruments/guitars_basses/el_guitars/pacifica/pac_100.html"),
];

/**
 * Medidas de fabricante (metros) de los modelos de PA, tomadas de la ficha enlazada en el catálogo.
 * En un line array son las de una caja. Los ángulos de colgado no se pudieron verificar y quedan genéricos.
 */
export const medidasDeFabricante: Record<string, { ancho: number; alto: number; fondo: number }> = {
  "RCF HDL 20-A": { ancho: 0.705, alto: 0.294, fondo: 0.445 },
  "NEXO GEO M10": { ancho: 0.531, alto: 0.288, fondo: 0.355 },
  "RCF SUB 8006-AS": { ancho: 1.109, alto: 0.709, fondo: 0.700 },
};

export const nombreComercial = (ficha: ModeloComercial) => ficha.marca + " " + ficha.modelo;
export const fichaComercial = (nombre: unknown) => catalogoComercial.find(ficha => nombreComercial(ficha) === nombre);
