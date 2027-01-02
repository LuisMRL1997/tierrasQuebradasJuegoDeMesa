import { recordEquippedOwnership, validLoadout } from './loadout.mjs';
import { validCharacter } from './character.mjs';
import { validCampaign } from './campaign.mjs';
import { newProgress, validProgress } from './campaign-rewards.mjs';
import { validCombat, validInventory } from './combat-save.mjs';

export const SAVE_KEY = 'tq:realtime:cazal:1';
export const CAMPAIGN_SAVE_KEY = 'tq:realtime:cazal:2';
export const CAMPAIGN_SLOT_PREFIX = `${CAMPAIGN_SAVE_KEY}:partida:`;
export const validSlot = slot => slot === 'anterior' || /^[a-f\d-]{36}$/.test(slot);

export class RealtimeSaveConflict extends Error {}

function validHero(hero) {
  return hero && Number.isFinite(hero.x) && Number.isFinite(hero.z)
    && Number.isFinite(hero.hp) && hero.hp >= 0
    && Number.isFinite(hero.fv) && hero.fv >= 0
    && Number.isSafeInteger(hero.durability) && hero.durability >= 0;
}

function validArmorDurability(values) {
  return values && typeof values === 'object' && !Array.isArray(values)
    && Object.entries(values).every(([id, value]) => /^(0|[1-9]\d*)$/.test(id)
      && Number.isSafeInteger(value) && value >= 0);
}

export function createRealtimeStore(storage, cls = 'arcanista', locks, { campaign = false, slot = 'anterior' } = {}) {
  if (campaign && !validSlot(slot)) throw new Error('La ranura de partida no es válida.');
  const key = campaign ? (slot === 'anterior' ? CAMPAIGN_SAVE_KEY : CAMPAIGN_SLOT_PREFIX + slot)
    : cls === 'arcanista' ? SAVE_KEY : `${SAVE_KEY}:${cls}`;
  let revision = null;
  const store = {
    load() {
      const raw = storage.getItem(key);
      if (raw === null) {
        revision = null;
        return {};
      }
      const state = JSON.parse(raw);
      if (!state || !Array.isArray(state.defeated) || !state.defeated.every(id => typeof id === 'string')
        || !Number.isSafeInteger(state.coins) || state.coins < 0
        || (campaign && !validCharacter(state.character))
        || (Object.hasOwn(state, 'campaign') && !validCampaign(state.campaign))
        || (Object.hasOwn(state, 'progress') && !validProgress(state.progress))
        || (Object.hasOwn(state, 'hero') && !validHero(state.hero))
        || (Object.hasOwn(state, 'inventory') && !validInventory(state.inventory))
        || (Object.hasOwn(state, 'combat') && !validCombat(state.combat))
        || (Object.hasOwn(state, 'loadout') && !validLoadout(state.loadout))
        || (Object.hasOwn(state, 'armorDurability') && !validArmorDurability(state.armorDurability))
        || (Object.hasOwn(state, 'stagnantUsed') && typeof state.stagnantUsed !== 'boolean')) {
        throw new Error('Partida experimental no válida.');
      }
      revision = raw;
      return state;
    },
    async loadForPlay(onMigrationDeferred) {
      const state = store.load();
      if (!campaign || !state.character || state.progress?.equipmentOwnership === true) return state;
      state.progress ??= newProgress();
      recordEquippedOwnership(state.loadout, state.progress.loot);
      state.progress.equipmentOwnership = true;
      try {
        await store.save(state);
      } catch (error) {
        if (error?.name !== 'QuotaExceededError') throw error;
        onMigrationDeferred?.();
      }
      return state;
    },
    async save(state) {
      const raw = JSON.stringify(state);
      const write = () => {
        if (storage.getItem(key) !== revision) {
          throw new RealtimeSaveConflict('Otra pestaña modificó este guardado. Se conservó su progreso; recarga para continuar guardando.');
        }
        storage.setItem(key, raw);
        revision = raw;
      };
      if (locks) await locks.request(key, write);
      else write();
    },
    reset() {
      storage.removeItem(key);
      revision = null;
    }
  };
  return store;
}
