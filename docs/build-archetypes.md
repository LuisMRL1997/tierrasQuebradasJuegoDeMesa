# Arquetipos y sinergias orientativas

Primera entrega de dominio, en paralelo a la fase 11.1B de interfaz de combate.
El catálogo contiene 47 estilos (incluidas las nueve escuelas y seis estilos
híbridos del Zahorí) y 28 ejemplos de sinergias. Los nombres y los atributos
sugeridos son propuestas de diseño, no decisiones narrativas ni de balance.

- No hay elección obligatoria, desbloqueo, estado persistente, coste o bonus nuevo.
- Un personaje puede mostrar afinidad con varios estilos; no se asigna una clase nueva.
- Cada técnica aprendida, familia de talento adquirida y escuela aprendida aporta
  una evidencia. Subir de rango dentro de una familia no multiplica su evidencia.
- Se ordenan los estilos compatibles antes que los que tienen escuelas incompatibles,
  después por cantidad de evidencias y, en caso de empate positivo, cobertura.
  Una ficha vacía no tiene afinidad con ningún estilo.
- En el Zahorí, las escuelas futuras se separan de las aprendidas; Normalidad y
  Disformidad conservan su incompatibilidad. Los niveles 6/11/16 y las reglas de
  adquisición siguen en el motor de Barión.
- Los atributos de cada estilo son índices de ATTR; son orientativos, no un reparto
  automático ni una evaluación de daño.

## Consultas del servicio de progresión

- `buildProgression.archetypeProfiles(player)`: estilos ordenados con evidencias,
  atributos sugeridos y escuelas pendientes/conflictivas.
- `buildProgression.archetypeAdvice(player, id)`: perfil, siguientes rangos de las
  habilidades y familias de talentos del estilo dentro del repertorio, y sinergias.
  Devuelve null cuando el estilo no pertenece a la clase.
- `inCurrentPool` solo significa que la habilidad pertenece al repertorio actual
  (en particular, la escuela del Zahorí); no garantiza nivel, puntos, rango o
  permiso de aprendizaje. `requirements` y `status` reutilizan el recomendador
  existente; pueden no cubrir todos los requisitos especiales del motor. La
  adquisición sigue consultando y validando las reglas reales.
- Cada sinergia incluye las claves de habilidades y talentos, faltantes y el
  indicador `learned`. Este indica que las piezas están aprendidas, **no** que
  el efecto se encuentre activo ni que la acción sea legal en el combate.
- No modifica `evaluate`, `sort`, la interfaz, el balance ni los guardados.

El siguiente paso es validar rutas de aprendizaje de niveles 1–20 con presupuestos
reales, mejorar los requisitos explicados y completar las sinergias restantes.
La interfaz deberá tratar el estilo como una orientación reversible y permitir
ignorarla sin penalización.

## Pruebas

`node --test tests/unit/build-archetypes.test.mjs`: validación de claves por clase,
identidad híbrida, rangos, requisitos informativos, escuelas y sus incompatibilidades,
sinergias aprendidas, no mutación y conexión con el servicio preexistente.
