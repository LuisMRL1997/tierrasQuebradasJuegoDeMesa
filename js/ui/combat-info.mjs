import { ENEMY_ARM } from '../data/armor.mjs';
// Listado de enemigos y descripciones de su estado actual.
export function renderEnemyDetail(e,{types50,enemyMove}){
 return types50[e.archetype]?' · '+types50[e.archetype][1]+' · movimiento '+enemyMove(e)+' · Agilidad '+(e.agility??'—'):''
}

export function renderInitiative({state,current,alive,esc}){
 if(!state.timeline51)return '';
 const pos=state.timeline51.findIndex(t=>t.id===current()?.id);
 return '<div class="initiative51" aria-label="Orden de turnos"><strong class="eyebrow">Turnos · Agilidad</strong>'+state.timeline51.map((t,i)=>{
  const p=state.party.find(a=>a.id===t.id),u=p||state.enemies.find(e=>e.id===t.id);
  if(!alive(u))return '';
  return `<span class="${p?'':'foe51'} ${i===pos?'now51':i<pos?'done51':''}" title="${p?'Aliado':'Enemigo'} · Agilidad ${t.ag}">${i===pos?'▶ ':i<pos?'✓ ':''}${esc(u.name)} <b>${t.ag}</b></span>`
 }).join('')+'</div>'
}

export function renderEnemyRoster(api) {
  const {state,alive,types50,colors50,icon50,esc,attack57,enemyRange,enemyMove,enemyBudget33,
    offhandItem,strengthUsed,WEAP,ARM,THROW_ITEMS,owner63,describe61,labels57,aura57,S} = api;

  function info53(e){
   if(!e.initiative53)return '';
   const n=e.level;
   const role={
    centinela:`+${2*n} PS · +${e.protection53} Protección`,
    devastador:`+${n} Fuerza · +${Math.floor(n/2)} Versatilidad`,
    duelista:`+${Math.floor(n/2)} Agilidad · +${e.melee53} daño cuerpo a cuerpo`,
    hostigador:`+${e.dex53} Pericia · +${Math.floor(n/5)} alcance`,
    zahori:`+${n} Astucia · +${e.regen53} FV por turno`,
    auxiliar:`+${e.spirit53} Espíritu · +${e.regen53} FV por turno · +${e.spell53} daño con habilidades`
   }[e.archetype];
   return `<br>Salvamentos: ${e.saves}${e.extra53?' · +1 acción excepcional':''}${role?'<br>'+role:''}`
  }

  function medallion56(e){
   const n=e.gear?.medallion56;
   if(!n)return '';
   return `<br>Medallón de Versatilidad ×${n} · +${n} Versatilidad<br>Versatilidad total: ${e.versatility53} · +${Math.floor(e.versatility53/3)} PS y daño`
  }

  function info52(e){
   if(!e.stats52)return '';
   const off=offhandItem(e);
   return `${info53(e)}<br>Fuerza ${e.strength} · Astucia ${e.cunning} (+${Math.floor(e.cunning/2)} individual) · Suerte ${e.luck}<br>Crítico ${e.progress44}/${e.critEvery44} (+${e.critBonus52})<br>Equipo · ${strengthUsed(e)+(e.gear.medallion56||0)}/${e.strength} Fuerza${medallion56(e)}<br>${esc(WEAP[e.weapon][0])}${e.offhand==='none'?'':' + '+esc(off.name)}${e.ammo52?' · '+esc(THROW_ITEMS[e.ammo52].name):''}<br>${esc(ARM[e.gear.armor].name)} · Durabilidad ${e.armorDur}/${e.durCap57??((ENEMY_ARM[e.gear.armor] || ARM[e.gear.armor]).dur?(ENEMY_ARM[e.gear.armor] || ARM[e.gear.armor]).dur+Math.floor(e.agility/5):0)}`
  }

  function info57(e){if(e.kind63)return '<br>Invocación de '+esc(owner63(e)?.name||'Zahorí');if(e.stationary62)return '<br>Munición '+(e.device62?.ammo||0);
   if(e.pet57)return '<br>Familiar de '+esc(state.enemies.find(a=>a.id===e.owner57)?.name||'Zahorí');
   const text=[];if(e.rad61||e.plant61)text.push(describe61(e));
   if(e.master57){
    const detail={aruspice:e.level+' PS',arcanista:e.level+' × 1 PS',barbaro:'+'+Math.ceil(e.level/3)+' daño al equipo',evocador:'−'+e.resist57+' daño recibido · +'+Math.floor(e.level/2)+' durabilidad',conjurador:e.school57,encantador:'1 pieza por turno'};
    text.push(labels57[e.enemyClass]+' · '+(e.spent57?'Aura agotada':detail[e.enemyClass]))
   }
   if(e.weapon57)text.push('Arma encantada +'+e.weapon57);
   if(e.coat57)text.push('Armadura encantada +'+e.coat57);
   if(aura57())text.push('Aura de guerra +'+aura57());
   return text.length?'<br>'+esc(text.join(' · ')):''
  }

  function info62(e){
   const r=e.ai62;
   if(!r)return '';
   return '<br>'+esc(r.skills.map(k=>S[k][0]+(r.spent.includes(k)?' (usada)':'')).join(' · ')+(r.rank?' · '+r.talent+' '+r.rank:'')+(e.shield62?' · Escudo '+e.shield62:'')+(e.ghost62?' · Espectral':'')+(e.safe62?' · Inmune':'')+(e.sleep62?' · Hibernando':''))
  }

  function roster50(){
   const units=state.enemies.filter(e=>alive(e)&&(types50[e.archetype]||e.pet57||e.kind63||e.plant61||e.stationary62||e.skeleton62));
   return units.length?`<details><summary style="cursor:pointer;margin-top:8px">Identificar enemigos</summary>${units.map(e=>`<div class="unit50"><i style="border-color:${colors50[e.enemyClass]||colors50.conjurador}">${icon50(e)}</i><div>${esc(e.name)}<small>Casilla ${e.x+1}, ${e.y+1} · Agilidad ${e.agility??"—"}<br>PS ${e.hp}/${e.max??e.hp} · FV ${e.fv??0}/${e.maxFV??0} · Armadura ${e.armor??0}<br>Daño ${attack57(e)} · Alcance ${enemyRange(e)} · Movimiento ${enemyMove(e)} · Acciones ${e.plant61||e.stationary62?0:enemyBudget33(e)}${info57(e)}${info62(e)}${info52(e)}</small></div></div>`).join('')}</details>`:''
  }

  return roster50();
}
