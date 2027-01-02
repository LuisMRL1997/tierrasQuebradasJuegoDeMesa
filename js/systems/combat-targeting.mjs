import { ULTIMATE_LEVEL } from '../data/player-progression.mjs';
import { radiationUsable } from './radiance-expansion.mjs';
// Reglas extraídas del motor histórico. Las dependencias se reciben de la sesión vigente.

export function validateBase(context, p, k, x, y){
  const {
    alive, evBonus, quickFree, canUseSkill, skillDef, at, distance, separationLanding, wall,
    coneEnemies, rushCell, comboReady, comboFree, reachable, getStats, free
  } = context;
  if(!p||!alive(p)||(p.actions<1&&!evBonus(p,k)&&!quickFree(p,k))||context.state.phase!=='battle'||!canUseSkill(p,k))return false;
  let s=skillDef(p,k),t=at(x,y),d=distance(p,{x,y});
  if(!s||d>s[2])return false;
  if(k==='bladeStorm'&&!context.state.enemies.some(e=>alive(e)&&distance(e,p)===1))return false;
  if(k==='disarm')return d<=s[2]&&context.state.enemies.includes(t)&&alive(t);
  if(k==='baExecute')return d<=s[2]&&context.state.enemies.includes(t)&&alive(t)&&2*t.hp<t.max;
  if(k==='separate')return context.state.enemies.includes(t)&&!!separationLanding(p,t);
  if(k==='shout')return d>0&&!wall(x,y)&&coneEnemies(p,x,y).length>0;
  if(k==='charge')return d>=2&&context.state.enemies.includes(t)&&!!rushCell(p,t,k);
  if(k==='intervene')return t!==p&&context.state.party.includes(t)&&!!rushCell(p,t,k);
  if(k==='knockdown'||k==='lowKick')return d<=s[2]&&context.state.enemies.includes(t);
  if(k==='pummel')return d<=s[2]&&context.state.enemies.includes(t)&&(p.actions>0||comboReady(p,t)&&comboFree(p,k));
  if(k==='move')return !p.root&&reachable(p,s[2]).some(a=>a.x===x&&a.y===y);
  if(s[1]==='herb')return !!t&&t.herbal&&t.owner===p.id&&alive(t);
  if(s[1]==='enemy')return t&&t.id.startsWith('e')&&(k!=='charge'||distance(p,t)===1||reachable(p,getStats(p).move).some(a=>distance(a,t)===1));
  if(s[1]==='ally')return t&&t.id.startsWith('p')&&(k!=='link'||t!==p&&t.cls!=='mistico');
  if(s[1]==='empty')return free(x,y);
  if(s[1]==='any')return t&&(t.id.startsWith('e')||t.id.startsWith('p'));
  if(s[1]==='area')return !wall(x,y);
  return s[1]==='self'&&t===p;
}

// El mismo bloqueo incondicional se utiliza al validar y al explicar una acción.
export function enemyActionRestriction(actor, key, normalThrow) {
  if (!actor || actor.stunned62) return 'Aturdido: no puedes actuar';
  if (actor.disarm62 || actor.mute62) {
    const basic = key === 'hit' || normalThrow(key);
    if (actor.disarm62 && basic) return 'Desarmado: no puedes usar ataques básicos';
    if (actor.mute62 && !basic && !['move', 'rest', 'repair'].includes(key))
      return 'Silenciado: no puedes usar esta habilidad';
  }
  if (key === 'move' && actor.prison62) return 'Aprisionado: no puedes moverte';
  return '';
}

export function validateEnemyRestrictions(context, delegate, p, k, x, y, ...args){
  const {
    normalThrow, alive, near62, at
  } = context;
  if(enemyActionRestriction(p,k,normalThrow))return false;
  if(k==='move'){
    const owner=context.state.enemies.find(a=>a.id===p.lock62&&alive(a));
    if(owner&&!near62(owner,{x,y},1))return false
  }
  if(p.taunt62&&at(x,y)?.id?.startsWith('e')&&at(x,y).id!==p.taunt62){
    const u=context.state.enemies.find(a=>a.id===p.taunt62&&alive(a));
    if(u&&delegate(p,k,u.x,u.y,...args))return false
  }
  return delegate(p,k,x,y,...args)
}

export function validateRelicAction(context, delegate, p, k, x, y){
  const {
    canUseBeggarCore, alive, distance
  } = context;
  if(k==='relicDrain')return canUseBeggarCore(p)&&context.state.enemies.some(e=>alive(e)&&distance(p,{x,y})<=3&&e.x===x&&e.y===y);
  if(k==='move'&&context.effectSystem.hasPendingHourglassMove(p)&&p.actions<1){
    const actions=p.actions;
    p.actions=1;
    try{
      return delegate(p,k,x,y)
    }finally{
      p.actions=actions
    }
  }
  return delegate(p,k,x,y)
}

export function canUseBaseSkill(context, p,k) {
  const {
    isUlt, BA25, EN37, rank, activeHerbal, state, alive
  } = context;
if(k.startsWith('rad')&&!radiationUsable(p,k,state,rank))return false;
if(k==='bloodPrice'&&(p.hp<=3||p.used?.bloodPrice||p.tiger||p.wolf||p.bear))return false;
    if(isUlt(k)&&(p.level<ULTIMATE_LEVEL||p.ultUsed))return false;
    if(p.wolf)return ['move','hit','scratch'].includes(k)&&(k!=='scratch'||!!rank(p,'scratch'));
    if(p.tiger&&!['move','hit','scratch'].includes(k))return false;
    if(p.bear&&!['move','hit'].includes(k))return false;
    if(k==='scratch'&&!p.tiger)return false;
    if(!['move','hit','gel'].includes(k)&&!rank(p,k))return false;
    if(['tiger','bear','calm','agony','penance','expiation','vine'].includes(k)&&p.used?.[k])return false;
    if(k==='fury'&&p.furyUsed)return false;
    if(k==='bird'&&(p.birdUsed||p.root))return false;
    if(k==='flower'&&!activeHerbal(p))return false;
    if(k==='herbal'&&state.fam.some(f=>f.herbal&&f.owner===p.id&&alive(f)))return false;
    return true}
