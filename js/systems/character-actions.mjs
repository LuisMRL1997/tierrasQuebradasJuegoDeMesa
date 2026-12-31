// Character mutations without DOM dependencies.
import { toggleDiscard } from './build-discards.mjs';

export function createCharacterActions(api) {
  const {
    WEAP, FIRE_SKILLS, AIR_SKILLS, WATER_SKILLS,
    EARTH_SKILLS, WILD_SKILLS, FROST_SKILLS, ELECTRIC_SKILLS, NORMAL_SKILLS,
    DIST_SKILLS, CJ_SPEC
  } = api;

  const rank = (...args) => api.rank(...args);
  const canRank = (...args) => api.canRank(...args);
  const wisdomFree = (...args) => api.wisdomFree(...args);
  const skillCost = (...args) => api.skillCost(...args);
  const freeElement = (...args) => api.freeElement(...args);
  const trimWisdom = (...args) => api.trimWisdom(...args);
  const talentOptions = (...args) => api.talentOptions(...args);
  const canOffhand = (...args) => api.canOffhand(...args);
  const gearLegal = (...args) => api.gearLegal(...args);
  const gearValue = (...args) => api.gearValue(...args);

  function changeSkill(p, k, d, creation) {
    if (!p) return false;
    p.learned??={};let n=rank(p,k);if(d==='1'&&canRank(p,k)&&wisdomFree(p)>=skillCost(p,k))p.learned[k]=n+1;else if(d==='-1'&&(creation||wisdomFree(p)<0)&&n>(p.cls==='conjurador'&&freeElement(p,k)?1:0)){if(n<=2&&p.cls==='conjurador'&&freeElement(p,k)||n===1)delete p.learned[k];else p.learned[k]--}
    if (creation) trimWisdom(p);
    return true;
  }

  function changeTalent(p, k, creation) {
    if (!p) return false;
    if (creation) {
      if(k!=='enFeedback'&&k!=='ecoSwap'&&talentOptions(p).includes(k)&&!/[2345]$/.test(k)&&(api.talentLevelMet?.(p,k)??true)){if(p.cls==='conjurador'){if(k!=='fire')for(const f of FIRE_SKILLS)delete p.learned[f];if(k!=='air')for(const f of AIR_SKILLS)delete p.learned[f];if(k!=='water')for(const f of WATER_SKILLS)delete p.learned[f];if(k!=='earth')for(const f of EARTH_SKILLS)delete p.learned[f];if(k!=='wild')for(const f of WILD_SKILLS)delete p.learned[f];if(k!=='frost')for(const f of (FROST_SKILLS||[]))delete p.learned[f];if(k!=='electric')for(const f of (ELECTRIC_SKILLS||[]))delete p.learned[f];if(k!=='normality')for(const f of NORMAL_SKILLS)delete p.learned[f];if(k!=='distortion')for(const f of DIST_SKILLS)delete p.learned[f];for(const s of Object.values(CJ_SPEC))if(s.skill!==CJ_SPEC[k]?.skill)delete p.learned[s.skill]}p.talents=[k];
        if(p.cls==='conjurador'){
          api.normalizeEquipment(p);
          trimWisdom(p);
        }
      }
      return true;
    }
    return api.spendTalentPoint(p, k);
  }

  function changeDiscard(p, kind, key) {
    return api.hasCatalogKey(kind, key) && toggleDiscard(p, kind, key);
  }

  function changeOffhand(p, value) {
    if (p && canOffhand(p, value)) {
      p.offhand = value;
    }
  }

  function changeEquipment(p, slot, v, creation) {
    if(!p||!gearLegal(p,slot,v,creation))return false;if(slot==='weapon'){p.weapon=+v;if(WEAP[p.weapon][3]===2)p.offhand='none'}else if(slot==='armor')p.gear.armor=+v;else p.offhand=v;if(p.legacy55)for(const k of Object.keys(p.legacy55))if(gearValue(p,k)!==p.legacy55[k])delete p.legacy55[k];
    return true;
  }

  return {
    changeSkill,
    changeTalent,
    changeDiscard,
    changeOffhand,
    changeEquipment
  };
}
