// Controles de combate extraídos del render histórico; el contexto consulta el motor vigente.

export function backpack(previous, context) {
  return function(){
    previous();
    if(context.mode!=='battle')return;
    let p=(0,context.current)(),st=(0,context.getStats)(p);
    let right=(0,context.$)('.right');
    // Al cerrarse un combate de zona el tablero ya no está.
    if(!p||!right)return;
    let section=context.document.createElement('section');
    section.className='panel';
    section.innerHTML=`<div class="flex between"><div class="eyebrow">Mochila de ${(0,context.esc)(p.name)}</div><small class="gold">◈ ${context.state.gold}</small></div><small>${context.ARM[p.gear?.armor||0].name} · protección ${p.armor} · durabilidad ${Math.min(p.armorDur,st.dur)}/${st.dur}${p.armorDur>st.dur?' + '+(p.armorDur-st.dur)+' temporal':''}${p.armorBroken?' · ROTA':''}${(0,context.hasOffShield)(p)?' · Escudo '+(p.shieldRound===context.state.round?'gastado':'listo'):''}</small>${Object.entries(context.ITEMS).filter(([k])=>!Object.hasOwn(context.THROW_ITEMS,k)).map(([k,v])=>`<div class="itemrow"><span>${v.name} ×${p.inventory?.[k]||0}</span><button data-item="${k}" ${(0,context.itemAllowed)(p,k,false)?'':'disabled'}>${Object.hasOwn(context.THROW_ITEMS,k)||k==='gel'?'Lanzar':'Usar'}</button></div>`).join('')}`;
    right.insertBefore(section,right.lastElementChild);
    context.document.querySelectorAll('[data-item]').forEach(b=>b.onclick=()=>(0,context.itemUse)(b.dataset.item));
    context.document.querySelectorAll('[data-skill]').forEach(b=>{
      if(['blood','deform','dominate','drain','lash','wounds','agony','fury','scratch'].includes(b.dataset.skill))b.classList.add('dark')
    });
  };
}
