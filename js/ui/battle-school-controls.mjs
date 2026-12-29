// Controles de combate extraídos del render histórico; el contexto consulta el motor vigente.

export function familiar(previous, context) {
  return function(){
    previous();
    if(context.mode!=='battle')return;
    const p=(0,context.current)(),f=(0,context.familiarOf)(p),right=(0,context.$)('.right');
    if(f){
      const b=context.document.createElement('section');
      b.className='panel';
      b.innerHTML=`<div class="eyebrow">Familiar · ${f.icon} ${f.name}</div><small>${f.hp}/${f.max} PS · ${f.move} movimiento · ${f.dmg} daño · alcance ${f.range}${f.armor?' · armadura '+f.armor:''}</small><small>${context.CJ_FAMILIAR_PASSIVE[f.element]||''}</small><button class="skill" id="famMoveBtn" ${(0,context.canUseSkill)(p,'famMove')?'':'disabled'}>Mover familiar</button><button class="skill" id="famHitBtn" ${(0,context.canUseSkill)(p,'famHit')?'':'disabled'}>Atacar con familiar</button><small>${f.acted?'Ataque realizado: turno del familiar terminado.':f.moved?'Movimiento realizado; todavía puede atacar.':'Puede moverse y después atacar.'}</small>`;
      right.insertBefore(b,right.lastElementChild);
      (0,context.$)('#famMoveBtn').onclick=()=>{
        context.selected='famMove';
        (0,context.render)()
      };
      (0,context.$)('#famHitBtn').onclick=()=>{
        context.selected='famHit';
        (0,context.render)()
      };
      if(['famMove','famHit'].includes(context.selected))(0,context.$)('#app .status small').textContent=(0,context.skillDef)(p,context.selected)[0]+' · Elige una casilla resaltada.'
    }
    const entries=Object.entries(p.conjured||{}).filter(([k,a])=>k!=="conjknives"&&context.CJ_ITEMS[k]&&a.length);
    if(entries.length){
      let b=context.document.createElement('section');
      b.className='panel';
      b.innerHTML='<div class="eyebrow">Creaciones temporales · mochila personal</div>'+entries.map(([k,a])=>`<div class="itemrow"><span>${context.CJ_ITEMS[k].name} ×${a.length} · ${context.CJ_ITEMS[k].kind==='fv'?(0,context.restValue)(p)+a[0]+1+' FV':a[0]}</span><button data-conjuse="${k}" ${(0,context.itemAllowed)(p,k,true)?'':'disabled'}>Usar</button></div>`).join('');
      right.insertBefore(b,right.lastElementChild);
      b.querySelectorAll('[data-conjuse]').forEach(e=>e.onclick=()=>(0,context.useConjItem)(e.dataset.conjuse))
    }
  };
}

export function fire(previous, context) {
  return function(){
    previous();
    if(context.mode!=='battle')return;
    context.combatMarkers.markBurns({document:context.document,state:context.state,alive:context.alive,pendingBurn:context.pendingBurn});
    let p=(0,context.current)();
    if((0,context.quickFree)(p,'arrival')&&(0,context.rank)(p,'arrival')){
      let b=context.document.querySelector('[data-skill="arrival"] strong');
      if(b)b.textContent+=' · 0 acciones'+((0,context.fireRank)(p,'quickFire')===2?' · 0 FV':'')
    }
  };
}

export function air(previous, context) {
  return function(){
    if(context.state?.phase==='battle'){
      const p=(0,context.current)();
      if(p?.windPending){
        if(context.state.enemies.some(e=>(0,context.alive)(e)&&(0,context.distance)(p,e)<=(0,context.abilityRange)(p,'windcut')))context.selected='windcopy';else{
          p.windPending=false;
          context.selected='move';
          (0,context.save)()
        }
      }
    }
    previous();
    if(context.mode!=='battle')return;
    const p=(0,context.current)();
    context.combatMarkers.markAir({document:context.document,state:context.state,alive:context.alive});
    if(p.windPending){
      (0,context.$)('#app .status small').textContent='Corriente repetida: elige el objetivo de tu segundo Corte de viento gratuito.';
      (0,context.$)('#end').disabled=true;
      context.document.querySelectorAll('[data-skill],#famMoveBtn,#famHitBtn,[data-conjuse],[data-item]').forEach(b=>b.disabled=true)
    }
    if((0,context.airZone)(p)){
      const z=(0,context.airZone)(p);
      const b=context.document.createElement('small');
      b.textContent=`Vórtice: distancia ${(0,context.distance)(p,z)}/${(0,context.airLimit)(p,z.rank)} · contorno azul`;
      (0,context.$)('.center .status').appendChild(b)
    }
  };
}

export function water(previous, context) {
  return function(){
    if(context.state?.phase==='battle'){
      const p=(0,context.current)();
      if(['headHit','headLash','waterArmHit','waterArmLash'].includes(context.selected)&&!(0,context.canUseSkill)(p,context.selected))context.selected='move'
    }
    previous();
    if(context.mode!=='battle')return;
    let p=(0,context.current)(),right=(0,context.$)('.right');
    context.combatMarkers.markGeysers({document:context.document,state:context.state});
    if(p.cls!=='conjurador'||!(0,context.hasTalent)(p,'water'))return;
    let h=(0,context.headsOf)(p),b=context.document.createElement('section');
    b.className='panel';
    let buttons='';
    if((0,context.waterRank)(p,'waterArm'))buttons+=`<small>Acción de brazo: ${p.waterArmUsed?'gastada':'disponible'}</small><button class="skill" data-water-action="waterArmHit" ${(0,context.canUseSkill)(p,'waterArmHit')?'':'disabled'}>Brazo · ataque básico</button><button class="skill" data-water-action="waterArmLash" ${(0,context.canUseSkill)(p,'waterArmLash')?'':'disabled'}>Brazo · Latigazo acuático · ${(0,context.skillDef)(p,'waterArmLash')[3]} FV</button>`;
    if(h.length)buttons+=`<div class="eyebrow">Cabezas de hidra · ${h.length}/${1+(0,context.waterRank)(p,'waterProlif')}</div><small>Ataque compartido: ${p.headActed?'gastado':'disponible'}</small>`+h.map(f=>`<div class="itemrow"><span>${f.icon} (${f.x+1}, ${f.y+1}) · ${f.hp}/${f.max} PS · vínculo ${(0,context.distance)(p,f)}/${(0,context.headLimit)(p)}</span><button data-head="${f.id}" ${p.windPending?'disabled':''}>${(0,context.chosenHead)(p)===f?'Elegida':'Elegir'}</button></div>`).join('')+`<button class="skill" data-water-action="headHit" ${(0,context.canUseSkill)(p,'headHit')?'':'disabled'}>Cabeza · atacar · alcance ${(0,context.headRange)(p)}</button><button class="skill" data-water-action="headLash" ${(0,context.canUseSkill)(p,'headLash')?'':'disabled'}>Cabeza · Latigazo · ${(0,context.rankedFVCost)(p,'waterlash')} FV</button>`;
    if(buttons){
      b.innerHTML='<div class="eyebrow">Agua · acciones independientes</div>'+buttons;
      right.insertBefore(b,right.lastElementChild);
      b.querySelectorAll('[data-water-action]').forEach(e=>e.onclick=()=>{
        context.selected=e.dataset.waterAction;
        (0,context.render)()
      });
      b.querySelectorAll('[data-head]').forEach(e=>e.onclick=()=>{
        p.headChosen=e.dataset.head;
        (0,context.render)()
      });
      if(['headHit','headLash','waterArmHit','waterArmLash'].includes(context.selected))(0,context.$)('#app .status small').textContent=(0,context.skillDef)(p,context.selected)[0]+' · Elige una casilla resaltada.'
    }
  };
}

export function earth(previous, context) {
  return function(){
    previous();
    if(context.mode!=='battle')return;
    let p=(0,context.current)();
    if(!(0,context.earthRank)(p,'earthSkin')&&!(0,context.hasTalent)(p,'earth'))return;
    (0,context.renderEarthStatus)(p,{$:context.$,document:context.document,earthBear:context.earthBear,earthGuard:context.earthGuard,earthBearReduction:context.earthBearReduction,earthRank:context.earthRank})
  };
}

export function automaticTurn(previous, context) {
  let timer = null;
  return function(){
    if(timer!==null){
      (0,context.clearTimeout)(timer);
      timer=null;
    }
    previous();
    if(context.mode!=='battle'||context.state?.phase!=='battle')return;
    let p=(0,context.current)(),btn=(0,context.$)('#end');
    if(!p||!btn)return;
 const toggle=context.document.createElement('label');
    toggle.style.cssText='display:flex;gap:8px;align-items:center;margin-top:8px;font-size:12px';
    toggle.innerHTML=`<input type="checkbox" id="autoTurn" ${context.state.autoTurn?'checked':''} style="width:auto;margin:0"> Finalizar turno automáticamente`;
    btn.parentElement.parentElement.insertBefore(toggle,btn.parentElement.nextSibling);
    (0,context.$)('#autoTurn').onchange=e=>{
      context.state.autoTurn=e.target.checked;
      (0,context.save)();
      (0,context.render)()
    };
 if(p.windPending)return;
 if(!(0,context.alive)(p)||p.actions<=0){
      if((0,context.pendingReserved)(p)){
        (0,context.$)('#app .status small').textContent='Sin acciones normales. Tienes acciones adicionales disponibles, úsalas o termina el turno.';
        return;
      }
      if(context.state.autoTurn||p.evFrozenTurn){
        (0,context.$)('#app .status small').textContent=p.evFrozenTurn?'Entumecimiento · turno sin acciones, avanzando…':'Turno agotado · avanzando automáticamente…';
        const g=context.state,round=context.state.round,id=p.id;
        timer=(0,context.setTimeout)(()=>{
          timer=null;
          if(!context.desktop?.busy()&&context.state===g&&context.mode==='battle'&&context.state.phase==='battle'&&(context.state.autoTurn||(0,context.current)()?.evFrozenTurn)&&context.state.round===round&&(0,context.current)()?.id===id&&!(0,context.current)().windPending&&(!(0,context.alive)((0,context.current)())||(0,context.current)().actions<=0)&&!(0,context.pendingReserved)((0,context.current)())){
            if(context.desktop)context.desktop.battle.run(context.state,(0,context.current)(),'Fin de turno',context.endTurn,context.render);else (0,context.endTurn)()
          }
        },180);
      }
    }
};
}

export function wild(previous, context) {
  return function(){
    previous();
    if(context.mode!=='battle'||context.state?.phase!=='battle')return;
    let p=(0,context.current)();
    for(const b of context.document.querySelectorAll('[data-skill]')){
      let k=b.dataset.skill;
      if(context.WILD_BLADES.includes(k)||context.FROST_AMMO_SKILLS?.includes(k)||(k==='conjknives'&&(0,context.wildRank)(p,'wildSupply')===2)){
        b.onclick=()=>{
          context.wildChoice=null;
          context.wildSupplyChoice=null;
          context.selected=k;
          (0,context.render)()
        };
      }
    }
    let panel=context.document.createElement('section'),content='';
    panel.className='panel';
    if(context.WILD_BLADES.includes(context.selected)){
      content='<div class="eyebrow">Salvaje · elige la munición</div><small>Elige primero el proyectil y después el enemigo. Las piedras no se pueden impregnar.</small>'+(0,context.wildAmmoOptions)(p).map(k=>`<button class="skill ${context.wildChoice===k?'selected':''}" data-wild-ammo="${k}"><strong>${(0,context.wildAmmoName)(k)} · ×${(0,context.wildAmmoCount)(p,k)}</strong><small>${(0,context.wildBladePreview)(p,context.selected,k)} daño directo base · alcance ${(0,context.ammoRange)(p,k)}</small></button>`).join('');
      if(!(0,context.wildSelected)(p))(0,context.$)('#app .status small').textContent='Elige la munición antes de seleccionar un objetivo.';
    }else if(context.selected==='conjknives'&&(0,context.wildRank)(p,'wildSupply')===2){
      content='<div class="eyebrow">Provisión salvaje · elige qué crear</div>'+['knife','shuriken'].map(k=>`<button class="skill ${context.wildSupplyChoice===k?'selected':''}" data-wild-supply="${k}">${k==='knife'?'4 cuchillos conjurados':'2 shurikens'}</button>`).join('');
      if(!context.wildSupplyChoice)(0,context.$)('#app .status small').textContent='Elige la munición que quieres entregar.';
    }
    if(content){
      panel.innerHTML=content;
      let right=(0,context.$)('.right');
      right.insertBefore(panel,right.firstElementChild);
      panel.querySelectorAll('[data-wild-ammo]').forEach(b=>b.onclick=()=>{
        context.wildChoice=b.dataset.wildAmmo;
        (0,context.render)()
      });
      panel.querySelectorAll('[data-wild-supply]').forEach(b=>b.onclick=()=>{
        context.wildSupplyChoice=b.dataset.wildSupply;
        (0,context.render)()
      });
    }
    context.combatMarkers.markWild({document:context.document,state:context.state,alive:context.alive,wildPoisonTotal:context.wildPoisonTotal,wildNeuroTotal:context.wildNeuroTotal});
    context.combatMarkers.markFrost?.({document:context.document,state:context.state,alive:context.alive});
    if(context.FROST_AMMO_SKILLS?.includes(context.selected)){
      const fp=context.document.createElement('section');
      fp.className='panel';
      fp.innerHTML='<div class="eyebrow">Frío · elige la munición arrojadiza</div><small>Admite piedras, cuchillos y demás proyectiles.</small>'+(0,context.frostAmmoOptions)(p).map(k=>`<button class="skill ${context.wildChoice===k?'selected':''}" data-frost-ammo="${k}"><strong>${(0,context.wildAmmoName)(k)} · ×${(0,context.frostAmmoCount)(p,k)}</strong><small>${(0,context.frostShotPreview)(p,context.selected,k)} daño antes de protección · alcance ${(0,context.ammoRange)(p,k)}</small></button>`).join('');
      const right=(0,context.$)('.right');
      right.insertBefore(fp,right.firstElementChild);
      fp.querySelectorAll('[data-frost-ammo]').forEach(b=>b.onclick=()=>{
        context.wildChoice=b.dataset.frostAmmo;
        (0,context.render)();
      });
      if(!(0,context.frostSelected)(p))(0,context.$)('#app .status small').textContent='Elige la munición arrojadiza antes de seleccionar un objetivo.';
    }
    if(context.selected==='icecone'&&context.frostConeEnemies){
      const tiles=[...context.document.querySelectorAll('[data-x]')];
      for(const tile of tiles){
        const tx=+tile.dataset.x,ty=+tile.dataset.y;
        if(!(0,context.valid)(p,'icecone',tx,ty))continue;
        const list=(0,context.frostConeEnemies)(p,tx,ty);
        tile.title='Cono de hielo · '+list.map(e=>e.name).join(', ');
        tile.onmouseenter=()=>{for(const t of tiles)if(list.includes((0,context.at)(+t.dataset.x,+t.dataset.y)))t.style.outline='3px solid #6ec6f5'};
        tile.onmouseleave=()=>{for(const t of tiles)t.style.outline=''};
      }
    }
    if(p?.frostBow||p?.electricOvercharge){
      const status=context.document.createElement('section');
      status.className='panel';
      status.innerHTML='<div class="eyebrow">Barión activo</div>'+[
        p.frostBow?'<small>Arco de hielo activo (+1 daño y +1 alcance arrojadizo)</small>':'',
        p.electricOvercharge?'<small>Sobrecarga lista (+1 objetivo en tu próximo Choque eléctrico)</small>':''
      ].filter(Boolean).join('');
      (0,context.$)('.right').insertBefore(status,(0,context.$)('.right').lastElementChild);
    }
    let spiders=context.state.fam.filter(f=>f.spider&&f.owner===p.id&&(0,context.alive)(f));
    if(spiders.length){
      let b=context.document.createElement('section');
      b.className='panel';
      b.innerHTML=`<div class="eyebrow">Salvaje · Arañas temporales ×${spiders.length}</div><small>1 PS y 1 daño cada una. Actúan automáticamente al terminar el turno; desaparecen al comenzar el siguiente. Sin coste de mantenimiento.</small>`;
      (0,context.$)('.right').insertBefore(b,(0,context.$)('.right').lastElementChild);
    }
  };
}

export function normality(previous, context) {
  return function(){
    previous();
    if(context.mode!=='battle'||context.state?.phase!=='battle')return;
    let p=(0,context.current)(),right=(0,context.$)('.right');
    if(!p||!right)return;
    context.combatMarkers.markNormality({document:context.document,state:context.state,alive:context.alive,normFV:context.normFV,normMax:context.normMax});
    for(const b of context.document.querySelectorAll('[data-skill]'))if(b.dataset.skill!=='purge'){
      let old=b.onclick;
      b.onclick=(ev)=>{
        context.normChoice=null;
        context.normTarget=null;
        return old?.call(b,ev)
      }
    }
    if(context.selected==='purge'&&context.normTarget){
      let t=(0,context.allUnits)().find(a=>a.id===context.normTarget);
      if(t){
        let box=context.document.createElement('section');
        box.className='panel';
        let opts=(0,context.normEffectOptions)(t,!(0,context.normEnemy)(t));
        box.innerHTML=`<div class="eyebrow">Purgar · elige hasta ${1+(0,context.normRank)(p,'normPurify')} efectos</div>`+opts.map((a,i)=>`<label class="itemrow"><span>${(0,context.esc)(a.label)}</span><input type="checkbox" data-normal-effect="${i}" ${context.normChoice?.includes(a.k)?'checked':''}></label>`).join('')+'<button id="normalConfirm">Confirmar Purgar</button> <button id="normalCancel">Cancelar</button>';
        right.prepend(box);
        box.querySelectorAll('[data-normal-effect]').forEach(b=>b.onchange=()=>{
          let k=opts[+b.dataset.normalEffect].k;
          context.normChoice=context.normChoice||[];
          if(b.checked&&context.normChoice.length<1+(0,context.normRank)(p,'normPurify'))context.normChoice.push(k);else if(!b.checked)context.normChoice=context.normChoice.filter(a=>a!==k);else b.checked=false;
          (0,context.$)('#normalConfirm').disabled=!context.normChoice.length;
        });
        (0,context.$)('#normalConfirm').disabled=!context.normChoice?.length;
        (0,context.$)('#normalConfirm').onclick=()=>(0,context.act)(t.x,t.y);
        (0,context.$)('#normalCancel').onclick=()=>{
          context.normTarget=null;
          context.normChoice=null;
          (0,context.render)()
        };
      }
    }
    let f=(0,context.familiarOf)(p);
    if(f?.element==='normality'&&(0,context.normRank)(p,'normBite')&&!p.normBiteUsed){
      let b=context.document.createElement('button');
      b.className='skill';
      b.textContent=p.normBiteReady?'Mordedura anuladora preparada · cancelar':'Preparar Mordedura anuladora';
      b.onclick=()=>{
        p.normBiteReady=!p.normBiteReady;
        (0,context.save)();
        (0,context.render)()
      };
      right.prepend(b);
    }
  };
}

export function distortion(previous, context) {
  return function(){
    previous();
    if(context.mode!=='battle'||context.state?.phase!=='battle')return;
    let p=(0,context.current)(),right=(0,context.$)('.right');
    if(!p||!right)return;
    context.combatMarkers.markDistortion({document:context.document,allUnits:context.allUnits,distCount:context.distCount});
    (0,context.renderDistortionStatus)(p,{document:context.document,right,distExtra:context.distExtra,esc:context.esc})
  };
}

export function storm(previous, context) {
  return function(){
    previous();
    if(context.mode!=='battle'||context.state?.phase!=='battle')return;
    let p=(0,context.current)(),right=(0,context.$)('.right');
    if(!p||p.cls!=='conjurador'||!right)return;
    let f=(0,context.stormSelectedPet)(p),pets=(0,context.stormPets)(p);
    if(f){
      let old=(0,context.$)('#famMoveBtn')?.parentElement;
      if(old)old.remove();
      let b=context.document.createElement('section');
      b.className='panel';
      b.innerHTML=`<div class="eyebrow">Familiares · ${(0,context.stormMain)(p).length}/${1+(0,context.stormRank)(p,'multiBond')}${(0,context.stormDragon)(p)?' + dragón':''}</div>`+pets.map(a=>`<button class="skill ${a===f?'selected':''}" data-storm-pet="${a.id}"><strong>${a.icon} ${(0,context.esc)(a.name)} · ${(0,context.petRemaining)(p,a)}/${(0,context.petActions)(p,a)} ataques</strong><small>${a.hp}/${a.max} PS · ${a.dmg} daño · alcance ${a.range}</small></button>`).join('')+`<small>${f.dragon?(0,context.petElements)(f).map(e=>context.CJ_FAMILIAR_PASSIVE[e]).join(' '):context.CJ_FAMILIAR_PASSIVE[f.element]}</small><button class="skill" data-storm-action="famMove" ${(0,context.canUseSkill)(p,'famMove')?'':'disabled'}>Mover criatura</button><button class="skill" data-storm-action="famHit" ${(0,context.canUseSkill)(p,'famHit')?'':'disabled'}>Atacar con criatura (${(0,context.petRemaining)(p,f)})</button>${f.dragon&&(0,context.stormRank)(p,'stormBreath')?`<button class="skill" data-storm-action="dragonbreath" ${(0,context.canUseSkill)(p,'dragonbreath')?'':'disabled'}>Aliento de tempestad · ${(0,context.stormBreathCost)(p)} FV · ${(0,context.stormRank)(p,'stormBreath')-(p.dragonBreaths||0)} usos</button>`:''}`;
      right.prepend(b);
      b.querySelectorAll('[data-storm-pet]').forEach(a=>a.onclick=()=>{
        p.familiarChosen=a.dataset.stormPet;
        context.selected='move';
        context.wildChoice=null;
        (0,context.render)()
      });
      b.querySelectorAll('[data-storm-action]').forEach(a=>a.onclick=()=>{
        context.selected=a.dataset.stormAction;
        context.wildChoice=null;
        (0,context.render)()
      });
    }
 if(f?.dragon&&(0,context.petHas)(f,'normality')&&(0,context.stormRank)(p,'stormInheritance')&&(0,context.normRank)(p,'normBite')&&!p.normBiteUsed){
      let b=context.document.createElement('button');
      b.className='skill';
      b.textContent=p.normBiteReady?'Mordedura anuladora preparada · cancelar':'Preparar Mordedura anuladora del dragón';
      b.onclick=()=>{
        p.normBiteReady=!p.normBiteReady;
        (0,context.save)();
        (0,context.render)()
      };
      right.prepend(b);
    }
 if((0,context.specs)(p).length>=2){
      let b=context.document.createElement('section');
      b.className='panel';
      b.innerHTML=`<div class="eyebrow">Confluencia elemental</div><small>${(0,context.specs)(p).map(e=>context.CJ_SPEC[e].name).join(' + ')} · ${Math.max(0,1+(0,context.stormRank)(p,'stormFlow')-(p.talTurn?.stormCombos||0))} combinaciones restantes este turno.</small>`;
      right.prepend(b);
    }
 if((0,context.stormAmmoNeeded)(p,context.selected)&&!context.FROST_AMMO_SKILLS?.includes(context.selected)){
      let b=context.document.createElement('section');
      b.className='panel';
      b.innerHTML='<div class="eyebrow">Confluencia · munición arrojadiza (Frío)</div><small>Elige el proyectil; después, el objetivo.</small>'+(0,context.frostAmmoOptions)(p).map(k=>`<button class="skill ${context.wildChoice===k?'selected':''}" data-storm-ammo="${k}">${(0,context.wildAmmoName)(k)} ×${(0,context.frostAmmoCount)(p,k)} · ${(0,context.ammoDamage)(p,k)} daño arrojadizo</button>`).join('');
      right.prepend(b);
      b.querySelectorAll('[data-storm-ammo]').forEach(a=>a.onclick=()=>{
        context.wildChoice=a.dataset.stormAmmo;
        (0,context.render)()
      });
      if(!(0,context.stormAmmo)(p))(0,context.$)('#app .status small').textContent='Elige la munición de Frío antes de seleccionar un objetivo.';
    }
 for(const b of context.document.querySelectorAll('[data-skill]')){
      let old=b.onclick;
      b.onclick=ev=>{
        context.wildChoice=null;
        return old?.call(b,ev)
      }
    }
};
}

export function ether(previous, context) {
  return function(){
    previous();
    if(context.mode!=='battle'||context.state?.phase!=='battle')return;
    let p=(0,context.current)(),right=(0,context.$)('.right');
    if(!p||!right)return;
    context.combatMarkers.markEther({document:context.document,state:context.state,p,selected:context.selected,at:context.at,alive:context.alive,evCorpse:context.evCorpse,evImmobile:context.evImmobile,vineBound:context.vineBound});
 if(p.cls==='evocador'){
      let b=context.document.createElement('section');
      b.className='panel';
      let sk=(0,context.evSkeletons)(p);
      b.innerHTML='<div class="eyebrow">Éter · protección y espíritus</div><small>'+sk.length+' esqueleto(s) · requieren '+sk.length+' FV disponible al próximo turno. '+(sk.length>p.fv+(0,context.getStats)(p).regen?'⚠ Riesgo de perder invocaciones.':'')+'</small>';
      right.prepend(b);
      if(context.selected==='evwall'){
        let s=context.document.createElement('section');
        s.className='panel';
        s.innerHTML='<div class="eyebrow">Orientación del muro</div><button id="evH">Horizontal</button> <button id="evV">Vertical</button><small>Elige la casilla central de tres casillas libres.</small>';
        right.prepend(s);
        (0,context.$)('#evH').disabled=context.evWallAxis==='h';
        (0,context.$)('#evV').disabled=context.evWallAxis==='v';
        (0,context.$)('#evH').onclick=()=>{
          context.evWallAxis='h';
          (0,context.render)()
        };
        (0,context.$)('#evV').onclick=()=>{
          context.evWallAxis='v';
          (0,context.render)()
        };
      }
    }
 for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&e.evPossess)){
      let b=context.document.createElement('section');
      b.className='panel';
      b.innerHTML=`<div class="eyebrow">Posesión · ${(0,context.esc)(e.name)}</div><label>Objetivo<select data-ev-pos>${context.state.enemies.filter(t=>(0,context.alive)(t)&&t!==e).map(t=>`<option value="${(0,context.esc)(t.id)}" ${e.evPossess.target===t.id?'selected':''}>${(0,context.esc)(t.name)}</option>`).join('')}</select></label><label>Desplazamiento<select data-ev-dest><option value="auto">Acercarse automáticamente</option><option value="stay">No moverse</option>${(e.root||(0,context.evImmobile)(e)?[]:(0,context.reachable)(e,(0,context.enemyMove)(e))).map(c=>`<option value="${c.x},${c.y}">Casilla ${c.x+1}, ${c.y+1}</option>`).join('')}</select></label><label><input type="checkbox" data-ev-mag ${e.evPossess.magic?'checked':''}> Intentar ataque mágico (si disponible)</label><button data-ev-confirm ${e.evPossess.ready?'disabled':''}>${e.evPossess.ready?'Órdenes confirmadas':'Confirmar órdenes'}</button><small>Se ejecutarán en su turno enemigo; si la casilla se ocupa, no se mueve.</small>`;
      right.prepend(b);
      let sel=b.querySelector('[data-ev-pos]');
      if(!e.evPossess.target)e.evPossess.target=sel.value;
      sel.onchange=()=>{
        e.evPossess.target=sel.value;
        (0,context.save)()
      };
      b.querySelector('[data-ev-mag]').onchange=ev=>{
        e.evPossess.magic=ev.target.checked;
        (0,context.save)()
      };
      let dest=b.querySelector('[data-ev-dest]');
      dest.value=e.evPossess.destination||'auto';
      dest.onchange=()=>{
        e.evPossess.destination=dest.value;
        (0,context.save)()
      };
      b.querySelector('[data-ev-confirm]').onclick=()=>{
        e.evPossess.ready=true;
        (0,context.save)();
        (0,context.render)()
      };
      if(p.actions<=0&&e.evPossess.owner===p.id&&!e.evPossess.ready)(0,context.$)('#app .status small').textContent='Confirma las órdenes de Posesión o termina el turno.';
    }
};
}

export function arcane(previous, context) {
  return function(){
    previous();
    if(context.mode!=='battle'||context.state?.phase!=='battle')return;
    let p=(0,context.current)(),right=(0,context.$)('.right');
    if(p.cls!=='arcanista'||!right)return;
    for(let k of ['acGather','acTeleport','acVamp']){
      let b=context.document.querySelector(`[data-skill="${k}"]`);
      if(b&&(0,context.canUseSkill)(p,k))b.disabled=false
    }
    context.combatMarkers.markArcane({document:context.document,state:context.state,p,alive:context.alive,acNum:context.acNum});
    let b=context.document.createElement('section');
    b.className='panel';
    b.innerHTML='<div class="eyebrow">Arcano · espacio y proyectiles</div><small>Recorrido este turno: '+(p.acTravel||0)+' · Suerte: '+(0,context.effectiveAttr)(p,7)+'</small>';
    if(context.selected==='acVolley')b.innerHTML+='<label>Munición<select id="acAmmo">'+context.AC_AMMO.map(k=>`<option value="${k}" ${k===context.acAmmo?'selected':''}>${(0,context.wildAmmoName)(k)} (${(0,context.wildAmmoCount)(p,k)})</option>`).join('')+'</select></label>';
    if(context.selected==='acTeleport')b.innerHTML+='<label>Teletransportar a<select id="acAlly">'+context.state.party.filter(a=>(0,context.alive)(a)&&(0,context.distance)(p,a)<=(0,context.acVisionRange)(p,(0,context.acRawMove)(p)+(0,context.acR)(p,'acSky')+(0,context.acN)(p,'acTeleport'))).map(a=>`<option value="${a.id}" ${a===(0,context.acTarget)(p)?'selected':''}>${(0,context.esc)(a.name)}</option>`).join('')+'</select></label>';
    if(context.selected==='acCollision')b.innerHTML+='<label>Dirección<select id="acDir">'+[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]].map((d,i)=>`<option value="${d}" ${String(d)===String(context.acDirection)?'selected':''}>${['↖','↑','↗','←','→','↙','↓','↘'][i]}</option>`).join('')+'</select></label>';
    if(context.acOmni)b.innerHTML+=`<small>Omnicorte: ${context.acOmni.left} cortes restantes.</small><button id="acContinue">Elegir siguiente objetivo</button><button id="acStop">Finalizar Omnicorte</button>`;
    if((0,context.acCopies)(p).some(f=>f.acUbi)&&!p.acUsed?.ubiSwap)b.innerHTML+='<button id="acUSwap">Intercambiar con reflejo</button>';
    right.prepend(b);
    if((0,context.$)('#acAmmo'))(0,context.$)('#acAmmo').onchange=e=>{
      context.acAmmo=e.target.value;
      (0,context.render)()
    };
    if((0,context.$)('#acAlly'))(0,context.$)('#acAlly').onchange=e=>{
      context.acAlly=e.target.value;
      (0,context.render)()
    };
    if((0,context.$)('#acDir'))(0,context.$)('#acDir').onchange=e=>{
      context.acDirection=e.target.value.split(',').map(Number);
      (0,context.render)()
    };
    if((0,context.$)('#acContinue'))(0,context.$)('#acContinue').onclick=()=>{
      context.selected='acOmniNext';
      (0,context.render)()
    };
    if((0,context.$)('#acStop'))(0,context.$)('#acStop').onclick=()=>{
      context.acOmni=null;
      context.selected='move';
      (0,context.render)()
    };
    if((0,context.$)('#acUSwap'))(0,context.$)('#acUSwap').onclick=()=>{
      context.selected='acUbiSwap';
      (0,context.render)()
    };
  };
}

export function arcaneMastery(previous, context) {
  return function(){
    let p=context.state?.phase==='battle'?(0,context.current)():null;
    if((0,context.acStarReady)(p))context.selected='acStar';else if(context.selected==='acStar')context.selected='move';
    previous();
    if(context.mode!=='battle'||context.state?.phase!=='battle'||p?.cls!=='arcanista')return;
    let right=(0,context.$)('.right');
    if(!right)return;
    (0,context.renderArcaneStatus)(p,{$:context.$,document:context.document,right,acStarCount:context.acStarCount,acStarRange:context.acStarRange,acFade:context.acFade,acStarReady:context.acStarReady,acBlind:context.acBlind,discard:()=>{
      p.acStars=0;
      context.selected='move';
      (0,context.save)();
      (0,context.render)()
    }})
  };
}

export function echo(previous, context) {
  return function(){
    (0,context.ecoRestore)();
    (0,context.resolveResonance)();
    (0,context.checkLinks)();
    previous();
    if(context.state?.phase!=='battle'||context.mode!=='battle')return;
 let p=(0,context.current)();
    if(p?.cls!=='mistico')return;
 (0,context.renderEchoStatus)(p,{document:context.document,ecoSource:context.ecoSource,C:context.C,effectiveAttr:context.effectiveAttr,wisdomFree:context.wisdomFree,ecoRanks:context.ecoRanks,S:context.S,hasTalent:context.hasTalent});
};
}
