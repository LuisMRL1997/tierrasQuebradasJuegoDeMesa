// Un único oyente por documento da sonido a botones y selectores sin tocar cada vista.
const CONTROLS = 'button, [role="button"], [role="tab"], summary';
const CANCEL = /^\s*(✕|×|cerrar|cancelar|volver|salir|atrás|close|cancel|back|exit)/i;
const CONFIRM = /^\s*(confirmar|aceptar|usar|guardar|comenzar|empezar|crear|estoy listo|save)/i;
const NAVIGATION = '[role="tab"], nav button, summary, [data-step], [data-menu-theme], [data-menu-font]';

export function uiSoundFor(control) {
  if (control.disabled || control.getAttribute('aria-disabled') === 'true') return 'ui.invalid';
  const label = control.textContent || control.getAttribute('aria-label') || '';
  if (CANCEL.test(label)) return 'ui.cancel';
  if (CONFIRM.test(label)) return 'ui.confirm';
  return control.matches(NAVIGATION) ? 'ui.navigate' : 'ui.select';
}

export function connectUi(doc, play) {
  const sound = event => {
    // Las pulsaciones que el juego simula (tablero 3D) no suenan como botones.
    if (!event.isTrusted) return;
    const control = event.target.closest?.(CONTROLS);
    if (control) play(uiSoundFor(control));
  };
  // Un botón desactivado no emite «click», pero sí el inicio de la pulsación.
  const blocked = event => {
    if (event.target.closest?.('button:disabled')) sound(event);
  };
  doc.addEventListener('click', sound, true);
  doc.addEventListener('pointerdown', blocked, true);
}
