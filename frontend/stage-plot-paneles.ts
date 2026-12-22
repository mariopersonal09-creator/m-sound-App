import type { Vector } from "./stage-plot-espacio.ts";

export type DetallePanel = "inEar"|"ventilas"|"teclado"|"multipad"|"modulo"|"agudos"|"bajos"|"marfil"|"ebano"|"pad"|"nacar"|"plato"|"costado"|"tapaRoja";
const fondos=new Map<DetallePanel,HTMLCanvasElement>();

// Paneles dibujados en su plano local. La misma muestra sirve en el visor y el PDF.
function muestra(tipo:DetallePanel){
  const anterior=fondos.get(tipo);
  if(anterior) return anterior;
  const lienzo=document.createElement("canvas");
  const acordeon=tipo==="agudos" || tipo==="bajos" || tipo==="costado" || tipo==="tapaRoja";
  const w=lienzo.width=acordeon?320:tipo==="teclado"?1536:680;
  const h=lienzo.height=acordeon?800:tipo==="modulo"?360:236;
  const c=lienzo.getContext("2d");
  if(!c) return;
  const rect=(x:number,y:number,a:number,b:number,r:number,color:string|CanvasGradient)=>{
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,a,b,r);c.fill();
  };
  const disco=(x:number,y:number,r:number,color:string|CanvasGradient)=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
  };
  const brillo=(x:number,y:number,X:number,Y:number,...colores:string[])=>{
    const g=c.createLinearGradient(x,y,X,Y);
    colores.forEach((t,i)=>g.addColorStop(i/(colores.length-1),t));return g;
  };
  const metal=brillo(0,0,0,h,"#68666b","#ffedcc","#ab947c","#faf0d6","#726454");
  const rueda=(x:number,y:number,r:number,angulo:number)=>{
    disco(x+2,y+4,r+3,"#0009");disco(x,y,r+2,"#121820");
    disco(x,y,r,brillo(x-r,y-r,x+r,y+r,"#d0d4d9","#666f76","#252d36","#a9b0b6"));
    disco(x,y,r*.84,"#22272c");
    c.save();c.translate(x,y);c.rotate(angulo);rect(-1.6,-r*.89,3.2,r*.56,1,"#fbf0dc");c.restore();
  };
  if(tipo==="ventilas"){
    for(const lado of [64,478])for(let i=0;i<11;i++){
      rect(lado,64+i*10,138,4,2,"#070b10");
      rect(lado,68+i*10,138,1,0,"#a1b2c352");
    }
    rect(268,73,144,57,3,"#151a20");
    for(let i=0;i<38;i++) rect(286+i*2.8,86,1+i%2,27,0,"#9ca3ac");
  }else if(tipo==="inEar"){
    rect(0,0,w,h,0,brillo(0,0,0,h,"#495361","#1b222c","#10151d"));
    for(const x of [18,w-18]) for(const y of [18,h-18]) disco(x,y,6,metal);
    rect(139,38,312,156,11,"#080c10");
    rect(154,54,282,124,5,brillo(0,54,0,178,"#143042","#1a5662"));
    c.fillStyle="#a9efe7";c.font="bold 23px monospace";c.fillText("IEM   01    STEREO",170,87);
    for(let j=0;j<2;j++) {
      c.fillText(j?"R":"L",170,121+j*33);
      for(let i=0;i<19;i++) rect(194+i*12,103+j*33,9,18,1,i>15-j*3?"#22404d":i>13?"#e5c66b":"#87dfb0");
    }
    rueda(77,123,36,-.9);rueda(572,118,59,.73);
    for(const y of [82,148]) rect(466,y,36,22,6,"#606b78");
    disco(78,50,7,"#82ee96");
  }else if(acordeon){
    rect(0,0,w,h,0,brillo(0,0,w,35,"#650f22","#cb3547","#94192d","#d4424b","#600d1e"));
    for(let j=0;j<460;j++){
      const x=(j*83.26)%w,y=(j*103.31)%h;
      c.fillStyle=j%2?"#ffb0aa18":"#50071c21";
      c.beginPath();c.ellipse(x,y,16,4,Math.sin(j)*.9,0,Math.PI*2);c.fill();
    }
    if(tipo==="costado" || tipo==="tapaRoja"){
      rect(0,0,w,h,0,brillo(0,0,w,60,"#2d000948","#f0988024","#47061655","#34051288"));
      const laca=c.createLinearGradient(0,0,w,h*.3);
      ["#fff9ef28","#ffdace08","#f3e6df38","#fec39b00","#0c071938","#fff5ca20","#1d0a2188"].forEach((t,i)=>laca.addColorStop([0,.15,.24,.27,.69,.94,1][i],t));
      rect(0,0,w,h,0,laca);
      for(const u of [13,w-19]){
        rect(u-3,0,11,h,1,"#330715");rect(u,0,5,h,1,metal);
        for(const y of [33,h-33]){disco(u+2,y,7,metal);rect(u-2,y-1,9,2,1,"#431b1c");}
      }
      if(tipo==="costado"){
        rect(0,0,w,h,0,brillo(0,h,0,0,"#0f06158c","#13061d5a","#26041028"));
        // Canal del perfil y remaches en las dos tapas de cierre.
        for(const y of [71,h-76]){
          rect(0,y,w,6,1,"#2c0b19");rect(0,y+6,w,3,1,"#f8967b");
          rect(w*.43,y-21,w*.14,48,6,metal);
          disco(w/2,y-10,5,"#462f27");disco(w/2,y+14,5,"#462f27");
        }
      }
      fondos.set(tipo,lienzo);return lienzo;
    }
    for(const y of [8,h-28]){
      rect(5,y,w-10,18,4,metal);rect(10,y+6,w-20,5,2,"#4e2524");
    }
    for(const x of [8,w-15]) rect(x,25,7,h-50,2,metal);
    const agudos=tipo==="agudos",x=agudos?203:24;
    rect(x,70,92,650,25,metal);rect(x+6,76,80,638,23,"#241e23");
    for(let j=0;j<16;j++){
      const y=92+38*j;
      for(let k=0;k<5;k++)for(let m=0;m<3;m++) disco(x+16+15*k,y+8*m,3.4,"#9a8d76");
      rect(x+9,y+23,74,6,3,metal);
    }
    rect(agudos?22:132,48,agudos?171:165,696,28,"#370918aa");
    for (const u of [x+4,x+88]) rect(u,101,2,586,1,"#fffcef9c");
    for(const y of [40,760])for(const u of [33,w-33]){
      disco(u,y,7,metal);rect(u-4,y-1,8,2,1,"#4d4141");
    }
  }else{
    const teclado=tipo==="teclado",modulo=tipo==="modulo";
    rect(0,0,w,h,0,teclado?brillo(0,0,0,h,"#4d111b","#aa3642","#751a27","#440910"):brillo(0,0,0,h,"#444f5a","#272d38","#151922"));
    rect(0,4,w,3,0,"#ffffff45");rect(0,h-10,w,10,0,"#0b1019");
    const ancho=teclado?232:196,alto=modulo?129:106;
    const cx=w/2,cy=modulo?106:h*.46;
    rect(cx-ancho/2-11,cy-alto/2-10,ancho+22,alto+20,10,"#080e13");
    rect(cx-ancho/2,cy-alto/2,ancho,alto,4,brillo(cx,cy-alto/2,cx,cy+alto/2,"#14425b","#082338","#15516e"));
    for(let j=0;j<15;j++){
      const nivel=14+Math.round(28*(1+Math.sin(j*1.6)*.57+Math.cos(j*.66)*.38));
      rect(cx-ancho/2+12+j*(ancho-20)/15,cy+alto*.34-nivel,6,nivel,1,"#69d8e5");
    }
    rect(cx-ancho/2+11,cy-alto*.38,ancho*.41,6,1,"#c1eefa");
    rect(cx-ancho/2+11,cy-alto*.27,ancho*.66,3,1,"#78bece");
    if(teclado){
      for(let i=0;i<9;i++){
        const x=82+i*44;
        rueda(x,47,14,(i%5-2)*.4);
        rect(x-3,82,6,107,3,"#220e17");
        for(let k=0;k<=8;k++)rect(x+8,89+k*12,5,1.8,1,"#d7c8b4");
        const y=91+(i*27)%69;
        rect(x-11,y,22,24,4,"#10161b");rect(x-10,y+9,20,4,1,"#eff5fb");
      }
      for(const x of [465,525,585,952,1012,1072]) rueda(x,68,22,x%3-.9);
    }
    for(const lado of [-1,1]){
      const x=teclado?(lado<0?448:930):(lado<0?28:481);
      const cols=teclado?5:4;
      for(let i=0;i<cols;i++)for(let j=0;j<2;j++){
        const u=x+i*37,v=(modulo?212:127)+j*36;
        rect(u,v,30,23,4,"#0b1016");
        rect(u+2,v+2,26,16,3,(i+2*j+lado)%5===0?"#d57040":"#505b66");
        rect(u+5,v+3,19,2,1,"#ffffff60");
      }
    }
    if(teclado){
      rueda(1187,110,46,-.52);
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        const x=1288+i*52,y=28+j*45;
        rect(x,y,43,36,5,"#29141b");rect(x+2,y+2,39,30,3,i===j?"#f1965b":"#b2b5ac");
      }
    }else{
      for(const x of [92,589]) rueda(x,modulo?102:63,modulo?55:30,x===92?-1:.68);
      for(let i=0;i<6;i++)rect(cx-94+i*33,modulo?242:188,24,7,2,i===1?"#ef9b46":"#909eac");
    }
  }
  fondos.set(tipo,lienzo);return lienzo;
}

export function pintarSuperficie(ctx:CanvasRenderingContext2D,v:Vector[],tipo:DetallePanel){
  if(tipo==="nacar" || tipo==="plato"){
    const n=v.length;
    if(n<8 || n%4) return;
    const a=v[0],b=v[n/4],d=v[n/2],e=v[3*n/4];
    const ux=(a[0]-d[0])/2,uy=(a[1]-d[1])/2,vx=(b[0]-e[0])/2,vy=(b[1]-e[1])/2;
    if(Math.abs(ux*vy-uy*vx)<5) return;
    ctx.save();ctx.transform(ux,uy,vx,vy,(a[0]+d[0])/2,(a[1]+d[1])/2);
    const g=ctx.createRadialGradient(-.25,.25,.02,0,0,1);
    const colores=tipo==="nacar"?["#fffef1","#eadcc6","#ae9077","#3c2222"]:["#505967","#252e39","#303a44","#131822"];
    colores.forEach((c,i)=>g.addColorStop([0,.57,.87,1][i],c));
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();
    if(tipo==="nacar"){
      ctx.strokeStyle="#fff9dbb8";ctx.lineWidth=.085;
      ctx.beginPath();ctx.arc(0,0,.78,.38,2.7);ctx.stroke();
      ctx.fillStyle="#ffffffdb";ctx.beginPath();ctx.ellipse(-.27,.39,.25,.094,.5,0,Math.PI*2);ctx.fill();
    }
    if(tipo==="plato"){
      ctx.lineWidth=.009;ctx.strokeStyle="#b0bcc82b";
      for(let k=10;k<26;k++){ctx.beginPath();ctx.arc(0,0,k/27,0,Math.PI*2);ctx.stroke();}
      ctx.fillStyle="#121922";ctx.beginPath();ctx.arc(0,0,.14,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();return;
  }
  const [a,b,,d]=v;
  if(!d) return;
  const u=b[0]-a[0],s=b[1]-a[1],t=d[0]-a[0],w=d[1]-a[1];
  if(Math.abs(u*w-s*t)<12) return;
  ctx.save();ctx.beginPath();ctx.moveTo(a[0],a[1]);
  for(const p of v.slice(1)) ctx.lineTo(p[0],p[1]);
  ctx.closePath();ctx.clip();
  // El baterista mira el panel desde el lado positivo del eje local Y.
  if(tipo==="modulo") ctx.transform(-u,-s,t,w,b[0],b[1]);
  else ctx.transform(u,s,-t,-w,d[0],d[1]);
  if(tipo==="marfil" || tipo==="ebano" || tipo==="pad"){
    const g=ctx.createLinearGradient(0,0,0,1);
    const colores=tipo==="marfil"?["#99988f","#eeeae0","#fffef6","#e3e0d9"]:tipo==="ebano"?["#070a0e","#161c26","#353c44","#0c0f14"]:["#393e45","#282c32","#23262a","#13161b"];
    colores.forEach((c,i)=>g.addColorStop([0,.14,.93,1][i],c));
    ctx.fillStyle=g;ctx.fillRect(0,0,1,1);
    ctx.fillStyle="#fff4";ctx.fillRect(.02,0,.038,1);
    if(tipo==="pad"){
      ctx.strokeStyle="#0c0e13";ctx.lineWidth=.027;ctx.beginPath();ctx.roundRect(.014,.014,.972,.972,.06);ctx.stroke();
      ctx.fillStyle="#c94b31";ctx.fillRect(.38,.93,.24,.025);
    }
  }else if(typeof document!=="undefined"){
    const panel=muestra(tipo);
    if(panel) ctx.drawImage(panel,0,0,1,1);
  }
  ctx.restore();
}
