import { ULTIMATE_LEVEL } from '../data/player-progression.mjs';
// Presentacion del repertorio y aprendizaje de habilidades.
// Las operaciones de aprendizaje pertenecen al motor.
import { NO_BUILD_ADVICE } from './build-advice.mjs';

export function createSkillViews(api) {
  const advice = api.advice ?? NO_BUILD_ADVICE;
  const S = api.S;
  const BA25 = api.BA25;
  const EN37 = api.EN37;
  const ULT = api.ULT;
  const skillPool = (...args) => api.skillPool(...args);
  const wisdomFree = (...args) => api.wisdomFree(...args);
  const wisdom = (...args) => api.wisdom(...args);
  const rank = (...args) => api.rank(...args);
  const skillCost = (...args) => api.skillCost(...args);
  const canRank = (...args) => api.canRank(...args);
  const isUlt = (...args) => api.isUlt(...args);
  const rankedFVCost = (...args) => api.rankedFVCost(...args);
  const skillDescription = (...args) => api.skillDescription(...args);
  const rangePreview = (...args) => api.rangePreview(...args);
  const freeElement = (...args) => api.freeElement(...args);
  const specs = (...args) => api.specs(...args);

  function baseWisdomUI(p,id,creation){let keys=advice.sort(p,'skill',skillPool(p));const reserve=wisdomFree(p)>0?`<p class="build-reserve" role="status">Quedan ${wisdomFree(p)} puntos de habilidad sin gastar: puedes reservarlos.</p>`:'';return `<div class="campsection spellbook"><div class="flex between"><h3>Puntos de habilidad · Habilidades</h3><span class="badge wisdom">${wisdomFree(p)} / ${wisdom(p)} disponibles</span></div><small>${p.cls==='mistico'?'Vínculo e Imitar cuestan 1 PA cada una. Reserva Sabiduría para copiar técnicas de mayor rango.':`Cada nivel cuesta su número en puntos de habilidad, del 1 al 5. Definitivas: nivel ${ULTIMATE_LEVEL}, 3 PA, elige solo una.`} ${creation?'Elige al menos una habilidad.':'Puedes aprender o mejorar en el refugio.'}</small>${reserve}${keys.map(k=>{const build=advice.card(p,id,'skill',k);let n=rank(p,k),cost=skillCost(p,k),ok=canRank(p,k)&&wisdomFree(p)>=cost,tag=isUlt(k)?'Definitiva':p.cls==='aruspice'?(['lash','wounds','agony','fury','scratch','tearFlesh','bloodPrice','radTransfusion','radTempt'].includes(k)?'Pecado':'Virtud'):'Técnica';return `<div class="spell-card ${n?'learned':''} ${tag==='Pecado'?'dark-spell':''}" ${build.attributes}><div class="flex between"><strong>${S[k][0]}</strong><span class="badge">${tag} · ${rankedFVCost(p,k)} FV</span></div><small>${skillDescription(p,k)}${rangePreview(p,k)}</small><div class="flex between"><span class="muted">${isUlt(k)?(n?(p.level<ULTIMATE_LEVEL?'Aprendida · utilizable a nivel '+ULTIMATE_LEVEL:'Definitiva elegida'):p.level<ULTIMATE_LEVEL?'Requiere nivel '+ULTIMATE_LEVEL+' · 3 PA':ULT.some(u=>rank(p,u))?'Ya elegiste otra definitiva':'No aprendida · 3 PA'):n?(p.cls==='mistico'?'Aprendida':'Nivel '+n+' / '+(api.maxRank?.(k)??5)):'No aprendida'}</span><div class="flex">${(creation||wisdomFree(p)<0)&&n&&!(p.cls==='conjurador'&&freeElement(p,k)&&n===1)?`<button class="smallbtn" data-wisdom="${id},${k},-1" aria-label="Liberar nivel de ${S[k][0]}">−</button>`:''}${canRank(p,k)?`<button class="smallbtn" data-wisdom="${id},${k},1" ${ok?'':'disabled'}>${n?'Mejorar a '+cost:'Aprender'} · ${cost} PA${rankedFVCost(p,k,n+1)>rankedFVCost(p,k,n)?' · +1 FV':n&&rankedFVCost(p,k,n+1)<rankedFVCost(p,k,n)?' · −1 FV':''}</button>`:''}</div></div>${build.notes}</div>`}).join('')}${advice.repertoire(p,id)}</div>`}

  function elementalWisdomUI(p,id,creation){if(p.cls!=='conjurador')return baseWisdomUI(p,id,creation);if(creation&&!specs(p).length)return `<div class="campsection"><h3>Sabiduría · Habilidades</h3><small>Elige primero tu especialización para desbloquear su técnica gratuita.</small>${advice.repertoire(p,id)}</div>`;return baseWisdomUI(p,id,creation).replace('Catálogo provisional. Las mejoras de nivel de esta clase se desarrollarán después.','La técnica de cada especialización se aprende gratis. Mejorarla cuesta Sabiduría. Aprende al menos una habilidad de Sabiduría (común o elemental).').replace(/· Sobre ti mismo/g,' · Personal')}

  function spectralWisdomUI(p,id,creation){return elementalWisdomUI(p,id,creation).replace(p.cls==='evocador'?'Catálogo provisional. Las mejoras de nivel de esta clase se desarrollarán después.':'\u0000','Éter · protección, resonancia, cristalización y espíritus.');}

  function arcaneWisdomUI(p,id,c){return spectralWisdomUI(p,id,c).replace(p.cls==='arcanista'?'Catálogo provisional. Las mejoras de nivel de esta clase se desarrollarán después.':'\u0000','Arcano · destrucción, espacio-tiempo, telequinesis y Abismo.');}

  function wisdomUI(p,...args){let h=arcaneWisdomUI(p,...args);return p.cls==='mistico'?h.replace('Catálogo provisional. Las mejoras de nivel de esta clase se desarrollarán después.','Reserva puntos sin gastar para Vínculo. Ambas técnicas requieren FV suficiente. Vínculo dura hasta el inicio de tu próximo turno. Imitar también dura hasta el inicio del próximo turno. Una copia sustituye a la otra.'):h}

  return {wisdomUI};
}
