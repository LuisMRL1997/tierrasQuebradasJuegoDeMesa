import { createInlineConfirmation, bindTargetConfirmation } from './battle-targets.mjs';
import { combatHints } from '../tutorial/lessons.mjs';
import { showTutorial } from '../tutorial/view.mjs';
import { describe } from '../combat/playback.mjs';
import { beatDuration, blocksPlaybackInput, playbackBeats } from '../combat/playback-timing.mjs';
import { confirmsActions } from '../systems/combat-preferences.mjs';
import { ActionMenu } from './action-menu.mjs';
import { menuEntries } from './action-menu-model.mjs';
import { getArenaForStage } from '../data/miniatures.mjs';
import { BattleRepresentation } from './battle-representation.mjs';
import {
  classifyCombatButtons,
  findNearestTarget,
  renderTurnHeader,
  renderUnifiedActionPanel
} from './battle-phases.mjs';

function nextInOrder(state, actor) {
  const live = [...state.party, ...state.enemies].filter(unit => unit.hp > 0);
  const order = (state.timeline51 || state.order.map(id => ({ id })))
    .map(({ id }) => live.find(unit => unit.id === id))
    .filter(Boolean);
  const nextActor = order[(order.indexOf(actor) + 1) % order.length];
  return { nextActor, nextIsEnemy: state.enemies.includes(nextActor) };
}

function showArenaName(center, name) {
  let label = center.querySelector('.arena-banner');
  if (!label) {
    label = center.ownerDocument.createElement('div');
    label.className = 'arena-banner';
    center.prepend(label);
  }
  label.textContent = name;
}

export class BattleView {
  constructor(shell, recorder) {
    this.shell = shell;
    this.recorder = recorder;
    this.menu = new ActionMenu(shell.root.ownerDocument || shell.root);
    this.representation = new BattleRepresentation(shell.root);
    this.reset();
  }

  reset() {
    this.stopPlayback?.(false);
    this.terminalPlayback = false;
    this.deferOnlinePlayback = false;
    this.representation.reset();
    this.tab = 'Tablero';
    this.lastSkill = null;
    this.layout = null;
    this.turnActorKey = null;
    this.turnEvents = [];
    this.menu?.reset();
    this.recorder.clear();
  }

  run(state, p, action, fn, done, skillId, aim) {
    if (this.terminalPlayback) return;
    this.stopPlayback?.(false);
    const actorKey = this.turnActorKey;
    const events = this.turnEvents;
    const root = this.shell.root;
    const previousView = this.representation.scene ? [...root.childNodes] : null;
    this.recorder.begin(state, p, action, skillId);
    const resources = () => JSON.stringify([p?.fv, p?.actions, p?.attacks, p?.used]);
    const before = resources();
    let batch;
    try {
      fn();
    } finally {
      batch = this.recorder.finish(state);
    }
    if (batch.length) {
      const own = batch.filter(ev => p && ev.side === 'Aliado' && ev.source === p.name);
      own.forEach(ev => {
        const text = describe(ev);
        events.push(text === ev.action ? text : `${ev.action} · ${text}`);
      });
    }
    if (batch.length && previousView && state.phase !== 'battle' && !root.querySelector('.board')) {
      const outcome = [...root.childNodes];
      root.replaceChildren(...previousView);
      this.terminalPlayback = true;
      // The final state is already committed. Only playback controls may be used
      // while the preceding board is temporarily displayed.
      this.layout = null;
      this.play(batch, state, () => {
        this.terminalPlayback = false;
        root.replaceChildren(...outcome);
        done(actorKey);
      }, { terminal: true });
    } else {
      this.play(batch, state, () => done(actorKey));
    }
    // Las técnicas que no cambian PS ni casillas no dejan acontecimientos representables.
    const represented = batch.some(ev => ev.from !== undefined);
    if (skillId && p && !represented && resources() !== before) {
      this.representation.cast({ sourceId: p.id, skillId, aim });
    }
  }

  play(batch, state, done, { terminal = false } = {}) {
    if (!batch.length) {
      this.representation.sync({ resume: true });
      done();
      return;
    }
    const board = this.shell.root.querySelector('.board');
    const center = this.shell.root.querySelector('.center');
    const stage = this.shell.root.querySelector('.battle-stage');
    const header = this.shell.root.querySelector('.battle-turn-wrap');
    const panelBody = this.shell.root.querySelector('.bp-panel__body');
    if (!board || !center) {
      done();
      return;
    }
    const host = panelBody && panelBody.offsetParent !== null ? panelBody : center;
    const beats = playbackBeats(batch);
    const blocking = terminal || blocksPlaybackInput(batch);
    let index = 0;
    let timer;
    let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.shell.root.querySelector('#battlePlayback')?.remove();
    const bar = document.createElement('div');
    bar.id = 'battlePlayback';
    bar.className = host === panelBody ? 'bp-live-card' : 'battle-playback-bar';
    bar.setAttribute('role', 'status');
    host.prepend(bar);
    const inertBranches = [];
    const disabledControls = [];
    if (terminal) {
      // The shell already contains the result-screen commands. Wait until the
      // result is actually displayed before allowing them to be used.
      if (this.shell.tools && !this.shell.tools.inert) {
        this.shell.tools.inert = true;
        inertBranches.push(this.shell.tools);
      }
      // Keep the bar accessible, but make all other branches of the old view inert.
      for (let node = bar; node !== this.shell.root; node = node.parentElement) {
        for (const sibling of node.parentElement.children) {
          if (sibling !== node && !sibling.inert) {
            sibling.inert = true;
            inertBranches.push(sibling);
          }
        }
      }
      // Some old controls may have handlers triggered indirectly. Disable them too.
      for (const control of this.shell.root.querySelectorAll('button:not(:disabled), select:not(:disabled), input:not(:disabled)')) {
        if (!bar.contains(control)) {
          control.disabled = true;
          disabledControls.push(control);
        }
      }
    }
    if (host === panelBody) host.scrollTop = 0;
    const turnHeader = header?.innerHTML;

    const clearMarks = () => {
      board.querySelectorAll('.pb-origin,.pb-actor,.pb-move,.pb-hit,.pb-miss,.pb-heal').forEach(el => {
        el.classList.remove('pb-origin', 'pb-actor', 'pb-move', 'pb-hit', 'pb-miss', 'pb-heal');
      });
      board.querySelectorAll('.pb-float').forEach(el => el.remove());
    };

    let stopped = false;
    const stop = (refresh = true) => {
      if (stopped) return;
      stopped = true;
      clearTimeout(timer);
      for (const element of inertBranches) element.inert = false;
      for (const control of disabledControls) control.disabled = false;
      if (terminal) this.terminalPlayback = false;
      clearMarks();
      stage?.classList.remove('is-enemy-turn');
      if (header) header.innerHTML = turnHeader;
      bar.remove();
      this.stopPlayback = null;
      if (refresh && !terminal) this.representation.sync({ resume: true });
      if (refresh && terminal) this.representation.close();
      if (refresh && board.isConnected) done();
    };
    this.stopPlayback = stop;

    const next = () => {
      clearTimeout(timer);
      if (++index >= beats.length) {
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

    const draw = (advanceScene = true) => {
      clearTimeout(timer);
      clearMarks();
      const beat = beats[index];
      const [e] = beat;
      beat.forEach((event, step) => this.representation.play(event, {
        paused, advanceScene, blocking, parallel: step > 0,
        onPick: terminal ? undefined : () => {
          this.representation.skip();
          stop();
        }
      }));
      const enemyEvent = beat.find(event => event.side === 'Enemigo');
      const isEnemy = Boolean(enemyEvent);
      stage?.classList.toggle('is-enemy-turn', isEnemy);
      bar.classList.toggle('bp-live-card--enemy', isEnemy);
      if (header) {
        const enemy = isEnemy && state.enemies.find(unit => unit.name === enemyEvent.source);
        header.innerHTML = isEnemy ? renderTurnHeader({
          actor: enemy || { name: enemyEvent.source },
          ...nextInOrder(state, enemy),
          isEnemy: true
        }) : turnHeader;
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
          <span class="battle-playback-bar__step">${index + 1}/${beats.length}</span>
          <strong></strong>
        </div>
        <p class="bp-live-card__copy"></p>
        <div class="battle-playback-bar__keys">
          <button type="button" data-pb-pause></button>
          <button type="button" data-pb-next>Siguiente</button>
          <button type="button" data-pb-skip>Omitir</button>
        </div>`;
      bar.querySelector('strong').textContent = `${e.side} · ${e.source}`;
      bar.querySelector('.bp-live-card__copy').textContent = [resolution, ...beat.slice(1).map(describe)].join(' · ');
      const pauseBtn = bar.querySelector('[data-pb-pause]');
      pauseBtn.textContent = paused ? 'Reanudar' : 'Pausar';
      pauseBtn.onclick = () => {
        paused = !paused;
        draw(false);
      };
      bar.querySelector('[data-pb-next]').onclick = next;
      bar.querySelector('[data-pb-skip]').onclick = () => {
        this.representation.skip();
        stop();
      };

      if (!paused) {
        timer = setTimeout(next, beatDuration(beat, 1100) / this.representation.speed);
      }
    };
    draw();
  }

  show({ state, p, stats, getStats, skill, currentSkill, refresh, at, valid, exportSave, actions }) {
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
      this.menu.reset();
    }

    if (this.lastSkill !== currentSkill) {
      if (this.lastSkill !== null && this.tab !== 'Tablero') {
        this.tab = board.querySelector('.move,.target') ? 'Tablero' : 'Cartas';
      }
      this.lastSkill = currentSkill;
    }

    const end = $('#end');
    const run = (action, fn, skillId, aim) => this.run(state, p, action, fn, previousActor => {
      if (state.phase === 'battle' && previousActor === this.turnActorKey) {
        refresh();
      }
    }, skillId, aim);
    if (end) {
      const fn = end.onclick;
      end.onclick = () => {
        this.tab = 'Tablero';
        run('Finalizar turno', () => fn.call(end));
      };
    }

    const confirm = confirmsActions(actions.preferenceHero());
    // Sin confirmaciones, elegir objetivo o acción la ejecuta: el motor sigue validando.
    const showInlineConfirm = confirm
      ? createInlineConfirmation({ root, board, center, document })
      : ({ onConfirm }) => onConfirm();

    const rightButtons = [...right.querySelectorAll('button')];
    for (const b of rightButtons) {
      const fn = b.onclick;
      if (!fn) {
        continue;
      }
      const action = b.querySelector('strong')?.textContent || b.textContent.trim();
      if (['rest', 'repair'].includes(b.dataset.skill) || b.matches('[data-item]:not([data-item=gel])')) {
        b.onclick = ev => {
          showInlineConfirm({
            title: action,
            copy: `${p.name} · ${p.hp}/${stats.hp} PS · ${p.fv} FV. ¿Aplicar esta acción?`,
            onCancel: () => refresh(),
            onConfirm: () => run(action, () => fn.call(b, ev), b.dataset.skill)
          });
        };
      } else {
        b.onclick = ev => {
          if (b.dataset.skill === currentSkill && board.querySelector('.move,.target')) {
            this.tab = 'Tablero';
          }
          run(action, () => fn.call(b, ev), b.dataset.skill);
        };
      }
    }

    bindTargetConfirmation({
      board, p, skill, currentSkill, valid, at, showInlineConfirm, refresh, run,
      skillDef: actions.skillDef, cancel: () => this.menu.cancel()
    });
    center.oncontextmenu = event => {
      if (!event.target.closest('.board, .combat3d-viewport canvas')) return;
      event.preventDefault();
      if (!this.terminalPlayback) this.menu.cancel();
    };

    const classified = classifyCombatButtons(rightButtons, currentSkill);
    const order = nextInOrder(state, p);

    const isAiming = currentSkill !== 'move';
    const canAim = isAiming || Boolean(board.querySelector('[data-attack]'));
    const targetTiles = [...board.querySelectorAll('.target')];
    const targetCoords = targetTiles.map(el => ({ x: +el.dataset.x, y: +el.dataset.y }));
    const nearestTarget = findNearestTarget(p, state.enemies, targetCoords);

    const header = document.createElement('div');
    header.className = 'battle-turn-wrap';
    const stageWrap = document.createElement('div');
    stageWrap.className = 'battle-stage';
    const sideWrap = document.createElement('aside');
    sideWrap.className = 'battle-side';

    center.before(header, stageWrap);
    stageWrap.append(center, sideWrap);

    const buttons = [classified.moveBtn, ...classified.combat, ...classified.support].filter(Boolean);
    const menuCatalog = { actor: p, buttons, ...actions.catalog };
    const quickSkill = menuEntries('skills/favorites', menuCatalog).find(entry => !entry.disabled) ??
      menuEntries('skills/offensive', menuCatalog).find(entry => !entry.disabled) ??
      menuEntries('skills/other', menuCatalog).find(entry => !entry.disabled);
    // Cada entrada del menú pulsa el botón original o usa el objeto a través de la sesión.
    const runEntry = entry => {
      if (entry.kind === 'skill') {
        rightButtons[buttons.find(button => button.skillKey === entry.key).idx].click();
        return;
      }
      const use = () => actions[entry.kind === 'item' ? 'itemUse' : 'useConjItem'](entry.key);
      if (entry.key === 'gel') run(entry.title, use);
      else {
        showInlineConfirm({
          title: entry.title,
          copy: `${p.name} · ${p.hp}/${stats.hp} PS · ${p.fv} FV. ¿Aplicar esta acción?`,
          onCancel: () => refresh(),
          onConfirm: () => run(entry.title, use)
        });
      }
    };
    const mountMenu = () => this.menu.mount(sideWrap.querySelector('[data-action-menu]'), {
      catalog: menuCatalog,
      // Las favoritas de un compañero solo se consultan: cada jugador ajusta su héroe.
      editable: actions.preferenceHero()?.id === p.id,
      confirm,
      quickSkill,
      selected: isAiming ? skill?.[0] : '',
      pending: () => Boolean(root.querySelector('#battleConfirm')),
      run: runEntry,
      cancel: () => actions.cancel(),
      preference: change => actions.preference(change)
    });

    const renderActionChrome = () => {
      board.classList.toggle('is-aiming', isAiming);
      if (isAiming && nearestTarget) {
        const nearestTile = board.querySelector(`.tile[data-x="${nearestTarget.x}"][data-y="${nearestTarget.y}"]`);
        nearestTile?.classList.add(nearestTarget.inRange ? 'is-nearest-target' : 'is-nearest-enemy');
      }
      header.innerHTML = renderTurnHeader({ actor: p, stats, ...order });
      sideWrap.innerHTML = renderUnifiedActionPanel({
        actor: p,
        turnEvents: this.turnEvents,
        nearestTarget,
        canAim,
        canEndTurn: Boolean(end && !end.disabled)
      });
      mountMenu();

      sideWrap.querySelectorAll('[data-aim-tile]').forEach(btn => {
        btn.onclick = () => {
          const [tx, ty] = btn.dataset.aimTile.split(',').map(Number);
          const tile = board.querySelector(`.tile[data-x="${tx}"][data-y="${ty}"]`);
          if (tile?.hidden) {
            draw();
          }
          tile?.click();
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
        const isBoardContent = node === board || node.classList.contains('arena-banner');
        node.hidden = tab === 'Tablero' ? !isBoardContent : isBoardContent;
      }
      header.hidden = tab !== 'Tablero';
      sideWrap.hidden = tab !== 'Tablero';
      stageWrap.hidden = !['Tablero', 'Grupo'].includes(tab);

      showArenaName(center, getArenaForStage(state.stage).name);

      this.shell.show(
        'battle:' + tab,
        `Combate ${state.stage + 1} · Ronda ${state.round}`,
        [
          ...['Tablero', 'Cartas', 'Grupo', 'Historial'].map(t => [t, () => { this.tab = t; draw(); }, t === tab]),
          ...(tab === 'Grupo' ? [['Exportar', exportSave]] : []),
          ...(tab === 'Tablero' ? [] : [['Finalizar turno', () => { if (end && !end.disabled) end.click(); }]])
        ]
      );
      if (tab !== 'Tablero') this.shell.tools.lastElementChild.disabled = !!end?.disabled;
      this.representation.show({
        board, center, state, actor: p, at, getStats, currentSkill,
        visible: tab === 'Tablero', defer: this.deferOnlinePlayback || this.recorder.recording || Boolean(this.stopPlayback)
      });
      const ownsTurn = actions.preferenceHero()?.id === p.id;
      showTutorial(root, tab === 'Tablero' ? combatHints(p, ownsTurn, actions.describeSkill) : []);
    };

    renderActionChrome();
    draw();
    this.layout = draw;
  }
}
