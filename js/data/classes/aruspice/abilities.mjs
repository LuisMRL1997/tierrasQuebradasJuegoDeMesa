export const abilities = {
  "heal": [
    "Curación",
    "ally",
    4,
    1,
    "Virtud · restaura 3 PS."
  ],
  "boost": [
    "Potenciación",
    "ally",
    4,
    2,
    "Virtud · la próxima habilidad del aliado cuesta 0 FV y hace +2 daño si es ofensiva."
  ],
  "lily": [
    "Hervital",
    "ally",
    4,
    2,
    "Restaura 4 PS a los aliados cercanos al objetivo."
  ],
  "blood": [
    "Sangre lacerante",
    "enemy",
    3,
    2,
    "Pecado · daño directo; pierdes 2 PS."
  ],
  "tiger": [
    "Forma de tigre",
    "self",
    0,
    1,
    "Virtud · +3 movimiento y +2 daño básico. Sin otras habilidades hasta final del turno. No gasta acción."
  ],
  "spiral": [
    "Espiral sagrada",
    "enemy",
    4,
    1,
    "Virtud · 2 daño y 1 PS al aliado más herido."
  ],
  "calm": [
    "Calma",
    "enemy",
    4,
    1,
    "Virtud · −1 daño infligido hasta el inicio de tu próximo turno. Una vez por turno."
  ],
  "herbal": [
    "Herbal",
    "empty",
    2,
    2,
    "Virtud · planta de 3 PS que cura 1 PS al final de tu turno. Persiste mientras el Teurgo permanezca dentro de su vínculo y tenga 1 FV disponible al inicio del turno. Una activa."
  ],
  "lash": [
    "Latigazo de dolor",
    "enemy",
    1,
    1,
    "Pecado · 1 daño real; cada uso adicional contra el mismo objetivo este turno suma 1 sufrimiento no letal."
  ],
  "wounds": [
    "Explosión de heridas",
    "enemy",
    4,
    1,
    "Pecado · daño no letal por heridas y sufrimiento."
  ],
  "bear": [
    "Forma de oso",
    "self",
    0,
    1,
    "Virtud · protege y atrae enemigos hasta tu siguiente turno."
  ],
  "agony": [
    "Agonía",
    "enemy",
    4,
    1,
    "Pecado · añade 3 cargas de sufrimiento. Una vez por turno."
  ],
  "fury": [
    "Furia",
    "enemy",
    4,
    2,
    "Pecado · el próximo ataque del enemigo se dirige a otro enemigo. Una vez por combate."
  ],
  "scratch": [
    "Arañazo doliente",
    "enemy",
    1,
    1,
    "Pecado · solo en forma de tigre. Golpe físico y sufrimiento."
  ],
  "rejuvenate": [
    "Rejuvenecimiento",
    "ally",
    2,
    1,
    "Virtud · cura 2 PS y aumenta la sanación recibida."
  ],
  "expiation": [
    "Expiación",
    "enemy",
    2,
    2,
    "Virtud · 5 daño sagrado base. Una vez por enemigo en el combate y una vez por turno."
  ],
  "penance": [
    "Penitencia",
    "any",
    2,
    2,
    "Virtud · 4 daño base o 4 PS. Una vez por turno."
  ],
  "thorns": [
    "Espinas",
    "ally",
    2,
    1,
    "Virtud · devuelve daño a atacantes cuerpo a cuerpo hasta tu próximo turno."
  ],
  "seed": [
    "Semilla vital",
    "ally",
    2,
    1,
    "Virtud · próxima herida que sobreviva el aliado activa una sanación."
  ],
  "flower": [
    "Floración",
    "herb",
    2,
    2,
    "Virtud · sacrifica Herbal para sanar en área."
  ],
  "bird": [
    "Forma de cuervo",
    "empty",
    4,
    1,
    "Virtud · vuela a una casilla libre y termina tu turno. Una vez por combate."
  ],
  "vine": [
    "Enredadera",
    "enemy",
    0,
    1,
    "Las parras acercan a ambos hasta quedar adyacentes a mitad de camino. Si uno está inmovilizado, el otro recorre el trayecto. Muros y criaturas bloquean el paso. 2 de daño + Astucia, arma completa, Fuerza y 1 por nivel adicional. Una vez por turno."
  ],
  "bindVines": [
    "Parras estranguladoras",
    "enemy",
    1,
    1,
    "2 de daño cuerpo a cuerpo y 1 más por nivel adicional. Inmoviliza durante 2 turnos enemigos. Tus golpes básicos cuerpo a cuerpo contra el objetivo infligen +2 mientras duren tus parras."
  ],
  "tearFlesh": [
    "Desgarro",
    "enemy",
    1,
    1,
    "2 de daño cuerpo a cuerpo y 1 más por nivel adicional. Durante 2 turnos enemigos, cada casilla recorrida causa 1 de daño, incluso si es un desplazamiento forzado."
  ],
  "bloodPrice": [
    "Sacrificio",
    "self",
    0,
    1,
    "Consume 3 PS sin gastar acción. Solo en forma humana, una vez por turno. Potencia los ataques cuerpo a cuerpo hasta transformarte o terminar el turno."
  ],
  "corona": [
    "Explosión coronaria",
    "self",
    0,
    3,
    "Definitiva de apoyo: sana y daña en área alrededor del Teurgo."
  ],
  "bloodcorrupt": [
    "Corromper sangre",
    "self",
    0,
    3,
    "Definitiva del Pecado: daña a todos los enemigos y añade 3 cargas de sufrimiento."
  ],
  "wolf": [
    "Licantropía",
    "self",
    0,
    3,
    "Definitiva druídica: combina y potencia tigre y oso durante dos turnos propios."
  ],
  "radTransfusion": ["Transfusión de poder", "self", 0, 1, "Sacrifica 3 PS, gana sufrimiento propio y Poder de habilidad durante este turno. No gasta acción. Una vez por turno."],
  "radPrayer": ["Rezo desesperado", "self", 0, 0, "Sacrifica 4 PS y reactiva la última habilidad aprendida con límite por turno utilizada este turno. Sin acción. Una vez por combate."],
  "radConsecration": ["Consagración", "self", 0, 1, "Sacrifica 3 PS. Daña a enemigos y sana a otros aliados cercanos. Una vez por turno."],
  "radGrass": ["Campo de hierba", "area", 3, 1, "Hace florecer el terreno durante dos rondas. Sana aliados al inicio de su turno. Una vez por combate; un campo activo por Teurgo."],
  "radDrainingSeeds": ["Semillas drenadoras", "enemy", 1, 1, "Si el enemigo marcado muere, crea Campo de hierba en su casilla si lo conoces y no tienes otro activo. No hace daño."],
  "radTempt": ["Tentar", "enemy", 3, 1, "Devuelve los pecados al objetivo: habilita otra Expiación o potencia la siguiente. Requiere Expiación. Una vez por turno."]
};

// Metadatos de progresión de esta clase (docs/progression-metadata.md).
export const skillMetadata = {};
