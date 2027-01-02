import assert from 'node:assert/strict';
import test from 'node:test';
import { bindInput } from '../../js/realtime/input.mjs';

function target() {
  const handlers = new Map();
  return {
    addEventListener: (type, handler) => handlers.set(type, handler),
    send: (type, detail) => handlers.get(type)(detail),
    getBoundingClientRect: () => ({ width: 100, height: 100, left: 0, top: 0 }),
    firstElementChild: { style: {} },
    setPointerCapture() {}
  };
}

function setup() {
  const win = target();
  const viewport = target();
  const stick = target();
  const aimStick = target();
  viewport.ownerDocument = { defaultView: win };
  let pad;
  let offset = 0;
  let current;
  const casts = [];
  win.navigator = { getGamepads: () => [pad] };
  const input = bindInput({
    viewport, stick, aimStick, sprint: target(), basic: target(), skills: [target()],
    hotkeys: ['Digit1'], fire: slot => casts.push([slot, current.aimX, current.aimZ]),
    getAim: (x, y) => ({ x: x - offset, z: y }),
    screenVector: (x, z) => ({ x, z })
  });
  return {
    casts,
    stick,
    aimStick,
    moveScene: next => { offset = next; },
    gamepad: axes => { pad = { axes, buttons: [] }; },
    mouse: () => viewport.send('pointermove', { pointerType: 'mouse', clientX: 5, clientY: 4 }),
    touch: () => viewport.send('pointerdown', { pointerType: 'touch', pointerId: 2, button: 0, clientX: 8, clientY: 3 }),
    key: code => win.send('keydown', { code, target: {}, preventDefault() {} }),
    tick() {
      current = input.read();
      input.flush();
      return current;
    }
  };
}

test('el cursor inmóvil se reproyecta al mover al héroe y apuntar con el teclado', () => {
  const play = setup();
  assert.equal(play.tick().aimX, undefined);
  play.mouse();
  assert.equal(play.tick().aimX, 5);
  play.key('KeyD');
  play.moveScene(2);
  play.key('Digit1');
  play.key('Space');
  const intent = play.tick();
  assert.equal(intent.x, 1);
  assert.equal(intent.attack, true);
  assert.equal(intent.aimX, 3);
  assert.equal(intent.aimZ, 4);
  assert.deepEqual(play.casts[0], [0, 3, 4]);
  assert.deepEqual(play.casts[1], [-1, 3, 4]);
});

test('táctil y mando conservan su dirección al moverse sin que la recupere el ratón', () => {
  const play = setup();
  play.mouse();
  play.tick();
  play.touch();
  play.moveScene(2);
  assert.equal(play.tick().aimX, 8);
  play.mouse();
  assert.equal(play.tick().aimX, 3);
  play.gamepad([0, 0, -1, 0]);
  assert.equal(play.tick().aimX, -1);
  play.gamepad([0, 0, 0, 0]);
  assert.equal(play.tick().aimX, -1);
});

test('las palancas táctiles permiten moverse y apuntar a la vez', () => {
  const play = setup();
  play.stick.send('pointerdown', { pointerId: 1, clientX: 100, clientY: 50 });
  play.aimStick.send('pointerdown', { pointerId: 2, clientX: 50, clientY: 0 });
  assert.deepEqual([play.tick().x, play.tick().aimZ], [1, -1]);
  play.aimStick.send('pointerup', { pointerId: 2 });
  play.stick.send('pointerup', { pointerId: 1 });
  assert.deepEqual([play.tick().x, play.tick().aimZ], [0, -1]);
});
