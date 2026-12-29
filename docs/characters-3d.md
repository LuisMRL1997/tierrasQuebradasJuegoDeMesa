# Forja de personajes 3D — Fase 1

La Forja es un visor independiente: no importa el motor, el combate, las clases, los guardados, el mapa, el servidor multijugador ni Supabase. No modifica la presentación clásica. Las animaciones son demostraciones visuales, sin consecuencias jugables.

## Abrir el visor y crear un personaje

1. Ejecuta `python servir.py` desde la raíz y abre [la Forja](http://127.0.0.1:8000/character-viewer.html) en un navegador con WebGL 2 y acceso a jsDelivr.
2. Elige **Herrero de Cazal**, **Alba, exploradora** o **Guardia del Norte** para partir de un ejemplo; cambia las piezas y colores en el panel **Vestuario**.
3. Abre **Ficha JSON**. Pega un objeto como el siguiente, modifica `id` y `name`, y selecciona piezas del catálogo. Pulsa **Aplicar JSON**; si falla, el visor muestra la causa y conserva el personaje anterior.
4. Usa **Copiar JSON** y guarda el resultado como un archivo `.json`. Crear otro NPC con piezas existentes solo requiere otra ficha, no un modelo, un esqueleto ni código nuevo.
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

`id` y `body` son obligatorios. `id` tiene hasta 64 caracteres: letras ASCII minúsculas y números, con guiones bajos entre segmentos. `name` es opcional (de 1 a 80 caracteres, tras quitar espacios al principio y al final); si falta, se usa el identificador. Los campos desconocidos se rechazan. Los colores tienen formato `#RRGGBB` y se normalizan a mayúsculas; `hairColor` también tiñe la barba. Si se omiten colores se usan los valores de [schema.mjs](../js/characters3d/schema.mjs).

| Campo | Identificadores disponibles (además de `none` para piezas opcionales) | Color |
| --- | --- | --- |
| `body` | `humanoid_male`, `humanoid_female` | `skinColor`, `eyeColor` |
| `build` | `slim`, `standard` (predeterminado), `broad` | — |
| `hair` | `short`, `long`, `ponytail` | `hairColor` |
| `beard` | `full`, `goatee` | `hairColor` |
| `shirt` | `sleeveless`, `short_sleeve`, `long_sleeve`, `tunic` | `shirtColor` |
| `pants` | `shorts`, `long` | `pantsColor` |
| `boots` | `shoes`, `boots_low`, `boots_high`, `leather` (variante de bota baja del ejemplo) | `bootsColor` |
| `gloves` | `gloves_fingerless`, `gloves_full` | `glovesColor` |
| `belt` | `belt_leather` | `beltColor` |
| `cape` | `cape_cloak` | `capeColor` |

Las piezas opcionales omitidas se normalizan a `none`. [catalog.mjs](../js/characters3d/catalog.mjs) define las etiquetas, rutas, ranuras de material y mallas base que oculta cada pieza. Los detalles fijos (por ejemplo, pupilas, ribetes y hebillas) no cambian de color.

## Arquitectura y reutilización

- **Visor:** `character-viewer.html` declara un mapa de importación; `viewer-app.mjs` conecta la interfaz y la validación, `viewer-scene.mjs` dirige la cámara, las luces y el mezclador de animaciones.
- **Ensamblador:** `assembler.mjs` carga `skeleton.glb` una vez y enlaza cada malla a la misma instancia de `THREE.Skeleton`. Reutiliza los GLB en memoria, clona los materiales antes de teñirlos y oculta las mallas base cubiertas según `hidesBodyParts`. La complexión escala cuerpo, rig y ropa como un conjunto.
- **Activos y fuente:** `assets/characters3d/humanoid/` contiene los binarios GLB. `scripts/characters3d/` contiene perfiles anatómicos y de prendas, animaciones y un escritor glTF 2.0. Regenera con `node scripts/characters3d/build-humanoid-assets.mjs`, sin instalación de npm. Para una pieza nueva, modela en la pose de enlace, registra su ID/ruta/materiales/cobertura en el catálogo y amplía el generador de su categoría.
- **Tecnología:** Three.js r170 aporta WebGL 2, `GLTFLoader`, órbita y animación esquelética sin implementar un motor propio ni agregar un proceso de compilación. glTF 2.0/GLB es abierto y transporta geometría, materiales PBR, pesos, jerarquías y animaciones. El generador Node.js usa solo la biblioteca estándar y conserva el código fuente de todos los modelos.

El humanoide tiene una raíz y 19 huesos anatómicos con una pose de enlace común. Los nodos `socket_*` anclan cabeza, torso, espalda, cintura, hombros, brazos, manos, piernas y pies; los pares llevan sufijos `_l` y `_r`. No son huesos de deformación. El registro deja entradas sin activos para cuadrúpedos y aves; no impone las articulaciones humanoides a otras anatomías.

Los clips `idle`, `walk` y `attack_melee` viven en `skeleton.glb`. Cambia el cuerpo o la ropa mientras se reproduce **Caminar** con **Esqueleto** activo: cambian las mallas, no la jerarquía, el mezclador ni el ciclo de marcha. La prueba de integración verifica el orden de articulaciones y las matrices inversas idénticas entre cuerpos y piezas, y comprueba que los componentes no duplican las animaciones. La prueba de navegador comprueba la identidad del esqueleto al cambiar piezas.

## Procedencia y límites

Three.js r170 se carga desde jsDelivr y está bajo [licencia MIT](https://github.com/mrdoob/three.js/blob/r170/LICENSE). Todos los modelos y animaciones son activos originales generados por los scripts del repositorio; no se usan texturas, mallas, clips ni diseños de terceros.

Es un prototipo procedural low poly estilizado, no arte final. Las prendas usan perfiles y ocultación por segmentos, no simulación de tela, ajuste individual ni detección de colisiones; las poses extremas pueden mostrar cruces. No se utilizaron herramientas de pago ni había Blender instalado en la VM. La animación se limita a tres demostraciones y no hay armaduras funcionales, criaturas no humanoides ni integración con el juego. El visor necesita Internet para cargar Three.js; los GLB y el generador no dependen del CDN.

## Verificación

`node pruebas.cjs` ejecuta las pruebas de esquema y de los activos generados. Con `servir.py` abierto, ejecuta `python tests/e2e/character_viewer.py` con el intérprete que tenga Playwright y Chromium instalados. Define `TQ_CHARACTER_SCREENSHOTS` para guardar las tres capturas de referencia en un directorio externo al repositorio.
