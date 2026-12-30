// Proyecta el tablero táctico sin resolver acciones ni calcular su validez.
export function renderCombatTiles(p, selected, {
  at, valid, wall, face29, C, border50, portrait, icon50,
  painCount, clawCount, greatClawCount, herbalBreaksAt, esc, detail50, attack57, grassFields=[], attackSkill
}) {
  let tiles = '';
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 10; x++) {
      const t = at(x, y);
      const v = valid(p, selected, x, y);
      const attack = !v && selected === 'move' ? attackSkill?.(p, x, y) : null;
      const isWall = wall(x, y);
      const grass=!isWall&&grassFields.some(f=>Math.max(Math.abs(f.x-x),Math.abs(f.y-y))<=f.radius);
      const face = t ? face29(t) : null;
      const cls = face?.id.startsWith('p') ? C[face.cls] : null;
      const token = t ? `<span class="token ${face.id.startsWith('e')?'enemy':t.id.startsWith('f')?'familiar':''}" style="--class:${cls?.color||'#8bd9a3'}${border50(face)}">${
        cls?portrait(face):face.id.startsWith('e')?icon50(face):t.herbal?'✿':t.icon||'◆'
      }<b>${t.hp}</b>${
        t.id.startsWith('e')&&(painCount(t)||t.fury||clawCount(t)||greatClawCount(t))?`<em class="effect-chip">${t.fury?'! ':''}${painCount(t)?'✦'+painCount(t):''}${clawCount(t)?' ⚔'+clawCount(t):''}${greatClawCount(t)?' ✴'+greatClawCount(t):''}</em>`:''
      }</span>` : '';
      tiles += `<button class="tile ${isWall?'wall':''}${grass?' rad-grass':''} ${v?(selected==='move'?'move':'target'):''}${attack?'target attack':''} ${t===p?'current':''} ${
        v&&['move','bird'].includes(selected)&&herbalBreaksAt(p,x,y)?'herb-break':''
      }" data-x="${x}" data-y="${y}"${attack?` data-attack="${attack}"`:''} title="${
        v&&['move','bird'].includes(selected)&&herbalBreaksAt(p,x,y)?'La Herbal se marchitará · ':''
      }${grass?'Campo de hierba · ':''}${esc(
        t?t.name+detail50(t)+(face!==t?' · apariencia de '+face.name:'')+' · '+t.hp+' PS'+(t.id.startsWith('e')?' · daño '+attack57(t)+' · alcance '+(t.range||1)+(painCount(t)?' · Sufrimiento '+painCount(t):'')+(t.fury?' · Furia: próximo ataque contra su bando':'')+(clawCount(t)?' · Arañazo ×'+clawCount(t):'')+(greatClawCount(t)?' · Zarpazo ×'+greatClawCount(t):''):''):((x+1)+','+(y+1))
      )}" aria-label="${esc((t?.name||'Casilla')+' '+(x+1)+','+(y+1))}">${(x===0||y===0)?`<span class="coord">${x===0?y+1:x+1}</span>`:''}${token}</button>`;
    }
  }
  return tiles;
}

export function bindCombatTiles(document, act) {
  document.querySelectorAll('[data-x]').forEach(button => {
    button.onclick = () => act(+button.dataset.x, +button.dataset.y);
  });
}
