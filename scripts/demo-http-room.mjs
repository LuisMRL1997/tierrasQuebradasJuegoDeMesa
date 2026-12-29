import {randomUUID} from 'node:crypto';

const DEFAULT_URL = 'http://127.0.0.1:8080';
const PROTOCOL = 1;
const MAX_ITERATIONS = 80;
const REQUEST_TIMEOUT_MS = 10000;

const CLASS_LABELS = Object.freeze({
  barbaro: 'Bárbaro',
  conjurador: 'Zahorí (conjurador)'
});

const ATTACK_ACTIONS_BY_CLASS = Object.freeze({
  barbaro: Object.freeze(['hit']),
  conjurador: Object.freeze(['fireball', 'hit'])
});

const HEROES = Object.freeze([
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
  }
]);

function normalizeServerUrl(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`URL inválida: ${raw}`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('--url debe usar http:// o https://');
  }
  if (url.username || url.password) {
    throw new Error('--url no debe incluir credenciales');
  }
  if (url.search || url.hash) {
    throw new Error('--url no debe incluir query ni fragmento');
  }
  return url.href.replace(/\/+$/, '');
}

function parseArguments(argv) {
  let rawUrl = DEFAULT_URL;
  let help = false;
  for (let index = 0; index < argv.length; index++) {
    const argument = argv[index];
    if (argument === '--help' || argument === '-h') {
      help = true;
      continue;
    }
    if (argument.startsWith('--url=')) {
      rawUrl = argument.slice('--url='.length);
      continue;
    }
    if (argument === '--url') {
      const value = argv[++index];
      if (value === undefined) {
        throw new Error('Falta el valor de --url');
      }
      rawUrl = value;
      continue;
    }
    throw new Error(`Argumento no reconocido: ${argument}`);
  }
  return {baseUrl: normalizeServerUrl(rawUrl), help};
}

function printUsage() {
  console.log('Uso: node scripts/demo-http-room.mjs [--url=<url>]');
  console.log(`  --url   URL del servidor multijugador (por defecto: ${DEFAULT_URL}).`);
  console.log('          Ejemplo: node server/start.mjs en otra terminal.');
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

function formatExpiry(expiresAt) {
  if (!Number.isFinite(expiresAt)) {
    return 'fecha desconocida';
  }
  try {
    return new Date(expiresAt).toISOString();
  } catch {
    return 'fecha inválida';
  }
}

function sameJson(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function distanceToClosest(cell, enemies) {
  return Math.min(...enemies.map(enemy => Math.max(Math.abs(cell.x - enemy.x), Math.abs(cell.y - enemy.y))));
}

function ownerForHero(snapshot, heroId, players) {
  const memberId = snapshot.assignments?.[heroId];
  return players.find(player => player.memberId === memberId) ?? null;
}

function printLobby(snapshot, players) {
  console.log(`  Lobby · sala ${snapshot.id} · seq ${snapshot.seq} · miembros ${snapshot.members.length}`);
  for (const member of snapshot.members) {
    const player = players.find(candidate => candidate.memberId === member.id);
    const hero = member.hero
      ? `${member.hero.name} (${classLabel(member.hero.cls)})`
      : 'sin personaje';
    console.log(`  Miembro ${member.name} [${member.id}] · ${player?.name ?? 'sin jugador'} · ${hero} · ${member.ready ? 'listo' : 'no listo'}`);
  }
}

function printState(snapshot, players) {
  const game = snapshot.game;
  if (!game) {
    return;
  }
  const actorId = snapshot.actorId;
  const actor = actorId ? game.party.find(hero => hero.id === actorId) : null;
  const actorOwner = actorId ? ownerForHero(snapshot, actorId, players) : null;
  const turn = actor
    ? `${actor.name} [${actor.id}] (${actorOwner?.name ?? 'sin jugador'})`
    : 'ninguno';
  console.log(`  Sala ${snapshot.status} · seq ${snapshot.seq} · motor rev ${snapshot.gameRevision} · fase ${game.phase} · ronda ${game.round ?? '-'} · turno: ${turn}`);
  for (const hero of game.party) {
    const owner = ownerForHero(snapshot, hero.id, players);
    const fallen = hero.hp <= 0 ? ' (caído)' : '';
    console.log(`  Héroe ${hero.name} [${hero.id}] · ${classLabel(hero.cls)} · ${owner?.name ?? 'sin jugador'} · PS ${hero.hp}${fallen} · FV ${hero.fv ?? '-'} · acciones ${hero.actions ?? '-'} · posición ${formatPosition(hero)}`);
  }
  for (const enemy of game.enemies) {
    const fallen = enemy.hp <= 0 ? ' (caído)' : '';
    console.log(`  Enemigo ${enemy.name} [${enemy.id}] · PS ${enemy.hp}/${enemy.max}${fallen} · posición ${formatPosition(enemy)}`);
  }
}

async function runDemo({baseUrl}) {
  const players = [
    {name: 'Jugador 1', hero: HEROES[0], token: null, memberId: null, expiresAt: null},
    {name: 'Jugador 2', hero: HEROES[1], token: null, memberId: null, expiresAt: null}
  ];
  const [host, guest] = players;
  const trace = [];
  const actionCounts = {};
  const runToken = randomUUID();
  let commandCounter = 0;
  let roomId = null;
  let inviteCode = null;
  let latestSnapshot = null;

  function nextCommandId() {
    commandCounter++;
    return `http-${runToken}-${commandCounter}`;
  }

  function logSection(title) {
    console.log('');
    console.log(title);
  }

  async function requestJson(path, {method = 'GET', token = null, body = null} = {}) {
    const headers = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    if (body !== null) {
      headers['Content-Type'] = 'application/json';
    }
    let response;
    try {
      response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === null ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      });
    } catch (error) {
      const code = error?.cause?.code ?? error?.code ?? '';
      const timeout = error?.name === 'TimeoutError' || error?.name === 'AbortError';
      const reason = timeout
        ? `tiempo de espera agotado (${REQUEST_TIMEOUT_MS} ms)`
        : `conexión fallida${code ? ` (${code})` : ''}`;
      throw new Error(`No se pudo contactar con ${baseUrl}${path}: ${reason}. Comprueba que el servidor esté arrancado (node server/start.mjs).`);
    }
    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    if (!data || typeof data !== 'object') {
      throw new Error(`Respuesta no JSON del servidor en ${path} (HTTP ${response.status})`);
    }
    return {status: response.status, data};
  }

  function errorCode(data) {
    return typeof data?.error === 'string' ? data.error : 'sin detalle';
  }

  async function readHealth() {
    const result = await requestJson('/health');
    if (result.status !== 200 || result.data.ok !== true || result.data.protocol !== PROTOCOL) {
      throw new Error(`Salud del servidor inválida en /health (HTTP ${result.status}, ${errorCode(result.data)})`);
    }
    return result.data;
  }

  async function issueGuest(player) {
    const result = await requestJson('/api/v1/guests', {method: 'POST', body: {}});
    if (result.status !== 201 || result.data.protocol !== PROTOCOL ||
        typeof result.data.token !== 'string' || result.data.token.length === 0) {
      throw new Error(`No se pudo emitir la credencial de ${player.name} (HTTP ${result.status}, ${errorCode(result.data)})`);
    }
    player.token = result.data.token;
    player.expiresAt = result.data.expiresAt;
  }

  async function getProtected(path, player) {
    const result = await requestJson(path, {token: player.token});
    if (result.status !== 200 || typeof result.data.accepted !== 'boolean') {
      throw new Error(`Error HTTP ${result.status} al consultar ${path} (${errorCode(result.data)})`);
    }
    return result.data;
  }

  async function postCommand(player, command) {
    const result = await requestJson('/api/v1/commands', {
      method: 'POST',
      token: player.token,
      body: command
    });
    if (result.status !== 200 || typeof result.data.accepted !== 'boolean') {
      throw new Error(`Error HTTP ${result.status} al enviar ${command.type} (${errorCode(result.data)})`);
    }
    return result.data;
  }

  async function fetchSnapshot(player) {
    const data = await getProtected(`/api/v1/rooms/${encodeURIComponent(roomId)}`, player);
    if (!data.accepted) {
      throw new Error(`No se pudo consultar la sala: ${data.error}`);
    }
    if (!data.snapshot || data.snapshot.seq !== data.seq) {
      throw new Error('Instantánea de sala incoherente');
    }
    return data.snapshot;
  }

  async function queryTargets(player, actorId, action) {
    const query = new URLSearchParams({actorId, action});
    const data = await getProtected(`/api/v1/rooms/${encodeURIComponent(roomId)}/targets?${query}`, player);
    if (!data.accepted) {
      if (data.error === 'UNSUPPORTED_ACTION') {
        return [];
      }
      throw new Error(`No se pudieron consultar objetivos de ${action}: ${data.error}`);
    }
    if (!Array.isArray(data.targets)) {
      throw new Error(`Respuesta de objetivos inválida para ${action}`);
    }
    return data.targets;
  }

  async function dispatchCommand(player, type, payload, label, {expectError = null} = {}) {
    const isEntry = type === 'room.create' || type === 'room.join';
    const before = latestSnapshot;
    const command = {
      protocol: PROTOCOL,
      commandId: nextCommandId(),
      type,
      payload
    };
    if (!isEntry) {
      if (!roomId || !before) {
        throw new Error(`No hay sala activa para enviar ${type}`);
      }
      command.roomId = roomId;
      command.expectedSeq = before.seq;
    }
    const response = await postCommand(player, command);
    let acceptedSnapshot = null;
    if (expectError) {
      if (response.accepted || response.error !== expectError) {
        const actual = response.accepted ? 'aceptación inesperada' : response.error;
        throw new Error(`Se esperaba el rechazo ${expectError} en "${label}" y se obtuvo ${actual}`);
      }
      if (!isEntry && response.seq !== before.seq) {
        throw new Error(`El rechazo ${expectError} alteró la secuencia de la sala`);
      }
    } else {
      if (!response.accepted) {
        throw new Error(`Comando rechazado: ${label} (${response.error ?? 'sin código'})`);
      }
      if (!response.snapshot || response.snapshot.seq !== response.seq) {
        throw new Error(`Respuesta incoherente del servidor en "${label}"`);
      }
      latestSnapshot = response.snapshot;
      acceptedSnapshot = response.snapshot;
    }

    const beforeSeq = before?.seq ?? null;
    const afterSeq = acceptedSnapshot?.seq ?? beforeSeq;
    const beforeRevision = before?.gameRevision ?? 0;
    const afterRevision = acceptedSnapshot?.gameRevision ?? beforeRevision;
    trace.push({
      kind: 'command',
      commandId: command.commandId,
      playerName: player.name,
      type,
      accepted: response.accepted,
      error: response.accepted ? null : response.error,
      seqBefore: beforeSeq,
      seqAfter: afterSeq,
      revBefore: beforeRevision,
      revAfter: afterRevision
    });

    console.log('');
    if (response.accepted) {
      console.log(`[sala seq ${beforeSeq ?? '-'} -> ${afterSeq} · motor rev ${beforeRevision} -> ${afterRevision}] ${player.name}: ${label} (${command.commandId})`);
    } else {
      console.log(`[sala seq ${beforeSeq ?? '-'} sin cambios · motor rev ${beforeRevision} sin cambios] ${player.name}: ${label} (${command.commandId}) -> RECHAZADO (${response.error})`);
    }
    return {command, response, before, after: acceptedSnapshot};
  }

  async function verifyUnchanged(player, expectedSnapshot, context) {
    const current = await fetchSnapshot(player);
    if (current.seq !== expectedSnapshot.seq ||
        current.gameRevision !== expectedSnapshot.gameRevision ||
        !sameJson(current, expectedSnapshot)) {
      throw new Error(`${context} modificó la sala: se esperaba seq ${expectedSnapshot.seq} y revisión ${expectedSnapshot.gameRevision}, se obtuvo seq ${current.seq} y revisión ${current.gameRevision}`);
    }
    return current;
  }

  async function verifyReplay(player, outcome) {
    const request = structuredClone(outcome.command);
    const originalResponse = outcome.response;
    const replayResponse = await postCommand(player, structuredClone(request));
    if (!replayResponse.accepted || replayResponse.commandId !== request.commandId) {
      throw new Error(`El reenvío de ${request.commandId} no devolvió la respuesta original (${replayResponse.error ?? 'sin código'})`);
    }
    if (replayResponse.seq !== originalResponse.seq ||
        !sameJson(replayResponse.snapshot, originalResponse.snapshot)) {
      throw new Error(`El reenvío de ${request.commandId} devolvió una secuencia o instantánea distinta`);
    }
    const current = await fetchSnapshot(player);
    if (current.seq !== originalResponse.seq ||
        current.gameRevision !== originalResponse.snapshot.gameRevision ||
        !sameJson(current, originalResponse.snapshot)) {
      throw new Error(`El reenvío de ${request.commandId} modificó la sala o el motor`);
    }
    trace.push({
      kind: 'replay',
      commandId: request.commandId,
      playerName: player.name,
      type: request.type,
      accepted: true,
      error: null,
      seqBefore: originalResponse.seq,
      seqAfter: current.seq,
      revBefore: originalResponse.snapshot.gameRevision,
      revAfter: current.gameRevision
    });
    console.log('');
    console.log(`[deduplicación] ${player.name} reenvía ${request.commandId} con el mismo commandId y contenido`);
    console.log(`  Respuesta en caché: aceptada · seq original ${replayResponse.seq} · motor rev ${replayResponse.snapshot.gameRevision}`);
    console.log(`  Estado actual intacto: sala seq ${current.seq} · motor rev ${current.gameRevision} · la acción no se ejecutó dos veces.`);
    return {
      commandId: request.commandId,
      originalSeq: replayResponse.seq,
      currentSeq: current.seq,
      gameRevision: current.gameRevision
    };
  }

  async function chooseAttack(player, actorId, hero, enemies) {
    const candidates = ATTACK_ACTIONS_BY_CLASS[hero.cls] ?? ['hit'];
    for (const action of candidates) {
      const targets = await queryTargets(player, actorId, action);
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

  async function chooseGameCommand(player, snapshot, actorId, hero) {
    const enemies = snapshot.game.enemies.filter(enemy => enemy.hp > 0);
    if (!hero || hero.hp <= 0 || enemies.length === 0) {
      return {type: 'game.endTurn', payload: {actorId}};
    }
    const attack = await chooseAttack(player, actorId, hero, enemies);
    if (attack) {
      return {
        type: 'game.action',
        payload: {actorId, action: attack.action, target: attack.target}
      };
    }
    const currentDistance = distanceToClosest(hero, enemies);
    const moves = (await queryTargets(player, actorId, 'move'))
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

  function describeCommand(type, payload, player, hero) {
    const heroName = hero?.name ?? payload.actorId;
    if (type === 'game.endTurn') {
      return `termina el turno de ${heroName} [${payload.actorId}]`;
    }
    const target = `(${payload.target.x}, ${payload.target.y})`;
    if (payload.action === 'hit') {
      return `ataca con ${heroName} a ${target}`;
    }
    if (payload.action === 'fireball') {
      return `lanza Bola de fuego con ${heroName} a ${target}`;
    }
    if (payload.action === 'move') {
      return `mueve a ${heroName} a ${target}`;
    }
    return `ejecuta ${payload.action} con ${heroName} en ${target}`;
  }

  function printTrace() {
    console.log('');
    console.log('Secuencia de comandos HTTP:');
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

  console.log('=== Tierras Quebradas · diagnóstico HTTP multijugador ===');
  console.log(`Servidor: ${baseUrl}`);
  console.log(`Protocolo esperado: ${PROTOCOL}`);
  console.log(`Límite de iteraciones de combate: ${MAX_ITERATIONS}`);

  logSection('1. Salud del servidor y credenciales de invitado');
  const health = await readHealth();
  console.log(`  Salud OK · protocolo ${health.protocol}`);
  for (const player of players) {
    await issueGuest(player);
    console.log(`  ${player.name}: credencial de invitado emitida (caduca ${formatExpiry(player.expiresAt)}); token no mostrado.`);
  }

  logSection('2. Crear sala y unirse por código de invitación');
  const created = await dispatchCommand(host, 'room.create', {name: host.name}, 'crea la sala');
  if (typeof created.response.snapshot?.id !== 'string' ||
      typeof created.response.inviteCode !== 'string' ||
      typeof created.response.memberId !== 'string') {
    throw new Error('Respuesta incompleta al crear la sala');
  }
  roomId = created.response.snapshot.id;
  inviteCode = created.response.inviteCode;
  host.memberId = created.response.memberId;
  console.log(`  Sala ${roomId} · código de invitación ${inviteCode} · anfitrión ${host.name} [${host.memberId}]`);

  const joined = await dispatchCommand(guest, 'room.join', {name: guest.name, inviteCode}, 'se une con el código de invitación');
  if (typeof joined.response.memberId !== 'string') {
    throw new Error('Respuesta incompleta al unirse a la sala');
  }
  guest.memberId = joined.response.memberId;
  printLobby(latestSnapshot, players);

  logSection('3. Elegir personajes y marcar listos');
  for (const player of players) {
    await dispatchCommand(
      player,
      'party.setHero',
      {hero: structuredClone(player.hero)},
      `elige a ${player.hero.name} (${classLabel(player.hero.cls)})`
    );
    await dispatchCommand(player, 'room.ready', {ready: true}, 'se marca listo');
  }
  printLobby(latestSnapshot, players);

  logSection('4. Iniciar la sala y el encuentro');
  await dispatchCommand(host, 'room.start', {}, 'inicia la sala');
  const startedRoom = latestSnapshot;
  console.log('');
  console.log('  Asignación de personajes:');
  for (const hero of startedRoom.game.party) {
    const owner = ownerForHero(startedRoom, hero.id, players);
    const memberId = startedRoom.assignments[hero.id];
    console.log(`  Héroe ${hero.name} [${hero.id}] · ${classLabel(hero.cls)} -> ${owner?.name ?? 'sin jugador'} [miembro ${memberId}]`);
  }
  await dispatchCommand(host, 'game.startEncounter', {}, 'inicia el encuentro');
  printState(latestSnapshot, players);

  logSection('5. Comprobar rechazo de acciones de personajes ajenos');
  const battleStart = latestSnapshot;
  const currentActorId = battleStart.actorId;
  if (!currentActorId) {
    throw new Error('El encuentro no tiene un héroe en turno');
  }
  const currentOwner = ownerForHero(battleStart, currentActorId, players);
  const intruder = players.find(player => player !== currentOwner);
  const currentHero = battleStart.game.party.find(hero => hero.id === currentActorId);
  const intruderHero = battleStart.game.party.find(hero => ownerForHero(battleStart, hero.id, players) === intruder);
  if (!currentOwner || !intruder || !currentHero || !intruderHero) {
    throw new Error('No se pudieron identificar los personajes para la prueba de propiedad');
  }
  const moveTargets = await queryTargets(currentOwner, currentActorId, 'move');
  const exampleTarget = moveTargets[0] ?? {x: 0, y: 0};
  await dispatchCommand(
    intruder,
    'game.action',
    {actorId: currentActorId, action: 'move', target: exampleTarget},
    `intenta mover a ${currentHero.name} [${currentActorId}], personaje de ${currentOwner.name}`,
    {expectError: 'NOT_YOUR_HERO'}
  );
  await verifyUnchanged(currentOwner, battleStart, 'El rechazo NOT_YOUR_HERO');
  await dispatchCommand(
    intruder,
    'game.endTurn',
    {actorId: intruderHero.id},
    `intenta terminar el turno de ${intruderHero.name} [${intruderHero.id}] fuera de su turno`,
    {expectError: 'NOT_YOUR_TURN'}
  );
  await verifyUnchanged(currentOwner, battleStart, 'El rechazo NOT_YOUR_TURN');

  logSection('6. Combate automático y deduplicación de comandos');
  let iterations = 0;
  let replayVerified = false;
  let replaySummary = null;

  while (iterations < MAX_ITERATIONS) {
    if (latestSnapshot.status === 'failed') {
      throw new Error('La sala quedó bloqueada por un fallo del motor (ROOM_FAILED)');
    }
    if (latestSnapshot.status !== 'active' || !latestSnapshot.game ||
        latestSnapshot.game.phase !== 'battle') {
      break;
    }
    const actorId = latestSnapshot.actorId;
    if (!actorId) {
      throw new Error('La fase de combate no tiene un héroe en turno');
    }
    const actorHero = latestSnapshot.game.party.find(hero => hero.id === actorId);
    const owner = ownerForHero(latestSnapshot, actorId, players);
    if (!actorHero || !owner) {
      throw new Error(`El héroe ${actorId} no tiene jugador propietario`);
    }
    const decision = await chooseGameCommand(owner, latestSnapshot, actorId, actorHero);
    const label = describeCommand(decision.type, decision.payload, owner, actorHero);
    const outcome = await dispatchCommand(owner, decision.type, decision.payload, label);
    iterations++;
    const actionKey = decision.type === 'game.action' ? decision.payload.action : 'endTurn';
    actionCounts[actionKey] = (actionCounts[actionKey] ?? 0) + 1;
    printState(outcome.after, players);

    if (!replayVerified) {
      replaySummary = await verifyReplay(owner, outcome);
      replayVerified = true;
      printState(latestSnapshot, players);
    }
  }

  if (!replayVerified) {
    throw new Error('No se pudo demostrar la deduplicación de comandos durante el combate');
  }
  const finalSnapshot = await fetchSnapshot(host);
  if (!finalSnapshot.game) {
    throw new Error('La sala no tiene estado de partida al finalizar');
  }

  console.log('');
  console.log('=== Resultado final ===');
  if (finalSnapshot.game.phase === 'battle' && iterations >= MAX_ITERATIONS) {
    console.log(`Límite de ${MAX_ITERATIONS} iteraciones alcanzado; el encuentro continúa en fase "${finalSnapshot.game.phase}".`);
  } else {
    console.log(`Encuentro finalizado en fase "${finalSnapshot.game.phase}" tras ${iterations} iteraciones (límite ${MAX_ITERATIONS}).`);
  }
  console.log(`Sala ${finalSnapshot.id} · estado ${finalSnapshot.status} · secuencia final ${finalSnapshot.seq} · revisión final del motor ${finalSnapshot.gameRevision}`);
  const actionSummary = Object.entries(actionCounts)
    .map(([action, count]) => `${action} ${count}`)
    .join(' · ');
  console.log(`Acciones de combate aceptadas: ${actionSummary || 'ninguna'}`);
  console.log('Propiedad de personajes: OK · NOT_YOUR_HERO y NOT_YOUR_TURN rechazados sin cambios en sala ni motor.');
  console.log(`Deduplicación: OK · ${replaySummary.commandId} reenviado con el mismo commandId · respuesta original seq ${replaySummary.originalSeq} · estado actual seq ${replaySummary.currentSeq} y motor rev ${replaySummary.gameRevision} sin cambios.`);
  console.log('Credenciales: 2 invitados independientes; los tokens solo se usaron en encabezados Authorization y no se muestran.');
  printState(finalSnapshot, players);
  printTrace();
}

async function main() {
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
    await runDemo(options);
  } catch (error) {
    console.error(`Error durante el diagnóstico: ${error.message}`);
    process.exitCode = 1;
  }
}

await main();
