# RT-3 · Clases, equipo y talentos en Cazal

Con `python servir.py`, abre **En solitario → Campaña** para jugar con el Arcanista o **Elegir otra clase** para abrir otra partida. Cada partida controla un solo héroe. **Archivo por turnos** mantiene sus propias reglas, personajes y guardados.

| Clase | Identidad del kit en tiempo real |
| --- | --- |
| Arcanista | Los impactos de técnicas acumulan Taquiones. Singularidad y Aceleración gastan Taquiones y FV; Transfusión usa solo Taquiones para recuperar PS y FV. |
| Teúrgo | Espiral sagrada y las curas generan Virtud. Cura al aliado próximo con menor proporción de PS, incluido él mismo; también cuenta con control, represalia y daño de área. |
| Zahorí | Acumula Bariones al acertar técnicas, que potencian sus familiares de fuego y tierra. Conserva Inmolación. |
| Hechicero | Consigue Éter con sus proyectiles y defensas. La onda de choque cuesta FV y Barrera de Éter bloquea temporalmente el paso. |
| Bárbaro | Los ataques básicos acertados y los golpes recibidos generan Ira. Los tres Frenesís gastan Ira en lugar de FV. |
| Encantador | Pulso genera Sobremarcha; Sobrecarga cuesta FV. Dispone de torreta automática, desplazamiento, granada, arpón y reparación. |
| Místico | **Imitar** (1) elige al enemigo válido más cercano sin apuntar, copia su patrón e inflige daño leve. **Vínculo** copia al aliado válido más cercano. El patrón habilita los ecos: repetirlo, incluido con **Eco aprendido** (2), cuesta FV, no cargas de Eco. Maestría aumenta el daño de Imitar y los ataques copiados. |

## Equipo y guardado

**Equipo, talentos y reliquias** pausa la simulación. Puedes preparar un arma, armadura, auxiliar, talento de clase, reliquias y técnicas, y aplicar todo en conjunto o cancelar. Los controles y las tres barras se configuran en **Controles y barras**; las ranuras solo admiten técnicas aprendidas.

- Las armas de los catálogos usan arcos, proyectiles o rayos según la familia. Cambian el alcance, la cadencia, el daño y, cuando corresponde, el crítico o la penetración. El héroe reutiliza los modelos 3D del juego.
- La armadura absorbe daño hasta desgastarse. **Suministros → Reparar** restaura la durabilidad. Cada armadura conserva su desgaste al cambiarla o recargar. El auxiliar puede bloquear, aumentar el daño o aportar atributos.
- Las reliquias aportan atributos, daño, FV o alcance. Corazón Estancado recupera 2 FV en la primera caída por debajo de media salud de la partida. Cada clase tiene dos talentos de su catálogo adaptados a RT.
- Fuerza limita el coste total de equipo y las ranuras de reliquia; Intelecto limita cuántas técnicas puedes aprender. Aguante, Espíritu, Pericia, Agilidad y Suerte cambian la supervivencia, recursos, salvamentos, movilidad y crítico. Astucia modifica técnicas ofensivas; Versatilidad, estadísticas generales; y Maestría, la pasiva de clase.
- El guardado experimental de cada clase conserva equipo, técnicas, barras, bajas, monedas, inventario, posición, PS, FV y durabilidad. Los guardados RT anteriores sin equipo se abren con el equipo inicial; el modo por turnos no se reescribe.

## Verificación y límites

```sh
node scripts/ci/check-line-limits.mjs
node --test tests/unit/realtime*.test.mjs
node pruebas.cjs
python3 -u tests/e2e/realtime.py
node scripts/dev/validate-content.mjs
```

El límite de líneas, las 44 pruebas focalizadas y las 1591 pruebas de módulos pasaron. Chromium verificó el panel y la recarga en escritorio, el panel táctil en vertical y un combate con Místico. El validador de contenido dio 0 errores y 38 avisos. No se probó un dispositivo físico.

RT-3 adapta un repertorio jugable por clase, no todos los niveles, efectos secundarios ni árboles del modo por turnos. El panel no requiere comprar equipo y no sustituye un sistema de progresión o botín. Aún no hay cooperativo en tiempo real; las técnicas que copian a un aliado están preparadas para combatientes aliados, que no aparecen en la partida solitaria del Místico.
