// Fichas del grupo y coordinacion de controles compartidos.
import { classThemeAttributes } from '../data/class-themes.mjs';

export function createCampPartyView(api) {
  const {$, C, ATTR, actions} = api;
  const {getStats, portrait, esc, masteryHeal, conjMastery, masteryDesc, attrLabel, wisdomUI, talentUI, equipmentPicker, gearControls} = api;
  return function renderParty() {
    const state = api.getState();
    const document = api.getDocument();
    $('#campbody').innerHTML=`<div class="campgrid">${state.party.map(p=>{let c=C[p.cls],st=getStats(p);return `<section class="panel camp-hero" ${classThemeAttributes(p)}><div class="sheet48"><div><div class="flex"><div class="portrait">${portrait(p)}</div><div><h2 class="camp-hero__name">${esc(p.name)}</h2><small>${c.name} · Nivel ${p.level} · ${p.upgrade} atributos · ${p.tp} talentos</small></div></div><div class="stats" style="margin-top:10px"><span>PS ${st.hp}</span><span>FV ${st.fv}</span><span>Daño básico ${st.dmg}</span><span>Armadura ${st.armor} / ${st.dur}</span><span>Acciones ${st.actions}</span><span>Crítico cada ${st.critEvery} · +${st.crit}</span><span>Movimiento ${st.move}</span><span>Salvamentos ${st.saves}</span><span>Regen. PS +${st.hpRegen}</span><span>Daño general +${st.general}</span><span>Daño con armas ${st.weaponPower}</span><span>Penetración de habilidades ${st.penetration}</span><span>Astucia individual +${st.single} · área +${st.area}</span><span>Regen. FV +${st.regen}</span><span>Reducción ${st.reduction}</span>${p.cls==='aruspice'?`<span>Maestría: ${masteryHeal(p)} PS/turno</span>`:p.cls==='conjurador'?`<span>Maestría: +${conjMastery(p)} PS propios · +${conjMastery(p)} PS y daño de invocaciones</span>`:''}</div><div class="campsection"><h3>Maestría de clase</h3><small>${masteryDesc(p)}</small></div></div><div class="campsection"><h3>Atributos</h3><small>Valor base + equipo. Fuerza e Intelecto solo se obtienen mediante puntos de atributo.</small>${ATTR.map((a,i)=>`<div class="levelrow"><span>${a}</span><b>${attrLabel(p,i)}</b><button data-up="${p.id},${i}" ${p.upgrade?'':'disabled'}>+</button></div>`).join('')}</div></div><div>${wisdomUI(p,p.id,false)}</div><div>${talentUI(p,p.id,false)}</div><div>${equipmentPicker(p,p.id,false)}<div class="campsection">${gearControls(p)}</div></div></section>`}).join('')}</div>`;
    document.querySelectorAll('[data-equip]').forEach(button => button.onchange = () => {
      const [id,slot] = button.dataset.equip.split(',');
      const game = api.getState();
      actions.selectLegacyEquipment(game, game.party.find(p=>p.id===id), slot, button.value);
      api.save();
      api.refresh();
    });
    document.querySelectorAll('[data-gearup]').forEach(button => button.onclick = () => {
      const [id,slot] = button.dataset.gearup.split(',');
      api.upgradeGear(api.getState().party.find(p=>p.id===id), slot);
      api.save();
      api.refresh();
    });
    document.querySelectorAll('[data-up]').forEach(button => button.onclick = () => {
      const [id,index] = button.dataset.up.split(',');
      api.allocateUpgradePoint(api.getState().party.find(p=>p.id===id), +index, api.refresh);
    });
    api.bindTalents(false);
    api.bindWisdom(false);
    api.bindEquipmentExtra(false);
    api.renderCharacterNavigation(false);
    document.querySelectorAll('[data-open-relics]').forEach(button => button.onclick = () => {
      api.setTab('relics');
      api.refresh();
    });
  };
}
