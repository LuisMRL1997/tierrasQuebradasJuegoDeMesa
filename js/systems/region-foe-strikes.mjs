// Técnicas y veneno de los enemigos de región, alrededor de su ataque básico.
import { FOE_SKILLS } from '../data/region-foes.mjs';
import { applySnakeVenom } from './snake-venom.mjs';

export function prepareFoeStrike(enemy, round) {
  const id = enemy.foeSkills?.find(key => round >= (enemy.foeReady?.[key] ?? 0) &&
    (FOE_SKILLS[key].effect !== 'heal' || enemy.hp * 2 < enemy.max));
  if (!id) return null;
  enemy.foeReady = { ...enemy.foeReady, [id]: round + FOE_SKILLS[id].cooldown };
  return FOE_SKILLS[id];
}

export function resolveFoeStrike(enemy, target, dealt, technique, { alive, log, timeline }) {
  if (technique?.effect === 'heal') {
    enemy.hp = Math.min(enemy.max, enemy.hp + Math.ceil(enemy.max / 4));
    log(enemy.name + ' se recompone.');
  }
  if (dealt <= 0 || !alive(target)) return;
  if (technique?.effect === 'root') {
    // Quien ya actuó esta ronda descuenta una al cerrarla: necesita otra para su próximo turno.
    const at = unit => timeline?.findIndex(entry => entry.id === unit.id);
    target.root = Math.max(target.root || 0, at(target) > at(enemy) ? 1 : 2);
  }
  if (technique?.effect === 'bleed') target.bleed61 = 2;
  if (technique?.effect === 'wear' && target.armorDur > 0 && !--target.armorDur) {
    target.armor = 0;
    target.armorBroken = true;
    log(target.name + ' · armadura rota.');
  }
  if (enemy.venomous) applySnakeVenom(target, { alive, log });
}
