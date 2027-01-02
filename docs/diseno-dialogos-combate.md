# Diálogos contextuales de combate

Los enemigos humanos tienen opiniones, temores, resentimientos e intereses propios. Sus frases no representan verdades objetivas del mundo. Los animales, hombres rata y demás criaturas salvajes no hablan como humanos.

## Catálogo inicial

En `js/data/combat-barks.mjs` se define una voz por `foeKind` humano: malandro (resentimiento y necesidad), navajero (provocación), ladrón (beneficio), matón con palanca (intimidación) y mafioso (autoridad). Cada uno tiene al menos dos frases por cada una de las siete clases. Añadir variantes propias de su personalidad, no copiar las mismas frases en todos. Las clases se identifican por claves estables, aunque cambie su nombre visible.

Cuando se dirige a un héroe se usan los tokens `{clase}`, `{desdichado}` y `{estupido}` cuando corresponda. El presentador los adapta al cuerpo masculino/femenino elegido en el creador (`appearance3d.body`); si no consta, usa una expresión neutra. No deducir sexo por el nombre. El token `{hambre}` concuerda con el cuerpo del hablante si consta; de lo contrario usa «pasando hambre». No se presupone el sexo de los enemigos sin apariencia propia. No hacer afirmaciones falsas sobre el equipamiento o compañeros presentes; las voces pueden expresar prejuicios del personaje.

## Cuándo aparece

Se adapta el ataque básico o mágico confirmado de un humano catalogado contra un miembro del grupo, incluido un impacto absorbido, usando el destinatario efectivo del registro (si alguien intercepta, se dirige a él). Se muestra al comenzar la reproducción del golpe. No hablan los animales ni se dispara por movimiento, curación, daño periódico, invocaciones, carga de partida o pasos omitidos. Si hay avisos más importantes, se descarta la frase en vez de acumularla.

El muestreo (~25 % de ataques elegibles) usa un hash local de los datos del evento, sin consumir azar jugable. Hay al menos 6,5 segundos entre frases, un máximo de dos por hablante y no se repite un texto durante la sesión del combate. La disponibilidad visual y el reloj son locales, por lo que jugadores en línea pueden ver distintos subconjuntos. No se escriben campos en partidas ni se añaden mensajes al servidor. La cartela se mantiene 4,2 segundos sin bloquear el combate.

## Futuro combate en tiempo real

El catálogo y la concordancia no dependen de los turnos. El adaptador actual lee el registro confirmado; otro motor podrá entregar la identidad del atacante, la del objetivo y el evento de ataque con identificador suficientemente variable al presentador. No se necesitan cambios en las reglas para añadir voces.
