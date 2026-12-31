// Cuadro de diálogo sobre el elemento existente: título, frase y respuestas. Solo texto, nunca HTML.
export function createDialogueBox(dialog) {
  const close = dialog.querySelector('button');
  const answers = dialog.ownerDocument.createElement('div');
  answers.className = 'answers';
  dialog.insertBefore(answers, close);

  return {
    get open() { return !dialog.hidden; },
    show(title, text, options = [], onChoose) {
      dialog.querySelector('h2').textContent = title;
      dialog.querySelector('p').textContent = text;
      answers.replaceChildren(...options.map(option => {
        const button = dialog.ownerDocument.createElement('button');
        button.type = 'button';
        button.textContent = option.text;
        button.addEventListener('click', () => onChoose(option));
        return button;
      }));
      dialog.hidden = false;
      (answers.firstChild ?? close).focus();
    },
    hide() {
      dialog.hidden = true;
      answers.replaceChildren();
    },
    dispose() {
      answers.remove();
    }
  };
}
