# Auditoría ampliada del catálogo 3D

Los modelos se guardaron y reabrieron por `leerPlano`. En cada variante se comprobaron 0°, 90° y −135°, con las posturas habilitadas en el catálogo. Se midió la geometría de la aplicación frente a sus dimensiones declaradas.

El perfil compacto reduce las tres dimensiones un 20 %. El perfil ancho y alto aumenta el ancho 25 %, reduce el fondo 25 % y aumenta el alto 15 %. Se aplica el mínimo del editor de 0,03 m por eje. Las pruebas de los límites del editor solo verifican escritura y reapertura de cada eje.

## Resumen

| Grupo | Casos | Z bajo −5 mm | Cruce interno | Mano > 3 cm | Exceso dimensional > 10 % |
| --- | ---: | ---: | ---: | ---: | ---: |
| Medida personalizada | 498 | 0 | 0 | 0 | 48 |
| Estatura personalizada | 60 | 0 | 0 | 0 | 42 |
| Comercial | 198 | 0 | 0 | 0 | 54 |
| Rider | 594 | 0 | 0 | 0 | 189 |

Los excesos dimensionales incluyen músico y soportes cuando existen. El JSON conserva también la comparación de altura con el soporte sumado.

## Montajes con varios equipos

| Montaje | Equipos | Pares en cruce | Cruces internos | Avisos |
| --- | ---: | ---: | ---: | ---: |
| Ejemplo 3D | 21 | 0 | 0 | 0 |
| Evento Noysiman | 3 | 0 | 0 | 0 |
| Siete músicos | 7 | 0 | 0 | 0 |
| Siete músicos ocultos | 7 | 0 | 0 | 0 |
| Montaje de 36 equipos | 36 | 22 | 0 | 0 |
| Control separado | 2 | 0 | 0 | 0 |
| Control superpuesto | 2 | 1 | 0 | 0 |

### Montaje de 36 equipos

- Batería electrónica × Beam der. bis 13 · 10 pares de piezas
- Teclado × Tarima auxiliar bis 7 · 3 pares de piezas
- Monitor × Teclado bis 3 · 3 pares de piezas
- Tarima auxiliar × Beam der. bis 13 · 11 pares de piezas
- Pantalla LED × Torre izq. · 1 pares de piezas
- Pantalla LED × Torre der. · 1 pares de piezas
- Pantalla LED × Beam izq. · 8 pares de piezas
- Pantalla LED × Beam der. · 8 pares de piezas
- Pantalla LED × Barra LED · 1 pares de piezas
- Truss superior × Torre izq. · 8 pares de piezas
- Truss superior × Torre der. · 8 pares de piezas
- Truss superior × Beam izq. · 5 pares de piezas
- Truss superior × Beam der. · 7 pares de piezas
- Truss superior × Barra LED · 5 pares de piezas
- Micrófono de guitarra × Truss superior bis 9 · 1 pares de piezas
- In-ear de teclado × Tarima auxiliar bis 7 · 5 pares de piezas
- Sub izq. × Batería electrónica bis 1 · 8 pares de piezas
- PA izq. × Batería electrónica bis 1 · 28 pares de piezas
- Sub der. × Monitor bis 5 · 3 pares de piezas
- Tarima auxiliar bis 7 × Pantalla LED bis 8 · 10 pares de piezas
- Pantalla LED bis 8 × Truss superior bis 9 · 26 pares de piezas
- Truss superior bis 9 × Torre izq. bis 10 · 20 pares de piezas

### Control superpuesto

- Monitor × Monitor · 5 pares de piezas

## Medida personalizada

| Referencia | Perfil | Configuración | Nominal A × F × H (m) | Real A × F × H (m) | Z mín. (mm) | Pares internos máx. | Mano máx. (cm) | Excesos |
| --- | --- | --- | --- | --- | ---: | ---: | ---: | --- |
| Micrófono de voz con base | compacto | sin músico | 0,424 × 0,44 × 1,36 | 0,3841 × 0,322 × 1,3733 | 2,1 | 0 | — | — |
| Micrófono de voz con base | ancho y alto | sin músico | 0,6625 × 0,4125 × 1,955 | 0,6001 × 0,3019 × 1,9741 | 3,1 | 0 | — | — |
| Batería | compacto | sin músico | 1,6 × 1,28 × 1,32 | 1,6174 × 1,1809 × 1,1286 | 0 | 0 | — | — |
| Batería | ancho y alto | sin músico | 2,5 × 1,2 × 1,8975 | 2,5273 × 1,1071 × 1,6224 | 0 | 0 | — | — |
| Batería | compacto | sentado | 1,6 × 1,28 × 1,32 | 1,6174 × 1,7009 × 1,36 | 0 | 0 | 2,43 | fondo +32,9 % |
| Batería | ancho y alto | sentado | 2,5 × 1,2 × 1,8975 | 2,5273 × 1,6313 × 1,8199 | 0 | 0 | 2,43 | fondo +35,9 % |
| Guitarra | compacto | sin músico | 0,68 × 0,52 × 0,92 | 0,341 × 0,2993 × 0,9195 | 3,7 | 0 | — | — |
| Guitarra | ancho y alto | sin músico | 1,0625 × 0,4875 × 1,3225 | 0,5329 × 0,2806 × 1,3218 | 5,4 | 0 | — | — |
| Guitarra | compacto | pie | 0,68 × 0,52 × 0,92 | 0,9336 × 0,621 × 1,75 | 0 | 0 | 2,6 | ancho +37,3 %, fondo +19,4 %, alto +90,2 % |
| Guitarra | ancho y alto | pie | 1,0625 × 0,4875 × 1,3225 | 0,9336 × 0,621 × 1,75 | 0 | 0 | 2,6 | fondo +27,4 %, alto +32,3 % |
| Bajo | compacto | sin músico | 0,704 × 0,544 × 1,024 | 0,3531 × 0,3131 × 1,018 | 4,2 | 0 | — | — |
| Bajo | ancho y alto | sin músico | 1,1 × 0,51 × 1,472 | 0,5517 × 0,2935 × 1,4634 | 6 | 0 | — | — |
| Bajo | compacto | pie | 0,704 × 0,544 × 1,024 | 1,0201 × 0,621 × 1,75 | 0 | 0 | 2,6 | ancho +44,9 %, fondo +14,2 %, alto +70,9 % |
| Bajo | ancho y alto | pie | 1,1 × 0,51 × 1,472 | 1,0201 × 0,621 × 1,75 | 0 | 0 | 2,6 | fondo +21,8 %, alto +18,9 % |
| Teclado | compacto | sin músico | 1,16 × 0,464 × 0,84 | 1,16 × 0,464 × 0,8224 | 17,6 | 0 | — | — |
| Teclado | ancho y alto | sin músico | 1,8125 × 0,435 × 1,2075 | 1,8125 × 0,435 × 1,1821 | 25,4 | 0 | — | — |
| Teclado | compacto | pie | 1,16 × 0,464 × 0,84 | 1,16 × 0,9223 × 1,75 | 0 | 0 | 2,43 | fondo +98,8 %, alto +108,3 % |
| Teclado | ancho y alto | pie | 1,8125 × 0,435 × 1,2075 | 1,8125 × 0,8927 × 1,75 | 0 | 0 | 2,43 | fondo +105,2 %, alto +44,9 % |
| Percusión | compacto | sin músico | 0,768 × 0,432 × 0,92 | 0,7153 × 0,3542 × 0,9191 | 0 | 0 | — | — |
| Percusión | ancho y alto | sin músico | 1,2 × 0,405 × 1,3225 | 1,1177 × 0,3321 × 1,3212 | 0 | 0 | — | — |
| Batería electrónica compacta | compacto | sin músico | 1,16 × 1 × 1,016 | 1,1554 × 0,8963 × 0,9642 | 0 | 0 | — | — |
| Batería electrónica compacta | ancho y alto | sin músico | 1,8125 × 0,9375 × 1,4605 | 1,8053 × 0,8403 × 1,386 | 0 | 0 | — | — |
| Batería electrónica de malla | compacto | sin músico | 1,56 × 1,24 × 1,24 | 1,5538 × 1,1114 × 1,1768 | 0 | 0 | — | — |
| Batería electrónica de malla | ancho y alto | sin músico | 2,4375 × 1,1625 × 1,7825 | 2,4278 × 1,0419 × 1,6916 | 0 | 0 | — | — |
| Multipad de percusión | compacto | sin músico | 0,552 × 0,416 × 0,888 | 0,5354 × 0,3786 × 0,8808 | 6,3 | 0 | — | — |
| Multipad de percusión | ancho y alto | sin músico | 0,8625 × 0,39 × 1,2765 | 0,8366 × 0,3549 × 1,2662 | 9,1 | 0 | — | — |
| Congas | compacto | sin músico | 0,704 × 0,384 × 0,88 | 0,6557 × 0,3149 × 0,8791 | 0 | 0 | — | — |
| Congas | ancho y alto | sin músico | 1,1 × 0,36 × 1,265 | 1,0245 × 0,2952 × 1,2637 | 0 | 0 | — | — |
| Congas | compacto | pie | 0,704 × 0,384 × 0,88 | 0,6557 × 0,7239 × 1,75 | 0 | 0 | 2,43 | fondo +88,5 %, alto +98,9 % |
| Congas | ancho y alto | pie | 1,1 × 0,36 × 1,265 | 1,0245 × 0,7042 × 1,75 | 0 | 0 | 2,43 | fondo +95,6 %, alto +38,3 % |
| Congas | compacto | sentado | 0,704 × 0,384 × 0,88 | 0,6557 × 0,9632 × 1,36 | 0 | 0 | 2,43 | fondo +150,8 %, alto +54,5 % |
| Congas | ancho y alto | sentado | 1,1 × 0,36 × 1,265 | 1,0245 × 0,9435 × 1,36 | 0 | 0 | 2,43 | fondo +162,1 % |
| Juego de tres congas | compacto | sin músico | 0,912 × 0,688 × 0,88 | 0,8525 × 0,5724 × 0,8791 | 0 | 0 | — | — |
| Juego de tres congas | ancho y alto | sin músico | 1,425 × 0,645 × 1,265 | 1,3321 × 0,5366 × 1,2637 | 0 | 0 | — | — |
| Timbales | compacto | sin músico | 0,928 × 0,504 × 1,144 | 0,8526 × 0,3945 × 1,1221 | 8,1 | 0 | — | — |
| Timbales | ancho y alto | sin músico | 1,45 × 0,4725 × 1,6445 | 1,3323 × 0,3698 × 1,6131 | 11,7 | 0 | — | — |
| Bongó | compacto | sin músico | 0,496 × 0,384 × 0,672 | 0,4507 × 0,3196 × 0,6672 | 4,8 | 0 | — | — |
| Bongó | ancho y alto | sin músico | 0,775 × 0,36 × 0,966 | 0,7042 × 0,2996 × 0,9591 | 6,9 | 0 | — | — |
| Campana de percusión | compacto | sin músico | 0,152 × 0,224 × 0,12 | 0,152 × 0,2211 × 0,12 | 0 | 0 | — | — |
| Campana de percusión | ancho y alto | sin músico | 0,2375 × 0,21 × 0,1725 | 0,2375 × 0,2073 × 0,1725 | 0 | 0 | — | — |
| Caja vallenata | compacto | sin músico | 0,288 × 0,288 × 0,344 | 0,2851 × 0,2851 × 0,333 | 10,3 | 0 | — | — |
| Caja vallenata | ancho y alto | sin músico | 0,45 × 0,27 × 0,4945 | 0,4455 × 0,2673 × 0,4787 | 14,8 | 0 | — | — |
| Acordeón | compacto | sin músico | 0,424 × 0,192 × 0,328 | 0,424 × 0,186 × 0,3083 | 8,2 | 0 | — | — |
| Acordeón | ancho y alto | sin músico | 0,6625 × 0,18 × 0,4715 | 0,6625 × 0,1744 × 0,4432 | 11,8 | 0 | — | — |
| Acordeón | compacto | pie | 0,424 × 0,192 × 0,328 | 0,5992 × 0,7412 × 1,75 | 0 | 0 | 2,6 | ancho +41,3 %, fondo +286 %, alto +433,5 % |
| Acordeón | ancho y alto | pie | 0,6625 × 0,18 × 0,4715 | 0,6625 × 0,7409 × 1,75 | 0 | 0 | 2,6 | fondo +311,6 %, alto +271,2 % |
| Guacharaca | compacto | sin músico | 0,104 × 0,096 × 0,456 | 0,077 × 0,0766 × 0,415 | 18,2 | 0 | — | — |
| Guacharaca | ancho y alto | sin músico | 0,1625 × 0,09 × 0,6555 | 0,1203 × 0,0718 × 0,5965 | 26,2 | 0 | — | — |
| Trompeta | compacto | sin músico | 0,248 × 0,272 × 0,504 | 0,2235 × 0,1928 × 0,4994 | 3,6 | 0 | — | — |
| Trompeta | ancho y alto | sin músico | 0,3875 × 0,255 × 0,7245 | 0,3492 × 0,1808 × 0,7178 | 5,1 | 0 | — | — |
| Trompeta | compacto | pie | 0,248 × 0,272 × 0,504 | 0,5955 × 0,844 × 1,75 | 0 | 0 | 2,83 | ancho +140,1 %, fondo +210,3 %, alto +247,2 % |
| Trompeta | ancho y alto | pie | 0,3875 × 0,255 × 0,7245 | 0,5955 × 0,844 × 1,75 | 0 | 0 | 2,83 | ancho +53,7 %, fondo +231 %, alto +141,5 % |
| Trombón | compacto | sin músico | 0,216 × 0,864 × 0,32 | 0,1746 × 0,8856 × 0,2024 | 60 | 0 | — | — |
| Trombón | ancho y alto | sin músico | 0,3375 × 0,81 × 0,46 | 0,2729 × 0,8303 × 0,2909 | 86,3 | 0 | — | — |
| Saxofón | compacto | sin músico | 0,248 × 0,2 × 0,568 | 0,2175 × 0,1183 × 0,555 | 9,6 | 0 | — | — |
| Saxofón | ancho y alto | sin músico | 0,3875 × 0,1875 × 0,8165 | 0,3399 × 0,1109 × 0,7978 | 13,9 | 0 | — | — |
| Saxofonista | compacto | sin músico · alto | 0,496 × 0,592 × 1,4 | 0,3565 × 0,313 × 0,8322 | 3,9 | 0 | — | — |
| Saxofonista | ancho y alto | sin músico · alto | 0,775 × 0,555 × 2,0125 | 0,3565 × 0,313 × 0,8322 | 3,9 | 0 | — | — |
| Saxofonista | compacto | sin músico · tenor | 0,496 × 0,592 × 1,4 | 0,3565 × 0,313 × 0,9614 | 3,9 | 0 | — | — |
| Saxofonista | ancho y alto | sin músico · tenor | 0,775 × 0,555 × 2,0125 | 0,3565 × 0,313 × 0,9614 | 3,9 | 0 | — | — |
| Saxofonista | compacto | pie · alto | 0,496 × 0,592 × 1,4 | 0,4756 × 0,4614 × 1,4 | 0 | 0 | 1,84 | — |
| Saxofonista | ancho y alto | pie · alto | 0,775 × 0,555 × 2,0125 | 0,7431 × 0,4326 × 2,0125 | 0 | 0 | 2,55 | — |
| Saxofonista | compacto | pie · tenor | 0,496 × 0,592 × 1,4 | 0,5316 × 0,5127 × 1,4 | 0 | 0 | 1,84 | — |
| Saxofonista | ancho y alto | pie · tenor | 0,775 × 0,555 × 2,0125 | 0,8306 × 0,4807 × 2,0125 | 0 | 0 | 2,55 | — |
| Monitor | compacto | sin músico | 0,472 × 0,376 × 0,248 | 0,472 × 0,376 × 0,248 | 0 | 0 | — | — |
| Monitor | ancho y alto | sin músico | 0,7375 × 0,3525 × 0,3565 | 0,7375 × 0,3525 × 0,3565 | 0 | 0 | — | — |
| Caja PA | compacto | sin músico | 0,44 × 0,4 × 1,056 | 0,44 × 0,41 × 1,056 | 0 | 0 | — | — |
| Caja PA | ancho y alto | sin músico | 0,6875 × 0,375 × 1,518 | 0,6875 × 0,3844 × 1,518 | 0 | 0 | — | — |
| Caja DI | compacto | sin músico | 0,184 × 0,24 × 0,072 | 0,184 × 0,24 × 0,0732 | 0 | 0 | — | — |
| Caja DI | ancho y alto | sin músico | 0,2875 × 0,225 × 0,1035 | 0,2875 × 0,225 × 0,1052 | 0 | 0 | — | — |
| Caja de escenario | compacto | sin músico | 0,368 × 0,296 × 0,168 | 0,368 × 0,296 × 0,1707 | 0 | 0 | — | — |
| Caja de escenario | ancho y alto | sin músico | 0,575 × 0,2775 × 0,2415 | 0,575 × 0,2775 × 0,2454 | 0 | 0 | — | — |
| Sistema in-ear | compacto | sin músico | 0,248 × 0,248 × 0,2 | 0,2218 × 0,196 × 0,197 | 0 | 0 | — | — |
| Sistema in-ear | ancho y alto | sin músico | 0,3875 × 0,2325 × 0,2875 | 0,3466 × 0,1838 × 0,2832 | 0 | 0 | — | — |
| Punto de energía | compacto | sin músico | 0,368 × 0,2 × 0,104 | 0,368 × 0,2 × 0,1057 | 0 | 0 | — | — |
| Punto de energía | ancho y alto | sin músico | 0,575 × 0,1875 × 0,1495 | 0,575 × 0,1875 × 0,1519 | 0 | 0 | — | — |
| Otro elemento | compacto | sin músico | 0,592 × 0,544 × 0,52 | 0,592 × 0,5478 × 0,52 | 0 | 0 | — | — |
| Otro elemento | ancho y alto | sin músico | 0,925 × 0,51 × 0,7475 | 0,925 × 0,5136 × 0,7475 | 0 | 0 | — | — |
| Subgrave | compacto | sin músico | 0,624 × 0,52 × 0,384 | 0,624 × 0,533 × 0,384 | 0 | 0 | — | — |
| Subgrave | ancho y alto | sin músico | 0,975 × 0,4875 × 0,552 | 0,975 × 0,4997 × 0,552 | 0 | 0 | — | — |
| Tarima auxiliar | compacto | sin músico | 2 × 1,44 × 0,24 | 2 × 1,44 × 0,24 | 0 | 0 | — | — |
| Tarima auxiliar | ancho y alto | sin músico | 3,125 × 1,35 × 0,345 | 3,125 × 1,35 × 0,345 | 0 | 0 | — | — |
| Pantalla LED | compacto | sin músico | 3,4 × 0,144 × 1,28 | 3,4 × 0,1451 × 1,28 | 0 | 0 | — | — |
| Pantalla LED | ancho y alto | sin músico | 5,3125 × 0,135 × 1,84 | 5,3125 × 0,136 × 1,84 | 0 | 0 | — | — |
| Truss | compacto | sin músico | 3,72 × 0,264 × 0,264 | 3,744 × 0,2666 × 0,2666 | -1,3 | 0 | — | — |
| Truss | ancho y alto | sin músico | 5,8125 × 0,2475 × 0,3795 | 5,835 × 0,25 × 0,3661 | 6,7 | 0 | — | — |
| Micrófono de instrumento con jirafa | compacto | sin músico | 0,384 × 0,664 × 0,84 | 0,346 × 0,6345 × 0,8027 | 6 | 0 | — | — |
| Micrófono de instrumento con jirafa | ancho y alto | sin músico | 0,6 × 0,6225 × 1,2075 | 0,5407 × 0,5948 × 1,1538 | 8,6 | 0 | — | — |
| Micrófono con jirafa corta | compacto | sin músico | 0,288 × 0,496 × 0,456 | 0,2595 × 0,474 × 0,4357 | 3,2 | 0 | — | — |
| Micrófono con jirafa corta | ancho y alto | sin músico | 0,45 × 0,465 × 0,6555 | 0,4055 × 0,4443 × 0,6264 | 4,7 | 0 | — | — |
| Micrófono aéreo | compacto | sin músico | 0,448 × 0,768 × 1,64 | 0,4037 × 0,7393 × 1,5948 | 11,7 | 0 | — | — |
| Micrófono aéreo | ancho y alto | sin músico | 0,7 × 0,72 × 2,3575 | 0,6308 × 0,6931 × 2,2925 | 16,8 | 0 | — | — |
| Micrófono de pinza | compacto | sin músico | 0,08 × 0,112 × 0,152 | 0,0608 × 0,099 × 0,1439 | 0 | 0 | — | — |
| Micrófono de pinza | ancho y alto | sin músico | 0,125 × 0,105 × 0,2185 | 0,095 × 0,0928 × 0,2069 | 0 | 0 | — | — |
| Micrófono inalámbrico de mano | compacto | sin músico | 0,044 × 0,044 × 0,2 | 0,0396 × 0,0396 × 0,2 | 0 | 0 | — | — |
| Micrófono inalámbrico de mano | ancho y alto | sin músico | 0,0688 × 0,0413 × 0,2875 | 0,0619 × 0,0371 × 0,2875 | 0 | 0 | — | — |
| Luminaria | compacto | sin músico | 0,256 × 0,256 × 0,272 | 0,2304 × 0,2534 × 0,253 | 0 | 0 | — | — |
| Luminaria | ancho y alto | sin músico | 0,4 × 0,24 × 0,391 | 0,36 × 0,2376 × 0,3636 | 0 | 0 | — | — |
| PAR LED | compacto | sin músico | 0,232 × 0,248 × 0,288 | 0,2018 × 0,2438 × 0,272 | 0 | 0 | — | — |
| PAR LED | ancho y alto | sin músico | 0,3625 × 0,2325 × 0,414 | 0,3154 × 0,2285 × 0,391 | 0 | 0 | — | — |
| Cabeza móvil Beam | compacto | sin músico | 0,344 × 0,288 × 0,44 | 0,2993 × 0,2845 × 0,4092 | 0 | 0 | — | — |
| Cabeza móvil Beam | ancho y alto | sin músico | 0,5375 × 0,27 × 0,6325 | 0,4676 × 0,2668 × 0,5882 | 0 | 0 | — | — |
| Cabeza móvil Wash | compacto | sin músico | 0,36 × 0,288 × 0,384 | 0,3132 × 0,2831 × 0,3626 | 0 | 0 | — | — |
| Cabeza móvil Wash | ancho y alto | sin músico | 0,5625 × 0,27 × 0,552 | 0,4894 × 0,2654 × 0,5213 | 0 | 0 | — | — |
| Blinder de cuatro lámparas | compacto | sin músico | 0,536 × 0,2 × 0,328 | 0,536 × 0,2102 × 0,328 | 0 | 0 | — | — |
| Blinder de cuatro lámparas | ancho y alto | sin músico | 0,8375 × 0,1875 × 0,4715 | 0,8375 × 0,1971 × 0,4715 | 0 | 0 | — | — |
| Barra LED | compacto | sin músico | 0,784 × 0,12 × 0,104 | 0,784 × 0,1261 × 0,104 | 0 | 0 | — | — |
| Barra LED | ancho y alto | sin músico | 1,225 × 0,1125 × 0,1495 | 1,225 × 0,1182 × 0,1495 | 0 | 0 | — | — |
| Bombo | compacto | sin músico | 0,48 × 0,392 × 0,504 | 0,4608 × 0,3552 × 0,4526 | 13,1 | 0 | — | — |
| Bombo | ancho y alto | sin músico | 0,75 × 0,3675 × 0,7245 | 0,72 × 0,333 × 0,6506 | 18,9 | 0 | — | — |
| Bombo con base alta | compacto | sin músico | 0,544 × 0,424 × 0,928 | 0,5222 × 0,3841 × 0,857 | 27,1 | 0 | — | — |
| Bombo con base alta | ancho y alto | sin músico | 0,85 × 0,3975 × 1,334 | 0,816 × 0,3601 × 1,2319 | 38,9 | 0 | — | — |
| Rack tom | compacto | sin músico | 0,248 × 0,248 × 0,224 | 0,243 × 0,243 × 0,215 | 9 | 0 | — | — |
| Rack tom | ancho y alto | sin músico | 0,3875 × 0,2325 × 0,322 | 0,3797 × 0,2279 × 0,3091 | 12,9 | 0 | — | — |
| Floor tom | compacto | sin músico | 0,344 × 0,344 × 0,568 | 0,3371 × 0,3371 × 0,5424 | 25,6 | 0 | — | — |
| Floor tom | ancho y alto | sin músico | 0,5375 × 0,3225 × 0,8165 | 0,5267 × 0,3161 × 0,7798 | 36,7 | 0 | — | — |
| Redoblante | compacto | sin músico | 0,304 × 0,304 × 0,504 | 0,2979 × 0,2979 × 0,5004 | 3,6 | 0 | — | — |
| Redoblante | ancho y alto | sin músico | 0,475 × 0,285 × 0,7245 | 0,4655 × 0,2793 × 0,7194 | 5,1 | 0 | — | — |
| Redoblante con base alta | compacto | sin músico | 0,344 × 0,344 × 0,792 | 0,3371 × 0,3371 × 0,7864 | 5,6 | 0 | — | — |
| Redoblante con base alta | ancho y alto | sin músico | 0,5375 × 0,3225 × 1,1385 | 0,5267 × 0,3161 × 1,1304 | 8,1 | 0 | — | — |
| Timbal individual | compacto | sin músico | 0,336 × 0,336 × 0,88 | 0,3293 × 0,3293 × 0,8737 | 6,3 | 0 | — | — |
| Timbal individual | ancho y alto | sin músico | 0,525 × 0,315 × 1,265 | 0,5145 × 0,3087 × 1,256 | 9 | 0 | — | — |
| Platillo | compacto | sin músico | 0,4 × 0,4 × 1,04 | 0,368 × 0,368 × 1,0077 | 7,4 | 0 | — | — |
| Platillo | ancho y alto | sin músico | 0,625 × 0,375 × 1,495 | 0,575 × 0,345 × 1,4485 | 10,6 | 0 | — | — |
| Hi-hat | compacto | sin músico | 0,336 × 0,368 × 0,744 | 0,3091 × 0,3386 × 0,7164 | 5,3 | 0 | — | — |
| Hi-hat | ancho y alto | sin músico | 0,525 × 0,345 × 1,0695 | 0,483 × 0,3174 × 1,0298 | 7,6 | 0 | — | — |
| Cajón peruano | compacto | sin músico | 0,256 × 0,256 × 0,392 | 0,256 × 0,2588 × 0,392 | 0 | 0 | — | — |
| Cajón peruano | ancho y alto | sin músico | 0,4 × 0,24 × 0,5635 | 0,4 × 0,2426 × 0,5635 | 0 | 0 | — | — |
| Tambor alegre | compacto | sin músico | 0,264 × 0,264 × 0,592 | 0,2534 × 0,2534 × 0,5802 | 11,8 | 0 | — | — |
| Tambor alegre | ancho y alto | sin músico | 0,4125 × 0,2475 × 0,851 | 0,396 × 0,2376 × 0,834 | 17 | 0 | — | — |
| Percusión menor / toys | compacto | sin músico | 0,336 × 0,224 × 0,136 | 0,2772 × 0,1747 × 0,119 | 2,7 | 0 | — | — |
| Percusión menor / toys | ancho y alto | sin músico | 0,525 × 0,21 × 0,1955 | 0,4331 × 0,1638 × 0,1711 | 3,9 | 0 | — | — |
| Cabezote de bajo | compacto | sin músico | 0,4 × 0,296 × 0,12 | 0,4 × 0,3055 × 0,12 | 0 | 0 | — | — |
| Cabezote de bajo | ancho y alto | sin músico | 0,625 × 0,2775 × 0,1725 | 0,625 × 0,2864 × 0,1725 | 0 | 0 | — | — |
| Gabinete de bajo | compacto | sin músico | 0,528 × 0,328 × 0,976 | 0,528 × 0,3352 × 0,976 | 0 | 0 | — | — |
| Gabinete de bajo | ancho y alto | sin músico | 0,825 × 0,3075 × 1,403 | 0,825 × 0,3143 × 1,403 | 0 | 0 | — | — |
| Amplificador de guitarra | compacto | sin músico | 0,512 × 0,224 × 0,44 | 0,512 × 0,2289 × 0,44 | 0 | 0 | — | — |
| Amplificador de guitarra | ancho y alto | sin músico | 0,8 × 0,21 × 0,6325 | 0,8 × 0,2146 × 0,6325 | 0 | 0 | — | — |
| Soporte de platillo | compacto | sin músico | 0,44 × 0,416 × 1,08 | 0,3965 × 0,3531 × 1,0779 | 7,7 | 0 | — | — |
| Soporte de platillo | ancho y alto | sin músico | 0,6875 × 0,39 × 1,5525 | 0,6196 × 0,331 × 1,5494 | 11 | 0 | — | — |
| Soporte de redoblante | compacto | sin músico | 0,344 × 0,392 × 0,488 | 0,31 × 0,2779 × 0,491 | 3,5 | 0 | — | — |
| Soporte de redoblante | ancho y alto | sin músico | 0,5375 × 0,3675 × 0,7015 | 0,4844 × 0,2605 × 0,7058 | 5 | 0 | — | — |
| Soporte para rack tom | compacto | sin músico | 0,12 × 0,176 × 0,296 | 0,0478 × 0,1366 × 0,2876 | 10,4 | 0 | — | — |
| Soporte para rack tom | ancho y alto | sin músico | 0,1875 × 0,165 × 0,4255 | 0,0747 × 0,1281 × 0,4134 | 14,9 | 0 | — | — |
| Pata para floor tom | compacto | sin músico | 0,04 × 0,12 × 0,456 | 0,004 × 0,0532 × 0,4324 | 0,8 | 0 | — | — |
| Pata para floor tom | ancho y alto | sin músico | 0,0625 × 0,1125 × 0,6555 | 0,0062 × 0,0499 × 0,6216 | 1,1 | 0 | — | — |
| Soporte de hi-hat | compacto | sin músico | 0,36 × 0,36 × 0,72 | 0,3244 × 0,3176 × 0,6336 | 0 | 0 | — | — |
| Soporte de hi-hat | ancho y alto | sin músico | 0,5625 × 0,3375 × 1,035 | 0,5069 × 0,2978 × 0,9108 | 0 | 0 | — | — |
| Pedal de bombo | compacto | sin músico | 0,176 × 0,28 × 0,304 | 0,1619 × 0,2576 × 0,2949 | 0 | 0 | — | — |
| Pedal de bombo | ancho y alto | sin músico | 0,275 × 0,2625 × 0,437 | 0,253 × 0,2415 × 0,4239 | 0 | 0 | — | — |
| Silla de batería | compacto | sin músico | 0,376 × 0,376 × 0,488 | 0,3534 × 0,3534 × 0,4845 | 3,5 | 0 | — | — |
| Silla de batería | ancho y alto | sin músico | 0,5875 × 0,3525 × 0,7015 | 0,5523 × 0,3314 × 0,6965 | 5 | 0 | — | — |
| Alfombra de batería | compacto | sin músico | 1,6 × 1,6 × 0,03 | 1,6 × 1,6 × 0,0138 | 0 | 0 | — | — |
| Alfombra de batería | ancho y alto | sin músico | 2,5 × 1,5 × 0,0345 | 2,5 × 1,5 × 0,0159 | 0 | 0 | — | — |
| Pedal sustain | compacto | sin músico | 0,076 × 0,176 × 0,044 | 0,076 × 0,176 × 0,0365 | 0 | 0 | — | — |
| Pedal sustain | ancho y alto | sin músico | 0,1188 × 0,165 × 0,0633 | 0,1188 × 0,165 × 0,0525 | 0 | 0 | — | — |
| Soporte para teclado | compacto | sin músico | 0,832 × 0,448 × 0,752 | 0,7427 × 0,4122 × 0,7429 | 4,5 | 0 | — | — |
| Soporte para teclado | ancho y alto | sin músico | 1,3 × 0,42 × 1,081 | 1,1605 × 0,3864 × 1,068 | 6,5 | 0 | — | — |
| Soporte para guitarra | compacto | sin músico | 0,352 × 0,368 × 0,512 | 0,3172 × 0,2609 × 0,4828 | 3,6 | 0 | — | — |
| Soporte para guitarra | ancho y alto | sin músico | 0,55 × 0,345 × 0,736 | 0,4956 × 0,2446 × 0,694 | 5,2 | 0 | — | — |
| Mesa de percusión | compacto | sin músico | 0,528 × 0,392 × 0,736 | 0,528 × 0,392 × 0,7308 | 5,2 | 0 | — | — |
| Mesa de percusión | ancho y alto | sin músico | 0,825 × 0,3675 × 1,058 | 0,825 × 0,3675 × 1,0505 | 7,5 | 0 | — | — |
| Atril para partituras | compacto | sin músico | 0,416 × 0,384 × 1,08 | 0,3994 × 0,2722 × 1,0723 | 7,7 | 0 | — | — |
| Atril para partituras | ancho y alto | sin músico | 0,65 × 0,36 × 1,5525 | 0,624 × 0,2552 × 1,5415 | 11 | 0 | — | — |
| Soporte para congas | compacto | sin músico | 0,608 × 0,456 × 0,688 | 0,5479 × 0,3379 × 0,6739 | 4,9 | 0 | — | — |
| Soporte para congas | ancho y alto | sin músico | 0,95 × 0,4275 × 0,989 | 0,8561 × 0,3168 × 0,9687 | 7 | 0 | — | — |

## Estatura personalizada

| Referencia | Perfil | Configuración | Nominal A × F × H (m) | Real A × F × H (m) | Z mín. (mm) | Pares internos máx. | Mano máx. (cm) | Excesos |
| --- | --- | --- | --- | --- | ---: | ---: | ---: | --- |
| Batería | 1.20 m | sentado | 2 × 1,6 × 1,65 | 2,0218 × 1,7941 × 1,5511 | 0 | 0 | 2,43 | fondo +12,1 % |
| Batería | 2.20 m | sentado | 2 × 1,6 × 1,65 | 2,0218 × 2,1303 × 1,7097 | 0 | 0 | 2,43 | fondo +33,1 % |
| Guitarra | 1.20 m | pie | 0,85 × 0,65 × 1,15 | 0,6402 × 0,426 × 1,2 | 0 | 0 | 2,6 | — |
| Guitarra | 2.20 m | pie | 0,85 × 0,65 × 1,15 | 0,9368 × 0,7807 × 2,2 | 0 | 0 | 2,6 | ancho +10,2 %, fondo +20,1 %, alto +91,3 % |
| Bajo | 1.20 m | pie | 0,88 × 0,68 × 1,28 | 0,6995 × 0,426 × 1,2 | 0 | 0 | 2,6 | — |
| Bajo | 2.20 m | pie | 0,88 × 0,68 × 1,28 | 1,0201 × 0,7802 × 2,2 | 0 | 0 | 2,6 | ancho +15,9 %, fondo +14,7 %, alto +71,9 % |
| Teclado | 1.20 m | pie | 1,45 × 0,58 × 1,05 | 1,45 × 0,8995 × 1,2 | 0 | 0 | 2,43 | fondo +55,1 %, alto +14,3 % |
| Teclado | 2.20 m | pie | 1,45 × 0,58 × 1,05 | 1,45 × 1,1561 × 2,2 | 0 | 0 | 2,43 | fondo +99,3 %, alto +109,5 % |
| Congas | 1.20 m | pie | 0,88 × 0,48 × 1,1 | 0,8196 × 0,6741 × 1,2 | 0 | 0 | 2,43 | fondo +40,4 % |
| Congas | 2.20 m | pie | 0,88 × 0,48 × 1,1 | 0,8196 × 0,9078 × 2,2 | 0 | 0 | 2,43 | fondo +89,1 %, alto +100 % |
| Congas | 1.20 m | sentado | 0,88 × 0,48 × 1,1 | 0,8196 × 0,8382 × 1,1999 | 0 | 0 | 2,43 | fondo +74,6 % |
| Congas | 2.20 m | sentado | 0,88 × 0,48 × 1,1 | 0,8196 × 1,2087 × 1,7097 | 0 | 0 | 2,43 | fondo +151,8 %, alto +55,4 % |
| Acordeón | 1.20 m | pie | 0,53 × 0,24 × 0,41 | 0,6252 × 0,5228 × 1,2 | 0 | 0 | 2,6 | ancho +18 %, fondo +117,8 %, alto +192,7 % |
| Acordeón | 2.20 m | pie | 0,53 × 0,24 × 0,41 | 0,7533 × 0,9299 × 2,2 | 0 | 0 | 2,6 | ancho +42,1 %, fondo +287,5 %, alto +436,6 % |
| Trompeta | 1.20 m | pie | 0,31 × 0,34 × 0,63 | 0,4088 × 0,5787 × 1,2 | 0 | 0 | 2,83 | ancho +31,9 %, fondo +70,2 %, alto +90,5 % |
| Trompeta | 2.20 m | pie | 0,31 × 0,34 × 0,63 | 0,747 × 0,9309 × 2,2 | 0 | 0 | 2,83 | ancho +141 %, fondo +173,8 %, alto +249,2 % |
| Saxofonista | 1.20 m | pie · alto | 0,62 × 0,74 × 1,2 | 0,5945 × 0,5768 × 1,2 | 0 | 0 | 2,26 | — |
| Saxofonista | 2.20 m | pie · alto | 0,62 × 0,74 × 2,2 | 0,5945 × 0,5768 × 2,2 | 0 | 0 | 2,34 | — |
| Saxofonista | 1.20 m | pie · tenor | 0,62 × 0,74 × 1,2 | 0,6645 × 0,6409 × 1,2 | 0 | 0 | 2,26 | — |
| Saxofonista | 2.20 m | pie · tenor | 0,62 × 0,74 × 2,2 | 0,6645 × 0,6409 × 2,2 | 0 | 0 | 2,34 | — |

## Comercial

| Referencia | Perfil | Configuración | Nominal A × F × H (m) | Real A × F × H (m) | Z mín. (mm) | Pares internos máx. | Mano máx. (cm) | Excesos |
| --- | --- | --- | --- | --- | ---: | ---: | ---: | --- |
| Yamaha DBR12 | nominal | sin músico | 0,376 × 0,348 × 0,601 | 0,376 × 0,3488 × 0,601 | 0 | 0 | — | — |
| Yamaha DBR12 | compacto | sin músico | 0,3008 × 0,2784 × 0,4808 | 0,3008 × 0,279 × 0,4808 | 0 | 0 | — | — |
| Yamaha DBR12 | ancho y alto | sin músico | 0,47 × 0,261 × 0,6911 | 0,47 × 0,2619 × 0,6911 | 0 | 0 | — | — |
| Yamaha DBR12 | nominal | sin músico · soporte 1,4 m | 0,376 × 0,348 × 0,601 | 0,906 × 0,79 × 2,001 | 0 | 0 | — | ancho +141 %, fondo +127 %, alto +232,9 % |
| Yamaha DBR12 | compacto | sin músico · soporte 1,4 m | 0,3008 × 0,2784 × 0,4808 | 0,906 × 0,79 × 1,8808 | 0 | 0 | — | ancho +201,2 %, fondo +183,8 %, alto +291,2 % |
| Yamaha DBR12 | ancho y alto | sin músico · soporte 1,4 m | 0,47 × 0,261 × 0,6911 | 0,906 × 0,79 × 2,0912 | 0 | 0 | — | ancho +92,8 %, fondo +202,7 %, alto +202,6 % |
| Yamaha DBR12 | nominal | sin músico · soporte 1,95 m | 0,376 × 0,348 × 0,601 | 0,906 × 0,79 × 2,551 | 0 | 0 | — | ancho +141 %, fondo +127 %, alto +324,5 % |
| Yamaha DBR12 | compacto | sin músico · soporte 1,95 m | 0,3008 × 0,2784 × 0,4808 | 0,906 × 0,79 × 2,4308 | 0 | 0 | — | ancho +201,2 %, fondo +183,8 %, alto +405,6 % |
| Yamaha DBR12 | ancho y alto | sin músico · soporte 1,95 m | 0,47 × 0,261 × 0,6911 | 0,906 × 0,79 × 2,6411 | 0 | 0 | — | ancho +92,8 %, fondo +202,7 %, alto +282,1 % |
| Shure SM58 | nominal | sin músico | 0,53 × 0,55 × 1,7 | 0,4776 × 0,398 × 1,627 | 12,1 | 0 | — | — |
| Shure SM58 | compacto | sin músico | 0,424 × 0,44 × 1,36 | 0,3821 × 0,3184 × 1,3016 | 9,7 | 0 | — | — |
| Shure SM58 | ancho y alto | sin músico | 0,6625 × 0,4125 × 1,955 | 0,597 × 0,2985 × 1,871 | 13,9 | 0 | — | — |
| Sennheiser e 935 | nominal | sin músico | 0,53 × 0,55 × 1,7 | 0,4776 × 0,4046 × 1,6267 | 12,1 | 0 | — | — |
| Sennheiser e 935 | compacto | sin músico | 0,424 × 0,44 × 1,36 | 0,3821 × 0,3237 × 1,3014 | 9,7 | 0 | — | — |
| Sennheiser e 935 | ancho y alto | sin músico | 0,6625 × 0,4125 × 1,955 | 0,597 × 0,3034 × 1,8707 | 13,9 | 0 | — | — |
| Shure BETA 98H/C | nominal | sin músico | 0,1 × 0,14 × 0,19 | 0,062 × 0,1031 × 0,1821 | 0 | 0 | — | — |
| Shure BETA 98H/C | compacto | sin músico | 0,08 × 0,112 × 0,152 | 0,0496 × 0,0825 × 0,1457 | 0 | 0 | — | — |
| Shure BETA 98H/C | ancho y alto | sin músico | 0,125 × 0,105 × 0,2185 | 0,0775 × 0,0773 × 0,2094 | 0 | 0 | — | — |
| AKG D112 MkII | nominal | sin músico | 0,36 × 0,62 × 0,57 | 0,3244 × 0,5761 × 0,5916 | 4,1 | 0 | — | — |
| AKG D112 MkII | compacto | sin músico | 0,288 × 0,496 × 0,456 | 0,2595 × 0,4609 × 0,4733 | 3,2 | 0 | — | — |
| AKG D112 MkII | ancho y alto | sin músico | 0,45 × 0,465 × 0,6555 | 0,4055 × 0,4321 × 0,6803 | 4,7 | 0 | — | — |
| Shure SM57 | nominal | sin músico | 0,48 × 0,83 × 1,05 | 0,4326 × 0,7856 × 0,9965 | 7,5 | 0 | — | — |
| Shure SM57 | compacto | sin músico | 0,384 × 0,664 × 0,84 | 0,346 × 0,6285 × 0,7972 | 6 | 0 | — | — |
| Shure SM57 | ancho y alto | sin músico | 0,6 × 0,6225 × 1,2075 | 0,5407 × 0,5892 × 1,146 | 8,6 | 0 | — | — |
| Shure BETA 52A | nominal | sin músico | 0,36 × 0,62 × 0,57 | 0,3244 × 0,5749 × 0,6058 | 4,1 | 0 | — | — |
| Shure BETA 52A | compacto | sin músico | 0,288 × 0,496 × 0,456 | 0,2595 × 0,4599 × 0,4847 | 3,2 | 0 | — | — |
| Shure BETA 52A | ancho y alto | sin músico | 0,45 × 0,465 × 0,6555 | 0,4055 × 0,4312 × 0,6967 | 4,7 | 0 | — | — |
| Shure SM81 | nominal | sin músico | 0,56 × 0,96 × 2,05 | 0,5047 × 0,9208 × 1,9823 | 14,6 | 0 | — | — |
| Shure SM81 | compacto | sin músico | 0,448 × 0,768 × 1,64 | 0,4037 × 0,7367 × 1,5858 | 11,7 | 0 | — | — |
| Shure SM81 | ancho y alto | sin músico | 0,7 × 0,72 × 2,3575 | 0,6308 × 0,6906 × 2,2796 | 16,8 | 0 | — | — |
| Sennheiser e 604 | nominal | sin músico | 0,1 × 0,14 × 0,19 | 0,076 × 0,1237 × 0,1799 | 0 | 0 | — | — |
| Sennheiser e 604 | compacto | sin músico | 0,08 × 0,112 × 0,152 | 0,0608 × 0,099 × 0,1439 | 0 | 0 | — | — |
| Sennheiser e 604 | ancho y alto | sin músico | 0,125 × 0,105 × 0,2185 | 0,095 × 0,0928 × 0,2069 | 0 | 0 | — | — |
| Sennheiser e 609 silver | nominal | sin músico | 0,48 × 0,83 × 1,05 | 0,4326 × 0,6642 × 0,9505 | 7,5 | 0 | — | — |
| Sennheiser e 609 silver | compacto | sin músico | 0,384 × 0,664 × 0,84 | 0,346 × 0,5314 × 0,7604 | 6 | 0 | — | — |
| Sennheiser e 609 silver | ancho y alto | sin músico | 0,6 × 0,6225 × 1,2075 | 0,5407 × 0,4981 × 1,093 | 8,6 | 0 | — | — |
| Roland TD-17KVX2 | nominal | sin músico | 1,95 × 1,55 × 1,55 | 1,9422 × 1,3893 × 1,471 | 0 | 0 | — | — |
| Roland TD-17KVX2 | compacto | sin músico | 1,56 × 1,24 × 1,24 | 1,5538 × 1,1114 × 1,1768 | 0 | 0 | — | — |
| Roland TD-17KVX2 | ancho y alto | sin músico | 2,4375 × 1,1625 × 1,7825 | 2,4278 × 1,0419 × 1,6916 | 0 | 0 | — | — |
| Roland SPD-SX | nominal | sin músico | 0,69 × 0,52 × 1,11 | 0,6693 × 0,4732 × 1,101 | 7,9 | 0 | — | — |
| Roland SPD-SX | compacto | sin músico | 0,552 × 0,416 × 0,888 | 0,5354 × 0,3786 × 0,8808 | 6,3 | 0 | — | — |
| Roland SPD-SX | ancho y alto | sin músico | 0,8625 × 0,39 × 1,2765 | 0,8366 × 0,3549 × 1,2662 | 9,1 | 0 | — | — |
| HOHNER Corona III | nominal | sin músico | 0,53 × 0,24 × 0,41 | 0,5207 × 0,2256 × 0,3875 | 0 | 0 | — | — |
| HOHNER Corona III | compacto | sin músico | 0,424 × 0,192 × 0,328 | 0,4166 × 0,1805 × 0,31 | 0 | 0 | — | — |
| HOHNER Corona III | ancho y alto | sin músico | 0,6625 × 0,18 × 0,4715 | 0,6509 × 0,1692 × 0,4456 | 0 | 0 | — | — |
| HOHNER Corona III | nominal | pie | 0,53 × 0,24 × 0,41 | 0,5994 × 0,8584 × 1,75 | 0 | 0 | 2,6 | ancho +13,1 %, fondo +257,7 %, alto +326,8 % |
| HOHNER Corona III | compacto | pie | 0,424 × 0,192 × 0,328 | 0,5992 × 0,7412 × 1,75 | 0 | 0 | 2,6 | ancho +41,3 %, fondo +286 %, alto +433,5 % |
| HOHNER Corona III | ancho y alto | pie | 0,6625 × 0,18 × 0,4715 | 0,6509 × 0,7409 × 1,75 | 0 | 0 | 2,6 | fondo +311,6 %, alto +271,2 % |
| Yamaha YTR-2330 | nominal | sin músico | 0,31 × 0,34 × 0,63 | 0,2794 × 0,241 × 0,6242 | 4,5 | 0 | — | — |
| Yamaha YTR-2330 | compacto | sin músico | 0,248 × 0,272 × 0,504 | 0,2235 × 0,1928 × 0,4994 | 3,6 | 0 | — | — |
| Yamaha YTR-2330 | ancho y alto | sin músico | 0,3875 × 0,255 × 0,7245 | 0,3492 × 0,1808 × 0,7178 | 5,1 | 0 | — | — |
| Yamaha YTR-2330 | nominal | pie | 0,31 × 0,34 × 0,63 | 0,5955 × 0,844 × 1,75 | 0 | 0 | 2,83 | ancho +92,1 %, fondo +148,2 %, alto +177,8 % |
| Yamaha YTR-2330 | compacto | pie | 0,248 × 0,272 × 0,504 | 0,5955 × 0,844 × 1,75 | 0 | 0 | 2,83 | ancho +140,1 %, fondo +210,3 %, alto +247,2 % |
| Yamaha YTR-2330 | ancho y alto | pie | 0,3875 × 0,255 × 0,7245 | 0,5955 × 0,844 × 1,75 | 0 | 0 | 2,83 | ancho +53,7 %, fondo +231 %, alto +141,5 % |
| Yamaha TRBX304 | nominal | sin músico | 0,88 × 0,68 × 1,28 | 0,4413 × 0,3914 × 1,2726 | 5,2 | 0 | — | — |
| Yamaha TRBX304 | compacto | sin músico | 0,704 × 0,544 × 1,024 | 0,3531 × 0,3131 × 1,018 | 4,2 | 0 | — | — |
| Yamaha TRBX304 | ancho y alto | sin músico | 1,1 × 0,51 × 1,472 | 0,5517 × 0,2935 × 1,4634 | 6 | 0 | — | — |
| Yamaha TRBX304 | nominal | pie | 0,88 × 0,68 × 1,28 | 1,0201 × 0,621 × 1,75 | 0 | 0 | 2,6 | ancho +15,9 %, alto +36,7 % |
| Yamaha TRBX304 | compacto | pie | 0,704 × 0,544 × 1,024 | 1,0201 × 0,621 × 1,75 | 0 | 0 | 2,6 | ancho +44,9 %, fondo +14,2 %, alto +70,9 % |
| Yamaha TRBX304 | ancho y alto | pie | 1,1 × 0,51 × 1,472 | 1,0201 × 0,621 × 1,75 | 0 | 0 | 2,6 | fondo +21,8 %, alto +18,9 % |
| Yamaha Pacifica PAC112V | nominal | sin músico | 0,85 × 0,65 × 1,15 | 0,4263 × 0,3741 × 1,1494 | 4,7 | 0 | — | — |
| Yamaha Pacifica PAC112V | compacto | sin músico | 0,68 × 0,52 × 0,92 | 0,341 × 0,2993 × 0,9195 | 3,7 | 0 | — | — |
| Yamaha Pacifica PAC112V | ancho y alto | sin músico | 1,0625 × 0,4875 × 1,3225 | 0,5329 × 0,2806 × 1,3218 | 5,4 | 0 | — | — |
| Yamaha Pacifica PAC112V | nominal | pie | 0,85 × 0,65 × 1,15 | 0,9336 × 0,621 × 1,75 | 0 | 0 | 2,6 | alto +52,2 % |
| Yamaha Pacifica PAC112V | compacto | pie | 0,68 × 0,52 × 0,92 | 0,9336 × 0,621 × 1,75 | 0 | 0 | 2,6 | ancho +37,3 %, fondo +19,4 %, alto +90,2 % |
| Yamaha Pacifica PAC112V | ancho y alto | pie | 1,0625 × 0,4875 × 1,3225 | 0,9336 × 0,621 × 1,75 | 0 | 0 | 2,6 | fondo +27,4 %, alto +32,3 % |

## Rider

| Referencia | Perfil | Configuración | Nominal A × F × H (m) | Real A × F × H (m) | Z mín. (mm) | Pares internos máx. | Mano máx. (cm) | Excesos |
| --- | --- | --- | --- | --- | ---: | ---: | ---: | --- |
| pipe / Yamaha Live Custom Oak · 5 piezas | nominal | sin músico | 1,3 × 1,16 × 0,8432 | 1,2447 × 0,8786 × 0,8432 | 0 | 0 | — | — |
| pipe / Yamaha Live Custom Oak · 5 piezas | compacto | sin músico | 1,04 × 0,928 × 0,6746 | 0,9958 × 0,7029 × 0,6746 | 0 | 0 | — | — |
| pipe / Yamaha Live Custom Oak · 5 piezas | ancho y alto | sin músico | 1,625 × 0,87 × 0,9697 | 1,5559 × 0,6589 × 0,9697 | 0 | 0 | — | — |
| pipe / Yamaha Live Custom Oak · 5 piezas | nominal | sentado | 1,3 × 1,16 × 0,8432 | 1,2447 × 1,4669 × 1,36 | 0 | 0 | 2,43 | fondo +26,5 %, alto +61,3 % |
| pipe / Yamaha Live Custom Oak · 5 piezas | compacto | sentado | 1,04 × 0,928 × 0,6746 | 0,9958 × 1,2912 × 1,36 | 0 | 0 | 2,43 | fondo +39,1 %, alto +101,6 % |
| pipe / Yamaha Live Custom Oak · 5 piezas | ancho y alto | sentado | 1,625 × 0,87 × 0,9697 | 1,5559 × 1,2473 × 1,36 | 0 | 0 | 2,43 | fondo +43,4 %, alto +40,3 % |
| pipe / Bombo de batería 22″ | nominal | sin músico | 0,5588 × 0,4572 × 0,5588 | 0,5588 × 0,4632 × 0,5588 | 0 | 0 | — | — |
| pipe / Bombo de batería 22″ | compacto | sin músico | 0,447 × 0,3658 × 0,447 | 0,4508 × 0,3718 × 0,447 | 0 | 0 | — | — |
| pipe / Bombo de batería 22″ | ancho y alto | sin músico | 0,6985 × 0,3429 × 0,6426 | 0,6985 × 0,3489 × 0,6426 | 0 | 0 | — | — |
| pipe / Rack tom 10″ | nominal | sin músico | 0,254 × 0,254 × 0,1778 | 0,263 × 0,263 × 0,1778 | 0 | 0 | — | — |
| pipe / Rack tom 10″ | compacto | sin músico | 0,2032 × 0,2032 × 0,1422 | 0,2122 × 0,2122 × 0,1422 | 0 | 0 | — | — |
| pipe / Rack tom 10″ | ancho y alto | sin músico | 0,3175 × 0,1905 × 0,2045 | 0,1995 × 0,1995 × 0,2045 | 0 | 0 | — | — |
| pipe / Rack tom 12″ | nominal | sin músico | 0,3048 × 0,3048 × 0,2032 | 0,3138 × 0,3138 × 0,2032 | 0 | 0 | — | — |
| pipe / Rack tom 12″ | compacto | sin músico | 0,2438 × 0,2438 × 0,1626 | 0,2528 × 0,2528 × 0,1626 | 0 | 0 | — | — |
| pipe / Rack tom 12″ | ancho y alto | sin músico | 0,381 × 0,2286 × 0,2337 | 0,2376 × 0,2376 × 0,2337 | 0 | 0 | — | — |
| pipe / Floor tom 16″ | nominal | sin músico · soporte 0,27 m | 0,46 × 0,46 × 0,381 | 0,4154 × 0,4417 × 0,6332 | 17,8 | 0 | — | alto +66,2 % |
| pipe / Floor tom 16″ | compacto | sin músico · soporte 0,27 m | 0,368 × 0,368 × 0,3048 | 0,3341 × 0,356 × 0,5568 | 18 | 0 | — | alto +82,7 % |
| pipe / Floor tom 16″ | ancho y alto | sin músico · soporte 0,27 m | 0,575 × 0,345 × 0,4382 | 0,3138 × 0,3345 × 0,69 | 18,1 | 0 | — | alto +57,5 % |
| pipe / Redoblante 14″ | nominal | sin músico · soporte 0,58 m | 0,46 × 0,46 × 0,1397 | 0,4244 × 0,4037 × 0,7197 | 0 | 0 | — | alto +415,2 % |
| pipe / Redoblante 14″ | compacto | sin músico · soporte 0,58 m | 0,368 × 0,368 × 0,1118 | 0,3471 × 0,3277 × 0,6918 | 0 | 0 | — | alto +519 % |
| pipe / Redoblante 14″ | ancho y alto | sin músico · soporte 0,58 m | 0,575 × 0,345 × 0,1607 | 0,521 × 0,3087 × 0,7407 | 0 | 0 | — | alto +361 % |
| pipe / Redoblante 14″ de respaldo | nominal | sin músico | 0,38 × 0,38 × 0,63 | 0,3724 × 0,3724 × 0,6255 | 4,5 | 0 | — | — |
| pipe / Redoblante 14″ de respaldo | compacto | sin músico | 0,304 × 0,304 × 0,504 | 0,2979 × 0,2979 × 0,5004 | 3,6 | 0 | — | — |
| pipe / Redoblante 14″ de respaldo | ancho y alto | sin músico | 0,475 × 0,285 × 0,7245 | 0,4655 × 0,2793 × 0,7194 | 5,1 | 0 | — | — |
| pipe / Soporte para platillo | nominal | sin músico | 0,55 × 0,52 × 1,35 | 0,4956 × 0,4414 × 1,3473 | 9,6 | 0 | — | — |
| pipe / Soporte para platillo | compacto | sin músico | 0,44 × 0,416 × 1,08 | 0,3965 × 0,3531 × 1,0779 | 7,7 | 0 | — | — |
| pipe / Soporte para platillo | ancho y alto | sin músico | 0,6875 × 0,39 × 1,5525 | 0,6196 × 0,331 × 1,5494 | 11 | 0 | — | — |
| pipe / Soporte para redoblante | nominal | sin músico | 0,43 × 0,49 × 0,61 | 0,3875 × 0,3473 × 0,6137 | 4,3 | 0 | — | — |
| pipe / Soporte para redoblante | compacto | sin músico | 0,344 × 0,392 × 0,488 | 0,31 × 0,2779 × 0,491 | 3,5 | 0 | — | — |
| pipe / Soporte para redoblante | ancho y alto | sin músico | 0,5375 × 0,3675 × 0,7015 | 0,4844 × 0,2605 × 0,7058 | 5 | 0 | — | — |
| pipe / Tom holder para rack tom | nominal | sin músico | 0,15 × 0,22 × 0,37 | 0,0597 × 0,1708 × 0,3594 | 13 | 0 | — | — |
| pipe / Tom holder para rack tom | compacto | sin músico | 0,12 × 0,176 × 0,296 | 0,0478 × 0,1366 × 0,2876 | 10,4 | 0 | — | — |
| pipe / Tom holder para rack tom | ancho y alto | sin músico | 0,1875 × 0,165 × 0,4255 | 0,0747 × 0,1281 × 0,4134 | 14,9 | 0 | — | — |
| pipe / Pata para floor tom | nominal | sin músico | 0,05 × 0,15 × 0,57 | 0,005 × 0,0665 × 0,5405 | 1 | 0 | — | — |
| pipe / Pata para floor tom | compacto | sin músico | 0,04 × 0,12 × 0,456 | 0,004 × 0,0532 × 0,4324 | 0,8 | 0 | — | — |
| pipe / Pata para floor tom | ancho y alto | sin músico | 0,0625 × 0,1125 × 0,6555 | 0,0062 × 0,0499 × 0,6216 | 1,1 | 0 | — | — |
| pipe / Soporte de hi-hat con clutch | nominal | sin músico | 0,45 × 0,45 × 0,9 | 0,4055 × 0,397 × 0,792 | 0 | 0 | — | — |
| pipe / Soporte de hi-hat con clutch | compacto | sin músico | 0,36 × 0,36 × 0,72 | 0,3244 × 0,3176 × 0,6336 | 0 | 0 | — | — |
| pipe / Soporte de hi-hat con clutch | ancho y alto | sin músico | 0,5625 × 0,3375 × 1,035 | 0,5069 × 0,2978 × 0,9108 | 0 | 0 | — | — |
| pipe / Pedal DW para bombo | nominal | sin músico | 0,22 × 0,35 × 0,38 | 0,2024 × 0,322 × 0,3686 | 0 | 0 | — | — |
| pipe / Pedal DW para bombo | compacto | sin músico | 0,176 × 0,28 × 0,304 | 0,1619 × 0,2576 × 0,2949 | 0 | 0 | — | — |
| pipe / Pedal DW para bombo | ancho y alto | sin músico | 0,275 × 0,2625 × 0,437 | 0,253 × 0,2415 × 0,4239 | 0 | 0 | — | — |
| pipe / Silla de batería DW 5000 | nominal | sin músico | 0,47 × 0,47 × 0,61 | 0,4418 × 0,4418 × 0,6057 | 4,3 | 0 | — | — |
| pipe / Silla de batería DW 5000 | compacto | sin músico | 0,376 × 0,376 × 0,488 | 0,3534 × 0,3534 × 0,4845 | 3,5 | 0 | — | — |
| pipe / Silla de batería DW 5000 | ancho y alto | sin músico | 0,5875 × 0,3525 × 0,7015 | 0,5523 × 0,3314 × 0,6965 | 5 | 0 | — | — |
| pipe / Alfombra antideslizante de 2 × 2 m | nominal | sin músico | 2 × 2 × 0,03 | 2 × 2 × 0,0138 | 0 | 0 | — | — |
| pipe / Alfombra antideslizante de 2 × 2 m | compacto | sin músico | 1,6 × 1,6 × 0,03 | 1,6 × 1,6 × 0,0138 | 0 | 0 | — | — |
| pipe / Alfombra antideslizante de 2 × 2 m | ancho y alto | sin músico | 2,5 × 1,5 × 0,0345 | 2,5 × 1,5 × 0,0159 | 0 | 0 | — | — |
| pipe / Sabian AAX Ride 20″ | nominal | sin músico · soporte 1,25 m | 0,508 × 0,658 × 0,03 | 0,508 × 0,5944 × 1,28 | 0 | 0 | — | alto +4.166,7 % |
| pipe / Sabian AAX Ride 20″ | compacto | sin músico · soporte 1,25 m | 0,4064 × 0,5264 × 0,03 | 0,4064 × 0,4793 × 1,28 | 0 | 0 | — | alto +4.166,7 % |
| pipe / Sabian AAX Ride 20″ | ancho y alto | sin músico · soporte 1,25 m | 0,635 × 0,4935 × 0,0345 | 0,635 × 0,4505 × 1,2845 | 0 | 0 | — | alto +3.623,2 % |
| pipe / Sabian AAX Crash 18″ | nominal | sin músico · soporte 1,25 m | 0,46 × 0,61 × 0,03 | 0,4572 × 0,5455 × 1,28 | 0 | 0 | — | alto +4.166,7 % |
| pipe / Sabian AAX Crash 18″ | compacto | sin músico · soporte 1,25 m | 0,368 × 0,488 × 0,03 | 0,3658 × 0,4402 × 1,28 | 0 | 0 | — | alto +4.166,7 % |
| pipe / Sabian AAX Crash 18″ | ancho y alto | sin músico · soporte 1,25 m | 0,575 × 0,4575 × 0,0345 | 0,5715 × 0,4139 × 1,2845 | 0 | 0 | — | alto +3.623,2 % |
| pipe / Sabian AAX Crash 16″ | nominal | sin músico · soporte 1,25 m | 0,46 × 0,61 × 0,03 | 0,4064 × 0,5201 × 1,28 | 0 | 0 | — | alto +4.166,7 % |
| pipe / Sabian AAX Crash 16″ | compacto | sin músico · soporte 1,25 m | 0,368 × 0,488 × 0,03 | 0,3251 × 0,4199 × 1,28 | 0 | 0 | — | alto +4.166,7 % |
| pipe / Sabian AAX Crash 16″ | ancho y alto | sin músico · soporte 1,25 m | 0,575 × 0,4575 × 0,0345 | 0,508 × 0,3948 × 1,2845 | 0 | 0 | — | alto +3.623,2 % |
| pipe / Sabian AAX Hi-hats 14″ | nominal | sin músico · soporte 0,95 m | 0,46 × 0,46 × 0,03 | 0,3626 × 0,4162 × 0,98 | 0 | 0 | — | alto +3.166,7 % |
| pipe / Sabian AAX Hi-hats 14″ | compacto | sin músico · soporte 0,95 m | 0,368 × 0,368 × 0,03 | 0,2977 × 0,3367 × 0,98 | 0 | 0 | — | alto +3.166,7 % |
| pipe / Sabian AAX Hi-hats 14″ | ancho y alto | sin músico · soporte 0,95 m | 0,575 × 0,345 × 0,0345 | 0,4445 × 0,3169 × 0,9845 | 0 | 0 | — | alto +2.753,6 % |
| pipe / Sabian AAX China 18″ | nominal | sin músico · soporte 1,25 m | 0,46 × 0,61 × 0,03 | 0,4572 × 0,5455 × 1,28 | 0 | 0 | — | alto +4.166,7 % |
| pipe / Sabian AAX China 18″ | compacto | sin músico · soporte 1,25 m | 0,368 × 0,488 × 0,03 | 0,3658 × 0,4402 × 1,28 | 0 | 0 | — | alto +4.166,7 % |
| pipe / Sabian AAX China 18″ | ancho y alto | sin músico · soporte 1,25 m | 0,575 × 0,4575 × 0,0345 | 0,5715 × 0,4139 × 1,2845 | 0 | 0 | — | alto +3.623,2 % |
| pipe / Sabian AAX Splash 10″ | nominal | sin músico · soporte 1,25 m | 0,46 × 0,61 × 0,03 | 0,3626 × 0,4472 × 1,28 | 0 | 0 | — | alto +4.166,7 % |
| pipe / Sabian AAX Splash 10″ | compacto | sin músico · soporte 1,25 m | 0,368 × 0,488 × 0,03 | 0,2977 × 0,3654 × 1,28 | 0 | 0 | — | alto +4.166,7 % |
| pipe / Sabian AAX Splash 10″ | ancho y alto | sin músico · soporte 1,25 m | 0,575 × 0,4575 × 0,0345 | 0,4437 × 0,3449 × 1,2845 | 0 | 0 | — | alto +3.623,2 % |
| pipe / Cabezote Ampeg SVT-4 PRO | nominal | sin músico | 0,483 × 0,394 × 0,142 | 0,483 × 0,4066 × 0,142 | 0 | 0 | — | — |
| pipe / Cabezote Ampeg SVT-4 PRO | compacto | sin músico | 0,3864 × 0,3152 × 0,1136 | 0,3864 × 0,3253 × 0,1136 | 0 | 0 | — | — |
| pipe / Cabezote Ampeg SVT-4 PRO | ancho y alto | sin músico | 0,6038 × 0,2955 × 0,1633 | 0,6037 × 0,305 × 0,1633 | 0 | 0 | — | — |
| pipe / Cabina Ampeg 8×10 | nominal | sin músico | 0,66 × 0,407 × 1,219 | 0,66 × 0,416 × 1,219 | 0 | 0 | — | — |
| pipe / Cabina Ampeg 8×10 | compacto | sin músico | 0,528 × 0,3256 × 0,9752 | 0,528 × 0,3328 × 0,9752 | 0 | 0 | — | — |
| pipe / Cabina Ampeg 8×10 | ancho y alto | sin músico | 0,825 × 0,3052 × 1,4019 | 0,825 × 0,312 × 1,4019 | 0 | 0 | — | — |
| pipe / Yamaha MONTAGE 8 | nominal | sin músico · soporte 0,84 m | 1,45 × 0,56 × 0,17 | 1,45 × 0,56 × 1,01 | 0 | 0 | — | alto +494,1 % |
| pipe / Yamaha MONTAGE 8 | compacto | sin músico · soporte 0,84 m | 1,16 × 0,448 × 0,136 | 1,16 × 0,448 × 0,976 | 0 | 0 | — | alto +617,6 % |
| pipe / Yamaha MONTAGE 8 | ancho y alto | sin músico · soporte 0,84 m | 1,8125 × 0,42 × 0,1955 | 1,8125 × 0,42 × 1,0355 | 0 | 0 | — | alto +429,7 % |
| pipe / Yamaha MONTAGE 8 | nominal | pie · soporte 0,84 m | 1,45 × 0,56 × 0,17 | 1,45 × 1,0202 × 1,75 | 0 | 0 | 2,43 | fondo +82,2 %, alto +929,4 % |
| pipe / Yamaha MONTAGE 8 | compacto | pie · soporte 0,84 m | 1,16 × 0,448 × 0,136 | 1,16 × 0,906 × 1,75 | 0 | 0 | 2,43 | fondo +102,2 %, alto +1.186,8 % |
| pipe / Yamaha MONTAGE 8 | ancho y alto | pie · soporte 0,84 m | 1,8125 × 0,42 × 0,1955 | 1,8125 × 0,8774 × 1,75 | 0 | 0 | 2,43 | fondo +108,9 %, alto +795,1 % |
| pipe / Pedal sustain | nominal | sin músico | 0,095 × 0,22 × 0,055 | 0,095 × 0,22 × 0,0457 | 0 | 0 | — | — |
| pipe / Pedal sustain | compacto | sin músico | 0,076 × 0,176 × 0,044 | 0,076 × 0,176 × 0,0365 | 0 | 0 | — | — |
| pipe / Pedal sustain | ancho y alto | sin músico | 0,1188 × 0,165 × 0,0633 | 0,1188 × 0,165 × 0,0525 | 0 | 0 | — | — |
| pipe / Soporte doble en X para teclado | nominal | sin músico | 1,04 × 0,56 × 0,94 | 0,9284 × 0,5152 × 0,9287 | 5,7 | 0 | — | — |
| pipe / Soporte doble en X para teclado | compacto | sin músico | 0,832 × 0,448 × 0,752 | 0,7427 × 0,4122 × 0,7429 | 4,5 | 0 | — | — |
| pipe / Soporte doble en X para teclado | ancho y alto | sin músico | 1,3 × 0,42 × 1,081 | 1,1605 × 0,3864 × 1,068 | 6,5 | 0 | — | — |
| pipe / Soporte para guitarra | nominal | sin músico | 0,44 × 0,46 × 0,64 | 0,3965 × 0,3261 × 0,6035 | 4,5 | 0 | — | — |
| pipe / Soporte para guitarra | compacto | sin músico | 0,352 × 0,368 × 0,512 | 0,3172 × 0,2609 × 0,4828 | 3,6 | 0 | — | — |
| pipe / Soporte para guitarra | ancho y alto | sin músico | 0,55 × 0,345 × 0,736 | 0,4956 × 0,2446 × 0,694 | 5,2 | 0 | — | — |
| pipe / Mesa de percusión LP | nominal | sin músico | 0,66 × 0,49 × 0,92 | 0,66 × 0,49 × 0,9135 | 6,5 | 0 | — | — |
| pipe / Mesa de percusión LP | compacto | sin músico | 0,528 × 0,392 × 0,736 | 0,528 × 0,392 × 0,7308 | 5,2 | 0 | — | — |
| pipe / Mesa de percusión LP | ancho y alto | sin músico | 0,825 × 0,3675 × 1,058 | 0,825 × 0,3675 × 1,0505 | 7,5 | 0 | — | — |
| pipe / Atril para partituras | nominal | sin músico | 0,52 × 0,48 × 1,35 | 0,4992 × 0,3402 × 1,3404 | 9,6 | 0 | — | — |
| pipe / Atril para partituras | compacto | sin músico | 0,416 × 0,384 × 1,08 | 0,3994 × 0,2722 × 1,0723 | 7,7 | 0 | — | — |
| pipe / Atril para partituras | ancho y alto | sin músico | 0,65 × 0,36 × 1,5525 | 0,624 × 0,2552 × 1,5415 | 11 | 0 | — | — |
| folclor / Cajón peruano | nominal | sin músico | 0,32 × 0,32 × 0,49 | 0,32 × 0,3235 × 0,49 | 0 | 0 | — | — |
| folclor / Cajón peruano | compacto | sin músico | 0,256 × 0,256 × 0,392 | 0,256 × 0,2588 × 0,392 | 0 | 0 | — | — |
| folclor / Cajón peruano | ancho y alto | sin músico | 0,4 × 0,24 × 0,5635 | 0,4 × 0,2426 × 0,5635 | 0 | 0 | — | — |
| folclor / Tambor alegre | nominal | sin músico | 0,33 × 0,33 × 0,74 | 0,3168 × 0,3168 × 0,7252 | 14,8 | 0 | — | — |
| folclor / Tambor alegre | compacto | sin músico | 0,264 × 0,264 × 0,592 | 0,2534 × 0,2534 × 0,5802 | 11,8 | 0 | — | — |
| folclor / Tambor alegre | ancho y alto | sin músico | 0,4125 × 0,2475 × 0,851 | 0,396 × 0,2376 × 0,834 | 17 | 0 | — | — |
| folclor / Caja vallenata | nominal | sin músico | 0,36 × 0,36 × 0,43 | 0,3564 × 0,3564 × 0,4162 | 12,9 | 0 | — | — |
| folclor / Caja vallenata | compacto | sin músico | 0,288 × 0,288 × 0,344 | 0,2851 × 0,2851 × 0,333 | 10,3 | 0 | — | — |
| folclor / Caja vallenata | ancho y alto | sin músico | 0,45 × 0,27 × 0,4945 | 0,4455 × 0,2673 × 0,4787 | 14,8 | 0 | — | — |
| folclor / Set de toys | nominal | sin músico | 0,42 × 0,28 × 0,17 | 0,3465 × 0,2184 × 0,1488 | 3,4 | 0 | — | — |
| folclor / Set de toys | compacto | sin músico | 0,336 × 0,224 × 0,136 | 0,2772 × 0,1747 × 0,119 | 2,7 | 0 | — | — |
| folclor / Set de toys | ancho y alto | sin músico | 0,525 × 0,21 × 0,1955 | 0,4331 × 0,1638 × 0,1711 | 3,9 | 0 | — | — |
| folclor / Mesa de percusión | nominal | sin músico | 0,66 × 0,49 × 0,92 | 0,66 × 0,49 × 0,9135 | 6,5 | 0 | — | — |
| folclor / Mesa de percusión | compacto | sin músico | 0,528 × 0,392 × 0,736 | 0,528 × 0,392 × 0,7308 | 5,2 | 0 | — | — |
| folclor / Mesa de percusión | ancho y alto | sin músico | 0,825 × 0,3675 × 1,058 | 0,825 × 0,3675 × 1,0505 | 7,5 | 0 | — | — |
| folclor / Soporte de platillo con jirafa | nominal | sin músico | 0,55 × 0,52 × 1,35 | 0,4956 × 0,4414 × 1,3473 | 9,6 | 0 | — | — |
| folclor / Soporte de platillo con jirafa | compacto | sin músico | 0,44 × 0,416 × 1,08 | 0,3965 × 0,3531 × 1,0779 | 7,7 | 0 | — | — |
| folclor / Soporte de platillo con jirafa | ancho y alto | sin músico | 0,6875 × 0,39 × 1,5525 | 0,6196 × 0,331 × 1,5494 | 11 | 0 | — | — |
| folclor / Pedal de bombo | nominal | sin músico | 0,22 × 0,35 × 0,38 | 0,2024 × 0,322 × 0,3686 | 0 | 0 | — | — |
| folclor / Pedal de bombo | compacto | sin músico | 0,176 × 0,28 × 0,304 | 0,1619 × 0,2576 × 0,2949 | 0 | 0 | — | — |
| folclor / Pedal de bombo | ancho y alto | sin músico | 0,275 × 0,2625 × 0,437 | 0,253 × 0,2415 × 0,4239 | 0 | 0 | — | — |
| folclor / Soporte de redoblante | nominal | sin músico | 0,43 × 0,49 × 0,61 | 0,3875 × 0,3473 × 0,6137 | 4,3 | 0 | — | — |
| folclor / Soporte de redoblante | compacto | sin músico | 0,344 × 0,392 × 0,488 | 0,31 × 0,2779 × 0,491 | 3,5 | 0 | — | — |
| folclor / Soporte de redoblante | ancho y alto | sin músico | 0,5375 × 0,3675 × 0,7015 | 0,4844 × 0,2605 × 0,7058 | 5 | 0 | — | — |
| samuel / Congas LP Classic con parche sintético | nominal | sin músico | 0,88 × 0,48 × 1,1 | 0,8196 × 0,3936 × 1,0989 | 0 | 0 | — | — |
| samuel / Congas LP Classic con parche sintético | compacto | sin músico | 0,704 × 0,384 × 0,88 | 0,6557 × 0,3149 × 0,8791 | 0 | 0 | — | — |
| samuel / Congas LP Classic con parche sintético | ancho y alto | sin músico | 1,1 × 0,36 × 1,265 | 1,0245 × 0,2952 × 1,2637 | 0 | 0 | — | — |
| samuel / Congas LP Classic con parche sintético | nominal | pie | 0,88 × 0,48 × 1,1 | 0,8196 × 0,8026 × 1,75 | 0 | 0 | 2,43 | fondo +67,2 %, alto +59,1 % |
| samuel / Congas LP Classic con parche sintético | compacto | pie | 0,704 × 0,384 × 0,88 | 0,6557 × 0,7239 × 1,75 | 0 | 0 | 2,43 | fondo +88,5 %, alto +98,9 % |
| samuel / Congas LP Classic con parche sintético | ancho y alto | pie | 1,1 × 0,36 × 1,265 | 1,0245 × 0,7042 × 1,75 | 0 | 0 | 2,43 | fondo +95,6 %, alto +38,3 % |
| samuel / Congas LP Classic con parche sintético | nominal | sentado | 0,88 × 0,48 × 1,1 | 0,8196 × 1,0419 × 1,36 | 0 | 0 | 2,43 | fondo +117,1 %, alto +23,6 % |
| samuel / Congas LP Classic con parche sintético | compacto | sentado | 0,704 × 0,384 × 0,88 | 0,6557 × 0,9632 × 1,36 | 0 | 0 | 2,43 | fondo +150,8 %, alto +54,5 % |
| samuel / Congas LP Classic con parche sintético | ancho y alto | sentado | 1,1 × 0,36 × 1,265 | 1,0245 × 0,9435 × 1,36 | 0 | 0 | 2,43 | fondo +162,1 % |
| samuel / Timbales LP Tito Puente | nominal | sin músico | 1,16 × 0,63 × 1,43 | 1,0658 × 0,4931 × 1,4027 | 10,2 | 0 | — | — |
| samuel / Timbales LP Tito Puente | compacto | sin músico | 0,928 × 0,504 × 1,144 | 0,8526 × 0,3945 × 1,1221 | 8,1 | 0 | — | — |
| samuel / Timbales LP Tito Puente | ancho y alto | sin músico | 1,45 × 0,4725 × 1,6445 | 1,3323 × 0,3698 × 1,6131 | 11,7 | 0 | — | — |
| samuel / Bombo con base alta | nominal | sin músico · soporte 0,48 m | 0,6 × 0,5 × 0,56 | 0,6 × 0,506 × 1,04 | 0 | 0 | — | alto +85,7 % |
| samuel / Bombo con base alta | compacto | sin músico · soporte 0,48 m | 0,48 × 0,4 × 0,448 | 0,48 × 0,406 × 0,928 | 0 | 0 | — | alto +107,1 % |
| samuel / Bombo con base alta | ancho y alto | sin músico · soporte 0,48 m | 0,75 × 0,375 × 0,644 | 0,75 × 0,381 × 1,124 | 0 | 0 | — | alto +74,5 % |
| samuel / Redoblante con base alta | nominal | sin músico · soporte 0,9 m | 0,46 × 0,46 × 0,14 | 0,469 × 0,469 × 1,04 | 0 | 0 | — | alto +642,9 % |
| samuel / Redoblante con base alta | compacto | sin músico · soporte 0,9 m | 0,368 × 0,368 × 0,112 | 0,377 × 0,377 × 1,012 | 0 | 0 | — | alto +803,6 % |
| samuel / Redoblante con base alta | ancho y alto | sin músico · soporte 0,9 m | 0,575 × 0,345 × 0,161 | 0,521 × 0,354 × 1,061 | 0 | 0 | — | alto +559 % |
| country / Batería DW Design Series | nominal | sin músico | 1,3 × 1,16 × 0,8686 | 1,2447 × 0,8786 × 0,8686 | 0 | 0 | — | — |
| country / Batería DW Design Series | compacto | sin músico | 1,04 × 0,928 × 0,6949 | 0,9958 × 0,7029 × 0,6949 | 0 | 0 | — | — |
| country / Batería DW Design Series | ancho y alto | sin músico | 1,625 × 0,87 × 0,9989 | 1,5559 × 0,6589 × 0,9989 | 0 | 0 | — | — |
| country / Batería DW Design Series | nominal | sentado | 1,3 × 1,16 × 0,8686 | 1,2447 × 1,4669 × 1,36 | 0 | 0 | 2,43 | fondo +26,5 %, alto +56,6 % |
| country / Batería DW Design Series | compacto | sentado | 1,04 × 0,928 × 0,6949 | 0,9958 × 1,2912 × 1,36 | 0 | 0 | 2,43 | fondo +39,1 %, alto +95,7 % |
| country / Batería DW Design Series | ancho y alto | sentado | 1,625 × 0,87 × 0,9989 | 1,5559 × 1,2473 × 1,36 | 0 | 0 | 2,43 | fondo +43,4 %, alto +36,2 % |
| country / Bombo DW Design 22 × 18″ | nominal | sin músico | 0,5588 × 0,4572 × 0,5588 | 0,5588 × 0,4632 × 0,5588 | 0 | 0 | — | — |
| country / Bombo DW Design 22 × 18″ | compacto | sin músico | 0,447 × 0,3658 × 0,447 | 0,4508 × 0,3718 × 0,447 | 0 | 0 | — | — |
| country / Bombo DW Design 22 × 18″ | ancho y alto | sin músico | 0,6985 × 0,3429 × 0,6426 | 0,6985 × 0,3489 × 0,6426 | 0 | 0 | — | — |
| country / Tom DW Design 10″ | nominal | sin músico | 0,254 × 0,254 × 0,2032 | 0,263 × 0,263 × 0,2032 | 0 | 0 | — | — |
| country / Tom DW Design 10″ | compacto | sin músico | 0,2032 × 0,2032 × 0,1626 | 0,2122 × 0,2122 × 0,1626 | 0 | 0 | — | — |
| country / Tom DW Design 10″ | ancho y alto | sin músico | 0,3175 × 0,1905 × 0,2337 | 0,1995 × 0,1995 × 0,2337 | 0 | 0 | — | — |
| country / Tom DW Design 12″ | nominal | sin músico | 0,3048 × 0,3048 × 0,2286 | 0,3138 × 0,3138 × 0,2286 | 0 | 0 | — | — |
| country / Tom DW Design 12″ | compacto | sin músico | 0,2438 × 0,2438 × 0,1829 | 0,2528 × 0,2528 × 0,1829 | 0 | 0 | — | — |
| country / Tom DW Design 12″ | ancho y alto | sin músico | 0,381 × 0,2286 × 0,2629 | 0,2376 × 0,2376 × 0,2629 | 0 | 0 | — | — |
| country / Floor tom DW Design 16″ | nominal | sin músico · soporte 0,27 m | 0,46 × 0,46 × 0,3556 | 0,4154 × 0,4417 × 0,6078 | 17,8 | 0 | — | alto +70,9 % |
| country / Floor tom DW Design 16″ | compacto | sin músico · soporte 0,27 m | 0,368 × 0,368 × 0,2845 | 0,3341 × 0,356 × 0,5364 | 18 | 0 | — | alto +88,6 % |
| country / Floor tom DW Design 16″ | ancho y alto | sin músico · soporte 0,27 m | 0,575 × 0,345 × 0,4089 | 0,3138 × 0,3345 × 0,6608 | 18,1 | 0 | — | alto +61,6 % |
| country / Redoblante DW Design 14 × 5,5″ | nominal | sin músico · soporte 0,58 m | 0,46 × 0,46 × 0,1397 | 0,4244 × 0,4037 × 0,7197 | 0 | 0 | — | alto +415,2 % |
| country / Redoblante DW Design 14 × 5,5″ | compacto | sin músico · soporte 0,58 m | 0,368 × 0,368 × 0,1118 | 0,3471 × 0,3277 × 0,6918 | 0 | 0 | — | alto +519 % |
| country / Redoblante DW Design 14 × 5,5″ | ancho y alto | sin músico · soporte 0,58 m | 0,575 × 0,345 × 0,1607 | 0,521 × 0,3087 × 0,7407 | 0 | 0 | — | alto +361 % |
| country / Timbal hi LP | nominal | sin músico | 0,42 × 0,42 × 1,1 | 0,4116 × 0,4116 × 1,0922 | 7,8 | 0 | — | — |
| country / Timbal hi LP | compacto | sin músico | 0,336 × 0,336 × 0,88 | 0,3293 × 0,3293 × 0,8737 | 6,3 | 0 | — | — |
| country / Timbal hi LP | ancho y alto | sin músico | 0,525 × 0,315 × 1,265 | 0,5145 × 0,3087 × 1,256 | 9 | 0 | — | — |
| country / Soporte de redoblante | nominal | sin músico | 0,43 × 0,49 × 0,61 | 0,3875 × 0,3473 × 0,6137 | 4,3 | 0 | — | — |
| country / Soporte de redoblante | compacto | sin músico | 0,344 × 0,392 × 0,488 | 0,31 × 0,2779 × 0,491 | 3,5 | 0 | — | — |
| country / Soporte de redoblante | ancho y alto | sin músico | 0,5375 × 0,3675 × 0,7015 | 0,4844 × 0,2605 × 0,7058 | 5 | 0 | — | — |
| country / Soporte de hi-hat | nominal | sin músico | 0,45 × 0,45 × 0,9 | 0,4055 × 0,397 × 0,792 | 0 | 0 | — | — |
| country / Soporte de hi-hat | compacto | sin músico | 0,36 × 0,36 × 0,72 | 0,3244 × 0,3176 × 0,6336 | 0 | 0 | — | — |
| country / Soporte de hi-hat | ancho y alto | sin músico | 0,5625 × 0,3375 × 1,035 | 0,5069 × 0,2978 × 0,9108 | 0 | 0 | — | — |
| country / Pedal de bombo | nominal | sin músico | 0,22 × 0,35 × 0,38 | 0,2024 × 0,322 × 0,3686 | 0 | 0 | — | — |
| country / Pedal de bombo | compacto | sin músico | 0,176 × 0,28 × 0,304 | 0,1619 × 0,2576 × 0,2949 | 0 | 0 | — | — |
| country / Pedal de bombo | ancho y alto | sin músico | 0,275 × 0,2625 × 0,437 | 0,253 × 0,2415 × 0,4239 | 0 | 0 | — | — |
| country / Soporte boom para platillos | nominal | sin músico | 0,55 × 0,52 × 1,35 | 0,4956 × 0,4414 × 1,3473 | 9,6 | 0 | — | — |
| country / Soporte boom para platillos | compacto | sin músico | 0,44 × 0,416 × 1,08 | 0,3965 × 0,3531 × 1,0779 | 7,7 | 0 | — | — |
| country / Soporte boom para platillos | ancho y alto | sin músico | 0,6875 × 0,39 × 1,5525 | 0,6196 × 0,331 × 1,5494 | 11 | 0 | — | — |
| country / Silla de batería | nominal | sin músico | 0,47 × 0,47 × 0,61 | 0,4418 × 0,4418 × 0,6057 | 4,3 | 0 | — | — |
| country / Silla de batería | compacto | sin músico | 0,376 × 0,376 × 0,488 | 0,3534 × 0,3534 × 0,4845 | 3,5 | 0 | — | — |
| country / Silla de batería | ancho y alto | sin músico | 0,5875 × 0,3525 × 0,7015 | 0,5523 × 0,3314 × 0,6965 | 5 | 0 | — | — |
| country / Alfombra negra de batería | nominal | sin músico | 2 × 2 × 0,03 | 2 × 2 × 0,0138 | 0 | 0 | — | — |
| country / Alfombra negra de batería | compacto | sin músico | 1,6 × 1,6 × 0,03 | 1,6 × 1,6 × 0,0138 | 0 | 0 | — | — |
| country / Alfombra negra de batería | ancho y alto | sin músico | 2,5 × 1,5 × 0,0345 | 2,5 × 1,5 × 0,0159 | 0 | 0 | — | — |
| country / Set de platillos Sabian B8 | nominal | sin músico | 0,5 × 0,5 × 1,3 | 0,46 × 0,46 × 1,2596 | 9,2 | 0 | — | — |
| country / Set de platillos Sabian B8 | compacto | sin músico | 0,4 × 0,4 × 1,04 | 0,368 × 0,368 × 1,0077 | 7,4 | 0 | — | — |
| country / Set de platillos Sabian B8 | ancho y alto | sin músico | 0,625 × 0,375 × 1,495 | 0,575 × 0,345 × 1,4485 | 10,6 | 0 | — | — |
| country / Congas LP Classic 11¾″ y 12½″ | nominal | sin músico · soporte 0,2 m | 0,82 × 0,6 × 0,762 | 0,7547 × 0,5104 × 0,962 | 0 | 0 | — | alto +26,2 % |
| country / Congas LP Classic 11¾″ y 12½″ | compacto | sin músico · soporte 0,2 m | 0,656 × 0,48 × 0,6096 | 0,6055 × 0,4124 × 0,8096 | 0 | 0 | — | alto +32,8 % |
| country / Congas LP Classic 11¾″ y 12½″ | ancho y alto | sin músico · soporte 0,2 m | 1,025 × 0,45 × 0,8763 | 0,9411 × 0,389 × 1,0763 | 0 | 0 | — | alto +22,8 % |
| country / Congas LP Classic 11¾″ y 12½″ | nominal | pie · soporte 0,2 m | 0,82 × 0,6 × 0,762 | 0,7547 × 0,9194 × 1,75 | 0 | 0 | 2,43 | fondo +53,2 %, alto +129,7 % |
| country / Congas LP Classic 11¾″ y 12½″ | compacto | pie · soporte 0,2 m | 0,656 × 0,48 × 0,6096 | 0,6056 × 0,8214 × 1,75 | 0 | 0 | 2,43 | fondo +71,1 %, alto +187,1 % |
| country / Congas LP Classic 11¾″ y 12½″ | ancho y alto | pie · soporte 0,2 m | 1,025 × 0,45 × 0,8763 | 0,9411 × 0,798 × 1,75 | 0 | 0 | 2,43 | fondo +77,3 %, alto +99,7 % |
| country / Congas LP Classic 11¾″ y 12½″ | nominal | sentado · soporte 0,2 m | 0,82 × 0,6 × 0,762 | 0,7547 × 1,1587 × 1,36 | 0 | 0 | 2,43 | fondo +93,1 %, alto +78,5 % |
| country / Congas LP Classic 11¾″ y 12½″ | compacto | sentado · soporte 0,2 m | 0,656 × 0,48 × 0,6096 | 0,6066 × 1,0607 × 1,36 | 0 | 0 | 2,43 | fondo +121 %, alto +123,1 % |
| country / Congas LP Classic 11¾″ y 12½″ | ancho y alto | sentado · soporte 0,2 m | 1,025 × 0,45 × 0,8763 | 0,9411 × 1,0373 × 1,36 | 0 | 0 | 2,43 | fondo +130,5 %, alto +55,2 % |
| country / Soporte para congas LP290B | nominal | sin músico | 0,76 × 0,57 × 0,86 | 0,6849 × 0,4224 × 0,8424 | 6,1 | 0 | — | — |
| country / Soporte para congas LP290B | compacto | sin músico | 0,608 × 0,456 × 0,688 | 0,5479 × 0,3379 × 0,6739 | 4,9 | 0 | — | — |
| country / Soporte para congas LP290B | ancho y alto | sin músico | 0,95 × 0,4275 × 0,989 | 0,8561 × 0,3168 × 0,9687 | 7 | 0 | — | — |
| country / Amplificador Fender Hot Rod DeVille | nominal | sin músico | 0,64 × 0,28 × 0,55 | 0,64 × 0,2862 × 0,55 | 0 | 0 | — | — |
| country / Amplificador Fender Hot Rod DeVille | compacto | sin músico | 0,512 × 0,224 × 0,44 | 0,512 × 0,2289 × 0,44 | 0 | 0 | — | — |
| country / Amplificador Fender Hot Rod DeVille | ancho y alto | sin músico | 0,8 × 0,21 × 0,6325 | 0,8 × 0,2146 × 0,6325 | 0 | 0 | — | — |
| country / Soporte para guitarra | nominal | sin músico | 0,44 × 0,46 × 0,64 | 0,3965 × 0,3261 × 0,6035 | 4,5 | 0 | — | — |
| country / Soporte para guitarra | compacto | sin músico | 0,352 × 0,368 × 0,512 | 0,3172 × 0,2609 × 0,4828 | 3,6 | 0 | — | — |
| country / Soporte para guitarra | ancho y alto | sin músico | 0,55 × 0,345 × 0,736 | 0,4956 × 0,2446 × 0,694 | 5,2 | 0 | — | — |
