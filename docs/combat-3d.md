# Fase 6 · Combate 3D experimental

En el **Tablero** de un combate individual, cambia **Clásico** a **3D experimental**. El tablero clásico sigue siendo la opción inicial. El segundo selector usa la variante guardada **Por héroe** o fuerza **Refinado** u **Original** para las piezas humanoides que tienen respaldo en la [fase 5.1](phase-5-1-art-refinement.md). Las preferencias del tablero no se guardan en la campaña. Si falla la importación de Three.js, WebGL2 o la carga de un activo, se conserva el clásico y se puede volver a intentar.

## Presentación y controles

- `BattleRepresentation` carga Three.js de forma diferida. El modo clásico no descarga la biblioteca ni monta una escena WebGL.
- `board-scene.mjs` encuadra las casillas existentes con una cámara ortográfica. El relieve toma los muros de la partida y los colores de la arena del capítulo. El verde marca movimientos, el dorado objetivos y el ámbar zonas o peligros; las previsualizaciones del clásico se conservan al señalar con el cursor.
- Seleccionar una casilla o figura invoca el botón de la misma coordenada en el tablero clásico. La confirmación, las cartas, el turno, las reglas y el guardado son los mismos. Al enfocar las casillas con el teclado se muestra el tablero clásico; no hace falta manejar un cursor 3D.
- `unit-mapper.mjs` combina la [apariencia guardada](characters-3d.md#apariencia-de-campaña) (o la apariencia de clase) con la familia real de arma, armadura y equipo auxiliar del catálogo modular. Reutiliza las criaturas compatibles para familiares, enemigos y formas. Las unidades sin modelo —por ejemplo, el Vigía o la oveja polimorfada— conservan su casilla, nombre, PS y aro de bando con la etiqueta **Provisional**. El aro claro identifica al actor activo.
- `asset-cache.mjs` comparte los GLB, geometrías y texturas en la escena. Los esqueletos y materiales teñidos siguen siendo independientes por unidad. Al cerrar la representación se liberan los recursos gráficos.

## Animaciones

`CombatPlayback` entrega eventos ya resueltos, con identificadores de origen y destino. `animation-bridge.mjs` traduce esos eventos al catálogo de la [biblioteca de animaciones](animations-3d.md): reposo, desplazamiento con giro, ataque cuerpo a cuerpo o a distancia, gesto mágico genérico, reacción y caída. Cuando falta un clip, las fichas provisionales usan un gesto simple. Pausar, avanzar u omitir usa los controles de reproducción existentes. La animación no consulta ni ejecuta reglas y no gasta recursos o azar.

Esta primera integración no incluye el tablero multijugador, animaciones particulares para cada técnica ni modelos para todos los enemigos.

## Verificación

```sh
node pruebas.cjs
python3 tests/e2e/expedition.py
python3 tests/e2e/combat_3d.py
```

El recorrido 3D arranca `servir.py` en el puerto 8000; necesita Chromium con Playwright y acceso al CDN de Three.js. Usa un perfil vacío y una expedición de prueba. Define `TQ_COMBAT_3D_SCREENSHOTS=docs/images` para regenerar las capturas.

| Clásico | 3D experimental |
| --- | --- |
| ![Tablero clásico del encuentro](images/combat-3d-classic.png) | ![El mismo encuentro con tablero isométrico](images/combat-3d-board.png) |

![Destinos de movimiento y confirmación de casilla](images/combat-3d-movement.png)

![Ataque confirmado y reproducción del impacto](images/combat-3d-attack.png)

Las barras de los aliados usan los PS máximos efectivos que proporciona el motor; los auxiliares Mk se proyectan por familia. Durante el último golpe el tablero anterior es exclusivamente visual: solo los controles de reproducción siguen activos y al terminar se restaura el resultado. La sesión del navegador recibe una semilla de crypto.getRandomValues; su flujo de azar queda separado de Math.random usado por Three.js.
