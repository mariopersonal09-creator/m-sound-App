import type { ArregloLineal } from "./stage-plot-line-array.ts";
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
  modelo("Yamaha", "DBR10", "pa", "Caja PA activa de 10″ · 308 × 493 × 289 mm (ancho × alto × fondo) · 10,5 kg", "https://usa.yamaha.com/business/audio/products/speakers/dbr/specs.html"),
  modelo("Yamaha", "DBR15", "pa", "Caja PA activa de 15″ · 455 × 700 × 378 mm (ancho × alto × fondo) · 19,3 kg", "https://usa.yamaha.com/business/audio/products/speakers/dbr/specs.html"),
  modelo("RCF", "ART 712-A MK5", "pa", "Caja PA activa de 12″ · 387 × 637 × 363 mm (ancho × alto × fondo) · 17,8 kg", "https://www.rcf.it/en/products/product-detail/art-712-a-mk5"),
  modelo("RCF", "ART 745-A MK5", "pa", "Caja PA activa de 15″ · 437 × 708 × 389 mm (ancho × alto × fondo) · 18,8 kg", "https://www.rcf.it/en/products/product-detail/art-745-a-mk5"),
  modelo("JBL", "PRX912", "pa", "Caja PA activa de 12″ · 394 × 636 × 332 mm (ancho × alto × fondo) · 19,5 kg", "https://jblpro.com/en-US/products/prx912"),
  modelo("JBL", "PRX915", "pa", "Caja PA activa de 15″ · 465 × 717 × 383 mm (ancho × alto × fondo) · 24,1 kg", "https://jblpro.com/en-US/products/prx915"),
  modelo("QSC", "K12.2", "pa", "Caja PA activa de 12″ · 356 × 602 × 350 mm (ancho × alto × fondo) · 17,7 kg", "https://in.qscaudio.com/resource-files/productresources/spk/k.2/q_spk_k2_specs.pdf"),
  modelo("Electro-Voice", "ELX200-12P", "pa", "Caja PA activa de 12″ · 363 × 629 × 344 mm (ancho × alto × fondo) · 15,6 kg", "https://products.electrovoice.com/na/en/elx200-12p/"),
  modelo("RCF", "HDL 6-A", "lineArray", "Caja de line array activa de 2 × 6″ · 470 × 237 × 377 mm (ancho × alto × fondo) · 11,6 kg · ángulos entre cajas no verificados: tómalos del manual", "https://www.rcf.it/en/products/product-detail/hdl-6-a"),
  modelo("RCF", "HDL 10-A", "lineArray", "Caja de line array activa de 2 × 8″ · 569 × 294 × 434 mm (ancho × alto × fondo) · 20,4 kg · ángulos entre cajas no verificados: tómalos del manual", "https://www.rcf.it/en/products/product-detail/hdl-10-a"),
  modelo("RCF", "HDL 30-A", "lineArray", "Caja de line array activa de 2 × 10″ · 705 × 293 × 502 mm (ancho × alto × fondo) · 25 kg · ángulos entre cajas no verificados: tómalos del manual", "https://www.rcf.it/en/products/product-detail/hdl-30-a"),
  modelo("dBTechnologies", "VIO L208", "lineArray", "Caja de line array activa de 2 × 8″ · 600 × 260 × 390 mm (ancho × alto × fondo) · 18,1 kg · ángulos entre cajas no verificados: tómalos del manual", "https://www.dbtechnologies.com/en/products/vio/vio-l208/"),
  modelo("JBL", "VRX932LAP", "lineArray", "Caja activa de 12″ y curvatura constante · 597 × 349 × 444 mm (ancho × alto × fondo) · 24 kg · 15° por caja", "https://jblpro.com/en-US/products/vrx932lap"),
  modelo("JBL", "VTX A8", "lineArray", "Caja de line array de 2 × 8″ · 761 × 227 × 375 mm (ancho × alto × fondo) · 29,5 kg · ángulos entre cajas no verificados: tómalos del manual", "https://jblpro.com/en-US/products/vtx-a8"),
  modelo("JBL", "VTX A12", "lineArray", "Caja de line array de 2 × 12″ · 1118 × 330 × 495 mm (ancho × alto × fondo) · 60,8 kg · ángulos entre cajas no verificados: tómalos del manual", "https://jblpro.com/en-US/products/vtx-a12"),
  modelo("L-Acoustics", "Kara II", "lineArray", "Caja de line array de 2 × 8″ · 733 × 252 × 500 mm (ancho × alto × fondo) · 26 kg · ángulos entre cajas no verificados: tómalos del manual", "https://www.l-acoustics.com/products/kara-ii/"),
  modelo("L-Acoustics", "K2", "lineArray", "Caja de line array de gran formato, 2 × 12″ · 1338 × 354 × 400 mm (ancho × alto × fondo) · 56 kg · ángulos entre cajas no verificados: tómalos del manual", "https://www.l-acoustics.com/products/k2/"),
  modelo("d&b audiotechnik", "Y8", "lineArray", "Caja de line array de 2 × 8″ · 630 × 257 × 375 mm (ancho × alto × fondo) · 20 kg · ángulos entre cajas no verificados: tómalos del manual", "https://www.dbaudio.com/assets/products/downloads/architectural-specifications/dbaudio-arch-specs-y8-en.txt"),
  modelo("d&b audiotechnik", "V8", "lineArray", "Caja de line array de 2 × 10″ · 700 × 310 × 460 mm (ancho × alto × fondo) · 34 kg · ángulos entre cajas no verificados: tómalos del manual", "https://www.dbaudio.com/global/en/products/series/v-series/v8/"),
  modelo("Yamaha", "DXS15 mkII", "sub", "Subgrave activo de 15″ · 480 × 611 × 614 mm (ancho × alto × fondo)", "https://usa.yamaha.com/business/audio/products/speakers/dxs/specs.html"),
  modelo("Yamaha", "DXS18", "sub", "Subgrave activo de 18″ · 563 × 683 × 721 mm (ancho × alto × fondo) · 49,7 kg", "https://usa.yamaha.com/business/audio/products/speakers/dxs/specs.html"),
  modelo("RCF", "SUB 8004-AS", "sub", "Subgrave activo de 18″ · 558 × 700 × 700 mm (ancho × alto × fondo) · 56 kg", "https://www.rcf.it/en/products/product-detail/sub-8004-as"),
  modelo("JBL", "VRX918SP", "sub", "Subgrave activo de 18″ · 597 × 508 × 749 mm (ancho × alto × fondo) · 38,5 kg", "https://jblpro.com/en-US/products/vrx918sp"),
  modelo("JBL", "PRX918XLF", "sub", "Subgrave activo de 18″ · 591 × 693 × 654 mm (ancho × alto × fondo) · 40,7 kg", "https://jblpro.com/en-US/products/prx918xlf"),
  modelo("JBL", "VTX B18", "sub", "Subgrave de 18″ · 761 × 552 × 737 mm (ancho × alto × fondo) · 67,5 kg", "https://jblpro.com/en-US/products/vtx-B18"),
  modelo("QSC", "KS118", "sub", "Subgrave activo de 18″ · 520 × 640 × 785 mm (ancho × alto × fondo) · 47 kg", "https://qsc.com/live-sound/products/loudspeakers/active-loudspeakers/ks-series/ks118"),
  modelo("dBTechnologies", "VIO S118R", "sub", "Subgrave activo de 18″ · 720 × 520 × 695 mm (ancho × alto × fondo) · 47 kg", "https://www.dbtechnologies.com/en/products/vio/vio-s118r"),
  modelo("L-Acoustics", "KS28", "sub", "Subgrave de 2 × 18″ · 1340 × 550 × 719 mm (ancho × alto × fondo) · 79 kg", "https://www.l-acoustics.com/products/ks28/"),
  modelo("RCF", "NX 12-SMA", "monitor", "Monitor de piso activo coaxial de 12″ · 550 × 324 × 417 mm (ancho × alto × fondo) · 16,6 kg", "https://www.rcf.it/en/products/product-detail/nx-12-sma"),
  modelo("d&b audiotechnik", "M4", "monitor", "Monitor de piso de 15″ · 580 × 363 × 505 mm (ancho × alto × fondo) · 20 kg", "https://www.dbaudio.com/global/en/products/series/monitors/m4/"),
  modelo("Shure", "SM58", "voz", "Voz principal y coros · dinámico cardioide", "https://www.shure.com/en-US/products/microphones/sm58"),
  modelo("Sennheiser", "e 935", "voz", "Voz principal y coros · dinámico cardioide", "https://www.sennheiser.com/en-us/catalog/products/microphones/e-935/e-935-009421"),
  modelo("Shure", "BETA 98H/C", "micPinza", "Trompeta, trombón y saxofón · condensador cardioide de pinza", "https://www.shure.com/en-US/products/microphones/beta_98h_c"),
  modelo("AKG", "D112 MkII", "micJirafaCorta", "Bombo y gabinete de bajo · dinámico cardioide", "https://www.akg.com/D112MkII-B.html"),
  modelo("Shure", "SM57", "micInstrumento", "Redoblante, percusión y amplificador · dinámico cardioide", "https://www.shure.com/en-US/products/microphones/sm57"),
  modelo("Shure", "BETA 58A", "voz", "Voz principal y coros · dinámico supercardioide", "https://www.shure.com/en-US/products/microphones/beta_58a"),
  modelo("Shure", "BETA 57A", "micInstrumento", "Percusión, metales y amplificador · dinámico supercardioide", "https://www.shure.com/en-US/products/microphones/beta_57a"),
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
  "Yamaha DBR10": { ancho: 0.308, alto: 0.493, fondo: 0.289 },
  "Yamaha DBR15": { ancho: 0.455, alto: 0.7, fondo: 0.378 },
  "RCF ART 712-A MK5": { ancho: 0.387, alto: 0.637, fondo: 0.363 },
  "RCF ART 745-A MK5": { ancho: 0.437, alto: 0.708, fondo: 0.389 },
  "JBL PRX912": { ancho: 0.394, alto: 0.636, fondo: 0.332 },
  "JBL PRX915": { ancho: 0.465, alto: 0.717, fondo: 0.383 },
  "QSC K12.2": { ancho: 0.356, alto: 0.602, fondo: 0.35 },
  "Electro-Voice ELX200-12P": { ancho: 0.363, alto: 0.629, fondo: 0.344 },
  "RCF HDL 6-A": { ancho: 0.47, alto: 0.237, fondo: 0.377 },
  "RCF HDL 10-A": { ancho: 0.569, alto: 0.294, fondo: 0.434 },
  "RCF HDL 30-A": { ancho: 0.705, alto: 0.293, fondo: 0.502 },
  "dBTechnologies VIO L208": { ancho: 0.6, alto: 0.26, fondo: 0.39 },
  "JBL VRX932LAP": { ancho: 0.597, alto: 0.349, fondo: 0.444 },
  "JBL VTX A8": { ancho: 0.761, alto: 0.227, fondo: 0.375 },
  "JBL VTX A12": { ancho: 1.118, alto: 0.33, fondo: 0.495 },
  "L-Acoustics Kara II": { ancho: 0.733, alto: 0.252, fondo: 0.5 },
  "L-Acoustics K2": { ancho: 1.338, alto: 0.354, fondo: 0.4 },
  "d&b audiotechnik Y8": { ancho: 0.63, alto: 0.257, fondo: 0.375 },
  "d&b audiotechnik V8": { ancho: 0.7, alto: 0.31, fondo: 0.46 },
  "Yamaha DXS15 mkII": { ancho: 0.48, alto: 0.611, fondo: 0.614 },
  "Yamaha DXS18": { ancho: 0.563, alto: 0.683, fondo: 0.721 },
  "RCF SUB 8004-AS": { ancho: 0.558, alto: 0.7, fondo: 0.7 },
  "JBL VRX918SP": { ancho: 0.597, alto: 0.508, fondo: 0.749 },
  "JBL PRX918XLF": { ancho: 0.591, alto: 0.693, fondo: 0.654 },
  "JBL VTX B18": { ancho: 0.761, alto: 0.552, fondo: 0.737 },
  "QSC KS118": { ancho: 0.52, alto: 0.64, fondo: 0.785 },
  "dBTechnologies VIO S118R": { ancho: 0.72, alto: 0.52, fondo: 0.695 },
  "L-Acoustics KS28": { ancho: 1.34, alto: 0.55, fondo: 0.719 },
  "RCF NX 12-SMA": { ancho: 0.55, alto: 0.324, fondo: 0.417 },
  "d&b audiotechnik M4": { ancho: 0.58, alto: 0.363, fondo: 0.505 },
};

/** Cajas de curvatura constante: el ángulo lo fija el gabinete, en grados por caja. */
export const angulosDeFabricante: Record<string, number> = { "JBL VRX932LAP": 15 };

/** Arreglo con las medidas del modelo y, si su curvatura es constante, con el ángulo entre cajas que le corresponde. */
export function arregloDeModelo(arreglo: ArregloLineal, nombre: string): ArregloLineal {
  const caja = medidasDeFabricante[nombre], angulo = angulosDeFabricante[nombre];
  return { ...arreglo, ...(caja ? { caja: { ...caja } } : {}), angulos: arreglo.angulos.map(a => angulo ?? a) };
}

export const nombreComercial = (ficha: ModeloComercial) => ficha.marca + " " + ficha.modelo;
export const fichaComercial = (nombre: unknown) => catalogoComercial.find(ficha => nombreComercial(ficha) === nombre);
