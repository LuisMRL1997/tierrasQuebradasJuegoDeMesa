# Diseño de recompensas de Tierras Quebradas

**Estado:** diseño v0.3: filosofía de recompensas, creación de objetos temáticos y mínimo de libros aprobados; cantidades económicas y propuestas narrativas pendientes de balance.  
**Ámbito:** campaña urbana, combates, misiones y exploración; primer ejemplo: distrito inicial de Cazal.  
**Guía normativa para agentes:** al crear misiones, combates, jefes o secretos nuevos, aplicar estas reglas de forma autónoma sin pedir a Luis el diseño de cada objeto. Las cifras orientativas y los cambios de sistemas generales necesitan aprobación separada.

## 1. Objetivos

- Que superar un combate, ayudar a alguien o descubrir un secreto se sienta gratificante.
- Que el jugador pueda progresar por rutas distintas: historia principal, misiones secundarias, combate y exploración.
- Que el esfuerzo, el riesgo, la dificultad y la profundidad del descubrimiento determinen el valor de la recompensa más que una tirada arbitraria.
- Que los objetos tengan sentido en el mundo: una rata no lleva una bolsa de monedas; su guarida puede contener restos, objetos perdidos o materiales valiosos. Los humanos pueden portar dinero, armas o mercancías.
- Que las recompensas den opciones de construcción del personaje, no una única build obligatoria.
- Que los secretos y los jefes opcionales sean atractivos, pero no necesarios para completar la campaña.
- Que el dinero tenga usos reales y el jugador deba elegir qué comprar, sin obligarle a repetir combates.
- Que solitario y cooperativo tengan oportunidades equivalentes por personaje, sin multiplicar piezas únicas.

## 2. Qué existe actualmente

| Sistema | Comportamiento actual |
| --- | --- |
| Experiencia | Cada victoria sube un nivel a todo el grupo; `XP_PER_LEVEL = 100` expresa ese nivel en el informe, no es todavía una barra acumulativa independiente. |
| Progresión por nivel | Un punto de atributo (dos en niveles múltiplos de cinco), un punto de talento y elección de rasgo grupal cada tres niveles según las reglas vigentes. |
| Botín genérico histórico | Una recompensa: reliquia (50 %), manual de atributo (40 %) o libro de talentos (10 %). |
| Encuentros regionales | Monedas según composición/grupo y nivel medio; ciertas zonas tienen una tabla especial de botín. |
| Misiones regionales | Recompensa fija de libro o pieza única, sin XP ni monedas en su informe actual. |
| Basureros | Un único sorteo por contenedor: pan 35 %, cuchillo 20 %, poción de vida 15 %, monedas (1–5) 30 %. |
| Economía inicial | Pan 3 monedas, poción de vida 6, agua 3, poción de Voluntad 4, gel congelante 5. |
| Reparto | En solitario, oro común y elección del destinatario; en cooperativo, carteras, reparto de oro de combate y votación del botín; el basurero pertenece a quien lo registra. |

Un libro de atributo aporta +1 permanente; el de Intelecto aporta también un punto de habilidad según su descripción vigente. El libro de talentos concede un punto de talento. Por tanto, son recompensas de progresión permanente, no consumibles de uso frecuente.

**Importante:** la tabla genérica histórica no tiene una categoría «sin objeto», mientras que la región ya utiliza botín específico. No extender automáticamente los porcentajes genéricos a cada combate del mundo abierto.

## 3. Familias de recompensas

| Familia | Función | Dónde encaja |
| --- | --- | --- |
| Experiencia | Aprendizaje y progreso compartido | Combates, hitos y misiones relevantes una vez aprobado el sistema acumulativo |
| Monedas | Libertad de compra y preparación | Pagos, recompensas humanas, cajas, venta de objetos |
| Consumibles | Recuperación y preparación de próximos combates | Combates comunes, ayuda de ciudadanos, provisiones |
| Arrojadizas | Opciones tácticas de un solo uso/reservas; respetar las bolsas y munición del motor | Asaltantes, armerías, cajas y escondites |
| Armas y armaduras comunes | Alternativas de equipo, adecuadas al nivel | Tiendas, botines humanos y encargos |
| Equipo único | Identidad de build; efectos situacionales o alternativas interesantes | Jefes, misiones memorables y secretos difíciles |
| Reliquias | Sinergias y modificadores de juego | Encuentros especiales, secretos relevantes, algunos comerciantes |
| Manuales de atributo | Crecimiento permanente de un personaje | Misiones importantes, secretos difíciles, hitos; al menos una fuente garantizada por sección |
| Libros de talentos | Punto permanente para elegir talento | Muy escasos: jefes o grandes hitos |
| Información | Entender Cazal, descubrir pistas y opciones | Conversaciones, cartas, diarios, secretos narrativos |
| Accesos y servicios | Nuevas rutas, comercio, descanso u oportunidades | Resoluciones de conflictos y misiones de exploración |

Una recompensa puede combinar familias, pero no necesita incluirlas todas. Una pista narrativa significativa no tiene que dar dinero cada vez; un secreto que exige esfuerzo debe aportar valor real, material o funcional.

## 4. Clasificación por valor

No implica introducir colores de rareza, un inventario nuevo ni un sistema de crafting. Es una clasificación para diseñadores.

| Nivel de recompensa | Ejemplos | Regla de uso |
| --- | --- | --- |
| I — cotidiana | Pan, agua, cuchillo, 1–5 monedas | Frecuente; pequeñas ayudas, basureros o descubrimientos fáciles |
| II — útil | Poción, varios consumibles, dinero para preparar otro combate, equipo ordinario | Encuentro común, encargo corto, escondite real |
| III — notable | Reliquia, arma o armadura poco habitual, recompensa monetaria importante | Combate exigente, misión con varias etapas, secreto bien escondido |
| IV — excepcional | Equipo único, manual permanente, libro de talentos | Jefe o misión especialmente significativa; no por cada pelea |

Los niveles III y IV no son necesariamente un aumento de daño: un arma única puede ofrecer una interacción táctica distinta y seguir teniendo desventajas frente a otras armas.

### 4.1 Filosofía del equipamiento

El equipo especial debe construirse a partir de las armas y armaduras básicas del catálogo, incluyendo armas de una mano, dos manos, mano izquierda y ropa. Mantener su identidad, requisitos y estadísticas fundamentales; añadir un beneficio pequeño y temático o combinar características de dos piezas básicas sin convertir el progreso en una escalada constante de daño.

- **Armas:** una pieza única conserva el daño, alcance, manos y mecánica de su modelo base; puede añadir una habilidad pasiva o activa relacionada con su procedencia. Ejemplo: **Colmillo de serpiente pequeño**, la daga básica de 1 de daño, con su aceleración del crítico y la capacidad de invocar una serpiente aliada (recarga actual de 5 rondas). No acumular dos veces el efecto base.
- **Armaduras:** se pueden combinar propiedades de dos prendas iniciales. Ejemplo: **Pechera de piel de cocodrilo**, con 3 de protección, 3 de durabilidad y **+2 Versatilidad**; conserva el requisito 0. La Versatilidad se aplica mientras la armadura no esté rota, conforme a las reglas del equipo.
- **Guantes y botas:** son espacios adicionales de equipamiento. Pueden otorgar estadísticas permitidas, protección, reducción de daño o beneficios tácticos. Las piezas de cocodrilo existentes conservan +1 protección y +2 Pericia (guantes) y +1 protección y +1 movimiento (botas).
- **Restricción obligatoria:** ninguna prenda, armadura, accesorio ni reliquia concede Fuerza ni Intelecto, ni directa ni indirectamente mediante puntos equivalentes a esas estadísticas. Sí pueden conceder Agilidad, Astucia, Aguante, Espíritu, Versatilidad, Suerte, Maestría y Pericia, así como protección y otros efectos. Los manuales permanentes de Fuerza e Intelecto sí están permitidos.
- Utilizar nombres, materiales y efectos coherentes con el encuentro o misión que entrega la pieza. No generar equipo único sin vínculo con el mundo.
- Conservar los identificadores de catálogo y de guardado al rebalancear objetos existentes. No conceder de nuevo un objeto ya obtenido.

### 4.2 Procedimiento obligatorio para diseñar un botín temático

Al crear o ampliar una misión, encuentro o secreto, el agente responsable debe diseñar también su recompensa. No esperar una lista exhaustiva de objetos ya definidos por Luis.

1. **Leer el contexto.** Identificar la criatura, persona, hábitat, facción, materiales y conflicto. El premio tiene que parecer algo que pertenece a ese sitio o que alguien de allí puede haber fabricado, recuperado o entregado.
2. **Elegir la familia y el valor del premio.** Una tarea sencilla puede pagar monedas o provisiones; una misión memorable, combate especial o jefe puede dar armas, mano izquierda, armaduras, guantes, botas, reliquias o manuales, según su tema. No limitar automáticamente un jefe a ropa.
3. **Elegir una pieza inicial de referencia.** Para arma o armadura especial, partir de la pieza existente más cercana. Conservar categoría, manejo, presupuesto y características fundamentales. Hacerla **un poco mejor**, por ejemplo añadiendo una estadística permitida, un efecto especial o combinando propiedades de dos piezas básicas. Evitar sumar mejoras grandes en todas sus dimensiones. Guantes y botas no requieren una prenda inicial equivalente: deben seguir el presupuesto de las armaduras y accesorios ya existentes.
4. **Diseñar nombre, apariencia y efecto conjuntamente.** El nombre y modelo/icono deben reconocer la fuente del botín: un colmillo convertido en daga, piel de cocodrilo como cuero de protección, mandíbula como reliquia de agarre. Adaptar o reutilizar el modelo base con materiales, silueta o detalles distintivos cuando proceda; no usar un modelo visualmente ajeno al objeto. Las reliquias que no tienen representación 3D equipada deben usar un icono temático; un futuro modelo sigue la misma filosofía. Si hay que crear arte, integrarlo con el catálogo 3D y su flujo de trabajo actual.
5. **Diseñar el efecto en función del origen y de una utilidad táctica concreta.** Elegir un efecto que evoque el comportamiento, material o historia del objeto: serpiente → invocación o veneno, mandíbula → agarre/inmovilización, piel → protección. Estos son ejemplos, no una lista de efectos obligatorios. Los objetos humanos también deben corresponder a su oficio, facción o situación. Respetar la prohibición de Fuerza e Intelecto y el presupuesto de balance; en reliquias, preferir efectos que cambien decisiones.
6. **Definir entrega y límites.** Indicar si el premio es fijo o una alternativa de una tabla ponderada, cantidad por grupo, condición, probabilidad, recarga, duración, objetivo y restricciones. El efecto no debe equivocarse de portador ni activarse repetidamente por una cadena de daño; impedir duplicación tras recarga o reconexión.
7. **Integrar y verificar.** Registrar la pieza y su descripción en catálogos, equipamiento, inventario, arte y tabla de recompensas según corresponda; crear pruebas del efecto, obtención, reparto y persistencia. Usar identificadores existentes sin renumerar y verificar en solitario y cooperativo. Si una mecánica no existe, preferir una herramienta vigente o justificar su nueva implementación.

Ejemplos de aplicación (patrones reutilizables, no nuevas misiones exigidas):

| Procedencia | Nombre y apariencia | Base y mejora temática |
| --- | --- | --- |
| Misión de serpientes | Colmillo de serpiente pequeño: daga con hoja en forma de colmillo | Daga inicial (1 daño y su efecto crítico) + invocación de serpiente. |
| Jefe cocodrilo | Pechera de piel de cocodrilo: chaleco de cuero escamoso | Chaleco estándar (3 protección, 3 durabilidad) + 2 Versatilidad. |
| Jefe cocodrilo | Mandíbula de cocodrilo: reliquia con mandíbula y dientes reconocibles | +1 Maestría; su mordida se traduce en inmovilización una vez por combate. |
| Encargo de un policía (ejemplo) | Equipo de servicio con distintivo humano de la ciudad | Una pieza inicial apropiada con una pequeña mejora de protección o control. No inventar una misión solo por este ejemplo. |

### 4.3 Reliquias: efectos que cambian cómo se juega

Las reliquias son espacios limitados; su capacidad aumenta con la Fuerza según la regla vigente. Por ello, deben ser especialmente interesantes, crear sinergias y permitir decisiones entre builds. Pueden conceder estadísticas permitidas, pero priorizar efectos distintos de un simple aumento numérico:

- Una vez cada dos turnos, un ataque desgasta un punto adicional de armadura.
- Al inicio del turno, drenar salud de un enemigo y sanar al portador.
- Recuperar un punto de Fuerza de Voluntad una vez por turno o bajo una condición.
- Aumentar el daño de las armas arrojadizas.
- Otorgar una acción adicional o casillas de movimiento, con límites, condición o recarga apropiados.
- Invocar una criatura aliada ligada al origen del objeto.

Son ejemplos para inspirar futuras reliquias, no un listado cerrado ni una obligación de implementar todos los efectos. Definir disparador, objetivo, límite, recarga, interacción con invocaciones y prevención de bucles; mostrar todas las reglas al jugador. No confundir Fuerza de Voluntad con Fuerza.

Las prendas y reliquias existentes se ajustan a la restricción de atributos: Guantelete del Coloso (+2 Pericia, conserva +1 daño con armas); Cristal de la Clarividencia (+2 Maestría, +1 Astucia); Garra del Saqueador (+1 Agilidad, +1 Pericia, conserva su robo de PS); Insignia del Veterano (+1 Espíritu, +1 Aguante, +1 Pericia y +1 Versatilidad). Se mantienen sus claves y demás propiedades. Al cargar un guardado anterior, si dependía de esos puntos de Fuerza o Intelecto para equipar armas o aprender habilidades, se ajusta el equipo/rango al presupuesto legal y se informa en el registro. No se eliminan las reliquias ni los atributos permanentes o libros ya consumidos.

## 5. Recompensas de combate

### 5.1 Criterios

- El pago base debe ser predecible en encuentros normales; el botín especial puede tener variación temática.
- La dificultad se mide respecto al grupo: composición, acciones, alcance, estados, terreno y recursos que previsiblemente consume; no solo cantidad de enemigos o PS.
- No pagar por invocaciones, torretas, esqueletos o refuerzos generados repetidamente durante la misma batalla. La recompensa se determina por el encuentro previsto y su resolución.
- No recompensar exclusivamente el número de bajas ni el último golpe; protección, control, apoyo y objetivos alternativos deben ser igualmente válidos.
- Si en el futuro hay objetivos de supervivencia, rescate o retirada, un éxito válido podrá recibir recompensa aunque queden enemigos vivos.
- El botín de jefes debe estar garantizado al vencer, aunque pueda variar la pieza concreta; derrotar a un jefe opcional no debería producir únicamente un consumible común. Las tablas pueden mezclar familias de equipo y reliquias temáticas sin entregar todas las alternativas simultáneamente.
- No entregar botín de victoria por derrota, repetición fallida o entrenamiento que no lo autorice expresamente.

### 5.2 Guía cuantitativa provisional para el distrito inicial

Valores de **monedas por personaje** como referencia de diseño, no cambios a los encuentros actuales. Para pagos compartidos nuevos, el total es la cantidad por personaje multiplicada por el tamaño del grupo. Los precios se contrastarán en partidas reales.

| Encuentro | Monedas/participante propuestas | Botín esperado | XP futura de referencia |
| --- | ---: | --- | ---: |
| Fauna o encuentro fácil | 2–5 | Provisión, material o nada adicional; alguna zona excepcional tiene botín propio | 15–20 |
| Encuentro urbano normal | 5–8 | Monedas, munición o consumible acorde con los adversarios | 25–35 |
| Encuentro peligroso / élite | 8–12 | Al menos una recompensa útil o notable para el grupo | 40–50 |
| Jefe opcional | 12–20 | Una pieza excepcional o selección temática garantizada para el grupo | 60–80 |
| Jefe/hito principal | 15–25 | Recompensa fija significativa y progreso de historia | 60–100 |

No aplicar estas bandas a todos los distritos posteriores mediante multiplicadores infinitos. Revisar el coste real de tiendas, reparaciones, descanso y consumibles primero. El oro no tiene que crecer exponencialmente con el nivel.

## 6. Recompensas de misiones

La misión debe remunerar **su objetivo**, no repetir el botín del combate que ya concedió dinero y objetos.

| Tipo | Recompensa recomendada | Monedas/personaje orientativas | XP futura |
| --- | --- | ---: | ---: |
| Ayuda pequeña: entregar, recoger, avisar | Pago o consumible; información útil | 3–5 | 10–15 |
| Investigación o exploración | Pago, información, acceso o pieza útil | 5–8 | 20–30 |
| Encargo peligroso | Pago y recompensa temática fija si procede | 6–12 | 25–40 |
| Misión con varias etapas | Equipo, reliquia, acceso o manual selectivo | 8–15 | 40–60 |
| Hito narrativo importante | Progreso, accesos y recompensa significativa adaptada al capítulo | Según guion | 60–100 |

- El pago de una misión puede ser fijo. No hace falta añadir azar a todos los encargos.
- No todas las misiones necesitan entregar monedas **y** objeto **y** XP elevada. Usar la recompensa que encaje.
- Una misión breve de hablar con tres personas no debería conceder un libro de talentos.
- Al llegar a un destino o encontrar una pista importante se puede avanzar narrativa sin entregar un premio material adicional.
- Una misión que pide matar un enemigo debe poder reconocer una victoria anterior, con arreglo al objetivo y las reglas del juego.
- No forzar al jugador a elegir entre una respuesta compasiva y una pérdida desproporcionada de poder; las decisiones pueden alterar los beneficios de forma coherente.
- Una recompensa de información no debe revelar automáticamente secretos desconocidos en el mapa.

## 7. Exploración y secretos

| Descubrimiento | Recompensa preferente |
| --- | --- |
| Basurero, caja corriente | Tabla cotidiana; preservar los basureros existentes |
| Objeto ambiental sencillo | Descripción o una pista, sin premio artificial |
| Escondite pequeño | 1–2 consumibles, arrojadizas o dinero moderado |
| Secreto con pistas en lugares separados | Recompensa notable garantizada: una reliquia, equipo o pago significativo |
| Guarida especial o secreto de alto riesgo | Pieza única, manual o recompensa notable según dificultad; no siempre requiere combate |
| Atajo o acceso oculto | El acceso es el premio si ahorra tiempo o abre oportunidades; puede incluir un objeto temático |

Una pista debe ser comprensible después de descubrir el secreto. Evitar cofres completamente aleatorios que permitan recargar hasta obtener un libro.

Para Cazal, proponer 4–6 hallazgos nuevos: 2 cotidianos/útiles, 1–2 notables y como máximo 1 excepcional de exploración en esta tanda. Los jefes y las misiones existentes ya aportan recompensas excepcionales, de modo que no hay que llenar el distrito de libros o piezas únicas.

## 8. Aplicación concreta a Cazal

### 8.1 Encuentros existentes (mantener por ahora)

Monedas de grupo a nivel medio 1, según las definiciones actuales. Los encuentros normales añaden `nivel medio - 1` al total, al igual que los jefes; los valores de esta tabla no incluyen ese aumento.

| Encuentro | 1 personaje | 4 personajes | Botín vigente |
| --- | ---: | ---: | --- |
| Serpientes | 3 | 12 | Ninguna tirada especial; la daga es recompensa de su misión |
| Ratas del basurero | 5 | 20 | Una de tres reliquias temáticas de rata |
| Malandros del sur | 10 | 25 | Sin tabla especial |
| Ladrones del oeste | 10 | 25 | Sin tabla especial |
| Matones del este | 12 | 30 | Sin tabla especial |
| Cocodrilo | 12 | 48 | Una de cuatro recompensas temáticas: pechera, guantes, botas o Mandíbula de cocodrilo (25 % cada una) |
| Mafioso | 18 | 72 | Un libro de talentos |

El oro de las bandas puede representar dinero y mercancía recuperada; el de las bestias, bienes recuperados del entorno, no necesariamente monedas en sus cuerpos.

### 8.2 Ejemplos de referencia: serpientes y cocodrilo

- Serpientes: una misión entrega el Colmillo de serpiente pequeño. El arma deriva de una daga inicial, y su efecto de invocar una serpiente recuerda el origen de la recompensa; no se duplica como botín de victoria.
- Cocodrilo: al vencerlo, el grupo recibe **una** de cuatro piezas con el mismo peso (25 % cada una). No repetir el sorteo ni multiplicarlo por participante.

| Pieza | Tipo | Beneficio |
| --- | --- | --- |
| Pechera de piel de cocodrilo | Armadura | 3 protección, 3 durabilidad, +2 Versatilidad. |
| Guantes de piel de cocodrilo | Accesorio | +1 protección y +2 Pericia. |
| Botas de piel de cocodrilo | Accesorio | +1 protección y +1 movimiento. |
| Mandíbula de cocodrilo | Reliquia regional | +1 Maestría. Una vez por combate, el primer ataque que cause pérdida de PS a un enemigo que sobreviva lo inmoviliza durante su próximo turno. Puede atacar desde su posición; no es aturdimiento. |

La Mandíbula utiliza el estado de inmovilización existente, conserva las inmovilizaciones previas si son más largas y reinicia su disponibilidad en el siguiente combate. Ataques sin pérdida de PS o letales no gastan el efecto. No entra en las tiendas ni en sorteos genéricos. Es un ejemplo de recompensa que no sea ropa en una misma tabla temática.

### 8.3 Misiones y secretos

**Regla de campaña:** cada sección urbana jugable (distrito o conjunto de mapas conectados, no cada interior individual) debe ofrecer al menos una misión o encuentro con un manual de atributo garantizado. Puede haber más. No contar libros de talentos como manuales de atributo.

**Distrito inicial de Cazal:** diseñar seis misiones secundarias, sin contar la historia principal de Choco, incluyendo tres manuales de atributo: Aguante (existente), Intelecto y Fuerza (dos encargos nuevos). Cada manual es una recompensa para el grupo, no una copia por participante. Las cuatro misiones nuevas y sus guiones siguen siendo propuestas de implementación.

| Contenido | Recompensa propuesta | Consideración |
| --- | --- | --- |
| Limpieza de la ciudad (existente) | Mantener el Manual de Aguante | No sumar otro libro ni aumentar automáticamente su pago |
| Serpientes en las alcantarillas (existente) | Mantener el Colmillo de serpiente pequeño | No duplicar la daga como botín de combate |
| Una pertenencia perdida (propuesta) | Manual de Intelecto | Recuperar el cuaderno perdido de un investigador o maestro; guion provisional |
| El comerciante amenazado (propuesta) | 5–8 monedas/personaje y una ayuda útil a elección si encaja | Reutilizar combates existentes |
| El contrabando de Cazal (propuesta) | Una reliquia **o** un objeto temático; información del barrio | Varias pistas, sin convertirla en requisito de Choco |
| Herramientas del taller (propuesta) | Manual de Fuerza | Ayudar a recuperar herramientas o materiales; guion provisional |
| Cofre del callejón (existente) | Conservar la pista del zapato; valorar añadir una provisión o un pequeño escondite separado | No comprometer la historia principal |
| Bolsa junto al puente (propuesta) | Consumible o 2–5 monedas, un solo uso | Recompensa cotidiana |
| Alijo de contrabandistas (propuesta) | Arrojadizas o provisiones | Recompensa útil |
| Caja fuerte con pista (propuesta) | Una reliquia temática o recompensa notable garantizada | Una sola pieza para el grupo |
| Objeto familiar (propuesta) | Información, misión breve o pago por devolución | No exigir saqueo para progresar |

**No se aprueban aquí los contenidos narrativos ni las cifras exactas:** se ofrecen como ejemplos al equipo. Para evitar que el distrito se vuelva demasiado fácil, probar rutas completas con y sin sus contenidos opcionales.

## 9. Experiencia acumulativa de campaña

El modelo histórico daba un nivel por victoria, con independencia del encuentro. El saldo acumulativo lo sustituye en la campaña explorada.

En la campaña explorada, cada victoria concede la XP declarada del encuentro original: no se calcula por bajas ni por contribución individual. Todo el grupo recibe la misma cantidad completa, sin multiplicarla ni dividirla por el número de personajes. Invocaciones, torretas, unidades generadas y refuerzos no aportan XP adicional. Las derrotas, la práctica y los encuentros ya resueltos no conceden XP.

Cada 100 XP se aplica una subida con los beneficios vigentes; el sobrante se conserva y una concesión puede cruzar varios umbrales. Los guardados anteriores conservan su nivel y todos los beneficios, con saldo parcial inicial cero. La expedición clásica, el combate libre y el modo infinito no adquieren este saldo.

Referencias del distrito: fauna débil 10–15 XP; fauna peligrosa 15–20; ladrones y malandros 20–30; humanos especializados 30–40; élites 40–60. Príncipe Rata: 75; cocodrilo: 85; mafioso: 100. Un encargo que incluye un combate no vuelve a pagar la experiencia de ese combate.

Antes de aplicar:
- Definir nivel esperado al terminar cada distrito por la ruta principal y por la ruta completista.
- Revisar los desbloqueos de habilidades y talentos y el escalado de enemigos.
- Conservar puntos, atributos, talentos y elección de rasgos ya concedidos.
- Migrar partidas mediante su nivel y progresión efectiva, sin perder ni duplicar XP.
- Garantizar que la ruta principal permita avanzar sin farmear, y que explorar no provoque que el siguiente distrito quede trivializado.
- Mantener el valor de la XP igual para todos los personajes del grupo en campaña, incluidos los caídos según la regla actual; no repartir 100 XP entre cuatro.

Las cifras son hipótesis, no objetivos aprobados de balance. El cambio de XP requiere un PR específico y pruebas de migración.

## 10. Reparto, economía y persistencia

- **Solitario:** monedas de grupo; para piezas/consumibles compartidos, permitir elegir destinatario.
- **Cooperativo:** XP común; las monedas de combate se dividen equitativamente en carteras individuales. Mantener por ahora la regla vigente de descarte del resto; reconsiderarla por separado si produce pérdidas significativas. Para nuevas misiones de grupo, propuesta de usar el mismo criterio.
- **Objetos compartidos:** una sola pieza generada se vota/asigna con el sistema vigente. No genera una copia por participante. Permitir el estado pendiente hasta que se resuelva el reparto.
- **Contenedores personales:** conservar la regla acordada de que el personaje que registra el basurero recibe íntegramente su hallazgo y nadie más puede registrarlo; en solitario decide el destinatario. Distinguir expresamente los alijos compartidos de estos contenedores.
- Monedas, inventarios, libros, reliquias, equipo y registros de recompensa se actualizan en una operación coherente del dominio; el servidor decide su resultado en multijugador.
- Definir una identidad única por fuente (encuentro, misión, secreto, contenedor) y guardar el resultado del sorteo antes de mostrarlo. Recargar, reconectar, reclamar simultáneamente o reabrir un diálogo no puede regenerarlo.
- Los manuales, libros y equipo único deben conservar su escasez. Si una pieza no interesa a ninguna build, usar el mecanismo de venta/reparto existente, sin introducir rerolls gratuitos ni penalidades añadidas.
- No crear dependencias con contenido de pago, cajas compradas con dinero real ni mecánicas externas a la campaña.
- Las recompensas se anuncian con nombre, cantidad, destinatario y procedencia. Mostrar efectos cuando el jugador tenga que decidir si asignar, votar o vender.
- No introducir nuevos sistemas de crafting, materiales, reputación o rareza hasta aprobarlos. Si un premio de ejemplo requiere una categoría no soportada, sustituir por un objeto vigente o proponer una ampliación explícita.

## 11. Presupuesto de balance y pruebas

Para cada distrito, elaborar una hoja de balance con tres rutas: principal, exploración moderada y completista. Medir con 1, 2 y 4 personajes y diferentes composiciones.

- XP/nivel de entrada y salida, y puntos/talentos concedidos.
- Monedas recibidas y gastadas por personaje, poder de compra frente a precios reales.
- Consumibles utilizados y repuestos; recuperación y desgaste.
- Número de libros de atributos, libros de talentos, piezas únicas y reliquias obtenidos por grupo.
- Tiempo/riesgo de cada encuentro o misión comparado con su premio.
- Disponibilidad real de alternativas de equipo para distintas clases.
- Ningún secreto obligatorio para ganar el próximo combate o terminar la historia.

Probar: derrota y reintento, descubrimiento antes de aceptar una misión, reparto con distintos tamaños de grupo, recompensa pendiente, venta válida, cierre/reconexión, reclamos simultáneos, guardados anteriores y reproducibilidad del azar inyectado.

## 12. Integración técnica (para una fase posterior)

Consultar los módulos existentes en una sola dirección datos → dominio → presentación:

- [Misiones](../js/data/quests.mjs), [región de Cazal](../js/data/regions/cazal.mjs).
- [Definición de encuentros](../js/data/encounter-scaling.mjs), [escalado](../js/systems/encounter-scaling.mjs), [resolución de combate](../js/systems/combat-outcome.mjs).
- [Tablas de botín](../js/data/loot-tables.mjs), [sorteos](../js/campaign/loot-roll.mjs), [contenedores](../js/campaign/containers.mjs).
- [Premios de misión](../js/campaign/rewards.mjs), [informes y reparto](../js/campaign/spoils.mjs), [premios de combate históricos](../js/systems/rewards.mjs).
- [Ítems](../js/data/items.mjs), [libros](../js/data/books.mjs), [equipo único](../js/data/unique-gear.mjs), [progresión](../js/systems/player-progression.mjs).

Limitaciones comprobadas: los premios de misión regionales solo implementan libro y equipo con clave de daga fijada en el motor; los contenedores existentes admiten monedas e ítems y su validación no admite equipo/reliquia/libro. No declarar una recompensa que la implementación no pueda entregar. Para ampliarlos se necesitarán cambios deliberados de datos, validación, reparto y persistencia con pruebas. No hacerlo mediante efectos dispersos en diálogos o UI.

## 13. Decisiones pendientes de Luis

1. ¿Mantener un nivel por victoria, o pasar a XP acumulativa con una curva compartida?
2. ¿Cuál debe ser el nivel de un grupo al salir del distrito inicial (ruta principal y completista)?
3. Por encima del mínimo aprobado de un manual de atributo por sección, ¿qué frecuencia de libros adicionales y piezas únicas resulta deseable?
4. ¿Qué valor tienen las recompensas alternativas —información, acceso, servicios— frente al dinero?
5. ¿Mantener el reparto equiparado actual con descarte del resto, o modificarlo en una fase económica posterior?

Hasta resolverlas, las cifras de esta guía son provisionales. No modificar más recompensas, balance, guardados ni reglas del combate únicamente por este archivo, salvo que se trate de contenido nuevo diseñado conforme a esta guía o de correcciones expresamente aprobadas.
