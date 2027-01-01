// Inicialización histórica de campañas. Las llamadas anidadas conservan el orden anterior a la extracción.
import { UNIQUE_ARMOR } from '../data/armor.mjs';
import { UNIQUE_WEAPONS } from '../data/weapons.mjs';
import {migrateRadianceFury,migrateBarbarianStrike,migrateMysticRanks} from './save-class-migrations.mjs';
import {sanitizeAppearance} from '../characters3d/appearance-contract.mjs';
import {BARBARIAN_IRA_CAPACITY} from '../data/classes/barbaro/rules.mjs';
export function createSaveInitialization(deps) {
  const {
    WEAP, PLAYER_PROGRESSION_RULES, chaosCount, markCount, getStats, effectiveAttr, hasTalent,
    combatRank, enforceHerbalLinks, CJ_SPEC, ITEMS, CJ_ITEMS, conjMastery, alive, OFFHAND, ARM,
    maxDur35, normalizeEquipment, rank, earthRank, AMMO_BAGS, bagLevel, wildArmorInit,
    normInitEnemy, distBoss, waterRank, auraContext, bonus47, roll51, clearPhysical,
    grantPhysical, evStrikeRank, convert46, learnEnemySkills, types50, colors50, C, profile50,
    relicSystem, bookSystem, traitSystem, rewardSystem, ATTR, classMigrations,
    equipmentMigrations,
  } = deps;
  const { migrateLegacyAruspiceWildTalents, distMigrate, migrateFireStandard0103, migrateWildStandard0110, stormMigrate, evMigrate, ev107Normalize, acMigrate, ecoMigrate } = classMigrations;
  const { migrate55, migrate40, migrate58 } = equipmentMigrations;
  function initBaseState(x){
    if(!x)return x;
    const oldBalance=x.balance!==1;
    x.version=5;
    x.balance=1;
    x.gold??=24;
    x.stock??={armor:[0,1],relic:['none'],weapons:[...WEAP.keys()].filter(i=>!UNIQUE_WEAPONS.has(i))};
    x.items??={bread:3,potion:2,gel:1,incense:1};
    x.party.forEach(p=>{
      p.gear??={armor:0,relics:[],weaponLevels:{},armorLevels:{}};
      p.gear.relics??=[];
      p.gear.weaponLevels??={};
      p.gear.armorLevels??={};
      p.talents??=[];
      if(p.cls==='barbaro'&&p.baIraPoints!==undefined)p.baIraPoints=Math.min(BARBARIAN_IRA_CAPACITY,Math.max(0,Number.isInteger(p.baIraPoints)?p.baIraPoints:0));
      migrateLegacyAruspiceWildTalents(p);
      p.tp??=PLAYER_PROGRESSION_RULES.legacyDefaultTalentPoints;
      p.armorDur??=0;
      p.slow??=0;
      p.dark??=false;
      p.focusUsed??=false;
      p.heartUsed??=false;
      p.saves??=0;
      p.learned??={};
      migrateRadianceFury(p);
      migrateBarbarianStrike(p);
      migrateMysticRanks(p);
      p.used??={};
      p.pain??={};
      p.burnPain=Number.isSafeInteger(p.burnPain)&&p.burnPain>=0?p.burnPain:0;
      p.burnDue=0;
      p.chaosLoads=chaosCount(p);
      p.chaosDue=false;
      p.distortionMarks=markCount(p);
      p.burnCasts??=p.burnPain||0;
      p.adapted??=[];
      p.judgmentUsed??=false;
      p.territoryRound??=0;
      p.territoryCount??=0;
      p.renew??=[];
      p.rejuv??=[];
      p.talTurn??={};
      p.empower??=0;
      p.tiger??=false;
      p.bear??=false;
      p.wolf??=false;
      p.wolfTurns??=0;
      p.ultUsed??=false;
      p.furyUsed??=false;
      p.birdUsed??=false;
      p.subtle??=false;
      p.seed??=null;
      p.thorns??={};
      const st=getStats(p);
      if(!x.stats58){
        const old=Math.floor((effectiveAttr(p,1)+(hasTalent(p,'agile')?2:0))/(oldBalance?7:10))+Number(!!combatRank(p,'baReflex'));
        if(x.phase==='battle'){
          p.saves=Math.max(0,st.saves-Math.max(0,old-p.saves));
          p.hp=Math.min(st.hp,p.hp);
        }
      }
      p.saves=Math.min(p.saves,st.saves)
    });
    if(!x.stats58)migrate58(x);
    x.stats58=true;
    enforceHerbalLinks(x);
    return x
  }

  function initFamiliarNames(x){
    x=initBaseState(x);
    if(x)for(const f of x.fam||[]){
      const d=CJ_SPEC[f.element];
      if(f.manual&&d){
        f.name=d.familiar;
        f.icon=d.icon;
      }
    }
    return x
  }

  function initAirState(x){
    x=initFamiliarNames(x);
    if(x){
      x.airZones??=[];
      for(const p of x.party){
        p.airMoveBonus??=0;
        p.windPending??=false;
        p.windRepeated??=false;
        p.airZoneFreeUsed??=false
      }
    }
    return x
  }

  function initWaterState(x){
    x=initAirState(x);
    if(x){
      x.geysers??=[];
      x.headSerial??=0;
      for(const p of x.party){
        p.waterArmUsed??=false;
        p.headActed??=false;
        p.waterLashes??=0
      }
    }
    return x
  }

  function initEarthState(x){
    x=initWaterState(x);
    if(x)for(const p of x.party){
      for(const k of ['earthGuard','earthFort','earthRetRound','earthControlUsed','earthDazedActive'])p[k]??=0;
      for(const k of ['earthQuakeUsed','earthCrushUsed','earthRetReady','earthLastUsed'])p[k]??=false
    }
    return x
  }

  function initPersonalInventory(x){
    x=initEarthState(x);
    if(!x)return x;
    if(!x.personalInventory){
      x.party.forEach(p=>{
        p.inventory={knife:5};
        p.conjured={}
      });
      for(const [k,n] of Object.entries(x.items||{}))if(ITEMS[k]&&Number.isInteger(n)&&n>0)for(let i=0;i<n;i++){
        let p=x.party[i%x.party.length];
        p.inventory[k]=(p.inventory[k]||0)+1;
      }
      for(const [k,a] of Object.entries(x.conjured||{}))if(CJ_ITEMS[k]&&Array.isArray(a))a.forEach((v,i)=>{
        let p=x.party[i%x.party.length];
        (p.conjured[k]??=[]).push(v)
      });
      x.personalInventory=true;
      x.items={};
      x.conjured={};
    }
    for(const p of x.party){
      p.inventory??={knife:5};
      p.conjured??={};
    }
    x.autoTurn??=true;
    return x;
  }

  function initConjurerMastery(x){
    x=initPersonalInventory(x);
    if(!x||x.conjMastery89)return x;
    for(const p of x.party){
      if(p.cls!=='conjurador')continue;
      const b=conjMastery(p);
      if(p.hp>0&&x.phase==='battle')p.hp+=b;
      for(const f of x.fam||[]){
        if(f.owner!==p.id||!(f.element||f.hydraHead))continue;
        f.max+=b;
        f.dmg+=b;
        if(alive(f))f.hp=Math.min(f.max,f.hp+b);
      }
    }
    x.conjMastery89=true;
    return x;
  }

  function initOffhandEquipment(x){
    x=initConjurerMastery(x);
    if(!x)return x;
    if(!x.stock.armor.includes(1))x.stock.armor.push(1);
    for(const p of x.party){
      if(!Object.hasOwn(OFFHAND,p.offhand)||WEAP[p.weapon]?.[3]===2)p.offhand='none';
    }
    if(x.equip090)return x;
    for(const p of x.party){
      p.offhand??='none';
      p.shieldRound=-1;
      const a=ARM[p.gear.armor]||ARM[0],st=getStats(p);
      if(x.phase==='battle'){
        const oldDur=p.armorDur;
        p.armorDur=Math.min(maxDur35(p,st.dur),Math.max(0,oldDur));
        if(p.gear.armor===3&&oldDur===0)p.armorDur=st.dur;
        p.armorBroken=st.dur>0&&p.armorDur===0;
        p.armor=p.armorDur?st.armor:0;
        if(p.gear.armor===4)p.hp=Math.min(p.hp,st.hp);
        if(p.armorBroken&&a.actions===1)p.actions=Math.max(0,p.actions-1);
      }else p.armorBroken=false;
    }
    x.equip090=true;
    return x
  }

  function initStrengthEquipment(x){
    if(!x)return x;
    let first=!x.strength092;
    if(first){
      let refund=0;
      for(let p of x.party){
        for(let k of ['weaponLevels','armorLevels']){
          for(let n of Object.values(p.gear?.[k]||{})){
            if(Number.isInteger(n)&&n>0)refund+=6*n+2*n*(n-1)
          }
          if(p.gear)p.gear[k]={};
        }
        normalizeEquipment(p);
      }
      x.gold=(x.gold??24)+refund;
      x.strength092=true;
      if(refund)x.log.unshift('Se devuelven '+refund+' monedas por las mejoras de equipo antiguas.');
    }
    x=initOffhandEquipment(x);
    for(let p of x.party){
      normalizeEquipment(p);
      let st=getStats(p);
      p.hp=Math.min(p.hp,st.hp);
      p.fv=Math.min(p.fv,st.fv);
      if(x.phase==='battle'&&first){
        p.armorDur=Math.min(p.armorDur,maxDur35(p,st.dur));
        p.armorBroken=st.dur>0&&p.armorDur===0;
        p.armor=p.armorDur?st.armor:0;
        p.actions=Math.min(p.actions,st.actions);
      }
    }
    return x
  }

  function initEquipmentBalance(x){
    if(!x)return x;
    const old=!x.balance093,prev=x.party.map(p=>({armor:p.gear?.armor,weapon:p.weapon,off:p.offhand}));
    x=initStrengthEquipment(x);
    x.stock.armor=[...new Set([...x.stock.armor,...ARM.keys()].filter(i=>ARM[i]&&!UNIQUE_ARMOR.has(i)&&(x.stock.armor.includes(i)||ARM[i].req===0)))];
    if(old){
      for(let i=0;i<x.party.length;i++){
        let p=x.party[i],st=getStats(p);
        if(p.gear.armor!==prev[i].armor||p.weapon!==prev[i].weapon||p.offhand!==prev[i].off)x.log.unshift(p.name+' · Equipo ajustado al nuevo presupuesto de Fuerza.');
        p.saves=Math.min(p.saves,st.saves);
        if(x.phase==='battle'){
          p.armorDur=Math.min(p.armorDur,maxDur35(p,st.dur));
          p.armorBroken=st.dur>0&&p.armorDur===0;
          p.armor=p.armorDur?st.armor:0;
          p.actions=Math.min(p.actions,st.actions);
        }
      }
      x.balance093=true;
    }
    return x
  }

  function initFamiliarBalance(x){
    x=initEquipmentBalance(x);
    if(!x)return x;
    if(!x.balance094){
      for(const f of x.fam||[]){
        const p=x.party.find(p=>p.id===f.owner),v=CJ_SPEC[f.element];
        if(!p||p.cls!=='conjurador'||!v||f.herbal||f.hydraHead)continue;
        const bonus=Math.max(0,rank(p,'summon')-1)+conjMastery(p),guard=f.element==='earth'&&earthRank(p,'earthGuardian')?p.level:0;
        f.max=v.hp+bonus+guard;
        f.hp=Math.min(f.hp,f.max);
        f.dmg=v.dmg+bonus;
      }
      x.balance094=true;
    }
    return x;
  }

  function initAmmunition(x){
    x=initFamiliarBalance(x);
    if(!x)return x;
    for(const p of x.party){
      p.ammoBags??={};
      for(const k of Object.keys(AMMO_BAGS)){
        p.ammoBags[k]=bagLevel(p,k);
        p.inventory[k]??=k==='knife'?5:0
      }
    }
    return x
  }

  function initWildState(x){
    x=initAmmunition(x);
    if(x){
      x.wildSpiderSerial??=0;
      for(const e of x.enemies||[])wildArmorInit(e);
    }
    return x
  }

  function initNormalizationState(x){
    if(x&&!x.normality010){
      for(const p of x.party||[]){
        if(p.cls==='conjurador'&&hasTalent(p,'normality')&&p.learned?.purge){
          p.learned.protoray=p.learned.purge;
          delete p.learned.purge;
        }
      }
      x.normality010=true;
    }
    x=initWildState(x);
    if(x)for(const e of x.enemies||[])normInitEnemy(e,x.stage);
    return x;
  }

  function initDistortionState(x){
    x=initNormalizationState(distMigrate(x));
    if(x){
      x.distSerial??=0;
      for(const t of [...x.party,...(x.enemies||[])]){
        t.distortionMarks=Math.min(distBoss(t)?4:5,markCount(t));
        t.distSources??=Array(t.distortionMarks).fill(null);
      }
    }
    return x
  }

  function initFireState(x){
    return initDistortionState(migrateWildStandard0110(migrateFireStandard0103(x)))
  }

  function initStormState(x){
    x=initFireState(stormMigrate(x));
    if(x){
      for(const p of x.party){
        p.stormCombats??=0;
        p.dragonUsed??=0;
        p.dragonBreaths??=0;
        p.dragonGrace??=false;
      }
      for(const f of x.fam||[]){
        if(f.manual&&!f.herbal&&!f.hydraHead&&!f.spider&&!f.distExtra){
          f.petHits??=f.acted?(f.element==='water'?2+waterRank(x.party.find(p=>p.id===f.owner),'waterMulti'):1):0;
        }
      }
    }
    return x
  }

  function initEvocationState(x){
    return initStormState(evMigrate(x))
  }

  function initEvocationControl(x){
    return ev107Normalize(initEvocationState(x));
  }

  function initArcaneState(x){
    return initEvocationControl(acMigrate(x))
  }

  function initMysticState(x){
    return initArcaneState(ecoMigrate(x))
  }

  function migrateDex(x){
    if(Array.isArray(x?.party))for(let p of x.party)if(Array.isArray(p?.attrs)&&p.attrs.length===9)p.attrs.push(0);
    return x
  }

  function initDexterityState(x){
    return initMysticState(migrateDex(x))
  }

  function initAuraState(x){
    return auraContext(x,initDexterityState)
  }

  function initEnchantmentState(x){
    if(x?.phase==='battle'&&Array.isArray(x.party))auraContext(x,game=>{
      for(const t of game.party)for(const slot of ['armor32','weapon32']){
        const item=t?.[slot];
        if(!item||item.master47!==undefined)continue;
        const owner=game.party.find(q=>q.id===item.owner);
        item.master47=owner?.cls==='encantador'?bonus47(owner):0;
        if(slot==='armor32'){
          const old=item.coat?item.n:0;
          t.peak44=item.master47;
          if(getStats(t).dur>0&&Number.isFinite(t.armorDur)){
            t.armorDur=Math.max(0,t.armorDur+item.master47-old);
            t.armorBroken=t.armorDur===0;
            t.armor=t.armorBroken?0:getStats(t).armor
          }
        }
      }
    });
    return initAuraState(migrate40(x))
  }

  function initInitiativeState(x){
    const game=initEnchantmentState(x);
    if(game?.phase==='battle'&&!game.timeline51&&game.order&&game.enemies){
      const level=Math.max(...game.party.map(p=>p.level||1));
      for(const e of game.enemies)e.agility??=roll51(level);
      game.timeline51=game.order.map(id=>({id,ag:game.party.find(p=>p.id===id)?.attrs?.[1]||0})).concat(game.enemies.map(e=>({id:e.id,ag:e.agility})));
      game.legacy51=true;
    }
    return game
  }

  function initScaledEquipment(x){
    return initInitiativeState(migrate55(x))
  }

  function initPhysicalState(x){
    const game=initScaledEquipment(x);
    if(!game||game.physicalVersion59)return game;
    for(const p of game.party){
      clearPhysical(p);
      const t=p.talTurn||{};
      if(game.phase==='battle'&&game.order?.[game.active]===p.id&&alive(p)){
        grantPhysical(p,(p.bots32||0)+(p.baThrows||0)+(p.baMelee||0)+Number(!!p.baThrow)+Number(!!t.powerReady)+Number(!!t.echoAttack)+Math.max(0,evStrikeRank(p)-(t.strikeUsed||0)));
        if(p.baMelee)p.berserk59=p.baMelee;
        if(p.drive46>=3)convert46(p,0)
      }
      delete p.bots32;
      delete p.baThrows;
      delete p.baMelee;
      delete p.baThrow;
      delete t.powerReady;
      delete t.echoAttack;
      delete t.strikeUsed
    }
    game.physicalVersion59=true;
    return game
  }

  function initEnemyRepertoires(x){
    const game=initPhysicalState(x);
    if(game?.phase==='battle')for(const e of game.enemies){
      learnEnemySkills(e)
    }
    return game
  }

  function refreshNames64(game){
    for(const e of game?.enemies||[]){
      const role=e.archetype,cls=e.enemyClass;
      if((role!=='zahori'&&cls!=='conjurador'&&cls!=='evocador'&&cls!=='aruspice')||!Object.hasOwn(types50,role)||!Object.hasOwn(colors50,cls)||role==='mistico'||cls==='mistico'||typeof e.name!=='string')continue;
      const label=e.name.split(' · ').pop();
      const roles=role==='zahori'?['Zahorí','Hechicero']:[types50[role][0]];
      if(cls==='aruspice')roles.push(types50[role][0]);
      const school=cls==='aruspice'?'Arúspice':cls==='evocador'?'Evocador':C[cls].name;
      const previous=roles.map((r,i)=>r+' '+(i===0&&cls==='conjurador'?'Conjurador':school));
      if(previous.some(old=>old.toLowerCase()===label.toLowerCase()))e.name=e.name.slice(0,-label.length)+profile50(role,cls).name
    }
    return game
  }

  function initDisplayNames(...args){
    return refreshNames64(initEnemyRepertoires(...args))
  }

  function initializeProgression(x){
    if(!x)return x;
    relicSystem.ensureRelicInventory(x);
    bookSystem.initializeBookInventory(x);
    traitSystem.initializeTraitState(x);
    rewardSystem.initializeRewardState(x);
    relicSystem.ensureNextRelicId(x);
    for(const p of x.party||[]){
      bookSystem.initializePartyBookAttrs(p,ATTR.length);
      relicSystem.initializePartyRelicState(p);
      if (p.appearance3d !== undefined) p.appearance3d = sanitizeAppearance(p.appearance3d, p.cls);
    }
    relicSystem.migrateLegacyRelics(x);
    relicSystem.reconcileRelicInventory(x);
    x.progressionVersion=1;
    return x
  }

  return {
    initDisplayNames, initializeProgression, refreshNames64, migrateDex,
  };
}
