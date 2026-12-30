// Presentacion del inventario de progresion: reliquias, libros y rasgos.
export function createCampInventoryView(api) {
 const {$, REL, BOOKS, ATTR, TRAITS, PLAYER_PROGRESSION_RULES, traitSystem, esc} = api;
 const {relicCap, relicDefinition, equippedRelicKeys, relicRecord, equipRelic, unequipRelic, bookResult, addBook, progressionClamp, traitCounts, save} = api;
 const camp = () => api.refresh();

function renderRelicsPage(){
 const state=api.getState(), document=api.getDocument();
 const target=state.party.find(p=>p.id===state.relicTarget)||state.party[0];state.relicTarget=target.id;
 const owners=new Map();for(const p of state.party)for(const uid of p.gear.relics){if(uid!=='none')owners.set(uid,p)}
 const inventory=state.relicInventory||[];
 $('#campbody').innerHTML=`<section class="panel"><div class="flex between"><div><h2>Reliquias del grupo</h2><p class="muted">Cada unidad tiene un dueño simultáneo. Para transferirla, primero hay que desequiparla.</p></div><label style="max-width:260px">Personaje<select id="relicTarget">${state.party.map(p=>`<option value="${p.id}" ${p.id===target.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label></div>${api.getRelicMessage()?`<p class="notice" role="status">${esc(api.getRelicMessage())}</p>`:''}<h3>${esc(target.name)} · ${target.gear.relics.filter(v=>v!=='none').length}/${relicCap(target)} espacios</h3><div class="campsection">${Array.from({length:relicCap(target)},(_,i)=>{const uid=target.gear.relics[i],d=relicDefinition(uid);return `<div class="itemrow"><span>${d?d.icon+' '+esc(d.name):'Espacio disponible'}${d?` · ${esc(d.desc)}`:''}</span>${uid&&uid!=='none'?`<button data-relic-remove="${uid}">Desequipar</button>`:''}</div>`}).join('')}</div><h3 class="campsection">Inventario compartido</h3>${inventory.length?inventory.map(item=>{const d=REL[item.key],owner=owners.get(item.id);let blocked=item.owner&&item.owner!==target.id?'En el inventario de '+(state.party.find(p=>p.id===item.owner)?.name||'otro'):owner&&owner.id===target.id?'':owner?'Equipar primero tras retirar de '+owner.name:equippedRelicKeys(target).includes(item.key)?'No se permiten copias duplicadas':target.gear.relics.filter(v=>v!=='none').length>=relicCap(target)?'Sin espacios libres':'';return `<article class="spell-card"><div class="flex between"><strong>${d.icon} ${esc(d.name)}</strong><span class="badge">${owner?'Equipado por '+esc(owner.name):'Disponible'}</span></div><small>${esc(d.category||'Reliquia')} · ${esc(d.desc)}</small><button data-relic-add="${item.id}" ${owner||blocked?'disabled':''}>${owner?.id===target.id?'Equipado':owner?'Desequipar primero':blocked||'Equipar'}</button></article>`}).join(''):'<p class="muted">Todavía no hay reliquias en el inventario.'}</section>`;
 $('#relicTarget').onchange = e => {
   api.getState().relicTarget = e.target.value;
   api.setRelicMessage('');
   camp();
 };
 document.querySelectorAll('[data-relic-add]').forEach(button => button.onclick = () => {
   const hero = api.getState().party.find(p => p.id === target.id);
   const item = relicRecord(button.dataset.relicAdd);
   if (hero && item && equipRelic(hero, item.id)) {
     api.setRelicMessage('');
     save();
   } else api.setRelicMessage('No se pudo equipar: revisa los espacios, la propiedad y las copias duplicadas.');
   camp();
 });
 document.querySelectorAll('[data-relic-remove]').forEach(button => button.onclick = () => {
   const hero = api.getState().party.find(p => p.id === target.id);
   if (hero && unequipRelic(hero, button.dataset.relicRemove)) {
     api.setRelicMessage('');
     save();
   }
   camp();
 });
}
const bookCount=(state,unit,key)=>(state.books[key]||0)+(unit.books?.[key]||0);
function renderBooksPage(){
 const state=api.getState(), document=api.getDocument();
 const target=state.party.find(p=>p.id===state.bookTarget)||state.party[0];state.bookTarget=target.id;
 $('#campbody').innerHTML=`<section class="panel"><div class="flex between"><div><h2>Libros y consumibles</h2><p class="muted">Los beneficios de atributos son permanentes y no se convierten en puntos de atributo libres.</p></div><label style="max-width:260px">Personaje<select id="bookTarget">${state.party.map(p=>`<option value="${p.id}" ${p.id===target.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label></div><div class="shopgrid">${Object.entries(BOOKS).map(([key,b])=>`<article class="shopitem"><h3>${b.icon} ${esc(b.name)} ×${bookCount(state,target,key)}</h3><p>${esc(b.desc)}</p><small>${esc(target.name)} · ${bookResult(target,key)}</small><button data-book-use="${key}" ${bookCount(state,target,key)?'':'disabled'}>Leer libro</button></article>`).join('')}</div></section>`;
 $('#bookTarget').onchange = e => {
   api.getState().bookTarget = e.target.value;
   camp();
 };
 document.querySelectorAll('[data-book-use]').forEach(button => button.onclick = () => {
   const game = api.getState();
   const hero = game.party.find(p => p.id === target.id);
   const key = button.dataset.bookUse;
   if (!hero || !bookCount(game,hero,key) || !api.confirm('¿Consumir '+BOOKS[key].name+' para '+hero.name+'?\\n'+bookResult(hero,key))) return;
   if (addBook(hero,key)) {
     progressionClamp(hero);
     save();
     camp();
   }
 });
}
function renderTraitsPage(){
 const state=api.getState(), document=api.getDocument();
 const counts=traitCounts(),total=traitSystem.traitTotalBonuses(counts,ATTR.length);
 const next=(state.traitChoicesGranted+1)*PLAYER_PROGRESSION_RULES.traitChoiceInterval;
 $('#campbody').innerHTML=`<section class="panel"><h2>Rasgos del grupo</h2><p class="muted">Se aplican a todos los personajes, incluidos los que se incorporen más adelante. Las repeticiones acumulan sus bonificaciones.</p><div class="campsection"><strong>Bonificaciones acumuladas</strong><p>${total.map((n,i)=>n?`+${n} ${ATTR[i]}`:null).filter(Boolean).join(' · ')||'Sin bonificaciones todavía'}</p><small>Próxima elección al alcanzar el nivel ${next}. Elecciones pendientes: ${state.traitChoices.length}.</small></div>${state.traitChoices.map((choice,index)=>`<div class="campsection"><h3>Elección del nivel ${choice.level}</h3><div class="shopgrid">${choice.options.map(key=>`<article class="shopitem"><h3>${esc(TRAITS[key].name)}</h3><p>${Object.entries(TRAITS[key].attrs).map(([i,n])=>'+'+n+' '+ATTR[+i]).join(' · ')}</p><button data-trait-choice="${index},${key}">Elegir</button></article>`).join('')}</div></div>`).join('')}<h3 class="campsection">Rasgos adquiridos</h3>${Object.entries(counts).length?Object.entries(counts).map(([key,count])=>`<div class="itemrow"><span>${esc(TRAITS[key].name)} ×${count}</span><small>${Object.entries(TRAITS[key].attrs).map(([i,n])=>'+'+(n*count)+' '+ATTR[+i]).join(' · ')}</small></div>`).join(''):'<p class="muted">El grupo aún no ha elegido rasgos.</p>'}</section>`;
 document.querySelectorAll('[data-trait-choice]').forEach(button => button.onclick = () => {
   const [index,key] = button.dataset.traitChoice.split(',');
   if (!traitSystem.chooseTraitOption(api.getState(),index,key)) return;
   save();
   camp();
 });
}

 return function renderProgression(tab) {
   if (tab === 'relics') renderRelicsPage();
   else if (tab === 'books') renderBooksPage();
   else if (tab === 'traits') renderTraitsPage();
 };
}
