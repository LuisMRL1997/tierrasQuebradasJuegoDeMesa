// Catálogo de efectos nuevos. Los identificadores históricos se mantienen.
import { COSTS_55, MARKS_54 } from './equipment-progression.mjs';

export const effectTier = strength => strength >= 50 ? 4 : strength >= 37 ? 3 : strength >= 22 ? 2 : strength >= 10 ? 1 : 0;
export const effectPower = strength => effectTier(strength) + 1;
const moderate = [1, 1, 2, 2, 3];
export const moderatePower = strength => moderate[effectTier(strength)];

const families = [
  ['Espadón',4,2,'',2],
  ['Hacha',1,1,'axe',0], ['Hacha de guerra',3,2,'axe',2],
  ['Martillo',1,1,'hammer',6], ['Martillo de guerra',3,2,'hammer',2],
  ['Hoz',1,1,'drain',5], ['Guadaña',3,2,'drain',7],
  ['Cuchillo de carnicero',1,1,'bleed',5], ['Cuchilla de verdugo',3,2,'bleed',2],
  ['Daga',1,1,'crit',5], ['Katana',3,2,'crit',2],
  ['Lanza',3,2,'spear',7],
  ['Varita mágica',1,1,'',4,8]
];
const descriptions = {
  axe: n => 'Cada 2 rondas: el primer impacto desgasta '+n+' durabilidad adicional.',
  hammer: n => 'Cada 2 rondas: atonta al objetivo; su próximo ataque inflige '+n+' menos de daño.',
  drain: n => 'Cada 2 rondas: roba hasta '+n+' PS al objetivo y recupera los PS robados.',
  bleed: n => 'Impacto contra armadura ausente o rota: desgarro de '+n+' PS al final de cada turno durante 2 turnos; no acumula.',
  crit: n => 'Cada 2 rondas: el próximo ataque suma '+n+' avance crítico adicional.',
  spear: () => '+1 alcance de ataques cuerpo a cuerpo de objetivo único.',
  ammo: n => '+'+n+' daño de arrojadizas y +1 alcance (no acumulable con Arco de hielo).',
  focus: n => '+'+n+' daño con habilidades ofensivas; cada 2 rondas, el primer impacto añade '+n+' daño directo.'
};
export function appendWeaponEffects(catalog) {
  const {WEAP,WREQ,WEAPON_FAMILY,WEAPON_ATTRS}=catalog;
  const effects={}, visuals={};
  const originalCount=WEAP.length;
  const visibleFamilies=new Set([0,1,3,8]);
  for(let i=0;i<originalCount;i++){
    const family=WEAPON_FAMILY[i], req=WREQ[i], row=WEAP[i];
    const effect=family===1?'focus':[3,8].includes(family)?'ammo':'';
    if(family===0)row[0]=row[0].replace('Machete industrial','Espada');
    if(family===1)row[0]=row[0].replace('Bastón conductor','Bastón canalizador');
    if(family===8)row[0]=row[0].replace('Arco compuesto','Arco moderno');
    if(effect){
      effects[i]={kind:effect,power:effectPower(req)};
      row[4]=descriptions[effect](effectPower(req));
    }
  }
  // Nuevas familias se añaden al final, nunca desplazan los índices antiguos.
  for(const [name,damage,hands,kind,visual,attr] of families){
    const family=WEAP.length;
    visibleFamilies.add(family);
    visuals[family]=visual;
    for(let grade=hands===2?1:0;grade<COSTS_55.length;grade++){
      const req=COSTS_55[grade], tier=grade-(hands===2?1:0), i=WEAP.length;
      const power=kind==='crit'?moderatePower(req):effectPower(req);
      const desc=attr===8?'+'+power+' Maestría mientras esté equipada.':descriptions[kind]?.(power)||'Sin efectos adicionales.';
      WEAP.push([name+(tier?' Mk '+MARKS_54[tier]:''),damage+tier,1,hands,desc]);
      if(attr!==undefined)WEAPON_ATTRS[i]={[attr]:power};
      WREQ.push(req);WEAPON_FAMILY.push(family);
      if(kind)effects[i]={kind,power};
    }
  }
  // La pistola y el bastón tienen efectos explícitos, no un ajuste duplicado.
  delete catalog.SPELL_ADJUSTMENT_093[3];
  delete catalog.SPELL_ADJUSTMENT_093[1];
  return {effects,visuals,originalCount,visibleFamilies};
}

export function appendOffhandEffects(catalog){
  const {OFFHAND}=catalog;
  const forms=[
    ['incenseGear','Incienso','partySpirit','cell',moderatePower,n=>'+'+n+' Espíritu a todo el grupo. No acumulable.'],
    ['healingMedal','Medallón sanador','turnHeal','manual',effectPower,n=>'Recupera '+n+' PS al inicio de su turno.'],
    ['wardShield','Escudo','ward','shield',effectPower,(n,r)=>'Reduce todo daño recibido en '+moderatePower(r)+'; cada 2 rondas, bloquea '+n+' adicional y evita el desgaste de ese impacto.'],
    ['concentration','Foco de concentración','focus','focus',effectPower,n=>descriptions.focus(n)],
    ['auxPistol','Pistola auxiliar','ammoActions','knife',moderatePower,n=>'Cada 2 rondas: '+n+' acción(es) adicional(es) exclusivamente para arrojadizas.']
  ];
  for(const [key,name,kind,visual,power,description] of forms){
    for(let grade=1;grade<COSTS_55.length;grade++){
      const req=COSTS_55[grade], n=power(req), tier=grade-1;
      OFFHAND[key+(tier||'')]={name:name+(tier?' Mk '+MARKS_54[tier]:''),req,
        desc:description(n,req),effect:kind,power:n,visual,...(kind==='ward'?{reduction:moderatePower(req)}:{})};
    }
  }
}
