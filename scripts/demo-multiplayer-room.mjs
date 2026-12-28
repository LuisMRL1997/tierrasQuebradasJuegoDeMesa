import {createRoomService} from '../js/multiplayer/room-service.mjs';

const PROTOCOL = 1;
const DEFAULT_SEED = 7;
const DEFAULT_PLAYER_COUNT = 3;
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 4;
const MAX_ITERATIONS = 80;

const CLASS_LABELS = Object.freeze({
  barbaro: 'Bárbaro',
  conjurador: 'Zahorí (conjurador)',
  arcanista: 'Arcanista',
  evocador: 'Hechicero'
});

const ATTACK_ACTIONS_BY_CLASS = Object.freeze({
  barbaro: Object.freeze(['hit']),
  conjurador: Object.freeze(['fireball', 'hit']),
  arcanista: Object.freeze(['hit']),
  evocador: Object.freeze(['evshock', 'hit'])
});

// Cuatro fichas iniciales válidas con clases distintas. El número de jugadores
// decide cuántas se usan, siempre en este orden: 2, 3 o 4.
const HERO_TEMPLATES = Object.freeze([
  {
    hero: {
      name: 'Ada',
      cls: 'barbaro',
      portrait: 1,
      weapon: 0,
      attrs: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      learned: {charge: 1},
      talents: ['baIra']
    }
  },
  {
    hero: {
      name: 'Zoe',
      cls: 'conjurador',
      portrait: 1,
      weapon: 0,
      attrs: [0, 0, 1, 0, 4, 0, 0, 0, 0, 0],
      learned: {summon: 1},
      talents: ['fire']
    }
  },
  {
    hero: {
      name: 'Mira',
      cls: 'arcanista',
      portrait: 1,
      weapon: 0,
      attrs: [0, 0, 2, 0, 0, 0, 0, 0, 3, 0],
      learned: {acGather: 1},
      talents: ['acCarve']
    }
  },
  {
    hero: {
      name: 'Ena',
      cls: 'evocador',
      portrait: 1,
      weapon: 0,
      attrs: [0, 0, 1, 0, 4, 0, 0, 0, 0, 0],
      learned: {evshock: 1},
      talents: ['evOssuary']
    }
  }
]);

function normalizeSeed(raw) {
  const text = String(raw ?? '').trim();
  if (!text) {
    throw new Error('La semilla no puede estar vacía');
  }
  if (/^-?\d+$/.test(text)) {
    const numeric = Number(text);
    if (Number.isSafeInteger(numeric)) {
      return numeric;
    }
  }
  return text;
}

function parsePlayerCount(raw) {
  const text = String(raw ?? '').trim();
  if (!/^\d+$/.test(text)) {
    throw new Error(`El número de jugadores debe ser un entero entre ${MIN_PLAYERS} y ${MAX_PLAYERS}`);
  }
  const count = Number(text);
  if (count < MIN_PLAYERS || count > MAX_PLAYERS) {
    throw new Error(`El número de jugadores debe estar entre ${MIN_PLAYERS} y ${MAX_PLAYERS}`);
  }
  return count;
}

function parseArguments(argv) {
  let seed = DEFAULT_SEED;
  let playerCount = DEFAULT_PLAYER_COUNT;
  let help = false;
  for (let index = 0; index < argv.length; index++) {
    const argument = argv[index];
    if (argument === '--help' || argument === '-h') {
      help = true;
      continue;
    }
    if (argument.startsWith('--seed=')) {
      seed = normalizeSeed(argument.slice('--seed='.length));
      continue;
    }
    if (argument === '--seed') {
      const value = argv[++index];
      if (value === undefined) {
        throw new Error('Falta el valor de --seed');
      }
      seed = normalizeSeed(value);
      continue;
    }
    if (argument.startsWith('--players=')) {
      playerCount = parsePlayerCount(argument.slice('--players='.length));
      continue;
    }
    if (argument === '--players') {
      const value = argv[++index];
      if (value === undefined) {
        throw new Error('Falta el valor de --players');
      }
      playerCount = parsePlayerCount(value);
      continue;
    }
    throw new Error(`Argumento no reconocido: ${argument}`);
  }
  return {seed, playerCount, help};
}

function printUsage() {
  console.log('Uso: node scripts/demo-multiplayer-room.mjs [--seed=<semilla>] [--players=<2-4>]');
  console.log(`  --seed      Semilla determinista de la sala (por defecto: ${DEFAULT_SEED}).`);
  console.log(`  --players   Número de jugadores entre ${MIN_PLAYERS} y ${MAX_PLAYERS} (por defecto: ${DEFAULT_PLAYER_COUNT}).`);
}

function classLabel(cls) {
  return CLASS_LABELS[cls] ?? cls ?? 'sin clase';
}

function formatPosition(unit) {
  if (!Number.isInteger(unit?.x) || !Number.isInteger(unit?.y)) {
    return 'sin tablero';
  }
  return `(${unit.x}, ${unit.y})`;
}

function distanceToClosest(cell, enemies) {
  return Math.min(...enemies.map(enemy => Math.max(Math.abs(cell.x - enemy.x), Math.abs(cell.y - enemy.y))));
}

function runDemo({seed, playerCount}) {
  const idCounters = new Map();
  let commandCounter = 0;
  let roomId = null;
  let inviteCode = null;

  const service = createRoomService({
    makeId(kind) {
      const next = (idCounters.get(kind) ?? 0) + 1;
      idCounters.set(kind, next);
      return `${kind}-${next}`;
    },
    makeSeed: () => seed
  });

  const players = Array.from({length: playerCount}, (_, index) => ({
    subject: `auth:jugador-${index + 1}`,
    name: `Jugador ${index + 1}`,
    memberId: null,
    hero: null
  }));
  const trace = [];
  const host = players[0];

  function nextCommandId() {
    commandCounter++;
    return `cmd-${commandCounter}`;
  }

  function playerBySubject(subject) {
    return players.find(player => player.subject === subject) ?? null;
  }

  function playerByMemberId(memberId) {
    return players.find(player => player.memberId === memberId) ?? null;
  }

  function readRoom() {
    const result = service.snapshot(host.subject, roomId);
    if (!result.accepted) {
      throw new Error(`No se pudo consultar la sala: ${result.error}`);
    }
    return result.snapshot;
  }

  function ownerName(room, heroId) {
    const memberId = room.assignments[heroId];
    const member = room.members.find(candidate => candidate.id === memberId);
    return playerByMemberId(memberId)?.name ?? member?.name ?? 'sin jugador';
  }

  function logSection(title) {
    console.log('');
    console.log(title);
  }

  function printLobby(room) {
    console.log(`  Lobby · sala ${room.id} · seq ${room.seq} · miembros ${room.members.length}`);
    for (const member of room.members) {
      const hero = member.hero
        ? `${member.hero.name} (${classLabel(member.hero.cls)})`
        : 'sin personaje';
      console.log(`  Miembro ${member.name} [${member.id}] · ${hero} · ${member.ready ? 'listo' : 'no listo'}`);
    }
  }

  function printState(room) {
    const game = room.game;
    if (!game) {
      return;
    }
    const actorId = room.actorId;
    const actor = actorId ? game.party.find(hero => hero.id === actorId) : null;
    const turn = actor
      ? `${actor.name} [${actor.id}] (${ownerName(room, actor.id)})`
      : 'ninguno';
    console.log(`  Sala ${room.status} · seq ${room.seq} · motor rev ${room.gameRevision} · fase ${game.phase} · ronda ${game.round ?? '-'} · turno: ${turn}`);
    for (const hero of game.party) {
      const fallen = hero.hp <= 0 ? ' (caído)' : '';
      console.log(`  Héroe ${hero.name} [${hero.id}] · ${classLabel(hero.cls)} · ${ownerName(room, hero.id)} · PS ${hero.hp}${fallen} · FV ${hero.fv ?? '-'} · acciones ${hero.actions ?? '-'} · posición ${formatPosition(hero)}`);
    }
    for (const enemy of game.enemies) {
      const fallen = enemy.hp <= 0 ? ' (caído)' : '';
      console.log(`  Enemigo ${enemy.name} [${enemy.id}] · PS ${enemy.hp}/${enemy.max}${fallen} · posición ${formatPosition(enemy)}`);
    }
  }

  function send(subject, type, payload, label, {expectError = null} = {}) {
    const isEntry = type === 'room.create' || type === 'room.join';
    const beforeSnapshot = roomId ? readRoom() : null;
    const command = {
      protocol: PROTOCOL,
      commandId: nextCommandId(),
      type,
      payload
    };
    if (!isEntry) {
      command.roomId = roomId;
      command.expectedSeq = beforeSnapshot.seq;
    }
    const response = service.dispatch(subject, command);
    const afterSnapshot = response.accepted
      ? response.snapshot
      : (roomId ? readRoom() : null);
    const beforeSeq = beforeSnapshot?.seq ?? null;
    const beforeRevision = beforeSnapshot?.gameRevision ?? 0;
    const afterSeq = afterSnapshot?.seq ?? null;
    const afterRevision = afterSnapshot?.gameRevision ?? 0;
    const playerName = playerBySubject(subject)?.name ?? subject;

    if (expectError) {
      if (response.accepted || response.error !== expectError) {
        throw new Error(`Se esperaba el rechazo ${expectError} en "${label}" y se obtuvo ${JSON.stringify(response)}`);
      }
      if (beforeSnapshot) {
        if (response.seq !== beforeSnapshot.seq) {
          throw new Error(`El rechazo ${expectError} alteró la secuencia de sala`);
        }
        if (JSON.stringify(afterSnapshot) !== JSON.stringify(beforeSnapshot)) {
          throw new Error(`El rechazo ${expectError} alteró la instantánea confirmada`);
        }
      }
    } else if (!response.accepted) {
      throw new Error(`Comando rechazado: ${label} (${response.error})`);
    }

    const accepted = response.accepted;
    trace.push({
      kind: 'command',
      commandId: command.commandId,
      playerName,
      type,
      accepted,
      error: accepted ? null : response.error,
      seqBefore: beforeSeq,
      seqAfter: afterSeq,
      revBefore: beforeRevision,
      revAfter: afterRevision
    });

    console.log('');
    if (accepted) {
      console.log(`[sala seq ${beforeSeq ?? '-'} -> ${afterSeq} · motor rev ${beforeRevision} -> ${afterRevision}] ${label} (${command.commandId})`);
    } else {
      console.log(`[sala seq ${beforeSeq} sin cambios · motor rev ${beforeRevision} sin cambios] ${label} (${command.commandId}) -> RECHAZADO (${response.error})`);
    }
    return {command, response, before: beforeSnapshot, after: afterSnapshot};
  }

  function queryTargets(owner, actorId, action) {
    const result = service.legalTargets(owner.subject, roomId, actorId, action);
    if (!result.accepted) {
      if (result.error === 'UNSUPPORTED_ACTION') {
        return [];
      }
      throw new Error(`No se pudieron consultar objetivos de ${action}: ${result.error}`);
    }
    return result.targets;
  }

  function chooseAttack(owner, actorId, hero, enemies) {
    const candidates = ATTACK_ACTIONS_BY_CLASS[hero.cls] ?? ['hit'];
    for (const action of candidates) {
      const targets = queryTargets(owner, actorId, action);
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
      return {action, target: sortedTargets[0]};
    }
    return null;
  }

  function chooseGameCommand(owner, room) {
    const actorId = room.actorId;
    const game = room.game;
    const hero = game.party.find(candidate => candidate.id === actorId);
    const enemies = game.enemies.filter(enemy => enemy.hp > 0);
    if (!hero || hero.hp <= 0 || enemies.length === 0) {
      return {type: 'game.endTurn', payload: {actorId}};
    }

    const attack = chooseAttack(owner, actorId, hero, enemies);
    if (attack) {
      return {
        type: 'game.action',
        payload: {actorId, action: attack.action, target: attack.target}
      };
    }

    const currentDistance = distanceToClosest(hero, enemies);
    const moves = queryTargets(owner, actorId, 'move')
      .map(target => ({target, distance: distanceToClosest(target, enemies)}))
      .filter(option => option.distance < currentDistance)
      .sort((left, right) =>
        left.distance - right.distance ||
        left.target.y - right.target.y ||
        left.target.x - right.target.x
      );
    if (moves.length > 0) {
      return {
        type: 'game.action',
        payload: {actorId, action: 'move', target: moves[0].target}
      };
    }
    return {type: 'game.endTurn', payload: {actorId}};
  }

  function describeGameCommand(type, payload, owner, hero) {
    const heroName = hero?.name ?? payload.actorId;
    if (type === 'game.endTurn') {
      return `${owner.name} termina el turno de ${heroName} [${payload.actorId}]`;
    }
    const target = `(${payload.target.x}, ${payload.target.y})`;
    if (payload.action === 'hit') {
      return `${owner.name} ataca con ${heroName} a ${target}`;
    }
    if (payload.action === 'fireball') {
      return `${owner.name} lanza Bola de fuego con ${heroName} a ${target}`;
    }
    if (payload.action === 'evshock') {
      return `${owner.name} lanza Choque etéreo con ${heroName} a ${target}`;
    }
    if (payload.action === 'move') {
      return `${owner.name} mueve a ${heroName} a ${target}`;
    }
    return `${owner.name} ejecuta ${payload.action} con ${heroName} en ${target}`;
  }

  function verifyReplay(subject, player, request, originalResponse) {
    const beforeReplay = readRoom();
    const replayResponse = service.dispatch(subject, structuredClone(request));
    const afterReplay = readRoom();
    if (!replayResponse.accepted || replayResponse.commandId !== request.commandId) {
      throw new Error(`El reenvío de ${request.commandId} no devolvió la respuesta original`);
    }
    if (replayResponse.seq !== originalResponse.seq) {
      throw new Error('El reenvío de un comando no devolvió la secuencia original');
    }
    if (JSON.stringify(replayResponse.snapshot) !== JSON.stringify(originalResponse.snapshot)) {
      throw new Error('El reenvío de un comando devolvió una instantánea distinta');
    }
    if (JSON.stringify(afterReplay) !== JSON.stringify(beforeReplay)) {
      throw new Error('El reenvío de un comando modificó la sala');
    }
    trace.push({
      kind: 'replay',
      commandId: request.commandId,
      playerName: player.name,
      type: request.type,
      accepted: true,
      error: null,
      seqBefore: beforeReplay.seq,
      seqAfter: afterReplay.seq,
      revBefore: beforeReplay.gameRevision,
      revAfter: afterReplay.gameRevision
    });
    console.log('');
    console.log(`[deduplicación] ${player.name} reenvía ${request.commandId} con el mismo commandId y contenido`);
    console.log(`  Respuesta en caché: aceptado · commandId ${replayResponse.commandId} · seq original ${replayResponse.seq} · motor rev ${replayResponse.snapshot.gameRevision}`);
    console.log(`  Estado actual intacto: sala seq ${afterReplay.seq} · motor rev ${afterReplay.gameRevision} · la acción no se ejecutó dos veces.`);
    return {
      commandId: request.commandId,
      originalSeq: replayResponse.seq,
      currentSeq: afterReplay.seq,
      gameRevision: afterReplay.gameRevision
    };
  }

  console.log('=== Tierras Quebradas · demostración del servicio de salas ===');
  console.log(`Semilla determinista: ${seed}`);
  console.log(`Jugadores simulados: ${playerCount} (rango ${MIN_PLAYERS}-${MAX_PLAYERS})`);
  console.log(`Límite de iteraciones de combate: ${MAX_ITERATIONS}`);

  logSection('1. Crear la sala y unir participantes');
  const created = send(host.subject, 'room.create', {name: host.name}, `${host.name} crea la sala`);
  roomId = created.response.snapshot.id;
  inviteCode = created.response.inviteCode;
  host.memberId = created.response.memberId;
  console.log(`  Sala ${roomId} · código de invitación ${inviteCode} · anfitrión ${host.name} [${host.memberId}]`);
  for (const player of players.slice(1)) {
    const joined = send(
      player.subject,
      'room.join',
      {name: player.name, inviteCode},
      `${player.name} se une con el código ${inviteCode}`
    );
    player.memberId = joined.response.memberId;
  }
  printLobby(readRoom());

  logSection('2. Elegir personajes y marcar listos');
  players.forEach((player, index) => {
    const template = HERO_TEMPLATES[index];
    player.hero = structuredClone(template.hero);
    send(
      player.subject,
      'party.setHero',
      {hero: structuredClone(player.hero)},
      `${player.name} elige a ${player.hero.name} (${classLabel(player.hero.cls)})`
    );
    send(player.subject, 'room.ready', {ready: true}, `${player.name} se marca listo`);
  });
  printLobby(readRoom());

  logSection('3. Iniciar la sala y el encuentro');
  send(host.subject, 'room.start', {}, `${host.name} (anfitrión) inicia la sala`);
  send(host.subject, 'game.startEncounter', {}, `${host.name} (anfitrión) inicia el encuentro`);
  const startedRoom = readRoom();
  console.log('');
  console.log('  Asignación de personajes:');
  for (const hero of startedRoom.game.party) {
    const memberId = startedRoom.assignments[hero.id];
    console.log(`  Héroe ${hero.name} [${hero.id}] · ${classLabel(hero.cls)} -> ${ownerName(startedRoom, hero.id)} [miembro ${memberId}]`);
  }
  printState(startedRoom);

  logSection('4. Comprobar que un jugador no puede controlar personajes ajenos');
  const battleRoom = readRoom();
  const currentActorId = battleRoom.actorId;
  if (!currentActorId) {
    throw new Error('El encuentro no tiene un héroe en turno');
  }
  const ownerMemberId = battleRoom.assignments[currentActorId];
  const currentOwner = players.find(player => player.memberId === ownerMemberId);
  const intruder = players.find(player => player !== currentOwner);
  if (!currentOwner || !intruder) {
    throw new Error('No se pudo identificar al propietario y a otro jugador');
  }
  const currentHero = battleRoom.game.party.find(hero => hero.id === currentActorId);
  const intruderHero = battleRoom.game.party.find(hero => battleRoom.assignments[hero.id] === intruder.memberId);
  if (!currentHero || !intruderHero) {
    throw new Error('No se pudieron identificar los héroes para la prueba de propiedad');
  }
  const moveQuery = service.legalTargets(currentOwner.subject, roomId, currentActorId, 'move');
  const exampleTarget = moveQuery.accepted && moveQuery.targets.length > 0
    ? moveQuery.targets[0]
    : {x: 0, y: 0};
  send(
    intruder.subject,
    'game.action',
    {actorId: currentActorId, action: 'move', target: exampleTarget},
    `${intruder.name} intenta mover a ${currentHero.name} [${currentActorId}], que pertenece a ${currentOwner.name}`,
    {expectError: 'NOT_YOUR_HERO'}
  );
  send(
    intruder.subject,
    'game.endTurn',
    {actorId: intruderHero.id},
    `${intruder.name} intenta terminar el turno de ${intruderHero.name} [${intruderHero.id}] fuera de su turno`,
    {expectError: 'NOT_YOUR_TURN'}
  );

  logSection('5. Combate automático y deduplicación de comandos');
  let iterations = 0;
  let replayVerified = false;
  let replaySummary = null;
  const actionCounts = {};

  while (iterations < MAX_ITERATIONS) {
    const room = readRoom();
    if (room.status === 'failed') {
      throw new Error('La sala quedó bloqueada por un fallo del motor');
    }
    if (room.status !== 'active' || !room.game || room.game.phase !== 'battle') {
      break;
    }
    const actorId = room.actorId;
    if (!actorId) {
      throw new Error('La fase de combate no tiene un héroe en turno');
    }
    const actorHero = room.game.party.find(hero => hero.id === actorId);
    const actorMemberId = room.assignments[actorId];
    const owner = playerByMemberId(actorMemberId);
    if (!owner || !actorHero) {
      throw new Error(`El héroe ${actorId} no tiene jugador propietario`);
    }

    const decision = chooseGameCommand(owner, room);
    const label = describeGameCommand(decision.type, decision.payload, owner, actorHero);
    const outcome = send(owner.subject, decision.type, decision.payload, label);
    iterations++;
    const actionKey = decision.type === 'game.action' ? decision.payload.action : 'endTurn';
    actionCounts[actionKey] = (actionCounts[actionKey] ?? 0) + 1;
    printState(outcome.after);

    if (!replayVerified) {
      replaySummary = verifyReplay(owner.subject, owner, outcome.command, outcome.response);
      replayVerified = true;
      printState(readRoom());
    }
  }

  const finalRoom = readRoom();
  if (!replayVerified) {
    throw new Error('No se pudo demostrar la deduplicación de comandos durante el combate');
  }
  if (!finalRoom.game) {
    throw new Error('La sala no tiene estado de partida al finalizar');
  }

  console.log('');
  console.log('=== Resultado final ===');
  if (finalRoom.game.phase === 'battle' && iterations >= MAX_ITERATIONS) {
    console.log(`Límite de ${MAX_ITERATIONS} iteraciones alcanzado; el encuentro continúa en fase "${finalRoom.game.phase}".`);
  } else {
    console.log(`Encuentro finalizado en fase "${finalRoom.game.phase}" tras ${iterations} iteraciones (límite ${MAX_ITERATIONS}).`);
  }
  console.log(`Sala ${finalRoom.id} · estado ${finalRoom.status} · secuencia final ${finalRoom.seq} · revisión final del motor ${finalRoom.gameRevision}`);
  const actionSummary = Object.entries(actionCounts)
    .map(([action, count]) => `${action} ${count}`)
    .join(' · ');
  console.log(`Acciones de combate aceptadas: ${actionSummary || 'ninguna'}`);
  console.log('Verificación de propiedad: rechazos NOT_YOUR_HERO y NOT_YOUR_TURN sin cambios en sala ni motor.');
  console.log(`Verificación de deduplicación: ${replaySummary.commandId} reenviado sin repetir la acción (seq original ${replaySummary.originalSeq}, seq actual ${replaySummary.currentSeq}, motor rev ${replaySummary.gameRevision}).`);
  printState(finalRoom);
  console.log('');
  console.log('Secuencia de comandos de sala:');
  for (const entry of trace) {
    if (entry.kind === 'replay') {
      console.log(`  [dedupe] ${entry.commandId} · ${entry.playerName} · reenvío de ${entry.type} -> aceptado desde caché · sala seq ${entry.seqBefore} -> ${entry.seqAfter} · motor rev ${entry.revBefore} -> ${entry.revAfter}`);
      continue;
    }
    const outcome = entry.accepted ? 'aceptado' : `rechazado (${entry.error})`;
    const seqText = entry.seqBefore === null ? `- -> ${entry.seqAfter}` : `${entry.seqBefore} -> ${entry.seqAfter}`;
    console.log(`  ${entry.commandId} · ${entry.playerName} · ${entry.type} -> ${outcome} · sala seq ${seqText} · motor rev ${entry.revBefore} -> ${entry.revAfter}`);
  }
}

function main() {
  let options;
  try {
    options = parseArguments(process.argv.slice(2));
  } catch (error) {
    console.error(`Error: ${error.message}`);
    printUsage();
    process.exitCode = 1;
    return;
  }
  if (options.help) {
    printUsage();
    return;
  }
  try {
    runDemo(options);
  } catch (error) {
    console.error(`Error durante la demostración: ${error.message}`);
    process.exitCode = 1;
  }
}

main();
