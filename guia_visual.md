# Cazal: guía visual de juego

La interfaz debe contestar tres preguntas sin abrir el diario: **¿dónde estoy?, ¿quién actúa?, ¿qué puedo hacer?** Las cartas organizan decisiones existentes: no hay mazo ni robo.

## El marco
| Zona | Archivo | Creación | Combate |
| --- | --- | --- | --- |
| Cabecera permanente | Archivo de campañas | Creación · paso | Encuentro, ronda, héroe, PS/FV, acciones, siguiente |
| Superficie | Portada de expedición y grupo | Ficha del héroe y decisión actual | Tablero, cartas, grupo o historial |
| Navegación | Abrir, nueva, importar | Paso anterior/siguiente; revisión final | Cambiar vista y terminar turno |
| Pie | Página actual / total | Más detalles del mismo paso | Más contenido de la misma vista |

**Paso** cambia la decisión; **página** cambia cuánto contenido se ve de esa misma decisión. Nunca depender de la rueda del ratón, un gesto oculto o el hover. La cuadrícula táctica es el único mosaico de casillas: no diseñar el resto del juego como un tablero de indicadores.

## Tres composiciones
- **Biblioteca.** La portada de papel contrasta con el marco metálico. Sin partidas, la acción principal es crear; con partidas, continuar. La carta de cada expedición reúne fase, misión y retratos antes del botón Abrir.
- **Creación.** Leer de arriba abajo: retrato → nombre y clase → PS/FV/daño → decisión. Inspeccionar una habilidad no la compra. La revisión lleva al héroe y al paso que falta; no usar mensajes genéricos como «datos incompletos».
- **Combate.** Los PS junto a «Tu turno» son del actor actual. Al resolver una acción, nombrar al origen y al objetivo efectivo: `Vigía → Ada: 8 → 5 PS (−3)`. El historial conserva los detalles narrativos. El siguiente actor no es necesariamente del bando contrario.

## Material, tipografía y señales
Tokens de papel, metal, tinta, cobre, señal y separación: [css/tokens.css](css/tokens.css). Los tonos de clase y retratos proceden de los catálogos; mantener sus identificadores. Títulos en serif, instrucciones en tipografía de lectura y cifras tabulares para que los PS no salten de posición.

| Situación | Señal requerida |
| --- | --- |
| Actor / objetivo | Nombre y bando o etiqueta de turno / casilla seleccionada con confirmación |
| Daño / curación / bloqueo | PS anteriores y posteriores, signo del cambio, texto para efectos sin daño |
| Selección / foco | Botón marcado y estado accesible / contorno de teclado independiente |
| Vacío / error | Una acción para empezar / mensaje legible que diga qué se conservó |
| Reproducción | Pausa, siguiente y omitir; con movimiento reducido, comenzar en pausa |

## Reglas de ajuste
- Vertical: una decisión por vista, contexto fuera de las páginas. Apaisado bajo: cabecera compacta y tablero dimensionado por la altura disponible. Si las casillas dejan de ser utilizables, cambiar de sector sin modificar coordenadas.
- Paginar textos y catálogos por espacio disponible; nunca resolver el exceso reduciendo toda la interfaz, desactivando zoom u ocultando el único botón que permite continuar.
- Con teclado virtual, conservar el campo en foco y medir la altura visible. Probar nombres largos, cuatro integrantes, cambios de orientación, 200 % de ampliación y navegación completa con teclado.
- Antes de aprobar una pantalla, comprobar tanto *ausencia de overflow del documento* como *acceso a todos sus controles*. Un recorte que hace desaparecer un botón no cuenta como ajuste.
