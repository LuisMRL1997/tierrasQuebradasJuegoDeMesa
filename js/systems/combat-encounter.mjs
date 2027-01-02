import { isRegionBoss } from '../data/region-foes.mjs';
import { breakArmor, clampBrokenArmorResources } from './armor-break.mjs';
import * as enemyGeneration from './enemy-generation.mjs';
import * as enemyStats from './enemy-stats.mjs';
import * as enemyRepertoires from './enemy-repertoires.mjs';
import {order51 as buildInitiative} from './combat-turns.mjs';
import { summonCrownRats } from './rat-summons.mjs';

// Preparación enemiga compartida por los encuentros, las invocaciones y las migraciones.
export function createEncounterEnemies(context, {C, enemyRules, isUlt, specs57, labels57, random = () => Math.random()}) {
  const partyLevel = () => Math.max(...context.state.party.map(p=>p.level||1));
  function assignEnemies50(enemies, stage) {
    enemyGeneration.assignEnemies50(enemies,stage,partyLevel(),C,enemyRules,random);
  }
  function roll51(level=partyLevel()) {
    return enemyStats.roll51(level,random);
  }
  function order51() {
    return buildInitiative(context.state,{
      effectiveAttr:context.effectiveAttr,hasTalent:context.hasTalent,roll51
    });
  }
  function summon53() {
    const level=partyLevel();
    const e={agility:roll51(level)};
    enemyStats.agility53(e,level,random);
    return e;
  }
  function learnEnemySkills(e) {
    enemyRepertoires.learn(e,context.S,isUlt,random);
  }
  function init57() {
    const state=context.state;
    for(const e of [...state.enemies]){
      if(!Object.hasOwn(labels57,e.enemyClass)||e.master57)continue;
      e.master57=true;
      learnEnemySkills(e);
      if(e.enemyClass==='evocador'){
        e.resist57=Math.ceil(e.level/2);
        e.armorDur+=Math.floor(e.level/2);
      }
      e.durCap57=e.armorDur;
      e.armorCap57=e.armor;
      if(e.enemyClass!=='conjurador')continue;
      const [school,name]=specs57[e.archetype];
      e.school57=school;
      const cell=petCell(context,e);
      if(!cell)continue;
      const hp=1+Math.ceil(e.level/2);
      state.enemies.push({...cell,id:'ePet'+e.id,owner57:e.id,pet57:e.archetype,name:name+' · '+school,
        hp,max:hp,dmg:1+Math.floor(e.level/2),range:1,armor:0,armorDur:0,maxFV:0,fv:0,agility:e.agility,
        maxActions:1,mobility50:2,stun:0,root:0,corrupt:0,aberration:true,magicalSummon:true});
    }
  }
  return {assignEnemies50,learnEnemySkills,init57,roll51,order51,summon53};
}

// Casilla libre más cercana al conjurador.
function petCell(context,owner) {
  const options=[];
  for(let y=0;y<10;y++){
    for(let x=0;x<10;x++){
      if((0,context.free)(x,y))options.push({x,y});
    }
  }
  return options.sort((a,b)=>(0,context.distance)(owner,a)-(0,context.distance)(owner,b)||b.x-a.x)[0]??null;
}

// Los nombres persistidos de los estados se preservan exactamente.
const deviceStates=[
  'pain61','bleed61','calm61','fury61','drive46','flare44','art44','mine44','peak44',
  'daggerCritRound','daggerSnakeRound','daggerHaste','snakeVenom','guard44','pierce44','heavy44','edge40','blunt40','shots39','reserve39','line38',
  'bullets37','suit37','master37','enRepair','enShoulder','ammo35','spent34','rapid33',
  'enDronesFirstUsed','enCollectorTurns','altUsed33','ammoChoice33','peak32','weapon32','armor32','super32','rollers32',
  'physical59','berserk59','ammo32','speed32','crit32',
  'equipmentTurnRound','equipmentAmmoRound','equipmentWeaponRound','equipmentFocusRound','equipmentShieldRound','auxAmmoActions'
];
const combatTalentStates=[
  'guard26','rush26','spin25','stamp25','baOrch','baDirector','baSongs','hymnBonus',
  'baAim','baFocusCount','baFrenzy','baShotWeapon','baWindUsed','baThirstUsed',
  'baPendingAction','baOpening','baCleaveHits','baCounterUsed','geniusUsed','baScavenged','turnKnife',
  'baIraPoints','baFurySpent','baFuryBoost','baIraCrit','baFrenzyState','baRageDamage',
  'baIraReactiveUsed','baFrenzyIraBonusUsed','baFrenzyProvoked','baFrenzyProvokedIds','baFrenzyGuardUsed','baFuryBoostRank','baMassacreUsed','baFinishers','baReady','baGuard',
  'baTarget','baCry','baInactive','auraSpent','digs','burrow','digCritReady'
];

// Munición y armadura quedan fuera: vencer no repone lo gastado.
const spentStates=new Set(['ammo35','spent34','ammo32','ammoChoice33']);
const passingValues={
  boost:0,physBoost:0,shield:0,root:0,stun:0,tach:0,attacks:0,slow:0,taunt:0,empower:0,
  tiger:false,bear:false,wolf:false,wolfTurns:0,burnPain:0,burnDue:0,burnCasts:0,chaosLoads:0,
  chaosDue:false,distortionMarks:0,thorns:{},pain:{},adapted:[],renew:[],rejuv:[]
};

export function clearCombatStates(party) {
  for(const p of party){
    for(const key of Object.keys(p)){
      if(key.endsWith('62')||key.endsWith('63'))delete p[key];
    }
    for(const key of [...deviceStates,...combatTalentStates]){
      if(!spentStates.has(key))delete p[key];
    }
    for(const [key,value] of Object.entries(passingValues)){
      if(key in p)p[key]=structuredClone(value);
    }
  }
}

function resetBaseEncounter(state, resetEarth) {
  state.grenades34=[];
  state.mines32=[];
  for(const p of state.party){
    for(const key of Object.keys(p)){
      if(key.endsWith('62')||key.endsWith('63'))delete p[key];
    }
  }
  for(const p of state.party){
    for(const k of deviceStates)delete p[k];
  }
  state.party.forEach(p=>{
    p.hp=Math.max(1,p.hp);
    for(const k of combatTalentStates)delete p[k];
  });
  state.party.forEach(p=>p.conjured={});
  state.conjured={};
  state.airZones=[];
  state.geysers=[];
  state.headSerial=0;
  state.party.forEach(p=>{
    p.bloodPower=0;
    for(const k of ['radDeerMove','radJudgments','radTransfusionPower','radGrass','radGrassUsed','radPrayerUsed','radFlourishUsed','radFuneralUsed','radLastWillUsed'])delete p[k];
    p.conjuredUsed={};
    p.armorBroken=false;
    p.shieldRound=-1;
    resetEarth(p);
    p.waterArmUsed=false;
    p.headActed=false;
    p.headChosen=null;
    p.waterLashes=0;
    p.combustionUsed=false;
    p.windRepeated=false;
    p.windPending=false;
    p.airZoneFreeUsed=false;
    p.airMoveBonus=0;
  });
}

function positionParty(state, getStats) {
  state.party.forEach((p,i)=>{
    // No precalcular la ficha: las consultas históricas preceden a Object.assign.
    Object.assign(p,{
      x:1,y:2+i*2,hp:getStats(p).hp,fv:getStats(p).fv,actions:getStats(p).actions,
      boost:0,physBoost:0,shield:0,root:0,tach:0,attacks:0,
      armor:getStats(p).armor,armorDur:getStats(p).dur,focusUsed:false,heartUsed:false,
      slow:0,taunt:0,saves:getStats(p).saves,empower:0,tiger:false,bear:false,wolf:false,
      wolfTurns:0,ultUsed:false,furyUsed:false,birdUsed:false,subtle:false,seed:null,
      thorns:{},used:{},pain:{},burnPain:0,burnDue:0,burnCasts:0,chaosLoads:0,
      chaosDue:false,distortionMarks:0,adapted:[],judgmentUsed:false,territoryRound:0,
      territoryCount:0,renew:[],rejuv:[],talTurn:{}
    });
  });
}

// Casillas elegidas fuera del motor (combate sobre un escenario explorado): solo cambian dónde
// empieza cada figura y qué casillas están bloqueadas; las reglas y las fichas son las del encuentro.
function deploy(units,cells=[]) {
  units.forEach((unit,i)=>{
    if(cells[i])Object.assign(unit,{x:cells[i].column,y:cells[i].row});
  });
}

export const enemyCount=(map,partySize)=>Math.max(1,map.count+partySize-3);

function createEnemies(state,map,foe) {
  const n=enemyCount(map,state.party.length);
  return Array.from({length:n},(_,i)=>({
    id:'e'+i,
    name:(foe?foe+' '+(i+1):state.stage>=2&&i===0?['','','Custodio mayor','Capataz de hierro','Guardián de las profundidades'][state.stage]:map.enemy+' '+(i+1)),
    x:8-(i%2),y:1+i*2,hp:map.hp+(state.stage>=2&&i===0?5:0),
    max:map.hp+(state.stage>=2&&i===0?5:0),dmg:map.dmg,
    armor:state.stage>1?2:state.stage===1?1:0,stun:0,root:0,
    aberration:!foe&&!(state.stage>=2&&i===0),range:state.stage>=1&&i===1?3:1,corrupt:0
  }));
}

// Los enemigos de región llegan ya escalados: no toman clase, equipo ni repertorio sorteados.
function createRoster(roster) {
  return roster.map((unit,i)=>({
    ...structuredClone(unit),id:'e'+i,x:9-Math.floor(i/10),y:i%10,
    durCap57:unit.armorDur,armorCap57:unit.armor,maxFV:0,fv:0,stun:0,root:0,corrupt:0,aberration:!isRegionBoss(unit)
  }));
}

export function createEncounterSystem(context,{
  MAPS,resetRelicEffects,emitRelicEvent,resetEcho,resetArcane,resetEtherMastery,resetEther,
  resetTempest,resetDistortion,resetNormality,resetWild,refillAmmo,resetEarth,reset45,
  assignEnemies50,init57,order51,spectralStart,advance51
}) {
  function newEncounter(deployment) {
    const state=context.state;
    // Orden anterior: primero la capa exterior de reliquias, luego Eco hasta la munición.
    state.encounterId=Number.isInteger(state.nextEncounterId)?state.nextEncounterId++:1;
    resetRelicEffects(state.party);
    emitRelicEvent('start_combat',{p:state.party[0]});
    resetEcho();
    resetArcane();
    resetEtherMastery();
    resetEther();
    resetTempest();
    resetDistortion();
    resetNormality();
    resetWild();
    for(const p of state.party)refillAmmo(p);
    resetBaseEncounter(state,resetEarth);
    const map=MAPS[state.stage];
    state.phase='battle';
    state.round=1;
    state.party.forEach(reset45);
    state.fam=[];
    state.walls=(deployment?.walls??map.walls).map(([x,y])=>({x,y,ttl:999}));
    positionParty(state,p=>(0,context.getStats)(p));
    // Al explorar, el desgaste anterior continúa: solo el descanso lo repone.
    deployment?.vitals?.forEach((vitals,i)=>{
      const unit=state.party[i];
      const intact=unit.armorDur>0;
      for(const key of ['fv','armorDur'])unit[key]=Math.min(unit[key],vitals[key]);
      // Una armadura rota no vuelve a proteger.
      if(intact&&unit.armorDur<=0){breakArmor(unit);clampBrokenArmorResources(unit,context.getStats)}
    });
    // Un reintento del mismo encuentro explorado se enfrenta a la misma composición.
    const saved=deployment?.key?state.encounterRosters?.[deployment.key]:null;
    if(deployment?.reward)state.encounterReward=structuredClone(deployment.reward);
    else delete state.encounterReward;
    state.enemies=saved?structuredClone(saved):deployment?.roster?createRoster(deployment.roster):createEnemies(state,map,deployment?.foe);
    deploy(state.party,deployment?.party);
    deploy(state.enemies,deployment?.enemies);
    if(deployment?.roster){
      if(!saved&&deployment.key)(state.encounterRosters??={})[deployment.key]=structuredClone(state.enemies);
    } else if(!saved){
      assignEnemies50(state.enemies,state.stage);
      for(const e of state.enemies)(0,context.normInitEnemy)(e,state.stage);
      init57();
      if(deployment?.key)(state.encounterRosters??={})[deployment.key]=structuredClone(state.enemies);
    } else {
      // Las mascotas no tienen casilla de despliegue: se colocan de nuevo junto a su dueño.
      for(const pet of state.enemies.filter(e=>e.owner57)){
        pet.x=pet.y=-1;
        Object.assign(pet,petCell(context,state.enemies.find(e=>e.id===pet.owner57)));
      }
    }
    summonCrownRats(state, (x, y) => (0, context.free)(x, y), message => (0, context.log)(message));
    order51();
    state.active=0;
    context.selected='move';
    (0,context.log)(map.title+' — comienza el encuentro.');
    spectralStart();
    advance51(0);
  }
  return {newEncounter};
}
