import { expect, it } from "vitest";
import { analizarPlano } from "../../frontend/banco3d-analisis.ts";
import { equipo, montajeMusico } from "../../frontend/stage-plot-equipo.ts";
import { ANTEBRAZO, refinarContorno } from "../../frontend/stage-plot-humano.ts";
import { elementoNuevo, planoNuevo, posturaDeMusico, tipos, type Tipo } from "../../frontend/stage-plot-modelo.ts";
import { revisarPlano } from "../../frontend/stage-plot-revision.ts";
import { centroide, seCruzan } from "../../frontend/stage-plot-cruces.ts";
import { cruz, producto, restar, unidad, type Vector } from "../../frontend/stage-plot-espacio.ts";

it.each(["acordeon","guitarra","bajo"] as const)("%s ajusta la caja a la ropa sin hundirla y conserva los broches",tipo=>{
  for(const estatura of [1.2,1.75,2.2]) for(const silueta of ["mujer","hombre"] as const)
    for(const prenda of ["pantalón","vestido"] as const){
      const e={...elementoNuevo(tipo,0,0),musico:{estatura,apariencia:{silueta,prenda}}};
      const m=montajeMusico(e,true,true)!;
      const ropa=m.cuerpo.slice(0,m.cuerpo.findIndex(p=>p.prenda==="camisa")+1);
      const cajas=m.instrumento.filter(p=>p.fuelle || p.anclajesCorrea || p.superficie==="agudos" || p.superficie==="bajos");
      const hayCruce=(d:number)=>cajas.some(p=>ropa.some(q=>seCruzan(q.vertices,
        p.vertices.map(([x,y,z])=>[x,y+d,z]))));
      expect(hayCruce(.0019)).toBe(false);
      expect(hayCruce(.0022)).toBe(true);
      const piezas=equipo(e,true,true);
      const bandas=piezas.filter(p=>p.correaMusico==="banda");
      const broches=piezas.filter(p=>p.correaMusico==="broche");
      expect(broches).toHaveLength(bandas.length*2);
      bandas.forEach((p,i)=>{
        const extremos=[p.vertices.slice(0,2),p.vertices.slice(-2)];
        extremos.forEach((par,j)=>{
          const centro=centroide(broches[i*2+j].vertices.slice(0,12));
          expect(Math.hypot(...restar(centro,centroide(par)))).toBeLessThan(1e-8);
        });
        const cima=Math.max(...p.vertices.map(v=>v[2]));
        const cuello=Math.max(...ropa.at(-1)!.vertices.map(v=>v[2]));
        expect(Math.abs(cima-cuello)).toBeLessThan(.025*estatura/1.75);
      });
    }
});

it.each(["acordeon","guitarra","bajo"] as const)(
  "%s mantiene la longitud del antebrazo y la dirección de la palma al mover el codo",tipo=>{
    for(const silueta of ["hombre","mujer"] as const) for(const estatura of [1.2,1.5,1.75,1.95,2.2]){
      const e={...elementoNuevo(tipo,0,0),musico:{estatura,apariencia:{silueta}}};
      const m=montajeMusico(e,true,true)!;
      const mangas=m.cuerpo.filter(p=>p.manga==="antebrazo");
      const palmas=m.manos.filter(p=>p.unionMuneca==="inicio");
      expect(mangas).toHaveLength(2);
      for(const [i,manga] of mangas.entries()){
        // La manga cubre el 72 % del antebrazo. Hay cuatro aros de remate en el codo.
        const n=manga.anilloSuave!, p=palmas[i], k=p.anilloSuave!;
        const codo=centroide(manga.vertices.slice(4*n,5*n));
        const antebrazo=restar(centroide(manga.vertices.slice(-n)),codo);
        expect(Math.hypot(...antebrazo)/.72).toBeCloseTo(ANTEBRAZO*estatura/1.75,5);
        const palma=restar(centroide(p.vertices.slice(3*k,4*k)),centroide(p.vertices.slice(0,k)));
        const limite=tipo==="acordeon" ? 53 : i===0 ? 59 : 33;
        expect(producto(unidad(antebrazo),unidad(palma))).toBeGreaterThan(Math.cos(limite*Math.PI/180));
      }
    }
  });

it.each(["acordeon","guitarra","bajo"] as const)(
  "%s conserva los mismos contactos individuales al cambiar talla y orientación",tipo=>{
    let inicial:string[]|undefined;
    for(const estatura of [1.2,1.5,1.75,1.95,2.2]){
      const e={...elementoNuevo(tipo,5,3),giro:estatura*63,z:.45,musico:{estatura}};
      const r=analizarPlano({...planoNuevo(),elementos:[e]});
      const yemas=r.contactos.filter(c=>c.yema);
      expect(r.internos).toEqual([]);
      expect(yemas).toHaveLength(6);
      expect(yemas.filter(c=>c.que.includes("pulgar"))).toHaveLength(2);
      const nombres=yemas.map(c=>c.que);
      inicial ??= nombres;
      expect(nombres).toEqual(inicial);
      if(tipo==="acordeon") {
        const botones=nombres.filter(n=>n.includes("botón"));
        expect(new Set(botones.map(n=>n.split(" → ")[1])).size).toBe(4);
        expect(botones.filter(n=>n.includes("bajos"))).toHaveLength(2);
        expect(botones.filter(n=>n.includes("agudos"))).toHaveLength(2);
      }
      for(const c of yemas) expect(c.distancia,c.que).toBeLessThan(.0001);
      const m=montajeMusico(e,true,true)!;
      for(const d of m.manos.filter(p=>p.digitacion)){
        const punto=centroide(d.vertices.slice(-d.anilloSuave!));
        const suave=refinarContorno(d);
        expect(Math.hypot(...restar(centroide(suave.vertices.slice(-suave.anilloSuave!)),punto))).toBeLessThan(.0001);
        expect(Math.max(...suave.vertices.map(v=>v[1]))).toBeLessThanOrEqual(punto[1]+.0001);
      }
    }
  });

it.each(["acordeon","guitarra","bajo"] as const)("%s reparte el cierre de los dedos y conserva el apoyo de los pulgares",tipo=>{
  for(const estatura of [1.2,1.5,1.75,1.95,2.2]){
    const m=montajeMusico({...elementoNuevo(tipo,0,0),musico:{estatura}},true,true)!;
    const dedos=m.manos.filter(p=>p.yema);
    for(const d of dedos.filter(p=>!p.pulgar)){
      const centro=(i:number)=>centroide(d.vertices.slice(i*8,i*8+8));
      const a=unidad(restar(centro(3),centro(0))), b=unidad(restar(centro(4),centro(3)));
      const c=unidad(restar(centro(6),centro(4)));
      for(const giro of [producto(a,b),producto(b,c)]) {
        expect(giro).toBeGreaterThan(-.35);
        expect(giro).toBeLessThan(.99);
      }
    }
    const apoyos=dedos.filter(p=>p.pulgar && p.respaldo);
    if(tipo==="acordeon"){
      const centros=(i:number)=>[3,4,5,6].map(j=>centroide(dedos[i].vertices.slice(j*8,j*8+8)));
      for(const medio of [1,6]) for(const vecino of [medio-1,medio+1]){
        for(const a of centros(medio)) for(const b of centros(vecino))
          expect(Math.hypot(...restar(a,b))).toBeGreaterThan(.015*estatura/1.75);
      }
    }
    expect(apoyos).toHaveLength(tipo==="acordeon"?2:1);
    for(const d of apoyos){
      const v=m.instrumento.find(p=>p.respaldo===d.respaldo)!.vertices;
      // La caja de bajos va inclinada por el abanico del fuelle: se mide según la normal de su costado.
      const lateral=unidad(restar(v[1],v[0]));
      const normal=tipo!=="acordeon" ? [0,1,0] as Vector : d.respaldo==="borde de agudos" ? lateral.map(u=>-u) as Vector : lateral;
      const limite=Math.max(...v.map(q=>producto(q,normal)));
      const suave=refinarContorno(d);
      for(const p of [d,suave,refinarContorno(suave,true)]){
        const n=p.anilloSuave!;
        for(const q of p.vertices.slice(-n)) expect(producto(q,normal)).toBeCloseTo(limite,7);
        for(const q of p.vertices.slice(-2*n,-n)) expect(producto(q,normal)).toBeGreaterThanOrEqual(limite-1e-7);
      }
    }
  }
});

it.each(["guitarra","bajo"] as const)("%s apoya la cuerda en el metal y la yema detrás",tipo=>{
  for(const estatura of [1.2,1.75,2.2]){
    const m=montajeMusico({...elementoNuevo(tipo,0,0),musico:{estatura}},true,true)!;
    const dedos=m.manos.filter(p=>p.yema);
    for(const [i,traste] of [[0,6],[2,8]]){
      const metal=m.instrumento.find(p=>p.traste===traste)!;
      const tramo=m.instrumento.find(p=>p.apoyoTraste===traste)!;
      const v=tramo.vertices, inicio=centroide(v.slice(0,4));
      const eje=unidad(restar(centroide(v.slice(4)),inicio));
      const corona=centroide(metal.vertices);
      expect(Math.abs(producto(restar(inicio,corona),eje))).toBeLessThan(.0003);
      expect(Math.max(...v.slice(0,4).map(q=>q[1]))).toBeCloseTo(Math.min(...metal.vertices.map(q=>q[1])),5);
      const punto=centroide(dedos[i].vertices.slice(-dedos[i].anilloSuave!));
      const distancia=producto(restar(punto,corona),eje);
      expect(distancia).toBeGreaterThan(.0035);
      expect(distancia).toBeLessThan(.007);
    }
  }
});

it.each(["trompeta","trombon","guacharaca","campana"] as const)(
  "%s conserva la pinza a 1 mm del mango incluso al suavizar el dedo",tipo=>{
    for(const estatura of [1.2,1.5,1.75,1.95,2.2]){
      const m=montajeMusico({...elementoNuevo(tipo,0,0),musico:{estatura}},true,true)!;
      const tubos=m.instrumento.filter(p=>p.contactoMano && p.contactoMano!=="piston");
      expect(tubos.length).toBeGreaterThan(0);
      for(const tubo of tubos){
        const n=tubo.anilloSuave!, v=tubo.vertices;
        const a=centroide(v.slice(0,n)), b=centroide(v.slice(-n));
        const eje=unidad(restar(b,a)), largo=Math.hypot(...restar(b,a));
        const r0=Math.hypot(...restar(v[0],a)), r1=Math.hypot(...restar(v.at(-1)!,b));
        const i=tubo.contactoMano==="apoyo"?0:5;
        const dedos=m.manos.filter(p=>p.yema).slice(i,i+5);
        expect(dedos).toHaveLength(5);
        for(const d of dedos) for(const p of [d,refinarContorno(d)]){
          const separacion=p.vertices.map(v=>{
            const delta=restar(v,a), t=producto(eje,delta);
            if(t<0 || t>largo) return Infinity;
            const distancia=Math.sqrt(Math.max(0,producto(delta,delta)-t*t));
            return distancia-r0-(r1-r0)*t/largo;
          });
          expect(Math.abs(Math.min(...separacion))).toBeLessThan(.001);
        }
      }
    }
  });

it.each(["teclado","cajaVallenata","tamborAlegre","congas","congasTres","bongo","percusion","trompeta"] as const)(
  "%s mide las yemas contra la superficie al girar y cambiar de estatura", tipo=>{
    for(const estatura of [1.2,1.5,1.75,1.95,2.2]){
      const e={...elementoNuevo(tipo,5,3),giro:37,z:.45,musico:{estatura}};
      const r=analizarPlano({...planoNuevo(),elementos:[e]});
      const yemas=r.contactos.filter(c=>c.yema);
      expect(yemas).toHaveLength(tipo==="teclado"?4:tipo==="trompeta"?3:8);
      for(const y of yemas) expect(y.distancia,y.que).toBeLessThanOrEqual(.001);
      expect(r.internos).toEqual([]);
    }
  });

it.each(["teclado","cajaVallenata","tamborAlegre","bongo"] as const)(
  "%s mantiene los pulgares sobre la superficie y el contacto al suavizar",tipo=>{
    for(const estatura of [1.2,1.75,2,2.2]){
      const e={...elementoNuevo(tipo,0,0),musico:{estatura}};
      const m=montajeMusico(e,true,true)!;
      // El atril del bongó baja con las tallas bajas; la caja va entre los muslos, a la altura de quien la toca.
      const superficie=tipo==="teclado"?e.alto*.986:tipo==="bongo"?e.alto*Math.max(.72,Math.min(1,estatura/1.75)):tipo==="cajaVallenata"?Math.max(e.alto,.74*estatura/1.75):e.alto;
      const dedos=m.manos.filter(p=>p.yema);
      expect(dedos).toHaveLength(10);
      for(const d of dedos) for(const p of [d,refinarContorno(d)]){
        // El parche de la caja vallenata va inclinado: la altura se mide sobre su propio plano.
        const parche=tipo==="cajaVallenata" ? m.instrumento.find(q=>q.caraContacto)! : undefined;
        const aro=parche?.vertices.slice(-parche.ladosCilindro!), centro=aro && centroide(aro);
        const normal=aro && unidad(cruz(restar(aro[0],centro!),restar(aro[Math.floor(aro.length/4)],centro!)));
        const z=Math.min(...p.vertices.map(v=>normal ? superficie+producto(restar(v,centro!),normal) : v[2]));
        expect(z).toBeGreaterThanOrEqual(superficie-.001);
        if(d.pulsa) expect(z).toBeCloseTo(superficie,5);
      }
    }
  });

it("la revisión detecta una guacharaca ensanchada sin inventar un cruce al ocultar la figura",()=>{
  const e={...elementoNuevo("guacharaca",5,3),giro:-40,musico:{estatura:1.75}};
  const p={...planoNuevo(),elementos:[e]};
  expect(analizarPlano(p).internos).toEqual([]);
  // Sale del contorno del torso y va separada de la camisa: el cruce aparece al engrosarla mucho hacia el cuerpo.
  e.fondo*=2.6;
  expect(revisarPlano(p).some(h=>h.control==="cruce-interno")).toBe(true);
  expect(analizarPlano(p,false).internos).toEqual([]);
});

it.each((Object.keys(tipos) as Tipo[]).filter(t=>posturaDeMusico(t) && t!=="saxofonista"))("%s no estira los brazos para alcanzar el instrumento",tipo=>{
  for(const detalle of [false,true]) for(const estatura of [1.5,1.75,1.95]){
    const m=montajeMusico({...elementoNuevo(tipo,0,0),musico:{visible:true,estatura}},true,detalle)!;
    for(const manga of m.cuerpo.filter(p=>p.manga==="antebrazo")){
      const n=manga.anilloSuave!;
      const largo=Math.hypot(...restar(centroide(manga.vertices.slice(-n)),centroide(manga.vertices.slice(4*n,5*n))))/.72;
      expect(largo/(ANTEBRAZO*estatura/1.75),`${estatura} m`).toBeLessThan(1.045);
      expect(largo/(ANTEBRAZO*estatura/1.75),`${estatura} m`).toBeGreaterThan(.98);
    }
  }
});
