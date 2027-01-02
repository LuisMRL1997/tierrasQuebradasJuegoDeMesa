# RT-1: combate en tiempo real en Cazal

La campaña principal experimental abre las Calles de Cazal directamente. Los encuentros suceden en el mismo mapa 3D, sin cargar el tablero ni recolocar al héroe. El Arcanista es la clase inicial. **Archivo por turnos** conserva el acceso a las partidas anteriores durante la migración; no es una segunda modalidad que se pretenda mantener indefinidamente.

## Ejecutar y jugar

1. En `feature/migracion-tiempo-real`, ejecuta `python servir.py` y abre `http://127.0.0.1:8000`.
2. Entra en **En solitario → Campaña**. Mantén pulsado el clic en la escena, Espacio o el gatillo para repetir el ataque básico; en táctil, pulsa el botón de ataque. Los ataques de rivales muestran una señal roja antes del impacto.
3. Cambia de clase desde la cabecera. Abre **Controles y barras** para asignar cualquier técnica disponible a las cuatro ranuras de la barra actual y cambiar sus teclas. Las tres barras comparten los tiempos de reutilización por técnica.
4. En **Suministros**, pulsa otra vez el mismo objeto para cancelar una acción pendiente. Pan, agua, descanso y reparación ralentizan al héroe e impiden correr o atacar. Recibir daño cancela sin gastar el objeto; se consume solo al completar. Las pociones son inmediatas.

| Dispositivo | Movimiento y apuntado | Acciones |
|---|---|---|
| Ordenador | WASD y ratón, independientes | Clic o Espacio: ataque; 1–4: técnicas (configurable); Mayús: correr; Q: barra; R/F: poción/reparación |
| Táctil | Palanca izquierda y toque/arrastre sobre la escena | Arrastra una técnica hasta su objetivo y suelta; un toque usa la última dirección. Botones de ataque, carrera, suministros y barra |
| Mando estándar | Palanca izquierda para moverse, derecha para apuntar | Gatillo derecho: ataque; botones frontales: cuatro ranuras; LB: barra; clic de palanca izquierda: carrera |

## Arquitectura y adaptación

- `clock.mjs` ejecuta pasos de 1/60 s y acepta como máximo 150 ms por actualización. Al ocultar/restaurar la pestaña se descarta el tiempo acumulado. `simulation.mjs` recibe intenciones, resuelve impactos, recursos, IA y recompensas y emite eventos. No importa el DOM ni Three.js. Los comandos locales todavía se ejecutan en el cliente: esta separación no constituye autoridad de servidor.
- `space.mjs` comparte terreno, obstáculos, desniveles y colisionadores con la exploración existente. Los proyectiles comprueban su recorrido entre pasos; un rayo se detiene en el primer rival o sólido. Los impactos comprueban también la diferencia de altura (hasta 0,8 unidades). Los desplazamientos cortos no cruzan obstáculos.
- `app.mjs`, `input.mjs` y `presentation.mjs` conectan intención, escena y HUD. Reutilizan el mapa de Calles, los ensambladores, animaciones, el catálogo de efectos, director musical, estadísticas regionales y diálogos contextuales. Las animaciones no determinan el resultado del combate.
- `balance.mjs` y `kits.mjs` contienen valores provisionales. La salud, FV y resistencia se regeneran. Correr consume resistencia; caminar y el ataque básico no. Los salvamentos se recargan individualmente y los críticos se acumulan solo una vez por ataque, incluso si alcanza a varios enemigos. La protección puede absorber todo el daño de un impacto sin impedir el desgaste.
- Fuerza calcula los presupuestos de equipo y reliquias sin conceder daño; Intelecto calcula el presupuesto de aprendizaje y amplía los FV. Los presupuestos esperan los selectores de equipo y el creador. Astucia aumenta poder y penetración de técnicas; Versatilidad aumenta PS, FV y daño. La Maestría usa los efectos disponibles de cada clase: daño directo para Arcanista (una vez cada tres segundos) y Bárbaro, curación periódica para Teurgo, vitalidad e invocaciones para Zahorí, y protección y durabilidad para Hechicero. La Sobremarcha del Encantador se traduce a enfriamiento del básico de contacto cuando se usa esa familia de armas; el kit inicial es a distancia.
- `store.mjs` guarda posición, PS, FV, durabilidad, bajas, monedas, consumibles y asignaciones en `tq:realtime:cazal:1` (con sufijo por clase salvo para Arcanista). Se guardan los cambios durante la partida y se intenta un último guardado al ocultar o salir de la página. Si otra pestaña modifica el mismo guardado, la pestaña desactualizada no lo sobrescribe y pide recargar; sus cambios locales no se fusionan. Los registros `tq:campaign:*` y `tq-cazal-v5` no se leen ni sobrescriben desde la partida RT. Recargar no revive al héroe; el botón de derrota reinicia explícitamente al héroe en la plaza conservando las bajas.

## Técnicas jugables

| Clase | Kit inicial |
|---|---|
| Arcanista | Desintegrar (primer objetivo), Teletransporte (hasta el obstáculo), Atracción, Repulsión, Corte de vacío y Ráfaga |
| Teurgo | Espiral sagrada, Sanación y Enredadera |
| Zahorí | Bola de fuego, Surf, Pulso eléctrico penetrante, familiar de fuego e Inmolación |
| Hechicero | Lanza viridian y Barrera de Éter temporal |
| Bárbaro | Golpe de Aura, Carga y Furia de área |
| Encantador | Disparo de pulsos y Sobrecarga |

## Límites y próximos pasos

1. Integrar transiciones e interiores, trama y misiones, inventario/equipo de campaña y progresión. RT-1 guarda su propio inventario provisional y no convierte partidas existentes.
2. Ampliar IA y navegación alrededor de esquinas, pruebas de accesibilidad y controles en dispositivos físicos. Algunos rivales pueden quedar bloqueados por geometría; la IA no calcula rutas completas.
3. Añadir protección de aliados y especializaciones; migrar torretas/drones, Senda espectral y los escudos del Hechicero. Vínculo e Imitar del Místico quedan pendientes de un modelo de grupo y no se ofrecen en el selector. Las habilidades, escudos, talentos y reliquias originales siguen en el código por turnos.
4. Diseñar réplica de estado, validación de intenciones y persistencia autoritativa antes de migrar cooperativo. El cooperativo actual sigue por turnos.
5. Validar la migración con el propietario antes de retirar el Archivo provisional o fusionar con `develop`.

## Verificación

- `node scripts/ci/check-line-limits.mjs`: límites aprobados.
- `node pruebas.cjs`: 1561 pruebas aprobadas, 0 fallos. Incluye 14 pruebas RT y los casos anteriores por turnos, sin cambiar sus expectativas de combate.
- `mkdir -p /home/ubuntu/rt1-screenshots` y `TQ_RT_SCREENSHOTS=/home/ubuntu/rt1-screenshots python3 -u tests/e2e/realtime.py`: aprobó en ambos tamaños. Guarda `rt1-escritorio-1440x900.png` y `rt1-tactil-390x844.png`. El recorrido verifica la entrada, el lanzamiento de técnicas, la recompensa en escritorio y el cambio de barra; no sustituye la prueba de gestos y mando en hardware físico.
- `python3 -u tests/e2e/campaign.py` y `python3 -u tests/e2e/expedition.py`: aprobados por la ruta **Archivo por turnos**.
- `python3 -u tests/e2e/exploration.py` no completó el recorrido: esperaba +100 XP y recibió +50. Reproduje la misma discrepancia en la base `a4491f0943815aad6a340ef591af03d4a49beb76`, sin RT-1; no cambié esa expectativa en esta rama.

Los recorridos antiguos de campaña, expedición y exploración entran por **Archivo por turnos**. Es un cambio de navegación deliberado, no de reglas ni de datos.
