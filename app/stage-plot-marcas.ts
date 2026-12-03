import type { Tipo } from "./stage-plot-modelo.ts";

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

export const nombreComercial = (ficha: ModeloComercial) => ficha.marca + " " + ficha.modelo;
export const fichaComercial = (nombre: unknown) => catalogoComercial.find(ficha => nombreComercial(ficha) === nombre);
