import { labios, LAMINA, parpados, rasgosDe, sobreLinea, zonaDeBarba, type Cabeza } from "./stage-plot-cabeza.ts";
import { coloresCabello, tonosPiel } from "./stage-plot-modelo.ts";

// Ojos, cejas, labios y poros, dibujados de frente con las mismas curvas que
// dan relieve a la malla. El fondo es transparente: el tono de piel va en ella.

const canal = (c: string, i: number) => parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16);
const tinte = (a: string, b: string, t: number) => "rgb(" + [0, 1, 2].map(i => Math.round(canal(a, i) + (canal(b, i) - canal(a, i)) * t)).join() + ")";
const conAlfa = (c: string, a: number) => c.replace("rgb(", "rgba(").replace(")", "," + a + ")");

/** De cerca hay 6,4 puntos por milímetro; en la vista general basta la mitad y ocupa la cuarta parte. */
export function pintarRostro({ apariencia: a, gesto: g }: Cabeza, fina = true) {
  const ESCALA = fina ? 6400 : 3200;
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(2 * LAMINA.x * ESCALA);
  lienzo.height = Math.round((LAMINA.arriba - LAMINA.abajo) * ESCALA);
  const c = lienzo.getContext("2d")!, r = rasgosDe(a, g), piel = tonosPiel[a.piel], { mujer, ojo, boca } = r;
  const X = (x: number) => (x + LAMINA.x) * ESCALA, Z = (z: number) => (LAMINA.arriba - z) * ESCALA, mm = ESCALA / 1000;
  let semilla = 7919;
  const azar = () => (semilla = (Math.imul(semilla, 1664525) + 1013904223) >>> 0) / 4294967296;
  const curva = (puntos: [number, number][], cerrar = true) => {
    c.beginPath();
    puntos.forEach(([x, z], i) => i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z)));
    if (cerrar) c.closePath();
  };
  const difuso = (x: number, z: number, rx: number, rz: number, color: string, alfa: number) => {
    c.save(); c.translate(X(x), Z(z)); c.scale(rx * ESCALA, rz * ESCALA);
    const d = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    d.addColorStop(0, conAlfa(color, alfa)); d.addColorStop(.5, conAlfa(color, alfa * .55)); d.addColorStop(1, conAlfa(color, 0));
    c.fillStyle = d; c.fillRect(-1, -1, 2, 2); c.restore();
  };
  const serie = (n: number) => Array.from({ length: n + 1 }, (_, i) => 2 * i / n - 1);

  // Poros y variaciones pequeñas, que se apagan antes de llegar al borde.
  for (let i = 0; i < 5200; i++) {
    const x = (azar() * 2 - 1) * .062, z = 1.525 + azar() * .185;
    c.fillStyle = i % 2 ? "rgba(92,38,24,.035)" : "rgba(255,226,200,.035)";
    c.beginPath(); c.arc(X(x), Z(z), (.12 + azar() * .22) * mm, 0, 7); c.fill();
  }
  if (!mujer) {
    // Sombra de barba recién afeitada.
    const barba = tinte(coloresCabello[a.colorCabello], piel, .35);
    for (let i = 0; i < 9000; i++) {
      const x = (azar() * 2 - 1) * .056, z = 1.520 + azar() * .075;
      const l = labios(boca, r.zBoca, x), alto = 1.571 + 14 * x * x;
      const enBoca = z < l.techo + .001 && z > l.piso - .001 && Math.abs(x) < boca.ancho + .002;
      const zona = z < alto || (z < r.zNariz - .006 && z > l.techo && Math.abs(x) < boca.ancho + .004);
      if (enBoca || !zona || azar() > 1.25 - Math.abs(x) / .056) continue;
      c.fillStyle = conAlfa(barba, .08);
      c.fillRect(X(x), Z(z), .16 * mm, .38 * mm);
    }
  }

  if (!mujer && a.barba !== "sin barba") {
    // Barba pelo a pelo: cae del bigote a los lados y por la quijada hacia abajo, con dos tonos.
    const oscuro = tinte(coloresCabello[a.colorCabello], "#0c0807", .30), medio = tinte(coloresCabello[a.colorCabello], piel, .22);
    for (let i = 0; i < (fina ? 26000 : 11000); i++) {
      const x = (azar() * 2 - 1) * .066, z = 1.512 + azar() * .098, y = -Math.sqrt(Math.max(.0009, .0096 * (1 - (x / .078) ** 2))) + .004, zona = zonaDeBarba(a.barba, r, x, y, z);
      if (azar() > zona * 1.15 + (zona > .02 ? .03 : 0)) continue;
      const bigote = z > r.zBoca, abre = (bigote ? 1.05 : .30) * Math.sign(x) * Math.min(1, Math.abs(x) / .010) + (azar() - .5) * .8, l = (bigote ? .0036 : .0030) * (.7 + .6 * azar());
      c.strokeStyle = conAlfa(azar() < .68 ? oscuro : medio, .34 + .40 * azar()); c.lineWidth = (.15 + .13 * azar()) * mm;
      c.beginPath(); c.moveTo(X(x), Z(z)); c.quadraticCurveTo(X(x + Math.sin(abre) * l * .6), Z(z - Math.cos(abre) * l * .4), X(x + Math.sin(abre) * l), Z(z - Math.cos(abre) * l)); c.stroke();
    }
  }

  // Pelitos del nacimiento: rompen el borde entre la frente y el cabello.
  if (a.cabello !== "sin cabello" && a.gorro === "ninguno") {
    const color = tinte(coloresCabello[a.colorCabello], "#0c0807", .35), corto = a.cabello === "rapado";
    for (let i = 0; i < (fina ? 5200 : 2600); i++) {
      const x = (azar() * 2 - 1) * .070, y = -.090 * Math.sqrt(1 - (x / .079) ** 2);
      let abajo = 1.62, arriba = 1.73;
      for (let k = 0; k < 12; k++) { const m = (abajo + arriba) / 2; if (sobreLinea(a.silueta, x, y, m) > 0) arriba = m; else abajo = m; }
      const l = corto ? .0016 : .004 + .007 * azar() ** 2, sale = .0085 * azar() ** 1.7, z = abajo + .003 - sale, lado = Math.sign(x) * (.15 + 9 * Math.abs(x)) + (azar() - .5) * .7;
      c.strokeStyle = conAlfa(color, (.60 - 62 * sale) * (.3 + .7 * azar())); c.lineWidth = (.13 + .12 * azar()) * mm;
      c.beginPath(); c.moveTo(X(x), Z(z)); c.quadraticCurveTo(X(x + lado * l * .3), Z(z + l * .6), X(x + lado * l * .2), Z(z + l)); c.stroke();
    }
  }

  // Narinas: media luna que sigue la aleta, más honda junto al tabique y con el borde difuso.
  for (const lado of [-1, 1]) {
    const an = r.nariz.ala, x0 = (mujer ? .0070 : .0082) * an, z0 = r.zNariz + (mujer ? .0026 : .0018) + r.nariz.alza * .5, a0 = (mujer ? .0030 : .0036) * an, b0 = mujer ? .0015 : .0017;
    const forma = (k: number) => serie(24).map((t): [number, number] => { const w = Math.PI * (t + 1), q = Math.cos(w); return [lado * (x0 + a0 * k * q), z0 + b0 * k * Math.sin(w) * (1 + .25 * q) + .0012 * (1 - q * q) - .0009 * q]; });
    c.save(); c.filter = "blur(" + .75 * mm + "px)"; curva(forma(1.12)); c.fillStyle = conAlfa(tinte(piel, "#4a1f16", .62), .55); c.fill(); c.restore();
    c.save(); c.filter = "blur(" + .38 * mm + "px)"; curva(forma(.74)); c.fillStyle = conAlfa(tinte(piel, "#2c110d", .80), .80); c.fill(); c.restore();
  }

  // Labios.
  const luzPiel = Math.min(1, (canal(piel, 0) + canal(piel, 1) + canal(piel, 2)) / 480);
  const rosado = tinte("#6d2c2e", mujer ? "#bc4250" : "#a84c48", luzPiel ** 1.5).replace(/rgb\((\d+),(\d+),(\d+)\)/, (_, ...n) => "#" + n.slice(0, 3).map(v => (+v).toString(16).padStart(2, "0")).join("")), base = tinte(piel, rosado, mujer ? .44 : .28), oscuro = tinte(piel, "#6b2f2c", .50);
  const xs = serie(60).map(t => t * boca.ancho), en = xs.map(x => labios(boca, r.zBoca, x));
  const borde = (k: "techo" | "alto" | "bajo" | "piso") => xs.map((x, i): [number, number] => [x, en[i][k]]);
  c.save();
  c.filter = "blur(" + .35 * mm + "px)";
  curva([...borde("techo"), ...borde("alto").reverse()]); c.fillStyle = tinte(piel, rosado, mujer ? .56 : .38); c.fill();
  curva([...borde("bajo"), ...borde("piso").reverse()]); c.fillStyle = base; c.fill();
  c.restore();
  c.save();
  curva([...borde("techo"), ...borde("piso").reverse()]); c.clip();
  for (let i = 0; i < 46; i++) {
    const x = (azar() * 2 - 1) * boca.ancho * .92, l = labios(boca, r.zBoca, x), abajo = i % 3 > 0;
    c.strokeStyle = "rgba(70,18,22,.06)"; c.lineWidth = .22 * mm;
    curva(abajo ? [[x, l.bajo - .0004], [x * 1.05, l.piso + .002]] : [[x, l.alto + .0004], [x * 1.04, l.techo - .0018]], false); c.stroke();
  }
  // Luz en las dos almohadillas de abajo y en el centro de arriba; sombra hacia la comisura y bajo el borde.
  for (const lado of [-1, 1]) {
    const l = labios(boca, r.zBoca, boca.ancho * .33), medio = labios(boca, r.zBoca, boca.ancho * .8);
    difuso(lado * boca.ancho * .33, l.bajo - (l.bajo - l.piso) * .42, boca.ancho * .34, (l.bajo - l.piso) * .30, "rgb(255,226,214)", lado < 0 ? .30 : .20);
    difuso(lado * boca.ancho * .92, medio.linea, boca.ancho * .30, .0040, oscuro, .34);
  }
  const eje = labios(boca, r.zBoca, 0);
  difuso(0, eje.alto + (eje.techo - eje.alto) * .34, .0050, (eje.techo - eje.alto) * .34, "rgb(255,226,214)", .15);
  difuso(0, eje.piso + .0006, boca.ancho * .62, .0016, oscuro, .22);
  c.restore();
  if (boca.apertura > .001) {
    c.save();
    curva([...borde("alto"), ...borde("bajo").reverse()]); c.fillStyle = "#4a1c1e"; c.fill(); c.clip();
    const medio = labios(boca, r.zBoca, 0);
    if (g.canta) {
      c.fillStyle = "#b0585a"; c.beginPath(); c.ellipse(X(0), Z(medio.bajo - .0005), .0125 * ESCALA, .0066 * ESCALA, 0, 0, 7); c.fill();
      difuso(0, medio.bajo + .003, .009, .004, "rgb(196,104,104)", .5);
    }
    // Arcada superior como una sola franja clara: dibujar diente por diente endurece la sonrisa.
    const alto = g.canta ? .0048 : .0050, bordes = xs.map(x => x * .84), arco = (x: number) => medio.alto + .0016 + (g.sonrie ? 6 : 9) * x * x;
    c.save(); c.filter = "blur(" + .3 * mm + "px)"; c.fillStyle = "#efe7dc";
    curva([...bordes.map((x): [number, number] => [x, arco(x)]), ...bordes.map((x): [number, number] => [x, arco(x) - alto * (1 - .35 * (x / boca.ancho) ** 2)]).reverse()]); c.fill(); c.restore();
    // El labio superior proyecta sombra sobre los dientes.
    c.lineWidth = 2.6 * mm; c.strokeStyle = "rgba(70,26,24,.30)"; c.filter = "blur(" + .8 * mm + "px)"; curva(borde("alto"), false); c.stroke();
    c.restore();
  } else {
    c.save(); c.filter = "blur(" + .18 * mm + "px)"; c.strokeStyle = conAlfa(oscuro, .70); c.lineCap = "round"; c.lineWidth = .85 * mm;
    curva(xs.map((x, i) => [x * 1.02, en[i].linea + .00035 * Math.sin(Math.abs(x) / boca.ancho * 5)]), false); c.stroke(); c.restore();
  }
  for (const lado of [-1, 1]) difuso(lado * (boca.ancho + .0008), r.zBoca + boca.curva, .0036, .0030, oscuro, .24 + .12 * r.risa);

  // Ojos.
  const pliegue = tinte(piel, "#45201a", .55), iris = a.colorCabello === "rubio" ? "#5f7f8c" : a.colorCabello === "rojizo" ? "#6b7f4c" : a.colorCabello === "castaño claro" ? "#7d5a30" : "#533220";
  for (const lado of [-1, 1]) {
    const ts = serie(48), P = (t: number, dz: number): [number, number] => [lado * (ojo.x + t * ojo.ancho), ojo.z + dz];
    const arriba = ts.map(t => P(t, parpados(ojo, t).arriba)), abajo = ts.map(t => P(t, parpados(ojo, t).abajo));
    const cx = lado * (ojo.x - .00045) + g.mirada[0], cz = ojo.z + .0009 + g.mirada[1];
    difuso(lado * (ojo.x - .002), ojo.z + .0075, .0165, .0062, pliegue, mujer ? .24 : .15);
    difuso(lado * (ojo.x - .001), ojo.z - .0072, .0145, .0042, pliegue, .09);
    c.save();
    curva([...arriba, ...abajo.slice().reverse()]);
    c.fillStyle = tinte("#ab9b8f", "#e2d8cf", luzPiel); c.fill(); c.clip();
    difuso(lado * (ojo.x - ojo.ancho * .95), ojo.z - .0006, .0046, .0036, "rgb(214,150,136)", .55);
    difuso(lado * (ojo.x + ojo.ancho), ojo.z, .006, .006, "rgb(150,116,104)", .28);
    const R = .0070 * ESCALA, x = X(cx), y = Z(cz), oscura = tinte(iris, "#120b08", .62);
    const d = c.createRadialGradient(x, y, 0, x, y, R);
    d.addColorStop(0, tinte(iris, "#120b08", .35)); d.addColorStop(.5, tinte(iris, "#c8925e", .08)); d.addColorStop(.80, tinte(iris, "#d0a070", .16)); d.addColorStop(.92, oscura); d.addColorStop(1, conAlfa(oscura, .0));
    c.fillStyle = d; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
    for (let i = 0; i < 70; i++) {
      const w = i / 70 * 2 * Math.PI, r0 = R * (.44 + .1 * azar()), r1 = R * (.68 + .18 * azar());
      c.strokeStyle = i % 2 ? "rgba(255,214,160,.17)" : "rgba(20,10,6,.20)"; c.lineWidth = .13 * mm;
      c.beginPath(); c.moveTo(x + r0 * Math.cos(w), y + r0 * Math.sin(w)); c.lineTo(x + r1 * Math.cos(w), y + r1 * Math.sin(w)); c.stroke();
    }
    c.fillStyle = "#0b0707"; c.beginPath(); c.arc(x, y, R * .47, 0, 7); c.fill();
    // Sombra del párpado sobre el globo.
    c.save(); c.filter = "blur(" + .75 * mm + "px)"; c.strokeStyle = "rgba(52,28,22,.46)"; c.lineWidth = 2.8 * mm; curva(arriba, false); c.stroke(); c.restore();
    c.fillStyle = "rgba(255,255,255,.95)"; c.beginPath(); c.ellipse(x - .0017 * ESCALA, y - .0020 * ESCALA, .00145 * ESCALA, .00135 * ESCALA, 0, 0, 7); c.fill();
    c.fillStyle = "rgba(220,232,255,.30)"; c.beginPath(); c.ellipse(x + .0021 * ESCALA, y + .0021 * ESCALA, .0011 * ESCALA, .0006 * ESCALA, -.6, 0, 7); c.fill();
    c.restore();
    // Línea húmeda y pestañas: más gruesas hacia la sien.
    c.strokeStyle = tinte(piel, "#c47a6c", .45); c.lineWidth = .42 * mm; curva(abajo.slice(4, 46), false); c.stroke();
    c.fillStyle = mujer ? "rgba(20,11,9,.95)" : "rgba(34,20,16,.86)";
    const grueso = (t: number) => (mujer ? .00150 : .00115) * (.42 + .62 * (t + 1) / 2) * Math.max(.12, 1 - t ** 6);
    curva([...arriba, ...ts.map(t => P(t + (t > .9 ? .05 : 0), parpados(ojo, t).arriba + grueso(t))).reverse()]); c.fill();
    c.lineCap = "round";
    for (let i = 0; i < 34; i++) {
      const t = -.72 + 1.68 * i / 33, z = parpados(ojo, t).arriba + .0003, largo = (mujer ? .0026 : .0010) * (.35 + .65 * (t + 1) / 2);
      c.strokeStyle = mujer ? "rgba(20,11,9,.50)" : "rgba(34,20,16,.45)"; c.lineWidth = .16 * mm;
      curva([P(t, z), P(t + .06 + .14 * t, z + largo)], false); c.stroke();
      if (i % 2 === 0) { const b = parpados(ojo, t).abajo; c.strokeStyle = "rgba(40,22,18,.32)"; curva([P(t, b - .0002), P(t + .06 * t, b - .0010)], false); c.stroke(); }
    }
    c.save(); c.filter = "blur(" + .4 * mm + "px)"; c.strokeStyle = conAlfa(pliegue, Math.min(.75, .56 * ojo.pliegue)); c.lineWidth = .7 * mm;
    curva(ts.slice(3).map(t => P(t * 1.05, parpados(ojo, t).arriba + .0030 + .0011 * (1 - t * t))), false); c.stroke(); c.restore();

    // Cejas pelo a pelo: nacen verticales junto a la nariz y se acuestan hacia la sien.
    const color = tinte(coloresCabello[a.colorCabello], "#1c1310", a.colorCabello === "canoso" ? .35 : .5);
    const eje = (u: number): [number, number] => {
      const animo = (g.concentrado ? .0006 : g.canta ? .0018 : g.sonrie ? .00135 : .0014) * (1 - u);
      // En la mujer nacen más altas y casi a nivel: inclinadas hacia la nariz endurecen la mirada.
      return [(mujer ? .0152 : .0144) + (mujer ? .0378 : .0385) * u, 1.6488 + (mujer ? .0040 : .0030) * Math.sin(Math.PI * Math.min(1, u ** 1.7 * .86)) + (mujer ? .0008 : .0022) * u - .0036 * u ** 4 + (mujer ? .0024 : 0) + animo];
    };
    const ancho = (u: number) => (mujer ? .0030 : .0046) * { ovalado: 1, redondo: .92, cuadrado: 1.15, fino: .9 }[a.rostro] * Math.min(1, .55 + 3 * u) * (1 - u ** 2.6);
    c.save(); c.filter = "blur(" + .7 * mm + "px)"; c.fillStyle = conAlfa(color, .54);
    const us = Array.from({ length: 30 }, (_, i) => i / 29);
    curva([...us.map((u): [number, number] => [lado * eje(u)[0], eje(u)[1] + ancho(u) * .85]), ...us.map((u): [number, number] => [lado * eje(u)[0], eje(u)[1] - ancho(u) * .85]).reverse()]); c.fill(); c.restore();
    for (let i = 0; i < 330; i++) {
      const u = azar() ** .9, [x0, z0] = eje(u), v = azar() * 2 - 1, inclina = 1.25 - 1.15 * Math.min(1, u * 1.7) - .5 * Math.max(0, v), l = .0030 + azar() * .0018;
      const px = x0, pz = z0 + v * ancho(u);
      c.strokeStyle = conAlfa(color, .32 + .34 * azar()); c.lineWidth = (.14 + .1 * azar()) * mm;
      curva([[lado * px, pz], [lado * (px + l * Math.cos(inclina)), pz + l * Math.sin(inclina) * .75]], false); c.stroke();
    }
  }
  return lienzo;
}
