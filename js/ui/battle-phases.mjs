import { C } from '../data/class-catalog.mjs';
import { classThemeAttributes, resolveClassTheme } from '../data/class-themes.mjs';

const SUPPORT_SKILLS = new Set(['rest', 'repair', 'collectStones']);

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function classifyCombatButtons(buttons, currentSkill) {
  let moveBtn = null;
  const combat = [];
  const support = [];
  buttons.forEach((btn, idx) => {
    const skillKey = btn.dataset?.skill || '';
    const isItem = btn.matches?.('#tach,[data-item]') || Boolean(btn.dataset?.item);
    if (!skillKey && !isItem) return;
    const rawTitle = btn.querySelector?.('strong')?.textContent?.trim()
      || btn.textContent?.trim().split('\n')[0]?.trim()
      || 'Acción';
    const rowLabel = rawTitle === 'Usar'
      ? btn.closest?.('.itemrow')?.querySelector?.('strong,span')?.textContent?.trim()
      : '';
    const entry = {
      idx,
      skillKey,
      title: rowLabel || rawTitle,
      meta: [...(btn.querySelectorAll?.('small') || [])].map(el => el.textContent.trim()).filter(Boolean).join(' · '),
      active: Boolean(skillKey && skillKey === currentSkill) || btn.classList?.contains('selected') || false,
      disabled: Boolean(btn.disabled)
    };
    if (skillKey === 'move') moveBtn = entry;
    else if (SUPPORT_SKILLS.has(skillKey) || isItem) support.push(entry);
    else combat.push(entry);
  });
  return { moveBtn, combat, support };
}

function turnOrderUnit({ unit, isEnemy, current }) {
  const label = current ? 'Turno actual' : 'Siguiente';
  const side = unit ? (isEnemy ? 'Enemigo' : 'Aliado') : '';
  return `<div class="battle-order-unit" ${classThemeAttributes(unit)}>
    <small>${label}${side ? ` · ${side}` : ''}</small>
    <strong>${escapeHtml(unit?.name || '—')}</strong>
  </div>`;
}

export function renderTurnHeader({ actor, stats, nextActor, isEnemy = false, nextIsEnemy = false }) {
  const className = C[resolveClassTheme(actor).key]?.name;
  const actions = actor?.actions ?? '—';
  const physical = actor?.physical59 || 0;
  const hp = actor?.hp == null ? '—' : `${actor.hp}/${stats?.hp ?? actor.max ?? actor.hp}`;
  return `<div class="battle-turn ${isEnemy ? 'battle-turn--enemy' : ''}" ${classThemeAttributes(actor)}>
    <div class="battle-turn__actor">
      <span class="battle-turn__side">${isEnemy ? 'TURNO ENEMIGO' : 'TU TURNO'}</span>
      <strong>${escapeHtml(actor?.name || 'Combatiente')}</strong>
      ${className ? `<small>${escapeHtml(className)}</small>` : ''}
    </div>
    <div class="bp-stats-strip" aria-label="Recursos del turno">
      <span class="bp-stat-chip"><span aria-hidden="true">⚡</span> Acciones <strong>${escapeHtml(actions)}${physical ? ` +${physical} fís.` : ''}</strong></span>
      <span class="bp-stat-chip"><span aria-hidden="true">👣</span> Alcance <strong>${escapeHtml(stats?.move ?? actor?.move ?? '—')} cas.</strong></span>
      <span class="bp-stat-chip"><span aria-hidden="true">◆</span> FV <strong>${escapeHtml(actor?.fv ?? '—')}</strong></span>
      <span class="bp-stat-chip">PS <strong>${escapeHtml(hp)}</strong></span>
    </div>
    <div class="battle-order-card" aria-label="Orden de turno">
      ${turnOrderUnit({ unit: actor, isEnemy, current: true })}
      <span class="battle-order-arrow" aria-hidden="true">${isEnemy ? '←' : '→'}</span>
      ${turnOrderUnit({ unit: nextActor, isEnemy: nextIsEnemy, current: false })}
    </div>
  </div>`;
}

function renderActionCards(entries, emptyText) {
  if (!entries.length) return `<p class="bp-empty">${escapeHtml(emptyText)}</p>`;
  return `<div class="bp-cards">${entries.map(item => `
    <button type="button" class="bp-card ${item.active ? 'is-selected' : ''}" data-proxy-btn="${item.idx}" ${item.skillKey ? `data-action-card="${escapeHtml(item.skillKey)}" aria-pressed="${item.active}"` : ''} ${item.disabled ? 'disabled' : ''}>
      <strong>${escapeHtml(item.title)}</strong>
      ${item.meta ? `<small>${escapeHtml(item.meta)}</small>` : ''}
    </button>`).join('')}</div>`;
}

export function findNearestTarget(actor, enemies = [], targetCoords = []) {
  if (!actor) return null;
  const distance = ({ x, y }) => Math.max(Math.abs((actor.x ?? 0) - x), Math.abs((actor.y ?? 0) - y));
  const liveEnemies = enemies.filter(unit => unit?.hp > 0).sort((a, b) => distance(a) - distance(b));
  const inRangeKeys = new Set(targetCoords.map(({ x, y }) => `${x},${y}`));
  const target = liveEnemies.find(({ x, y }) => inRangeKeys.has(`${x},${y}`));
  const project = ({ name, hp, x, y }, inRange) => ({ name, hp, x, y, distance: distance({ x, y }), inRange });
  if (target) return project(target, true);
  if (targetCoords.length) {
    const { x, y } = [...targetCoords].sort((a, b) => distance(a) - distance(b))[0];
    return project({ name: `Casilla ${x + 1}, ${y + 1}`, hp: null, x, y }, true);
  }
  return liveEnemies.length ? project(liveEnemies[0], false) : null;
}

function renderNearestAlert(target, canAim) {
  if (!target) return '';
  const { name, hp, x, y, distance, inRange } = target;
  const label = inRange
    ? `${hp === null ? 'Casilla' : 'Enemigo'} más ${hp === null ? 'cercana' : 'cercano'} en alcance`
    : canAim ? 'Enemigo más cercano fuera de alcance' : 'Enemigo más cercano';
  const content = `<small>${label}</small>
    <strong>${escapeHtml(name)}${hp !== null ? ` · ${escapeHtml(hp)} PS` : ''}</strong>
    <span>Casilla ${x + 1}, ${y + 1} · a ${distance} cas.</span>`;
  return inRange && canAim
    ? `<button type="button" class="bp-target-alert is-in-range" data-aim-tile="${x},${y}">${content}</button>`
    : `<div class="bp-target-alert is-out-range">${content}</div>`;
}

export function renderUnifiedActionPanel({
  actor, moveBtn, moveCount, combatButtons, supportButtons, supportOpen = false,
  nearestTarget, canAim = true, turnEvents, canEndTurn
}) {
  const availableSupport = supportButtons.filter(item => !item.disabled).length;
  const moves = moveCount === 1 ? '1 casilla disponible' : `${moveCount} casillas disponibles`;
  const total = turnEvents.length;
  const summary = total
    ? `<details class="bp-summary"><summary>${total} ${total === 1 ? 'acción registrada' : 'acciones registradas'}</summary>
        <ul>${turnEvents.map(event => `<li>${escapeHtml(event)}</li>`).join('')}</ul>
      </details>` : '<p class="bp-empty">Aún no hay acciones registradas.</p>';
  return `<div class="bp-panel" ${classThemeAttributes(actor)}>
    <section class="bp-movement" aria-label="Movimiento rápido">
      <button type="button" class="${moveBtn?.active ? 'btn-primary' : 'btn-secondary'}" data-proxy-btn="${moveBtn?.idx ?? ''}" aria-pressed="${Boolean(moveBtn?.active)}" ${!moveBtn || moveBtn.disabled ? 'disabled' : ''}>
        <span aria-hidden="true">👣</span> Mover
      </button>
      <small>${moves}</small>
      <p>Puedes moverte y atacar en cualquier orden mientras te queden acciones.</p>
    </section>
    <div class="bp-panel__body" role="region" aria-label="Lista de acciones" tabindex="0">
      <section aria-labelledby="battleActionsTitle">
        <h2 id="battleActionsTitle">Combate y habilidades</h2>
        ${renderNearestAlert(nearestTarget, canAim)}
        ${renderActionCards(combatButtons, 'No hay técnicas de combate disponibles.')}
      </section>
      <details class="bp-support" ${supportOpen ? 'open' : ''}>
        <summary>Soporte y objetos <span>${availableSupport}</span></summary>
        ${renderActionCards(supportButtons, 'No hay descansos, reparaciones u objetos disponibles.')}
      </details>
      <section class="bp-turn-summary" aria-label="Resumen de turno">${summary}</section>
    </div>
    <div class="bp-panel__foot">
      <button type="button" class="btn-primary" data-confirm-end ${canEndTurn ? '' : 'disabled'}>Fin de turno</button>
      <button type="button" class="btn-secondary" data-open-history>Historial</button>
    </div>
  </div>`;
}
