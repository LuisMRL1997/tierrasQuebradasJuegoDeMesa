// Indicadores de estados de unidades y zonas del tablero.

function findTile(document, {x,y}) {
  return document.querySelector(`[data-x="${x}"][data-y="${y}"]`);
}

export function markBurns({document,state,alive,pendingBurn}) {
  for (const unit of state.enemies.filter(alive)) {
    const damage = pendingBurn(unit);
    if (!damage) continue;
    const tile = findTile(document,unit);
    if (!tile) continue;
    tile.title += ' · Quemaduras: '+damage+' daño pendiente';
    const token = tile.querySelector('.token');
    if (token) {
      const chip = document.createElement('em');
      chip.className = 'effect-chip';
      chip.textContent = '🔥'+damage;
      token.appendChild(chip);
    }
  }
}

export function markAir({document,state,alive}) {
  for (const zone of state.airZones || []) {
    for (let y = Math.max(0,zone.y-1); y <= Math.min(9,zone.y+1); y++) {
      for (let x = Math.max(0,zone.x-1); x <= Math.min(9,zone.x+1); x++) {
        const tile = findTile(document,{x,y});
        if (!tile) continue;
        tile.style.outline = '2px solid #85c9eb';
        tile.style.outlineOffset = '-3px';
        tile.title += ' · Vórtice'+(x===zone.x&&y===zone.y?' (centro)':'');
      }
    }
  }
  for (const enemy of state.enemies.filter(alive)) {
    if (enemy.airDaze) {
      const tile = findTile(document,enemy);
      if (tile) tile.title += ' · Atontamiento: −'+enemy.airDaze+' movimiento y alcance';
    }
  }
}

export function markGeysers({document,state}) {
  for (const zone of state.geysers || []) {
    const tile = findTile(document,zone);
    if (tile) {
      tile.style.boxShadow = 'inset 0 0 0 3px #4fc4df';
      tile.title += ' · Géiser pendiente';
    }
  }
}

export function markWild({document,state,alive,wildPoisonTotal,wildNeuroTotal}) {
  const sumMap = (t, k) => Object.values(t?.[k] || {}).reduce((s, v) => s + (v?.count || 0), 0);
  for (const t of state.enemies.filter(alive)) {
    const tile = findTile(document,t);
    const blade = sumMap(t, 'wildBladePoison');
    const dart = sumMap(t, 'wildDartPoison');
    const effects = [
      wildPoisonTotal(t)?'Veneno ×'+wildPoisonTotal(t):'',
      blade?'Ponzoña ×'+blade:'',
      dart?'Dardo ×'+dart:'',
      wildNeuroTotal(t)?'Neurotoxina ×'+wildNeuroTotal(t):'',
      t.wildParasite?'Parásito':'',
      t.armorDur?'Armadura '+t.armor+' / durabilidad '+t.armorDur:''
    ].filter(Boolean);
    if (tile && effects.length) {
      tile.title += ' · '+effects.join(' · ');
      if (wildPoisonTotal(t)||blade||dart||wildNeuroTotal(t)||t.wildParasite) {
        const token = tile.querySelector('.token');
        const chip = document.createElement('em');
        chip.className = 'effect-chip';
        chip.style.cssText = 'background:#456d24;bottom:2px;top:auto';
        chip.textContent = [
          wildPoisonTotal(t)?'V'+wildPoisonTotal(t):'',
          blade?'Po'+blade:'',
          dart?'D'+dart:'',
          wildNeuroTotal(t)?'N'+wildNeuroTotal(t):'',
          t.wildParasite?'P':''
        ].filter(Boolean).join(' ');
        token?.append(chip);
      }
    }
  }
}

export function markNormality({document,state,alive,normFV,normMax}) {
  for (const e of state.enemies.filter(alive)) {
    const tile = findTile(document,e);
    if (!tile) continue;
    const info = [
      `FV ${normFV(e)}/${e.maxFV||0}`,
      normMax(e,'normHeal')?'Sanación −'+normMax(e,'normHeal'):'',
      normMax(e,'normNull')?'Sin magia':'',
      normMax(e,'normWeak')?'Daño mágico −'+normMax(e,'normWeak'):'',
      normMax(e,'normInterf')?'Coste mágico +'+normMax(e,'normInterf'):'',
      Object.keys(e.normMark||{}).length?'Inhibición':''
    ].filter(Boolean);
    tile.title += ' · '+info.join(' · ');
    if (info.length>1) {
      const chip = document.createElement('em');
      chip.className = 'effect-chip';
      chip.style.cssText = 'background:#657c9b;top:2px;bottom:auto';
      chip.textContent = info.slice(1).join(' · ');
      tile.querySelector('.token')?.append(chip);
    }
  }
}

export function markDistortion({document,allUnits,distCount}) {
  for (const t of allUnits()) {
    const n = distCount(t);
    const progress = Object.keys(t.distProgress||{}).length;
    if (!n&&!progress) continue;
    const tile = findTile(document,t);
    if (!tile) continue;
    tile.title += ' · Disformidad '+n+'/5'+(progress?' · Corrupción progresiva: +2 por turno':'');
    const chip = document.createElement('em');
    chip.className = 'effect-chip';
    chip.style.cssText = 'background:#774c94;bottom:2px;top:auto';
    chip.textContent = '☣ '+n+'/5'+(progress?' +2↻':'');
    tile.querySelector('.token')?.append(chip);
  }
}

export function markEther({document,state,p,selected,at,alive,evCorpse,evImmobile,vineBound}) {
  for (const t of [...state.party,...state.enemies,...state.fam]) {
    const tile = findTile(document,t);
    if (!tile) continue;
    if (!alive(t)&&!t.evCorpseUsed&&!at(t.x,t.y)&&(selected==='evraise'||selected==='evrevive')&&evCorpse(selected,t.x,t.y)===t) {
      const marker = document.createElement('span');
      marker.textContent = '☠';
      marker.style.color = '#74d6ac';
      tile.append(marker);
      tile.title += ' · Cadáver de '+t.name;
      continue;
    }
    if (!alive(t)) continue;
    const info = [
      t.evInnate?`Resonancia ×${t.evInnate}`:'',
      t.evShield?`Escudo ${t.evShield.prot}/${t.evShield.dur}${t.evShield.resonance?' · Resonancia ×'+t.evShield.resonance:''}`:'',
      t.evArmor?`Refuerzo +${t.evArmor.prot}/+${t.evArmor.dur}${t.evArmor.resonance?' · Resonancia ×'+t.evArmor.resonance:''}`:'',
      t.evWall&&t.evWallResonance?`Resonancia ×${t.evWallResonance}`:'',
      t.evCrystal?'Cristales ×'+t.evCrystal.count:'',
      t.evMist?'Niebla ×'+t.evMist:'',
      Object.keys(t.evRes||{}).length?'Resonancia ×'+Object.values(t.evRes).reduce((a,b)=>a+b.count,0):'',
      evImmobile(t)?'Inmóvil':'',
      t.evPreserve?'Preservación':'',
      t.evPossess?'Poseído':'',
      t.evPath?'Senda espectral':'',
      t.spFearHit?'Pavor: −'+Number(t.spFearHit)+' daño':'',
      t.spFearMove?'Pavor: −1 movimiento':'',
      p.spMarks?.[t.id]?'Materialización +'+p.spMarks[t.id]:'',
      vineBound(t)?'Parras ×'+Math.max(...Object.values(t.bindingVines)):'',
      t.bleedTurns?'Hemorragia ×'+t.bleedTurns:'',
      Object.keys(t.briarFire||{}).length?'Zarza ardiente':'',
      Object.keys(t.evMortify||{}).length?'Mortificado':'',
      Object.keys(t.evTear||{}).length?'Desgarro':''
    ].filter(Boolean);
    if (info.length) {
      tile.title += ' · '+info.join(' · ');
      const chip = document.createElement('em');
      chip.className = 'effect-chip';
      chip.style.cssText = 'background:#267c59;bottom:2px;top:auto';
      chip.textContent = info.join(' · ');
      tile.querySelector('.token')?.append(chip);
    }
  }
}

export function markArcane({document,state,p,alive,acNum}) {
  for (const e of state.enemies.filter(alive)) {
    const info = [
      acNum(e,p)?'Proyectiles ×'+acNum(e,p):'',
      e.acSheep?'Oveja':'',
      e.acSlow?.[p.id]?'Ralentizado':'',
      e.acGravity?'Gravedad':''
    ].filter(Boolean);
    if (info.length) {
      const tile = findTile(document,e);
      if (tile) {
        tile.title += ' · '+info.join(' · ');
        const chip = document.createElement('em');
        chip.className = 'effect-chip';
        chip.textContent = info.join(' · ');
        tile.querySelector('.token')?.append(chip);
      }
    }
  }
}

export function markChallenge({document,state,alive,challenged}) {
  for (const e of state.enemies) {
    if (e.disarmed26&&alive(e)) {
      const tile = findTile(document,e);
      if (tile) tile.title += ' · Desarmado';
    }
    if (e.baChallenge&&alive(e)&&challenged(e)) {
      const tile = findTile(document,e);
      if (tile) tile.title += ' · Provocado por '+challenged(e).name+' ('+e.baChallenge.turns+')';
    }
  }
}

export function markFrost({document,state,alive}) {
  for (const t of state.enemies.filter(alive)) {
    const info = [
      t.frostChill > 0 ? 'Enfriamiento (−1 mov.)' : '',
      t.root > 0 ? 'Inmovilizado' : ''
    ].filter(Boolean);
    if (!info.length) continue;
    const tile = findTile(document, t);
    if (!tile) continue;
    tile.title += ' · ' + info.join(' · ');
    const chip = document.createElement('em');
    chip.className = 'effect-chip';
    chip.style.cssText = 'background:#3b82a6;top:2px;bottom:auto';
    chip.textContent = t.frostChill > 0 ? '❄' : '🧊';
    tile.querySelector('.token')?.append(chip);
  }
}

export const combatMarkers = {
  markBurns, markAir, markGeysers, markWild, markFrost, markNormality,
  markDistortion, markEther, markArcane, markChallenge
};
