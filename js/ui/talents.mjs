// Presentacion de talentos y especializaciones.
// Las operaciones de aprendizaje pertenecen al motor.
import { NO_BUILD_ADVICE } from './build-advice.mjs';

export function createTalentViews(api) {
  const advice = api.advice ?? NO_BUILD_ADVICE;
  const TAL = api.TAL;
  const RT = api.RT;
  const SIGN = api.SIGN;
  const EV_TAL = api.EV_TAL;
  const talentOptions = (...args) => api.talentOptions(...args);
  const initialTalent = (...args) => api.initialTalent(...args);
  const hasTalent = (...args) => api.hasTalent(...args);
  const canTalent = (...args) => api.canTalent(...args);
  const specs = (...args) => api.specs(...args);
  const specLimit = (...args) => api.specLimit(...args);
  const stormRank = (...args) => api.stormRank(...args);

  function baseTalentUI(p,id,creation){const ks=advice.sortFamilies(p,talentOptions(p));if(!ks.length)return '';return `<div class="campsection"><div class="flex between"><h3>Talentos</h3><span class="badge">${creation?(initialTalent(p)?'1 / 1 elegido':'0 / 1 elegido'):p.tp+' disponibles'}</span></div><small>${creation?'Elige uno. Puedes cambiarlo antes de comenzar.':'Cada nivel concede un punto. Cada mejora requiere el nivel anterior y un punto.'}</small>${ks.filter(k=>!creation||k!=='enFeedback'&&k!=='ecoSwap'&&!/[2345]$/.test(k)).map(k=>{const build=advice.card(p,id,'talent',k),v=TAL[k],owned=hasTalent(p,k),ok=creation&&(api.levelMet?.(p,k)??true)||!creation&&(!owned&&p.tp>0&&canTalent(p,k));return `<div class="talent ${owned?'learned':''}" ${build.attributes} style="${/[2345]$/.test(k)?'margin-left:16px':''}"><div><strong>${v[0]}${RT[k]?.[2]?' I':''}</strong><small>${k==='signature'?SIGN[p.cls]:v[1]}</small>${creation?(RT[k]||[]).slice(2).map((text,index)=>text?`<small>${['II','III','IV','V'][index]}: ${text}</small>`:'').join(''):''}${build.notes}</div><button data-talent="${id},${k}" ${ok?'':'disabled'}>${owned?'✓':creation?'Elegir':'+'}</button></div>`}).join('')}</div>`}

  function specializationTalentUI(p,id,creation){let h=baseTalentUI(p,id,creation);if(p.cls==='conjurador')h=h.replace('<h3>Talentos</h3>',`<h3>Talentos y especializaciones</h3><span class="badge">${specs(p).length}/${specLimit(p)} elementos</span>`).replace('</small>',' · Nuevas plazas en niveles 4 y 7; Tempestad obligatoria en 10.</small>');return h}

  function confluenceTalentUI(p,id,creation){let h=specializationTalentUI(p,id,creation);if(p.cls==='conjurador')h+=`<small>Confluencia: ${specs(p).length>=2?1+stormRank(p,'stormFlow')+' combinación(es) por turno':'se desbloquea con el segundo elemento'}. Vínculos principales: ${1+stormRank(p,'multiBond')}. ${hasTalent(p,'tempestSpec')?'Dragón desbloqueado.':p.level>=10?'Completa tres elementos para elegir Tempestad.':'Tempestad: nivel 10.'}</small>`;return h}

  function spectralTalentUI(p,id,creation){if(p.cls!=='evocador')return confluenceTalentUI(p,id,creation);let h=confluenceTalentUI(p,id,creation);if(creation)for(const [k,v] of Object.entries(EV_TAL))if(v[2])h=h.replace(`<small>${v[1]}</small>`,`<small>${v[1]}</small><small>II: ${v[2]}</small>`);return h}

  function talentUI(p,id,c){let h=spectralTalentUI(p,id,c);return c&&p.cls==='evocador'?h.replace(EV_TAL.evStrike[2],EV_TAL.evStrike[2]+' III: '+TAL.evStrike3[1]):h}

  return {talentUI};
}
