// Programas de la tarjeta gráfica (GLSL ES 3.00). Las unidades son metros y el eje z sube.

const CAMARA = `
uniform vec3 u_ojo, u_centro, u_derecha, u_arriba, u_atras;
uniform vec4 u_lente;   // foco, cx, cy, distancia (0 en perspectiva)
uniform vec4 u_marco;   // ancho, alto, cerca, lejos
vec4 alLienzo(vec3 p, float adelanto) {
  vec3 d = p - u_ojo;
  float X = dot(d, u_derecha), Y = dot(d, u_arriba), Z = -dot(d, u_atras);
  float cerca = u_marco.z, lejos = u_marco.w, zb = Z - adelanto;
  if (u_lente.w > 0.) {
    float k = u_lente.x / u_lente.w;
    return vec4(2. * (u_lente.y + k * X) / u_marco.x - 1., 1. - 2. * (u_lente.z - k * Y) / u_marco.y, 2. * (zb - cerca) / (lejos - cerca) - 1., 1.);
  }
  float a = (lejos + cerca) / (lejos - cerca), b = -2. * lejos * cerca / (lejos - cerca);
  return vec4(2. * (u_lente.y * Z + u_lente.x * X) / u_marco.x - Z, Z - 2. * (u_lente.z * Z - u_lente.x * Y) / u_marco.y, zb > cerca ? (a * zb + b) * Z / zb : a * Z + b, Z);
}`;

const RUIDO = `
float azar(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ruido(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(azar(i), azar(i + vec3(1,0,0)), f.x), mix(azar(i + vec3(0,1,0)), azar(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(azar(i + vec3(0,0,1)), azar(i + vec3(1,0,1)), f.x), mix(azar(i + vec3(0,1,1)), azar(i + vec3(1,1,1)), f.x), f.y), f.z);
}`;

export const VERTICES = `#version 300 es
layout(location=0) in vec3 a_posicion;
layout(location=1) in vec3 a_normal;
layout(location=2) in vec4 a_color;
layout(location=3) in vec3 a_uv;
layout(location=4) in vec4 a_material;
uniform vec4 u_modelo; // x, y, z, giro
${CAMARA}
out vec3 v_mundo, v_local, v_normal, v_color;
out vec2 v_uv;
out vec4 v_material;
vec3 girar(vec3 p) { float c = cos(u_modelo.w), s = sin(u_modelo.w); return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); }
void main() {
  v_local = a_posicion;
  v_mundo = girar(a_posicion) + u_modelo.xyz;
  v_normal = girar(a_normal);
  v_color = a_color.rgb;
  v_uv = a_uv.xy;
  v_material = a_material;
  vec3 vista = u_lente.w > 0. ? u_atras : normalize(u_ojo - v_mundo);
  gl_Position = alLienzo(v_mundo, a_uv.z * clamp(dot(v_normal, vista) * 1.6, 0., 1.));
}`;

export const FRAGMENTOS = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 v_mundo, v_local, v_normal, v_color;
in vec2 v_uv;
in vec4 v_material;
uniform vec3 u_ojo, u_atras;
uniform vec4 u_lente;
uniform sampler2D u_textura;
uniform sampler2DShadow u_sombras;
uniform mat4 u_luz;
uniform vec3 u_principal;
uniform float u_texel;
uniform vec3 u_ambiente;      // luz de sala, principal y pantalla
uniform vec4 u_rejilla;       // paso, ancho, fondo, visible
uniform int u_focos;
uniform vec4 u_focoOrigen[16], u_focoSuelo[16];
uniform vec3 u_focoColor[16];
uniform vec2 u_focoEje[16];
out vec4 salida;
${RUIDO}
vec3 lineal(vec3 c) { return pow(c, vec3(2.2)); }

float sombra(vec3 p, vec3 n) {
  float inclinacion = 1. - max(0., dot(n, u_principal));
  vec4 q = u_luz * vec4(p + n * (.006 + .02 * inclinacion), 1.);
  vec3 s = q.xyz * .5 + .5;
  if (any(lessThan(s, vec3(0.))) || any(greaterThan(s, vec3(1.)))) return 1.;
  float a = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  float total = 0.;
  for (int i = 0; i < 12; i++) {
    float r = sqrt((float(i) + .5) / 12.), t = a + float(i) * 2.3999632;
    total += texture(u_sombras, vec3(s.xy + r * u_texel * vec2(cos(t), sin(t)), s.z - .0004));
  }
  return total / 12.;
}

// Sala de estudio: piso oscuro, techo frío y tres paneles difusos que se ven en los metales.
vec3 sala(vec3 r, float rug) {
  float z = r.z, b = .10 + rug * .55;
  vec3 c = mix(vec3(.030, .034, .042), vec3(.17, .195, .235), smoothstep(-b - .12, b + .1, z));
  c = mix(c, vec3(.34, .375, .42), smoothstep(.1, 1.1 + rug, z));
  float ancho = .018 + rug * rug * .55, fuerza = 1. / (1. + rug * 7.);
  c += vec3(1., .93, .82) * 7. * fuerza * exp((dot(r, normalize(vec3(-.48, -.64, .74))) - 1.) / ancho);
  c += vec3(.62, .78, 1.) * 4.2 * fuerza * exp((dot(r, normalize(vec3(.84, .30, .50))) - 1.) / ancho);
  c += vec3(.75, .84, 1.) * 1.1 * fuerza * exp(-pow((z - .40) / (.05 + rug * .5), 2.)) * (.55 + .45 * r.x);
  return c;
}
vec3 difusa(vec3 n) {
  return mix(vec3(.17, .165, .17), vec3(.50, .54, .61), n.z * .5 + .5) + vec3(.12, .10, .08) * max(0., -n.y);
}

float D(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.) + 1.; return a2 / (3.14159 * d * d); }
float V(float nl, float nv, float a) { float k = a * .5; return .25 / ((nl * (1. - k) + k) * (nv * (1. - k) + k)); }

vec3 directa(vec3 n, vec3 v, vec3 l, vec3 base, vec3 f0, float rug, float metal, float tipo) {
  float nl = dot(n, l), nv = clamp(dot(n, v), .03, 1.);
  vec3 h = normalize(l + v);
  float nh = max(0., dot(n, h)), a = max(.045, rug * rug);
  // La piel es mate: con el reflejo rasante completo, la luz de contra pinta líneas blancas en orejas y mandíbula.
  vec3 F = f0 + (1. - f0) * (tipo == 1. ? .4 : 1.) * pow(1. - max(0., dot(v, h)), 5.);
  vec3 difuso = base * (1. - metal) * max(0., nl);
  // La luz atraviesa la piel: la penumbra vira al rojo.
  if (tipo == 1.) difuso = base * mix(vec3(max(0., nl)), smoothstep(vec3(-.38, -.25, -.21), vec3(1.), vec3(nl)), .92);
  float luz = max(0., nl);
  vec3 r = difuso + F * min(12., D(nh, a) * V(max(.02, nl), nv, a)) * luz * 3.14159;
  if (tipo == 5.) r += .04 * min(20., D(nh, .012) * .25) * luz * 3.14159;
  if (tipo == 2.) r += base * .35 * pow(1. - nv, 3.) * luz;
  return r;
}

// Cada hebra es un cilindro: brilla en una banda perpendicular al peinado, con un reflejo claro y otro del color del pelo.
vec3 cabello(vec3 n, vec3 v, vec3 l, vec3 t, vec3 base, float corre, float hebra) {
  float nl = dot(n, l), luz = smoothstep(-.12, .55, nl);
  vec3 h = normalize(l + v);
  float a = dot(normalize(t + n * (corre - .10)), h), b = dot(normalize(t + n * (corre * 1.4 + .14)), h);
  float claro = pow(max(0., 1. - a * a), 70.), propio = pow(max(0., 1. - b * b), 14.);
  // Los tonos claros ya devuelven mucha luz: su reflejo propio crece menos.
  float lleno = max(base.r, max(base.g, base.b));
  vec3 suyo = mix(vec3(dot(base, vec3(.33))), base, .82);
  return base * mix(max(0., nl), luz, .45) * (1. - .55 * lleno) + luz * hebra * (vec3(.013) * claro * (1. - .7 * lleno) + (suyo * .55 * (1. - .92 * lleno) + .0015) * propio);
}

void main() {
  // En triángulos más chicos que un píxel el color se extrapola y puede salir negativo.
  vec3 tinta = clamp(v_color, 0., 1.);
  float tipo = floor(v_material.z * 255. / 16. + .5), rug = v_material.x, metal = v_material.y;
  vec4 t = texture(u_textura, v_uv) * v_material.w;
  float marca = floor(v_material.z * 255. - tipo * 16. + .5);
  float cubre = 1.;
  vec3 pintura = tinta * (1. - t.a) + t.rgb;
  vec3 n = dot(v_normal, v_normal) > 1e-8 ? normalize(v_normal) : vec3(0., 0., 1.);
  if (marca > 0.) {
    vec3 px = dFdx(v_mundo), py = dFdy(v_mundo); vec2 ux = dFdx(v_uv), uy = dFdy(v_uv);
    if (!gl_FrontFacing && tipo != 3.) n = -n;
    if (marca == 2.) {
      // De lejos la lámina se promedia y las hebras se adelgazan: se compensa. El borde se reparte entre las muestras del píxel.
      float lejos = max(0., log2(max(length(ux), length(uy)) * 512.)), a = t.a * (tipo == 3. ? 1. + .30 * lejos : 1.);
      cubre = clamp((a - (tipo == 3. ? .34 : .42)) / max(fwidth(a), tipo == 3. ? .30 : .10) + .5, 0., 1.);
      if (cubre < .06) discard; pintura = tinta * 2. * t.rgb / max(t.a, .03);
      // El pelo real tiene menos color que su muestra: sin bajarlo, el castaño sale rojizo.
      if (tipo == 3.) pintura = mix(pintura, vec3(dot(pintura, vec3(.3, .55, .15))), .30) * .98; }
    else {
      // Relieve del paño: la lámina guarda la inclinación en rojo y verde, y la luz propia de la tela en azul.
      pintura = tinta * 2. * t.b;
      if (marca == 1.) pintura = min(pintura, .62 + (pintura - .62) * .35);
      vec3 a = cross(py, n), b = cross(n, px), T = a * ux.x + b * uy.x, B = -(a * ux.y + b * uy.y);
      float k = max(dot(T, T), dot(B, B));
      vec2 h = (t.rg - .5) * 2.;
      if (k > 1e-20) n = normalize(n * sqrt(max(.2, 1. - dot(h, h))) + (T * h.x + B * h.y) * inversesqrt(k) * 1.15);
    }
  }
  vec3 v = u_lente.w > 0. ? u_atras : normalize(u_ojo - v_mundo);
  float ao = 1.;

  vec3 hilo = vec3(0., 0., 1.); float corre = 0., hebra = 0.;
  if (tipo == 3.) {
    // Un mechón se ve por ambas caras.
    if (dot(n, v) < 0.) n = normalize(n - 1.9 * dot(n, v) * v);
    // El peinado sigue la línea en que la coordenada u no cambia.
    vec2 ux = dFdx(v_uv), uy = dFdy(v_uv);
    vec3 d = dFdx(v_mundo) * uy.x - dFdy(v_mundo) * ux.x; d -= n * dot(d, n);
    hilo = dot(d, d) > 1e-20 ? normalize(d) : hilo;
    // «metal» no aplica al pelo: vale 1 cuando el peinado no lleva hebras largas.
    hebra = 1. - metal; metal = 0.;
    float g = 6.2831853 * v_uv.x, cerca = 1. - smoothstep(.0012, .0045, length(vec2(ux.x, uy.x)));
    vec3 q = vec3(cos(g), sin(g), v_uv.y);
    if (marca == 2.) hebra = .6;
    float mecha = ruido(q * vec3(7., 7., 2.6) + 11.), fino = mix(.5, ruido(q * vec3(62., 62., 5.) + 31.), cerca);
    // La textura pintada solo aporta grano; sus trazos claros lavaban el color.
    // Las hebras oscuras tiran a cálido: si solo se apagan, el rubio se ve verdoso.
    float m = mix(1., (.70 + .56 * mecha) * (.72 + .56 * fino), hebra);
    float alto = max(tinta.r, max(tinta.g, tinta.b)), croma = smoothstep(.15, .5, (alto - min(tinta.r, min(tinta.g, tinta.b))) / max(alto, .01));
    vec3 color = mix(tinta, vec3(dot(tinta, vec3(.33))), .24 * croma);
    if (marca != 2.) pintura = mix(color * mix(vec3(m), vec3(pow(m, .72), m, pow(m, 1.15)), croma), pintura, (1. - hebra) * .45);
    if (hebra < .5) { float grano = ruido(v_local * 900.); pintura *= .74 + .5 * mix(.5, grano, cerca); }
    corre = (fino - .5) * .34 + (mecha - .5) * .22;
  } else if (tipo == 2.) {
    // Arrugas del paño.
    vec3 q = v_local * vec3(23., 23., 11.); float e = .35;
    float o = ruido(q);
    vec3 g = vec3(ruido(q + vec3(e,0,0)), ruido(q + vec3(0,e,0)), ruido(q + vec3(0,0,e))) - o;
    n = normalize(n - .15 * (g - n * dot(g, n)));
    // Segunda capa más corta: la tela se ve quebrada de cerca y desaparece antes de titilar.
    float media = 1. - smoothstep(.0022, .0075, length(fwidth(v_local)));
    if (media > 0.) { vec3 p2 = v_local * vec3(62., 62., 26.) + 17.; float o2 = ruido(p2); vec3 g2 = vec3(ruido(p2 + vec3(e,0,0)), ruido(p2 + vec3(0,e,0)), ruido(p2 + vec3(0,0,e))) - o2; n = normalize(n - .07 * media * (g2 - n * dot(g2, n))); }
    // Trama del hilo: solo de cerca, antes de que un píxel abarque varios hilos.
    float cerca = 1. - smoothstep(.0006, .0022, length(fwidth(v_local)));
    if (cerca > 0.) { vec3 h = v_local * 1500.; float hilos = ruido(h * vec3(1., 1., .35)) + ruido(h * vec3(.35, .35, 1.)) - 1.; pintura *= 1. + .16 * cerca * hilos; }
  } else if (tipo == 8.) {
    float cerca = 1. - smoothstep(.001, .004, length(fwidth(v_local)));
    vec3 q = v_local * 620.; vec3 g = vec3(ruido(q + vec3(.6,0,0)), ruido(q + vec3(0,.6,0)), ruido(q + vec3(0,0,.6))) - ruido(q);
    n = normalize(n - .28 * cerca * (g - n * dot(g, n)));
  } else if (tipo == 7.) {
    // Tablero fenólico negro en paños de 2 × 1 m, con desgaste.
    vec2 p = u_rejilla.x > 0. ? v_mundo.xy : v_local.xy;
    if (u_rejilla.x == 0.) pintura = mix(pintura, vec3(dot(pintura, vec3(.3, .59, .11))), .6) * .82;
    // Negro de escenario: así el pantalón contrasta sin tener que aclararlo.
    pintura *= .74;
    float grande = ruido(vec3(p * 1.3, 3.)), medio = ruido(vec3(p * 9., 7.)), fino = ruido(vec3(p * 120., 1.));
    float raya = ruido(vec3(p.x * 3. + p.y * 40., p.y * 2. - p.x * 5., 5.));
    float cerca = 1. - smoothstep(.003, .02, length(fwidth(p)));
    pintura *= .95 + .07 * grande + .06 * (medio - .5) + .22 * cerca * (fino - .5) + .05 * cerca * smoothstep(.72, .95, raya);
    rug = clamp(.66 + .06 * medio + .04 * grande + .05 * cerca * fino, .2, .9);
    vec2 w = max(fwidth(p), vec2(.0005));
    if (u_rejilla.x > 0.) {
      vec2 celda = abs(fract(p / vec2(2., 1.) + .5) - .5) * vec2(2., 1.);
      vec2 j = 1. - smoothstep(vec2(.003), vec2(.003) + w * 1.3, celda);
      pintura *= 1. - .55 * max(j.x, j.y) * min(1., .006 / max(w.x, w.y) + .25);
      if (u_rejilla.w > 0.) {
        vec2 linea = abs(fract(p / u_rejilla.x + .5) - .5) * u_rejilla.x;
        vec2 k = 1. - smoothstep(w * .35, w * 1.25, linea);
        pintura = mix(pintura, vec3(.72, .80, .88), .20 * max(k.x, k.y));
      }
      // Oscurecer hacia el fondo y las esquinas da profundidad a la caja escénica.
      // Una pasarela queda fuera de ese marco: toma el tono del borde.
      vec2 c = clamp((p / u_rejilla.yz - vec2(.5, .42)) * vec2(1., 1.1), vec2(-.5, -.47), vec2(.5, .64));
      pintura *= 1.12 - .75 * dot(c, c);
    }
  }

  vec3 base = lineal(pintura);
  // Una tela blanca real devuelve cerca del 60 % de la luz: así los pliegues no se queman.
  if (tipo == 2.) base *= .90 - .33 * smoothstep(.40, .92, dot(base, vec3(.2126, .7152, .0722)));
  vec3 f0 = mix(vec3(tipo == 1. ? .028 : tipo == 7. ? .022 : .04), base, metal);
  if (tipo == 0. || tipo == 8.) base *= 1. - .34 * smoothstep(.35, .90, dot(base, vec3(.2126, .7152, .0722)));
  if (tipo == 1. && marca == 2.) base *= .80;
  if (tipo == 1.) base *= 1. - .22 * smoothstep(.12, .62, dot(base, vec3(.2126, .7152, .0722)));
  float s = dot(n, u_principal) > 0. || tipo == 1. ? sombra(v_mundo, normalize(v_normal)) : 0.;
  // En la piel las sombras duras endurecen el gesto: quedan a media tinta.
  if (tipo == 1.) s = mix(1., s, .32);
  // La tela recibe un panel grande: la sombra propia queda abierta, sin manchas negras.
  if (tipo == 2.) s = mix(1., s, .74);
  float nv = clamp(dot(n, v), .03, 1.);

  vec3 l1 = normalize(vec3(.84, -.24, .95)), l2 = normalize(vec3(.46, .82, .52)), c;
  if (tipo == 3.) {
    c = cabello(n, v, u_principal, hilo, base, corre, hebra) * s * vec3(1.72, 1.62, 1.48) * u_ambiente.y;
    c += cabello(n, v, l1, hilo, base, corre, hebra) * vec3(.50, .54, .61) * u_ambiente.y;
    c += cabello(n, v, l2, hilo, base, corre, hebra) * vec3(.50, .60, .78) * u_ambiente.y;
  } else {
    c = directa(n, v, u_principal, base, f0, rug, metal, tipo) * s * vec3(1.72, 1.62, 1.48) * u_ambiente.y;
    c += directa(n, v, l1, base, f0, rug, metal, tipo) * vec3(.50, .54, .61) * u_ambiente.y;
    c += directa(n, v, l2, base, f0, rug, metal, tipo) * vec3(.62, .82, 1.15) * (tipo == 1. ? .62 : 1.) * u_ambiente.y;
  }
  // Reflejo y rebote de la sala.
  vec3 F = f0 + (max(vec3(1. - rug), f0) - f0) * pow(1. - nv, 5.);
  vec3 r = reflect(-v, n);
  float bajo = smoothstep(-.35, .3, r.z);
  c += base * (1. - metal) * difusa(n) * 1.12 * u_ambiente.x;
  // Rebote cálido desde el frente de la tarima. Suaviza la penumbra del
  // sombrero y las manos sin añadir otro brillo a los ojos ni al metal.
  if (tipo == 1. || tipo == 9. || tipo == 2.) {
    float relleno = (.14 + .18 * (1. - u_ambiente.x)) * (1. - .78 * s) * (tipo == 1. ? 3.6 : 1.);
    float frente = smoothstep(-.35, .9, dot(n, normalize(vec3(.06, -1., .08))));
    c += base * vec3(1., .90, .81) * relleno * frente * (tipo == 2. ? .46 : 1.);
    // La camisa y el pecho devuelven luz bajo la nariz y el mentón.
    if (tipo == 1.) c += base * vec3(.30, .23, .19) * max(0., -n.z) * u_ambiente.x;
  }
  c += F * sala(r, rug) * mix(.45, 1., bajo) * (metal > .5 ? 1.75 : tipo == 3. ? .10 : .9) * u_ambiente.x;
  // Los metales devuelven también la luz difusa de la sala: sin esto el latón se ve oliva en la sombra.
  c += F * metal * difusa(n) * .42 * u_ambiente.x;
  if (tipo == 5.) c += (.04 + .96 * pow(1. - nv, 5.)) * sala(r, .06) * .8 * u_ambiente.x;
  if (tipo == 9.) c += .022 * sala(r, .02) * u_ambiente.x;
  if (tipo == 3.) c += base * .5 * pow(max(0., 1. - nv), 2.5) * max(0., n.z + .3);

  for (int i = 0; i < u_focos; i++) {
    vec3 o = u_focoOrigen[i].xyz, f = u_focoSuelo[i].xyz, d = o - v_mundo;
    float t0 = d.z / (o.z - f.z);
    if (t0 <= 0. || t0 > 1.35) continue;
    vec2 q = -d.xy - (f.xy - o.xy) * t0, eje = u_focoEje[i];
    float r0 = u_focoSuelo[i].w * (.22 + .78 * t0);
    float x = dot(q, eje) / r0, y = dot(q, vec2(eje.y, -eje.x)) / (1.27 * r0);
    float cono = pow(max(0., 1. - x * x - y * y), 1.6), d2 = dot(d, d);
    vec3 l = d / sqrt(d2);
    c += (tipo == 3. ? cabello(n, v, l, hilo, base, corre, hebra) : directa(n, v, l, base, f0, rug, metal, tipo)) * u_focoColor[i] * (15. * cono + .55 / (1. + .6 * dot(q, q))) / (1. + .08 * d2);
  }
  if (tipo == 6.) c = c * .5 + lineal(pintura) * u_ambiente.z;
  salida = vec4(c, cubre);
}`;

/** Vuelve opaco lo ya dibujado: el reparto por muestras deja su cobertura en el alfa. */
export const OPACO_V = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.), 1., 1.); }`;
export const OPACO_F = `#version 300 es
precision mediump float;
out vec4 salida;
void main() { salida = vec4(0., 0., 0., 1.); }`;

/** Piso del recinto: solo recibe sombra y un halo de luz; lo demás deja ver el fondo. */
export const SUELO_V = `#version 300 es
layout(location=0) in vec3 a_posicion;
${CAMARA}
out vec3 v_mundo;
void main() { v_mundo = a_posicion; gl_Position = alLienzo(a_posicion, 0.); }`;
export const SUELO_F = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 v_mundo;
uniform sampler2DShadow u_sombras;
uniform mat4 u_luz;
uniform float u_texel;
uniform vec4 u_escena; // centro y semiejes
uniform vec4 u_borde;
uniform vec3 u_ambiente;
uniform int u_focos;
uniform vec4 u_focoOrigen[16], u_focoSuelo[16];
uniform vec3 u_focoColor[16];
out vec4 salida;
void main() {
  vec3 s = (u_luz * vec4(v_mundo, 1.)).xyz * .5 + .5;
  float luz = 0., a = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  for (int i = 0; i < 16; i++) {
    float r = sqrt((float(i) + .5) / 16.), t = a + float(i) * 2.3999632;
    luz += texture(u_sombras, vec3(s.xy + 2.6 * r * u_texel * vec2(cos(t), sin(t)), s.z - .0006));
  }
  if (any(lessThan(s, vec3(0.))) || any(greaterThan(s, vec3(1.)))) luz = 16.;
  vec2 q = (v_mundo.xy - u_escena.xy) / u_escena.zw;
  float d = dot(q, q), halo = exp(-d * .55);
  // La luz y la sombra se desvanecen antes del borde del piso dibujado.
  vec2 e = min(v_mundo.xy - u_borde.xy, u_borde.zw - v_mundo.xy);
  float fin = smoothstep(0., 6., min(e.x, e.y));
  vec3 c = vec3(.030, .040, .055) * halo * (luz / 16.) * u_ambiente.y;
  for (int i = 0; i < u_focos; i++) {
    vec3 o = u_focoOrigen[i].xyz, f = u_focoSuelo[i].xyz;
    vec2 p = v_mundo.xy - mix(o.xy, f.xy, (o.z - v_mundo.z) / (o.z - f.z));
    c += u_focoColor[i] * .05 * exp(-dot(p, p) / (u_focoSuelo[i].w * u_focoSuelo[i].w * 1.6));
  }
  salida = vec4(c * fin, .62 * (1. - luz / 16.) * fin);
}`;

export const SOMBRA_V = `#version 300 es
layout(location=0) in vec3 a_posicion;
uniform vec4 u_modelo;
uniform mat4 u_luz;
void main() {
  float c = cos(u_modelo.w), s = sin(u_modelo.w); vec3 p = a_posicion;
  gl_Position = u_luz * vec4(vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z) + u_modelo.xyz, 1.);
}`;
export const SOMBRA_F = `#version 300 es
precision mediump float;
void main() {}`;

/** Marca la silueta visible del equipo seleccionado. */
export const MASCARA_F = `#version 300 es
precision highp float;
uniform highp sampler2D u_profundidad;
out vec4 salida;
void main() {
  float d = texelFetch(u_profundidad, ivec2(gl_FragCoord.xy), 0).r;
  salida = vec4(1., gl_FragCoord.z <= d + .00004 + fwidth(gl_FragCoord.z) * 2. ? 1. : 0., 0., 1.);
}`;

/** Haz de luz: un cono con neblina que se suma a la escena. */
export const HAZ_V = `#version 300 es
layout(location=0) in vec3 a_posicion; // ángulo, avance, 0
uniform vec3 u_origen, u_destino;
uniform vec2 u_eje;
uniform float u_radio;
${CAMARA}
out vec3 v_mundo, v_normal;
out float v_avance;
void main() {
  float c = cos(a_posicion.x), s = sin(a_posicion.x), t = a_posicion.y;
  vec3 l = vec3(u_eje, 0.), f = vec3(u_eje.y, -u_eje.x, 0.);
  float r = u_radio * (.20 + .80 * t);
  v_mundo = mix(u_origen, u_destino, t) + r * (c * l + 1.27 * s * f);
  v_normal = normalize(c * l + s * f);
  v_avance = t;
  gl_Position = alLienzo(v_mundo, 0.);
}`;
export const HAZ_F = `#version 300 es
precision highp float;
in vec3 v_mundo, v_normal;
in float v_avance;
uniform vec3 u_ojo, u_atras, u_color, u_origen, u_destino;
uniform vec4 u_lente;
out vec4 salida;
${RUIDO}
void main() {
  vec3 v = u_lente.w > 0. ? u_atras : normalize(u_ojo - v_mundo), eje = normalize(u_destino - u_origen);
  vec3 n = normalize(v_normal - eje * dot(v_normal, eje)), w = normalize(v - eje * dot(v, eje));
  float borde = pow(abs(dot(n, w)), 2.6);
  float niebla = .55 + .45 * ruido(v_mundo * 2.3) + .25 * (ruido(v_mundo * 6.) - .5);
  float cae = (.10 + .9 * exp(-3.6 * v_avance)) * (1. - smoothstep(.86, 1., v_avance));
  salida = vec4(u_color * borde * niebla * cae * .34, 0.);
}`;
export const LENTE_V = `#version 300 es
layout(location=0) in vec3 a_posicion;
uniform vec3 u_origen;
uniform float u_radio;
${CAMARA}
out vec2 v_uv;
void main() { v_uv = a_posicion.xy; gl_Position = alLienzo(u_origen + u_radio * (a_posicion.x * u_derecha + a_posicion.y * u_arriba), .12); }`;
export const LENTE_F = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform vec3 u_color;
out vec4 salida;
void main() { float d = dot(v_uv, v_uv); if (d > 1.) discard; salida = vec4(u_color * (6. * exp(-d * 38.) + .30 * exp(-d * 5.)) * (1. - d) + vec3(3.) * exp(-d * 90.), 0.); }`;

export const PANTALLA_V = `#version 300 es
out vec2 v_uv;
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); v_uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

/** Oclusión ambiental: rincones, contactos y pliegues. */
export const OCLUSION_F = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform highp sampler2D u_profundidad;
uniform vec4 u_lente, u_marco;
uniform float u_radio;
out vec4 salida;
float fondo(vec2 uv) {
  float z = textureLod(u_profundidad, uv, 0.).r, c = u_marco.z, l = u_marco.w;
  if (u_lente.w > 0.) return mix(c, l, z);
  return 2. * l * c / (l + c - (z * 2. - 1.) * (l - c));
}
vec3 lugar(vec2 uv) {
  float z = fondo(uv), k = (u_lente.w > 0. ? u_lente.w : z) / u_lente.x;
  return vec3((uv.x * u_marco.x - u_lente.y) * k, (u_lente.z - (1. - uv.y) * u_marco.y) * k, -z);
}
void main() {
  if (textureLod(u_profundidad, v_uv, 0.).r >= .99999) { salida = vec4(1.); return; }
  vec2 px = 1. / vec2(textureSize(u_profundidad, 0));
  vec3 p = lugar(v_uv);
  vec3 d1 = lugar(v_uv + vec2(px.x, 0.)) - p, d2 = p - lugar(v_uv - vec2(px.x, 0.));
  vec3 e1 = lugar(v_uv + vec2(0., px.y)) - p, e2 = p - lugar(v_uv - vec2(0., px.y));
  vec3 n = normalize(cross(abs(d1.z) < abs(d2.z) ? d1 : d2, abs(e1.z) < abs(e2.z) ? e1 : e2));
  float z = -p.z, escala = u_lente.x / (u_lente.w > 0. ? u_lente.w : z);
  float a = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  float total = 0.;
  for (int i = 0; i < 14; i++) {
    float t = (float(i) + .5) / 14., g = a + float(i) * 2.3999632;
    // Dos escalas: contacto cercano y volumen del cuerpo.
    float radio = u_radio * (i % 2 == 0 ? .28 : 1.);
    vec2 uv = v_uv + vec2(cos(g), sin(g)) * max(1.5 * px, t * radio * escala / u_marco.xy);
    vec3 d = lugar(uv) - p;
    float l2 = dot(d, d), c = dot(d, n);
    total += (i % 2 == 0 ? 1.75 : 1.) * max(0., c - .0025 * z * .25 - .002) / (l2 + radio * radio * .02) * radio * max(0., 1. - l2 / (radio * radio * 1.6));
  }
  salida = vec4(vec3(clamp(1. - total * .16, 0., 1.)), 1.);
}`;
export const DIFUMINAR_F = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_oclusion;
uniform highp sampler2D u_profundidad;
uniform vec4 u_lente, u_marco;
out vec4 salida;
float fondo(vec2 uv) {
  float z = textureLod(u_profundidad, uv, 0.).r, c = u_marco.z, l = u_marco.w;
  return u_lente.w > 0. ? mix(c, l, z) : 2. * l * c / (l + c - (z * 2. - 1.) * (l - c));
}
void main() {
  vec2 px = 1. / vec2(textureSize(u_oclusion, 0));
  float z = fondo(v_uv), suma = 0., peso = 0.;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    vec2 uv = v_uv + vec2(x, y) * px;
    float w = exp(-abs(fondo(uv) - z) * 26.) * exp(-float(x * x + y * y) * .16);
    suma += w * textureLod(u_oclusion, uv, 0.).r; peso += w;
  }
  salida = vec4(vec3(suma / max(peso, 1e-4)), 1.);
}`;
export const BRILLO_F = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_color;
uniform vec2 u_paso; // (0,0) extrae las zonas claras; si no, difumina en esa dirección
out vec4 salida;
void main() {
  if (u_paso == vec2(0.)) {
    vec3 c = vec3(0.); vec2 px = 1. / vec2(textureSize(u_color, 0));
    for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) c += min(vec3(8.), textureLod(u_color, v_uv + (vec2(x, y) * 2. - 1.) * px, 0.).rgb);
    c *= .25; float l = max(c.r, max(c.g, c.b));
    salida = vec4(c * smoothstep(1.15, 2.6, l), 1.); return;
  }
  vec3 c = vec3(0.); float w = 0.;
  for (int i = -6; i <= 6; i++) { float k = exp(-float(i * i) * .075); c += k * textureLod(u_color, v_uv + float(i) * u_paso, 0.).rgb; w += k; }
  salida = vec4(c / w, 1.);
}`;

export const REVELADO_F = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_color, u_oclusion, u_brillo, u_mascara;
uniform float u_seleccion, u_escala, u_luces;
out vec4 salida;
// Curva neutra: respeta el color propio y solo comprime los reflejos.
vec3 revelar(vec3 c) {
  float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04;
  c -= o; float p = max(c.r, max(c.g, c.b)), ini = .8 - .04;
  if (p < ini) return c;
  float d = 1. - ini, q = 1. - d * d / (p + d - ini);
  c *= q / p; return mix(c, vec3(q), 1. - 1. / (.15 * (p - q) + 1.));
}
void main() {
  vec4 t = texture(u_color, v_uv);
  float ao = texture(u_oclusion, v_uv).r;
  vec3 c = t.rgb * mix(vec3(ao), vec3(1.), .04 + .5 * smoothstep(1.2, 3., max(t.r, max(t.g, t.b))));
  // En el piso transparente la oclusión se convierte en sombra.
  float a = max(t.a, 0.); a = 1. - (1. - a) * mix(1., ao, .8 * (1. - a));
  c += texture(u_brillo, v_uv).rgb * u_luces;
  float claro = max(c.r, max(c.g, c.b)), cubre = clamp(max(a, 1. - exp(-claro * 2.2)), 0., 1.);
  vec3 k = cubre > 0. ? c / max(cubre, .0001) : vec3(0.);
  k = pow(clamp(revelar(k), 0., 1.), vec3(1. / 2.2));
  salida = vec4(k * cubre, cubre);
  if (u_seleccion > 0.) {
    vec2 px = u_escala / vec2(textureSize(u_mascara, 0));
    float dentro = texture(u_mascara, v_uv).g, cerca = 0., lejos = 0.;
    for (int i = 0; i < 16; i++) {
      float g = float(i) * .39269908; vec2 d = vec2(cos(g), sin(g)) * px;
      cerca = max(cerca, texture(u_mascara, v_uv + d * 1.5).g);
      lejos += texture(u_mascara, v_uv + d * 4.).g / 16.;
    }
    float tapado = texture(u_mascara, v_uv).r;
    float linea = clamp(cerca - dentro, 0., 1.) * (1. - tapado), halo = lejos * (1. - dentro) * .55 * (1. - tapado);
    salida = mix(salida, vec4(.08, .74, 1., 1.), halo);
    salida = mix(salida, vec4(.45, .94, 1., 1.), linea * .95);
  }
}`;
