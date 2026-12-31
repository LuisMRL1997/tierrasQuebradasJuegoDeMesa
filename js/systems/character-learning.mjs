import { ULTIMATE_LEVEL } from '../data/player-progression.mjs';
// Repertorio, adquisición y coste de habilidades del personaje.
import { needsInitialSkill } from './creation-requirements.mjs';
// Habilidades que solo pueden aprenderse después de otra.
export const SKILL_PREREQUISITES = Object.freeze({
  enTime: 'pulse', scratch: 'tiger', radDrainingSeeds: 'radGrass', radTempt: 'expiation'
});

export function createCharacterLearning(context, rules) {
  const hasTalent=(p,k)=>(p.talents||[]).includes(k);
  const isUlt=k=>context.ULT.includes(k);

  function skillPool(p) {
    if(p.cls==='conjurador'){
      return [
        ...context.CJ_COMMON,...(0,context.specs)(p).map(k=>context.CJ_SPEC[k].skill),
        ...(hasTalent(p,'fire')?context.FIRE_SKILLS:[]),
        ...(hasTalent(p,'air')?context.AIR_SKILLS:[]),
        ...(hasTalent(p,'water')?context.WATER_SKILLS:[]),
        ...(hasTalent(p,'earth')?context.EARTH_SKILLS:[]),
        ...(hasTalent(p,'wild')?context.WILD_SKILLS:[]),
        ...(hasTalent(p,'frost')?context.FROST_SKILLS:[]),
        ...(hasTalent(p,'electric')?context.ELECTRIC_SKILLS:[]),
        ...(hasTalent(p,'normality')?context.NORMAL_SKILLS:[]),
        ...(hasTalent(p,'distortion')?context.DIST_SKILLS:[]),
        ...context.CJ_LEGACY.filter(k=>p.learned?.[k])
      ];
    }
    return p.cls==='aruspice'?[...context.C.aruspice.skills]:[...context.C[p.cls].skills,...context.ADV[p.cls]];
  }

  function rank(p,k) {
    if(k==='invokedragon'&&p.cls==='conjurador'&&hasTalent(p,'tempestSpec'))return 1;
    if(p.cls==='conjurador'&&typeof k==='string'&&k.startsWith('familiar_')){
      return (0,context.specs)(p).includes(k.slice(9))?p.learned?.summon||0:0;
    }
    return p.learned?.[k]||freeRank(p,k);
  }

  // La técnica gratuita de una escuela espera al nivel que exija su primer rango.
  const freeRank=(p,k)=>
    p.cls==='conjurador'&&(0,context.freeElement)(p,k)&&(p.level??1)>=requiredLevel(k)?1:0;

  const skillCost=(p,k)=>isUlt(k)?3:rank(p,k)+1;
  function wisdomUsed(p) {
    return Object.entries(p.learned||{}).reduce((a,[k,n])=>
      a+(isUlt(k)?3*n:n*(n+1)/2-(p.cls==='conjurador'&&(0,context.freeElement)(p,k)?1:0)),0);
  }
  const wisdomFree=p=>(0,context.wisdom)(p)-wisdomUsed(p);

  function hasLearned(p) {
    if(p.cls!=='conjurador')return Object.values(p.learned||{}).some(n=>n>0);
    return context.CJ_COMMON.concat(
      context.CJ_LEGACY,hasTalent(p,'fire')?context.FIRE_SKILLS:[],
      hasTalent(p,'air')?context.AIR_SKILLS:[],hasTalent(p,'water')?context.WATER_SKILLS:[],
      hasTalent(p,'earth')?context.EARTH_SKILLS:[],hasTalent(p,'wild')?context.WILD_SKILLS:[],
      hasTalent(p,'frost')?context.FROST_SKILLS:[],hasTalent(p,'electric')?context.ELECTRIC_SKILLS:[],
      hasTalent(p,'normality')?context.NORMAL_SKILLS:[],hasTalent(p,'distortion')?context.DIST_SKILLS:[]
    ).some(k=>rank(p,k)>0);
  }

  // Nivel exigido por un rango: el del catálogo, sin rebajar el propio de las definitivas.
  const requiredLevel=(k,n=1)=>Math.max(
    rules?.requiredLevel('skill',k,n)??1,
    isUlt(k)?ULTIMATE_LEVEL:1
  );
  const maxSkill26=k=>isUlt(k)||['invokedragon','radPrayer','radDrainingSeeds','fury','link','imitate'].includes(k)?1:5;
  function canRank(p,k) {
    const needed=SKILL_PREREQUISITES[k];
    const pool=skillPool(p);
    return !needsInitialSkill(p,k,pool,rank,rules)&&(!needed||rank(p,needed)>0)&&pool.includes(k)&&rank(p,k)<maxSkill26(k)&&
      (p.level??1)>=requiredLevel(k,rank(p,k)+1)&&
      (!isUlt(k)||!context.ULT.some(u=>rank(p,u)));
  }

  function trimWisdom(p) {
    p.learned??={};
    if(!rank(p,'tiger'))delete p.learned.scratch;
    while(wisdomFree(p)<0){
      const k=Object.keys(p.learned).filter(k=>rank(p,k)>0).pop();
      if(!k)break;
      if(--p.learned[k]<=(p.cls==='conjurador'&&(0,context.freeElement)(p,k)?1:0))delete p.learned[k];
    }
  }

  function rankedFVCost(p,k,n) {
    if(k==='enImprove')return 2;
    if(k==='enHeavy')return 6-(n||rank(p,k)||1);
    if(k==='enFlare')return 1;
    if(k==='enMissile')return 2;
    if((0,context.gear38)(k))return 1;
    if(context.EN37.includes(k))return 3;
    if((0,context.robot35)(k))return 2;
    if((0,context.isShot33)(k))return context.S[k][3];
    if(k==='enSuper'||k==='enSkate')return 1;
    if(k==='evDivine'||k==='evFinal')return 6-(n||rank(p,k)||1);
    if(context.new26.includes(k))return context.S[k][3];
    if(context.BA25.includes(k)||k==='heavyShot')return 3;
    if(['baFrenzyCombat','baFrenzyWar','baFrenzyChallenge'].includes(k))return context.S[k][3];
    if(context.barbarianSkills.includes(k))return 1;
    if(['bloodPrice','acPhotonGeyser','radTransfusion'].includes(k))return 1;
    const key=['waterArmLash','headLash'].includes(k)?'waterlash':k;
    const base=context.S[key]?.[3]||0;
    const r=n??(rank(p,key)||1);
    return base>0?base+Number(r>=3)+Number(r>=5):0;
  }

  return {hasTalent,isUlt,skillPool,rank,skillCost,wisdomUsed,wisdomFree,hasLearned,maxSkill26,requiredLevel,canRank,trimWisdom,rankedFVCost};
}
