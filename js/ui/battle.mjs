import { describe } from '../combat/playback.mjs';
import { enhanceBattleBoard } from './battle-board.mjs';
import {
  classifyCombatButtons,
  findNearestTarget,
  inferBattlePhase,
  inferPlaybackPhase,
  renderPhasePanel,
  renderPhaseStepper,
  renderTurnOrderCard
} from './battle-phases.mjs';

export class BattleView {
  constructor(shell, recorder) {
    this.shell = shell;
    this.recorder = recorder;
    this.reset();
  }

  reset() {
    this.tab = 'Tablero';
    this.zone = 0;
    this.lastSkill = null;
    this.layout = null;
    this.phase = null;
    this.turnActorKey = null;
    this.turnEvents = [];
    this.completedPhases = new Set(['start']);
    this.recorder.clear();
  }

  run(state, p, action, fn, done) {
    this.recorder.begin(state, p, action);
    let batch;
    try {
      fn();
    } finally {
      batch = this.recorder.finish(state);
    }
    if (batch.length) {
      const own = batch.filter(ev => p && ev.source === p.name);
      own.forEach(ev => {
        const text = describe(ev);
        this.turnEvents.push(text === ev.action ? text : `${ev.action} · ${text}`);
      });
      if (own.length) {
        if (action === 'Mover') {
          this.completedPhases.add('move');
        } else if (action !== 'Fin de turno') {
          this.completedPhases.add('action');
        }
      }
    }
    this.play(batch, done);
  }

  play(batch, done) {
    if (!batch.length) {
      done();
      return;
    }
    const board = this.shell.root.querySelector('.board');
    const center = this.shell.root.querySelector('.center');
    const stage = this.shell.root.querySelector('.battle-stage');
    const phasesWrap = this.shell.root.querySelector('.battle-phases-wrap');
    const panelBody = this.shell.root.querySelector('.bp-panel__body');
    if (!board || !center) {
      done();
      return;
    }
    const host = panelBody && panelBody.offsetParent !== null ? panelBody : center;
    let index = 0;
    let timer;
    let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.shell.root.querySelector('#battlePlayback')?.remove();
    const bar = document.createElement('div');
    bar.id = 'battlePlayback';
    bar.className = host === panelBody ? 'bp-live-card' : 'battle-playback-bar';
    bar.setAttribute('role', 'status');
    host.prepend(bar);

    const clearMarks = () => {
      board.querySelectorAll('.pb-origin,.pb-actor,.pb-move,.pb-hit,.pb-miss,.pb-heal').forEach(el => {
        el.classList.remove('pb-origin', 'pb-actor', 'pb-move', 'pb-hit', 'pb-miss', 'pb-heal');
      });
      board.querySelectorAll('.pb-float').forEach(el => el.remove());
    };

    const stop = () => {
      clearTimeout(timer);
      clearMarks();
      stage?.classList.remove('is-enemy-turn');
      bar.remove();
      done();
    };

    const next = () => {
      clearTimeout(timer);
      if (++index >= batch.length) {
        stop();
      } else {
        draw();
      }
    };

    const markTile = (x, y, cls, badgeText = '') => {
      if (x === undefined || y === undefined) {
        return;
      }
      const tile = board.querySelector(`.tile[data-x="${x}"][data-y="${y}"]`);
      if (!tile) {
        return;
      }
      tile.classList.add(cls);
      if (badgeText) {
        const badge = document.createElement('span');
        badge.className = `pb-float pb-float--${cls}`;
        badge.textContent = badgeText;
        tile.append(badge);
      }
    };

    const draw = () => {
      clearTimeout(timer);
      clearMarks();
      const e = batch[index];
      const isEnemy = e.side === 'Enemigo';
      stage?.classList.toggle('is-enemy-turn', isEnemy);
      bar.classList.toggle('bp-live-card--enemy', isEnemy);
      if (phasesWrap) {
        phasesWrap.innerHTML = renderPhaseStepper({
          activePhase: inferPlaybackPhase(e),
          completedPhases: new Set(['start']),
          isEnemy
        });
      }
      const delta = e.from !== undefined ? e.to - e.from : 0;
      if (e.fromX !== undefined && e.fromY !== undefined && (e.fromX !== e.x || e.fromY !== e.y)) {
        markTile(e.fromX, e.fromY, e.moved ? 'pb-origin' : 'pb-actor', e.moved ? '' : '⚔');
      }
      if (e.x !== undefined && e.y !== undefined) {
        if (delta < 0) {
          markTile(e.x, e.y, 'pb-hit', `⚔ ${delta} PS`);
        } else if (delta > 0) {
          markTile(e.x, e.y, 'pb-heal', `+${delta} PS`);
        } else if (e.moved) {
          markTile(e.x, e.y, 'pb-move', `→ (${e.x + 1},${e.y + 1})`);
        } else if (e.from !== undefined) {
          markTile(e.x, e.y, 'pb-miss', '⚔ 0 PS');
        } else {
          markTile(e.x, e.y, 'pb-origin');
        }
      }

      const detail = describe(e);
      const resolution = detail === e.action ? detail : `${e.action} · ${detail}`;
      bar.innerHTML = `<div class="bp-live-card__head">
          <span class="battle-playback-bar__step">${index + 1}/${batch.length}</span>
          <strong></strong>
        </div>
        <p class="bp-live-card__copy"></p>
        <div class="battle-playback-bar__keys">
          <button type="button" data-pb-pause></button>
          <button type="button" data-pb-next>Siguiente</button>
          <button type="button" data-pb-skip>Omitir</button>
        </div>`;
      bar.querySelector('strong').textContent = `${e.side} · ${e.source}`;
      bar.querySelector('.bp-live-card__copy').textContent = resolution;
      const pauseBtn = bar.querySelector('[data-pb-pause]');
      pauseBtn.textContent = paused ? 'Reanudar' : 'Pausar';
      pauseBtn.onclick = () => {
        paused = !paused;
        draw();
      };
      bar.querySelector('[data-pb-next]').onclick = next;
      bar.querySelector('[data-pb-skip]').onclick = stop;

      if (!paused) {
        timer = setTimeout(next, 1100);
      }
    };
    draw();
  }

  show({ state, p, stats, skill, currentSkill, refresh, at, valid, exportSave }) {
    const root = this.shell.root;
    const $ = s => root.querySelector(s);
    const board = $('.board');
    const center = $('.center');
    const right = $('.right');
    const left = $('.left');
    if (!board || !center || !right || !left) {
      return;
    }
    const grid = $('.battlegrid');

    const actorKey = `${state.stage}:${state.round}:${p.id}`;
    if (this.turnActorKey !== actorKey) {
      this.turnActorKey = actorKey;
      this.turnEvents = [];
      this.completedPhases = new Set(['start']);
      this.phase = null;
    }

    if (this.lastSkill !== currentSkill) {
      if (this.lastSkill !== null && this.tab !== 'Tablero') {
        this.tab = board.querySelector('.move,.target') ? 'Tablero' : 'Cartas';
      }
      this.lastSkill = currentSkill;
    }

    const end = $('#end');
    const run = (action, fn) => this.run(state, p, action, fn, () => {
      if (state.phase === 'battle') {
        refresh();
      }
    });
    if (end) {
      const fn = end.onclick;
      end.onclick = () => run('Fin de turno', () => fn.call(end));
    }

    const showInlineConfirm = ({ title, copy, tile, onConfirm, onCancel }) => {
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
    };

    const rightButtons = [...right.querySelectorAll('button')];
    for (const b of rightButtons) {
      const fn = b.onclick;
      if (!fn) {
        continue;
      }
      const action = b.querySelector('strong')?.textContent || b.textContent.trim();
      if (['rest', 'repair', 'collectStones'].includes(b.dataset.skill) || b.matches('#tach,[data-item]:not([data-item=gel])')) {
        b.onclick = ev => {
          showInlineConfirm({
            title: action,
            copy: `${p.name} · ${p.hp}/${stats.hp} PS · ${p.fv} FV. ¿Aplicar esta acción?`,
            onCancel: () => refresh(),
            onConfirm: () => run(action, () => fn.call(b, ev))
          });
        };
      } else {
        b.onclick = ev => {
          if (b.dataset.skill === currentSkill && board.querySelector('.move,.target')) {
            this.tab = 'Tablero';
          }
          run(action, () => fn.call(b, ev));
        };
      }
    }

    for (const b of board.children) {
      const original = b.onclick;
      b.onclick = ev => {
        const x = +b.dataset.x;
        const y = +b.dataset.y;
        if (!valid(p, currentSkill, x, y) && !b.matches('.target,.move')) {
          return original?.call(b, ev);
        }
        const target = at(x, y);
        showInlineConfirm({
          title: skill[0],
          copy: `${p.name} → ${target ? target.name + ' · ' + target.hp + ' PS' : `Casilla ${x + 1}, ${y + 1}`} · ${skill[3] || 0} FV base. ${skill[4] || ''}`,
          tile: b,
          onCancel: () => refresh(),
          onConfirm: () => run(skill[0], () => original?.call(b, ev))
        });
      };
    }

    const classified = classifyCombatButtons(rightButtons, currentSkill);
    const live = [...state.party, ...state.enemies].filter(u => u.hp > 0);
    const order = (state.timeline51 || state.order.map(id => ({ id })))
      .map(t => live.find(u => u.id === t.id))
      .filter(Boolean);
    const nextActor = order[(order.indexOf(p) + 1) % order.length];

    const moveCount = board.querySelectorAll('.move').length;
    const targetTiles = [...board.querySelectorAll('.target')];
    const targetCount = targetTiles.length;
    const targetCoords = targetTiles.map(el => ({ x: +el.dataset.x, y: +el.dataset.y }));
    const nearestTarget = findNearestTarget(p, state.enemies, targetCoords);
    if (!this.phase) {
      this.phase = inferBattlePhase({
        currentSkill,
        actionsLeft: p.actions,
        physicalLeft: p.physical59 || 0,
        hasMoveTiles: moveCount > 0
      });
    } else if ((p.actions || 0) <= 0 && (p.physical59 || 0) <= 0) {
      this.phase = 'end';
    }

    const phasesWrap = document.createElement('div');
    phasesWrap.className = 'battle-phases-wrap';
    const stageWrap = document.createElement('div');
    stageWrap.className = 'battle-stage';
    const sideWrap = document.createElement('aside');
    sideWrap.className = 'battle-side';

    center.before(phasesWrap, stageWrap);
    stageWrap.append(center, sideWrap);

    const last = this.recorder.last;
    const lastActionText = last ? `${last.source} · ${describe(last)}` : '';

    const activatePhase = nextPhase => {
      this.phase = nextPhase;
      if (nextPhase === 'move' && classified.moveBtn && !classified.moveBtn.active && !classified.moveBtn.disabled) {
        classified.moveBtn.element.click();
        return;
      }
      if (nextPhase === 'action') {
        const currentIsCombat = classified.combat.some(c => c.active);
        const firstReady = classified.combat.find(c => !c.disabled);
        if (!currentIsCombat && firstReady) {
          firstReady.element.click();
          return;
        }
      }
      renderPhaseChrome();
    };

    const renderPhaseChrome = () => {
      const isAiming = this.phase === 'action' || targetCount > 0;
      board.classList.toggle('is-aiming', isAiming);
      board.querySelectorAll('.is-nearest-target,.is-nearest-enemy').forEach(el => {
        el.classList.remove('is-nearest-target', 'is-nearest-enemy');
      });
      if (isAiming && nearestTarget) {
        const nearestTile = board.querySelector(`.tile[data-x="${nearestTarget.x}"][data-y="${nearestTarget.y}"]`);
        nearestTile?.classList.add(nearestTarget.inRange ? 'is-nearest-target' : 'is-nearest-enemy');
      }
      phasesWrap.innerHTML = renderPhaseStepper({
        activePhase: this.phase,
        completedPhases: this.completedPhases
      });
      const nextIsEnemy = Boolean(nextActor && state.enemies.includes(nextActor));
      sideWrap.innerHTML = renderTurnOrderCard({ actor: p, nextActor, nextIsEnemy }) + renderPhasePanel({
        phase: this.phase,
        actor: p,
        nextActor,
        stats,
        skill,
        combatButtons: classified.combat,
        supportButtons: classified.support,
        lastActionText,
        turnEvents: this.turnEvents,
        moveCount,
        targetCount,
        nearestTarget,
        canEndTurn: Boolean(end && !end.disabled)
      });

      grid.querySelectorAll('[data-battle-phase]').forEach(btn => {
        btn.onclick = () => activatePhase(btn.dataset.battlePhase);
      });
      sideWrap.querySelectorAll('[data-aim-tile]').forEach(btn => {
        btn.onclick = () => {
          const [tx, ty] = btn.dataset.aimTile.split(',');
          const tile = board.querySelector(`.tile[data-x="${tx}"][data-y="${ty}"]`);
          tile?.click();
        };
      });
      sideWrap.querySelectorAll('[data-proxy-btn]').forEach(btn => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.proxyBtn);
          const realBtn = rightButtons[idx];
          if (realBtn && !realBtn.disabled) {
            realBtn.click();
          }
        };
      });
      const confirmEnd = sideWrap.querySelector('[data-confirm-end]');
      if (confirmEnd) {
        confirmEnd.onclick = () => {
          if (end && !end.disabled) {
            end.click();
          }
        };
      }
      const openHistory = sideWrap.querySelector('[data-open-history]');
      if (openHistory) {
        openHistory.onclick = () => {
          this.tab = 'Historial';
          draw();
        };
      }
    };

    const draw = () => {
      const tab = this.tab;
      grid.dataset.view = tab;
      for (const child of root.children) {
        child.hidden = child !== $('.battlegrid');
      }
      left.hidden = tab !== 'Grupo';
      center.hidden = !['Tablero', 'Grupo'].includes(tab);
      right.hidden = !['Cartas', 'Historial', 'Grupo'].includes(tab);
      for (const node of right.children) {
        node.hidden = tab === 'Historial' ? !node.querySelector('.log') : tab === 'Grupo' ? true : !!node.querySelector('.log');
      }
      for (const node of center.children) {
        node.hidden = tab === 'Tablero' ? node !== board : node === board;
      }
      phasesWrap.hidden = tab !== 'Tablero';
      sideWrap.hidden = tab !== 'Tablero';
      stageWrap.hidden = !['Tablero', 'Grupo'].includes(tab);

      const small = Math.min(this.shell.frame.clientWidth, this.shell.frame.clientHeight - 64) < 245;
      const size = small ? 5 : 10;
      const z = small ? this.zone : 0;
      board.style.setProperty('--rows', size);
      board.style.setProperty('--cols', size);
      for (const tile of board.children) {
        const x = +tile.dataset.x;
        const y = +tile.dataset.y;
        tile.hidden = small && (Math.floor(x / 5) + 2 * Math.floor(y / 5) !== z);
      }

      if (tab === 'Tablero') {
        enhanceBattleBoard({ board, center, state, activeActor: p, at });
        renderPhaseChrome();
      }

      this.shell.show(
        'battle:' + tab,
        `Combate ${state.stage + 1} · R${state.round} · Tu turno: ${p.name} · ${p.hp}/${stats.hp} PS · ${p.fv} FV · ${p.actions} acciones · ${p.physical59 || 0} físicas · Sigue: ${nextActor?.name || '—'}`,
        [
          ...['Tablero', 'Cartas', 'Grupo', 'Historial'].map(t => [t, () => { this.tab = t; draw(); }, t === tab]),
          ...(small && tab === 'Tablero' ? [[`Sector ${z + 1}/4`, () => { this.zone = (z + 1) % 4; draw(); }]] : []),
          ...(tab === 'Grupo' ? [['Exportar', exportSave]] : []),
          ['Fin de turno', () => { const b = $('#end'); if (b && !b.disabled) b.click(); }]
        ]
      );
      this.shell.tools.lastElementChild.disabled = !!end?.disabled;
      if (small && tab === 'Tablero') {
        const map = document.createElement('div');
        map.className = 'sector-map';
        map.setAttribute('aria-label', 'Minimapa de sectores');
        for (let n = 0; n < 4; n++) {
          const cell = document.createElement('i');
          cell.classList.toggle('lit', z === n);
          map.append(cell);
        }
        this.shell.tools.append(map);
      }
    };

    draw();
    this.layout = draw;
  }
}
