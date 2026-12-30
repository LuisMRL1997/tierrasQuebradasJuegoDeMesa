// Grupos disponibles para explorar: uno de demostración y los de las campañas guardadas.
import { mergeAppearanceWithGear, sanitizeAppearance } from '../characters3d/appearance-contract.mjs';
import { MAX_PARTICIPANTS } from './state.mjs';

const hero = (name, cls, attribute, learned, talent) => ({
  name, cls, portrait: 1, weapon: 0, attrs: Array.from({ length: 10 }, (_, i) => (i === attribute ? 5 : 0)),
  learned, talents: [talent]
});

export const DEMO_HEROES = Object.freeze([
  hero('Ada', 'barbaro', 0, { charge: 1 }, 'baIra'),
  hero('Luz', 'aruspice', 2, { heal: 1 }, 'wildAruspice'),
  {
    ...hero('Ena', 'evocador', 2, { evshock: 1 }, 'evOssuary'),
    attrs: [0, 0, 1, 0, 4, 0, 0, 0, 0, 0]
  }
]);

// La apariencia y el equipo salen de la misma proyección que usa el combate 3D.
const figure = (unit, index) => ({
  id: `p${index + 1}`, name: unit.name,
  config: mergeAppearanceWithGear(sanitizeAppearance(unit.appearance3d, unit.cls), unit, unit.name)
});

export const demoGroup = () => ({
  id: 'demo', label: 'Grupo de demostración',
  party: { heroes: DEMO_HEROES }, members: DEMO_HEROES.map(figure)
});

export function campaignGroups(repository) {
  try {
    return repository.list().flatMap(cover => {
      try {
        const state = repository.read(cover.id);
        if (!state.party?.length || state.party.length > MAX_PARTICIPANTS) return [];
        return [{ id: cover.id, label: cover.title, party: { state }, members: state.party.map(figure) }];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}
