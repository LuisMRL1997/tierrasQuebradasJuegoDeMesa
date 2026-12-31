// Fin definitivo de una campaña: resumen de la aventura y salidas posibles.
import { C } from '../data/catalogs.mjs';
import { resolveClassTheme } from '../data/class-themes.mjs';

export function gameOverSummary(game, title = 'Campaña') {
  return {
    title,
    // La fase del capítulo perdido coincide con los encuentros ganados antes.
    cleared: game.stage,
    level: Math.max(...game.party.map(unit => unit.level)),
    heroes: game.party.map(unit => ({
      name: unit.name, className: C[resolveClassTheme(unit).key]?.name ?? '', level: unit.level
    }))
  };
}

export function showGameOver(document, summary, { menu, restart }) {
  const open = document.querySelector('dialog.game-over');
  if (open) return open;
  const element = (tag, text) => {
    const item = document.createElement(tag);
    item.textContent = text;
    return item;
  };
  const dialog = document.createElement('dialog');
  dialog.className = 'game-over';
  dialog.setAttribute('aria-labelledby', 'game-over-title');
  // No hay vuelta atrás: Esc no cierra la pantalla.
  dialog.addEventListener('cancel', event => event.preventDefault());
  dialog.addEventListener('keydown', event => { if (event.key === 'Escape') event.preventDefault(); });
  const title = element('h2', 'Game Over');
  title.id = 'game-over-title';
  const heroes = document.createElement('ul');
  heroes.append(...summary.heroes.map(hero =>
    element('li', [hero.name, hero.className, `nivel ${hero.level}`].filter(Boolean).join(' · '))));
  const actions = document.createElement('div');
  actions.className = 'game-over__actions';
  for (const [id, label, action] of [['menu', 'Menú principal', menu], ['restart', 'Nueva campaña', restart]]) {
    const button = element('button', label);
    button.type = 'button';
    button.dataset.gameOver = id;
    button.onclick = action;
    actions.append(button);
  }
  dialog.append(title,
    element('p', `El grupo ha caído y «${summary.title}» ha terminado para siempre.`),
    element('p', `Encuentros superados: ${summary.cleared}. Nivel alcanzado: ${summary.level}.`),
    heroes, actions);
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

// Rutas de salida comunes; en una pantalla superpuesta se navega la ventana que la contiene.
export const gameOverExits = (target, restart = 'index.html?campana=nueva') => ({
  menu: () => target.location.assign('index.html'),
  restart: () => target.location.assign(restart)
});
