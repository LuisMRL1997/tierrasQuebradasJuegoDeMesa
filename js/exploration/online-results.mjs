// Resultados compartidos de un combate: monedas por jugador y voto de cada objeto.
import { saleValue, SOLD } from '../campaign/rewards.mjs';
import { lootName, lootStats } from '../campaign/loot-names.mjs';
import { QUESTS } from '../data/quests.mjs';
import { groupExperience } from '../campaign/spoils.mjs';
import { gameOverExits, gameOverSummary, showGameOver } from '../ui/game-over.mjs';
import { leaveFinishedRoom } from '../multiplayer/host-session.mjs';
import { rewardHints } from '../tutorial/lessons.mjs';
import { showTutorial } from '../tutorial/view.mjs';

export function createOnlineResults({ dialog, api }) {
  const document = dialog.ownerDocument;
  const hero = api.heroId();
  let current = null;
  const closed = new Set();
  dialog.addEventListener('close', () => closed.add(current));

  function line(tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
  }

  // La pantalla cooperativa va superpuesta: se sale de la página que la contiene.
  function lostExits() {
    const host = document.defaultView.parent;
    const exits = gameOverExits(host, 'multiplayer.html');
    const restart = () => {
      const { snapshot, memberId } = api.view();
      try {
        leaveFinishedRoom(host.sessionStorage, host.localStorage,
          { roomId: snapshot?.id, owner: snapshot?.ownerMemberId === memberId, protocol: host.location.protocol });
      } catch { /* sin almacenamiento no hay sesión que soltar */ }
      exits.restart();
    };
    return { menu: exits.menu, restart };
  }

  function lootRow(game, item) {
    const names = Object.fromEntries(game.party.map(unit => [unit.id, unit.name]));
    const name = lootName(item);
    const label = line('label', name);
    label.append(line('small', lootStats(item)));
    if (item.owner) {
      label.append(line('strong', item.owner === SOLD ? 'Vendido' : `Para ${names[item.owner]}`));
      return label;
    }
    const votes = game.lootVotes?.[item.id] ?? {};
    const select = document.createElement('select');
    select.dataset.loot = item.id;
    select.append(new Option('Votar por…', ''), ...game.party.map(unit => new Option(unit.name, unit.id)),
      new Option(`Vender y repartir (◈ ${saleValue(item)})`, 'sell'));
    select.value = votes[hero] ?? '';
    select.onchange = () => {
      if (select.value) api.send({ kind: 'manage', op: 'lootVote', args: [item.id, select.value] });
    };
    const cast = Object.entries(votes).map(([voter, to]) => `${names[voter]} → ${names[to] ?? 'vender'}`).join(' · ');
    label.append(select, line('small', cast || 'Sin votos'));
    return label;
  }

  function open(key, heading, body, action) {
    if (closed.has(key)) return;
    current = key;
    const title = line('h2', heading);
    title.id = 'results-title';
    const done = line('button', action);
    done.type = 'button';
    done.onclick = () => dialog.close();
    dialog.replaceChildren(title, ...body, done);
    if (!dialog.open) dialog.showModal();
    showTutorial(dialog, rewardHints, { host: dialog });
  }

  // Se abre con la victoria más reciente y se actualiza con cada voto hasta que el jugador la cierra.
  function show(game) {
    if (game.phase === 'lost') {
      dialog.close();
      showGameOver(document, gameOverSummary(game, 'El niño desaparecido'), lostExits());
      return;
    }
    // Lo que sigue sin repartir va antes que la victoria o misión más reciente.
    const entries = Object.entries(game.spoils ?? {});
    const [id, entry] = entries.find(([key, value]) => !closed.has(key) && value.loot.some(item => !item.owner))
      ?? entries.at(-1) ?? [];
    if (!id) return;
    const share = Math.floor((entry.coins ?? 0) / game.party.length);
    open(id, entry.quest ? `Misión completada: ${QUESTS[entry.quest].title}` : 'Victoria', [
      line('p', `Experiencia: +${entry.xp} para cada personaje (total ${groupExperience(game)}). Nivel del grupo: ${entry.level}.`),
      line('p', `Monedas: +${share} para cada jugador. En tu bolsa: ${game.wallets?.[hero] ?? 0}.`),
      line('h3', 'Objetos obtenidos'),
      ...(entry.loot.length ? entry.loot.map(item => lootRow(game, item)) : [line('p', 'Ningún objeto.')])
    ], 'Volver a explorar');
  }

  return { show };
}
