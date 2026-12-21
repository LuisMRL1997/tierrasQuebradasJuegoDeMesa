const labels=['Identidad','Atributos','Habilidades','Talento','Equipo','Revisión'];
export class Creator {
  step=0; hero=0; index=0;
  reset(){this.step=0;this.hero=0;this.index=0;}
  show(api) {
    const {root,party,classes,portraits,escape:e,title}=api;
    const i=this.hero=Math.min(this.hero,party.length-1), p=party[i], c=classes[p.cls];
    const problems=party.flatMap((q,j)=>api.missing(q).map(([step,label])=>({j,step,label})));
    const order=p.cls==='conjurador'?[0,1,3,2,4,5]:[0,1,2,3,4,5];
    const position=order.indexOf(this.step);
    const nav=(step,j=i)=>{this.step=step;this.hero=j;this.index=0;api.refresh();};
    const body=()=>{
      switch(this.step){
      case 0:return `<label>Nombre del personaje<input id="heroName" maxlength="28" value="${e(p.name)}"></label>
        <label>Clase<select id="heroClass">${Object.entries(classes).map(([k,v])=>`<option value="${k}" ${p.cls===k?'selected':''}>${e(v.name)}</option>`).join('')}</select></label>
        <p>${e(c.role)}</p><label>Retrato<select id="pic">${portraits[p.cls].map((_,n)=>`<option value="${n+1}" ${p.portrait===n+1?'selected':''}>Retrato ${n+1}</option>`).join('')}</select></label>`;
      case 1:{
        const tpl=document.createElement('template');tpl.innerHTML=api.attributes(p,i);
        const rows=[...tpl.content.querySelectorAll('.alloc-row')],current=rows[this.index];
        return `<div class="eyebrow">Reserva · ${e(tpl.content.querySelector('.alloc .badge').textContent)}</div>
          <label>Atributo que quieres ajustar<select id="choice">${rows.map((r,n)=>`<option value="${n}" ${n===this.index?'selected':''}>${e(r.querySelector('strong').textContent)} · ${p.attrs[n]}</option>`).join('')}</select></label>
          ${current.outerHTML}<button data-reset="${i}">Reiniciar puntos</button>`;
      }
      case 2:case 3:{
        const tpl=document.createElement('template');
        tpl.innerHTML=this.step===2?api.skills(p,i,true):api.talents(p,i,true);
        const cards=[...tpl.content.querySelectorAll('.spell-card,.talent')];
        this.index=Math.min(this.index,Math.max(0,cards.length-1));
        return `<div class="card-browse"><button id="older" aria-label="Carta anterior" ${this.index?'':'disabled'}>←</button><span>Carta ${cards.length?this.index+1:0} de ${cards.length}${this.step===2?' · '+api.points(p)+' PA disponibles':''}</span><button id="newer" aria-label="Carta siguiente" ${this.index+1<cards.length?'':'disabled'}>→</button></div>${cards[this.index]?.outerHTML||tpl.innerHTML}`;
      }
      case 4:return api.gear(p,i,true);
      default:return `<label>Nombre de la expedición<input id="campaignName" maxlength="48" value="${e(title)}"></label><h3>${party.length} de 4 integrantes</h3>
        ${problems.map(v=>`<button data-fix="${v.j},${v.step}">${e(party[v.j].name)} · ${e(v.label)} →</button>`).join('')||'<p>Todos los héroes están listos.</p>'}
        <div class="flex"><button id="addHero" ${party.length===4?'disabled':''}>Añadir héroe</button><button id="removeHero" ${party.length===1?'disabled':''}>Quitar héroe actual</button>
        <button id="start" class="primary" ${problems.length?'disabled':''}>Entrar al refugio</button></div>`;
      }
    };
    const stats=api.stats(p);
    root.innerHTML=`<article class="expedition-card"><div class="card-id"><img src="${e(portraits[p.cls][p.portrait-1])}" alt=""><div><div class="eyebrow">Ficha de expedición · ${e(c.name)}</div><h2 id="heroCaption">${e(p.name||'Aprendiz')}</h2><b>${stats.hp} PS · ${stats.fv} FV · ${stats.dmg} daño</b></div></div>
    <label>Integrante<select id="activeHero">${party.map((q,j)=>`<option value="${j}" ${j===i?'selected':''}>${j+1} · ${e(q.name)}</option>`).join('')}</select></label>
    <h3>${position+1} / 6 · ${labels[this.step]}</h3>${body()}</article>`;
    api.navigation(labels[this.step],position?()=>nav(order[position-1]):null,position<5?()=>nav(order[position+1]):null);
    const bind=(id,event,fn)=>{const el=root.querySelector('#'+id);if(el)el[event]=fn;};
    bind('activeHero','onchange',ev=>nav(this.step,+ev.target.value));
    bind('heroName','oninput',ev=>{p.name=ev.target.value;root.querySelector('#heroCaption').textContent=p.name||'Aprendiz';root.querySelector('#activeHero').selectedOptions[0].textContent=`${i+1} · ${p.name}`;});
    bind('campaignName','oninput',ev=>api.rename(ev.target.value));
    bind('heroClass','onchange',ev=>{if(confirm('Cambiar de clase reemplaza retrato, habilidades, talento y arma inicial. ¿Continuar?'))api.changeClass(p,ev.target.value);api.refresh();});
    bind('pic','onchange',ev=>{p.portrait=+ev.target.value;api.refresh();});
    bind('choice','onchange',ev=>{this.index=+ev.target.value;api.refresh();});
    bind('older','onclick',()=>{this.index--;api.refresh();});
    bind('newer','onclick',()=>{this.index++;api.refresh();});
    root.querySelectorAll('[data-alloc]').forEach(b=>b.onclick=()=>{const [,a,d]=b.dataset.alloc.split(',').map(Number);api.allocate(p,a,d);api.refresh();});
    root.querySelectorAll('[data-reset]').forEach(b=>b.onclick=()=>{api.resetAttrs(p);api.refresh();});
    root.querySelectorAll('[data-fix]').forEach(b=>b.onclick=()=>{const [j,s]=b.dataset.fix.split(',').map(Number);nav(s,j);});
    bind('addHero','onclick',()=>{api.add();nav(0,party.length-1);});
    bind('removeHero','onclick',()=>{if(confirm('¿Quitar a este héroe del borrador?')){party.splice(i,1);nav(5,0);}});
    bind('start','onclick',api.start);
    api.bind();
  }
}
