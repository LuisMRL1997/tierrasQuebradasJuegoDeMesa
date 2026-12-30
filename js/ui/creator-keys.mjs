// Atajos del creador: pulsan los mismos botones que el ratón y el tacto.
const actions = { ArrowLeft: '#older', ArrowRight: '#newer', s: '#nextStep', a: '#prevStep' };

export function creatorShortcut(root, event) {
  const shell = root.querySelector('.creator-shell');
  if (!shell || event.ctrlKey || event.metaKey || event.altKey) return false;
  if (event.target?.matches?.('input, select, textarea') || root.ownerDocument.querySelector('dialog[open]')) return false;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  const number = /^[1-6]$/.test(key) ? Number(key) - 1 : -1;
  // En el primer paso «anterior» saldría del creador, así que no tiene atajo.
  if (key === 'a' && shell.querySelector('.creator-step-node')?.getAttribute('aria-current') === 'step') return false;
  const button = number >= 0 ? shell.querySelectorAll('.creator-step-node')[number]
    : Object.hasOwn(actions, key) ? shell.querySelector(actions[key]) : null;
  if (!button || button.disabled) return false;
  button.click();
  return true;
}

export function bindCreatorShortcuts(root) {
  const document = root.ownerDocument;
  if (!document?.addEventListener) return;
  document.addEventListener('keydown', event => {
    if (creatorShortcut(root, event)) event.preventDefault();
  });
}
