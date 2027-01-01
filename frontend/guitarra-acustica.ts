import { geometriaAcustica } from "./stage-plot-orquesta.ts";
import { inicial,receptor,sistema,type Parametros,type Punto } from "./guitarra-fisica.ts";
const el=(id:string)=>document.getElementById(id)!;
const input=(id:string)=>el(id) as HTMLInputElement;
const params=new URLSearchParams(location.search);
const q=Number(params.get("escala")??1);
const g=geometriaAcustica(Number.isFinite(q)&&q>0&&q<=10?q:1,params.get("clasica")!=="0");
const puntos:Punto[]=["traste12","roseta","puente"],nombres=["Traste 12","Boca","Puente"],colores=["#72ebcf","#ffbf76","#b7a0ff"];
const formato=(v:number)=>v.toFixed(1).replace(".",",");
const p={...inicial};
function campo(grupo:string,id:keyof Parametros,label:string,min:number,max:number,step=1){
  const l=document.createElement("label"),c=document.createElement("input");
  c.id=id;c.type="number";c.min=String(min);c.max=String(max);c.step=String(step);c.required=true;
  const elegido=grupo==="mic"?Number(params.get(id)??inicial[id]):inicial[id];
  c.value=String(elegido);if(!c.validity.valid)c.value=String(inicial[id]);
  l.append(label,c);el(grupo).append(l);
}
campo("mic","distancia","Al frente (cm)",2,60);
campo("mic","lateral","Lateral (cm)",-40,40);
campo("mic","altura","Vertical (cm)",-30,30);
for(const [grupo,t,r,e,f,b] of [["top","tapa","rhoT","et","libreT","qT"],["back","fondo","rhoF","ef","libreF","qF"]] as const){
 campo(grupo,t,"Espesor (mm)",1,6,.1);campo(grupo,r,"Densidad (kg/m³)",200,1400);
 campo(grupo,e,"Módulo efectivo (GPa)",1,35,.1);campo(grupo,f,"Modo libre nominal (Hz)",70,400);campo(grupo,b,"Factor Q",2,100);
}
campo("body","volumen","Volumen (L) · 0 auto",0,35,.1);
campo("body","qA","Q del aire",2,100);
const frecs=Array.from({length:241},(_,i)=>60+i);
const base=sistema(g,inicial),ref=receptor(g,inicial,"traste12",true);
const cero=Math.max(...frecs.map(f=>ref.nivel(f,base.respuesta(f))));
const guardar=el("export") as HTMLButtonElement;
let csv="";
function pintar(){
 guardar.disabled=true;el("bad").textContent="";
 for(const id of ["chart","readout","modes","vol","note","hz"])el(id).replaceChildren();
 try{
  for(const id of Object.keys(inicial) as (keyof Parametros)[]){
    const c=input(id);if(!c.validity.valid)throw Error("Revisa "+c.parentElement!.textContent+" entre "+c.min+" y "+c.max+".");
    p[id]=c.valueAsNumber;
  }
  const s=sistema(g,p);
  el("modes").textContent=s.modos.map(x=>Math.round(x)).join("  ·  ")+" Hz";
  el("vol").textContent=formato(s.litros)+" L · Boca de "+Math.round(2000*g.radio)+" mm · Helmholtz con paredes rígidas ≈ "+Math.round(s.helmholtz)+" Hz";
  const card=(el("polar") as HTMLSelectElement).selectedIndex===0;
  const rs=puntos.map(k=>receptor(g,p,k,card));
  const filas=frecs.map(f=>{const a=s.respuesta(f);return rs.map(r=>r.nivel(f,a)-cero)});
  const max=Math.max(0,Math.ceil(Math.max(...filas.flat())/10)*10),min=Math.min(-40,10*Math.floor(Math.min(...filas.flat())/10));
  const x=(f:number)=>50+(f-60)*2.68,y=(v:number)=>18+245*(max-v)/(max-min);
  let svg='<g fill="#bdcedb" font-size="15">';
  for(let v=min;v<=max;v+=10)svg+='<path d="M50 '+y(v)+'h644" stroke="#354758"/><text x="4" y="'+(y(v)+5)+'">'+v+'</text>';
  for(let f=60;f<=300;f+=40)svg+='<text text-anchor="middle" x="'+x(f)+'" y="290">'+f+'</text>';
  for(const m of s.modos)if(m>=60&&m<=300)svg+='<path d="M'+x(m)+' 18v245" stroke="#91a5b7" stroke-dasharray="3 6"/>';
  const freq=+input("freq").value,vals=filas[freq-60];
  svg+='<path d="M'+x(freq)+' 18v245" stroke="white"/>';
  for(let i=0;i<3;i++){
    svg+='<polyline fill="none" stroke="'+colores[i]+'" stroke-width="2.6" points="'+filas.map((r,j)=>x(j+60)+','+y(r[i])).join(" ")+'"/><circle cx="'+x(freq)+'" cy="'+y(vals[i])+'" r="5" fill="'+colores[i]+'"/>';
    const tr=document.createElement("tr");
    for(const value of [nombres[i],formato(rs[i].rutas[0].d*100)+" cm",formato(vals[i])+" dB",formato(vals[i]-vals[0])+" dB"]){
      const td=document.createElement("td");td.textContent=value;tr.append(td);
    }
    tr.style.color=colores[i];el("readout").append(tr);
  }
  el("chart").innerHTML=svg+"</g>";
  el("hz").textContent=freq+" Hz";
  el("note").textContent="Líneas discontinuas = modos dentro de la banda. La distancia a la boca se mide desde la cápsula al centro de la abertura.";
  csv=["Hz,traste12_dB,boca_dB,puente_dB",...filas.map((r,i)=>[i+60,...r.map(x=>x.toFixed(4))].join(",")),"","parametro,valor",...Object.entries(p).map(a=>a.join(",")),"escala,"+g.q,"clasica,"+(params.get("clasica")==="0"?0:1),"patron,"+(card?"cardioide":"omni"),"litros_efectivos,"+s.litros,...s.modos.map((f,i)=>"modo"+(i+1)+"_Hz,"+f)].join("\n");
  guardar.disabled=false;
 }catch(err){el("bad").textContent=String((err as Error).message)}
}
el("chart").onclick=ev=>{
 const svg=el("chart") as unknown as SVGSVGElement;
 const xy=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
 input("freq").value=String(Math.round(60+(xy.x-50)/2.68));pintar();
};
el("restore").onclick=()=>{for(const [id,v] of Object.entries(inicial))input(id).value=String(v);
 (el("polar") as HTMLSelectElement).selectedIndex=0;input("freq").value="110";pintar()};
guardar.onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="guitarra-graves.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)};
document.addEventListener("input",pintar);pintar();