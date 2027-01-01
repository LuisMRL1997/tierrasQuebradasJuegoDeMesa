# Teurgo: Poder del sacrificio

Los requisitos y nuevos rangos se documentan en [progresión del Teurgo](teurgo-progression.md). En caso de diferencia, prevalece esa tabla de progresión.

El Teurgo (ID estable `aruspice`) domina la Radiancia, la sanación, las transformaciones y el sufrimiento. La nueva innata premia administrar la propia salud, sin añadir una barra de recurso ni reemplazar la maestría o las formas animales.

## Reglas

- **Poder del sacrificio:** por cada 5 PS faltantes, +1 de Poder de habilidad mientras el Teurgo esté vivo. Se recalcula a partir de los PS actuales y máximos efectivos; curarse reduce el bono. No se almacena ni acumula.
- **Martirio I / II:** sustituye el divisor de 5 por 4 / 3, respectivamente. Martirio III añade +1 Poder de habilidad con menos de la mitad de los PS máximos. Cada mejora necesita el rango anterior y un punto de talento.
- **Entereza I–V:** +2 Aguante por rango, hasta +10 Aguante total, sin gastar los puntos de atributos asignables. Cada rango necesita el anterior.
- El Poder de habilidad mantiene los componentes existentes (Astucia individual o de área, Versatilidad y bonos generales de reliquias aplicables) y suma el Poder del sacrificio. No se añade a golpes normales. Las habilidades de sanación directas y las de área lo aplican una sola vez; la Semilla vital conserva el valor de la siembra.
- Los drenajes que sanan en función del daño infligido no reciben un bono extra por segunda vez; se mantiene la regeneración automática, maestría, mantenimiento y efectos pasivos históricos.
- El Místico que toma prestada una técnica no obtiene la innata del Teurgo; utiliza su propio Poder de habilidad.
- Se conserva la versión del formato de guardado y se añaden campos opcionales de combate. No se cambian los identificadores de clase ni de hechizos. No se modifica la transformación en lobo, oso o tigre ni su repertorio.

La ficha de combate muestra el bono actual y las descripciones de las habilidades que escalan muestran el Poder de habilidad total.

## Pendiente

La habilidad histórica Sacrificio y el talento Carne viva se mantienen. Los costes, daños y duraciones de las nuevas habilidades son provisionales. No se incluye Maestro de las formas ni se modifica el coste de transformación.

## Expansión de sacrificio, pecado y naturaleza

- Forma de ciervo I concede una acción reservada de movimiento al inicio de cada turno.
  II suma dos casillas solamente a esa acción, que se gasta antes de las normales. No
  modifica el alcance de otras habilidades. Ciervo III aumenta esa acción exclusiva en 4 casillas; Adaptación III permite dos usos gratuitos por tipo de transformación.
- Transfusión de poder: 3 PS, 1 FV, sin acción, una vez por turno; +1 sufrimiento
  propio y +nivel +1 Poder de habilidad durante este turno.
- Rezo desesperado: 4 PS, sin acción/FV, una vez por encuentro; reactiva la última
  habilidad aprendida y usada con límite por turno (no definitivas ni límites por combate).
- Consagración: 3 PS y coste normal de acción/FV; una vez por turno. Daña enemigos
  y sana a otros aliados dentro del radio. Rango 1–5: radio 1/1/2/2/3 y base 2–6.
- Campo de hierba: un lanzamiento manual por encuentro, un campo activo por Teurgo,
  dos rondas (la actual y la siguiente). Sana a aliados al comenzar su turno.
  El radio aumenta en los niveles 3 y 5. Potencia de curación fijada al crearse.
- Semillas drenadoras: consume acción/FV, cuerpo a cuerpo, sin daño; requiere
  Campo de hierba. La muerte del marcado crea un campo si su dueño sigue vivo
  y no tiene uno activo. No consume el lanzamiento manual.
- Tentar: requiere Expiación; una vez por turno. Si el enemigo ya fue expiado,
  permite una nueva Expiación; si no, añade daño base a la próxima. Nunca reinicia
  el límite personal de Expiación por turno.
- Florecimiento sagrado: primera Consagración manual de cada encuentro, crea
  un campo si está aprendido y no hay otro activo. Rito fúnebre: primera baja
  causada por el Teurgo, Consagración gratuita centrada en el enemigo.
- Última voluntad I–III: al caer por primera vez, Consagración, campo y Herbal
  respectivamente con aprendizaje requerido y límites normales respetados.
  La Herbal póstuma permanece dos rondas, sana al final de cada una y no necesita vínculo
  con un héroe vivo. Las Consagraciones automáticas no encadenan Rito fúnebre.
- Jardín vital I–II conserva los IDs y efectos del antiguo talento Campo de hierba I–II.
  Todos los costes, daños y radios nuevos son provisionales y quedan para balance.
- La expansión de recursos, campos y límites pertenece al Teurgo nativo: el Místico no toma prestadas estas seis habilidades por Vínculo.
- Las nuevas acciones se integran en el motor local; no amplían todavía la lista pública de comandos multijugador.
