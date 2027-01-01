import { S } from '../data/abilities.mjs';
import { AC_TACHION_GENERATOR_IDS } from '../data/classes/arcanista/abilities.mjs';
import { C } from '../data/class-catalog.mjs';
import { QUESTS } from '../data/quests.mjs';
import { CAZAL_REGION } from '../data/regions/cazal.mjs';

const hint = (id, title, text, target) => ({ id, title, text, target });

const creator = [
  hint('creator:identity', 'Identidad y clase', 'Prueba las fichas de clase y compara su estilo antes de elegir.', '[data-pick-class]'),
  hint('creator:attributes', 'Atributos', 'Reparte los puntos según lo que quieras mejorar. Consulta los cambios en la ficha al sumar o quitar puntos.', '.creator-step-body'),
  hint('creator:skills', 'Habilidades', 'Compara el efecto, el alcance y el coste de las técnicas antes de gastar Sabiduría.', '.creator-step-body'),
  hint('creator:talents', 'Talentos', 'Lee qué mejora cada talento y si requiere una técnica previa. Elige el que encaje con tu forma de jugar.', '.creator-step-body'),
  hint('creator:gear', 'Equipo', 'Compara alcance, protección y requisitos de Fuerza. Revisa si el arma deja libre la mano secundaria.', '.creator-step-body'),
  hint('creator:review', 'Última revisión', 'Comprueba qué elecciones te faltan. Puedes volver a cualquier paso antes de empezar.', '#start')
];

export const classSummaries = Object.values(C).map(def => ({
  title: `${def.name} · ${def.role}`,
  text: [`${def.energyTitle}. ${def.loreIntro}`, def.innate].filter(Boolean).join(' ')
}));

export function creatorHints(step, cls) {
  const lesson = creator[step];
  if (!lesson) return [];
  const def = C[cls];
  return step === 0 && def ? [{ ...lesson,
    text: `${def.name} · ${def.role}. Revisa su códice y compara cómo usa ${def.energyTitle}.`,
    target: `[data-pick-class="${cls}"]` }] : [lesson];
}

const movement = hint('explore:movement', 'Moverse y mirar', 'Pulsa el suelo o usa WASD, flechas o la palanca táctil. Gira con Q/R o con las flechas de cámara; usa +/− o un gesto de pinza para el zoom.', '#rotate-left');
const interaction = hint('explore:interact', 'Hablar e investigar', `Acércate y pulsa el aviso de interacción (E). Habla con Alveric para seguir «${QUESTS['nino-desaparecido'].title}» y examina los objetos que encuentres.`, '#action:not([hidden])');
const inventory = hint('explore:inventory', 'Inventario y consumibles', 'Abre Personajes → Inventario para consultar qué lleva el grupo y preparar tus consumibles antes de combatir.', '#manage');
const navigation = hint('explore:map', 'Minimapa, mapa y diario', 'El minimapa te orienta. Abre Mapa para ver la región o Diario para repasar y seguir el objetivo que elijas.', '#journal-open');
const merchant = hint('explore:merchant', 'Comerciantes', 'Habla con el comerciante y elige «Ver la mercancía». Compara precios antes de comprar o vender.', '#action:not([hidden])');
const container = hint('explore:container', 'Contenedores', 'Acércate y elige registrar el contenedor. Revisa lo que encuentres y decide qué recoger.', '#action:not([hidden])');
const cazal = new Set(Object.values(CAZAL_REGION.subzones));

export function explorationHints(scenario, nearby) {
  if (!cazal.has(scenario)) return [];
  return [movement, interaction, navigation, inventory,
    ...(nearby === 'merchant' ? [merchant] : nearby === 'container' ? [container] : [])];
}

const turn = hint('combat:order', 'Orden e iniciativa', 'La cabecera indica quién actúa y quién va después según el orden del encuentro. Solo puedes dar órdenes en tu turno.', '.battle-order-card');
const basics = [
  hint('combat:move', 'Movimiento y acciones', 'Pulsa una casilla alcanzable para moverte. Consulta el alcance y las acciones que te quedan en la cabecera.', '.bp-stats-strip'),
  hint('combat:attack', 'Ataque normal', 'Pulsa un enemigo para intentar un ataque básico. El arma y la distancia determinan si puedes golpear o usar una arrojadiza.', '.battle-turn__actor'),
  hint('combat:skills', 'Habilidades y recursos', 'Abre Acciones y lee el coste antes de elegir una técnica. FV significa Fuerza de Voluntad; no todas las técnicas gastan los mismos recursos.', '[data-action-menu]'),
  hint('combat:target', 'Alcance y objetivos', 'Elige la técnica y después una casilla o unidad válida en el tablero. El alcance depende de la técnica; puedes cancelar la selección.', '[data-action-menu]'),
  hint('combat:defense', 'Estados, armadura y daño', 'Consulta Grupo para revisar estados y armadura. La protección amortigua golpes; la durabilidad se desgasta. El Historial muestra qué ocurrió.', '[data-open-history]'),
  hint('combat:items', 'Consumibles', 'Busca los consumibles en Acciones. Lee su efecto, elige un objetivo válido y guarda los que puedas necesitar después.', '[data-action-menu]'),
  hint('combat:end', 'Finalizar turno', 'Al terminar, pulsa Finalizar turno para ceder el control. No es necesario agotar todas tus acciones.', '[data-confirm-end]')
];

const examples = {
  arcanista: AC_TACHION_GENERATOR_IDS, barbaro: ['baFury', 'cry'], aruspice: ['heal'],
  conjurador: ['summon'], evocador: ['evshield'], encantador: ['enProximity'], mistico: ['link']
};

export function combatHints(actor, owned, describeSkill) {
  if (!owned || !actor) return [turn];
  const def = C[actor.cls];
  const entry = examples[actor.cls]?.find(key => actor.learned?.[key] && S[key]);
  const ability = entry && S[entry];
  const arcane = actor.cls === 'arcanista' && entry
    ? `${ability[0]} puede generar taquiones; algunas técnicas los consumen.` : null;
  const description = entry === 'heal' ? describeSkill?.(entry) : ability?.[4];
  const lesson = def && hint(`class:${actor.cls}`, def.energyTitle,
    [def.loreIntro, def.innate, arcane || (description && `${ability[0]}: ${description}`)].filter(Boolean).join(' '), '.bp-stats-strip');
  return [turn, ...(lesson ? [lesson] : []), ...basics];
}

export const rewardHints = [
  hint('progress:rewards', 'Recompensas y experiencia', 'Revisa la experiencia, el nivel, las monedas y el botín obtenidos. Usa el informe para repartir los objetos o consúltalos después en Inventario.', '#results-title'),
  hint('progress:level', 'Subida de nivel', 'Cuando haya mejoras pendientes, abre Personajes. Reparte los puntos de atributo y revisa los talentos y técnicas disponibles.')
];
export const manageHints = [
  hint('progress:attributes', 'Mejorar atributos', 'En Estadísticas consulta y asigna los puntos de atributo disponibles. Compara el efecto antes de invertirlos.', '[data-manage-tab="stats"]'),
  hint('progress:talents', 'Elegir talentos', 'Abre Talentos para ver qué mejoras puedes elegir y sus requisitos.', '[data-manage-tab="talents"]'),
  hint('progress:learn', 'Aprender habilidades', 'En Aprendizaje de habilidades puedes gastar Sabiduría para aprender o mejorar técnicas; revisa el coste de cada rango.', '[data-manage-tab="learn"]')
];
