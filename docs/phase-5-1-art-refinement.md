# Fase 5.1 · Refinamiento artístico experimental

Esta fase prueba una dirección low poly estilizada para la cámara isométrica, con cuerpos neutros que no imponen una ambientación. El experimento abarca los dos cuerpos humanoides, sus tres peinados y dos barbas, el machete industrial, el hacha de demolición, la pistola y las diez piezas independientes del conjunto **Asalto intermedio**. No cambia el resto del catálogo.

## Técnica

- **Anatomía:** secciones de hasta 20 vértices esculpen el cráneo, mandíbula, nariz, pómulos, caja torácica y pelvis. El relieve frontal da forma a los párpados, ojos, labios y cejas sin texturas. Las secciones de 14 vértices de las extremidades acentúan la musculatura, las articulaciones y el puente del pie. Los pulgares y las orejas tienen siluetas propias.
- **Deformación:** primero se genera cada superficie continua de tronco y extremidades, y luego se divide por los nombres `body_*` que usa el vestuario. Las fronteras de cuello, cintura, codos, muñecas, rodillas y tobillos comparten posiciones, normales y pesos. Cada vértice tiene hasta dos influencias. La raíz, los 20 huesos, sus matrices inversas y los 16 anclajes no cambian. En hombro y cadera, las ramas se solapan dentro del tronco con una transición de pesos en lugar de soldarse a él.
- **Cabello y barba:** las secciones asimétricas y los mechones ahusados definen volúmenes y líneas de crecimiento. El cabello largo comparte influencias de cabeza, cuello y pecho; la coleta se estrecha a partir de una banda independiente. Las barbas siguen la mandíbula y conservan el tinte de cabello.
- **Equipo:** los biseles son geometría. Las hojas distinguen el filo del cuerpo del arma; los guardamanos, collares, tornillos y empuñaduras definen la silueta de cada modelo. La armadura usa placas de contorno, correas y cierres; cada pieza se puede combinar con cualquier otro conjunto. Los materiales mantienen sus nombres y sus ajustes de color y acabado.
- **Coste:** se agrupan las superficies de un mismo material sin unir ranuras ni perder nombres de malla. Cada cuerpo pasa de 2.504 a 3.076 triángulos y de 28 a 21 primitivas. Cada arma refinada queda en cuatro primitivas y cada pieza de armadura en tres. Son medidas de geometría, no un benchmark con numerosos personajes.

## Comparar y verificar

Con `python3 servir.py` en marcha, abre [la forja](../character-viewer.html) y cambia **Modelos** entre **Refinados (Fase 5.1)** y **Originales (respaldo)**. La variante no forma parte de la ficha JSON. Solo se sustituyen las piezas de la selección que tienen respaldo; no se mueve la cámara ni se reinicia el mezclador. Pausa antes de cambiar de variante cuando quieras comparar exactamente el mismo instante.

```sh
TQ_PHASE51_COMPARE=/tmp/tq-phase51-compare python3 tests/e2e/character_viewer.py
```

La prueba guarda pares con las cámaras isométrica y cercana (y trasera para el conjunto de asalto), con selección, encuadre, iluminación y pose congelados dentro de cada par. Usa el [laboratorio de animaciones](animations-3d.md) para revisar también los clips de lanzamiento y levitación. `python3 tests/e2e/animation_lab.py` arranca su propio servidor: cierra primero el de la forja.

## Extender a otro recurso

1. Parte de la pose de enlace común y conserva el ID, la ruta de catálogo, los materiales, las zonas que cubre la prenda y el anclaje. Si el activo debe tener una comparación, copia el GLB anterior en `assets/characters3d/original/` con la misma ruta relativa y registra el activo en `js/characters3d/model-variants.mjs`.
2. Edita la fuente en `scripts/characters3d/`: `humanoid-sculpt.mjs`, `humanoid-face.mjs`, `humanoid-hair.mjs`, `equipment-refined-weapons.mjs` o `equipment-intermediate-armor.mjs`. Usa perfiles de sección para la silueta y reserva la geometría pequeña para superficies visibles. En piezas deformables, conserva pesos compatibles en las fronteras; mantén rígidos los objetos anclados.
3. Regenera con `node scripts/characters3d/build-humanoid-assets.mjs` y `node scripts/characters3d/build-equipment-assets.mjs`. No edites binarios a mano. Comprueba que los GLB ajenos al alcance no cambian y ejecuta `node pruebas.cjs`.
4. Comprueba la silueta en isométrica y el detalle de cerca, en ambos cuerpos y con prendas anteriores, antes de aprobar el cambio. Revisa reposo, marcha, ataque, magia y levitación; no uses la iluminación para disimular intersecciones.

## Límites

El arte es procedural: no usa texturas externas, mapas normales ni simulación de tela o pelo. El rig fijo no tiene huesos para dedos, cara, placas o mechones. El peinado y las prendas no tienen detección de colisiones, y las combinaciones modulares y poses extremas aún pueden producir intersecciones puntuales. La aprobación artística de esta prueba es independiente de que pasen las pruebas técnicas.
