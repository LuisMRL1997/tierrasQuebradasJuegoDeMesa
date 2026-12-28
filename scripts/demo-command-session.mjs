import {createCommandSession} from '../js/engine/command-session.mjs';

const RANDOM_SEED = 2;
const MAX_ITERATIONS = 80;
const HEROES = [
  {
    name: 'Ada',
    cls: 'barbaro',
    portrait: 1,
    weapon: 0,
    attrs: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    learned: {charge: 1},
    talents: ['baIra']
  },
  {
    name: 'Zoe',
    cls: 'conjurador',
    portrait: 1,
    weapon: 0,
    attrs: [0, 0, 1, 0, 4, 0, 0, 0, 0, 0],
    learned: {summon: 1},
    talents: ['fire']
  },
  {
    name: 'Mira',
    cls: 'arcanista',
    portrait: 1,
    weapon: 0,
    attrs: [0, 0, 2, 0, 0, 0, 0, 0, 3, 0],
    learned: {acGather: 1},
    talents: ['acCarve']
  }
];
const PLAYERS = [
  {id: 'jugador-1', name: 'Jugador 1'},
  {id: 'jugador-2', name: 'Jugador 2'},
  {id: 'jugador-3', name: 'Jugador 3'}
];
const CLASS_LABELS = {
  barbaro: 'Bárbaro',
  conjurador: 'Zahorí (conjurador)',
  arcanista: 'Arcanista'
};
const ATTACK_ACTIONS_BY_CLASS = Object.freeze({
  barbaro: Object.freeze(['hit']),
  conjurador: Object.freeze(['fireball', 'hit']),
  arcanista: Object.freeze(['hit'])
});

const session = createCommandSession({randomSeed: RANDOM_SEED});
const playerByHeroId = new Map();
const history = [];

function playerForHero(heroId) {
  return playerByHeroId.get(heroId) ?? null;
}

function findHero(snapshot, heroId) {
  return snapshot?.party.find(hero => hero.id === heroId) ?? null;
}

function formatPosition(unit) {
  if (!Number.isInteger(unit.x) || !Number.isInteger(unit.y)) {
    return 'sin tablero';
  }
  return `(${unit.x}, ${unit.y})`;
}

function classLabel(cls) {
  return CLASS_LABELS[cls] ?? cls ?? 'sin clase';
}

function formatTurn(snapshot, actorId) {
  if (!actorId) {
    return 'ninguno';
  }
  const hero = findHero(snapshot, actorId);
  const player = playerForHero(actorId);
  return `${hero?.name ?? actorId} [${actorId}] (${player?.name ?? 'sin jugador'})`;
}

function printState() {
  const status = session.status();
  const snapshot = session.snapshot();
  const round = snapshot?.round ?? '-';
  const turn = formatTurn(snapshot, status.actorId);
  console.log(`  Revisión ${status.revision} · fase ${status.phase} · ronda ${round} · turno: ${turn}`);
  if (!snapshot) {
    return;
  }
  for (const hero of snapshot.party) {
    const player = playerForHero(hero.id);
    const fallen = hero.hp <= 0 ? ' (caído)' : '';
    console.log(`  Héroe ${hero.name} [${hero.id}] · ${classLabel(hero.cls)} · ${player?.name ?? 'sin jugador'} · PS ${hero.hp}${fallen} · FV ${hero.fv ?? '-'} · acciones ${hero.actions ?? '-'} · posición ${formatPosition(hero)}`);
  }
  for (const enemy of snapshot.enemies) {
    const fallen = enemy.hp <= 0 ? ' (caído)' : '';
    console.log(`  Enemigo ${enemy.name} [${enemy.id}] · PS ${enemy.hp}/${enemy.max}${fallen} · posición ${formatPosition(enemy)}`);
  }
}

function recordAndLog(label, response, beforeRevision) {
  history.push({
    revision: response.revision,
    accepted: response.ok,
    code: response.ok ? null : response.code,
    label
  });
  console.log('');
  if (response.ok) {
    console.log(`[revisión ${beforeRevision} -> ${response.revision}] ${label}`);
  } else {
    console.log(`[revisión ${beforeRevision} sin cambios] ${label} -> RECHAZADO (${response.code})`);
  }
  printState();
}

function accept(command, label) {
  const beforeRevision = session.status().revision;
  const response = session.dispatch(command);
  if (!response.ok) {
    throw new Error(`Comando rechazado: ${label} (${response.code})`);
  }
  recordAndLog(label, response, beforeRevision);
  return response;
}

function distanceToClosest(cell, enemies) {
  return Math.min(...enemies.map(enemy => Math.max(Math.abs(cell.x - enemy.x), Math.abs(cell.y - enemy.y))));
}

function chooseAttack(actorId, hero, enemies) {
  const candidates = ATTACK_ACTIONS_BY_CLASS[hero.cls] ?? ['hit'];
  for (const action of candidates) {
    const targets = session.legalTargets(actorId, action);
    if (targets.length === 0) {
      continue;
    }
    const sortedTargets = [...targets].sort((left, right) => {
      const leftEnemy = enemies.find(enemy => enemy.x === left.x && enemy.y === left.y);
      const rightEnemy = enemies.find(enemy => enemy.x === right.x && enemy.y === right.y);
      const leftHp = leftEnemy?.hp ?? Number.MAX_SAFE_INTEGER;
      const rightHp = rightEnemy?.hp ?? Number.MAX_SAFE_INTEGER;
      return leftHp - rightHp || left.y - right.y || left.x - right.x;
    });
    return {type: 'game.action', actorId, action, target: sortedTargets[0]};
  }
  return null;
}

function chooseCommand(snapshot, actorId) {
  const hero = findHero(snapshot, actorId);
  const enemies = snapshot.enemies.filter(enemy => enemy.hp > 0);
  if (!hero || hero.hp <= 0 || enemies.length === 0) {
    return {type: 'game.endTurn', actorId};
  }
  const attack = chooseAttack(actorId, hero, enemies);
  if (attack) {
    return attack;
  }
  const currentDistance = distanceToClosest(hero, enemies);
  const moves = session.legalTargets(actorId, 'move')
    .map(target => ({target, distance: distanceToClosest(target, enemies)}))
    .filter(option => option.distance < currentDistance)
    .sort((left, right) => left.distance - right.distance || left.target.y - right.target.y || left.target.x - right.target.x);
  if (moves.length > 0) {
    return {type: 'game.action', actorId, action: 'move', target: moves[0].target};
  }
  return {type: 'game.endTurn', actorId};
}

function describeCommand(command, snapshot) {
  const hero = findHero(snapshot, command.actorId);
  const player = playerForHero(command.actorId);
  const heroName = hero?.name ?? command.actorId;
  const playerName = player?.name ?? 'Sin jugador';
  if (command.type === 'game.endTurn') {
    return `${playerName} termina el turno de ${heroName}`;
  }
  const target = `(${command.target.x}, ${command.target.y})`;
  if (command.action === 'hit') {
    return `${playerName} ataca con ${heroName} a ${target}`;
  }
  if (command.action === 'fireball') {
    return `${playerName} lanza Bola de fuego con ${heroName} a ${target}`;
  }
  if (command.action === 'move') {
    return `${playerName} mueve a ${heroName} a ${target}`;
  }
  return `${playerName} ejecuta ${command.action} con ${heroName} en ${target}`;
}

console.log('=== Tierras Quebradas · demostración de comandos ===');
console.log(`Semilla determinista: ${RANDOM_SEED}`);
console.log(`Límite de iteraciones: ${MAX_ITERATIONS}`);

const createLabel = `Crear campaña con ${HEROES.map(hero => hero.name).join(' y ')}`;
const creation = session.dispatch({type: 'game.create', party: HEROES});
if (!creation.ok) {
  throw new Error(`No se pudo crear la campaña (${creation.code})`);
}
creation.snapshot.party.forEach((hero, index) => {
  playerByHeroId.set(hero.id, PLAYERS[index]);
});
console.log('');
console.log('Asociación de jugadores:');
for (const player of PLAYERS) {
  const entry = [...playerByHeroId.entries()].find(([, owner]) => owner.id === player.id);
  const hero = findHero(creation.snapshot, entry?.[0]);
  console.log(`  ${player.name} [${player.id}] -> héroe ${hero?.name ?? 'desconocido'} [${hero?.id ?? 'sin id'}] · clase ${classLabel(hero?.cls)}`);
}
recordAndLog(createLabel, creation, 0);

const started = accept({type: 'game.startEncounter'}, 'Iniciar encuentro');
if (session.status().phase !== 'battle') {
  throw new Error('El encuentro no entró en fase de combate');
}

const beforeRejection = session.status();
const beforeSnapshot = session.snapshot();
const activeHeroId = beforeRejection.actorId;
const otherHero = beforeSnapshot.party.find(hero => hero.id !== activeHeroId);
if (!activeHeroId || !otherHero) {
  throw new Error('No se pudo preparar el intento fuera de turno');
}
const exampleTarget = session.legalTargets(activeHeroId, 'move')[0] ?? {x: 0, y: 0};
const rejectLabel = `${playerForHero(otherHero.id).name} intenta mover a ${otherHero.name} fuera de su turno`;
const rejection = session.dispatch({
  type: 'game.action',
  actorId: otherHero.id,
  action: 'move',
  target: exampleTarget
});
if (rejection.ok || rejection.code !== 'INVALID_ACTOR') {
  throw new Error(`Se esperaba INVALID_ACTOR y se obtuvo ${JSON.stringify(rejection)}`);
}
if (rejection.revision !== beforeRejection.revision) {
  throw new Error('El rechazo modificó la revisión');
}
if (JSON.stringify(session.snapshot()) !== JSON.stringify(beforeSnapshot)) {
  throw new Error('El rechazo modificó el estado de la partida');
}
if (JSON.stringify(session.status()) !== JSON.stringify(beforeRejection)) {
  throw new Error('El rechazo modificó el estado de la sesión');
}
recordAndLog(rejectLabel, rejection, beforeRejection.revision);

let iterations = 0;
while (session.status().phase === 'battle' && iterations < MAX_ITERATIONS) {
  const snapshot = session.snapshot();
  const {actorId} = session.status();
  if (!actorId) {
    throw new Error('La fase de combate no tiene un héroe en turno');
  }
  const command = chooseCommand(snapshot, actorId);
  const label = describeCommand(command, snapshot);
  accept(command, label);
  iterations++;
}

const finalStatus = session.status();
console.log('');
console.log('=== Resumen de la demostración ===');
if (finalStatus.phase === 'battle') {
  console.log(`Límite de ${MAX_ITERATIONS} iteraciones alcanzado; el encuentro continúa en revisión ${finalStatus.revision}.`);
} else {
  console.log(`Encuentro finalizado en fase "${finalStatus.phase}" tras ${iterations} iteraciones y revisión ${finalStatus.revision}.`);
}
console.log('Comandos y acciones registrados:');
for (const entry of history) {
  const outcome = entry.accepted ? 'aceptado' : `rechazado (${entry.code})`;
  console.log(`  Revisión ${entry.revision} · ${outcome} · ${entry.label}`);
}
console.log('Estado final:');
printState();
