import { forgetSpentExtra } from './ammunition.mjs';

// Talentos que fabrican un cuchillo arrojadizo al comenzar el turno de su dueño.
const SOURCES = [
  { cls: 'encantador', talent: 'enCollector', name: 'Recolector' },
  { cls: 'barbaro', talent: 'baScavenge', name: 'Rebuscar' }
];

// Rebuscar II a IV conservan su botín especial: una vez por combate, con el primer cuchillo.
const SCAVENGED = [
  ['baScavenge4', { knife: 5, shuriken: 3, tomahawk: 1 }],
  ['baScavenge3', { knife: 5, shuriken: 2 }],
  ['baScavenge2', { knife: 2 }]
];

function scavengeOnce(context, p) {
  if (p.baScavenged) return;
  p.baScavenged = true;
  context.grantPhysical(p);
  const loot = SCAVENGED.find(([talent]) => context.hasTalent(p, talent))?.[1] ?? {};
  for (const [key, amount] of Object.entries(loot)) {
    forgetSpentExtra(p, key);
    p.inventory[key] = (p.inventory[key] || 0) + amount;
  }
  context.log(p.name + ' · Rebuscar permite una acción física adicional este turno.');
}

export function grantTurnKnife(context, p) {
  const source = SOURCES.find(item => item.cls === p.cls && context.hasTalent(p, item.talent));
  if (!source) return;
  // La marca viaja con la partida: recargar o repetir el inicio del turno no duplica el cuchillo.
  const turn = context.state.stage + ':' + context.state.round;
  if (p.turnKnife === turn) return;
  p.turnKnife = turn;
  p.inventory ??= {};
  forgetSpentExtra(p, 'knife');
  const upgraded = source.talent === 'enCollector' && context.hasTalent(p, 'enCollector2');
  const third = source.talent === 'enCollector' && context.hasTalent(p, 'enCollector3');
  const amount = upgraded || third ? 2 : 1;
  p.inventory.knife = (p.inventory.knife || 0) + amount;
  context.log(p.name + ' · ' + source.name + ' prepara ' + amount + (amount===1?' cuchillo arrojadizo.':' cuchillos arrojadizos.'));
  if (third) {
    p.enCollectorTurns = (p.enCollectorTurns || 0) + 1;
    if (p.enCollectorTurns % 3 === 0) {
      forgetSpentExtra(p, 'shuriken');
      p.inventory.shuriken = (p.inventory.shuriken || 0) + 1;
      context.log(p.name + ' · Recolector prepara 1 shuriken.');
    }
  }
  if (source.talent === 'baScavenge') scavengeOnce(context, p);
}
