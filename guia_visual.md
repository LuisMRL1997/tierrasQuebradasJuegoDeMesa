# Tierras Quebradas: guía visual de juego

La interfaz debe contestar tres preguntas sin abrir el diario: **¿dónde estoy?, ¿quién actúa?, ¿qué puedo hacer?** Las cartas organizan decisiones existentes: no hay mazo ni robo.

## Sistema visual unificado (Obsidiana y Oro)

Toda la aplicación comparte un lenguaje común definido en [css/tokens.css](css/tokens.css) y aplicado por defecto desde [css/shell.css](css/shell.css):

- **Lienzo y atmósfera.** Fondo obsidiana-pizarra (`#0c1116` con iluminación cenital `#1b2630`) y mapas topográficos sutiles en la portada.
- **Cabecera permanente.** Filete dorado superior con rombo central, emblema `❖` junto a `TIERRAS QUEBRADAS` en serif dorado (`--gold-bright`), subtítulo de contexto en versalitas, botones de navegación (`Reglas`, `Archivo`, `Menú`) con indicador dorado y píldora de estado local (`Sincronizado: Local [Navegador]`).
- **Menú global de ajustes** (`js/ui/menu.mjs`, `css/menu.css`): modal centrado con el modelo de tarjeta oscura enmarcada que ofrece guardar partida activa, cambiar tema de color (Obsidiana y Oro, Esmeralda de Cazal, Zafiro Nocturno, Carmesí Imperial), cambiar fuente y tamaño de letra, alternar idioma de la interfaz (`es`/`en`) y salir al Archivo. Sus preferencias se guardan en `tq:prefs`.
- **Modelo de botón primario** (`.primary`, `.btn-primary`, CTA principal de cada flujo): degradado oro bruñido (`--btn-primary-bg`), bisel interior luminoso (`--btn-primary-shadow`), texto oscuro (`#1d150b`) y resplandor cálido en hover.
- **Modelo de botón secundario** (botones por defecto, `.btn-secondary`, acciones de navegación y herramientas): fondo acero-obsidiana (`--btn-secondary-bg`) con doble filete metálico-dorado (`--btn-secondary-shadow`) y texto marfil (`--archive-text`).
- **Modelo de tarjeta oscura enmarcada** (`.save-card`, `.panel`, `.unit`, `.spell-card`, `.talent`, `.shopitem`, `.gear-choice`, tarjetas de pasos del creador): superficie pizarra profunda (`--card-bg`), borde dorado fino (`--gold-line`) y doble marco interior hundido (`--card-frame`). Al estar activa o aprendida, el borde pasa a `--gold-bright` con halo suave.
- **Modelo de tarjeta de pergamino / vitrina** (`.paper-sheet`, cartas de portada `.archive-art figure`, `.duel-status`, `#duel`, paneles de decisión): placa de pergamino cálido (`--card-paper-bg`, `#f3e6cc → #e2cfa8`), texto tinta (`#2a2117`), borde dorado y títulos en serif. Las cartas de héroe combinan retrato enmarcado superior con placa de pergamino inferior.
- **Píldoras de métricas.** Contadores compactos oscuros con insignia numérica dorada a la izquierda y cifras tabulares (`tabular-nums`).

## El marco
| Zona | Archivo | Creación | Combate |
| --- | --- | --- | --- |
| Cabecera permanente | Archivo de campañas | Creación · paso | Encuentro, ronda, héroe, PS/FV, acciones, siguiente |
| Superficie | Portada obsidiana + cartas de expedición | Ficha de pergamino fija a la izquierda y decisión a la derecha | Tablero, cartas, grupo o historial |
| Navegación | Nueva expedición, importar, abrir | Paso anterior/siguiente; revisión final | Cambiar vista y terminar turno |
| Pie | Página actual / total | Más detalles del mismo paso | Más contenido de la misma vista |

**Paso** cambia la decisión; **página** cambia cuánto contenido se ve de esa misma decisión. Nunca depender de la rueda del ratón, un gesto oculto o el hover. La cuadrícula táctica es el único mosaico de casillas: no diseñar el resto del juego como un tablero de indicadores.

## Tres composiciones
- **Biblioteca.** Portada oscura enmarcada en oro con cartas de exploradores en abanico y acciones principales (`+ Nueva expedición`, `Importar partida`). Debajo, cuadrícula de expediciones con el modelo de tarjeta oscura enmarcada, progreso y acceso directo `Abrir`.
- **Creación.** Barra superior de 6 pasos (respetando el orden de Zahorí: Talento antes que Habilidades), columna izquierda fija con la **ficha de pergamino y tarjeta de impacto (`valor base +incremento`) arriba** y la lista del grupo (`1–4`) debajo, y área principal derecha con tarjetas clicables sin `<select>`. Cada tarjeta seleccionable (clase, atributo, habilidad, talento y ranura de equipo) incluye un botón `?` en la esquina superior derecha que abre su detalle completo bajo demanda (`#infoDialog`) sin alterar la selección actual, reduciendo el texto redundante en las tarjetas. El documento nunca genera scroll; si un paso o la columna lateral exceden la altura disponible, solo se desplazan sus contenedores internos conservando su posición tras cada cambio. La revisión final agrupa las cinco decisiones con accesos directos para editar o resolver pendientes.
- **Combate.** Los PS junto a «Tu turno» son del actor actual. Sobre el tablero se muestra una **barra de 5 fases** (`Inicio · Recarga de FV` → `Movimiento` → `Acción · Combate` → `Reacción · Aura` → `Fin de turno`) con la fase activa en oro bruñido y las completadas en verde esmeralda. A la derecha del tablero se muestran la tarjeta de orden (`Turno actual → Siguiente`) y el **panel guiado de fase** con los botones reales del motor (desplazamiento, técnicas/ataques, soporte/objetos y resumen final con `Confirmar y Pasar Turno`), sin alterar las reglas ni generar scroll del documento. Al resolver una acción, nombrar al origen y al objetivo efectivo: `Vigía → Ada: 8 → 5 PS (−3)`. El historial conserva los detalles narrativos. El siguiente actor no es necesariamente del bando contrario.

## Señales y estados

| Situación | Señal requerida |
| --- | --- |
| Actor / objetivo | Nombre y bando o etiqueta de turno / casilla seleccionada con confirmación |
| Daño / curación / bloqueo | PS anteriores y posteriores, signo del cambio, texto para efectos sin daño |
| Selección / foco | Borde `--gold-bright` y estado accesible / contorno de teclado independiente (`#65badf`) |
| Vacío / error | Una acción para empezar / mensaje legible que diga qué se conservó |
| Reproducción | Pausa, siguiente y omitir; con movimiento reducido, comenzar en pausa |

## Reglas de ajuste
- Vertical: una decisión por vista, contexto fuera de las páginas. Apaisado bajo: cabecera compacta y tablero dimensionado por la altura disponible. Si las casillas dejan de ser utilizables, cambiar de sector sin modificar coordenadas.
- Paginar textos y catálogos por espacio disponible; nunca resolver el exceso reduciendo toda la interfaz, desactivando zoom u ocultando el único botón que permite continuar.
- Con teclado virtual, conservar el campo en foco y medir la altura visible. Probar nombres largos, cuatro integrantes, cambios de orientación, 200 % de ampliación y navegación completa con teclado.
- Antes de aprobar una pantalla, comprobar tanto *ausencia de overflow del documento* como *acceso a todos sus controles*. Un recorte que hace desaparecer un botón no cuenta como ajuste.
