import {criticalEquipmentStep} from './equipment-combat.mjs';
import { rankedLevelBonus } from './arcane-rules.mjs';
import {withArcaneMastery} from './arcane-mastery-damage.mjs';

export function createArcaneOffense(context) {
  function acFV(p,n){
    p.fv=Math.min((0,context.getStats)(p).fv,p.fv+n)
  }
  function destiny27(p){
    const rank=(0,context.acR)(p,'acDestiny');
    return rank?Math.floor((0,context.effectiveAttr)(p,7)/(5-rank)):0
  }
  function contact27(p,t){
    const reap=(0,context.acR)(p,'acReap');
    if(reap)(0,context.restore)(p,reap===3?2:1);
    const level=(0,context.acR)(p,'acLock');
    if(!level||!(0,context.rank)(p,'acSlow'))return;
    const combo=p.acLockState??={};
    combo.count=(combo.target===t.id?combo.count:0)+1;
    combo.target=t.id;
    if(combo.count<3&&!(level===3&&!combo.stunned))return;
    combo.count=0;
    if(!(0,context.alive)(t))return;
    if(level>=2&&!combo.stunned){
      combo.stunned=true;
      (0,context.earthControl)(t,'stun',1);
      (0,context.log)('Bloqueo temporal · '+t.name+' pierde un turno.')
    }else{
      (0,context.slow27)(p,t);
      (0,context.log)('Bloqueo temporal · Ralentizar sobre '+t.name+'.')
    }
  }
  function acHit(p,t,base,{forced=false,ignore=0,melee=false,rankBonus=true,weapon=true,weaponMelee=melee}={}){
    if(!(0,context.alive)(t))return 0;
    let st=(0,context.getStats)(p),k=p.casting,crit=forced;
    if(!forced){
      const step44=criticalEquipmentStep(p,context.state?.round,(0,context.cover44)(p,t));
      p.attacks+=step44;
      crit=p.attacks%st.critEvery<step44||!!p.acFirstCrit;
      if(p.acFirstCrit){
        p.acFirstCrit=false;
        p.attacks=0;
      }
    }
    let n=base+destiny27(p)+(p.acForceBuff?.bonus||0)+(melee?Math.min(2,(0,context.acR)(p,'acReap')):0)+(melee?(0,context.spectralStrike)(p,t,k):0)+(weapon?(0,context.armContribution)(p,weaponMelee,true,context.isArea58?.(p,k) ?? false):0)+(0,context.skill58)(p,p.casting)+(p.castBonus||0)+(p.boost||0)+(rankBonus?(0,context.acN)(p,k)-1:0);
    p.boost=0;
    if(crit)n+=st.crit;
    if(k==='acDis'&&crit&&(0,context.acR)(p,'acCrit')){
      n+=rankedLevelBonus((0,context.acR)(p,'acCrit'),p.level);
      if((0,context.acR)(p,'acCrit')===3)ignore=t.armor||0
    }
    if(melee&&p.acAmbush){
      n+=2+rankedLevelBonus((0,context.acR)(p,'acAmbush')-1,p.level);
      p.acAmbush=false;
    }
    const defense=st.penetration?{armorIgnore:ignore,penetration:st.penetration}:ignore;
    const impact=withArcaneMastery(context,p,k,Math.max(0,n+(0,context.battlePresence)(p)+(0,context.takeCry)(p)-(0,context.distDamageCut)(p)),defense);
    let old=t.hp,v=(0,context.damage)(t,impact.total,impact.defense),real=Math.min(old,v);
    if(melee&&real>0)contact27(p,t);
    p.acLastCrit=crit;
    if(p.acTrackCrit)p.acExecCrit=!!p.acExecCrit||crit;
    if(crit&&!forced){
      if((0,context.acR)(p,'acPerfect')&&!p.acPerfectUsed){
        p.acPerfectUsed=true;
        p.actions++
      }
      if(melee&&(0,context.acR)(p,'acFortune'))p.attacks++;
    }
    if(melee&&p.acVamp&&real>0){
      (0,context.restore)(p,Math.floor(real*p.acVamp.rate));
      if(crit&&(0,context.acR)(p,'acThirst')&&!p.talTurn.acThirst){
        p.talTurn.acThirst=true;
        acFV(p,1)
      }
      if(!(0,context.alive)(t)&&(0,context.acR)(p,'acThirst')===2&&!p.acExtended){
        p.acExtended=true;
        p.acVamp.turns++
      }
    }
    (0,context.log)(p.name+' · '+(context.ARC[k]?.[0]||'Arcano')+': '+v+' daño'+(crit?' (crítico)':'')+' a '+t.name);
    return real
  }
  const basicAttackLayer = delegate => function(p,t,b,ignore=0,magic=true,ability=magic,recordHit=null){
    if(p.cls!=='arcanista'||p.casting!=='hit')return delegate(p,t,b,ignore,magic,ability,recordHit);
    let crit=(p.attacks+1)%(0,context.getStats)(p).critEvery===0;
    if(p.acFirstCrit){
      p.attacks=(0,context.getStats)(p).critEvery-1;
      p.acFirstCrit=false;
      crit=true
    }
    let melee=(0,context.distance)(p,t)===1&&context.WEAP[p.weapon][2]===1;
    if(melee&&p.acAmbush){
      b+=2+rankedLevelBonus((0,context.acR)(p,'acAmbush')-1,p.level);
      p.acAmbush=false
    }
    let old=t.hp,v=delegate(p,t,b+(melee?Math.min(2,(0,context.acR)(p,'acReap')):0),ignore,magic,ability);
    if(melee&&v>0)contact27(p,t);
    if(crit){
      if((0,context.acR)(p,'acPerfect')&&!p.acPerfectUsed){
        p.acPerfectUsed=true;
        p.actions++
      }
      if(melee&&(0,context.acR)(p,'acFortune'))p.attacks++;
    }
    if(melee&&p.acVamp){
      (0,context.restore)(p,Math.floor(Math.min(old,v)*p.acVamp.rate));
      if(crit&&(0,context.acR)(p,'acThirst')&&!p.talTurn.acThirst){
        p.talTurn.acThirst=true;
        acFV(p,1)
      }
      if(!(0,context.alive)(t)&&(0,context.acR)(p,'acThirst')===2&&!p.acExtended){
        p.acExtended=true;
        p.acVamp.turns++
      }
    }
    return v
  };
  return {
    acFV,
    destiny27,
    contact27,
    acHit,
    basicAttackLayer
  };
}
