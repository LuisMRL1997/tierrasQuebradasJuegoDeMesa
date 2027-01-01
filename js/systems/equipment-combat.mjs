import { breakArmor } from './armor-break.mjs';
// Efectos de equipo compartidos por solitario y servidor autoritativo.
// Los relojes se guardan en la unidad y se reinician al entrar en combate.
import { WEAPON_EFFECTS, WEAP } from '../data/weapons.mjs';
import { OFFHAND } from '../data/offhands.mjs';
import { AMMO_SKILLS } from './ammunition.mjs';
import { damageProfile } from './damage-balance.mjs';

export const equippedAux = p => WEAP[p?.weapon]?.[3] === 1 ? OFFHAND[p.offhand] : undefined;
export const weaponEffect = (p, kind) => WEAPON_EFFECTS[p?.weapon]?.kind === kind ? WEAPON_EFFECTS[p.weapon].power : 0;
export const auxiliaryEffect = (p, kind) => equippedAux(p)?.effect === kind ? equippedAux(p).power : 0;
export const readyEquipment = (p, key, round) => (p[key] ?? -Infinity) + 2 <= round;
export const ammoReserve = (p, k) => !p?.evFrozenTurn && AMMO_SKILLS.includes(k) ? p?.auxAmmoActions || 0 : 0;
export const concentrationPower = p => weaponEffect(p,'focus') + auxiliaryEffect(p,'focus');

export function beginEquipmentTurn(p, round, stats, log) {
  const heal=auxiliaryEffect(p,'turnHeal'), ammo=auxiliaryEffect(p,'ammoActions');
  if(!heal&&!ammo)return;
  if(p.equipmentTurnRound===round)return;
  p.equipmentTurnRound=round;
  if(heal&&p.hp>0){
    const gained=Math.min(heal,Math.max(0,stats.hp-p.hp));
    p.hp+=gained;
    if(gained)log(p.name+' · Medallón sanador: +'+gained+' PS.');
  }
  if(ammo)p.auxAmmoActions=0;
  if(ammo&&readyEquipment(p,'equipmentAmmoRound',round)){
    p.equipmentAmmoRound=round;
    p.auxAmmoActions=ammo;
    log(p.name+' · Pistola auxiliar: '+ammo+' acción(es) de arrojadizas.');
  }
}

export function criticalEquipmentStep(p, round, step) {
  const bonus=weaponEffect(p,'crit');
  if(!step||!bonus||!readyEquipment(p,'equipmentWeaponRound',round))return step;
  p.equipmentWeaponRound=round;
  return step+bonus;
}

export function equipmentShield(p, round, n, incoming) {
  const ward=equippedAux(p);
  if(ward?.effect!=='ward'||n<=0)return {damage:n,protectArmor:false};
  const available=incoming&&readyEquipment(p,'equipmentShieldRound',round);
  if(available)p.equipmentShieldRound=round;
  return {damage:Math.max(0,n-ward.reduction-(available?ward.power:0)),protectArmor:available};
}

export function focusImpact(p,round,n,ignore,skill) {
  const power=skill?concentrationPower(p):0;
  const extra=power&&readyEquipment(p,'equipmentFocusRound',round)?power:0;
  const profile=damageProfile(ignore);
  return {total:n+power+extra,profile:extra?{...profile,direct:(profile.direct||0)+extra}:ignore,extra};
}

export function weaponOnImpact(p,t,round,{log,restore,drain,hadArmor}) {
  if(t.dodged)return;
  const {kind,power}=WEAPON_EFFECTS[p.weapon]||{};
  if(kind==='bleed'){
    if(t.hp>0&&!(t.armorDur>0&&t.armor>0))
      t.equipmentBleed={power:Math.max(power,t.equipmentBleed?.power||0),turns:2};
    return;
  }
  if(!readyEquipment(p,'equipmentWeaponRound',round))return;
  if(kind==='axe'&&hadArmor){
    p.equipmentWeaponRound=round;
    if(t.armorDur>0){
      t.armorDur=Math.max(0,t.armorDur-power);
      if(!t.armorDur){breakArmor(t);}
      log(t.name+' · Hacha: desgaste adicional de armadura.');
    }
  }else if(kind==='hammer'&&t.hp>0){
    p.equipmentWeaponRound=round;
    t.equipmentDaze=Math.max(power,t.equipmentDaze||0);
  }else if(kind==='drain'&&t.hp>0){
    p.equipmentWeaponRound=round;
    const hp=t.hp;
    drain(t,Math.min(power,hp));
    const stolen=Math.max(0,hp-t.hp);
    if(stolen)restore(p,stolen);
  }
}
