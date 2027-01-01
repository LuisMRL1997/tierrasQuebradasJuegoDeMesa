// Resultados de un combate de campaña. Se leen de la partida guardada, así que sobreviven a una recarga.
import { saleValue, sellLoot, SOLD } from '../campaign/rewards.mjs';
import { lootName, lootStats } from '../campaign/loot-names.mjs';
import { QUESTS } from '../data/quests.mjs';
import { assignLoot, groupExperience, pendingReport } from '../campaign/spoils.mjs';
import { rewardHints } from '../tutorial/lessons.mjs';
import { showTutorial } from '../tutorial/view.mjs';

function line(document, tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

// load(): partida actual; commit(game): la guarda. multiplayer queda para el reparto por votos.
export function createResultsPanel({ dialog, load, commit, closed = () => {} }) {
  const document = dialog.ownerDocument;
  // Cerrar sin repartir deja el botín pendiente en el inventario del grupo.
  dialog.addEventListener('close', () => {
    const game = load();
    const report = pendingReport(game);
    if (report) {
      report[1].seen = true;
      commit(game);
    }
    closed();
  });

  function render(game, entry) {
    const title = line(document, 'h2', entry.quest ? `Misión completada: ${QUESTS[entry.quest].title}` : 'Victoria');
    title.id = 'results-title';
    const loot = entry.loot.map(item => {
      const name = lootName(item);
      const label = line(document, 'label', name);
      label.append(line(document, 'small', lootStats(item)));
      const select = document.createElement('select');
      select.dataset.loot = item.id;
      select.append(new Option('Elegir quién lo recibe…', ''), ...game.party.map(unit => new Option(unit.name, unit.id)),
        new Option(item.owner === SOLD ? 'Vendido' : `Rechazar y vender (◈ ${saleValue(item)})`, SOLD));
      select.value = item.owner ?? '';
      select.disabled = !!item.owner;
      select.onchange = () => {
        const current = load();
        const done = select.value === SOLD ? sellLoot(current, item.id) : assignLoot(current, item.id, select.value);
        if (!done) return;
        commit(current);
        select.disabled = true;
      };
      label.append(select);
      return label;
    });
    const done = line(document, 'button', 'Volver a explorar');
    done.type = 'button';
    done.onclick = () => dialog.close();
    dialog.replaceChildren(title,
      line(document, 'p', `Experiencia: +${entry.xp} para cada personaje (total ${groupExperience(game)}). Nivel del grupo: ${entry.level}.`),
      line(document, 'p', entry.coins === null
        ? `Monedas: ya sumadas al fondo común (${game.gold}).`
        : `Monedas: +${entry.coins} al fondo común (${game.gold}).`),
      line(document, 'h3', 'Objetos obtenidos'),
      ...(loot.length ? loot : [line(document, 'p', 'Ningún objeto.')]), done);
  }

  return {
    show() {
      const game = load();
      const report = pendingReport(game);
      if (!report || dialog.open) return false;
      render(game, report[1]);
      dialog.showModal();
      showTutorial(dialog, rewardHints, { host: dialog });
      return true;
    }
  };
}
