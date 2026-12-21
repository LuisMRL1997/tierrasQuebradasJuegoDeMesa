import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyCombatButtons,
  findNearestTarget,
  inferBattlePhase,
  inferPlaybackPhase,
  renderPhasePanel,
  renderPhaseStepper,
  renderTurnOrderCard
} from '../../js/ui/battle-phases.mjs';

test('infiere la fase natural según habilidad activa y acciones restantes', () => {
  assert.equal(inferBattlePhase({ currentSkill: 'move', actionsLeft: 2, physicalLeft: 0, hasMoveTiles: true }), 'move');
  assert.equal(inferBattlePhase({ currentSkill: 'basic', actionsLeft: 1, physicalLeft: 0, hasMoveTiles: true }), 'action');
  assert.equal(inferBattlePhase({ currentSkill: 'rest', actionsLeft: 1, physicalLeft: 0, hasMoveTiles: false }), 'reaction');
  assert.equal(inferBattlePhase({ currentSkill: 'basic', actionsLeft: 0, physicalLeft: 0, hasMoveTiles: false }), 'end');
  assert.equal(inferBattlePhase({ currentSkill: 'basic', actionsLeft: 0, physicalLeft: 1, hasMoveTiles: false }), 'action');
});

test('clasifica botones reales del motor en movimiento, combate y soporte sin mutarlos', () => {
  const mk = (skill, label, item = '') => ({
    dataset: { skill, item },
    disabled: false,
    classList: { contains: () => false },
    matches: sel => (item ? sel.includes('[data-item]') : false),
    querySelector: sel => (sel === 'strong' ? { textContent: label } : null),
    querySelectorAll: () => [],
    textContent: label
  });
  const btns = [
    mk('move', 'Mover'),
    mk('basic', 'Ataque básico'),
    mk('auraStrike', 'Golpe de Aura'),
    mk('rest', 'Descansar'),
    mk('', 'Pan curativo', 'bread')
  ];
  const res = classifyCombatButtons(btns, 'auraStrike');
  assert.equal(res.moveBtn.title, 'Mover');
  assert.equal(res.combat.length, 2);
  assert.equal(res.combat[1].active, true);
  assert.equal(res.support.length, 2);
});

test('renderiza el stepper de 5 fases, el orden de turno y el resumen de fin de turno escapando datos externos', () => {
  const stepper = renderPhaseStepper({ activePhase: 'action', completedPhases: new Set(['start', 'move']) });
  assert.match(stepper, /FASE ACTUAL/);
  assert.match(stepper, /data-battle-phase="move"/);
  assert.match(stepper, /data-battle-phase="end"/);

  const order = renderTurnOrderCard({ actor: { name: '<Ada>' }, nextActor: { name: 'Centinela', side: 'enemy' } });
  assert.match(order, /&lt;Ada&gt;/);
  assert.match(order, /Centinela/);

  const summary = renderPhasePanel({
    phase: 'end',
    actor: { name: 'Ada', hp: 9, fv: 0, actions: 0 },
    nextActor: { name: 'Centinela' },
    stats: { hp: 11 },
    skill: ['Fin'],
    combatButtons: [],
    supportButtons: [],
    lastActionText: '',
    turnEvents: ['Mover · Casilla (4, 3)'],
    moveCount: 0,
    targetCount: 0,
    canEndTurn: true
  });
  assert.match(summary, /FIN DE TURNO · RESUMEN/);
  assert.match(summary, /Confirmar y Pasar Turno/);
  assert.match(summary, /Mover · Casilla \(4, 3\)/);
});

test('invierte dirección y marca en rojo el stepper durante el turno enemigo y muestra alcance de movimiento', () => {
  const allyStepper = renderPhaseStepper({ activePhase: 'move', isEnemy: false });
  assert.match(allyStepper, /battle-phases--ally/);
  assert.match(allyStepper, /→/);
  assert.match(allyStepper, /FASE ACTUAL/);

  const enemyStepper = renderPhaseStepper({ activePhase: 'action', isEnemy: true });
  assert.match(enemyStepper, /battle-phases--enemy/);
  assert.match(enemyStepper, /←/);
  assert.match(enemyStepper, /TURNO ENEMIGO/);

  assert.equal(inferPlaybackPhase({ moved: true }), 'move');
  assert.equal(inferPlaybackPhase({ from: 10, to: 6, target: 'Ada' }), 'action');
  assert.equal(inferPlaybackPhase({ from: 6, to: 9, target: 'Ada' }), 'reaction');

  const movePanel = renderPhasePanel({
    phase: 'move',
    actor: { name: 'Ada', hp: 10, fv: 2, actions: 2, physical59: 1 },
    nextActor: { name: 'Centinela' },
    stats: { hp: 10, move: 3 },
    skill: ['Mover'],
    combatButtons: [],
    supportButtons: [],
    lastActionText: 'Ada · Golpe: -4 PS',
    turnEvents: [],
    moveCount: 8,
    targetCount: 0,
    canEndTurn: true
  });
  assert.match(movePanel, /Alcance: <strong>3 cas\.<\/strong>/);
  assert.match(movePanel, /2 \+1 fís\./);
  assert.match(movePanel, /Ada · Golpe: -4 PS/);

  const nearestIn = findNearestTarget(
    { x: 2, y: 2 },
    [{ name: 'Lejano', hp: 9, x: 8, y: 8 }, { name: 'Cercano', hp: 6, x: 3, y: 2 }],
    [{ x: 3, y: 2 }]
  );
  assert.equal(nearestIn.name, 'Cercano');
  assert.equal(nearestIn.inRange, true);
  assert.equal(nearestIn.distance, 1);

  const nearestOut = findNearestTarget(
    { x: 1, y: 1 },
    [{ name: 'Lejano', hp: 9, x: 8, y: 8 }, { name: 'Centinela', hp: 7, x: 4, y: 2 }],
    []
  );
  assert.equal(nearestOut.name, 'Centinela');
  assert.equal(nearestOut.inRange, false);
  assert.equal(nearestOut.distance, 3);
});
