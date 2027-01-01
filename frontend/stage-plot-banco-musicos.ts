import { limitesMontaje } from "./stage-plot-equipo.ts";
import { crearPerfil, instrumentos, nuevoPuesto, type PerfilMusico } from "./stage-plot-biblioteca-musicos.ts";
import { planoNuevo, posturaDeMusico, tipos, tiposReferencia, type Apariencia, type Tipo } from "./stage-plot-modelo.ts";
import { puestoReferencia, referencias } from "./stage-plot-referencias.ts";

export const clavePerfiles = "msound.perfiles-musicos.v1";
const familias = {
  "Cuerdas": ["viola","violonchelo","contrabajo","guitarra","vihuela","requinto","banjo","bajo"],
  "Vientos": ["clarinete","flauta","saxofonista","saxofon","trombon","bombardino"],
  "Teclas y fuelle": ["teclado","acordeon","pianoCola"],
  "Percusión": ["bateriaMalla","bateriaCompacta","cajaVallenata","tamborAlegre","cajon","congas","congasTres","percusion","bongo","guacharaca","campana","toys","timbales","pad"],
} satisfies Record<string,Tipo[]>;
const estilos: [number,Apariencia,number][] = [
  [1.68,{silueta:"mujer",piel:"morena",cabello:"recogido",corte:"chaqueta",camisa:"#344d61"},-3],
  [1.81,{piel:"media",cabello:"corto",corte:"camisa",camisa:"#ede3cf"},6],
  [1.73,{piel:"oscura",cabello:"rizado",corte:"camisa",camisa:"#633b48"},2],
  [1.62,{silueta:"mujer",piel:"clara",cabello:"ondulado",corte:"camisa",camisa:"#40655d"},0],
];
export function bancoMusicos() {
  const grupos = new Map<string,PerfilMusico[]>();
  grupos.set("Referencias de interpretación",tiposReferencia.map(tipo=>{
    const e=puestoReferencia(tipo);
    e.giro=referencias[tipo].giro;
    return crearPerfil(referencias[tipo].nombre,e);
  }));
  for (const tipo of instrumentos) {
    if (tiposReferencia.some(t=>t===tipo)) continue;
    const familia=Object.entries(familias).find(([,lista])=>lista.some(t=>t===tipo))?.[0] ?? "Otros";
    const lista=grupos.get(familia) ?? [];
    grupos.set(familia,lista);
    const indice=Object.values(familias).flat().findIndex(t=>t===tipo);
    const [estatura,apariencia,complexion]=estilos[Math.max(0,indice)%estilos.length];
    const posturas=posturaDeMusico(tipo)==="ambas"
      ? ["pie","sentado"] as const : [undefined];
    for (const postura of posturas) {
      const e=nuevoPuesto(tipo,0,0);
      if(tipo==="pianoCola"){
        e.musico={visible:true,postura:"sentado",estatura:1.75,apariencia:{piel:"morena",cabello:"ondulado",corte:"chaqueta",camisa:"#20232d",pantalon:"#191b22",expresion:"concentrada"},interpretacion:{margen:30}};
        lista.push(crearPerfil("Pianista · piano de cola",e));
        continue;
      }
      e.musico={visible:true,estatura,apariencia,postura,interpretacion:{complexion,margen:25}};
      lista.push(crearPerfil(tipos[tipo].nombre+(postura==="pie"?" · de pie":postura?" · sentado":""),e));
    }
  }
  return grupos;
}

// Cada selección crea una copia independiente. Las claves locales conservan sus índices históricos.
export function opcionesBanco(selector:HTMLSelectElement, personales:PerfilMusico[], inicial:string) {
  const opciones=new Map<string,PerfilMusico>();
  selector.replaceChildren(new Option(inicial,""));
  const grupos=new Map([["Mis perfiles",personales],...bancoMusicos()]);
  for (const [nombre,lista] of grupos) {
    if (!lista.length) continue;
    const grupo=document.createElement("optgroup");
    grupo.label=nombre;
    lista.forEach((p,i)=>{
      const clave=lista===personales?String(i):"base-"+p.instrumento+"-"+(p.musico.postura??"auto");
      opciones.set(clave,p);
      grupo.append(new Option(p.nombre,clave));
    });
    selector.append(grupo);
  }
  return ()=>opciones.get(selector.value);
}

export function planoPerfil(perfil:PerfilMusico) {
  const plano=planoNuevo();
  plano.nombre=perfil.nombre;
  plano.ancho=6; plano.fondo=5;
  plano.mostrarMusicos=true;
  plano.elementos=[nuevoPuesto(perfil.instrumento,3,2.5,perfil)];
  return plano;
}
export function medidasPerfil(perfil:PerfilMusico, tipo=perfil.instrumento) {
  const e=nuevoPuesto(tipo,0,0,perfil);
  const {min,max}=limitesMontaje(e,e.giro);
  const metros=(n:number)=>n.toFixed(2).replace(".",",");
  const medidas=max.map((v,i)=>metros(v-min[i]));
  return "Montaje estimado · ancho × fondo × alto: "+medidas.join(" × ")+" m";
}
