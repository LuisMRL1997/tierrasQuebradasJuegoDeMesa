// Controles de combate extraídos del render histórico; el contexto consulta el motor vigente.

export function burrow(previous, context) {
  return function(){
 const b=context.state?.phase==='battle'&&(0,context.current)()?.burrow;
 if(b)context.selected='emerge';
 previous();
 if(b&&context.state.phase==='battle'){
  context.document.querySelectorAll('.right button:not([data-x]),[data-skill],#endTurn,#end').forEach(el=>el.disabled=true);
  (0,context.$)('.right')?.insertAdjacentHTML('afterbegin','<div class="card"><strong>Emerger</strong> · Elige una casilla iluminada a un máximo de '+b.radius+' casillas del origen ('+(b.x+1)+', '+(b.y+1)+'). Conservas tus acciones.</div>')
 }
};
}

export function barbarianAmmo(previous, context) {
  return function(){
 previous();
    if(context.state?.phase!=='battle'||context.mode!=='battle'||!['headhunter','maneuver','separate'].includes(context.selected))return;
 const p=(0,context.current)(),b=context.document.querySelector('[data-skill="'+context.selected+'"]');
    if(!b)return;
 if(context.selected==='separate'){
  context.combatOverlays.markSeparation({document:context.document,p,selected:context.selected,enemies:context.state.enemies,valid:context.valid,separationLanding:context.separationLanding});
  b.insertAdjacentHTML('afterend','<small>Destino marcado en turquesa. '+(!(0,context.barbChoice)(p)?'Sin munición · solo salto.':(0,context.hasTalent)(p,'baAcrobat2')&&(0,context.rank)(p,'headhunter')?'Rebanacabezas gratis · Nv. '+(0,context.rank)(p,'headhunter')+' · +3 daño':(0,context.hasTalent)(p,'baAcrobat')?'Lanzamiento normal · +3 daño':'Lanzamiento normal')+'</small>');
  if(!(0,context.barbChoice)(p))return
 }
 const box=context.document.createElement('div');
    box.className='campsection';
 box.innerHTML='<strong>Elige una arrojadiza</strong><div class="flex">'+(0,context.barbAmmo)(p).map(k=>'<button class="smallbtn '+((0,context.barbChoice)(p)===k?'primary':'')+'" data-ba-ammo="'+k+'">'+(0,context.wildAmmoName)(k)+' ×'+(0,context.wildAmmoCount)(p,k)+' · Alc. '+(0,context.ammoRange)(p,k)+'</button>').join('')+'</div>';
 b.after(box);
    box.querySelectorAll('button').forEach(el=>el.onclick=()=>{
      p.baAmmo=el.dataset.baAmmo;
      (0,context.render)()
    })
};
}

export function bounce(previous, context) {
  return function(){
 if(context.state?.phase!=='battle'||!(0,context.choosingBounce)((0,context.current)()))context.bouncePick=null;
 previous();
 if(context.state?.phase!=='battle'||context.mode!=='battle')return;
 if(context.bouncePick){
  const s=context.document.querySelector('#app .status small');
  if(s){
   const b=context.document.createElement('button');
        b.textContent='Cambiar objetivo inicial';
   b.onclick=()=>{
          context.bouncePick=null;
          (0,context.render)()
        };
   s.textContent='Maniobra · Desde '+context.bouncePick.first.name+' elige el enemigo que recibirá el rebote. ';
        s.append(b)
  }
  const b=context.document.querySelector('[data-skill="maneuver"]');
  if(b){
        b.textContent='Elige el rebote · Pulsa aquí para volver';
        b.onclick=()=>{
          context.bouncePick=null;
          (0,context.render)()
        }
      }
 }
 if(context.selected==='shout'){
  context.combatOverlays.markCone({document:context.document,p:(0,context.current)(),valid:context.valid,coneEnemies:context.coneEnemies,at:context.at});
 }
};
}

export function shot(previous, context) {
  return function(){
 previous();
 if(context.mode!=='battle'||context.state?.phase!=='battle')return;
 const p=(0,context.current)();
 context.combatMarkers.markChallenge({document:context.document,state:context.state,alive:context.alive,challenged:context.challenged});
 if(!(0,context.isShot)(context.selected))return;
 const b=context.document.querySelector('[data-skill="'+context.selected+'"]');
    if(!b)return;
 const box=context.document.createElement('div');
    box.className='campsection';
 box.innerHTML='<strong>Elige el arma del disparo</strong><div class="flex">'+(0,context.shotOptions)(p).map(a=>'<button class="smallbtn '+((0,context.shotChoice)(p)===a?'primary':'')+'" data-shot="'+a+'">'+(0,context.esc)((0,context.shotName)(p,a))+' · Alc. '+((0,context.shotReach)(p,a)+(context.selected==='sniper'?4:0))+'</button>').join('')+'</div>';
 b.after(box);
    box.querySelectorAll('button').forEach(el=>el.onclick=()=>{
      p.baShotWeapon=el.dataset.shot;
      (0,context.render)()
    })
};
}

export function bladeStorm(previous, context) {
  return function(){
 const spin=context.state?.phase==='battle'&&(0,context.current)()?.spin25;
 if(spin)context.selected='move';
 previous();
 if(!spin||context.mode!=='battle')return;
 context.document.querySelectorAll('#app button:not([data-x]):not(#saveBtn)').forEach(b=>b.disabled=true);
 const hint=context.document.querySelector('#app .status small');
 if(hint)hint.textContent='Filotormenta · quedan '+spin+' giros. Pulsa sobre ti para girar aquí o avanza una casilla.';
};
}

export function bone(previous, context) {
  return function(){
 if(context.selected!=='evBone')context.bonePick31=null;
 previous();
 if(context.mode!=='battle'||context.state?.phase!=='battle')return;
 const p=(0,context.current)();
 if(context.selected==='evBone'){
  const hint=context.document.querySelector('#app .status small');
  if(hint)hint.textContent=(0,context.chosen31)(p)?'Elige a quién proteger. Cambia de habilidad para cancelar.':'Elige un esqueleto aliado para sacrificar.'
 }
 context.combatOverlays.markSanctuary({document:context.document,at:context.at,zone31:context.zone31});
};
}

export function turret(previous, context) {
  return function(){
 previous();
 if(context.mode!=='battle'||context.state?.phase!=='battle')return;
 const p=(0,context.current)(),t=(0,context.launcher32)(p);
 context.combatOverlays.markDevices({document:context.document,state:context.state,t,distance:context.distance,center34:context.center34,S:context.S,cap35:context.cap35});
 const right=context.document.querySelector('.right');
 if(!right||!(0,context.alive)(p)||(!t&&context.selected!=='turret'))return;
 const box=context.document.createElement('section'),keys=(0,context.barbAmmo)(p);
 box.className='panel';
 const full=t&&t.rounds32.length>=(0,context.cap35)(t);
 box.innerHTML='<div class="eyebrow">Torreta automática</div><p>'+(t?'Cargador '+t.rounds32.length+'/'+(0,context.cap35)(t)+' · Alcance '+t.range+'<br>'+(0,context.esc)(t.rounds32.map(a=>a.name).join(' → ')||'Sin munición'):'Elige la primera arrojadiza. Se consume al colocar la torreta.')+'</p>'+
 (t?'<small>Cargar transfiere una unidad de tu inventario sin gastar acciones. La munición cargada queda en la torreta.</small>':'')+
 '<div class="flex">'+keys.map(k=>'<button class="smallbtn '+(!t&&(0,context.ammo32)(p)===k?'primary':'')+'" data-load32="'+k+'" '+(full?'disabled':'')+'>'+(t?'Cargar ':'')+(0,context.esc)((0,context.wildAmmoName)(k))+' ×'+(0,context.wildAmmoCount)(p,k)+'</button>').join('')+'</div>';
 right.prepend(box);
 box.querySelectorAll('[data-load32]').forEach(b=>b.onclick=()=>{
  const k=b.dataset.load32;
  if((0,context.current)()!==p||!(0,context.wildAmmoCount)(p,k))return;
  if(t)(0,context.load32)(p,t,k);else p.ammo32=k;
  (0,context.save)();
      (0,context.render)()
 })
};
}

export function pulse(previous, context) {
  return function(){
 previous();
 if(context.mode!=='battle'||context.state?.phase!=='battle')return;
 const p=(0,context.current)(),right=context.document.querySelector('.right');
 if(!right||p?.cls!=='encantador'||(0,context.weaponFamily)(p.weapon)!==3)return;
 const r=(0,context.echoRank)(p,'enRapid'),a=(0,context.echoRank)(p,'enAlt');
 if(!r&&!a)return;
 const box=context.document.createElement('section');
    box.className='panel';
 box.innerHTML='<h3>Pistola de pulsos</h3>'+(r?'<p>Disparo rápido · '+(p.rapid33||0)+' / '+(r===1?4:3)+'</p>':'');
 for(const k of ['pulse','enIntense'].slice(0,a)){
  if(!(0,context.rank)(p,k))continue;
  const b=context.document.createElement('button'),on=(0,context.useAmmo33)(p,k);
  b.disabled=!(0,context.ammoReady33)(p,k);
      b.className=on?'primary':'';
  b.textContent=(k==='pulse'?'Normal · Piedra':'Intensificado · Cuchillo')+(p.altUsed33?.[k]?' (usado)':on?' ✓ Volver a FV':' en vez de FV');
  b.onclick=()=>{
        (p.ammoChoice33??={})[k]=!on;
        (0,context.save)();
        (0,context.render)()
      };
      box.appendChild(b)
 }
 right.prepend(box)
};
}

export function shoulderTurrets(previous, context) {
  return function(){
 previous();
 if(context.mode!=='battle'||context.state?.phase!=='battle')return;
 const p=(0,context.current)(),right=context.document.querySelector('.right');
 if(!right||!(0,context.alive)(p))return;
 const carriers=context.state.party.filter(a=>(0,context.alive)(a)&&a.enShoulder?.owner===p.id);
 if(!carriers.length&&context.selected!=='enShoulder')return;
 const box=context.document.createElement('section');
    box.className='panel';
 box.innerHTML='<h3>Torretas de hombro</h3>';
 const keys=(0,context.barbAmmo)(p);
 function row(t){
  const u=t?.enShoulder,caption=context.document.createElement('p');
  caption.textContent=t?t.name+' · '+u.rounds32.length+'/'+(0,context.cap35)(u)+' · alcance '+(0,context.reach35)(u.n)+' · '+(u.rounds32.map(s=>s.name).join(' → ')||'Sin munición'):'Elige el primer proyectil antes de instalar la torreta.';
  box.appendChild(caption);
  for(const k of keys){
   const b=context.document.createElement('button');
   b.className='smallbtn '+(!t&&(0,context.ammo35)(p)===k?'primary':'');
   b.textContent=(t?'Cargar ':'')+(0,context.wildAmmoName)(k,p)+' ×'+(0,context.wildAmmoCount)(p,k);
   b.disabled=!!u&&u.rounds32.length>=(0,context.cap35)(u);
   b.onclick=()=>{
          if((0,context.current)()!==p)return;
          if(t)(0,context.reload35)(p,t,k);else p.ammo35=k;
          (0,context.save)();
          (0,context.render)()
        };
   box.appendChild(b)
  }
 }
 if(context.selected==='enShoulder')row(null);
 if(carriers.length)box.insertAdjacentHTML('beforeend','<small>Cada recarga transfiere un proyectil de tu inventario sin gastar acciones.</small>');
 carriers.forEach(row);
 if(!keys.length)box.insertAdjacentHTML('beforeend','<p>No quedan arrojadizas.</p>');
 right.prepend(box)
};
}

export function harpoon(previous, context) {
  return function(){
 previous();
 if(context.mode!=='battle'||context.state?.phase!=='battle')return;
 const p=(0,context.current)(),right=context.document.querySelector('.right');
    if(!p||!right)return;
 const t=(0,context.hook38)(p);
 if(t){
  const b=context.document.createElement('button');
      b.textContent='Soltar arpón · '+t.name+' · Gratis';
  b.onclick=()=>{
        if((0,context.current)()!==p)return;
        delete p.line38;
        context.selected='move';
        (0,context.save)();
        (0,context.render)()
      };
      right.prepend(b)
 }
 const rows=[];
 for(const e of context.state.enemies.filter(context.alive)){
  if(e.strip38)rows.push(e.name+' · Desmantelador · '+e.armorDur+' de durabilidad');
  if(e.marks38?.[p.id])rows.push(e.name+' · Sabotaje · '+e.marks38[p.id]+' crítico(s)');
 }
 if(rows.length){
  const box=context.document.createElement('section');
      box.className='panel';
      box.innerHTML=rows.map(s=>'<p>'+(0,context.esc)(s)+'</p>').join('');
      right.prepend(box)
 }
};
}

export function enemyStatus(previous, context) {
  return function(){
 previous();
    if(context.mode!=='battle'||context.state?.phase!=='battle')return;
 const flares=context.state.party.map(p=>p.flare44).filter(Boolean);
 context.combatOverlays.markFlares({document:context.document,flares,distance:context.distance});
 (0,context.renderEnemyStatusPanel)({document:context.document,state:context.state,alive:context.alive,enemyBudget33:context.enemyBudget33,enemyMove:context.enemyMove,esc:context.esc});
};
}
