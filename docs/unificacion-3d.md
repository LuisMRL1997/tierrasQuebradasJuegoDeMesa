# Unificación de la interfaz y presentación 3D

## Cambios

- **Solo 3D** en campaña individual, combate desde la exploración y modo cooperativo. Se retiran el selector Clásico/3D, el de variante de modelo del combate, los sectores del tablero 2.5D, el modo Clásico y la rejilla de retratos del creador, y el tablero 2D de la sala.
- **Creador** (individual y de sala, mismos módulos): vista previa 3D, apariencia en grupos, marca `Obligatorio`/`Opcional` por paso y atajos 1–6, A/S y ← →.
- **Retratos** de fichas, archivo, sala y gestión renderizados desde el modelo 3D.
- **Progresión**: recomendaciones, requisitos de nivel y avisos siguen saliendo del [sistema declarativo](progression-metadata.md). Las siete clases continúan sin metadatos.
- **Textos**: el creador de sala ya no remite al refugio y el tutorial no pide elegir retrato. El refugio de la campaña individual conserva su nombre.

Las reglas, el balance y el formato de las partidas no cambian. `portrait` y las preferencias `classic` antiguas se conservan sin efecto visible.

## Legacy conservado

`assets/portraits/`, `assets/arenas/`, `js/data/miniatures.mjs`, `js/ui/miniature-art.mjs`, `js/ui/multiplayer-board.mjs` y el creador histórico siguen en el repositorio. La rejilla 2.5D se construye oculta porque recibe las órdenes del 3D.

## Pruebas

```sh
node pruebas.cjs
node scripts/scenarios/validate.mjs
node scripts/ci/check-line-limits.mjs
python3 tests/e2e/expedition.py
python3 tests/e2e/creator_3d.py
python3 tests/e2e/combat_3d.py
python3 tests/e2e/combat_scenarios.py
python3 tests/e2e/exploration.py
python3 tests/e2e/multiplayer.py
```

`multiplayer.py` y `exploration.py` dependen de tiempos de espera que, con WebGL por software, a veces se agotan. En `multiplayer.py` con cuatro navegadores ocurre también sin estos cambios (`seen()`).

## Limitaciones

- Sin WebGL 2 o sin el CDN de Three.js no hay presentación alternativa: se avisa y se ofrece reintentar.
- El 3D no dibuja los números flotantes, las fichas de efecto ni las coordenadas del tablero antiguo.
- Las salas sin campaña creadas por versiones anteriores ya no se pueden jugar; solo cerrar o abandonar.
- No probado en un teléfono físico.
