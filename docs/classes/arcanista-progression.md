# Progresión del Arcanista: habilidades, talentos y Ráfaga

## Habilidades y nivel del personaje

En la creación, aprende primero **Desintegrar, Corte de vacío o Ráfaga**. Las tres son alternativas de ofensiva inicial; después se permite aprender cualquiera de las demás técnicas desbloqueadas, incluidas las otras dos ofensivas iniciales. La regla se comprueba en el creador y al validar la ficha de creación en el motor. No afecta a héroes existentes.

Los rangos I–V de las habilidades normales se separan por dos niveles del personaje: si el primero exige nivel 3, los demás exigen 5, 7, 9 y 11. Las definitivas tienen un solo rango y mantienen el límite de una por héroe. Recolectar no es aprendible.

| Primer rango | Habilidades normales | Niveles I–V |
| --- | --- | --- |
| 1 | Desintegrar, Corte de vacío, Ráfaga, Drenar vida, Empuje, Atracción, Teletransporte, Transfusión de taquiones | 1/3/5/7/9 |
| 3 | Singularidad, Extracción, Incrustar, Ralentizar, Reflejo exacto, Abrazo del vacío, Toque del vacío, Géiser fotónico, Lluvia de estrellas, Drenar fuerza, Drenar voluntad, Dormir | 3/5/7/9/11 |
| 5 | Colisión, Distorsión, Gravedad, Intercambio, Vampirismo, Polimorfia, Estrangulamiento, Devoración abisal, Corte singular, Atracción gravitatoria | 5/7/9/11/13 |
| 7 | Aceleración, Colapso, Drenar alma, Petrificación, Retroceso temporal | 7/9/11/13/15 |

| Nivel | Definitivas |
| --- | --- |
| 20 | Cronósfera, Hipernova, Omnicorte, Agujero negro, Ubicuidad, Deseo |

Los requisitos de nivel aún no definidos explícitamente por el diseñador son una propuesta de balance revisable. Todas las técnicas aprendibles tienen metadatos. Los costes en puntos y el funcionamiento de las definitivas se mantienen.

## Recomendaciones

El motor usa las relaciones del catálogo en lugar de encasillar al héroe en una build. Por ejemplo, Atracción es poco compatible con un arcanista centrado en Desintegrar, pero se recomienda si también aprende una técnica de contacto. Desintegrar y Corte de vacío se recomiendan mutuamente: permiten alternar daño a distancia y cuerpo a cuerpo. Las tres ofensivas iniciales pueden coexistir; Ráfaga se recomienda con inversión en proyectiles, sin declarar obsoleta ninguna de las otras dos. La afinidad con proyectiles, drenaje, suerte, taquiones o cuerpo a cuerpo modifica las sugerencias. Los estados, el orden y el descarte voluntario usan la interfaz de progresión existente. Las recomendaciones nunca impiden aprender una técnica o talento ni eliminan lo aprendido.

## Talentos

Se amplían 15 familias a tres rangos (17 familias de tres rangos en total). Cada rango cuesta un punto de talento y exige el anterior; los umbrales son el nivel inicial + 3 por rango adicional. Las afinidades de los talentos especializados orientan según las habilidades aprendidas, sin impedir adquirirlos.

| Familia | Niveles I / II / III | Efecto I → II → III |
| --- | --- | --- |
| Segar | 1/4/7 | Daño/sanación cuerpo a cuerpo 1/1 → 2/1 → 2/2 |
| Desintegración crítica | 3/6/9 | Mitad del nivel → nivel → nivel e ignora protección física |
| Vacío profundo | 1/4/7 | +2 → +2 y mitad del nivel → +2 y nivel |
| Impacto devastador | 7/10/13 | Mitad del nivel → nivel → nivel y +1 FV al crítico |
| Emboscada | 3/6/9 | +2 → +2 y mitad del nivel → +2 y nivel |
| Tallado psíquico | 3/6/9 | +1 → +2 → +3 por piedra de Ráfaga; III añade Filo e incrustación |
| Extracción masiva | 5/8/11 | Radios 1 → 2 → 3 |
| Perforación profunda | 5/8/11 | +1 por proyectil; ignora 0 → mitad → totalidad de protección física |
| Fuerza de impacto | 1/4/7 | +1 → +2 casillas → +2 y choque aturdidor (una vez/turno) |
| Firmamento | 1/4/7 | FV/alcance +1/+1 → +2/+1 → +2/+2 |
| Salto espacial | 1/4/7 | 1 → 2 → 3 primeros teletransportes del combate sin FV |
| Dilatación temporal | 7/10/13 | +1 → +2 → +3 movimiento con Aceleración |
| Inercia temporal | 3/6/9 | 1 → 2 → 3 objetivos ralentizados; reducción de 2 movimiento y alcance |
| Drenaje voraz | 1/4/7 | Límite de curación +1 → +2 → +2 y el crítico duplica el límite |
| Consunción | 3/6/9 | 1 → 2 → 3 FV al matar con Drenar vida |

Las fracciones se redondean hacia abajo. Las demás familias también tienen niveles explícitos:

| Niveles | Talentos |
| --- | --- |
| 1 | Convergencia taquiónica, Filo del Vacío, Recuperación póstuma, Azar favorable |
| 3 | Instante perfecto, Doble desplazamiento |
| 5 | Alteración del destino, Supernova |
| 1/4 | Hambre del Abismo (drenajes), Probabilidad favorable |
| 1/4/7 | Forzar el destino |
| 3/6 | Atracción violenta, Horizonte de sucesos, Espejismo, Hambre del abismo (Abrazo del vacío) |
| 3/6/9 | Bloqueo temporal |
| 5/8 | Gravedad extrema, Presión gravitatoria, Sed insaciable |

Los talentos que potencian una técnica se recomiendan al aprenderla; no exigen haberla adquirido, salvo los requisitos que ya tuviera su efecto. Los dos talentos denominados Hambre del Abismo tienen claves distintas (acAbyssHunger y acHunger) y no se fusionan para preservar guardados.

## Ráfaga

Ráfaga mantiene una acción, una vez por turno, y sus proyectiles (3/3/4/4/5) y daño adicional por proyectil (+2/+3/+3/+4/+4). Su coste de FV es ahora 3/3/4/4/5. La variante simplificada de la IA enemiga (tres impactos de un punto repartidos entre objetivos) conserva 2 FV para no alterar el balance de los encuentros. Tallado afecta solo a las piedras de Ráfaga, incluso si completan un cargador parcialmente vacío. Las piedras de Tallado III se registran como proyectiles incrustados del lanzador; Extracción y Recuperación póstuma las retiran sin fabricar objetos (la munición ya es infinita). Incrustar las destruye igual que otros proyectiles. Las piedras normales lanzadas mediante ataque básico no se incrustan. Ya no se fabrican cuchillos al comenzar el turno.

**Guardados:** las claves históricas no cambian y no se quitan habilidades ni talentos previamente adquiridos por su nivel. Los efectos se actualizan al nuevo rango correspondiente; no se suben rangos ni se cobran o conceden puntos retroactivamente. Los nuevos rangos se pueden adquirir conforme a sus requisitos. No se altera el formato de las partidas ni el protocolo multijugador.
