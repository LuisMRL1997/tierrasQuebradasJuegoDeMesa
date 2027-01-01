import assert from 'node:assert/strict';
import test from 'node:test';
import { createNavigationDialog } from '../../js/ui/navigation-dialog.mjs';
import { createNavigationDocument } from '../helpers/navigation-document.mjs';

const press = (document, key) => {
  const event = { key, stopped: false, prevented: false };
  event.stopPropagation = () => { event.stopped = true; };
  event.preventDefault = () => { event.prevented = true; };
  document.defaultView.capturing.forEach(listener => listener(event));
  return event;
};

test('Escape con el mapa o el diario abiertos no llega a la conversación de detrás', () => {
  const document = createNavigationDocument();
  const dialog = createNavigationDialog(document, { select() {}, track() {}, closed() {} });
  assert.equal(press(document, 'Escape').stopped, false);
  dialog.show('journal', { journal: [], tracked: null });
  const escape = press(document, 'Escape');
  assert.equal(escape.stopped, true);
  // El cierre nativo de la ventana sigue actuando.
  assert.equal(escape.prevented, false);
  assert.equal(press(document, 'm').stopped, false);
  dialog.close();
  assert.equal(press(document, 'Escape').stopped, false);
  dialog.dispose();
  assert.equal(document.defaultView.capturing.size, 0);
});
