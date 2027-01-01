import { createGameSession } from '../../js/engine/create-game-session.mjs';
import { createCommandCharacter } from '../../js/engine/command-character.mjs';
import { allocateAttribute, levelUp } from '../../js/systems/player-progression.mjs';
import { createState } from '../../js/exploration/state.mjs';
import { collectSpoils, pendingReport } from '../../js/campaign/spoils.mjs';

const templates = {
  barbaro: { attrs: [5,0,0,0,0,0,0,0,0,0], learned: {charge: 1}, talents: ['baIra'] },
  arcanista: { attrs: [0,0,2,0,0,0,0,0,3,0], learned: {acDis: 1}, talents: ['acPost'] },
  evocador: { attrs: [0,0,1,0,4,0,0,0,0,0], learned: {evshock: 1}, talents: ['evPersist'] },
  aruspice: { attrs: [0,0,5,0,0,0,0,0,0,0], learned: {heal: 1}, talents: ['wildAruspice'] },
  conjurador: { attrs: [0,0,1,0,4,0,0,0,0,0], learned: {summon: 1}, talents: ['fire'] }
};

export function scenarioHero(cls, name) {
  if (!Object.hasOwn(templates, cls)) throw new Error('Clase de prueba desconocida: ' + cls);
  return { name, cls, portrait: 1, weapon: 0, ...structuredClone(templates[cls]) };
}

export const scenarioDescriptions = Object.freeze({
  'arcanista-n5': 'Arcanista de nivel 5 en el refugio, con puntos y técnicas disponibles.',
  'hechicero-resonancia': 'Combate con Resonancia innata y escudo cargados.',
  'jefe': 'Encuentro contra el jefe de la tercera expedición.',
  'victoria': 'Victoria de campaña resuelta por el motor, con el panel de recompensas pendiente.',
  'subida-nivel': 'Personaje de nivel 2 con puntos de atributo y talento por asignar.',
  'sala-4': 'Campaña cooperativa con cuatro personajes, lista para explorar.'
});

function newSession(heroes, seed) {
  const values = new Map();
  let ports;
  const { context } = createGameSession({
    randomSeed: seed,
    confirm: () => false,
    getStorage: () => ({
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value))
    })
  }, options => {
    ports = options;
    return {
      mount() { throw new Error('El escenario headless no monta la vista.'); },
      render() {
        options.sessionState.mode = options.sessionState.state?.phase === 'battle' ? 'battle' : 'camp';
      }
    };
  });
  const { domain, sessionState, combatClassContext } = ports;
  sessionState.draft = heroes.map(hero => {
    const character = createCommandCharacter(hero, domain);
    if (!character) throw new Error('La ficha de prueba dejó de cumplir la progresión: ' + hero.name);
    return character;
  });
  domain.start();
  if (!context.state) throw new Error('El motor no pudo inicializar el escenario.');
  return { domain, context, combat: combatClassContext, state: context.state };
}

function raiseLevel(session, level, allocate = false) {
  for (const hero of session.state.party) {
    while (hero.level < level) levelUp(hero);
    if (allocate) {
      // Intelecto compra habilidades: usar la operación real de progresión.
      while (allocateAttribute(hero, 2)) {}
      for (const skill of ['acTeleport', 'acSing']) {
        if (session.domain.canRank(hero, skill)) session.domain.characterOperations.changeSkill(hero, skill, '1', false);
      }
    }
  }
}

function ensure(condition, message) {
  if (!condition) throw new Error(message);
}

export function buildScenario(id, seed = 'tq-dev-scenario') {
  if (!Object.hasOwn(scenarioDescriptions, id) || id === 'sala-4') {
    throw new Error('Escenario individual desconocido: ' + id);
  }
  const klass = id === 'arcanista-n5' ? 'arcanista' : id === 'hechicero-resonancia' ? 'evocador' : 'barbaro';
  const heroes = [scenarioHero(klass, 'Prueba ' + klass)];
  if (id === 'jefe') heroes.push(scenarioHero('aruspice', 'Prueba Teurgo'));
  const session = newSession(heroes, seed);
  const { domain, combat, state } = session;
  if (id === 'arcanista-n5') {
    raiseLevel(session, 5, true);
    ensure(state.party[0].level === 5, 'No se alcanzó el nivel 5.');
  } else if (id === 'subida-nivel') {
    raiseLevel(session, 2);
    ensure(state.party[0].upgrade > 0 && state.party[0].tp > 0, 'No se concedieron puntos de nivel.');
  } else {
    if (id === 'jefe') {
      raiseLevel(session, 3);
      state.stage = 2;
    }
    const goldBefore = state.gold;
    domain.newEncounter();
    ensure(state.phase === 'battle', 'La generación no entró en combate.');
    if (id === 'hechicero-resonancia') {
      const hero = state.party[0];
      const enemy = state.enemies.find(unit => unit.hp > 0);
      ensure(enemy && hero.hp > 0, 'No hay unidades vivas para cargar Resonancia.');
      hero.saves = 0;
      combat.evShieldSet(hero, hero, 4, 4);
      combat.normEnemyDamage(enemy, hero, 1, false);
      ensure(hero.evInnate > 0 && hero.evShield?.resonance > 0, 'El impacto no cargó Resonancia.');
    }
    if (id === 'victoria') {
      // Atajo deliberado del entorno de desarrollo: preparar enemigos derrotados
      // y ejecutar la tubería real de desenlace, sin simular cientos de turnos.
      for (const unit of state.enemies) unit.hp = 0;
      combat.check();
      ensure(state.phase === 'victory' && state.party[0].level === 2, 'El motor no resolvió la victoria.');
      collectSpoils(state, { encounterId: state.encounterId, goldBefore });
      const members = state.party.map((hero, index) => ({ id: 'p' + (index + 1), name: hero.name, x: -2 + index, z: 0 }));
      state.exploration = createState('cazal-streets', members);
      ensure(pendingReport(state), 'No se anotó el botín pendiente.');
    }
  }
  const game = structuredClone(state);
  ensure(domain.validImport(game), 'El escenario generado no pasa la validación real de importación.');
  ensure(domain.validImport(domain.initState(structuredClone(game))), 'El escenario no sobrevive a una carga.');
  return game;
}
