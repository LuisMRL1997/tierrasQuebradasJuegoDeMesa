// Grupos disponibles para explorar: uno de demostración y los de las campañas guardadas.
import { mergeAppearanceWithGear, sanitizeAppearance } from '../characters3d/appearance-contract.mjs';
import { DEMO_CAMPAIGN } from './campaign.mjs';
import { MAX_PARTICIPANTS } from './state.mjs';

const hero = (name, cls, attribute, learned, talent) => ({
  name, cls, portrait: 1, weapon: 0, attrs: Array.from({ length: 10 }, (_, i) => (i === attribute ? 5 : 0)),
  learned, talents: [talent]
});

export const DEMO_HEROES = Object.freeze([
  hero('Ada', 'barbaro', 0, { charge: 1 }, 'baIra'),
  hero('Luz', 'aruspice', 2, { heal: 1 }, 'wildAruspice'),
  {
    ...hero('Ena', 'evocador', 2, { evshock: 1 }, 'evPersist'),
    attrs: [0, 0, 1, 0, 4, 0, 0, 0, 0, 0]
  }
]);

// La apariencia y el equipo salen de la misma proyección que usa el combate 3D.
export const figure = (unit, index) => ({
  id: `p${index + 1}`, name: unit.name,
  config: mergeAppearanceWithGear(sanitizeAppearance(unit.appearance3d, unit.cls), unit, unit.name)
});

export function demoGroup(repository = null) {
  let heroes = DEMO_HEROES;
  try {
    heroes = repository.read(DEMO_CAMPAIGN).party;
  } catch {
    // Todavía no ha habido ningún combate de demostración.
  }
  return { id: 'demo', label: 'Grupo de demostración', heroes: DEMO_HEROES, members: heroes.map(figure) };
}

export function campaignGroups(repository) {
  try {
    return repository.list().flatMap(cover => {
      if (cover.id === DEMO_CAMPAIGN) return [];
      try {
        const state = repository.read(cover.id);
        if (!state.party?.length || state.party.length > MAX_PARTICIPANTS) return [];
        return [{ id: cover.id, label: cover.title, members: state.party.map(figure), musicHero: state.party[0] }];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}
