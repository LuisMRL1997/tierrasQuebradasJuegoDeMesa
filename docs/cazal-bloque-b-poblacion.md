# Cazal — Bloque B: población humana y encuentros visibles

Cazal es una metrópolis. Calles de Cazal es solo el distrito inicial de «El niño desaparecido». El puente y el accidente son cortes locales; el próximo barrio y la escuela mantienen su papel futuro. No se amplió la superficie transitable: los puestos, los cortes de tráfico y los accesos actuales tienen espacio para estas escenas sin trasladar ningún punto de juego.

## Población y actividad

Las poblaciones urbanas son principalmente humanas. Hadas, duendes, hombres rata y criaturas similares son fauna, criaturas mágicas o unidades invocadas, no pueblos que ejercen profesiones humanas. El cambio en el mapa solo sustituye el campo visual `preset` de los civiles: no cambia nombres visibles, claves, servicios, mercancías, diálogos, colisiones ni misiones. Las criaturas siguen en sus catálogos.

El mercado conserva sus comerciantes y suma compradores; el accidente y el puente tienen policías con uniforme azul, gorra e insignia, y vecinos que miran. Se ven trabajadores junto al sector fabril y figuras discretas en el sur. El carrito, la bicicleta, la mochila, las cajas abiertas, los restos del basurero y las mudas junto a la entrada de las alcantarillas son decorado. Se agrupan por sector con la geometría y los materiales de la calle: no tienen IA, marcador, colisión ni actualización por fotograma. No se añaden misiones ni sistemas de secretos.

El terreno exterior decorativo continúa por debajo del horizonte visible a zoom amplio sin ampliar el mapa físico. Se conserva el ajuste de altura de los edificios cercanos del PR #115, las aceras y las salidas previstas. El fondo nuevo no requiere cargar sectores vecinos.

## Encuentros y transición

La presentación consulta la interacción de cada zona y resuelve el encuentro con `findEncounter`. Los encuentros escalables usan la composición del motor y el mismo proyector de modelos que el combate; la representación se limita a tres figuras (incluidos ratas y serpientes, independientemente del tamaño real del enjambre). Las escenas de capítulo con combatientes sorteados muestran una silueta indicativa con su nombre, no ejecutan el sorteo del motor y no fingen conocer su equipo o número definitivos.

Los GLB se comparten mediante la caché del explorador; cada figura mantiene una pose fija sin sombras dinámicas. Los grupos se cargan cerca del encuadre, se ocultan al alejarse y se liberan al salir del mapa. Los modelos sustituyen el marcador flotante, pero el punto de interacción conserva su posición y radio. Los ocultos se muestran solo al descubrirse; el cocodrilo, parcialmente hundido, sigue siendo opcional. La visibilidad responde a la misma regla de descubrimiento y victoria que la interacción original. No hay una bandera ni una tirada adicional. La figura no desaparece mientras se prepara el combate; el tablero de combate la reemplaza al cubrirse el explorador, y el estado final decide qué reaparece al volver.

Las frases y los sonidos de ratas, serpientes y cocodrilo proceden de una tabla declarativa por definición de encuentro. La línea breve se muestra sin botón ni espera adicional al detectar un combate nuevo. En cooperativo se lee el estado aceptado por el servidor del escenario correspondiente y no se envían órdenes desde la capa visual. La carga inicial con un combate pendiente no repite la presentación. El cliente no decide quién inicia el combate ni concede victoria. Siguen vigentes los disparadores de proximidad, los retos deliberados, los jefes opcionales y las emboscadas originales.

## Sonido

La avenida conserva la fábrica, viento y carros. En el mercado destacan el murmullo y la actividad comercial; en los callejones, el roce de animales, las tuberías y los pasos. El almacén, las alcantarillas y el despacho mantienen sus ambientes de metal, agua y habitación. El cambio de zona suaviza las capas y cancela sus temporizadores anteriores. Una banda de histéresis evita alternar de zona en cada paso cerca de un borde. Se reutiliza el motor de audio, con síntesis original y volumen independiente de efectos gráficos.

## Comparación visual y rendimiento

En Bloque A, `273 × 280` corresponde a una escala de 0,7 y `195 × 200` al mínimo de 0,5 sobre un lienzo CSS de aproximadamente `390 × 400`. El gobernador baja un escalón tras tres intervalos consecutivos de más de 100 ms después de dibujar; no vuelve a subir en esa sesión. En el mínimo deja pausas proporcionales a los fotogramas lentos. Así pueden diferir dos capturas del mismo dispositivo: una ya cruzó otro umbral, incluso si los triángulos son parecidos. El mecanismo explica la diferencia de dimensiones, pero las capturas de Bloque A no registraban la secuencia de intervalos ni permiten atribuir ese descenso exclusivamente al nuevo arte.

Para aislar la carga geométrica se compararon las mismas cámaras sobre `b62f37c` y Bloque B con la adaptación deshabilitada solo en la sonda, en Chromium con SwiftShader. La prueba adaptativa usa el gobernador sin modificaciones. Las métricas no sustituyen una prueba en móvil físico. La emulación no comprueba GPU, temperatura, áreas seguras o zoom nativo de un teléfono real.

| Toma | Resolución interna fija | Llamadas antes → después | Triángulos antes → después | Geometrías antes → después | Texturas antes → después | Mediana entre dibujos (ms) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Mercado | 1440 × 734 | 812 → 826 | 592 528 → 732 863 | 541 → 531 | 52 → 58 | 1084 → 914 |
| Accidente | 1440 × 734 | 822 → 805 | 609 592 → 681 123 | 520 → 480 | 52 → 52 | 2096 → 1575 |
| Encuentro sur | 1440 × 734 | 714 → 841 | 588 092 → 731 939 | 510 → 582 | 52 → 64 | 1558 → 1190 |
| Alcantarillas | 1440 × 734 | 167 → 184 | 84 617 → 86 865 | 79 → 85 | 20 → 23 | 451 → 266 |
| Mercado táctil | 390 × 400 | 762 → 802 | 585 084 → 723 863 | 528 → 518 | 52 → 58 | 295 → 348 |

El coste adicional en el mercado táctil fue de 40 llamadas (+5,2 %) y 138 779 triángulos (+23,7 %). En el encuentro sur, las llamadas crecieron un 17,8 %. Con adaptación activa, ambas pasadas móviles terminaron en `195 × 200`; las pausas entre dibujos incluyeron el descanso del gobernador. Las medianas son orientativas: en cada ventana corta se observaron de dos a doce dibujos y la variación de SwiftShader es grande. No se interpreta que las bajadas de tiempo en escritorio demuestren una mejora de rendimiento.
