// Decorador visual 2.5D del tablero táctico: arenas por capítulo, muros temáticos y estatuas con peana.
// No altera reglas ni eventos del motor; solo enriquece la presentación de cada casilla.

import { getArenaForStage, miniatureImagePath, resolveMiniature } from '../data/miniatures.mjs';
import { classThemeAttributes } from '../data/class-themes.mjs';
import { renderMiniatureSvg } from './miniature-art.mjs';
import { escapeHtml } from './battle-phases.mjs';

function wallVisual(kind) {
  const shapes = {
    ruin: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="14" width="28" height="20" rx="3" fill="#464d42" stroke="#859078" stroke-width="1.4"/><polygon points="8,14 16,6 28,10 34,14" fill="#5e6858"/><path d="M12 22 L20 26 L16 32" stroke="#1e241c" stroke-width="1.5" fill="none"/></svg>',
    pipe: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="12" width="30" height="18" rx="4" fill="#4c433b" stroke="#9e7a56" stroke-width="1.5"/><circle cx="14" cy="21" r="4" fill="#2b2520" stroke="#c8945c"/><circle cx="26" cy="21" r="4" fill="#2b2520" stroke="#c8945c"/></svg>',
    pillar: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="9" y="8" width="22" height="26" rx="3" fill="#544e45" stroke="#9c907c" stroke-width="1.5"/><rect x="6" y="6" width="28" height="6" rx="2" fill="#6b6357"/><rect x="6" y="30" width="28" height="5" rx="2" fill="#3a352f"/></svg>',
    forge: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="12" width="28" height="22" rx="3" fill="#3e2720" stroke="#cf6938" stroke-width="1.5"/><ellipse cx="20" cy="22" rx="8" ry="5" fill="#ff9442" opacity="0.78"/></svg>',
    monolith: '<svg viewBox="0 0 40 40" aria-hidden="true"><polygon points="10,35 14,6 26,6 30,35" fill="#283556" stroke="#7cb6ff" stroke-width="1.4"/><polygon points="20,12 24,20 20,28 16,20" fill="#98dcff" opacity="0.75"/></svg>'
  };
  return shapes[kind] || shapes.pillar;
}

function unitStatusTag(unit, active, isEnemy) {
  if (unit.sheep || unit.polymorph) {
    return 'OVEJA';
  }
  if (unit.suit37 || unit.exosuit) {
    return 'EXOTRAJE';
  }
  if (unit.wolf) {
    return 'LOBO';
  }
  if (unit.tiger) {
    return 'TIGRE';
  }
  if (unit.bear) {
    return 'OSO';
  }
  if (!isEnemy && active && (unit.fv || 0) > 0) {
    return 'AURA ACTIVA';
  }
  return '';
}

export function enhanceBattleBoard({ board, center, state, activeActor, at }) {
  if (!board || !center || !state) {
    return;
  }
  const arena = getArenaForStage(state.stage);
  center.dataset.arena = arena.id;
  center.style.setProperty('--arena-backdrop', `url('../${arena.backdrop}')`);
  center.style.setProperty('--arena-ambient', arena.ambient);
  center.style.setProperty('--arena-floor', arena.floorTint);
  board.dataset.arena = arena.id;

  let label = center.querySelector('.arena-banner');
  if (!label) {
    label = document.createElement('div');
    label.className = 'arena-banner';
    center.prepend(label);
  }
  label.textContent = arena.name;

  for (const tile of board.children) {
    const x = Number(tile.dataset.x);
    const y = Number(tile.dataset.y);
    tile.style.setProperty('--row-z', String(y + 2));

    if (tile.classList.contains('wall')) {
      tile.classList.add('tile--wall-25d');
      tile.innerHTML = `<span class="wall-prop" aria-hidden="true">${wallVisual(arena.wallKind)}</span>`;
      continue;
    }

    const unit = at?.(x, y);
    if (!unit || (unit.hp ?? 1) <= 0) {
      continue;
    }

    const isEnemy = Boolean(state.enemies?.includes(unit));
    const isFamiliar = Boolean(state.fam?.includes(unit));
    const side = isEnemy ? 'enemy' : isFamiliar ? 'familiar' : 'ally';
    const isActive = Boolean(activeActor && activeActor.id === unit.id);
    const miniature = resolveMiniature(unit, { isEnemy, isFamiliar });
    const status = unitStatusTag(unit, isActive, isEnemy);
    const hpLabel = unit.max ? `${unit.hp}/${unit.max}` : `${unit.hp}`;
    const shortName = String(unit.name || miniature.name).split(' · ')[0];
    const themeAttrs = classThemeAttributes(unit);

    // Conservar posibles insignias de minas/granadas/coordenadas del motor
    const preserved = [...tile.querySelectorAll('.coord, small[style]')].map(el => el.outerHTML).join('');
    tile.classList.add('tile--statue', `tile--side-${side}`);
    if (isActive) {
      tile.classList.add('tile--active-actor');
    }
    tile.dataset.miniature = miniature.id;

    const imgPath = miniatureImagePath(miniature);
    const figureHtml = imgPath
      ? `<img class="statue-img" src="${escapeHtml(imgPath)}" alt="" decoding="async">`
      : renderMiniatureSvg(miniature, { side, active: isActive });

    tile.innerHTML = `${preserved}
      <div class="statue-figure statue-figure--${side} ${isActive ? 'is-active' : ''}" data-statue="${miniature.id}" ${themeAttrs}>
        ${figureHtml}
      </div>
      <div class="statue-plate statue-plate--${side} ${isActive ? 'is-active' : ''}" ${themeAttrs}>
        <span class="statue-plate__name">${escapeHtml(shortName)}</span>
        <span class="statue-plate__hp">♥ ${escapeHtml(hpLabel)} PS</span>
        ${status ? `<span class="statue-plate__tag">${escapeHtml(status)}</span>` : ''}
      </div>`;
    const imgEl = tile.querySelector('.statue-img');
    if (imgEl) {
      imgEl.onerror = () => {
        const holder = imgEl.parentElement;
        if (holder) {
          holder.innerHTML = renderMiniatureSvg(miniature, { side, active: isActive });
        }
      };
    }
  }
}
