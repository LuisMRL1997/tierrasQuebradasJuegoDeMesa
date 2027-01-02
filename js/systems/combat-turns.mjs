import {beginEquipmentTurn} from './equipment-combat.mjs';
// Orden de iniciativa y finalizacion de rondas.
import { applySnakeVenom, tickSnakeVenom } from './snake-venom.mjs';

export function order51(state,{effectiveAttr,hasTalent,roll51}){
 delete state.legacy51;
 const heroes=state.party.map(p=>({id:p.id,ag:effectiveAttr(p,1)+(hasTalent(p,'agile')?2:0)}));
 const foes=state.enemies.filter(e=>!e.owner57&&!e.plant61&&!e.stationary62).flatMap(e=>{
 const ag=e.agility??=roll51();
 return [{id:e.id,ag},...state.enemies.filter(q=>q.owner57===e.id).map(q=>({id:q.id,ag}))]
});
 state.timeline51=heroes.concat(foes).sort((a,b)=>b.ag-a.ag);
 state.order=state.timeline51.filter(t=>heroes.some(h=>h.id===t.id)).map(t=>t.id)
}

export function finish51(state,{alive,getStats}){state.round++;for(const m of state.party){delete m.ecoAfter29;if(m.final31&&--m.final31<=0)delete m.final31;}[...state.party,...state.fam].forEach(a=>{if(a.taunt)a.taunt--;});state.walls=state.walls.filter(w=>--w.ttl>0);state.party.filter(alive).forEach(p=>{let st=getStats(p.copyEnemy?{...p,copyEnemy:null}:p);p.actions=Math.max(1,st.actions-(p.slow?1:0));if(p.root)p.root--;if(p.slow)p.slow--;});}

export function advance51(state,index,{setSelected,check,allies51,finish51,order51,log,alive,beginTurn,beginHero62,syncPartyAura,prepare51,setWildEnemyPhase,enemies51,save,render,onActor=()=>{}}){
 setSelected('move');
 while(state.phase==='battle'){
  state.active=state.order.length;
  if(check())break;
  if(index>=state.timeline51.length){
   onActor(null,'Familiares');allies51();if(check())break;
   finish51();order51();index=0;log('Ronda '+state.round+'.');continue
  }
  const entry=state.timeline51[index++];
  const hero=state.party.find(p=>p.id===entry.id);
  if(hero){
   if(!alive(hero))continue;
   state.active=state.order.indexOf(hero.id);
   onActor(hero,'Inicio de turno');setSelected('move');beginTurn(hero);if(alive(hero))beginHero62(hero);
   if(check()||alive(hero))break;
   continue
  }
  const e=state.enemies.find(q=>q.id===entry.id);
  if(!alive(e))continue;
  syncPartyAura();prepare51(e);
  setWildEnemyPhase(true);
  try{enemies51([e])}finally{setWildEnemyPhase(false)}
 }
 save();render()
}

export function enemyRound(state,{allies51,check,save,render,enemies51,alive,finish51,beginTurn,current,setSelected,log,onActor=()=>{}}){
 onActor(null,'Familiares');allies51();if(check()){save();render();return}
 enemies51(state.enemies.filter(alive));if(check()){save();render();return}
 finish51();state.active=state.order.findIndex(id=>alive(state.party.find(p=>p.id===id)));beginTurn(current());setSelected('move');check();log('Ronda '+state.round+'.');save();render()
}

// Drones III reserva el tercer dron para el primer turno vivo de cada encuentro.
function droneActions(p,echoRank,alive){
 const rank=echoRank(p,'enDrones');
 if(rank<3)return rank;
 if(!alive(p)||p.enDronesFirstUsed)return 2;
 p.enDronesFirstUsed=true;
 return 3;
}
export function beginBaseTurn(state,p,{begin38,collect36,repair35,grantPhysical,echoRank,evStrikeRank,earnIra,syncPartyAura,alive,expireRejuv,log,getStats,maintainConjurations,photosynthesisStart,maintainHerbal,masteryStart}){delete p.used45;delete p.guard44;delete p.pierce44;if(p.flare44&&--p.flare44.left<=0)delete p.flare44;begin38(p);collect36(p);repair35(p);delete p.edge40;delete p.blunt40;delete p.crit32;delete p.speed32;delete p.rollers32;grantPhysical(p,p.cls==='encantador'?droneActions(p,echoRank,alive):evStrikeRank(p));if(p.guard26&&--p.guard26.left<=0)delete p.guard26;delete p.baDirector;delete p.baSongs;delete p.baFrenzy;if(p.cls==='barbaro'){delete p.baIraReactiveUsed;delete p.baFrenzyIraBonusUsed;delete p.baRageDamage;if(p.baFrenzyState&&--p.baFrenzyState.turns<=0)delete p.baFrenzyState;}earnIra(p,3);delete p.baReady;for(const a of state.party)if(a.baGuard?.id===p.id)delete a.baGuard;syncPartyAura();if(!alive(p))return;delete p.spMarks;if(p.evPath){if(p.evPath.waiting)p.evPath.waiting=false;else delete p.evPath}p.used={};p.pain={};p.talTurn={};p.subtle=false;state.party.forEach(a=>{if(a.thorns)delete a.thorns[p.id]});expireRejuv(p);if(p.wolf&&p.wolfTurns>0){p.tiger=true;p.bear=true}else{if(p.wolf)log(p.name+' recupera su forma humana.');p.wolf=false;p.wolfTurns=0;p.tiger=false;p.bear=false;}state.enemies.forEach(e=>{if(e.calm)delete e.calm[p.id]});let st=getStats(p);beginEquipmentTurn(p,state.round,st,log);if(st.hpRegen&&p.hp<st.hp)p.hp=Math.min(st.hp,p.hp+st.hpRegen);p.fv=Math.min(st.fv,p.fv+st.regen);maintainConjurations(p);photosynthesisStart(p);maintainHerbal(p);masteryStart(p)}

export function endBaseTurn(state,{current,endHero62,clearPhysical,releaseResonance=()=>{},alive,damage,log,fire35,check,save,render,herbalEnd,renewEnd,advance51,beginTurn,enemyRound,setSelected}){if(current()?.burrow?.ready)return;if(state.phase!=='battle'||current()?.windPending)return;let p=current();if(p){if(releaseResonance(p)&&check()){save();render();return}endHero62(p);clearPhysical(p);delete p.auxAmmoActions;delete p.calm61;if(p.bleed61)p.bleed61--}if(tickSnakeVenom(p,{alive,damage,log})&&check()){save();render();return}if(alive(p)&&fire35(p)&&check()){save();render();return}if(p){delete p.bullets37;delete p.rollers32;delete p.rush26;delete p.stamp25;delete p.baSongs;delete p.baDirector;if(p.cls==='barbaro')delete p.baRageDamage;delete p.digCritReady;delete p.spMarks;if(alive(p)){herbalEnd(p);renewEnd(p)}if(p.wolf)p.wolfTurns=Math.max(0,p.wolfTurns-1);else p.tiger=false;p.bloodPower=0;delete p.radDeerMove;delete p.radTransfusionPower;p.used={};p.pain={};p.actions=0;p.earthDazedActive=0;}if(state.timeline51&&state.enemies.every(e=>Number.isInteger(e.agility))){
 const at=state.timeline51.findIndex(t=>t.id===p.id);
 return advance51(at+1)
}while(++state.active<state.order.length){if(alive(current())){beginTurn(current());setSelected('move');check();save();render();return}}enemyRound()}

// Las reglas de clase reciben su continuación; ninguna decide qué clase
// debe ejecutarse después. La pila conserva los efectos antes y después
// del turno base, los retornos tempranos y los bloques finally originales.
function composeTurn(stages, base) {
  function run(index, ...args) {
    if (index === stages.length) return base(...args);
    const stage = stages[index];
    return stage((...nextArgs) => run(index + 1, ...nextArgs), ...args);
  }
  return (...args) => run(0, ...args);
}

export function createTurnCycle(hooks) {
  const beginTurn = composeTurn([
    hooks.beginRelicTurn,
    hooks.beginOverdriveTurn,
    hooks.beginGrenadeTurn,
    hooks.beginCrystalTurn,
    hooks.beginCombatTalentTurn,
    hooks.beginBurrowTurn,
    hooks.beginMysticTurn,
    hooks.beginArcaneStarsTurn,
    hooks.beginArcaneTurn,
    hooks.beginEvocationControlTurn,
    hooks.beginEvocationTurn,
    hooks.beginStormTurn,
    hooks.beginDistortionTurn,
    hooks.beginNormalizationTurn,
    hooks.beginWildTurn,
    hooks.beginEarthTurn,
    hooks.beginWaterTurn,
    hooks.beginAirTurn,
    hooks.beginFamiliarTurn
  ], hooks.beginBaseTurn);
  const endTurn = composeTurn([
    hooks.endRelicTurn,
    hooks.endSpinTurn,
    hooks.endMysticTurn,
    hooks.endArcaneStarsTurn,
    hooks.endArcaneTurn,
    hooks.endDistortionTurn,
    hooks.endWildTurn,
    hooks.endFamiliarTurn
  ], hooks.endBaseTurn);
  const enemyRound = composeTurn([
    hooks.enemyArcaneRound,
    hooks.enemyWildRound
  ], hooks.enemyBaseRound);
  return {beginTurn, endTurn, enemyRound};
}

// Reglas de coordinación que todavía vivían en game.mjs.
export function createTurnHooks(context, {emitRelicEvent, expireHourglassMove}) {
  function beginRelicTurn(next, p, ...args) {
    const result = next(p, ...args);
    if ((0,context.alive)(p)) emitRelicEvent('start_turn', {p});
    return result;
  }

  function beginBurrowTurn(next, p) {
    next(p);
    const b = p.burrow;
    if (!b || !(0,context.alive)(p)) return;
    b.ready = true;
    if (b.restore) p.fv = Math.min((0,context.getStats)(p).fv, p.fv + 2);
    let min = 10;
    for (let x = 0; x < 10; x++) {
      for (let y = 0; y < 10; y++) {
        if ((0,context.free)(x, y)) min = Math.min(min, (0,context.distance)(b, {x,y}));
      }
    }
    b.radius = Math.max(5, min);
    context.selected = 'emerge';
  }

  function endRelicTurn(next, ...args) {
    const p = (0,context.current)();
    if (context.state?.phase === 'battle' && !p?.windPending && !p?.burrow?.ready && p?.relicBattle?.firstTurn) {
      expireHourglassMove(p);
    }
    return next(...args);
  }
  return {beginRelicTurn, beginBurrowTurn, endRelicTurn};
}

export function automaticAllies(context) {
  const {
    syncPartyAura, fireTurrets32, state, alive, onActor, distance, reachable,
    damage, log
  } = context;
syncPartyAura();
    fireTurrets32();
    for(let f of state.fam.filter(alive)){if(f.herbal||f.manual||f.turret32)continue;
    onActor(f,'Turno del familiar');
    let t=state.enemies.filter(alive).sort((a,b)=>distance(a,f)-distance(b,f))[0];
    if(!t)break;
    const rat = f.foeKind === 'rat';
    const range = rat ? f.range : 2;
    if(distance(f,t)>range&&!f.stationary){let r=reachable(f,rat ? f.mobility50 : 2).sort((a,b)=>distance(a,t)-distance(b,t))[0];
    if(r&&distance(r,t)<distance(f,t)){f.x=r.x;
    f.y=r.y}}
    if(distance(f,t)<=range){let v=damage(t,f.dmg);
    log(f.name+' inflige '+v+' a '+t.name+'.');if(f.venomous&&v>0)applySnakeVenom(t,{alive,log})}}}
