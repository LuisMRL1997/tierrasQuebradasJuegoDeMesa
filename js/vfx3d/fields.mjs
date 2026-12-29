// Zonas persistentes del estado real. La distancia del motor es cuadrada (Chebyshev).
export const FIELD_STYLES = Object.freeze({
  grass: { label: 'Campo de hierba', component: 'enredaderas', palette: 'naturaleza' },
  haven: { label: 'Santuario', component: 'circulo', palette: 'eter' },
  vortex: { label: 'Vórtice', component: 'tornado', palette: 'viento' },
  geyser: { label: 'Géiser', component: 'circulo', palette: 'agua' },
  distortion: { label: 'Distorsión', component: 'distorsion', palette: 'abismo' },
  mine: { label: 'Mina', component: 'trampa', palette: 'propulsion' },
  grenade: { label: 'Granada', component: 'trampa', palette: 'maquina' },
  hazard: { label: 'Peligro enemigo', component: 'circulo', palette: 'deformidad' }
});

const onBoard = ([x, y]) => x >= 0 && x < 10 && y >= 0 && y < 10;

export function squareTiles({ x, y }, radius) {
  const tiles = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) tiles.push([x + dx, y + dy]);
  }
  return tiles;
}

export function boardFields(state) {
  const fields = [];
  const add = (kind, center, radius, id) => {
    if (center && Number.isInteger(center.x) && Number.isInteger(center.y)) {
      fields.push({ key: `${kind}:${id}`, kind, center: [center.x, center.y], tiles: squareTiles(center, radius).filter(onBoard) });
    }
  };
  const living = (state.party ?? []).filter(unit => unit.hp > 0);
  for (const hero of state.party ?? []) {
    const grass = hero.radGrass;
    if (grass && state.round < grass.expiresRound) add('grass', grass, grass.radius, hero.id);
    if (hero.haven31) add('haven', hero.haven31, 2, hero.id);
  }
  (state.airZones ?? []).forEach((zone, index) => add('vortex', zone, 1, index));
  (state.geysers ?? []).forEach((zone, index) => add('geyser', zone, 0, index));
  (state.acZones ?? [])
    .filter(zone => zone.expires > state.round)
    .forEach((zone, index) => add('distortion', zone, zone.radius, index));
  (state.mines32 ?? []).forEach((mine, index) => add('mine', mine, mine.radius, index));
  (state.grenades34 ?? []).forEach((grenade, index) => {
    const target = (state.enemies ?? []).find(enemy => enemy.id === grenade.target && enemy.hp > 0);
    add('grenade', target ?? grenade, grenade.radius, index);
  });
  for (const enemy of (state.enemies ?? []).filter(unit => unit.hp > 0)) {
    if (enemy.haven62) add('haven', enemy.haven62, 2, enemy.id);
    const hazards = enemy.ai62 ?? {};
    for (const key of ['mine', 'grenade', 'zone', 'spring']) {
      const hazard = hazards[key];
      if (!hazard) continue;
      const followed = living.find(unit => unit.id === hazard.follow);
      // Las zonas y géiseres enemigos no guardan radio: el motor alcanza a las casillas vecinas.
      add('hazard', followed ?? hazard, hazard.radius ?? 1, `${enemy.id}:${key}`);
    }
  }
  return fields;
}

// Formas de vista previa para el laboratorio; en combate las casillas llegan del motor.
export function shapeTiles(shape, origin, size = 1, [dx, dy] = [1, 0]) {
  if (shape === 'square' || shape === 'circle') {
    return squareTiles(origin, size).filter(([x, y]) => shape === 'square'
      || Math.hypot(x - origin.x, y - origin.y) <= size + 0.25);
  }
  if (shape === 'line') {
    return Array.from({ length: size }, (_, index) => [origin.x + dx * (index + 1), origin.y + dy * (index + 1)]);
  }
  if (shape === 'cone') {
    return Array.from({ length: size }, (_, index) => index + 1).flatMap(step =>
      Array.from({ length: step * 2 - 1 }, (_, side) => side - step + 1).map(side =>
        [origin.x + dx * step - dy * side, origin.y + dy * step + dx * side]));
  }
  throw new Error(`Forma de área desconocida: ${shape}.`);
}
