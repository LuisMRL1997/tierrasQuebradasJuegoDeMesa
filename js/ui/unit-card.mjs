import { classThemeAttributes, resolveClassTheme } from '../data/class-themes.mjs';
import { healthColor } from './health-color.mjs';
import { BARBARIAN_IRA_CAPACITY } from '../data/classes/barbaro/rules.mjs';

// Ficha de aliado y estados visibles. Las consultas de reglas se inyectan.
export function renderUnitCard(p, active, api) {
  const {
    state,C,ATTR,S,enchants32,partyAuraKeys,getStats,alive,portrait,
    esc,herbalMaintenanceBadge,conjMaintenanceBadge,masteryHeal,effectBadges,burnText,chaosCount,chaosChance,rank,
    talRank,evMastery,evNumb,evDebt,acVisionRange,acRawMove,acStarCount,acFade,rawFlesh,
    sacrificeBonus,sacrificeAbilityPower,symbiosis,swap29,echoRank,adapted,freePath,battlePresence,partyAura,iraRank,
    radius26,protect26,acR,rate35,scale41,cap45,boost44,hook38,combatRank,
    focusLimit,comboReady
  } = api;

  function baseCard(p,active){let st=getStats(p),c=C[resolveClassTheme(p).key];return `<div class="unit ${active?'active':''} ${alive(p)?'':'dead'}" ${classThemeAttributes(p)}><div class="flex"><div class="portrait" style="width:37px;height:37px">${portrait(p)}</div><div><strong>${esc(p.name)}</strong><br><small>${c?.name ? c.name+' · ' : ''}Nv. ${p.level}</small>${p.auraSpent?'<div class="burn-warning">Aura agotada hasta el próximo combate</div>':''}</div></div><div class="bar hp"><i style="width:${100*p.hp/st.hp}%;background:${healthColor(p.hp,st.hp)}"></i></div><small>Salud ${p.hp}/${st.hp}</small><div class="bar fv"><i style="width:${100*p.fv/st.fv}%"></i></div><small>Voluntad ${p.fv}/${st.fv} · ${p.actions} acc. · Mov. ${st.move} · Alc. ${st.move+1} · Regen. PS +${st.hpRegen} · Salv. ${p.saves}/${st.saves}</small>${p.radDeerMove?' <span class="badge">Ciervo: movimiento adicional</span>':''}${herbalMaintenanceBadge(p)}${p.cls==='aruspice'?` <span class="badge burn-pain" title="Sufrimiento propio permanente durante el combate">Sufrimiento ${p.burnPain||0} · Próximo sobreesfuerzo: ${burnText(p)}</span>`:''}${p.cls==='conjurador'?` <span class="badge chaos-mark" title="Inestabilidad acumulada durante el combate; probabilidad del siguiente sobreesfuerzo">Inestabilidad ×${chaosCount(p)} · Próximo riesgo: ${chaosChance(p)} %</span>`:''}${conjMaintenanceBadge(p)}${masteryHeal(p)?` <span class="badge" title="Sanación automática al inicio de su turno">Maestría: ${masteryHeal(p)} PS</span>`:''}${effectBadges(p)}${p.tiger?' <span class="badge">Tigre</span>':''}${p.bear?' <span class="badge">Oso · −'+(1+rank(p,'bear')+talRank(p,'wildAruspice'))+' daño</span>':''}${p.empower?' <span class="badge">Potenciación +'+p.empower+'</span>':''}${p.root?' <span class="badge">Atado</span>':''}${p.shield?' <span class="badge">Escudo '+p.shield+'</span>':''}</div>`}

  function etherCard(p,active){let html=baseCard(p,active);const protections=[p.evShield&&('Escudo · Resonancia '+(p.evShield.resonance||0)),p.evArmor&&('Refuerzo · Resonancia '+(p.evArmor.resonance||0))].filter(Boolean);if(protections.length)html=html.slice(0,-6)+protections.map(s=>'<span class="badge">'+s+'</span>').join('')+'</div>';if(p.cls!=='evocador')return html;return html.slice(0,-6)+' <span class="badge" title="Maestría de Éter">Maestría: +'+evMastery(p)+' Resonancia · +'+evMastery(p)+' protección y durabilidad</span> <span class="badge" title="Un punto por impacto enemigo; detona al terminar el turno">Resonancia '+(p.evInnate||0)+'</span> <span class="badge" title="Cada 5 cargas propias pierdes 5 acciones; cada FV faltante añade una carga">Entumecimiento '+evNumb(p)+'/5</span>'+(evDebt(p)||p.evFrozenTurn?' <span class="badge burn-pain">Congelado · '+evDebt(p)+' acciones pendientes'+(p.evFrozenTurn?' · sin acciones este turno':'')+'</span>':'')+'</div>';};

  function arcaneCard(p,a){let html=etherCard(p,a);if(p.cls==='arcanista')html=html.replace('Alc. '+(getStats(p).move+1),'Alc. '+acVisionRange(p,acRawMove(p)+1));return p.cls==='arcanista'?html.slice(0,-6)+' <span class="badge">Maestría: +'+acStarCount(p)+' daño directo individual</span> <span class="badge" title="−1 movimiento y alcance por carga; cada dos descansos o dos turnos sin sobreesfuerzo recuperas una">Desvanecimiento ×'+acFade(p)+'</span></div>':html};

  function echoCard(p,a){
   let html=arcaneCard(p,a),tags=[];
   if(p.cls==='aruspice')tags.push('Poder del sacrificio +'+sacrificeAbilityPower(p));
   if(rawFlesh(p))tags.push('Carne viva +'+p.level);if(sacrificeBonus(p))tags.push('Sacrificio +'+p.bloodPower);if(symbiosis(p))tags.push('Simbiosis +'+symbiosis(p));
   if(p.ecoNext)tags.push('Reflejo +'+p.ecoNext);
   if(p.ecoStars)tags.push('Estrellas ×'+p.ecoStars);
   if(swap29(p))tags.push('Intercambio · '+esc(p.copyEnemy.name));
   else if(p.copyEnemy&&echoRank(p,'ecoFriends'))tags.push('Falsa camaradería');
   else if(p.ecoAfter29?.round===state.round&&p.ecoAfter29)tags.push('Falsa camaradería · una fase');
   if(p.copyEnemy)tags.push('Protección +'+p.copyEnemy.armor+(echoRank(p,'ecoSpeed')?' · Agilidad +'+p.copyEnemy.agility:'')+(echoRank(p,'ecoSpeed')===2?' · Suerte +'+(p.copyEnemy.luck??(state.stage+1)):''));
   if(p.ecoSeen?.length&&echoRank(p,'ecoVar'))tags.push('Versatilidad +'+p.ecoSeen.length*echoRank(p,'ecoVar'));
   if(adapted(p))tags.push('Adaptación · '+C[adapted(p)].energy);
   for(let m of state.party)if(m.copyAlly===p.id)tags.push('Vínculo · '+esc(m.name));
   return tags.length?html.slice(0,-6)+tags.map(t=>'<span class="badge">'+t+'</span>').join('')+'</div>':html
  };

  function spectralCard(p,a){
   let html=echoCard(p,a),tags=[];
   if(p.evPath)tags.push('Espectral · +'+p.evPath.bonus+' movimiento · amenaza baja');
   if(p.spMarks&&Object.keys(p.spMarks).length)tags.push('Materialización ×'+Object.keys(p.spMarks).length);
   if(freePath(p,'evpath')&&rank(p,'evpath'))tags.push('Senda sin acción');
   return tags.length?html.slice(0,-6)+tags.map(t=>'<span class="badge">'+t+'</span>').join('')+'</div>':html
  };

  function auraCard(p,a){
   const h=spectralCard(p,a),bonus=battlePresence(p),tags=partyAuraKeys.map((k,i)=>{const n=partyAura(p,i);return n?'+'+n+' '+ATTR[i]:''}).filter(Boolean);
   if(bonus)tags.push('Presencia bélica +'+bonus+' daño');return tags.length?h.replace(/<\/div>$/,'<small class="gear-bonus">Auras · '+tags.join(' · ')+'</small></div>'):h
  };

  function completeCard(p,a){
   const parts=[];
   if(state?.phase==='battle'&&p.cls==='arcanista'){
    parts.push('Taquiones '+(p.acTachions||0)+'/5 · Sobrecarga '+(p.acOverload||0)+'/3');
   }
   if(state?.phase==='battle'&&p.cls==='barbaro'){
    parts.push('Ira '+(p.baIraPoints||0)+'/'+BARBARIAN_IRA_CAPACITY);
    if(p.baRageDamage)parts.push('Rabia +'+p.baRageDamage+' daño con armas');
    if(p.baFrenzyState){
     const names={baFrenzyCombat:'Combate',baFrenzyWar:'Guerra',baFrenzyChallenge:'Desafío'};
     parts.push('Frenesí de '+names[p.baFrenzyState.type]+' · '+p.baFrenzyState.turns+' turno(s) · '+p.baFrenzyState.consumed+' Ira');
    }
    if(p.baFuryBoost)parts.push('Furia potenciada');
    if(iraRank(p)===3){let c=getStats(p).critEvery;parts.push(p.baIraCrit?'Crítico listo':'Crítico '+(p.attacks||0)%c+'/'+c)}
   }
    if(p.guard26&&!p.auraSpent&&alive(p))parts.push('Aura · '+p.guard26.left+' turnos · radio '+radius26(p,p.guard26.n));
   if(protect26(p))parts.push('Protección +'+protect26(p));
   if(p.rush26)parts.push('Adrenalina +'+p.rush26+' movimiento');
   if(acR(p,'acLock')&&rank(p,'acSlow')){
    const c=p.acLockState,e=state.enemies?.find(t=>t.id===c?.target&&alive(t));
    parts.push('Bloqueo temporal · '+(acR(p,'acLock')===3&&!c?.stunned?'Aturdimiento listo':e&&c.count?esc(e.name)+' '+c.count+'/3':'0/3'))
   }
   if(p.weapon32)parts.push(S[p.weapon32.k][0]+' '+p.weapon32.n+(p.weapon32.master47?' · +'+p.weapon32.master47+' daño':''));
   if(p.suit37)parts.push('Exotraje · '+p.suit37.hp+'/'+p.suit37.max+' PS · 3 protección');
   if(p.bullets37)parts.push('Tiempo bala · '+p.bullets37+' disparos');
   if(p.master37)parts.push('Obra maestra · +'+p.master37+' Agilidad, Versatilidad y Aguante');
   if(p.enRepair)parts.push('Robot de reparación · +'+rate35(p.enRepair.n)+'/turno · reserva '+Math.max(0,p.armorDur-getStats(p).dur)+'/'+p.enRepair.n);
   if(p.enShoulder)parts.push('Torreta de hombro · '+p.enShoulder.rounds32.length+' proyectiles');
   if(p.armor32)parts.push(S[p.armor32.k][0]+' · +'+scale41(p.armor32.n)+' '+enchants32[p.armor32.k][2]+(p.armor32.master47?' · +'+p.armor32.master47+' durabilidad':''));
   if(p.cls==='encantador'||p.drive46)parts.push('Sobremarcha · '+(p.drive46||0)+'/3');if(p.forge45)parts.push('Mejorar arma · +'+p.forge45+'/'+cap45(p));if(p.hot45)parts.push('Forja en caliente preparada');if(p.super32)parts.push('Superencantamiento · golpe ×'+p.super32/100+' + '+boost44(p)+' de daño');
   if(hook38(p))parts.push('Arpón · '+hook38(p).name+' · '+p.line38.left+' turno(s)');if(p.rollers32)parts.push('Patines · mover +'+p.rollers32);
   for(const [field,label] of Object.entries({heavy:'Armadura pesada',burn:'Quemadura',break:'Desmantelamiento',stunned:'Derribado',taunt:'Provocado',prison:'Prisión',disarm:'Desarmado',lock:'Arpón',mute:'Sin habilidades',debt:'Acción reducida',crystal:'Cristales',numb:'Entumecimiento',daze:'Atontado',gravity:'Gravedad',res:'Resonancia',tear:'Desgarro espiritual',mort:'Mortificar',wither:'Marchitamiento',flare:'Bengala'}))if(p[field+'62'])parts.push(label+(typeof p[field+'62']==='number'?' ×'+p[field+'62']:''));
   if(p.venom63)parts.push('Veneno · '+p.venom63.n+' PS × '+p.venom63.left);
   if(p.parasite63)parts.push('Parásito · '+p.parasite63.left);
   if(p.progress63)parts.push('Corrupción progresiva · '+p.progress63);
   if(p.marks63)parts.push('Disformidad ×'+p.marks63);
   if(p.pain61)parts.push('Sufrimiento enemigo ×'+p.pain61);
   if(p.bleed61)parts.push('Desgarro · '+p.bleed61);
   if(p.fury61)parts.push('Furia · próximo ataque normal contra un aliado');
   if(p.calm61)parts.push('Calma · −1 daño');
   if(p.berserk59)parts.push('Berserker · '+p.berserk59+' físicas con bono cuerpo a cuerpo');
   if(p.bone31)parts.push('Armadura ósea +'+p.bone31);
   if(p.haven31)parts.push('Santuario · '+p.haven31.left);
   if(p.sleep31)parts.push('Hibernación');
   if(p.divine31)parts.push('Escudo divino');
   if(p.final31)parts.push('Sacrificio final · '+p.final31);
   if(p.fallen31)parts.push('Sacrificio irreversible');
   if(p.stamp25)parts.push('Estampida · movimiento +5');
   if(p.baDirector)parts.push('Grito adicional');
   if(p.baOrch)parts.push('Orquesta +'+p.baOrch+' Astucia');
   if(p.hymnBonus)parts.push('Himno +'+p.hymnBonus);
   if(p.baSongs&&combatRank(p,'baSymphony'))parts.push('Sinfonía +'+p.baSongs*combatRank(p,'baSymphony'));

   if(combatRank(p,'baFocus'))parts.push('Concentración '+(p.baFocusCount||0)+'/'+focusLimit(p));
   if(p.baAim)parts.push('Puntería letal lista');
   if(p.baReady)parts.push('Preparación activa');
   if(p.baCry)parts.push('Grito +'+p.baCry);
   if(p.baGuard)parts.push('Intervención · '+esc(state.party.find(q=>q.id===p.baGuard.id)?.name||''));
   const target=state?.enemies?.find(t=>comboReady(p,t));
   if(target)parts.push('Paliza · '+esc(target.name));
   let h=auraCard(p,a);return parts.length?h.replace(/<\/div>$/,'<small class="gear-bonus">'+parts.join(' · ')+'</small></div>'):h
  };

  return completeCard(p, active);
}
