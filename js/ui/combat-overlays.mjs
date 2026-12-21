// Marcas visuales de área y objetivos; consultan las reglas del motor.

export function markSeparation({document,p,selected,enemies,valid,separationLanding}) {
  for(const t of enemies){
   if(!valid(p,selected,t.x,t.y))continue;
   const q=separationLanding(p,t);
   const tile=r=>document.querySelector('[data-x="'+r.x+'"][data-y="'+r.y+'"]');
   const from=tile(t),to=tile(q);if(!from||!to)continue;
   from.title+=' · Aterrizaje ('+(q.x+1)+', '+(q.y+1)+')';
   to.style.boxShadow='inset 0 0 0 2px #4bd8c1';to.title='Aterrizaje al elegir a '+t.name;
   from.onmouseenter=()=>to.style.outline='3px solid #ffc466';
   from.onmouseleave=()=>to.style.outline=''
  }
}

export function markCone({document,p,valid,coneEnemies,at}) {
  const tiles=[...document.querySelectorAll('[data-x]')];
  for(const tile of tiles)if(valid(p,'shout',+tile.dataset.x,+tile.dataset.y)){
   const list=coneEnemies(p,+tile.dataset.x,+tile.dataset.y);
   tile.title='Fuerza implacable · '+list.map(e=>e.name).join(', ');
   tile.onmouseenter=()=>{for(const t of tiles)if(list.includes(at(+t.dataset.x,+t.dataset.y)))t.style.outline='3px solid #ffc466'};
   tile.onmouseleave=()=>{for(const t of tiles)t.style.outline=''}
  }
}

export function markSanctuary({document,at,zone31}) {
 for(const tile of document.querySelectorAll('[data-x][data-y]')){
  const x=+tile.dataset.x,y=+tile.dataset.y,t=at(x,y),z=zone31({x,y});
  if(z){tile.style.boxShadow='inset 0 0 0 2px #70e9df';tile.title+=' · Santuario +'+z}
  if(t?.growth31&&Object.keys(t.growth31).length)tile.title+=' · Cristalización forzada';
  if(t?.wither31&&Object.keys(t.wither31).length)tile.title+=' · Marchitamiento espiritual'
 }
}

export function markDevices({document,state,t,distance,center34,S,cap35}) {
 for(const tile of document.querySelectorAll('[data-x][data-y]')){
  const x=+tile.dataset.x,y=+tile.dataset.y;
  const bombs=(state.grenades34||[]).filter(g=>distance(center34(g),{x,y})<=g.radius);
  if(bombs.length){
   const count=bombs.filter(g=>center34(g).x===x&&center34(g).y===y).length;
   tile.style.boxShadow='inset 0 0 0 2px #ffae54';
   tile.title+=' · '+bombs.map(g=>'Granada de '+(state.party.find(a=>a.id===g.owner)?.name||'aliado')+' · '+g.power+' de daño · radio '+g.radius).join(' / ');
   if(count)tile.insertAdjacentHTML('beforeend','<small style="position:absolute;top:1px;right:1px;background:#572900;color:#fff4bb;border-radius:4px;padding:1px 3px;pointer-events:none">💣'+count+'</small>')
  }
  const mine=state.mines32?.find(m=>m.x===x&&m.y===y);
  if(mine){
   tile.title+=' · '+S[mine.k][0]+' · '+mine.power+' de daño';
   tile.style.backgroundColor=mine.radius?'#744421':'#793348';
   tile.insertAdjacentHTML('beforeend','<small style="font-weight:bold;color:#fff4bb">'+(mine.radius?'◎':'✹')+'</small>')
  }
  if(t&&t.x===x&&t.y===y)tile.title+=' · '+t.rounds32.length+'/'+cap35(t)+' · alcance '+t.range
 }
}

export function markFlares({document,flares,distance}) {
 for(const tile of document.querySelectorAll('[data-x][data-y]')){
  const q={x:+tile.dataset.x,y:+tile.dataset.y};
  const bonus=Math.max(0,...flares.filter(f=>distance(f,q)<=f.radius).map(f=>f.reach));
  if(bonus){tile.style.outline='2px solid #ffdc65';tile.style.outlineOffset='-3px';tile.title+=' · Bengala · alcance +'+bonus}
 }
}

export function markEnemyHazards({document,state,foes62,alive}) {
 for(const e of foes62()){
  const r=e.ai62;if(!r)continue;
  for(const [h,label] of [[r.mine,'Mina'],[r.grenade,'Granada'],[r.zone,r.zone?.wind?'Vórtice':'Distorsión'],[r.spring,'Géiser'],[e.haven62,'Santuario']]){
   if(!h)continue;
   const c=state.party.find(a=>a.id===h.follow&&alive(a))||h;
   const el=document.querySelector('[data-x="'+c.x+'"][data-y="'+c.y+'"]');
   if(el){el.style.outline='2px dashed #ff9757';el.title=label+' · '+e.name;el.insertAdjacentHTML('beforeend','<small style="position:absolute;bottom:0;left:0;background:#421;color:white;font-size:9px;pointer-events:none">'+label+'</small>')}
  }
 }
}

export const combatOverlays = {markSeparation, markCone, markSanctuary, markDevices, markFlares, markEnemyHazards};
