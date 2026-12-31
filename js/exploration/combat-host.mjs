// Ejecuta el motor y la vista de combate existentes para un encuentro iniciado al explorar.
// Juega sobre la campaña guardada: experiencia, recompensas, consumibles y bajas quedan registrados.
import { beginEncounterCombat } from './begin-combat.mjs';
import { mountCampaign } from './campaign-session.mjs';
import { watchHeroPortraits } from '../ui/hero-portraits.mjs';
import { installAudio } from '../audio/index.mjs';

function control(label, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.onclick = action;
  return button;
}

// request: { slot, heroes?, stage, scenario, map, participants: [{ ref, x, z }], exploration, resume }
function start(request) {
  // El motor exige objetos de esta ventana y los recibidos pertenecen a la que explora.
  const data = structuredClone(request);
  document.documentElement.dataset.combatScenario = data.scenario;
  const { context, ports, panels, battle, state } = mountCampaign(data);
  // Al vencer no se muestra el refugio: los resultados los presenta el escenario.
  panels.use(() => { document.querySelector('#app').innerHTML = ''; });
  if (!data.resume) beginEncounterCombat(data, state, ports.domain);
  if (context.save() === false) throw new Error('No se pudo guardar el combate en la campaña.');
  // Consulta para pruebas y depuración.
  window.tqExploreCombat.snapshot = () => structuredClone(context.state);
  // Solo para pruebas: un pan menos y el último personaje caído.
  window.tqExploreCombat.consumeForTest = () => {
    const [first] = context.state.party;
    first.inventory.bread = (first.inventory.bread ?? 1) - 1;
    context.state.party.at(-1).hp = 0;
    return first.inventory.bread;
  };
  // Solo para pruebas: deja sin vida a los enemigos y cierra el turno por el camino normal.
  window.tqExploreCombat.finishForTest = () => {
    for (const enemy of context.state.enemies) enemy.hp = 0;
    context.endTurn();
  };
  ports.sessionState.selected = 'move';
  context.render();
  window.addEventListener('resize', () => battle.layout?.());

  return new Promise(resolve => {
    const finish = () => {
      clearInterval(watch);
      battle.representation.close();
      resolve();
    };
    const bar = document.createElement('div');
    bar.className = 'explore-combat__bar';
    // El combate ya forma parte de la campaña: salir no lo deshace.
    bar.append(control('Salir (el combate queda guardado)', () => window.parent.location.assign('index.html')));
    document.body.append(bar);
    const watch = setInterval(() => {
      const { phase } = context.state;
      if (phase === 'battle' || document.querySelector('#duel').open) return;
      clearInterval(watch);
      // La victoria vuelve sin más al escenario, donde se muestran los resultados.
      if (phase !== 'lost') return finish();
      const dialog = document.createElement('dialog');
      dialog.className = 'explore-combat__result';
      dialog.addEventListener('cancel', event => event.preventDefault());
      const title = document.createElement('p');
      title.textContent = 'El grupo ha caído. El encuentro sigue pendiente.';
      dialog.append(title, control('Volver a explorar', finish));
      bar.remove();
      document.body.append(dialog);
      dialog.showModal();
    }, 500);
  });
}

installAudio(window);
watchHeroPortraits(document);
window.tqExploreCombat = { start };
