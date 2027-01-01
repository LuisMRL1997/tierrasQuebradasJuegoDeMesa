import { UNIQUE_ARMOR } from '../data/armor.mjs';
import { UNIQUE_WEAPONS } from '../data/weapons.mjs';
import { scaleWeaponDamage } from './damage-balance.mjs';
import { ownsGear } from './unique-gear.mjs';
import { isStartingEquipmentCost } from '../data/equipment-progression.mjs';

// Elección, requisitos y costes de equipo. Conserva los índices de guardados antiguos.
export function createCharacterEquipment(context) {
  const weaponFamily=i=>context.WEAPON_FAMILY[i]??i;
  const defaultWeapon=p=>p.cls==='encantador'?3:0;
  const equipCap=p=>Math.floor(p.attrs[0]/2);
  // Sustituido por variantes de equipo de coste fijo.
  const equipLv=()=>0;
  const gearPrice=(p,k)=>6+4*equipLv(p,k);
  const canUpgrade=()=>false;

  function offhandItem(p) {
    const {WEAP,OFFHAND}=context;
    return WEAP[p.weapon]?.[3]===1&&Object.hasOwn(OFFHAND,p.offhand)?OFFHAND[p.offhand]:OFFHAND.none;
  }

  function weaponClassOK(p,i) {
    const {WEAP}=context;
    return Number.isInteger(i)&&i>=0&&i<WEAP.length&&
      (!UNIQUE_WEAPONS.has(i)||ownsGear(p,'weapon:'+i))&&
      (p.cls==='encantador'?([1,3,8].includes(weaponFamily(i))||WEAP[i][2]===1):true);
  }

  const oldCost55={weapon:context.LEGACY_WEAPON_REQUIREMENTS_55,armor:context.LEGACY_ARMOR_REQUIREMENTS_55,
    offhand:context.LEGACY_OFFHAND_REQUIREMENTS_55};

  function pieceCost55(p,slot,value) {
    const old=p?.legacy55?.[slot];
    if(old!==undefined&&String(old)===String(value)&&Object.hasOwn(oldCost55[slot],value))return oldCost55[slot][value];
    return slot==='weapon'?context.WREQ[value]||0:slot==='armor'?context.ARM[value]?.req||0:context.OFFHAND[value]?.req||0;
  }

  function gearValue(p,slot) {
    return slot==='weapon'?p.weapon:slot==='armor'?p.gear.armor:(context.WEAP[p.weapon][3]===2?'none':p.offhand||'none');
  }

  const strengthUsed=p=>pieceCost55(p,'weapon',p.weapon)+pieceCost55(p,'armor',p.gear?.armor??1)+pieceCost55(p,'offhand',gearValue(p,'offhand'));
  const strengthFree=p=>(0,context.strengthTotal)(p)-strengthUsed(p);
  const canWeapon=(p,i)=>weaponClassOK(p,i)&&strengthUsed({...p,weapon:i})<=(0,context.strengthTotal)(p);
  const canArmor=(p,i)=>Number.isInteger(i)&&!!context.ARM[i]&&(!UNIQUE_ARMOR.has(i)||ownsGear(p,'armor:'+i))&&strengthUsed({...p,gear:{...p.gear,armor:i}})<=(0,context.strengthTotal)(p);
  const canOffhand=(p,k)=>Object.hasOwn(context.OFFHAND,k)&&context.WEAP[p.weapon]?.[3]===1&&strengthUsed({...p,offhand:k})<=(0,context.strengthTotal)(p);

  function normalizeEquipment(p) {
    p.gear??={armor:1,relics:[],weaponLevels:{},armorLevels:{}};
    if(!weaponClassOK(p,p.weapon)||pieceCost55(p,'weapon',p.weapon)>(0,context.strengthTotal)(p))p.weapon=defaultWeapon(p);
    if(!Object.hasOwn(context.OFFHAND,p.offhand)||context.WEAP[p.weapon][3]===2)p.offhand='none';
    if(!context.ARM[p.gear.armor])p.gear.armor=1;
    if(strengthFree(p)<0)p.offhand='none';
    if(strengthFree(p)<0)p.gear.armor=1;
    if(strengthFree(p)<0)p.weapon=defaultWeapon(p);
  }

  function gearLegal(p,slot,v,creation) {
    if(creation) {
      const cost=slot==='weapon'?context.WREQ[v]:slot==='armor'?context.ARM[v]?.req:context.OFFHAND[v]?.req;
      if(!isStartingEquipmentCost(cost))return false;
    }
    if(slot==='weapon')return canWeapon(p,+v);
    if(slot==='armor')return canArmor(p,+v)&&(creation||UNIQUE_ARMOR.has(+v)||context.state.stock.armor.includes(+v));
    return canOffhand(p,v);
  }

  const hasOffShield=p=>!!offhandItem(p).block&&context.WEAP[p.weapon]?.[3]===1&&!p.tiger&&!p.bear&&!p.wolf;
  const spellAdjustment=p=>context.SPELL_ADJUSTMENT_093[weaponFamily(p.weapon)]||0;
  function contactSkill(k) {
    return ['enHarpoon','disarm','bladeStorm','baExecute','bindVines','tearFlesh','vine','gold','charge','pummel',
      'knockdown','lowKick','strike','rage','scratch','lash','waterlash','hydraulic','stonehit','eartharmor','crush',
      'stomp','venomslash','intoxicate','shockstrike','voltcharge','acOmni'].includes(k)||context.EV_MELEE.includes(k)||context.AC_MELEE.includes(k);
  }
  const contactBasic=p=>!!(p.tiger||p.bear||p.wolf||context.WEAP[p.weapon][2]===1);
  const scaleArm=scaleWeaponDamage;
  const physicalBase=(p,close,area=false)=>(0,context.getStats)(p).unarmed+(0,context.armContribution)(p,close,false,area);
  const weaponPower=(p,k=p.casting)=>(0,context.armContribution)(p,contactSkill(k),true,
    context.isArea58?.(p,k) ?? false);
  const skillPower=(p,k)=>weaponPower(p,k);

  function upgradeGear(p,k) {
    if(!canUpgrade(p,k))return;
    const id=k==='weapon'?p.weapon:p.gear.armor;
    const lv=equipLv(p,k);
    context.state.gold-=gearPrice(p,k);
    p.gear[k+'Levels'][id]=lv+1;
  }

  return {oldCost55,weaponFamily,defaultWeapon,equipCap,equipLv,gearPrice,canUpgrade,upgradeGear,offhandItem,
    weaponClassOK,pieceCost55,gearValue,strengthUsed,strengthFree,canWeapon,canArmor,canOffhand,normalizeEquipment,
    gearLegal,hasOffShield,spellAdjustment,contactSkill,contactBasic,scaleArm,physicalBase,weaponPower,skillPower};
}
