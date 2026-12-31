// Campaña compartida sin navegador: exploración y combate sobre una sola partida autoritativa.
import { AMMO_SKILLS } from '../systems/ammunition.mjs';
import { changeCombatPreference } from '../systems/combat-preferences.mjs';
import { signal } from './campaign-region.mjs';
import { createCampaignExploration } from './campaign-exploration.mjs';
import { createCampaignManage, shareCoins } from './campaign-manage.mjs';
import { createCommandCharacter, hasFields, isRecord } from './command-character.mjs';
import { createGameSession } from './create-game-session.mjs';

// Elecciones de la barra de combate que acompañan a una acción. No incluyen estado de las fichas.
export const COMBAT_CHOICES = Object.freeze([
  'wildChoice', 'wildSupplyChoice', 'evWallAxis', 'acAmmo', 'acAlly', 'acDirection', 'acOmni',
  'normChoice', 'normTarget', 'bouncePick', 'bonePick31'
]);

const schemas = Object.freeze({
  'game.create': ['type', 'party'],
  'game.campaign': ['type', 'actorId', 'intent']
});
const intentFields = Object.freeze({
  move: ['kind', 'x', 'z', 'rotation'],
  interact: ['kind', 'x', 'z', 'rotation', 'target'],
  search: ['kind', 'x', 'z', 'rotation', 'target'],
  ping: ['kind', 'x', 'z', 'rotation'],
  choose: ['kind', 'option'],
  act: ['kind', 'action', 'target', 'choices'],
  select: ['kind', 'action', 'choices'],
  item: ['kind', 'key'],
  conjItem: ['kind', 'key'],
  endTurn: ['kind'],
  manage: ['kind', 'op', 'args'],
  prefs: ['kind', 'op', 'value']
});

const canonical = state => JSON.stringify(state);
const validCell = target => hasFields(target, ['x', 'y']) &&
  [target.x, target.y].every(n => Number.isInteger(n) && n >= 0 && n < 10);
const scalar = value => value === null || typeof value === 'boolean' || Number.isFinite(value) ||
  (typeof value === 'string' && value.length <= 64);
// La barra manda siempre la dirección elegida, un paso hacia una de las ocho casillas vecinas.
const validDirection = value => Array.isArray(value) && value.length === 2 &&
  value.every(step => [-1, 0, 1].includes(step)) && value.some(step => step !== 0);
const validChoice = value => scalar(value) || (isRecord(value) && Object.keys(value).length <= 4 &&
  Object.values(value).every(scalar));
const validChoices = choices => isRecord(choices) &&
  Object.entries(choices).every(([key, value]) => COMBAT_CHOICES.includes(key) &&
    (key === 'acDirection' ? validDirection(value) : validChoice(value)));

export function createCampaignCommandSession({ random, randomSeed, maps, restored = null } = {}) {
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)) };
  let ports;
  const { context } = createGameSession(
    { random, randomSeed, getStorage: () => storage, confirm: () => false },
    options => {
      ports = options;
      return {
        mount() { throw new Error('Una sesión de comandos no monta una interfaz'); },
        render() {
          const { sessionState } = options;
          sessionState.mode = sessionState.state?.phase === 'battle' ? 'battle' : 'camp';
        }
      };
    });
  const { sessionState, domain } = ports;
  const exploration = createCampaignExploration({ maps, domain, random: () => sessionState.random() });
  const manage = createCampaignManage({ domain, random, near: exploration.near });
  let revision = 0;
  let failed = false;
  if (restored?.state) {
    sessionState.state = structuredClone(restored.state);
    revision = restored.revision;
  }

  const snapshot = () => (context.state ? structuredClone(context.state) : null);
  const activeHero = () => (context.state?.phase === 'battle' ? context.current() : null);
  const status = () => ({
    revision, phase: context.state?.phase ?? null, actorId: failed ? null : activeHero()?.id ?? null, failed
  });
  const reject = code => ({ ok: false, code, revision });

  function createParty(party) {
    if (context.state) return 'INVALID_PHASE';
    if (!Array.isArray(party) || party.length < 1 || party.length > 4) return 'INVALID_PARTY';
    const players = party.map(player => createCommandCharacter(player, domain));
    if (players.some(player => !player)) return 'INVALID_CHARACTER';
    sessionState.draft = players;
    domain.start();
    if (!context.state) throw new Error('El motor no inició la campaña validada');
    exploration.create(context.state);
    return null;
  }

  function combatTurn(heroId, intent) {
    const hero = activeHero();
    if (!hero) return 'INVALID_PHASE';
    if (hero.id !== heroId) return 'NOT_YOUR_TURN';
    if (intent.kind === 'endTurn') {
      if (hero.windPending || hero.burrow?.ready) return 'PENDING_ACTION';
      context.endTurn();
      return null;
    }
    if (!context.alive(hero)) return 'INVALID_ACTOR';
    if (intent.kind === 'item' || intent.kind === 'conjItem') {
      const { key } = intent;
      if (typeof key !== 'string' || key.length > 40) return 'INVALID_COMMAND';
      const before = canonical(context.state);
      domain[intent.kind === 'item' ? 'itemUse' : 'useConjItem'](key);
      return canonical(context.state) === before ? 'ILLEGAL_ACTION' : null;
    }
    const { action, choices } = intent;
    if (typeof action !== 'string' || !context.skillDef(hero, action)) return 'UNSUPPORTED_ACTION';
    if (!validChoices(choices)) return 'INVALID_COMMAND';
    if (intent.kind === 'act' && !validCell(intent.target)) return 'INVALID_TARGET';
    // Se comprueba todo antes de ejecutar: el motor cambia el estado al actuar.
    Object.assign(sessionState, structuredClone(choices));
    // Con «mover», un enemigo recibe el ataque normal aunque el héroe no pueda desplazarse.
    const attacks = intent.kind === 'act' && action === 'move' &&
      context.basicAttack.attackSkill(hero, intent.target.x, intent.target.y);
    if (!attacks && !context.canUseSkill(hero, action)) return 'ILLEGAL_ACTION';
    if (intent.kind === 'select') {
      context.selectBattleAction(action);
      return null;
    }
    sessionState.selected = action;
    const { x, y } = intent.target;
    if (!attacks && !context.valid(hero, action, x, y)) return 'ILLEGAL_ACTION';
    context.act(intent.target.x, intent.target.y);
    return null;
  }

  // Cada jugador ajusta su propio héroe, sea o no su turno.
  function preference(hero, { op, value }) {
    const valid = op === 'confirm' ? typeof value === 'boolean'
      : typeof value === 'string' && value.length <= 64 &&
        (op === 'favorite' ? !!context.skillDef(hero, value) : AMMO_SKILLS.includes(value));
    return valid && changeCombatPreference(hero, { op, value }) ? null : 'INVALID_COMMAND';
  }

  function play({ actorId, intent }) {
    const game = context.state;
    if (!game) return 'INVALID_PHASE';
    const index = game.party.findIndex(hero => hero.id === actorId);
    if (index < 0) return 'INVALID_ACTOR';
    if (!isRecord(intent) || !Object.hasOwn(intentFields, intent.kind) ||
      !hasFields(intent, intentFields[intent.kind])) return 'INVALID_COMMAND';
    const participant = `p${index + 1}`;
    let error;
    if (game.phase === 'lost' && intent.kind !== 'prefs') return 'CAMPAIGN_OVER';
    if (['act', 'select', 'endTurn', 'item', 'conjItem'].includes(intent.kind)) {
      error = combatTurn(actorId, intent);
    } else if (intent.kind === 'prefs') {
      error = preference(game.party[index], intent);
    } else if (game.phase === 'battle') {
      error = 'INVALID_PHASE';
    } else if (intent.kind === 'manage') {
      error = manage.apply(game, actorId, intent.op, intent.args);
    } else if (intent.kind === 'choose') {
      error = exploration.answer(game, participant, intent.option);
    } else {
      error = exploration.place(game, participant, intent);
      if (!error) {
        const actions = {
          interact: () => exploration.interact(game, participant, intent.target),
          search: () => exploration.search(game, participant, intent.target),
          ping: () => signal(game, participant),
          move: () => exploration.ambush(game, participant)
        };
        error = actions[intent.kind]();
      }
    }
    if (!error) exploration.resolve(context.state);
    return error;
  }

  function dispatch(command) {
    if (failed) return reject('SESSION_FAILED');
    if (!isRecord(command) || !Object.hasOwn(schemas, command.type)) return reject('UNKNOWN_COMMAND');
    if (!hasFields(command, schemas[command.type])) return reject('INVALID_COMMAND');
    // Un rechazo no puede dejar rastro: se recupera la partida anterior.
    const before = snapshot();
    try {
      const error = command.type === 'game.create' ? createParty(command.party) : play(command);
      if (error) {
        sessionState.state = before;
        return reject(error);
      }
      shareCoins(context.state);
      revision++;
      return { ok: true, revision, snapshot: snapshot() };
    } catch {
      failed = true;
      return reject('SESSION_FAILED');
    }
  }

  const validateCharacter = input => !failed && !context.state && !!createCommandCharacter(input, domain);
  return Object.freeze({
    dispatch, snapshot, status, validateCharacter,
    legalTargets: () => [], supportedActions: () => []
  });
}
