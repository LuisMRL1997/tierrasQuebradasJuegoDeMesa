import {MAX_MEMBERS} from './room-protocol.mjs';

// Agregado por sala. La sesión de comandos es privada y nunca se devuelve a un cliente.
export function createRoom({id,owner,game}) {
  const members = new Map([[owner.subject,owner]]);
  const usedMemberIds = new Set([owner.id]);
  let status = 'lobby', seq = 1, confirmed = null, gameRevision = 0, actorId = null;
  let assignments = new Map();

  function snapshot() {
    return structuredClone({
      id,seq,status,ownerMemberId:owner.id,
      members:[...members.values()].map(member=>({
        id:member.id,name:member.name,ready:member.ready,
        hero:status==='lobby'?member.hero:null
      })),
      assignments:Object.fromEntries(assignments),
      game:confirmed,gameRevision,actorId:status==='active'?actorId:null
    });
  }

  function join(member) {
    if (status!=='lobby') return 'INVALID_ROOM_PHASE';
    if (members.has(member.subject)) return 'ALREADY_MEMBER';
    if (members.size>=MAX_MEMBERS) return 'ROOM_FULL';
    if (usedMemberIds.has(member.id)) throw new Error('Identificador de miembro duplicado');
    members.set(member.subject,member);
    usedMemberIds.add(member.id);
    seq++;
    return null;
  }

  function authorizeActor(member,requested) {
    if (status!=='active') return 'INVALID_ROOM_PHASE';
    if (assignments.get(requested)!==member.id) return 'NOT_YOUR_HERO';
    if (actorId!==requested) return 'NOT_YOUR_TURN';
    return null;
  }

  function fail() {
    // Conservar la última revisión confirmada, nunca copiar el estado parcial.
    if (status!=='failed') {
      status = 'failed';
      seq++;
    }
    return 'ROOM_FAILED';
  }

  function applyGame(command,roster = null) {
    const result = game.dispatch(command);
    if (!result.ok) {
      if (['SESSION_FAILED','SESSION_BUSY'].includes(result.code) || result.revision!==gameRevision) return fail();
      return result.code || fail();
    }
    const gameStatus = game.status();
    if (gameStatus.failed || gameStatus.revision!==result.revision ||
      gameRevision+1!==result.revision || !Array.isArray(result.snapshot?.party)) return fail();

    const next = structuredClone(result.snapshot);
    const ids = next.party.map(player=>player.id);
    const nextAssignments = roster ?
      new Map(ids.map((heroId,index)=>[heroId,roster[index]?.id])) : assignments;
    if (ids.length!==nextAssignments.size || ids.length!==(roster?.length??assignments.size) ||
      ids.some(heroId=>typeof heroId!=='string' || !nextAssignments.get(heroId)) ||
      (gameStatus.actorId!==null && !nextAssignments.has(gameStatus.actorId))) return fail();

    confirmed = next;
    assignments = nextAssignments;
    actorId = gameStatus.actorId;
    gameRevision = result.revision;
    return null;
  }

  function start(member) {
    if (member.id!==owner.id) return 'FORBIDDEN';
    if (status!=='lobby') return 'INVALID_ROOM_PHASE';
    const roster = [...members.values()];
    if (roster.some(person=>!person.ready || !person.hero)) return 'MEMBERS_NOT_READY';
    const error = applyGame({type:'game.create',party:roster.map(person=>structuredClone(person.hero))},roster);
    if (!error) status = 'active';
    return error;
  }

  function execute(subject,{type,payload}) {
    const member = members.get(subject);
    if (!member) return 'NOT_MEMBER';
    if (status==='closed') return 'ROOM_CLOSED';
    if (type==='room.close') {
      if (member.id!==owner.id) return 'FORBIDDEN';
      status = 'closed';
      seq++;
      return null;
    }
    if (status==='failed') return 'ROOM_FAILED';

    let error = null;
    try {
      switch (type) {
        case 'room.leave':
          if (status!=='lobby') return 'INVALID_ROOM_PHASE';
          members.delete(subject);
          if (member.id===owner.id) status = 'closed';
          break;
        case 'party.setHero':
          if (status!=='lobby') return 'INVALID_ROOM_PHASE';
          if (!game.validateCharacter(payload.hero)) return 'INVALID_CHARACTER';
          member.hero = structuredClone(payload.hero);
          member.ready = false;
          break;
        case 'room.ready':
          if (status!=='lobby') return 'INVALID_ROOM_PHASE';
          if (payload.ready && !member.hero) return 'HERO_REQUIRED';
          member.ready = payload.ready;
          break;
        case 'room.start':
          error = start(member);
          break;
        case 'game.startEncounter':
          if (status!=='active') return 'INVALID_ROOM_PHASE';
          if (member.id!==owner.id) return 'FORBIDDEN';
          error = applyGame({type});
          break;
        case 'game.action':
        case 'game.endTurn':
          error = authorizeActor(member,payload.actorId);
          if (!error) error = applyGame({type,...payload});
          break;
        default:
          return 'UNKNOWN_COMMAND';
      }
    } catch {
      return fail();
    }
    if (!error) seq++;
    return error;
  }

  function legalTargets(subject,requested,action) {
    const member = members.get(subject);
    if (!member) return {error:'NOT_MEMBER'};
    if (status==='closed') return {error:'ROOM_CLOSED'};
    if (status==='failed') return {error:'ROOM_FAILED'};
    const error = authorizeActor(member,requested);
    if (error) return {error};
    try {
      if (!game.supportedActions().includes(action)) return {error:'UNSUPPORTED_ACTION'};
      return {targets:game.legalTargets(requested,action)};
    } catch {
      return {error:fail()};
    }
  }

  // Los métodos internos no son la interfaz de transporte; el servicio comprueba identidad y secuencia.
  return Object.freeze({
    snapshot,join,execute,legalTargets,
    hasMember:subject=>members.has(subject),
    hasUsedMemberId:memberId=>usedMemberIds.has(memberId),
    get seq(){return seq},
    get status(){return status},
    get size(){return members.size}
  });
}
