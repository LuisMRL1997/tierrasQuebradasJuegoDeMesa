import { breakArmor, clampBrokenArmorResources } from './armor-break.mjs';
// Daño, maestrías pasivas y efectos posteriores al impacto enemigo.
export function createEnemyStrikes(context) {
  function critical52(e,n){
   if(!e.critEvery44||e.inhibit44||e.disarmed26||n<=0)return n;
   e.progress44=((e.progress44||0)+1)%e.critEvery44;
   if(e.progress44)return n;
   const extra=(e.critBonus52??2)+(e.precise62?2:0);
   (0,context.log)(e.name+' · crítico (+'+extra+').');return n+extra
  }

  function spent57(e){
   if(!e.master57||!['barbaro','encantador'].includes(e.enemyClass))return false;
   if(e.fv<=0)e.spent57=true;
   return !!e.spent57
  }

  function aura57(){
   return context.state.enemies.reduce((n,e)=>n+((0,context.alive)(e)&&e.master57&&e.enemyClass==='barbaro'&&!spent57(e)?Math.ceil(e.level/3):0),0)
  }

  function attack57(e,magic=false){return e.dmg+bonus61(e)+bonus62(e)+(e.stats58&&!magic?Math.floor((e.dex53||0)/2):0)+(e.weapon57||0)+aura57()}

  function flesh61(e){return e.rad61&&e.archetype==='devastador'&&e.hp*2<=e.max?e.level:0}

  function bonus61(e){
   const r=e.rad61;if(!r)return 0;
   return flesh61(e)+(r.price||0)+(r.form==='wolf'?4:r.form==='tiger'?2:0)
  }

  function bonus62(e){
   return (e.improve62||0)+(e.war62||0)+(e.adapt62||0)
  }

  function impact61(e,t,k,base,area=false){
   if(!(0,context.alive)(e)||!(0,context.alive)(t)||(0,context.immune31)(t))return;
   let guard=0;
   if(!area){
    [t,guard]=(0,context.interceptAttack)((0,context.territoryIntercept)(t),e);
    if(t.baReady){(0,context.preparedCounter)(t,e);return}
   }
   const n=Math.max(0,base+Math.floor((e.cunning||0)/(area?3:2))+(e.spell53||0)+(e.weapon57||0)+aura57()+flesh61(e)+Math.floor((e.versatility53||0)/3)-guard-(e.corrupt||0)-(0,context.calmValue)(e)-(0,context.enemyAirWeak)(e)-(e.evChill?.damage||0)-(e.acForceDebuff?.penalty||0)-(0,context.fearCut)(e));
   context.evAttackShieldOwner=t.evShield?.owner;
   let v;
   try{v=(0,context.normEnemyDamage)(e,t,n,true);(0,context.earthRetaliate)(t,v);(0,context.wildSpinesAttack)(e,t,v);(0,context.evOffense)(e,t)}finally{context.evAttackShieldOwner=null}
   (0,context.log)((0,context.name61)(k)+' · '+t.name+' pierde '+v+' PS.');
   if(!(0,context.alive)(t)||t.dodged||(0,context.immune31)(t))return;
   if(k==='bloodcorrupt')t.pain61=(t.pain61||0)+3;
   if(k==='bindVines'&&!(0,context.evAnchor)(t))t.root=Math.max(t.root||0,context.state.timeline51?.findIndex(a=>a.id===t.id)>context.state.timeline51?.findIndex(a=>a.id===e.id)?1:2);
   if(k==='tearFlesh')t.bleed61=2;
   if(k==='scratch'||k==='lash'||k==='knives61')t.pain61=(t.pain61||0)+(k==='scratch'?2:1);
   if(v&&(0,context.distance)(e,t)===1&&t.thorns)(0,context.damage)(e,Object.values(t.thorns).reduce((a,b)=>a+b,0))
  }

  function resolveHit(e,t,n,area=false,melee=false){
   if(!(0,context.alive)(e)||!(0,context.alive)(t)||(0,context.immune31)(t))return 0;
   let block=0;
   if(!area){
    [t,block]=(0,context.interceptAttack)((0,context.territoryIntercept)(t),e);
    if(t.baReady){(0,context.preparedCounter)(t,e);return 0}
   }
   const weapon=melee?e.dmg+(e.improve62||0):Math.floor((e.versatility53||0)/3);
   const value=n+weapon+Math.floor(e.cunning/(area?3:2))+(e.spell53||0)+(e.weapon57||0)+aura57()+(e.focus62||0)+(e.song62||0)+(e.adapt62||0)
   +Math.floor((e.improve62||0)*(0,context.trait62)(e,'Acero encantado')/2)+((0,context.trait62)(e,'Forzar el destino')?Math.floor(e.luck/(5-e.ai62.rank)):0)
   -block-(e.corrupt||0)-(0,context.calmValue)(e)-(0,context.enemyAirWeak)(e)-(e.evChill?.damage||0)-(e.acForceDebuff?.penalty||0)-(0,context.fearCut)(e);
   const old=context.evAttackShieldOwner;context.evAttackShieldOwner=t.evShield?.owner;
   try{
    const v=(0,context.normEnemyDamage)(e,t,Math.max(0,value),true);
    (0,context.earthRetaliate)(t,v);(0,context.wildSpinesAttack)(e,t,v);(0,context.evOffense)(e,t);
    if(melee&&v&&t.thorns)(0,context.damage)(e,Object.values(t.thorns).reduce((a,b)=>a+b,0));
    (0,context.log)(e.name+' inflige '+v+' a '+t.name+'.');return v
   }finally{context.evAttackShieldOwner=old}
  }

  function crystal62(t){
   if(!(0,context.alive)(t)||(0,context.immune31)(t))return;
   t.crystal62=(t.crystal62||0)+1;
   if(t.crystal62>=3){t.crystal62-=3;(0,context.log)('Detonación de cristales · '+(0,context.damage)(t,9)+' de daño.')}
  }

  function after62(e,t,v){
   if(v&&(0,context.alive)(t)){
   if(e.coated63||e.pet57==='hostigador')(0,context.venom63)(t,(0,context.owner63)(e)||e);
   if(e.pet57==='zahori')(0,context.burn63)(t)
   }
   delete e.war62;if(!v||!(0,context.alive)(e)||!(0,context.alive)(t))return;
   const r=e.ai62;if(!r)return;

   if((0,context.distance)(e,t)===1){

    if((0,context.trait62)(e,'Segar'))(0,context.recover61)(e,1);
    if(e.edge62&&!r.edge){t.bleed61=2;r.edge=true}
    if((e.blunt62&&!r.blunt)||((0,context.trait62)(e,'Hendidura')&&!r.cleave)){
     wear62(t);r.cleave=r.blunt=true
    }
    if((0,context.trait62)(e,'Bloqueo temporal')&&r.skills.includes('acSlow')){
     r.hits??={};const count=r.hits[t.id]=(r.hits[t.id]||0)+1;
     if(count%3===0||(r.rank===3&&!r.blocked)){
      if(r.rank>=2&&!r.blocked){t.stunned62=1;r.blocked=true}else t.debt62=1
     }
    }
   }
   if(e.archetype==='hostigador'){
    if(r.skills.includes('acEmbed'))t.embedded62=(t.embedded62||0)+1;
    if((0,context.trait62)(e,'Proyectiles de cristal')&&!r.shard){crystal62(t);r.shard=true}
   }
  }

  function wear62(p){
   if(p.armorDur>0&&!--p.armorDur){breakArmor(p);clampBrokenArmorResources(p,context.getStats)}
  }

  function hit62(e,t,n,area=false,melee=false){
   const previous=context.relicAttacker;
   context.relicAttacker=e;
   try{return resolveHit(e,t,n,area,melee)}
   finally{context.relicAttacker=previous}
  }

  return {
    critical52, spent57, aura57, attack57,
    flesh61, bonus61, bonus62, impact61,
    hit62, crystal62, after62, wear62
  };
}
