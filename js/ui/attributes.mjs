// Presentacion de atributos y estadisticas.
// El motor conserva las reglas y los calculos.
export function createAttributeViews(api) {
  const {ATTR, ADESC} = api;
  const equipmentBonus = (...args) => api.equipmentBonus(...args);
  const traitAttribute = (...args) => api.traitAttribute(...args);
  const getStats = (...args) => api.getStats(...args);
  const masteryHeal = (...args) => api.masteryHeal(...args);
  const conjMastery = (...args) => api.conjMastery(...args);
  const remaining = (...args) => api.remaining(...args);
  const evMastery = (...args) => api.evMastery(...args);
  const acStarCount = (...args) => api.acStarCount(...args);
  const talRank = (...args) => api.talRank(...args);
  const devotionRest = (...args) => api.devotionRest(...args);
  const cjAdaptBonus = (...args) => api.cjAdaptBonus(...args);
  const partyAura = (...args) => api.partyAura(...args);
  const synergy = (...args) => api.synergy(...args);

  function baseAttributeLabel(p,i){let b=equipmentBonus(p,i),book=p.bookAttrs?.[i]||0,trait=traitAttribute(p,i);return `${p.attrs[i]}${b?` <small class="gear-bonus">+${b} equipo</small>`:''}${book?` <small class="gear-bonus">+${book} libro</small>`:''}${trait?` <small class="gear-bonus">+${trait} rasgo</small>`:''}`}

  function baseMasteryDescription(p){if(p.cls==='encantador')return 'Sobremarcha · Al comenzar tu turno ganas una carga por cada 3 de Maestría. Encantar no genera cargas. Cada 3 cargas ganas una acción física para golpear cuerpo a cuerpo, lanzar una arrojadiza normal o recoger piedras. Conservas el sobrante. Cada 3 puntos de Maestría también añaden 1 de daño a las armas que encantas y 1 de durabilidad a las armaduras que encantas.';if(p.cls==='barbaro')return 'Presencia bélica · Cada 3 puntos de Maestría aportas +1 de daño directo a todo el grupo, incluido tú. Se acumula entre bárbaros y cesa si caes o agotas el Aura.';return p.cls==='aruspice'?'Cada 3: sana 1 PS al aliado vivo herido con menos PS en movimiento +1, incluido tú, al inicio del turno. Reevalúa cada punto y sortea los empates. Sin coste.':p.cls==='conjurador'?'Cada 3: +1 PS máximo para ti; +1 PS máximo y +1 daño básico para cada familiar o cabeza de hidra. También +1 al Latigazo de las cabezas.':ADESC[8]}

  function basePreviewStats(p){let t=getStats(p);return `<div class="stats live-stats"><span>❤️ PS ${t.hp}</span><span>FV ${t.fv}</span><span>Mov. ${t.move}</span><span>Alc. distancia ${t.move+1}</span><span>Acciones ${t.actions}</span><span>Salvamentos ${t.saves}</span><span>Durabilidad máx. ${t.dur}</span><span>Daño básico ${t.dmg}</span><span>Regen. PS +${t.hpRegen}</span><span>Daño general +${t.general}</span><span>Daño con armas ${t.weaponPower}</span><span>Penetración de habilidades ${t.penetration}</span><span>Astucia individual +${t.single} · área +${t.area}</span><span>Regen. FV +${t.regen}</span><span>Crítico cada ${t.critEvery} · +${t.crit}</span><span>Reliquias ${t.relicSlots}</span>${p.cls==='aruspice'?`<span>Maestría: ${masteryHeal(p)} PS/turno</span>`:p.cls==='conjurador'?`<span>Maestría: +${conjMastery(p)} PS propios · +${conjMastery(p)} PS y daño de invocaciones</span>`:''}</div>`}

  function allocationUI(p,i){return `<div class="campsection alloc"><div class="flex between"><h3>Atributos iniciales</h3><span class="badge ${remaining(p)?'notice':''}">${remaining(p)} / 5 disponibles</span></div><div class="point-track">${Array.from({length:5},(_,j)=>`<i class="${j<5-remaining(p)?'filled':''}"></i>`).join('')}</div>${ATTR.map((a,j)=>`<div class="alloc-row"><div><strong>${a}</strong><small>${j===8?masteryDesc(p):ADESC[j]}</small></div><button data-alloc="${i},${j},-1" aria-label="Reducir ${a}" ${p.attrs[j]?'':'disabled'}>−</button><b>${attrLabel(p,j)}</b><button data-alloc="${i},${j},1" aria-label="Aumentar ${a}" ${remaining(p)?'':'disabled'}>+</button></div>`).join('')}<button class="smallbtn" data-reset="${i}">Reiniciar puntos</button><h3 style="margin-top:12px">Estadísticas resultantes</h3>${previewStats(p)}</div>`}

  function spectralMasteryDescription(p){return p.cls==='evocador'?'Cada 3: +1 daño de detonaciones de Resonancia, +1 protección y +1 durabilidad de la armadura equipada.':baseMasteryDescription(p);}

  function spectralPreviewStats(p){let html=basePreviewStats(p);return p.cls==='evocador'?html.slice(0,-6)+'<span>Maestría: +'+evMastery(p)+' daño de Resonancia · +'+evMastery(p)+' protección y durabilidad</span></div>':html;}

  function arcaneMasteryDescription(p){return p.cls==='arcanista'?'Cada 3 de Maestría: +1 daño directo en el primer ataque con habilidad individual del turno. No se aplica a áreas ni a golpes normales.':spectralMasteryDescription(p)}

  function arcanePreviewStats(p){let html=spectralPreviewStats(p);return p.cls==='arcanista'?html.slice(0,-6)+'<span>Maestría: '+acStarCount(p)+' daño directo en primera habilidad individual/turno</span></div>':html}

  function previewStats(p){let h=arcanePreviewStats(p),extra=[];if(talRank(p,'devotion'))extra.push('Devoción: +'+devotionRest(p)+' FV al descansar');const affinity=ATTR.map((name,i)=>({name,value:cjAdaptBonus(p,i)})).filter(a=>a.value);if(affinity.length)extra.push('Especializaciones: '+affinity.map(a=>'+'+a.value+' '+a.name).join(' · '));return extra.length?h.slice(0,-6)+extra.map(x=>'<span>'+x+'</span>').join('')+'</div>':h}

  function masteryDesc(p) {
    return p.cls==='mistico'?'Cada 3 de Maestría recuperas 1 FV por ataque básico o lanzamiento de arrojadiza.':arcaneMasteryDescription(p);
  }

  function attrLabel(p,i){let b=partyAura(p,i);const extra=synergy(p,i);const affinity=cjAdaptBonus(p,i);return baseAttributeLabel(p,i)+(affinity?' <small class="gear-bonus">+'+affinity+' Especializaciones</small>':'')+(extra?' <small class="gear-bonus">+'+extra+(i===9?' Potencia física':' Ingenio')+'</small>':'')+(b?' <small class="gear-bonus">+'+b+' Aura</small>':'')}

  return {attrLabel, masteryDesc, previewStats, allocationUI};
}
