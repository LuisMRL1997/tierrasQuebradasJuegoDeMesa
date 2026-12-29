// Definiciones y textos comunes. Las capas consultan la sesión al ejecutarse.
export function createSkillDefinitionLayers(context) {
  function base(p,k) {
    const {S,WEAP,getStats}=context;
    if(k==='echo'){
      const a=S[p.echo]||S.laser;
      return ['Eco: '+a[0],'enemy',a[2],1,'Imita un ataque a potencia reducida.'];
    }
    if(k==='move')return ['Mover','empty',getStats(p).move,0,'Avanza hasta '+getStats(p).move+' casilla(s) por una ruta libre.'];
    if(k==='hit')return [p.tiger?'Zarpazo':S.hit[0],'enemy',p.tiger?1:WEAP[p.weapon][2],0,p.tiger?'Golpe cuerpo a cuerpo en forma de tigre.':S.hit[4]];
    return S[k];
  }

  function rangeAndForms(delegate) {
    return function(p,k) {
      const s=delegate(p,k);
      if(!s)return s;
      const {abilityRange,C,skillDescription}=context;
      return [
        p.wolf&&k==='hit'?'Zarpazo de licántropo':p.bear&&k==='hit'?'Zarpazo de oso':s[0],
        s[1],abilityRange(p,k),s[3],
        k==='move'&&p.radDeerMove?'Forma de ciervo: acción adicional de movimiento, hasta '+abilityRange(p,k)+' casillas.':p.cls==='aruspice'&&C.aruspice.skills.includes(k)?skillDescription(p,k):s[4]
      ];
    };
  }

  function personalDescription(delegate) {
    return function(p,k,n=(0,context.rank)(p,k)||1) {
      const v=context.CJ_ITEMS[k];
      if(v){
        const amt=v.kind==='fv'?'descanso del destinatario +'+(v.value+n-1):v.value+n-1;
        return `Entrega ${v.name.toLowerCase()} a un aliado o a ti mismo. Potencia: ${amt}. Una vez por combate; temporal. ${['conjpotion','conjwill'].includes(k)?'Sin acción al consumir.':'Consume una acción al utilizar.'}`;
      }
      return delegate(p,k,n);
    };
  }

  function personalDefinition(delegate) {
    return function(p,k) {
      if(k==='rest'){
        const {restValue,restRank,devotionRest}=context;
        return ['Descansar','self',0,0,`Recupera ${restValue(p)+(restRank(p)===2?1:0)+devotionRest(p)} FV${restRank(p)?' y '+(restValue(p)+(restRank(p)===2?1:0))+' PS':''}. Cuesta una acción.`];
      }
      if(k==='throwKnife'||k==='throwConj')return [
        k==='throwKnife'?'Lanzar cuchillo':'Lanzar cuchillo conjurado','enemy',
        (0,context.getStats)(p).move+2,0,'Consume un cuchillo y una acción.'
      ];
      return delegate(p,k);
    };
  }

  function weaponDescription(delegate) {
    return function(p,k,n=(0,context.rank)(p,k)||1) {
      let text=delegate(p,k,n);
      if(context.FIXED_WEAPON_SKILLS.has(k)||['vortex','windcut','airzone','airblast','tidal','geyser','quake','incinerate','lash','wounds','corona','bloodcorrupt','drain'].includes(k)){
        text+=' · Arma y Fuerza: +'+(0,context.skillPower)(p,k)+' (no aumenta sanación).';
      }
      return text;
    };
  }

  function rankCost(delegate) {
    return function(p,k) {
      const d=delegate(p,k);
      if(['bloodPrice','radTransfusion'].includes(k)||!d||!d[3])return d;
      // Fluidez, Magia rápida y Corriente persistente conservan el coste cero.
      const cost=['waterArmLash','headLash'].includes(k)?(0,context.rankedFVCost)(p,k):
        d[3]+Number((0,context.rank)(p,k)>=3)+Number((0,context.rank)(p,k)>=5);
      return [d[0],d[1],d[2],cost,d[4]];
    };
  }

  function ammunitionDefinition(delegate) {
    return function(p,k) {
      const {S,THROW_SKILLS,physicalFor,scavenger,gatheredAmmo,ammoRange,ammoDamage}=context;
      if(k==='collectStones'){
        const d=[...S[k]];
        if(scavenger(p))d[4]='Recoge '+gatheredAmmo(p).label+' por 1 acción.'+(!p.baScavenged?' Rebuscar concede una acción física adicional este turno.':'');
        d[4]+=(physicalFor(p,k)?' Usa 1 acción física.':' Puede usar una acción física.');
        return d;
      }
      if(k==='throwConj'||Object.hasOwn(THROW_SKILLS,k)){
        const item=THROW_SKILLS[k];
        const count=k==='throwConj'?(p.conjured?.conjknives?.length||0):(p.inventory?.[item]||0);
        const actual=k==='throwKnife'&&!count&&p.conjured?.conjknives?.length?'throwConj':k;
        return [k==='throwConj'?'Lanzar cuchillo conjurado':S[k][0],'enemy',ammoRange(p,actual),0,
          `${ammoDamage(p,actual)} daño · ${count||(actual==='throwConj'?p.conjured?.conjknives?.length||0:0)} disponibles · ${physicalFor(p,k)?'1 acción física':'1 acción'}.`];
      }
      return delegate(p,k);
    };
  }

  function ammunitionDescription(delegate) {
    return function(p,k,n=(0,context.rank)(p,k)||1) {
      if(k==='conjknives')return `Entrega un cuchillo temporal a un aliado o a ti mismo. Daño del arma principal del destinatario +${context.CJ_ITEMS.conjknives.value+n-1}; alcance movimiento +1. Una vez por combate; consume una acción al lanzar.`;
      return delegate(p,k,n);
    };
  }

  function movementBonus(delegate) {
    return function(p,k) {
      let s=delegate(p,k);
      const extra=(0,context.evRank)(p,'evLead')?1:!p.copyAlly&&!p.copyEnemy&&!p.ecoSelfActive?(0,context.echoRank)(p,'ecoSolo'):0;
      if(k==='move'&&extra){
        s=s.slice();
        s[2]+=extra;
        s[4]='Avanza hasta '+s[2]+' casillas por una ruta libre.';
      }
      return s;
    };
  }

  function basicDamageDescription(delegate) {
    return function(p,k) {
      let d=delegate(p,k);
      if(k!=='hit'||!d)return d;
      const {contactBasic,armContribution,dexBonus,general58,physicalFor,getStats}=context;
      d=d.slice();
      d[4]=(contactBasic(p)?'Cuerpo a cuerpo · arma (incluye Fuerza) +'+armContribution(p,true):'A distancia · 50 % del arma (incluye Fuerza) +'+armContribution(p,false))+
        ' · Destreza +'+dexBonus(p)+' · Versatilidad +'+general58(p)+(physicalFor(p,k)?' · 1 acción física':'')+' · Daño básico '+getStats(p).dmg+'. '+d[4];
      return d;
    };
  }

  function travelDescription(delegate) {
    return (p,k,n)=>['surf','dig','emerge'].includes(k)?context.S[k][4]:delegate(p,k,n);
  }

  const scalingSkills=new Set('heal rejuvenate seed acTransfusion gold viridian laser strike bomb rage echo echoWave blood deform drain lash wounds vine bindVines tearFlesh scratch spiral expiation penance immolate waterlash stonehit fireball combustion arrival geyser hydraulic eartharmor crush stomp venomslash intoxicate poisonblade corrosive neurotoxin frostshot glacialbolt shockstrike voltcharge sparkbolt protoray purge inhibition curse chaosblast corruption arachbomb evcrystal evlance evchill evmist evshock evimpact evguard evrupture evtear acDis acVoid acDrain acVolley acExtract acEmbed acPush acGravity acSwap acCollapse acHug acTouch acOmni acPhotonGeyser acStrangle acDrainForce acDrainWill acAbyssDevour acDrainSoul acSingularCut acGravityPull imitate echoCast charge pummel headhunter baShock baClamor separate knockdown lowKick focusShot heavyShot baExecute sniper disarm pulse enIntense enCharged enHarpoon enContact'.split(' '));

  const healingSkills=new Set(['heal','rejuvenate','spiral','penance','seed','flower','lily','corona','acTransfusion']);

  // La ficha de aprendizaje y los botones de combate comparten clasificación.
  function describeScaling(p,k,text) {
    if(!text||(!scalingSkills.has(k)&&!context.areas58.has(k)))return text;
    const area=(0,context.isArea58)(p,k);
    return text.replace(/\+ (?:arma y )?Astucia\b/g,m=>m.replace('Astucia','bono de Astucia'))+' · '+(area?'Área':'Individual')+
      ' · Astucia +'+Math.floor((0,context.effectiveAttr)(p,3)/(area?3:2))+' · Versatilidad +'+(0,context.general58)(p)+
      (p?.cls==='aruspice'||healingSkills.has(k)?' · Poder de habilidad +'+(0,context.skill58)(p,k):'');
  }

  function scalingDescription(delegate) {
    return (p,k,...args)=>describeScaling(p,k,delegate(p,k,...args));
  }

  function scalingDefinition(delegate) {
    return function(p,k,...args) {
      const d=delegate(p,k,...args);
      if(!d||d[4]?.includes(' · Versatilidad +'))return d;
      const r=d.slice();
      r[4]=describeScaling(p,k,r[4]);
      return r;
    };
  }

  function movementRestriction(delegate) {
    return function(p,k,...args) {
      const s=delegate(p,k,...args);
      if(k!=='move'||!s||!context.state?.enemies||!p?.cls)return s;
      const v=s.slice();
      v[2]=Math.max(0,Math.floor((v[2]-(p.daze62||0))/((0,context.zone62)(p)?2:1)));
      return v;
    };
  }

  return {base,rangeAndForms,personalDescription,personalDefinition,weaponDescription,rankCost,
    ammunitionDefinition,ammunitionDescription,movementBonus,basicDamageDescription,travelDescription,
    scalingDescription,scalingDefinition,movementRestriction};
}
