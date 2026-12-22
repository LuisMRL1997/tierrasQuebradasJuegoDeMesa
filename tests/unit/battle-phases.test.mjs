import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyCombatButtons,
  findNearestTarget,
  renderTurnHeader,
  renderUnifiedActionPanel
} from '../../js/ui/battle-phases.mjs';

const actor = { name: '<Ada>', cls: 'encantador', hp: 10, fv: 2, actions: 2, physical59: 1 };
const enemy = { name: 'Centinela', magic: 'arcanista', hp: 7 };
const stats = { hp: 11, move: 3 };
const moveBtn = { idx: 0, active: true, disabled: false };
const combat = [{ idx: 1, title: 'Ataque básico', disabled: false }];
const support = [{ idx: 2, title: 'Descansar', disabled: true }, { idx: 3, title: 'Pan curativo', disabled: false }];

test('proyecta los botones del motor sin mutarlos y conserva la selección de técnica', () => {
  const mk = (skill, label, item = '') => ({
    dataset: { skill, item },
    matches: sel => item && sel.includes('[data-item]'),
    textContent: label
  });
  const buttons = [mk('move', 'Mover'), mk('hit', 'Ataque básico'), mk('rest', 'Descansar'), mk('', 'Pan', 'bread')];
  const result = classifyCombatButtons(buttons, 'hit');
  assert.equal(result.moveBtn.title, 'Mover');
  assert.equal(result.combat[0].active, true);
  assert.deepEqual(result.support.map(item => item.title), ['Descansar', 'Pan']);
  assert.equal(buttons[1].dataset.skill, 'hit');
});

test('encabezado con recursos, orden y tema de aliados y enemigos, sin fases secuenciales', () => {
  const ally = renderTurnHeader({ actor, stats, nextActor: enemy, nextIsEnemy: true });
  assert.match(ally, /TU TURNO/);
  assert.match(ally, /&lt;Ada&gt;/);
  assert.match(ally, /Acciones <strong>2 \+1 fís\./);
  assert.match(ally, /Alcance <strong>3 cas\./);
  assert.match(ally, /FV <strong>2/);
  assert.match(ally, /data-class-theme="encantador"/);
  assert.match(ally, /data-class-theme="arcanista"/);
  assert.doesNotMatch(ally, /data-battle-phase|bp-arrow/);

  const hostile = renderTurnHeader({ actor: enemy, nextActor: actor, isEnemy: true });
  assert.match(hostile, /battle-turn--enemy/);
  assert.match(hostile, /TURNO ENEMIGO/);
  assert.match(hostile, /Arcanista/);
  assert.doesNotMatch(hostile, /TU TURNO/);
});

test('el panel conserva movimiento, combate, soporte y fin de turno al cambiar de técnica', () => {
  for (const active of [true, false]) {
    const html = renderUnifiedActionPanel({
      actor, moveBtn: { ...moveBtn, active }, moveCount: 8, combatButtons: combat, supportButtons: support,
      nearestTarget: { name: '<Vigía>', x: 3, y: 4, hp: 8, distance: 2, inRange: true },
      turnEvents: ['Ada → <Vigía>'], canEndTurn: true
    });
    assert.match(html, new RegExp(`data-proxy-btn="0" aria-pressed="${active}"`));
    assert.match(html, /8 casillas disponibles/);
    assert.match(html, /moverte y atacar en cualquier orden/);
    assert.match(html, /Ataque básico/);
    assert.match(html, /<details[^>]*>\s*<summary>Soporte y objetos <span>1<\/span>/);
    assert.match(html, /Pan curativo/);
    assert.match(html, /data-confirm-end[^>]*>Fin de turno/);
    assert.match(html, /data-open-history[^>]*>Historial/);
    assert.match(html, /Ada → &lt;Vigía&gt;/);
    assert.match(html, /data-aim-tile="3,4"/);
    assert.doesNotMatch(html, /Pasar a Fase/);
  }
});

test('distingue un enemigo dentro de alcance, una casilla y un enemigo fuera de alcance', () => {
  const source = { x: 2, y: 2 };
  const foes = [{ name: 'Alto', hp: 9, x: 6, y: 6 }, { name: 'Cerca', hp: 6, x: 3, y: 2 }];
  assert.equal(findNearestTarget(source, foes, [{ x: 3, y: 2 }]).name, 'Cerca');
  assert.equal(findNearestTarget(source, foes, [{ x: 2, y: 3 }]).hp, null);
  assert.deepEqual(findNearestTarget(source, foes, []), {
    name: 'Cerca', hp: 6, x: 3, y: 2, distance: 1, inRange: false
  });
});
