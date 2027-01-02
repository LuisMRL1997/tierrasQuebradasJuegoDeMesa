import { CAMPAIGN_SLOT_PREFIX, createRealtimeStore, validSlot } from './store.mjs';
import { KITS } from './kits.mjs';

const LAST_SLOT = `${CAMPAIGN_SLOT_PREFIX}ultima`;

export function realtimeLibrary(storage, locks) {
  const open = slot => createRealtimeStore(storage, undefined, locks, { campaign: true, slot });
  const candidates = () => ['anterior', ...Array.from({ length: storage.length }, (_, index) => storage.key(index))
    .filter(key => key?.startsWith(CAMPAIGN_SLOT_PREFIX)).map(key => key.slice(CAMPAIGN_SLOT_PREFIX.length))
    .filter(validSlot)];
  const recent = () => (storage.getItem(LAST_SLOT) ?? '').split(',').filter(validSlot);
  const remember = slots => {
    if (slots.length) storage.setItem(LAST_SLOT, slots.join(','));
    else storage.removeItem(LAST_SLOT);
  };
  const last = () => [...new Set([...recent(), ...candidates().reverse()])].find(slot => {
    try {
      return Boolean(open(slot).load().character);
    } catch {
      return false;
    }
  }) ?? null;
  return {
    open,
    get last() { return last(); },
    select(slot) {
      if (!validSlot(slot)) return false;
      try {
        remember([slot, ...recent().filter(item => item !== slot)]);
        return true;
      } catch (error) {
        if (error?.name !== 'QuotaExceededError') throw error;
        return false;
      }
    },
    remove(slot) {
      open(slot).reset();
      const next = last();
      remember(next ? [next, ...recent().filter(item => item !== slot && item !== next)] : []);
    },
    list: () => candidates().flatMap(slot => {
      try {
        const { character, campaign, progress } = open(slot).load();
        return character ? [{ slot, character, campaign, progress }] : [];
      } catch (error) {
        return [{ slot, error: error.message }];
      }
    })
  };
}

export function showRealtimeLibrary(dialog, library, navigate, confirm) {
  const list = dialog.querySelector('[data-rt-slots]');
  const makeButton = (text, action) => {
    const button = dialog.ownerDocument.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.onclick = action;
    return button;
  };
  const refresh = () => {
    list.replaceChildren();
    const slots = library.list();
    const last = slots.find(item => item.slot === library.last && item.character);
    if (last) list.append(makeButton('Continuar última partida', () => navigate(`?partida=${last.slot}`)));
    for (const { slot, character, campaign, progress, error } of slots) {
      if (error) {
        const note = dialog.ownerDocument.createElement('p');
        note.textContent = error;
        list.append(note);
        continue;
      }
      const quest = campaign?.quests['nino-desaparecido'];
      const stage = quest === 'done' ? 'Choco: completada' : quest === 'accepted' ? 'Choco: en curso' : 'Prólogo';
      list.append(makeButton(`Cargar ${character.name} · ${KITS[character.cls].name} · Nv. ${progress?.level ?? 1} · ${stage}`,
        () => navigate(`?partida=${slot}`)),
      makeButton(`Eliminar ${character.name}`, () => {
        if (!confirm(`¿Eliminar definitivamente la partida de ${character.name}?`)) return;
        library.remove(slot);
        refresh();
      }));
    }
  };
  dialog.querySelector('[data-rt-new]').onclick = () => navigate('?nueva=1');
  refresh();
  dialog.showModal();
}
