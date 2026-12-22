// Navigation shared by the legacy creator and camp.
export function createLegacyNavigation(api) {
  const {C, playerProgression} = api;
  const characterBooks = new WeakMap();
  const characterViews = [{}, {}];

  const remaining = (...args) => api.remaining(...args);
  const wisdomFree = (...args) => api.wisdomFree(...args);
  const initialTalent = (...args) => api.initialTalent(...args);
  const portrait = (...args) => api.portrait(...args);
  const esc = (...args) => api.esc(...args);
  const hasLearned = (...args) => api.hasLearned(...args);

  function renderCharacterNavigation(create){
   const document=api.getDocument();
   const grid=document.querySelector(create?'.setupgrid':'#campbody .campgrid');
   if(!grid?.children?.length)return;
   const people=create?api.getDraft():api.getState().party,panels=[...grid.children],view=characterViews[+create];
   if(!people.includes(view.person)||people.length>view.size)view.person=people[people.length>view.size?people.length-1:0];
   view.size=people.length;
   const nav=document.createElement('div');
   nav.className='nav48';
   grid.before(nav);
   const names=['Estadísticas','Habilidades','Talentos','Equipamiento'];
   function show(){
   const p=view.person,i=people.indexOf(p),panel=panels[i];
   if(characterBooks.get(p)?.cls!==p.cls)characterBooks.set(p,{cls:p.cls,page:0,lists:[{},{},{}]});
   const book=characterBooks.get(p);
   const badgeCounts=[create?remaining(p):playerProgression.getAvailableAttributePoints(p),wisdomFree(p),create?+!initialTalent(p):playerProgression.getAvailableTalentPoints(p),0];
   nav.innerHTML='<div class="team48">'+people.map((q,j)=>`<button aria-pressed="${i===j}" style="--class:${C[q.cls].color}"><span class="portrait">${portrait(q)}</span><span><strong>${esc(q.name||'Aprendiz')}</strong><small>${C[q.cls].name} · ${create?(remaining(q)||!hasLearned(q)||!initialTalent(q)?'Pendiente':'Listo'):'Nivel '+q.level}</small></span></button>`).join('')+'</div><nav aria-label="Ficha del personaje">'+names.map((n,k)=>`<button aria-pressed="${k===book.page}">${n}${badgeCounts[k]?'<b> '+badgeCounts[k]+'</b>':''}</button>`).join('')+'</nav>';
   nav.querySelectorAll('.team48 button').forEach((el,j)=>el.onclick=()=>{view.person=people[j];show()});
   nav.querySelectorAll('nav button').forEach((el,j)=>el.onclick=()=>{book.page=j;show();nav.querySelector('nav [aria-pressed=true]').focus({preventScroll:true})});
   panels.forEach((v,j)=>v.hidden=j!==i);
   [...panel.children].forEach((v,j)=>v.hidden=j!==book.page);
   if(create)panel.querySelector('[data-name]').addEventListener('input',updateName);
   if(book.page===1||book.page===2)renderList(panel.children[book.page],book.lists[book.page],names[book.page]);
   }
   function updateName(e){nav.querySelector('[aria-pressed=true] strong').textContent=e.target.value||'Aprendiz'}
   show();
  }

  function renderList(root,ui,name){
   const document=api.getDocument();
   const cards=[...root.querySelectorAll('.talent,.spell-card')];
   if(!cards.length||root.querySelector('.tools48'))return;
   const controls=document.createElement('div'),list=document.createElement('div');
   controls.className='tools48';list.className='cards48';
   cards[0].before(controls,list);list.append(...cards);
   controls.innerHTML=`<input type="search" aria-label="Buscar en ${name}" placeholder="Buscar en ${name.toLowerCase()}…"><select aria-label="Filtrar por aprendizaje"><option>Todo</option><option>Aprendidos</option><option>Sin aprender</option></select><div class="flex"><button aria-label="Página anterior">‹</button><span aria-live="polite"></span><button aria-label="Página siguiente">›</button></div>`;
   const [input,filter,prev,label,next]=controls.querySelectorAll('input,select,button,span');
   input.value=ui.q||'';filter.selectedIndex=ui.f||0;
   const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
   function refresh(delta=0){
   const size=api.getWindow().innerWidth<700?4:6;
   const found=cards.filter(c=>(!ui.f||c.classList.contains('learned')===(ui.f===1))&&norm(c.textContent).includes(norm(input.value.trim())));
   const pages=Math.ceil(found.length/size);
   ui.page=Math.max(0,Math.min(pages-1,(ui.page||0)+delta));
   cards.forEach(c=>c.hidden=true);
   found.slice(ui.page*size,(ui.page+1)*size).forEach(c=>c.hidden=false);
   label.textContent=pages?(ui.page+1)+' / '+pages+' · '+found.length:'Sin resultados';
   prev.disabled=!ui.page;next.disabled=ui.page+1>=pages;
   }
   input.oninput=filter.onchange=()=>{Object.assign(ui,{q:input.value,f:filter.selectedIndex,page:0});refresh()};
   prev.onclick=()=>refresh(-1);next.onclick=()=>refresh(1);refresh();
  }

  return {renderCharacterNavigation};
}
