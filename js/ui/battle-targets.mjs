// Selección de objetivos y confirmación; la acción original sigue en el motor.
import { isTouchSelection } from '../combat3d/tile-highlights.mjs';


export function previewDetails(result = {}) {
  const area = result.area?.length;
  const steps = result.path?.length;
  return [
    result.baseDamage != null && `Daño base: ${result.baseDamage} PS (antes de modificadores)`,
    result.healing != null && `Curación estimada: ${result.healing} PS`,
    result.destination && `Destino: ${result.destination.x + 1}, ${result.destination.y + 1}`,
    steps && `${steps} ${steps === 1 ? 'paso' : 'pasos'}`,
    area && `${area} ${area === 1 ? 'objetivo previsto' : 'objetivos previstos'}`
  ].filter(Boolean);
}

export function createInlineConfirmation({ root, board, center, document }) {
  return ({ title, copy, tile, onConfirm, onCancel }) => {
    root.querySelector('#battleConfirm')?.remove();
    board.querySelectorAll('.is-pending-target').forEach(el => el.classList.remove('is-pending-target'));
    if (tile) {
      tile.classList.add('is-pending-target');
    }
    const panelBody = root.querySelector('.bp-panel__body');
    const host = panelBody && panelBody.offsetParent !== null ? panelBody : center;
    const card = document.createElement('div');
    card.id = 'battleConfirm';
    card.className = host === panelBody ? 'bp-confirm-card' : 'bp-confirm-card bp-confirm-card--float';
    card.setAttribute('role', 'region');
    card.setAttribute('aria-label', title);
    card.innerHTML = `<div class="bp-confirm-card__title"></div>
      <p class="bp-confirm-card__copy"></p>
      <div class="bp-confirm-card__keys">
        <button type="button" class="btn-secondary" data-confirm-cancel>Cancelar</button>
        <button type="button" class="btn-primary" data-confirm-ok>Confirmar</button>
      </div>`;
    card.querySelector('.bp-confirm-card__title').textContent = title;
    card.querySelector('.bp-confirm-card__copy').textContent = copy;
    const cleanup = () => {
      card.remove();
      board.querySelectorAll('.is-pending-target').forEach(el => el.classList.remove('is-pending-target'));
    };
    card.querySelector('[data-confirm-cancel]').onclick = () => {
      cleanup();
      onCancel();
    };
    card.querySelector('[data-confirm-ok]').onclick = () => {
      cleanup();
      onConfirm();
    };
    host.prepend(card);
    if (host === panelBody) host.scrollTop = 0;
  };
}

export function bindTargetConfirmation({board,p,skill,currentSkill,valid,at,showInlineConfirm,refresh,run,skillDef,cancel,previewTile}) {
  for (const b of board.children) {
    const original = b.onclick;
    b.onclick = ev => {
      const x = +b.dataset.x;
      const y = +b.dataset.y;
      if (!valid(p, currentSkill, x, y) && !b.matches('.target,.move')) {
        if (currentSkill !== 'move' || board.querySelector('.is-pending-target')) cancel?.();
        return;
      }
      const target = at(x, y);
      // Con «mover» seleccionado, la casilla de un enemigo anuncia el ataque que se hará.
      const attack = b.dataset?.attack;
      const used = attack ? skillDef(attack) : skill;
      const execute = () => run(used[0], () => original?.call(b, ev), attack || currentSkill, { x, y });
      const coarse = b.ownerDocument?.defaultView?.matchMedia('(pointer: coarse)').matches;
      if (attack && !isTouchSelection(ev, coarse)) return execute();
      const prediction = previewDetails(previewTile?.(attack || currentSkill, x, y) ?? {});
      const copy = `${p.name} → ${target ? target.name + ' · ' + target.hp + ' PS' : `Casilla ${x + 1}, ${y + 1}`} · ${used[3] || 0} FV base. ${used[4] || ''}`.trim();
      showInlineConfirm({
        title: used[0],
        copy: [copy, ...prediction].join(' · '),
        tile: b,
        onCancel: () => refresh(),
        onConfirm: execute
      });
    };
  }
}
