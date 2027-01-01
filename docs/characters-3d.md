# Forja de personajes 3D — Fase 3

La Forja es un visor independiente: no importa el motor, el combate, las clases, los guardados, el mapa, el servidor multijugador ni Supabase. Las animaciones son demostraciones visuales, sin consecuencias jugables.

## Abrir el visor y crear un personaje

1. Ejecuta `python servir.py` desde la raíz y abre [la Forja](http://127.0.0.1:8000/character-viewer.html) en un navegador con WebGL 2 y acceso a jsDelivr.
2. Elige un ejemplo, desde **Herrero de Cazal** hasta **Coloso de placas**. Cambia la ropa en **Vestuario**, o elige un conjunto, armas, armaduras y acabados en **Equipamiento**.
3. Abre **Ficha JSON**. Pega un objeto como el siguiente, modifica `id` y `name`, y selecciona piezas del catálogo. Pulsa **Aplicar JSON**; si falla, el visor muestra la causa y conserva el personaje anterior.
4. Usa **Copiar JSON** o **Exportar JSON** (descarga `<id>.json` con la ficha aplicada). **Importar JSON** aplica un archivo local; no lo envía al servidor.
5. Prueba **Cercana** para revisar la cara, **Trasera** para revisar el pelo o la capa y **Esqueleto** para ver las articulaciones. **Caminar** y **Ataque cuerpo a cuerpo** se reproducen en bucle sobre el pedestal; pueden ponerse en pausa.

```json
{
  "id": "herrero_cazal",
  "name": "Herrero de Cazal",
  "body": "humanoid_male",
  "skinColor": "#C79470",
  "hair": "short",
  "hairColor": "#382820",
  "beard": "full",
  "shirt": "short_sleeve",
  "shirtColor": "#594536",
  "pants": "long",
  "boots": "leather",
  "gloves": "none"
}
```

## Contrato JSON y catálogo

`id` y `body` son obligatorios. `id` tiene hasta 64 caracteres: letras ASCII minúsculas y números, con guiones bajos entre segmentos. `name` es opcional (de 1 a 80 caracteres, tras quitar espacios al principio y al final); si falta, se usa el identificador. Los campos desconocidos se rechazan. Los colores tienen formato `#RRGGBB` y se normalizan a mayúsculas. Si se omite `beardColor`, se usa `hairColor`; los demás colores omitidos toman los valores de [schema.mjs](../js/characters3d/schema.mjs).

| Campo | Identificadores disponibles (además de `none` para piezas opcionales) | Color |
| --- | --- | --- |
| `body` | `humanoid_male`, `humanoid_female` | `skinColor`, `eyeColor` |
| `build` | `slim`, `standard` (predeterminado), `broad` | — |
| `hair` | `short`, `long`, `ponytail` | `hairColor` |
| `beard` | `full`, `goatee` | `beardColor` |
| `shirt` | `sleeveless`, `short_sleeve`, `long_sleeve`, `tunic` | `shirtColor` |
| `pants` | `shorts`, `long` | `pantsColor` |
| `boots` | `shoes`, `boots_low`, `boots_high`, `leather` (variante de bota baja del ejemplo) | `bootsColor` |
| `gloves` | `gloves_fingerless`, `gloves_full` | `glovesColor` |
| `belt` | `belt_leather` | `beltColor` |
| `cape` | `cape_cloak` | `capeColor` |

Las piezas opcionales omitidas se normalizan a `none`. [catalog.mjs](../js/characters3d/catalog.mjs) define las etiquetas, rutas, ranuras de material y mallas base que oculta cada pieza. Los detalles fijos (por ejemplo, pupilas, ribetes y hebillas) no cambian de color.

### Equipamiento modular

Las fichas de Fase 1 siguen siendo válidas: si omiten el equipo, todas las ranuras quedan en `none`. El [catálogo de equipamiento](../js/characters3d/equipment-catalog.mjs) es visual; sus índices y claves corresponden a las familias del juego, pero aquí no se consultan ni cambian reglas de combate.

| Campo | Valores adicionales a `none` | Personalización |
| --- | --- | --- |
| `weapon` | `machete_industrial`, `baston_conductor`, `hacha_demolicion`, `pistola`, `foco_canalizacion`, `cuchillo_tactico`, `porra_acero`, `pica_industrial`, `arco_compuesto`, `cuchilla_vibratoria`, `carabina_resortes`, `amplificador_campo` | `weaponPrimaryColor`, `weaponAccentColor`, `weaponFinish` |
| `offhand` | `escudo_antidisturbios`, `cuchillo_auxiliar`, `foco_portatil`, `manual_sellos`, `reserva_canalizacion` | `offhandPrimaryColor`, `offhandAccentColor`, `offhandFinish` |
| Armadura | Un identificador `<prefijo>_<tipo>` por ranura, donde el tipo es `ligero`, `intermedio` o `pesado` | `armorPrimaryColor`, `armorSecondaryColor`, `armorAccentColor`, `armorFinish` |

Las diez ranuras (con su prefijo entre paréntesis) son: `armorHead` (`head`), `armorShoulders` (`shoulders`), `armorChest` (`chest`), `armorBack` (`back`), `armorBracers` (`bracers`), `armorGloves` (`gloves`), `armorBelt` (`belt`), `armorLegs` (`legs`), `armorBoots` (`boots`) y `armorAccessory` (`accessory`). Por ejemplo, `"armorChest": "chest_pesado"`.

**Exploración ligero**, **Asalto intermedio** y **Placas industriales pesado** rellenan las diez ranuras y cambian la paleta y el acabado de armadura; **Sin armadura** las limpia. El conjunto no es un campo de la ficha: se guardan las piezas y colores individuales para poder mezclarlos. **Explorador ligero**, **Operador de asalto** y **Coloso de placas** muestran los tres conjuntos equipados.

Los acabados son `matte` (mate), `satin` (satinado), `metallic` (metálico) y `weathered` (desgastado). Ajustan la rugosidad y metalicidad de los materiales personalizables; no cambian los detalles fijos. Por defecto el arma y el equipo auxiliar son metálicos, y la armadura es satinada. Un arma a dos manos oculta la pieza auxiliar, pero no la borra de la ficha: reaparece al cambiar a un arma de una mano o dejar la mano libre.

Una ficha nueva basta para representar un NPC o enemigo de forma visual; no hay que registrarlo como preset:

```json
{
  "id": "vigia_del_bastion",
  "name": "Vigía del bastión",
  "body": "humanoid_female",
  "build": "broad",
  "shirt": "long_sleeve",
  "weapon": "porra_acero",
  "offhand": "reserva_canalizacion",
  "armorChest": "chest_intermedio",
  "armorBoots": "boots_intermedio",
  "armorPrimaryColor": "#455E70",
  "armorFinish": "weathered"
}
```

## Apariencia de campaña

El creador muestra siempre el modelo 3D en los pasos de clase, equipo y revisión: arrastra para girar, usa la rueda o pellizca para acercar, y el selector de cámara para cambiar de encuadre. Los controles cosméticos se agrupan en Cuerpo y rostro, Cabello, Ropa y colores, y Complementos; **Apariencia aleatoria** solo cambia el aspecto del héroe activo. Si 3D no está disponible se ofrece **Reintentar** y se puede seguir creando; no se muestra arte antiguo.

Los retratos de fichas, archivo, sala y gestión son renders del mismo modelo (`js/ui/hero-portraits.mjs` y `js/characters3d/portrait-renderer.mjs`). El campo `portrait` se conserva en las partidas, pero ya no se muestra ni se elige.

Cada héroe puede guardar `appearance3d` junto a su retrato clásico (`portrait`, del 1 al 8). El contrato comparte las piezas y colores de la tabla anterior. Una ficha completa contiene `version: 1` y todos los campos cosméticos de la tabla, incluidos sus colores. Las fichas antiguas con `modelVariant` se siguen leyendo, pero siempre se usan los modelos modernos. La apariencia no incluye nombre, retrato, equipo, estadísticas ni recursos del renderizador.

[appearance-contract.mjs](../js/characters3d/appearance-contract.mjs) valida la ficha, recupera datos parciales con los valores de clase y descarta campos ajenos. Una versión desconocida se sustituye por la apariencia de clase. Si una campaña anterior no tiene ficha, no se añade nada al guardado: su héroe se ve con la apariencia de clase. La generación aleatoria elige piezas y colores cosméticos sin usar la secuencia de azar del combate.

`mergeAppearanceWithGear` compone una ficha de la Forja para renderizar: arma, equipo auxiliar y diez ranuras de armadura se derivan del equipo jugable actual del héroe. La ficha resultante no se persiste.

## Arquitectura y reutilización

- **Visor:** `character-viewer.html` declara un mapa de importación; `viewer-app.mjs` conecta la interfaz y la validación, `viewer-scene.mjs` dirige la cámara, las luces y el mezclador de animaciones.
- **Ensamblador:** `assembler.mjs` carga `skeleton.glb` una vez y enlaza cada malla a la misma instancia de `THREE.Skeleton`. Reutiliza los GLB en memoria, clona los materiales antes de teñirlos y oculta las mallas base cubiertas según `hidesBodyParts`. La complexión escala cuerpo, rig y ropa como un conjunto.
- **Activos y fuente:** `assets/characters3d/humanoid/` contiene los binarios GLB. `scripts/characters3d/` contiene perfiles anatómicos y de prendas, animaciones y un escritor glTF 2.0. Regenera con `node scripts/characters3d/build-humanoid-assets.mjs`, sin instalación de npm. Para una pieza nueva, modela en la pose de enlace, registra su ID/ruta/materiales/cobertura en el catálogo y amplía el generador de su categoría.
- **Tecnología:** Three.js r170 aporta WebGL 2, `GLTFLoader`, órbita y animación esquelética sin implementar un motor propio ni agregar un proceso de compilación. glTF 2.0/GLB es abierto y transporta geometría, materiales PBR, pesos, jerarquías y animaciones. El generador Node.js usa solo la biblioteca estándar y conserva el código fuente de todos los modelos.

El humanoide tiene una raíz y 19 huesos anatómicos con una pose de enlace común. Los nodos `socket_*` anclan cabeza, torso, espalda, cintura, caderas, hombros, brazos, manos, piernas y pies; los pares llevan sufijos `_l` y `_r`. No son huesos de deformación. Las armas se anclan a `socket_hand_r`, salvo el arco compuesto en `socket_hand_l`. El escudo va en `socket_arm_l`, la reserva en `socket_hip_l` y las demás piezas auxiliares en `socket_hand_l`. La armadura se deforma con la misma piel que el cuerpo. Los [cuadrúpedos](creatures-3d.md) tienen un rig y un visor independientes; la entrada de aves aún no tiene activos.

`createCharacterAssembler()` expone el mapa `sockets` y `getSocket(name)`. Después de `apply(ficha)`, actualiza una pieza con `await equip(slot, id, opciones)`, por ejemplo `equip("weapon", "pistola", { weaponFinish: "satin" })`. `await unequip(slot)` vacía la ranura. `setEquipmentVisible(slot, false)` la oculta sin desequiparla ni cambiar la ficha; si cubría una malla base, esta reaparece salvo que la cubra otra pieza. Las piezas que no cambian y el esqueleto conservan sus instancias. El resultado de estas operaciones incluye `offhandSuppressed` cuando la combinación oculta el equipo auxiliar.

El ensamblador abre cada mano vacía y selecciona dedos curvados alrededor de las empuñaduras horizontales o verticales de las piezas visibles. Los dedos y el anclaje siguen el mismo hueso de muñeca, sin pistas adicionales en los clips. Los objetos que van en el antebrazo o en la cadera no cierran la mano.

### Crear o sustituir los GLB

Ejecuta `node scripts/characters3d/build-equipment-assets.mjs` desde la raíz para generar los 76 GLB con UV en `assets/characters3d/equipment/{weapons,offhands,armor}/`, sin instalar npm. Las geometrías se registran en `scripts/characters3d/equipment-weapons.mjs`, `equipment-offhands.mjs`, `equipment-armor.mjs` o `equipment-garments.mjs`. Conserva o registra su identificador, ruta relativa y nombres de material en el catálogo. Un arma o auxiliar usa el origen local de su anclaje; una armadura usa la pose de enlace del cuerpo y el orden y matrices inversas de `writeHumanoidRig`. Regenera los binarios tras el cambio; no edites los GLB generados por separado.

La ficha jugable proyecta cada pieza equipada en su propia ranura; los conjuntos completos se mantienen en el visor y los PNJ explícitos. La prenda equipada de pecho usa el color de camisa. El ensamblador aplica los mapas procedurales de color, relieve y rugosidad de `equipment-textures.mjs` y los comparte hasta que se desmonta el último usuario.

Los clips `idle`, `walk` y `attack_melee` viven en `skeleton.glb`. Cambia el cuerpo o la ropa mientras se reproduce **Caminar** con **Esqueleto** activo: cambian las mallas, no la jerarquía, el mezclador ni el ciclo de marcha. La prueba de integración verifica el orden de articulaciones y las matrices inversas idénticas entre cuerpos y piezas, y comprueba que los componentes no duplican las animaciones. La prueba de navegador comprueba la identidad del esqueleto al cambiar piezas.

## Procedencia y límites

La [prueba artística de la Fase 5.1](phase-5-1-art-refinement.md) explica qué piezas se refinaron y cómo verificar las actuales en el visor.

Three.js r170 se carga desde jsDelivr y está bajo [licencia MIT](https://github.com/mrdoob/three.js/blob/r170/LICENSE). Todos los modelos y animaciones son activos originales generados por los scripts del repositorio; no se usan texturas, mallas, clips ni diseños de terceros.

Es un prototipo procedural low poly estilizado, no arte final. Las prendas y armaduras usan perfiles y ocultación por segmentos, no simulación de tela, ajuste individual ni detección de colisiones; las poses extremas pueden mostrar cruces. La animación se limita a tres demostraciones; un arma a dos manos no recoloca la segunda mano. El equipamiento es exclusivamente visual y no se integra con el juego. El visor necesita Internet para cargar Three.js; los GLB y el generador no dependen del CDN.

## Verificación

`node pruebas.cjs` ejecuta las pruebas de esquema y de los activos generados. Con `servir.py` abierto, ejecuta `python tests/e2e/character_viewer.py` con el intérprete que tenga Playwright y Chromium instalados. Define `TQ_CHARACTER_SCREENSHOTS` para guardar seis capturas de referencia (tres de Fase 1 y tres de conjuntos de Fase 3) en un directorio externo al repositorio.

Seleccionar «Sin armadura» vacía las diez ranuras, pero conserva los colores y el acabado elegidos; es posible volver a equipar una pieza sin perderlos.
