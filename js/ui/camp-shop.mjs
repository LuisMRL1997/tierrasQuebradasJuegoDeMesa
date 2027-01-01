import { ARM as realArmor, visibleArmor } from '../data/armor.mjs';
// Presentacion del mercader y sus filtros.
export function createCampShopView(api) {
  const {$, ITEMS, THROW_ITEMS, AMMO_BAGS, ARM, COSTS_55, REL, STORE_RELIC_KEYS, actions, esc, equipmentText, startingAmmo} = api;
  let armorPage = 0;
  function renderArmorStore(state, card){
 const pages=COSTS_55.map(n=>`<button type="button" data-store54="${n}" class="${armorPage===n?'selected':''}" aria-pressed="${armorPage===n}">${n} F</button>`).join('');
 const rows=ARM.map((a,i)=>i&&!a.unique&&a.req===armorPage&&(ARM!==realArmor||visibleArmor(i))?card('armor',i,a.name,
  [`Protección ${a.armor}`,`Durabilidad ${a.dur}`,`Fuerza ${a.req}`,a.actions?'Acciones '+(a.actions>0?'+':'')+a.actions:'',(a.attrs?equipmentText(a.attrs)+' mientras esté intacta':'')].filter(Boolean).join(' · '),
  a.price,state.stock.armor.includes(i)):'').join('');
 return `<div class="gear-filters" aria-label="Fuerza de la armadura">${pages}</div><div class="shopgrid">${rows}</div>`
}


  function bagShopHTML(state){let p=actions.purchaseTarget(state),open=actions.bagsUnlocked(state);return `<h2 style="margin-top:16px">Bolsas de arrojadizas</h2><p class="muted">Mejoras permanentes de ${esc(p.name)}. Reponen la munición al empezar cada combate; no se acumulan los sobrantes. ${open?'Compra los niveles en orden.':'Se desbloquean tras superar el primer encuentro.'}</p><div class="shopgrid">${Object.entries(AMMO_BAGS).filter(([k])=>k!=='stone').map(([k,b])=>{let l=actions.bagLevel(p,k),price=b.prices[l],max=price===undefined;return `<div class="shopitem"><h3>${b.name}</h3><p class="muted">Nivel ${l}/${b.prices.length} · ${b.counts[l]} por combate${max?'':' → '+b.counts[l+1]}</p><div class="flex between"><span class="gold">${max?'Máximo':'◈ '+price}</span><button data-bag="${k}" ${!open||max||state.gold<price?'disabled':''}>${max?'Completa':l?'Mejorar':'Comprar'}</button></div></div>`}).join('')}</div>`}

  function relicCards(state) {
    return STORE_RELIC_KEYS.map(key => {
      const r = REL[key];
      return `<article class="shopitem"><h3>${r.icon} ${esc(r.name)}</h3><p>${esc(r.desc)}</p><div class="flex between"><span class="gold">◈ ${r.price}</span><button data-progression-buy="${key}" ${state.gold<r.price?'disabled':''}>Comprar</button></div></article>`;
    }).join('');
  }

  // Puesto especializado del mercadillo: { sells, stock }. null es la tienda completa.
  let stall = null;
  // Lo que añade quien abre la tienda se repone cada vez que ella se repinta.
  let append = null;
  function renderShop(next, extra) {
    if (next !== undefined) {
      stall = next;
      append = extra ?? null;
    }
    const state = api.getState();
    const document = api.getDocument();
    const card=(kind,k,name,desc,price,owned)=>`<div class="shopitem"><h3>${name}</h3><p class="muted">${desc}</p><div class="flex between"><span class="gold">◈ ${price}</span><button data-buy="${kind},${k}" ${owned||state.gold<price?'disabled':''}>${owned?'Desbloqueado':'Comprar'}</button></div></div>`;
    $('#campbody').innerHTML=`<div class="panel"><h2>Inventarios individuales</h2><label>Comprar para <select id="buyFor">${state.party.filter(p=>!state.buyOnly||p.id===state.buyOnly).map(p=>`<option value="${p.id}" ${p.id===state.buyFor?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label>${state.party.map(p=>`<div class="campsection"><strong>${esc(p.name)}</strong><div class="flex">${Object.entries(ITEMS).filter(([k])=>!Object.hasOwn(THROW_ITEMS,k)).map(([k,v])=>`<span class="badge">${v.name}: ${p.inventory[k]||0}</span>`).join('')}${Object.keys(THROW_ITEMS).map(k=>`<span class="badge">${ITEMS[k].name}: ${startingAmmo(p,k)} por combate</span>`).join('')}</div></div>`).join('')}</div><h2 style="margin-top:16px">Consumibles</h2><div class="shopgrid">${Object.entries(ITEMS).filter(([k])=>!Object.hasOwn(THROW_ITEMS,k)).map(([k,v])=>card('item',k,v.name,v.desc,v.price,false)).join('')}</div>${bagShopHTML(state)}<h2 style="margin-top:16px">Armaduras</h2><p class="muted">Comprar un modelo desbloquea su uso por todo el grupo. Equípalo en la ficha.</p>${renderArmorStore(state, card)}<h2 style="margin-top:16px">Reliquias</h2><div class="shopgrid">${relicCards(state)}</div>`;
    if (stall) keepStall(document, state, card);
    document.querySelectorAll('[data-store54]').forEach(button => button.onclick = () => {
      armorPage = Number(button.dataset.store54);
      renderShop();
      document.querySelector('[data-store54].selected')?.focus({preventScroll:true});
    });
    $('#buyFor').onchange = event => {
      api.getState().buyFor = event.target.value;
      api.save();
      renderShop();
    };
    document.querySelectorAll('[data-bag]').forEach(button => button.onclick = () => {
      const key = button.dataset.bag;
      const result = actions.buyAmmoBag(api.getState(), key);
      if (!result) return;
      api.log(result.p.name+' mejora '+AMMO_BAGS[key].name+' al nivel '+result.level+'.');
      api.save();
      api.refresh();
    });
    document.querySelectorAll('[data-buy]').forEach(button => button.onclick = () => {
      const [kind,key] = button.dataset.buy.split(',');
      if (!actions.buy(api.getState(), kind, key)) return;
      api.save();
      api.refresh();
    });
    document.querySelectorAll('[data-progression-buy]').forEach(button => button.onclick = () => {
      if (!actions.buyStoreRelic(api.getState(), button.dataset.progressionBuy)) return;
      api.save();
      api.refresh();
    });
    append?.();
  }

  function keepStall(document, state, card) {
    const panel = document.querySelector('#campbody > .panel').outerHTML;
    const goods = {
      throwables: () => bagShopHTML(state),
      food: () => itemCards(card), potions: () => itemCards(card),
      relics: () => `<h2 style="margin-top:16px">Reliquias</h2><div class="shopgrid">${relicCards(state)}</div>`
    };
    $('#campbody').innerHTML = panel + goods[stall.sells]();
  }

  const itemCards = card => `<div class="shopgrid" style="margin-top:16px">${stall.stock
    .map(k => card('item', k, ITEMS[k].name, ITEMS[k].desc, ITEMS[k].price, false)).join('')}</div>`;

  return renderShop;
}
