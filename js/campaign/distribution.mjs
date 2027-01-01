// Reparto entre jugadores para el multijugador. Funciones puras: la red las aplicará en el servidor.
// El azar se inyecta siempre y no es el del motor de combate.

// Todos reciben lo mismo; el sobrante se descarta.
export function splitCoins(total, players) {
  if (!Number.isInteger(total) || total < 0 || !players.length) throw new Error('Reparto de monedas no válido.');
  const share = Math.floor(total / players.length);
  return Object.fromEntries(players.map(player => [player, share]));
}

// En multijugador cada jugador tiene su propio fondo y solo ve el suyo.
export function creditWallets(wallets, total, players) {
  const shares = splitCoins(total, players);
  return { ...wallets, ...Object.fromEntries(players.map(player => [player, (wallets[player] ?? 0) + shares[player]])) };
}

// Un voto por persona, propio o ajeno; el empate se sortea solo entre los más votados.
export function tallyVotes(candidates, votes, voters, random) {
  const counts = new Map(candidates.map(candidate => [candidate, 0]));
  for (const voter of voters) {
    const choice = votes[voter];
    if (counts.has(choice)) counts.set(choice, counts.get(choice) + 1);
  }
  const best = Math.max(...counts.values());
  if (!(best > 0)) return null;
  const tied = candidates.filter(candidate => counts.get(candidate) === best);
  return tied.length === 1 ? tied[0] : tied[Math.floor(random() * tied.length)];
}

// Cada objeto se adjudica por separado y lo ya adjudicado no vuelve a sortearse.
export function awardLoot({ items, votes, members, voters = members, awarded = {}, random }) {
  const result = { ...awarded };
  for (const { id } of items) {
    if (result[id]) continue;
    const winner = tallyVotes(members, votes[id] ?? {}, voters, random);
    if (winner) result[id] = winner;
  }
  return result;
}

// Contrato de la elección colectiva de rasgo: se resuelve cuando ha votado todo el grupo.
export const createTraitBallot = (choice, voters) =>
  ({ level: choice.level, options: [...choice.options], voters: [...voters], votes: {} });

export function voteTrait(ballot, voter, option) {
  if (!ballot.voters.includes(voter) || !ballot.options.includes(option)) return ballot;
  return { ...ballot, votes: { ...ballot.votes, [voter]: option } };
}

export function resolveTraitBallot(ballot, random) {
  if (ballot.voters.some(voter => !ballot.votes[voter])) return null;
  return tallyVotes(ballot.options, ballot.votes, ballot.voters, random);
}
