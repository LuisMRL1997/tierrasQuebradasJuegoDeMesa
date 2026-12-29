// Notación compacta del catálogo: «componente@anclaje» separados por espacios.
function step(text) {
  const [component, anchor] = text.split('@');
  return anchor ? { component, anchor } : { component };
}

const steps = text => (text ? text.split(' ').map(step) : []);

export function effect(coverage, palette, { cast, travel, impact, body, note } = {}) {
  return {
    coverage,
    palette,
    ...(body && { body }),
    ...(cast && { cast: steps(cast) }),
    ...(travel && { travel: step(travel) }),
    ...(impact && { impact: steps(impact) }),
    ...(note && { note })
  };
}

export const specific = (palette, parts) => effect('specific', palette, parts);
export const composed = (palette, parts) => effect('composed', palette, parts);
export const group = (ids, value) => Object.fromEntries(ids.split(' ').map(id => [id, value]));
