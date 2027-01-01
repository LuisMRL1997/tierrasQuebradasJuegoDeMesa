import { ARM as realArmor, visibleArmor } from '../data/armor.mjs';
import { visibleWeapon, WEAP as realWeapons } from '../data/weapons.mjs';
import { visibleOffhand, OFFHAND as realOffhands } from '../data/offhands.mjs';
import { isStartingEquipmentCost } from '../data/equipment-progression.mjs';

// Presentacion del equipamiento y sus descripciones.
// Compartido por el creador y el refugio.
import { ownsGear } from '../systems/unique-gear.mjs';

export function createEquipmentViews(api) {
  const ATTR = api.ATTR;
  const WEAP = api.WEAP;
  const ARM = api.ARM;
  const OFFHAND = api.OFFHAND;
  const showWeapon=i=>WEAP!==realWeapons||visibleWeapon(i);
  const showOffhand=k=>OFFHAND!==realOffhands||visibleOffhand(k);
  const WREQ = api.WREQ;
  const WEAPON_ATTRS = api.WEAPON_ATTRS;
  const strengthUsed = (...args) => api.strengthUsed(...args);
  const strengthTotal = (...args) => api.strengthTotal(...args);
  const strengthFree = (...args) => api.strengthFree(...args);
  const gearValue = (...args) => api.gearValue(...args);
  const pieceCost55 = (...args) => api.pieceCost55(...args);
  const weaponPower = (...args) => api.weaponPower(...args);
  const scaleArm = (...args) => api.scaleArm(...args);
  const esc = (...args) => api.esc(...args);
  const weaponClassOK = (...args) => api.weaponClassOK(...args);
  const gearLegal = (...args) => api.gearLegal(...args);
  const getStats = (...args) => api.getStats(...args);
  const offhandItem = (...args) => api.offhandItem(...args);
  const canOffhand = (...args) => api.canOffhand(...args);
  const equippedRelicDefs = (...args) => api.equippedRelicDefs(...args);
  const equipCap = (...args) => api.equipCap(...args);
  const equipLv = (...args) => api.equipLv(...args);
  const canUpgrade = (...args) => api.canUpgrade(...args);
  const gearPrice = (...args) => api.gearPrice(...args);
  const relicCap = (...args) => api.relicCap(...args);

  function equipmentText(attrs){return Object.entries(attrs||{}).filter(([i,n])=>+i!==0&&+i!==2&&n>0).map(([i,n])=>'+'+n+' '+ATTR[+i]).join(' · ')}

  function strengthBadge(p){return `<div class="campsection"><strong>Fuerza de equipo: ${strengthUsed(p)} / ${strengthTotal(p)}</strong><small> · ${strengthFree(p)} libre(s) · arma ${pieceCost55(p,'weapon',p.weapon)} · armadura ${pieceCost55(p,'armor',p.gear?.armor??1)} · auxiliar ${pieceCost55(p,'offhand',gearValue(p,'offhand'))}. Desequipar devuelve los puntos.</small>${Object.keys(p.legacy55||{}).length?'<small>Las piezas de tu partida anterior conservan su coste hasta que las cambies.</small>':''}</div>`}

  function armText(p){return 'Arma en habilidades: +'+weaponPower(p,'strike')+' cuerpo a cuerpo / +'+weaponPower(p,null)+' a distancia / +'+weaponPower(p,'vortex')+' en área'}

  function gearSlotInfo(p,slot,value){if(slot==='weapon'){let w=WEAP[value],q={...p,weapon:+value,offhand:'none',gear:{...p.gear,relics:[]}};return {name:w[0],cost:WREQ[value]||0,detail:`+${scaleArm(w[1],w[2]===1)} básico · ${armText(q)} · ${w[3]} mano(s)`,extra:[w[4],equipmentText(WEAPON_ATTRS[value])].filter((text,i)=>text&&(i===0||!w[4].includes(text))).join(' · ')}}if(slot==='armor'){let a=ARM[value];return {name:a.name,cost:a.req,detail:`Protección ${a.armor} · Durabilidad ${a.dur}`,extra:[a.actions?(a.actions>0?'+':'')+a.actions+' acción por turno'+(a.actions>0?' mientras esté intacta':''):'',(a.attrs?equipmentText(a.attrs)+' mientras esté intacta':'')].filter(Boolean).join(' · ')||'Sin efectos adicionales.'}}let o=OFFHAND[value];return {name:o.name,cost:o.req||0,detail:o.desc,extra:''}}

  function equipmentPicker(p,id,creation) {
    const key=(creation?'s':'c')+id, ui=api.getPickerState()[key]||{}, slot=ui.slot;
    let html=`<div class="campsection gear-picker"><h3>${creation?'Último paso · Equipamiento':'Equipamiento'}</h3>${strengthBadge(p)}<small>Selecciona una pieza para cambiarla. El coste de Fuerza se comparte entre las tres ranuras.</small>`;
    for (const k of ['armor','weapon','offhand']) {
      const v=gearValue(p,k), a=gearSlotInfo(p,k,v);
      const locked=k==='offhand'&&WEAP[p.weapon][3]===2;
      html+=`<button type="button" class="gear-summary ${slot===k?'selected':''}" data-gear-open="${key},${k}" ${locked?'disabled':''} aria-expanded="${slot===k}"><span><small>${{armor:'Armadura',weapon:'Arma principal',offhand:'Mano secundaria'}[k]}</small><strong>${esc(locked?'Ocupada por arma de dos manos':a.name)}</strong><small>${esc(a.detail)}${k==='armor'&&p.armorBroken&&!(p.armorDur>0)?' · Rota':''}</small></span><b>${pieceCost55(p,k,v)} F ${slot===k?'▴':'▾'}</b></button>`;
      if(slot!==k||locked)continue;
      const hands=ui.hands??(k==='weapon'?WEAP[p.weapon][3]:1);
      let cost=ui.cost??a.cost;
      let entries=k==='weapon'?WEAP.map((_,i)=>i).filter(i=>(showWeapon(i)||ownsGear(p,'weapon:'+i))&&weaponClassOK(p,i)&&WEAP[i][3]===hands):k==='armor'?ARM.map((_,i)=>i).filter(i=>ARM[i].unique?ownsGear(p,'armor:'+i):ARM!==realArmor||visibleArmor(i)||(!creation&&api.getState().stock.armor.includes(i))):Object.keys(OFFHAND).filter(showOffhand);
      const costOf=i=>k==='weapon'?WREQ[i]:k==='armor'?ARM[i].req:OFFHAND[i].req;
      // «Libre» es una acción de desequipar, no un grado de equipo auxiliar.
      const freeHand=creation&&k==='offhand';
      if(creation)entries=entries.filter(i=>isStartingEquipmentCost(costOf(i))&&!(freeHand&&i==='none'));
      const costs=[...new Set(entries.map(costOf))].sort((a,b)=>a-b);
      if(!costs.includes(cost))cost=costs[0];

      html+='<div class="gear-options">';
      if(k==='weapon') {
        html+=`<div class="gear-filters">${[1,2].map(n=>`<button type="button" data-gear-hands="${key},${n}" class="${hands===n?'selected':''}">${n===1?'Una mano':'Dos manos'}</button>`).join('')}</div>`;
      }
      html+='<div class="gear-filters">';
      if(freeHand) {
        html+=`<button type="button" data-gear-pick="${key},offhand,none" ${gearLegal(p,k,'none',creation)?'':'disabled'}>${v==='none'?'Mano libre ✓':'Dejar mano libre'}</button>`;
      }
      html+=costs.map(n=>`<button type="button" data-gear-cost="${key},${n}" class="${cost===n?'selected':''}">${n} F</button>`).join('');
      html+='</div><div class="gear-list">';
      html+=entries.filter(i=>costOf(i)===cost).map(i=>{
        const o=gearSlotInfo(p,k,i);
        const allowed=gearLegal(p,k,i,creation);
        const owned=k!=='armor'||creation||ARM[i].unique||api.getState().stock.armor.includes(+i);
        const selected=String(i)===String(v);
        return `<button type="button" data-gear-pick="${key},${k},${i}" class="gear-choice ${selected?'selected':''}" ${allowed?'':'disabled'}><strong>${esc(o.name)}${selected?' ✓':''}</strong><small>${esc(o.detail)}</small>${o.extra?`<small>${esc(o.extra)}</small>`:''}${!owned?'<small>Disponible en el mercader</small>':!allowed?'<small>Fuerza insuficiente</small>':''}</button>`;
      }).join('')||'<small>No hay modelos de esta categoría.</small>';
      html+='</div></div>';
    }
    return html+`<div class="stats" style="margin-top:8px"><span>Daño básico ${getStats(p).dmg}</span><span>${armText(p)}</span><span>P/D ${getStats(p).armor}/${getStats(p).dur}</span></div></div>`;
  }

  function equipmentExtra(p,id,creation) {
    const w=WEAP[p.weapon], off=offhandItem(p);
    const entries=Object.entries(OFFHAND).filter(([k,v])=>(showOffhand(k)||k===p.offhand)&&(!creation||isStartingEquipmentCost(v.req||0)));
    return `<small>${esc(w[4])} · ${armText(p)}</small><label>Mano secundaria<select data-offhand="${id}" ${w[3]===2?'disabled':''}>${entries.map(([k,v])=>`<option value="${k}" ${off===v?'selected':''} ${!canOffhand(p,k)?'disabled':''}>${v.name}${creation&&k==='none'?'':' · F '+(v.req||0)}${equipmentText(v.attrs)?' · '+equipmentText(v.attrs):''}</option>`).join('')}</select></label><small>${w[3]===2?'Esta arma ocupa ambas manos.':esc(off.desc)}</small>${strengthBadge(p)}`;
  }

  function baseGearControls(p){
 const equipped=equippedRelicDefs(p);
 return `<small>Fuerza: mejoras hasta +${equipCap(p)} por pieza.</small>${['weapon','armor'].map(k=>`<div class="itemrow"><span>${k==='weapon'?'Arma':'Armadura'} +${equipLv(p,k)}</span><button data-gearup="${p.id},${k}" ${canUpgrade(p,k)?'':'disabled'}>Mejorar · ${gearPrice(p,k)} ◈</button></div>`).join('')}<h3 class="campsection">Reliquias (${equipped.length}/${relicCap(p)})</h3><small>${equipped.map(r=>r.icon+' '+r.name).join(' · ')||'Ninguna equipada'}</small><button class="smallbtn" data-open-relics>Administrar reliquias</button>`
}

  function gearControls(p){return baseGearControls(p).replace(/^.*?(?=<h3 style="margin-top:10px">Reliquias)/s,'');};

  return {equipmentText,strengthBadge,armText,gearSlotInfo,equipmentPicker,equipmentExtra,gearControls};
}
