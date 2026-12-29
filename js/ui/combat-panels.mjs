// Paneles informativos posteriores al render, sin resolver acciones.
export function renderEnemyStatusPanel({document,state,alive,enemyBudget33,enemyMove,esc}) {
 const rows=[];
 for(const a of state.party)if(a.flare44)rows.push(a.name+' · Bengala +'+a.flare44.reach+' · '+a.flare44.left+' turno(s)');
 for(const e of state.enemies.filter(alive)){
  const tags=[];
  if(e.heavy44||e.maxActions>1||e.actions>1)tags.push(enemyBudget33(e)+' acción(es)',enemyMove(e)+' casillas');
  if(e.critEvery44)tags.push('Crítico '+(e.progress44||0)+'/'+e.critEvery44);
  if(e.inhibit44)tags.push('Inhibición '+e.inhibit44);
  if(e.burn44&&Object.keys(e.burn44).length)tags.push('Combustión');
  if(tags.length)rows.push(e.name+' · '+tags.join(' · '))
 }
 const side=document.querySelector('.right');
 if(rows.length&&side){const box=document.createElement('section');box.className='panel';box.innerHTML=rows.map(s=>'<p>'+esc(s)+'</p>').join('');side.prepend(box)}
}

export function renderEchoStatus(p,{document,ecoSource,C,effectiveAttr,wisdomFree,ecoRanks,S,hasTalent}) {
 let a=ecoSource(p),s=document.querySelector('.status');if(!s)return;
 let info=document.createElement('small');info.style.color=C.mistico.color;
 info.textContent='Eco · +'+(Math.floor(effectiveAttr(p,8)/3)*(p.ecoSelfActive?2:1))+' FV por golpe o arrojadiza · '+wisdomFree(p)+' puntos libres';
 if(a){let r=ecoRanks(p,a);info.textContent+=' · Vínculo con '+a.name+' hasta el inicio de tu próximo turno · '+(Object.keys(r).length?Object.entries(r).map(([k,n])=>(S[k]?.[0]||k)+' '+n).join(', '):'Sin técnicas disponibles')+(hasTalent(p,'echoBond')?' · Aliado +'+(effectiveAttr(p,8)+Number(hasTalent(p,'echoBond2')))+' Maestría':'')}
 if(p.copyEnemy)info.textContent+=' · Imitando a '+p.copyEnemy.name+' hasta el inicio de tu próximo turno';
 s.append(info)
}

export function renderEarthStatus(p,{$,document,earthBear,earthGuard,earthBearReduction,earthRank}) {
 const f=earthBear(p);
 const b=document.createElement('section');
 b.className='panel';
 b.innerHTML=`<div class="eyebrow">Tierra · protección</div><small>Reducción de Tierra: ${earthGuard(p)} · Fortificación: ${p.earthFort||0}</small>${f?`<small>Oso: reducción ${earthBearReduction(f)} · Fortificación ${f.earthFort||0}</small>`:''}${p.earthRetReady?'<small>Represalia preparada.</small>':''}${earthRank(p,'earthLast')?`<small>Última resistencia: ${p.earthLastUsed?'gastada':'disponible'}</small>`:''}`;
 $('.right').insertBefore(b,$('.right').lastElementChild)
}

export function renderDistortionStatus(p,{document,right,distExtra,esc}) {
 const a=distExtra(p);
 if(a.length){
  const box=document.createElement('section');
  box.className='panel';
  box.innerHTML='<div class="eyebrow">Criaturas de Disformidad</div>'+a.map(f=>`<div class="itemrow"><span>${f.icon} ${esc(f.name)} · ${f.hp}/${f.max} PS · ${f.dmg} daño</span><small>${f.distBuff?'Mutación temporal · ':''}${f.acted?'Actuó':'Actúa automáticamente'}</small></div>`).join('');
  right.insertBefore(box,right.lastElementChild);
 }
}

export function renderArcaneStatus(p,{$,document,right,acStarCount,acStarRange,acFade,acStarReady,acBlind,discard}) {
 const b=document.createElement('section');
 b.className='panel';
 b.innerHTML=`<div class="eyebrow">Maestría · Desvanecimiento</div><small>Lluvia de estrellas: ${acStarCount(p)} × 1 · alcance ${acStarRange(p)}</small><small>Desvanecimiento ×${acFade(p)} · Movimiento y alcance −${acFade(p)} · Descansos ${p.acFadeRestCount||0}/2 · Turnos sin sobreesfuerzo ${p.acFadeQuiet||0}/2</small><small>Sobrecarga taquiónica: ${p.acOverload||0}/3 · Taquiones: ${p.acTachions||0}/5</small>`;
 if(acStarReady(p)){
  b.innerHTML+=`<p>Selecciona un enemigo resaltado por cada estrella (${p.acStars} restantes). Puedes repetir objetivo.</p><button id="acSkipStars">Descartar estrellas restantes</button>`;
 }
 if(acBlind(p))b.innerHTML+='<p class="notice">Sin sentidos: solo puedes descansar o terminar el turno.</p>';
 right.prepend(b);
 if($('#acSkipStars'))$('#acSkipStars').onclick=discard;
 if(acStarReady(p)||acBlind(p)){
  for(const a of document.querySelectorAll('[data-skill],[data-item],#acUSwap')){
   if(acStarReady(p)||a.dataset.skill!=='rest')a.disabled=true;
  }
 }
}
