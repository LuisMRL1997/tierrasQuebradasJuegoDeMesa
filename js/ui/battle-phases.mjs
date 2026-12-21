// Proyecciones puras del flujo de fases del combate táctico.
// No altera reglas ni ejecuta acciones; delega siempre en los botones reales del motor.

const SUPPORT_SKILLS = new Set(['rest', 'repair', 'collectStones']);

export const BATTLE_PHASES = [
  { key: 'start', icon: '✦', label: 'INICIO · Recarga de FV', clickable: false },
  { key: 'move', icon: '👣', label: 'MOVIMIENTO', clickable: true },
  { key: 'action', icon: '⚔', label: 'ACCIÓN · Combate', clickable: true },
  { key: 'reaction', icon: '✨', label: 'REACCIÓN · Aura', clickable: true },
  { key: 'end', icon: '⌛', label: 'FIN DE TURNO', clickable: true }
];

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function inferBattlePhase({ currentSkill, actionsLeft, physicalLeft, hasMoveTiles }) {
  if ((actionsLeft || 0) <= 0 && (physicalLeft || 0) <= 0) {
    return 'end';
  }
  if (currentSkill === 'move') {
    return 'move';
  }
  if (SUPPORT_SKILLS.has(currentSkill)) {
    return 'reaction';
  }
  if (currentSkill) {
    return 'action';
  }
  return hasMoveTiles ? 'move' : 'action';
}

export function classifyCombatButtons(buttons, currentSkill) {
  let moveBtn = null;
  const combat = [];
  const support = [];
  buttons.forEach((btn, idx) => {
    const skillKey = btn.dataset?.skill || '';
    const isItem = btn.matches?.('#tach,[data-item]') || Boolean(btn.dataset?.item);
    const rawTitle = btn.querySelector?.('strong')?.textContent?.trim()
      || btn.textContent?.trim().split('\n')[0]?.trim()
      || 'Acción';
    const rowLabel = rawTitle === 'Usar'
      ? btn.closest?.('.itemrow')?.querySelector?.('strong,span')?.textContent?.trim()
      : '';
    const title = rowLabel || rawTitle;
    const smalls = [...(btn.querySelectorAll?.('small') || [])]
      .map(el => el.textContent.trim())
      .filter(Boolean);
    const meta = smalls.join(' · ');
    const entry = {
      idx,
      skillKey,
      title,
      meta,
      active: Boolean(skillKey && skillKey === currentSkill) || btn.classList?.contains('selected'),
      disabled: Boolean(btn.disabled),
      element: btn
    };
    if (skillKey === 'move') {
      moveBtn = entry;
    } else if (SUPPORT_SKILLS.has(skillKey) || isItem) {
      support.push(entry);
    } else if (skillKey) {
      combat.push(entry);
    }
  });
  return { moveBtn, combat, support };
}

export function inferPlaybackPhase(event) {
  if (!event) {
    return 'start';
  }
  if (event.moved) {
    return 'move';
  }
  const delta = event.from !== undefined ? event.to - event.from : 0;
  if (delta > 0) {
    return 'reaction';
  }
  if (delta < 0 || event.target) {
    return 'action';
  }
  return 'start';
}

export function renderPhaseStepper({ activePhase, completedPhases = new Set(), isEnemy = false }) {
  const order = BATTLE_PHASES.map(p => p.key);
  const activeIdx = order.indexOf(activePhase);
  const arrowGlyph = isEnemy ? '←' : '→';
  const badgeText = isEnemy ? 'TURNO ENEMIGO' : 'FASE ACTUAL';
  const parts = BATTLE_PHASES.map((phase, idx) => {
    const isCurrent = phase.key === activePhase;
    const isDone = phase.key === 'start' || (!isCurrent && (completedPhases.has(phase.key) || idx < activeIdx));
    const stateClass = isCurrent ? 'is-active' : isDone ? 'is-done' : '';
    const badge = isCurrent ? `<span class="bp-node__tag">${badgeText}</span>` : '';
    const check = isDone && phase.key !== 'start' ? '<span class="bp-node__check" aria-hidden="true">✓</span>' : '';
    const arrow = idx < BATTLE_PHASES.length - 1 ? `<span class="bp-arrow" aria-hidden="true">${arrowGlyph}</span>` : '';
    if (!phase.clickable || isEnemy) {
      return `<div class="bp-node ${stateClass}" aria-current="${isCurrent ? 'step' : 'false'}">
        ${check}
        <span class="bp-node__icon" aria-hidden="true">${phase.icon}</span>
        <span class="bp-node__label">${escapeHtml(phase.label)}</span>
        ${badge}
      </div>${arrow}`;
    }
    return `<button type="button" class="bp-node ${stateClass}" data-battle-phase="${phase.key}" aria-pressed="${isCurrent}">
      ${check}
      <span class="bp-node__icon" aria-hidden="true">${phase.icon}</span>
      <span class="bp-node__label">${escapeHtml(phase.label)}</span>
      ${badge}
    </button>${arrow}`;
  });
  const sideClass = isEnemy ? 'battle-phases--enemy' : 'battle-phases--ally';
  const ariaLabel = isEnemy ? 'Fases del turno enemigo' : 'Fases del turno';
  return `<nav class="battle-phases ${sideClass}" aria-label="${ariaLabel}">${parts.join('')}</nav>`;
}

export function renderTurnOrderCard({ actor, nextActor, nextIsEnemy }) {
  const actorName = escapeHtml(actor?.name || 'Héroe');
  const nextName = escapeHtml(nextActor?.name || '—');
  const isEnemy = typeof nextIsEnemy === 'boolean' ? nextIsEnemy : Boolean(nextActor && (nextActor.side === 'enemy' || nextActor.enemy));
  const nextSide = nextActor ? (isEnemy ? 'Enemigo' : 'Aliado') : '';
  return `<div class="battle-order-card" aria-label="Orden de turno">
    <div class="battle-order-unit is-current">
      <small>TURNO ACTUAL</small>
      <strong>${actorName}</strong>
    </div>
    <span class="battle-order-arrow" aria-hidden="true">→</span>
    <div class="battle-order-unit">
      <small>SIGUIENTE</small>
      <strong>${nextName}${nextSide ? ` <em>(${nextSide})</em>` : ''}</strong>
    </div>
  </div>`;
}

function renderActionCards(entries, emptyText) {
  if (!entries.length) {
    return `<div class="bp-empty">${escapeHtml(emptyText)}</div>`;
  }
  return `<div class="bp-cards">${entries.map(item => `
    <button type="button" class="bp-card ${item.active ? 'is-selected' : ''}" data-proxy-btn="${item.idx}" ${item.disabled ? 'disabled' : ''}>
      <strong>${escapeHtml(item.title)}</strong>
      ${item.meta ? `<small>${escapeHtml(item.meta)}</small>` : ''}
    </button>`).join('')}</div>`;
}

export function findNearestTarget(actor, enemies = [], targetCoords = []) {
  if (!actor) {
    return null;
  }
  const dist = (x, y) => Math.max(Math.abs((actor.x ?? 0) - x), Math.abs((actor.y ?? 0) - y));
  const liveEnemies = enemies.filter(u => u && u.hp > 0);
  const inRangeKeys = new Set(targetCoords.map(c => `${c.x},${c.y}`));
  const inRangeEnemies = liveEnemies
    .filter(u => inRangeKeys.has(`${u.x},${u.y}`))
    .sort((a, b) => dist(a.x, a.y) - dist(b.x, b.y));
  if (inRangeEnemies.length) {
    const u = inRangeEnemies[0];
    return { name: u.name, hp: u.hp, x: u.x, y: u.y, distance: dist(u.x, u.y), inRange: true };
  }
  if (targetCoords.length) {
    const c = [...targetCoords].sort((a, b) => dist(a.x, a.y) - dist(b.x, b.y))[0];
    return { name: `Casilla ${c.x + 1}, ${c.y + 1}`, hp: null, x: c.x, y: c.y, distance: dist(c.x, c.y), inRange: true };
  }
  if (!liveEnemies.length) {
    return null;
  }
  const nearest = [...liveEnemies].sort((a, b) => dist(a.x, a.y) - dist(b.x, b.y))[0];
  return { name: nearest.name, hp: nearest.hp, x: nearest.x, y: nearest.y, distance: dist(nearest.x, nearest.y), inRange: false };
}

export function renderPhasePanel({
  phase,
  actor,
  nextActor,
  stats,
  skill,
  combatButtons,
  supportButtons,
  lastActionText,
  turnEvents,
  moveCount,
  targetCount,
  nearestTarget,
  canEndTurn
}) {
  const e = escapeHtml;
  const name = e(actor?.name || 'Héroe');
  const hpText = `${actor?.hp ?? 0}/${stats?.hp ?? actor?.hp ?? 0} PS`;
  const fvText = `${actor?.fv ?? 0} FV`;
  const actionsLeft = actor?.actions ?? 0;
  const physicalLeft = actor?.physical59 || 0;
  const moveRange = stats?.move ?? 1;
  const actText = `${actionsLeft} ${actionsLeft === 1 ? 'acción' : 'acciones'}`;
  const statsStrip = `<div class="bp-stats-strip" aria-label="Recursos del turno">
    <span class="bp-stat-chip bp-stat-chip--move">👣 Alcance: <strong>${moveRange} cas.</strong></span>
    <span class="bp-stat-chip bp-stat-chip--act">⚡ Acciones: <strong>${actionsLeft}${physicalLeft ? ` +${physicalLeft} fís.` : ''}</strong></span>
    <span class="bp-stat-chip bp-stat-chip--fv">🔷 FV: <strong>${actor?.fv ?? 0}</strong></span>
  </div>`;
  const lastBlock = lastActionText
    ? `<div class="bp-last"><small>Última acción:</small><span>${e(lastActionText)}</span></div>`
    : '';

  if (phase === 'move') {
    const moveHint = moveCount > 0
      ? `Hasta ${moveRange} ${moveRange === 1 ? 'casilla' : 'casillas'} por acción · ${actText} restante(s) (${moveCount} casillas doradas disponibles).`
      : 'Sin casillas de desplazamiento disponibles en este momento.';
    return `<div class="bp-panel">
      <div class="bp-panel__head">FASE DE MOVIMIENTO · ${name.toUpperCase()}</div>
      <div class="bp-panel__body">
        ${statsStrip}
        <div class="bp-callout">${e(moveHint)}</div>
        ${lastBlock}
      </div>
      <div class="bp-panel__foot">
        <button type="button" class="btn-primary" data-battle-phase="action">Pasar a Fase de Combate ⚔</button>
        <button type="button" class="btn-secondary" data-battle-phase="end">Pasar a Fin de Turno ⌛</button>
      </div>
    </div>`;
  }

  if (phase === 'action') {
    const selectedName = skill?.[0] || 'Ataque o técnica';
    const targetHint = targetCount > 0
      ? `${selectedName}: apunta con el cursor a un objetivo resaltado en rojo (${targetCount} a alcance).`
      : `Selecciona una técnica o acércate a un enemigo para ponerlo a alcance.`;
    const nearestHtml = nearestTarget
      ? (nearestTarget.inRange
        ? `<button type="button" class="bp-target-alert is-in-range" data-aim-tile="${nearestTarget.x},${nearestTarget.y}">
            <small>🎯 OBJETIVO MÁS CERCANO (EN ALCANCE)</small>
            <strong>${e(nearestTarget.name)}${nearestTarget.hp !== null ? ` · ${nearestTarget.hp} PS` : ''}</strong>
            <span>Casilla ${nearestTarget.x + 1}, ${nearestTarget.y + 1} · a ${nearestTarget.distance} cas. — Haz clic para apuntar</span>
          </button>`
        : `<div class="bp-target-alert is-out-range">
            <small>🎯 ENEMIGO MÁS CERCANO (FUERA DE ALCANCE)</small>
            <strong>${e(nearestTarget.name)}${nearestTarget.hp !== null ? ` · ${nearestTarget.hp} PS` : ''}</strong>
            <span>Casilla ${nearestTarget.x + 1}, ${nearestTarget.y + 1} · a ${nearestTarget.distance} cas. — Muévete para acercarte</span>
          </div>`)
      : '';
    return `<div class="bp-panel">
      <div class="bp-panel__head">FASE DE ACCIÓN · COMBATE</div>
      <div class="bp-panel__body">
        ${statsStrip}
        ${nearestHtml}
        <div class="bp-callout">${e(targetHint)}</div>
        ${lastBlock}
        ${renderActionCards(combatButtons, 'No hay técnicas de combate disponibles con los recursos actuales.')}
      </div>
      <div class="bp-panel__foot">
        <button type="button" class="btn-primary" data-battle-phase="reaction">Pasar a Reacción / Aura ✨</button>
        <button type="button" class="btn-secondary" data-battle-phase="end">Pasar a Fin de Turno ⌛</button>
      </div>
    </div>`;
  }

  if (phase === 'reaction') {
    return `<div class="bp-panel">
      <div class="bp-panel__head">FASE DE REACCIÓN · SOPORTE</div>
      <div class="bp-panel__body">
        ${statsStrip}
        <div class="bp-callout">Usa descansos, objetos o soporte disponibles antes de cerrar tu turno.</div>
        ${lastBlock}
        ${renderActionCards(supportButtons, 'Sin reacciones, descansos u objetos disponibles en este turno.')}
      </div>
      <div class="bp-panel__foot">
        <button type="button" class="btn-primary" data-battle-phase="end">Pasar a Fin de Turno ⌛</button>
        <button type="button" class="btn-secondary" data-battle-phase="action">← Volver a Combate</button>
      </div>
    </div>`;
  }

  const eventsHtml = turnEvents.length
    ? turnEvents.map(ev => `<div class="bp-summary-row"><span>${e(ev)}</span></div>`).join('')
    : '<div class="bp-summary-row"><span>Sin acciones registradas todavía en este turno.</span></div>';

  return `<div class="bp-panel">
    <div class="bp-panel__head">FIN DE TURNO · RESUMEN</div>
    <div class="bp-panel__body">
      <div class="bp-summary-block">
        ${eventsHtml}
        <div class="bp-summary-row is-state">
          <strong>Estado actual:</strong>
          <span>${name} · ${e(hpText)} · ${e(fvText)} · ${e(actText)}</span>
        </div>
      </div>
      <div class="bp-next-card">
        <small>PRÓXIMO TURNO</small>
        <strong>${e(nextActor?.name || 'Siguiente combatiente')}</strong>
      </div>
    </div>
    <div class="bp-panel__foot">
      <button type="button" class="btn-primary" data-confirm-end ${canEndTurn ? '' : 'disabled'}>Confirmar y Pasar Turno ⌛</button>
      <button type="button" class="btn-secondary" data-open-history>Ver Historial Completo</button>
    </div>
  </div>`;
}
