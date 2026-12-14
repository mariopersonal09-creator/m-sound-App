# Banco de pruebas 3D

Página aparte (`frontend/banco3d.html`) para revisar el modelo 3D sin tocar el Stage Plot. Con el servidor de la copia en marcha se abre en `http://localhost:5199/banco3d.html`.

## Qué hace

- **Cámara exacta.** Ángulo (azimut, −180° a 180°), altura (elevación, 0° a 89°), zoom y tamaño en píxeles. Ángulo 0° = desde el público; positivo = la cámara se va hacia la DER. del público.
- **Vistas fijas de un clic:** frente (ortográfica), público, 3/4 der., 3/4 izq., lado der., lado izq., arriba y desde el fondo.
- **La vista vive en la dirección:** `#modo=perspectiva&az=43&el=22&zoom=1&w=1600&h=960&capas=rot,rej,mus,ejes,cajas,cont,cruces`. Con el mismo plano, el mismo enlace da la misma imagen, píxel por píxel.
- **Depuración:**
  - ejes X (rojo, hacia la DER.), Y (verde, hacia el fondo), Z (azul) con el origen 0, 0, 0;
  - cajas de cada elemento con sus medidas reales, tomadas de las piezas dibujadas y no de los campos del plano;
  - contactos mano → instrumento en cm (verde si ≤ 3 cm);
  - cruces numerados en rojo entre equipos y en ámbar dentro de un músico (cuerpo contra instrumento o asiento).
- **Informe** bajo la imagen: cruces, contactos, piso y tarima (algo bajo el piso o fuera de la tarima) y tabla de elementos.

## Cómo detecta cruces

`frontend/banco3d-analisis.ts`, sin DOM. Para cada par de elementos compara pieza contra pieza: primero las cajas alineadas a los ejes y, si se solapan, GJK sobre las piezas encogidas 3 mm (`TOLERANCIA_CRUCE`), para no contar roces de modelado. Las manos que agarran el instrumento no cuentan como cruce interno.

## API para pruebas automáticas

```js
window.banco.cargar(planoOJson);          // usa leerPlano, igual que el Stage Plot
window.banco.vista("tres-cuartos-der");   // o { az, el, zoom, modo, ancho, alto }
window.banco.capas({ cajas: true });
window.banco.informe();                   // { elementos, cruces, internos, contactos, avisos }
window.banco.png();                       // data URL de la imagen
```

`document.body.dataset.listo` se pone después de cada dibujo, para esperar con Playwright.

El plano se guarda en `sessionStorage` (`msound:banco3d:plano`); al abrir usa ese, luego el borrador del Stage Plot y, si no hay, el ejemplo 3D. Nunca escribe en el borrador del Stage Plot.

## Pruebas

`tests/unit/banco3d.test.ts`: cubos que se cruzan, separados y contenidos; barras diagonales cuyas cajas se solapan sin tocarse; holgura de 3 mm; dos monitores superpuestos; un sub fuera de la tarima.

## Lo que encontró en el ejemplo 3D (2026-12-06) y cómo se corrigió

- **Torres 14 mm bajo el piso.** El modelo de truss vertical centraba los travesaños de los extremos en z = 0 y en la altura total. Ahora quedan dentro: la torre apoya en el piso y mide exactamente su altura (`truss()` en `stage-plot-equipo.ts`).
- **Pantalla LED, beams y barra LED dentro del truss.** El ejemplo (`planoDemostracion3d`) se reacomodó como un pórtico:
  - torres de 3,05 m;
  - truss superior de 4,84 m apoyado encima de ambas (z 3,055);
  - beams y barra LED colgados por debajo;
  - pantalla de 4 m entre las torres, de 0,88 a 2,48 m, por debajo de las luces.
- Resultado: 0 cruces y 0 avisos. Lo cuidan dos pruebas en `tests/unit/banco3d.test.ts`.
- Con músico activado, bajo, teclado y guitarra tienen las manos a 2,4–2,6 cm de sus puntos de contacto.

## Límite conocido

El encogido de 3 mm acerca los vértices al centro de cada pieza. En barras largas casi no adelgaza la sección, así que dos barras que se tocan de lado pueden contar como cruce. Si aparece un cruce de pocas piezas entre equipos que apenas se tocan, revisarlo con la vista de cerca antes de moverlos.
