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
  hint('combat:move', 'Movimiento', 'Prueba una casilla verde para moverte. Con ratón o teclado puedes revisar el recorrido antes de elegirla.', '.combat3d-viewport'),
  hint('combat:attack', 'Ataque normal', 'Elige un enemigo resaltado para golpear con tu arma o lanzar una arrojadiza. Con pantalla táctil, confirma si tienes activada esa opción.', '.combat3d-viewport'),
  hint('combat:skills', 'Usar una habilidad', 'Elige una técnica de Acceso rápido o Habilidades. Consulta el coste y marca tus favoritas con la estrella.', '[data-action-menu]'),
  hint('combat:budget', 'Acciones, PS y FV', 'La cabecera indica quién actúa y cuántas acciones, puntos de salud (PS) y de Fuerza de Voluntad (FV) le quedan.', '.bp-stats-strip'),
  hint('combat:target', 'Alcance y objetivos', 'Elige una casilla dorada. Mira el alcance y los efectos en la arena. Usa ✕, Escape o una casilla inválida para cancelar.', '.combat3d-viewport'),
  hint('combat:end', 'Finalizar turno', 'Pulsa Finalizar turno para ceder el control. No necesitas agotar tus acciones.', '[data-confirm-end]'),
  hint('combat:items', 'Descanso y consumibles', 'Revisa Descansar y Consumibles en Acciones. Lee qué recupera cada opción antes de usarla.', '[data-action-menu]')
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
    [def.innate, arcane || (description && `${ability[0]}: ${description}`)].filter(Boolean).join(' '), '[data-class-resource]');
  return [...basics, ...(lesson ? [lesson] : [])];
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
