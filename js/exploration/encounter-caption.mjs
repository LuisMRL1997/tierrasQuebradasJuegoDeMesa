export function createEncounterCaption(document) {
  const caption = document.createElement('p');
  caption.className = 'encounter-caption';
  caption.setAttribute('role', 'status');
  document.body.append(caption);
  let timer;
  return {
    show(line) {
      clearTimeout(timer);
      caption.textContent = line;
      timer = setTimeout(() => { caption.textContent = ''; }, 2200);
    },
    dispose() {
      clearTimeout(timer);
      caption.remove();
    }
  };
}
