// Controles de combate extraídos del render histórico; el contexto consulta el motor vigente.

export function actionMenu(previous, context) {
  let menu = null;
  const groupFor = k => {
    if ((0,context.normalThrow)(k) || k === "gel") return 2;
    return ["move","hit","rest","repair","collectStones","enEject","tach"].includes(k) ? 0 : 1;
  };
  return function(){
 previous();
 if(context.mode!=='battle'||context.state?.phase!=='battle'){
      menu=null;
      return
    }
 const box=context.document.querySelector('.combat49');
 if(!box?.children?.length)return;
 const p=(0,context.current)();
 if(menu?.actor!==p||menu.round!==context.state.round||menu.enemies!==context.state.enemies)
  menu={actor:p,round:context.state.round,enemies:context.state.enemies,group:0,page:0,last:'move'};
 const ui=menu;
 const gel=context.document.querySelector('[data-item="gel"]');
 if(gel){
  const row=gel.closest('.itemrow');
  gel.classList.add('skill');
  gel.textContent='Gel congelante'+' ×'+(p.inventory?.gel||0)+' · Alcance '+(0,context.skillDef)(p,'gel')[2];
  gel.classList.toggle('selected',context.selected==='gel');
  box.append(gel);
      row?.remove();
 }
 const buttons=[...box.querySelectorAll('[data-skill],#tach,[data-item="gel"]')];
 const key=b=>b.dataset.skill||b.dataset.item||b.id;
 const groups=[0,1,2].map(n=>buttons.filter(b=>groupFor(key(b))===n));
 const size=6;
 if(ui.last!==context.selected){
  const g=groupFor(context.selected),idx=groups[g].findIndex(b=>key(b)===context.selected);
  if(idx>=0){
        ui.group=g;
        ui.page=Math.floor(idx/size)
      }
  ui.last=context.selected;
 }
 const heading=box.querySelector('.eyebrow'),bar=context.document.createElement('div');
 bar.className='bar49';
    heading.after(bar);
 function draw(g,page=0){
  const list=groups[g],pages=Math.ceil(list.length/size);
  ui.group=g;
      ui.page=Math.max(0,Math.min(page,pages-1));
  heading.textContent=['Acciones','Habilidades','Arrojadizos'][g];
  box.querySelectorAll('.open49').forEach(b=>b.remove());
  bar.replaceChildren();
      bar.hidden=!g;
  buttons.forEach(b=>b.hidden=true);
  const link=(host,label,fn,disabled=false)=>{
   const b=context.document.createElement('button');
        b.type='button';
        b.textContent=label;
        b.disabled=disabled;
        b.onclick=fn;
        host.append(b);
        return b
  };
  if(g){
   link(bar,'← Volver',()=>{
    if(groupFor(context.selected)===g&&!p.windPending&&!(0,context.acStarReady)(p)){
     context.selected='move';
            ui.last='move';
            ui.group=0;
            ui.page=0;
            (0,context.render)()
    }else draw(0)
   });
   if(pages>1){
    link(bar,'‹',()=>draw(g,ui.page-1),ui.page===0).setAttribute('aria-label','Página anterior');
    const count=context.document.createElement('span');
          count.textContent=(ui.page+1)+' / '+pages;
          bar.append(count);
    link(bar,'›',()=>draw(g,ui.page+1),ui.page===pages-1).setAttribute('aria-label','Página siguiente');
   }
  }else{
   for(const n of [1,2]){
    const b=link(box,n===1?'Habilidades':'Arrojadizos',()=>draw(n),!groups[n].length);
    b.className='open49';
    const mark=context.document.createElement('span');
          mark.textContent=groups[n].length+'  ›';
          b.append(mark)
   }
  }
  (g?list.slice(ui.page*size,(ui.page+1)*size):list).forEach(b=>b.hidden=false);
 }
 draw(ui.group,ui.page);
};
}

export function enemyHazards(previous, context) {
  return function(...args){
 previous(...args);
    if(context.state?.phase!=='battle')return;
 context.combatOverlays.markEnemyHazards({document:context.document,state:context.state,foes62:context.foes62,alive:context.alive});
};
}
