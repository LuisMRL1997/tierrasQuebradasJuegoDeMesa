# Combate en 3D

El combate se presenta solo en 3D, en campaña individual, combate desde la exploración y combate cooperativo. No hay selector ni preferencia para volver al tablero 2.5D: las preferencias `classic` guardadas por versiones anteriores se ignoran y las partidas no cambian de formato. Si falla la importación de Three.js, WebGL 2 o la carga de la escena, se muestra un aviso con **Reintentar**; la partida no cambia y nunca aparece la presentación antigua. Si lo que falló fue la descarga, **Reintentar** recarga la página, porque el navegador recuerda el módulo fallido. El selector **Efectos** ajusta su calidad. Las variantes Refinado u Original se eligen por héroe en la apariencia.

## Presentación y controles

- `BattleRepresentation` carga Three.js de forma diferida al mostrar el primer tablero.
- `board-scene.mjs` encuadra las casillas existentes con una cámara ortográfica. El relieve toma los muros de la partida y los colores de la arena del capítulo. El verde marca movimientos, el dorado objetivos y el ámbar zonas o peligros; las previsualizaciones del clásico se conservan al señalar con el cursor.
- El tablero 2.5D se sigue construyendo, siempre oculto, como capa de órdenes (`board--3d-proxy`): seleccionar una casilla o figura 3D invoca el botón de la misma coordenada, de modo que confirmación, cartas, turno, reglas y guardado no cambian. Con teclado, al enfocar una casilla se resalta en 3D y las flechas mueven el foco.
- `unit-mapper.mjs` combina la [apariencia guardada](characters-3d.md#apariencia-de-campaña) (o la apariencia de clase) con la familia real de arma, armadura y equipo auxiliar del catálogo modular. Reutiliza las criaturas compatibles para familiares, enemigos y formas, y las fichas de [monstruos y construcciones](monsters-3d.md) para jefes, arquetipos e invocaciones. Las unidades sin modelo —por ejemplo, la oveja polimorfada— conservan su casilla, nombre, PS y aro de bando con la etiqueta **Provisional**. El aro claro identifica al actor activo.
- `asset-cache.mjs` comparte los GLB, geometrías y texturas en la escena. Los esqueletos y materiales teñidos siguen siendo independientes por unidad. Al cerrar la representación se liberan los recursos gráficos.

## Escenarios y cámara

La escena usa los [escenarios modulares](scenarios-3d.md#combate-sobre-escenarios-fase-9b). La barra inferior elige escenario (por defecto el del capítulo, o el tablero genérico) y cuadrícula (discreta, marcada u oculta; las casillas resaltadas se ven siempre), y permite girar, ampliar, enfocar la unidad activa y volver a la vista general. También se puede arrastrar, usar la rueda o dos dedos. «Seguir acciones» solo actúa con la vista ampliada. En pantallas pequeñas la barra se pliega tras «Vista». El escenario y la cuadrícula se recuerdan en el dispositivo, fuera de la partida.

Las piezas que taparían el tablero se atenúan. Si el escenario no carga, se avisa y se juega en el tablero genérico. Las partículas siguen la calidad de efectos y usan azar propio.

Al entrar desde la exploración se conserva el mapa y la región del encuentro. Las calles reutilizan el asfalto, las fachadas y el ambiente industrial de Cazal; las alcantarillas, su hormigón húmedo, tuberías, rejas y agua en los sectores que las tienen. Los interiores de Cazal usan acabados de madera y ladrillo sobre el mobiliario del mapa. Se omiten las figuras ambientales y los efectos animados extra de las alcantarillas; la decoración alta de la calle no invade la región de batalla. Las casillas y los obstáculos siguen siendo los del motor.

Limitaciones: los muros creados por habilidades se dibujan como bloques de arena; los modelos externos no se atenúan; no se ha probado en un teléfono físico ni se ha medido el rendimiento.

## Animaciones

`CombatPlayback` entrega eventos ya resueltos, con identificadores de origen y destino. `animation-bridge.mjs` traduce esos eventos al catálogo de la [biblioteca de animaciones](animations-3d.md): reposo, desplazamiento con giro, ataque cuerpo a cuerpo o a distancia, gesto mágico genérico, reacción y caída. Cuando falta un clip, las fichas provisionales usan un gesto simple. Pausar, avanzar u omitir usa los controles de reproducción existentes. La animación no consulta ni ejecuta reglas y no gasta recursos o azar.

La integración no incluye animaciones corporales particulares para cada técnica ni modelos para todos los enemigos.

## Efectos visuales

`vfx-bridge.mjs` añade sobre las figuras los [efectos de habilidades, estados y zonas](vfx-3d.md). El tercer selector ajusta su calidad o los desactiva.

## Verificación

```sh
node pruebas.cjs
python3 tests/e2e/expedition.py
python3 tests/e2e/combat_3d.py
python3 tests/e2e/combat_scenarios.py
```

## Limitaciones

- Sin WebGL 2 o sin acceso al CDN de Three.js no se puede ver el tablero; no hay presentación alternativa.
- Los números flotantes de daño, las fichas de efecto y las coordenadas del tablero antiguo no se dibujan en 3D: el daño se lee en la barra de reproducción, las barras de PS y el historial.
- Las unidades sin modelo se muestran como **Provisional**.
- No probado en un teléfono físico.

El recorrido 3D arranca `servir.py` en el puerto 8000; necesita Chromium con Playwright y acceso al CDN de Three.js. Usa un perfil vacío y una expedición de prueba. Define `TQ_COMBAT_3D_SCREENSHOTS=docs/images` para regenerar las capturas.

![Destinos de movimiento y confirmación de casilla](images/combat-3d-movement.png)

![Ataque confirmado y reproducción del impacto](images/combat-3d-attack.png)

Las barras de los aliados usan los PS máximos efectivos que proporciona el motor; los auxiliares Mk se proyectan por familia. Durante el último golpe el tablero anterior es exclusivamente visual: solo los controles de reproducción siguen activos y al terminar se restaura el resultado. La sesión del navegador recibe una semilla de crypto.getRandomValues; su flujo de azar queda separado de Math.random usado por Three.js.
