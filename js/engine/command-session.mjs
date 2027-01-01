import {createGameSession} from './create-game-session.mjs';
import {createCommandCharacter, hasFields, isRecord} from './command-character.mjs';

// Primera superficie de comandos: acciones con un único destino, sin opciones
// de interfaz implícitas. Las restantes se incorporarán con su propio contrato.
const actions = Object.freeze([
  'move', 'hit', 'charge', 'rest', 'repair',
  'throwStone', 'heal', 'fireball', 'evshock'
]);
const schemas = Object.freeze({
  'game.create': ['type', 'party'],
  'game.startEncounter': ['type'],
  'game.action': ['type', 'actorId', 'action', 'target'],
  'game.endTurn': ['type', 'actorId']
});

const validTarget = target => hasFields(target, ['x', 'y']) &&
  [target.x, target.y].every(n => Number.isInteger(n) && n >= 0 && n < 10);

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value))
  };
}

// No importa la presentación del navegador ni simula un DOM. Cada llamada
// crea una sesión, una fuente aleatoria y un almacenamiento temporal propios.
export function createCommandSession({randomSeed, random, progressionMetadata} = {}) {
  const storage = memoryStorage();
  let ports;
  const {context} = createGameSession({
    randomSeed, random, progressionMetadata, getStorage: () => storage, confirm: () => false
  }, options => {
    ports = options;
    return {
      mount() { throw new Error('Una sesión de comandos no monta una interfaz'); },
      render() {
        const {sessionState} = options;
        sessionState.mode = sessionState.state?.phase === 'battle' ? 'battle' :
          sessionState.state ? 'camp' : 'setup';
      }
    };
  });
  const {sessionState, domain} = ports;
  let revision = 0;
  let busy = false;
  let failed = false;

  const snapshot = () => context.state ? structuredClone(context.state) : null;
  const activeHero = () => context.state?.phase === 'battle' ? context.current() : null;
  const status = () => ({
    revision, phase: context.state?.phase ?? null,
    actorId: failed || busy ? null : activeHero()?.id ?? null, failed
  });
  const reject = code => ({ok: false, code, revision});

  function battleActor(actorId, requireAlive = true) {
    if (context.state?.phase !== 'battle') return 'INVALID_PHASE';
    const player = activeHero();
    if (!player || player.id !== actorId || (requireAlive && !context.alive(player))) return 'INVALID_ACTOR';
    return null;
  }

  function withSelection(action, operation) {
    const previous = sessionState.selected;
    sessionState.selected = action;
    try {
      return operation();
    } finally {
      sessionState.selected = previous;
    }
  }

  function actionAvailable(player, action) {
    return !!context.skillDef(player, action) && !!context.canUseSkill(player, action);
  }

  function targetAllowed(player, action, x, y) {
    return withSelection(action, () => actionAvailable(player, action) &&
      !!context.valid(player, action, x, y));
  }

  function legalTargets(actorId, action) {
    if (busy || failed || !actions.includes(action) || battleActor(actorId)) return [];
    const player = activeHero();
    return withSelection(action, () => {
      const targets = [];
      if (!actionAvailable(player, action)) return targets;
      for (let y = 0; y < 10; y++) {
        for (let x = 0; x < 10; x++) {
          if (context.valid(player, action, x, y)) targets.push({x, y});
        }
      }
      return targets;
    });
  }

  function createParty(party) {
    if (context.state) return 'INVALID_PHASE';
    if (!Array.isArray(party) || party.length < 1 || party.length > 4) return 'INVALID_PARTY';
    const players = Array.from(party, player => createCommandCharacter(player, domain));
    if (players.some(player => !player)) return 'INVALID_CHARACTER';
    sessionState.draft = players;
    domain.start();
    if (!context.state) throw new Error('El motor no inició la campaña validada');
    return null;
  }

  function startEncounter() {
    if (!['camp', 'victory', 'lost'].includes(context.state?.phase)) return 'INVALID_PHASE';
    if (domain.campOperations.advanceMission(context.state) !== 'encounter') return 'PENDING_TALENTS';
    domain.newEncounter();
    return null;
  }

  function playAction({actorId, action, target}) {
    const error = battleActor(actorId);
    if (error) return error;
    if (!actions.includes(action)) return 'UNSUPPORTED_ACTION';
    if (!validTarget(target)) return 'INVALID_TARGET';
    if (!targetAllowed(activeHero(), action, target.x, target.y)) return 'ILLEGAL_ACTION';
    // No utilizar selectBattleAction: algunas selecciones ejecutan de inmediato.
    // La tubería normal de act también resuelve las acciones personales.
    sessionState.selected = action;
    context.act(target.x, target.y);
    return null;
  }

  function finishTurn(actorId) {
    // Un héroe puede morir al resolver su propia acción. El turno sigue
    // perteneciendo a ese asiento hasta que el motor avance la iniciativa.
    const error = battleActor(actorId, false);
    if (error) return error;
    const player = activeHero();
    if (player.windPending || player.burrow?.ready) return 'PENDING_ACTION';
    context.endTurn();
    return null;
  }

  function dispatch(command) {
    if (failed) return reject('SESSION_FAILED');
    if (busy) return reject('SESSION_BUSY');
    if (!isRecord(command) || typeof command.type !== 'string') return reject('INVALID_COMMAND');
    if (!Object.hasOwn(schemas, command.type)) return reject('UNKNOWN_COMMAND');
    if (!hasFields(command, schemas[command.type])) return reject('INVALID_COMMAND');
    if (Object.hasOwn(command, 'actorId') && typeof command.actorId !== 'string') return reject('INVALID_COMMAND');
    if (Object.hasOwn(command, 'action') && typeof command.action !== 'string') return reject('INVALID_COMMAND');

    busy = true;
    try {
      let error;
      switch (command.type) {
        case 'game.create': error = createParty(command.party); break;
        case 'game.startEncounter': error = startEncounter(); break;
        case 'game.action': error = playAction(command); break;
        case 'game.endTurn': error = finishTurn(command.actorId); break;
      }
      if (error) return reject(error);
      revision++;
      return {ok: true, revision, snapshot: snapshot()};
    } catch {
      // Un fallo interno no equivale a una acción denegada: podría haber
      // aplicado parte de ella o consumido azar. No continuar esa sesión.
      failed = true;
      return reject('SESSION_FAILED');
    } finally {
      busy = false;
    }
  }

  const validateCharacter = input => !busy && !failed && !context.state && !!createCommandCharacter(input, domain);
  return Object.freeze({dispatch, snapshot, status, legalTargets, validateCharacter, supportedActions: () => [...actions]});
}
