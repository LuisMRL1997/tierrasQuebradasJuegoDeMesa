import { advancePartyLevel } from '../systems/player-progression.mjs';

export const XP_PER_LEVEL = 100;
export const groupLevel = game => Math.max(1, ...game.party.map(unit => unit.level));
export const partialExperience = game => game.campaignExperience?.partial ?? 0;
export const groupExperience = game => XP_PER_LEVEL * (groupLevel(game) - 1) + partialExperience(game);

const nonnegative = value => Number.isSafeInteger(value) && value >= 0;

export function validExperience(progress) {
  if (progress === undefined) return true;
  return !!progress && nonnegative(progress.partial) && progress.partial < XP_PER_LEVEL
    && nonnegative(progress.encounterId) && progress.encounterId > 0
    && nonnegative(progress.xp) && nonnegative(progress.levels);
}

export function awardExperience(game, encounterId, xp) {
  if (game.practice || game.isPractice || game.training || !nonnegative(xp) || !nonnegative(encounterId)
    || encounterId <= (game.campaignExperience?.encounterId ?? 0)) return null;
  const total = partialExperience(game) + xp;
  if (!Number.isSafeInteger(total)) return null;
  const levels = Math.floor(total / XP_PER_LEVEL);
  for (let i = 0; i < levels; i++) advancePartyLevel(game.party);
  game.campaignExperience = { partial: total % XP_PER_LEVEL, encounterId, xp, levels };
  return { encounterId, xp, levels };
}
