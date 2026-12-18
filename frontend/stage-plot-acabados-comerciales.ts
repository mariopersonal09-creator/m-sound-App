import type { Pieza } from "./stage-plot-equipo.ts";

// Paletas de presentación del catálogo. Solo afectan al instrumento,
// antes de añadir la figura, y conservan la geometría de medición.
export function acabadoReferencia(nombre:string,piezas:Pieza[]){
  const malla=(p:Pieza,color:string)=>{
    p.color=color; p.frente="rejilla"; p.material=undefined;
  };
  const ultimo=piezas[piezas.length-1];
  if(!ultimo) return;
  switch(nombre){
    case "Yamaha DBR12":
      for(const p of piezas) {
        if(p.color==="#32363a") p.color="#242a32";
        if(p.color==="#494d4f") p.color="#59646e";
        if(p.color==="#55595c") p.material="cromo";
      }
      break;
    case "Shure SM58":
      for(const p of piezas.slice(-2)) malla(p,"#c8cdd0");
      break;
    case "Sennheiser e 935":
      malla(ultimo,"#414750");
      piezas[piezas.length-2].color="#282e37";
      break;
    case "Shure BETA 98H/C": malla(ultimo,"#384859");break;
    case "Sennheiser e 604": malla(ultimo,"#636e79");break;
    case "AKG D112 MkII": malla(ultimo,"#acb8bc");piezas[piezas.length-2].color="#58ab83";break;
    case "Sennheiser e 609 silver": malla(ultimo,"#d7dce0");break;
    case "Shure BETA 52A": malla(ultimo,"#72a7cc");piezas[piezas.length-2].color="#485971";break;
    case "Shure SM81": malla(ultimo,"#bfc6c9");break;
    case "Shure SM57": malla(ultimo,"#34393e");break;
    case "Roland TD-17KVX2":
      for(const p of piezas){
        if(p.color==="#909eae") p.color="#373d45";
        if(p.material==="malla") p.color="#dfe3e4";
        if(p.color==="#49b9dd") p.brillo=.42;
      }
      break;
    case "Roland SPD-SX":
      piezas[0].color="#272930";
      piezas[1].color="#f06139";
      for(const p of piezas.slice(-9)){p.color="#22252a";p.material="goma";}
      break;
    case "HOHNER Corona III":
      for(const p of piezas){
        if(p.color==="#9c403e"){p.color="#a62332";p.brillo=.12;}
        if(p.color==="#65433c")p.color="#44232b";
      }
      break;
    case "Yamaha YTR-2330":
      for(const p of piezas) if(p.material==="bronce" || p.color==="#d8b26e"){
        p.material="bronce";p.color="#d1a652";p.brillo=.09;
      }
      break;
    case "Yamaha TRBX304":
    case "Yamaha Pacifica PAC112V":
      for(const p of piezas){
        if(p.ejeVeta){p.material="laca";p.color=nombre.endsWith("304")?"#a32235":"#83bbce";p.brillo=.13;}
        if(p.color==="#dbd2b7")p.color="#eee7d7";
        if(p.color==="#dacdaf")p.material="cromo";
      }
  }
}

