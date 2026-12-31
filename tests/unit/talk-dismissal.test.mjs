import test from 'node:test';
import assert from 'node:assert/strict';
import {createTalkDismissal} from '../../js/exploration/talk-dismissal.mjs';

function fixture() {
  const sent = [];
  const dialogue = {open: false, show() { this.open = true; }, hide() { this.open = false; }};
  return {sent, dialogue, talk: createTalkDismissal(dialogue, {choose: option => sent.push(option)})};
}

test('cerrar una conversación del servidor se lo comunica una sola vez', () => {
  const {sent, dialogue, talk} = fixture();
  talk.show('Vigía', 'Alto');
  talk.dismiss();
  talk.dismiss();
  assert.deepEqual(sent, [-1]);
  assert.equal(dialogue.open, false);
});

test('los avisos locales y los cierres del servidor no mandan nada', () => {
  const {sent, dialogue, talk} = fixture();
  talk.notice('No disponible', 'Sin tienda');
  talk.end();
  assert.equal(dialogue.open, true);
  talk.dismiss();
  talk.show('Vigía', 'Alto');
  talk.end();
  assert.equal(dialogue.open, false);
  talk.dismiss();
  assert.deepEqual(sent, []);
});
