# Tierras Quebradas: guía visual de juego

La interfaz debe contestar tres preguntas sin abrir el diario: **¿dónde estoy?, ¿quién actúa?, ¿qué puedo hacer?** Las cartas organizan decisiones existentes: no hay mazo ni robo.

## Sistema visual unificado (Obsidiana y Oro)

Toda la aplicación comparte un lenguaje común definido en [css/tokens.css](css/tokens.css) y aplicado por defecto desde [css/shell.css](css/shell.css):

- **Lienzo y atmósfera.** Fondo obsidiana-pizarra (`#0c1116` con iluminación cenital `#1b2630`) y mapas topográficos sutiles en la portada.
- **Cabecera permanente.** Filete dorado superior con rombo central, emblema `❖` junto a `TIERRAS QUEBRADAS` en serif dorado (`--gold-bright`), subtítulo de contexto en versalitas, botones de navegación (`Reglas`, `Inicio`, `Menú`) con indicador dorado y píldora de estado local (`Sincronizado: Local [Navegador]`).
- **Menú global de ajustes** (`js/ui/menu.mjs`, `css/menu.css`): modal centrado con el modelo de tarjeta oscura enmarcada que ofrece guardar partida activa, cambiar tema de color (Obsidiana y Oro, Esmeralda de Cazal, Zafiro Nocturno, Carmesí Imperial), cambiar fuente y tamaño de letra, alternar idioma de la interfaz (`es`/`en`) y salir al inicio. Sus preferencias se guardan en `tq:prefs`.
- **Modelo de botón primario** (`.primary`, `.btn-primary`, CTA principal de cada flujo): degradado oro bruñido (`--btn-primary-bg`), bisel interior luminoso (`--btn-primary-shadow`), texto oscuro (`#1d150b`) y resplandor cálido en hover.
- **Modelo de botón secundario** (botones por defecto, `.btn-secondary`, acciones de navegación y herramientas): fondo acero-obsidiana (`--btn-secondary-bg`) con doble filete metálico-dorado (`--btn-secondary-shadow`) y texto marfil (`--archive-text`).
- **Modelo de tarjeta oscura enmarcada** (`.save-card`, `.panel`, `.unit`, `.spell-card`, `.talent`, `.shopitem`, `.gear-choice`, tarjetas de pasos del creador): superficie pizarra profunda (`--card-bg`), borde dorado fino (`--gold-line`) y doble marco interior hundido (`--card-frame`). Al estar activa o aprendida, el borde pasa a `--gold-bright` con halo suave.
- **Modelo de tarjeta de pergamino / vitrina** (`.paper-sheet`, cartas de portada `.archive-art figure`, `.duel-status`, `#duel`, paneles de decisión): placa de pergamino cálido (`--card-paper-bg`, `#f3e6cc → #e2cfa8`), texto tinta (`#2a2117`), borde dorado y títulos en serif. Las cartas de héroe combinan retrato enmarcado superior con placa de pergamino inferior.
- **Píldoras de métricas.** Contadores compactos oscuros con insignia numérica dorada a la izquierda y cifras tabulares (`tabular-nums`).

- **Equipo inicial.** Mostrar solo los grados existentes hasta el máximo inicial de Fuerza; la acción de dejar libre la mano secundaria no es un grado. Las opciones de presupuesto insuficiente mantienen el aviso y el estado deshabilitado.

## Presentación gráfica

La única presentación jugable es la 3D. El arte 2D/2.5D (`assets/portraits/`, `assets/arenas/`, miniaturas) se conserva como histórico y no se muestra ni se ofrece como opción. Si 3D falla se avisa y se ofrece reintentar.

## El marco
| Zona | Archivo | Creación | Combate |
| --- | --- | --- | --- |
| Cabecera permanente | Archivo de campañas | Creación · paso | Encuentro, ronda, héroe, PS/FV, acciones, siguiente |
| Superficie | Portada obsidiana + cartas de expedición | Ficha de pergamino fija a la izquierda y decisión a la derecha | Tablero, cartas, grupo o historial |
| Navegación | Nueva expedición, importar, abrir | Paso anterior/siguiente; revisión final | Cambiar vista y terminar turno |
| Pie | Página actual / total | Más detalles del mismo paso | Más contenido de la misma vista |

**Paso** cambia la decisión; **página** cambia cuánto contenido se ve de esa misma decisión. Nunca depender de la rueda del ratón, un gesto oculto o el hover. La cuadrícula táctica es el único mosaico de casillas: no diseñar el resto del juego como un tablero de indicadores.

## Composiciones
- **Inicio.** `En solitario` abre el submenú con `Campaña (Expedición)` y `Juego infinito`; solo la campaña lleva al Archivo. Ambos modos de `Online` y el juego infinito en solitario muestran `Próximamente` y permiten volver. `Tutorial` presenta cuatro pasos desplegables y accesos al manual completo y a la campaña.
- **Biblioteca.** Portada oscura enmarcada en oro con cartas de exploradores en abanico y acciones principales (`+ Nueva expedición`, `Importar partida`). Debajo, cuadrícula de expediciones con el modelo de tarjeta oscura enmarcada, progreso y acceso directo `Abrir`.
- **Creación.** Vista previa 3D en clase, equipo y revisión; apariencia en grupos desplegables; cada paso indica `Obligatorio` u `Opcional`; atajos 1–6 (paso), A/S (anterior/siguiente) y ← → (página). La línea superior muestra los seis pasos (Zahorí elige Talento antes que Habilidades). La banda de expedición encabeza el espacio de trabajo y conserva sus cuatro ranuras al incorporar héroes. A la izquierda, la ficha de pergamino mantiene sus dimensiones al cambiar el personaje: fija retrato 3D, nombre y PS/FV/daño, y desplaza internamente el impacto (`valor base +incremento`), las tres ranuras de equipo inicial y todos los atributos. En pantallas estrechas la ficha se abre desde un botón sin desplazar el espacio de trabajo. Las tarjetas seleccionables conservan el botón `?` de detalle sin cambiar la selección, y la revisión final agrupa las cinco decisiones con accesos para editar o resolver pendientes.
- **Combate.** El encabezado muestra el actor, su clase, las acciones normales y físicas, el alcance, FV, PS y el orden. El turno enemigo invierte la dirección y lleva un borde carmesí. El panel lateral (debajo del tablero en vertical) muestra cuatro acciones numeradas (Habilidades, Consumibles, Descansar y Reparar armadura), con un máximo de cuatro opciones por página, una ✕ roja para cancelar y el pie de `Finalizar turno` e `Historial` a la vista. El número de atajo va arriba a la izquierda y la estrella de favorita arriba a la derecha. Se mueve y se ataca directamente en el tablero. Las casillas doradas indican movimiento; las rojas y la mira indican objetivos de una técnica. Mover y atacar no son fases: se pueden alternar mientras queden acciones. Las confirmaciones y la reproducción se muestran en el panel, sin tapar el tablero. Al resolver una acción, nombrar al origen y al objetivo efectivo: `Vigía → Ada: 8 → 5 PS (−3)`. Los avisos temporales aparecen en una esquina del tablero (máximo dos visibles, unos cuatro segundos, sin captar el clic ni el foco): rojo para vida crítica (30 % o 1 PS), ámbar para FV y armadura, verde para derrotas. No repetir avisos de umbral hasta un nuevo cruce, ni reproducir el historial al reconectar.
- **Diálogo contextual de combate.** Una cartela discreta con nombre del hablante y frase, en la pila existente de avisos, de acento violeta. Dura unos cuatro segundos, no captura foco ni clic, no entra en cola y cede las plazas a los avisos de recursos. Solo cuando se presenta un ataque confirmado; no se recuperan frases de acciones omitidas ni de una reconexión.

En combate, la barra de favoritas ajusta sus ranuras al ancho disponible y
distingue el acceso directo del botón de detalles. Las señales de la arena
diferencian alcance, trayectorias y áreas; el objetivo del encuentro y los
detalles del turno se pueden desplegar sin salir del tablero. Véase
[Fase 11.1B](docs/fase-11-1b-interfaz-combate.md).

## Identidad de clase

Las tarjetas de selección, portada y revisión muestran el nombre de clase sin repetir la energía. En Identidad, el **Códice de clase** reúne fuente de poder, rol, descripción, faceta oscura y riesgo de abuso. El botón `?` conserva el detalle sin cambiar la selección.

Los colores se comparten entre héroes y enemigos: amarillo Teurgo (`#ffda35`), naranja Zahorí (`#ff882e`), verde Hechicero (`#48db86`), azul Arcanista (`#3b82f6`, base `#183d87`), marrón Bárbaro (`#b46a3c`, base `#99572f`), blanco Encantador (`#f4f7fb`, base `#ffffff`) y rosa Místico (`#ff83c6`). El color de clase aparece en la ficha, la ranura del grupo, el encabezado, el panel y las miniaturas. Las unidades sin clase conservan un tema neutro; los indicadores de bando y foco son independientes del tema.

## Señales y estados

| Situación | Señal requerida |
| --- | --- |
| Actor / objetivo | Nombre y bando o etiqueta de turno / casilla seleccionada con confirmación |
| Barras de vida (todas las unidades) | Azul brillante con los PS completos, verde por encima de la mitad, amarillo al 50 % o menos, rojo al 25 % o menos (`js/ui/health-color.mjs`); el número de PS acompaña siempre al color |
| Daño / curación / bloqueo | PS anteriores y posteriores, signo del cambio, texto para efectos sin daño |
| Selección / foco | Borde `--gold-bright` y estado accesible / contorno de teclado independiente (`#65badf`) |
| Vacío / error | Una acción para empezar / mensaje legible que diga qué se conservó |
| Reproducción | Pausa, siguiente y omitir; con movimiento reducido, comenzar en pausa. El control de velocidad 1× / 1.5× / 2× es local y no altera el turno. |

Las recomendaciones de la build usan borde verde (recomendado), naranja (poco compatible), rojo (no recomendado), violeta (obsoleto) o gris (descartado), siempre con el nombre del estado y su motivo en texto. Son avisos: no deshabilitan ningún botón.

## Reglas de ajuste
- Vertical: una decisión por vista, contexto fuera de las páginas. Apaisado bajo: cabecera compacta y tablero dimensionado por la altura disponible. Si las casillas dejan de ser utilizables, cambiar de sector sin modificar coordenadas.
- Paginar textos y catálogos por espacio disponible; nunca resolver el exceso reduciendo toda la interfaz, desactivando zoom u ocultando el único botón que permite continuar.
- Con teclado virtual, conservar el campo en foco y medir la altura visible. Probar nombres largos, cuatro integrantes, cambios de orientación, 200 % de ampliación y navegación completa con teclado.
- Antes de aprobar una pantalla, comprobar tanto *ausencia de overflow del documento* como *acceso a todos sus controles*. Un recorte que hace desaparecer un botón no cuenta como ajuste.

## Prueba cooperativa conectada

La página separada usa los tokens oscuros. Exploración y combate son las
escenas 3D del modo individual, con retratos 3D en la sala.
Las acciones permanecen bloqueadas fuera del turno o sin sincronización.
En pantallas estrechas los paneles se apilan y el área de sala se desplaza
dentro de la ventana sin recortar los controles ni reducir el zoom.

**Descubrimientos en exploración.** Una cartela oscura enmarcada, con categoría y nombre del lugar, mazmorra, pista o secreto. En la parte superior del escenario, sin cubrir el minimapa ni capturar pulsaciones o foco. Una visible durante tres segundos, cola acotada; animación de entrada desactivada con movimiento reducido. No anticipar enemigos, recompensas ni lugares aún no visitados.

La pestaña **Descubrimientos** del mapa y diario organiza los hallazgos por lugar visitado, con texto «Pista» o «Secreto» y su nombre. Solo ofrece consultar el plano de escenarios conocidos en la región; no lleva al jugador al lugar ni muestra cuántos secretos quedan.
