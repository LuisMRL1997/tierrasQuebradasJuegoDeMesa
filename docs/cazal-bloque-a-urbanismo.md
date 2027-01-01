# Cazal — Bloque A: urbanismo y límites

## Un distrito de una ciudad mayor

«El niño desaparecido» transcurre en Cazal. El mapa Calles de Cazal muestra solo el primer distrito semiabierto; la escuela pertenece a un barrio posterior. El puente caído y el accidente son cortes locales en la avenida, no límites de la ciudad. La oficina, la guarida, las alcantarillas y el almacén conservan sus accesos y papeles narrativos.

- La avenida mantiene el mismo asfalto y ambas aceras de extremo a extremo. Los bordillos, pasos peatonales y sumideros marcan su continuidad; la calle transversal y el pasaje de las flechas tienen un pavimento propio.
- Las fachadas orientan sus accesos hacia la calle, con tonos diferenciados para el mercado del norte, la hilera fabril central y el tejido sur. En el callejón central, tuberías, rejas, ropa tendida y charcos refuerzan la estrechez sin ocupar el paso.
- Las señales, vallas y escombros hacen legibles los dos cortes. No se alteran sus colisionadores ni las rutas laterales. El perímetro combina tapias bajas, verja y cierres provisionales; la boca de las flechas queda abierta visualmente.
- El fondo exterior es decorativo: comparte geometría y material, agrupa instancias en sectores para el descarte por cámara y libera sus recursos con la escena. No añade terreno navegable, colisionadores, actores ni conocimiento al minimapa.

No se amplió la superficie transitable: los 64 × 56 actuales admiten las rutas y puntos de referencia sin diluir el contenido. No se añaden interiores, misiones, secretos, población, encuentros visibles ni niebla cartográfica en este bloque.

## Conectar barrios sin cargar la ciudad entera

Los barrios e interiores son mapas independientes del registro de escenarios. Las transiciones ordinarias declaran destino y punto de llegada; cada cliente carga el mapa que visita. El paso reservado conserva la clave `cazal-streets/salida-region` y el requisito cooperativo de reunir al grupo. Hoy esa transición especial muestra un aviso y registra el progreso; cuando exista el siguiente barrio, se deberá enlazar su punto de llegada a ese flujo de grupo, no solo añadir un destino al JSON. Se mantienen las claves de mapas, misiones, encuentros, interacciones y banderas de guardado; solitario y cooperativo usan las mismas definiciones. El fondo representa la continuidad urbana sin cargar mapas futuros.

## Comparación visual y coste de renderizado

Capturas de desarrollo en Chromium 161 con SwiftShader, ambiente completo y cámaras, zoom y dimensiones CSS idénticos por par. Base: `4b93a0f` (`origin/develop`). Se leyó `WebGLRenderer.info` tras dibujar cada toma; geometrías y texturas son recursos residentes en ese momento, no totales de la campaña.

| Toma | Llamadas antes → después | Triángulos antes → después | Geometrías antes → después | Texturas antes → después |
| --- | ---: | ---: | ---: | ---: |
| Avenida 1440 × 900 | 843 → 867 | 616 568 → 615 366 | 501 → 503 | 52 → 52 |
| Accidente 1440 × 900 | 803 → 822 | 606 582 → 609 592 | 518 → 520 | 52 → 52 |
| Callejón 1440 × 900 | 822 → 846 | 611 466 → 609 952 | 541 → 543 | 53 → 53 |
| Perímetro 1440 × 900 | 706 → 725 | 577 926 → 584 642 | 554 → 558 | 53 → 53 |
| Vista amplia 1440 × 900 | 840 → 869 | 631 230 → 628 964 | 608 → 610 | 53 → 53 |
| Avenida táctil 390 × 844 | 761 → 780 | 600 796 → 597 844 | 483 → 485 | 52 → 52 |

El máximo medido fue de +29 llamadas y +1,2 % de triángulos; no se añadieron texturas. El selector de resolución adaptativa eligió una resolución interna distinta en el perfil móvil (273 × 280 antes, 195 × 200 después). Los contadores describen la carga geométrica, no permiten concluir que haya mejorado o empeorado la tasa de fotogramas en un teléfono. No hubo prueba en un dispositivo físico.
