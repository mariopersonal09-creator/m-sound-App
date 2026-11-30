# Investigación del perfil comercial del Elite210

**Consulta: 30 de noviembre de 2026.** Alcance: [plantilla de perfil comercial](../perfiles/plantilla_perfil.json) y [datos solicitados por M-Sound](perfil_comercial_faltantes.md).

Audioluces, distribuidor colombiano que figura en la web de PA Pro Audio, identifica el equipo como **Elite-210 DSP**. Su ficha publica las dimensiones del gabinete y su anuncio describe un rango de ajuste angular. En el catálogo público de PA Pro Audio no localicé una ficha, un manual de herrajes ni archivos polares identificados para el Elite-210 DSP. Revisé el **Audiocenter ASTRA 210A** y el **dBTechnologies VIO L210** como comparables por ser módulos activos de arreglo lineal con dos transductores de 10 pulgadas. Sus cifras corresponden a sus propios modelos. [PA Pro Audio, distribuidores][pa-distrib] · [Audioluces, ficha Elite210][elite-ficha] · [Audiocenter, ASTRA 210A][astra-web] · [dBTechnologies, ficha VIO L210][vio-ficha]

**Criterio de lectura.** «No publicado» significa que el campo requerido no aparece en las fuentes públicas consultadas con las condiciones y referencias necesarias. Si existe un GLL anunciado pero no pude inspeccionar sus tablas internas, lo distingo expresamente. **s. f.** significa que la fuente no muestra fecha de publicación. Para esas fuentes se indica la fecha de consulta.

## Campos de la plantilla que fija M-Sound

| Dato | Valor | Fuente | Fecha |
|---|---|---|---|
| `formato` | `msound-perfil-arreglo` | [Plantilla local](../perfiles/plantilla_perfil.json) | Consulta 2026-11-30 |
| `version` | `1` | [Plantilla local](../perfiles/plantilla_perfil.json) | Consulta 2026-11-30 |

## Elite-210 DSP · PA Pro Audio

| Dato | Valor | Fuente | Fecha |
|---|---|---|---|
| `modelo` | **Elite-210 DSP**. Audioluces lo anuncia también como Elite210. | [Audioluces, ficha y anuncio][elite-ficha] · [Anuncio][elite-anuncio] | Ficha s. f., consulta 2026-11-30. Anuncio 2026-09-25 |
| `fabricante` | **PA Pro Audio**, marca identificada por el distribuidor. **No publicado** el fabricante OEM de la unidad en las fuentes revisadas. | [Audioluces, ficha][elite-ficha] · [PA Pro Audio, distribuidores][pa-distrib] | s. f., consulta 2026-11-30 |
| `fuente` | **No publicado** un documento técnico propio de PA Pro Audio con nombre, versión y fecha para este modelo. Las referencias disponibles son del distribuidor. | [PA Pro Audio, catálogo][pa-cat] · [Audioluces, ficha][elite-ficha] · [Anuncio][elite-anuncio] | Catálogo y ficha s. f., consulta 2026-11-30. Anuncio 2026-09-25 |
| `elemento.altura_m` | **No publicado por la marca** el alto frontal acotado. Audioluces declara **295 mm (0,295 m)** de alto exterior del parlante, a partir de 715 × 295 × 388 mm en orden ancho × alto × profundidad. Falta un plano que identifique la cara y los puntos de giro. | [Audioluces, ficha, «Dimensiones del parlante»][elite-ficha] · [Anuncio][elite-anuncio] | Ficha s. f., consulta 2026-11-30. Anuncio 2026-09-25 |
| `elemento.bisagra` | **No publicado.** Se ofrece un bumper específico. Su ficha no ubica el pivote entre dos módulos respecto a la arista frontal. | [Audioluces, bumper Elite210][elite-bumper] · [PA Pro Audio, catálogo][pa-cat] | s. f., consulta 2026-11-30 |
| `elemento.retroceso_centro_acustico_m` | **No publicado** el punto de referencia acústico ni su distancia detrás del frente. | [PA Pro Audio, catálogo][pa-cat] · [Audioluces, ficha][elite-ficha] | s. f., consulta 2026-11-30 |
| `angulos_permitidos_grados` | **No publicada la lista exacta por el fabricante.** El anuncio describe ajuste de **0° a 10° en seis pasos**. Quedan sin confirmar las posiciones intermedias y su identificación en el herraje. | [Audioluces, anuncio de lanzamiento][elite-anuncio] | 2026-09-25 |
| `nivel_eje.valor_db` | **No publicado** un nivel de referencia en eje o sensibilidad acústica del módulo bajo excitación especificada. Audioluces reporta **126 dB continuo y 132 dB pico de SPL máximo calculado**. | [Audioluces, ficha técnica comercial][elite-ficha] · [Anuncio][elite-anuncio] | Ficha s. f., consulta 2026-11-30. Anuncio 2026-09-25 |
| `nivel_eje.distancia_m` | **No publicado** el valor para una medición de sensibilidad del módulo. | [Audioluces, ficha][elite-ficha] | s. f., consulta 2026-11-30 |
| `nivel_eje.escala` | **No publicado** un nivel en eje utilizable con escala y calibración documentadas. | [Audioluces, ficha][elite-ficha] | s. f., consulta 2026-11-30 |
| `nivel_eje.condicion` | **No publicado** el conjunto de señal, preset, ganancia y tensión del nivel en eje. La mención de **1 W / 8 Ω en dos canales** acompaña una especificación de respuesta en frecuencia. | [Audioluces, tabla de especificaciones][elite-ficha] | s. f., consulta 2026-11-30 |
| Sensibilidad eléctrica de entrada | **No publicado** un valor en dBu o V para una salida definida. | [PA Pro Audio, catálogo][pa-cat] · [Audioluces, ficha][elite-ficha] | s. f., consulta 2026-11-30 |
| `latencia_s` | **No publicado** un retardo de entrada a salida acústica por preset. El distribuidor indica DSP de **48 kHz con FIR**. La frecuencia de muestreo no determina ese retardo. | [Audioluces, ficha][elite-ficha] · [Anuncio][elite-anuncio] | Ficha s. f., consulta 2026-11-30. Anuncio 2026-09-25 |
| `directividad.referencia_fase` | **No publicado** el origen espacial, la referencia temporal ni el tratamiento del tiempo de vuelo. | [PA Pro Audio, catálogo][pa-cat] · [Audioluces, ficha][elite-ficha] | s. f., consulta 2026-11-30 |
| `directividad.bandas` | **No publicado** un archivo identificado para este modelo con frecuencias, ángulos y ganancia/fase horizontal y vertical. Audioluces indica **90° de cobertura horizontal** y cobertura vertical dependiente del ajuste. El anuncio y la ficha no aportan las curvas por banda. | [Audioluces, ficha][elite-ficha] · [Anuncio][elite-anuncio] · [PA Pro Audio, catálogo][pa-cat] | Catálogo y ficha s. f., consulta 2026-11-30. Anuncio 2026-09-25 |
| Formato de directividad | **No publicado** un GLL, CLF, CSV u otro archivo de directividad para el Elite-210 DSP. | [PA Pro Audio, catálogo][pa-cat] · [Audioluces, ficha][elite-ficha] | s. f., consulta 2026-11-30 |

## Comparable · ASTRA 210A

| Dato | Valor | Fuente | Fecha |
|---|---|---|---|
| `modelo` | **ASTRA 210A**. | [Audiocenter, manual ASTRA, especificaciones, p. 16][astra-man] | Revisión A1-2024-09 |
| `fabricante` | **Audiocenter**. | [Audiocenter, manual ASTRA, portada][astra-man] | Revisión A1-2024-09 |
| `fuente` | *ASTRA Series User’s Manual*, rev. A1-2024-09, y paquete `ASTRA-210A_GLL_V1.1-1.zip` enlazado por la marca. | [Manual ASTRA][astra-man] · [Descargas GLL][astra-gll] · [ZIP de Audiocenter][astra-zip] | Manual 2024-09. Carpeta web del ZIP 2026-01, sin fecha interna verificada |
| `elemento.altura_m` | **295 mm (0,295 m)** de alto de gabinete en el plano del módulo. **No publicado** allí el paso entre pivotes de dos elementos contiguos. | [Manual ASTRA, plano del ASTRA 210A, p. 15, y tabla, p. 16][astra-man] | Revisión A1-2024-09 |
| `elemento.bisagra` | Se publican uniones delanteras y traseras integradas. **No publicado** que el eje de rotación coincida con la arista delantera que usa M-Sound. | [Manual ASTRA, «Product Appearance» y «Application Examples», pp. 5 y 12–13][astra-man] | Revisión A1-2024-09 |
| `elemento.retroceso_centro_acustico_m` | **No publicado** como distancia de un centro acústico único desde la cara frontal. | [Manual ASTRA, «Product Dimensions» y «Technical Specification», pp. 14–16][astra-man] | Revisión A1-2024-09 |
| `angulos_permitidos_grados` | **0°, 2°, 4°, 6°, 8° y 10°** en la fila *Angle Adjustment* del manual. | [Manual ASTRA, «Technical Specification», p. 16][astra-man] | Revisión A1-2024-09 |
| `nivel_eje.valor_db` | **No publicado** un valor de sensibilidad acústica en eje con excitación definida. El manual lista **126 dB continuo, 129 dB programa y 132 dB pico** como máximos calculados. | [Manual ASTRA, «Maximum Calculated SPL/1M», p. 16][astra-man] | Revisión A1-2024-09 |
| `nivel_eje.distancia_m` | **No publicado** para la sensibilidad requerida. El encabezado de la tabla de máximos calculados especifica **1 m**. | [Manual ASTRA, «Maximum Calculated SPL/1M», p. 16][astra-man] | Revisión A1-2024-09 |
| `nivel_eje.escala` | **No publicado** un valor de referencia en eje con la calibración documentada para importar. | [Manual ASTRA, «Technical Specification», p. 16][astra-man] | Revisión A1-2024-09 |
| `nivel_eje.condicion` | **No publicado** el conjunto de señal, preset, ganancia y tensión que vincule nivel en eje y entrada. | [Manual ASTRA, panel posterior y especificaciones, pp. 6–7 y 16][astra-man] | Revisión A1-2024-09 |
| Sensibilidad eléctrica de entrada | **No publicado** un valor absoluto en dBu o V asociado a una salida definida. El manual describe el ajuste de ganancia en la entrada. | [Manual ASTRA, «Back panel control and functions», pp. 6–7][astra-man] | Revisión A1-2024-09 |
| `latencia_s` | **No publicado** un valor de latencia del DSP por preset. | [Manual ASTRA, panel posterior y especificaciones, pp. 6–7 y 16][astra-man] | Revisión A1-2024-09 |
| `directividad.referencia_fase` | **No publicado** un origen espacial y temporal específico del ASTRA 210A en el manual o la página de descargas. | [Manual ASTRA][astra-man] · [Descargas GLL][astra-gll] | Manual 2024-09. Descargas s. f., consulta 2026-11-30 |
| `directividad.bandas` | **GLL publicado.** Los valores por frecuencia y ángulo, y la presencia de fase utilizable en ambos planos, quedan sin verificar dentro del ZIP. **No publicado** un desglose abierto con esas tablas en las páginas consultadas. | [Audiocenter, producto][astra-web] · [ZIP del ASTRA 210A][astra-zip] | Producto s. f., consulta 2026-11-30. Carpeta web del ZIP 2026-01 |
| Formato de directividad | **EASE GLL**, paquete `ASTRA-210A_GLL_V1.1-1.zip`. | [Audiocenter, descargas][astra-gll] · [ZIP][astra-zip] | Carpeta web del ZIP 2026-01 |

## Comparable · VIO L210

| Dato | Valor | Fuente | Fecha |
|---|---|---|---|
| `modelo` | **VIO L210**. El manual usa también VIO-L210. | [dBTechnologies, ficha rev. 1.0, p. 1][vio-ficha] · [Manual rev. 1.2][vio-man] | Ficha 2016-09-14 y manual 2024-01-11, fechas del listado oficial |
| `fabricante` | **dBTechnologies**. El manual identifica a **A.E.B. Industriale S.r.l.** al pie de la edición en inglés. | [dBTechnologies, ficha][vio-ficha] · [Manual, p. 61][vio-man] | Ficha 2016-09-14 y manual 2024-01-11 |
| `fuente` | Ficha *VIO L210* rev. 1.0, manual cód. 420120248 rev. 1.2 y paquete `GLL_VIO_L210_V1.4`. | [dBTechnologies, «Downloads», entradas del VIO L210][vio-web] | Ficha 2016-09-14. Manual 2024-01-11. GLL 2024-05-24 |
| `elemento.altura_m` | **Dos cotas publicadas.** El dibujo frontal del manual da **312 mm (0,312 m)**. La tabla del mismo manual, el plano de la ficha técnica y la página del producto dan **320 mm (0,320 m)**. Falta un valor inequívoco para la altura frontal que usa el modelo. | [Manual, pp. 35 y 61][vio-man] · [Ficha, pp. 2–3][vio-ficha] · [Producto, «Dimensions»][vio-web] | Manual 2024-01-11. Ficha 2016-09-14. Producto s. f., consulta 2026-11-30 |
| `elemento.bisagra` | El manual muestra **dos uniones frontales y ajuste angular trasero**. De esa disposición se infiere que el módulo articula en el frente. **No publicada** la cota que confirma que el eje coincide con la arista frontal supuesta por M-Sound. | [Manual VIO L210, «Mechanics» y montaje A/B, pp. 36–38][vio-man] · [Catálogo VIO, descripción del herraje][vio-cat] | Manual 2024-01-11. Catálogo 2024, listado 2025-05-29 |
| `elemento.retroceso_centro_acustico_m` | **No publicado** un retroceso único desde la cara frontal. Se describen los componentes emisores y la guía de onda sin esa cota. | [Manual VIO L210, «Acoustic characteristics», p. 35][vio-man] · [Ficha, pp. 1–3][vio-ficha] | Manual 2024-01-11. Ficha 2016-09-14 |
| `angulos_permitidos_grados` | **0°, 1°, 2°, 3°, 4°, 5°, 6°, 7°, 8°, 9° y 10°**, según la placa ilustrada en el manual. | [Manual VIO L210, dibujo de selección de ángulo, p. 38][vio-man] | 2024-01-11 |
| `nivel_eje.valor_db` | **No publicado** un valor de sensibilidad acústica en eje. La ficha especifica **135 dB de SPL máximo para una unidad**. | [Ficha VIO L210, «Acoustical data», p. 2][vio-ficha] | 2016-09-14 |
| `nivel_eje.distancia_m` | **No publicado** para el nivel de referencia solicitado. La fila de SPL máximo de la ficha se limita a indicar una unidad. | [Ficha VIO L210, «Max SPL», p. 2][vio-ficha] | 2016-09-14 |
| `nivel_eje.escala` | **No publicado** un valor de referencia en eje con calibración documentada para importar. | [Ficha VIO L210, p. 2][vio-ficha] · [Manual, especificaciones acústicas][vio-man] | Ficha 2016-09-14. Manual 2024-01-11 |
| `nivel_eje.condicion` | **No publicado** el conjunto de señal, preset, ganancia y tensión que produzca un nivel de referencia en eje. | [Ficha VIO L210, p. 2][vio-ficha] · [Manual VIO L210, datos técnicos][vio-man] | Ficha 2016-09-14. Manual 2024-01-11 |
| Sensibilidad eléctrica de entrada | **No publicado** un nivel absoluto en dBu o V vinculado a una salida definida. La ficha identifica un control de atenuación de entrada. | [Ficha VIO L210, «Controls» y «Rear Panel», pp. 2–3][vio-ficha] | 2016-09-14 |
| `latencia_s` | **No publicado** un retardo de fábrica del DSP por preset. La ficha identifica filtros FIR de fase lineal. | [Ficha VIO L210, «Processor», p. 2][vio-ficha] · [Manual VIO L210][vio-man] | Ficha 2016-09-14. Manual 2024-01-11 |
| `directividad.referencia_fase` | **No publicado** un origen espacial y temporal específico del VIO L210 en la ficha, el manual o el listado del GLL. | [Ficha VIO L210][vio-ficha] · [Manual VIO L210][vio-man] · [Listado del GLL][vio-web] | Ficha 2016-09-14. Manual 2024-01-11. GLL 2024-05-24 |
| `directividad.bandas` | **GLL publicado.** La fase de sus curvas horizontal y vertical, sus frecuencias y sus condiciones quedan sin verificar dentro del ZIP. **No publicado** un desglose abierto con esas tablas en las páginas consultadas. La ficha declara cobertura nominal **100° horizontal** y **10° vertical para una unidad**. | [Listado del GLL][vio-web] · [Ficha VIO L210, «Acoustical data», p. 2][vio-ficha] | GLL 2024-05-24. Ficha 2016-09-14 |
| Formato de directividad | **EASE GLL**, paquete ZIP `GLL_VIO_L210_V1.4`. | [dBTechnologies, «Downloads»][vio-web] | 2024-05-24 |

## Lectura de archivos sin software privativo y sin conexión

| Dato | Valor | Fuente | Fecha |
|---|---|---|---|
| GLL binario | **Sí, para los archivos que admite un lector libre.** GLL es el formato binario de AFMG. El proyecto independiente `gll-tools` tiene licencia MIT, lee archivos locales con `gllinfo` y documenta extracción de directividad, respuesta y fase, y exportación de datos. Con el lector y el archivo ya disponibles, esa lectura local funciona sin conexión. La demostración web es una vía aparte. | [AFMG, formato GLL][afmg-gll] · [CWBudde, gll-tools, «Usage», «Acoustic Data» y «License»][gll-tools] · [Especificación del lector][gll-doc] | s. f., consulta 2026-11-30 |
| Aplicación al ASTRA 210A y al VIO L210 | Se verificaron los **enlaces oficiales de distribución**. La descarga de los binarios falló en este equipo, así que queda pendiente probar su compatibilidad efectiva con el lector. Que el contenedor admita datos complejos no confirma la fase, el preset ni la referencia de un archivo específico. | [Audiocenter, descarga][astra-gll] · [dBTechnologies, descarga][vio-web] · [AFMG, formato GLL][afmg-gll] | Catálogo Audiocenter consultado 2026-11-30. Paquete VIO 2024-05-24 |
| CLF en texto | **Sí.** CLF define un texto de intercambio delimitado por tabulaciones. Un editor de texto o un lector local de tablas puede leerlo sin conexión. Hay que verificar que el archivo incluya fase y que su referencia esté documentada. | [Pat Brown, explicación del formato CLF][clf-brown] · [AFMG, «CLF Export»][clf-export] | Brown 2010-03-06. AFMG actualizado 2024-07-11 |
| CLF distribuido como `.cf1` o `.cf2` | **Es binario y requiere un lector compatible.** No encontré un lector libre de propósito general que pudiera verificar para esos binarios. El CLF2 puede contener fase si el archivo la incluye. La publicación de un visor gratuito no basta para establecer que su código sea libre. | [Pat Brown, formato de distribución CLF][clf-brown] · [AFMG, «CLF Export»][clf-export] · [ODEON, manual v19, «Common Loudspeaker Format»][odeon] | Brown 2010-03-06. AFMG 2024-07-11. ODEON v19, consultado 2026-11-30 |

## Datos que faltan para usar un perfil comercial

- **Elite-210 DSP:** hace falta el plano del elemento y del herraje con el pivote y la lista exacta de ángulos, el centro acústico referenciado al frente, la latencia por preset y una sensibilidad en eje con distancia y condiciones. También falta un juego de curvas complejas con frecuencia, ángulo, ganancia, fase y referencia temporal. Las cifras del distribuidor permiten identificar el producto y orientar la búsqueda. [PA Pro Audio, catálogo y distribuidores][pa-cat] · [Audioluces, ficha][elite-ficha] · [Anuncio][elite-anuncio]
- **Comparables:** la lista de ángulos y la disponibilidad del GLL sí tienen fuente del fabricante. Falta verificar el significado de la altura del VIO L210 y establecer para ambos el pivote del modelo, el centro acústico, la latencia y la referencia de fase. [Manual ASTRA][astra-man] · [Manual VIO L210][vio-man] · [Descargas ASTRA][astra-gll] · [Descargas VIO][vio-web]
- **Formato útil para M-Sound:** un CSV o CLF de texto con datos complejos y una nota del fabricante que especifique modelo, preset, distancia, origen, cero temporal y tiempo de vuelo sería directamente auditable. Si se extraen cortes de un GLL, conviene verificar la fuente interna, el preset, ambos planos y el eje antes de normalizar. M-Sound combina los dos cortes como un modelo separable. La capacidad de leer un GLL no establece la equivalencia acústica de ese modelo con una respuesta esférica completa. [Especificación del perfil local](perfil_comercial_faltantes.md) · [AFMG, formato GLL][afmg-gll] · [CWBudde, gll-tools][gll-tools]

[pa-cat]: https://paproaudio.com/catalog/
[pa-distrib]: https://paproaudio.com/distribuidores/
[elite-ficha]: https://audioluces.com/producto/line-array-elite210/
[elite-anuncio]: https://audioluces.com/line-array-elite210-pa-pro-audio/
[elite-bumper]: https://audioluces.com/producto/bumper-para-line-array-elite210-pa-pro-audio/
[astra-web]: https://audiocenter.com/es/producto/astra-210a/
[astra-man]: https://audiocenter.com/wp-content/uploads/2025/11/ASTRA-Series-Users-Manual.pdf
[astra-gll]: https://audiocenter.com/ease-downloads/
[astra-zip]: https://audiocenter.com/wp-content/uploads/2026/01/ASTRA-210A_GLL_V1.1-1.zip
[vio-web]: https://www.dbtechnologies.com/en/products/vio-l/vio-l210
[vio-ficha]: https://www.dbtechnologies.com/docs/299/2871/VIO-L210-Datasheet_rev.1.0.pdf
[vio-man]: https://www.dbtechnologies.com/docs/299/2871/VIO-L210_MAN_REV1.2.pdf
[vio-cat]: https://www.dbtechnologies.com/public/CMS/Files/8970/VIO-catalogue-2024-v1.pdf
[afmg-gll]: https://www.afmg.eu/en/gll-loudspeaker-file-format
[gll-tools]: https://github.com/CWBudde/gll-tools
[gll-doc]: https://github.com/CWBudde/gll-tools/blob/main/docs/format.md
[clf-brown]: https://www.prosoundtraining.com/2010/03/06/clf-news-what-is-the-clf/
[clf-export]: https://docs.afmg.eu/article/247-clf-export
[odeon]: https://odeon.dk/download/Version19/OdeonManual.pdf#page=59
