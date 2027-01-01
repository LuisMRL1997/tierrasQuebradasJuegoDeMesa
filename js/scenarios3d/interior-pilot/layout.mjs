const profiles = {
  'alveric-office': {
    floor: ['plank', '#a47149'], wall: ['plaster', '#b9a284'], trim: '#643b27', cloth: '#793a33',
    sun: '#ffdfb7', ambient: '#c2cfde', lamps: 'desk'
  },
  'cazal-warehouse': {
    floor: ['concrete', '#8b928b'], wall: ['brick', '#ad7863'], trim: '#595c5a', cloth: '#a58558',
    sun: '#ffce9d', ambient: '#c2d3d2', industrial: true
  },
  'cazal-mafia-house': {
    floor: ['parquet', '#81513d'], wall: ['plaster', '#8e7769'], trim: '#51312e', cloth: '#76313b',
    sun: '#ffd2a0', ambient: '#b5bbcf', lamps: 'desk', rooms: [
      [-8, 8, -14, -4], [-14, -4, -2, 8], [4, 14, -2, 6], [-2, 2, -4, 6], [-4, 4, 6, 12],
      [-4, -2, -4, -2], [2, 4, -4, -2], [-4, -2, 2, 4], [2, 4, 0, 2]
    ]
  },
  vivienda: {
    floor: ['plank', '#a97c55'], wall: ['plaster', '#c0a68b'], trim: '#664732', cloth: '#7c593c',
    sun: '#ffd8ae', ambient: '#d0d1c0'
  },
  'academy-classroom': {
    floor: ['tile', '#a7a59a'], wall: ['plaster', '#a8b0a0'], trim: '#526559', cloth: '#586a5b',
    sun: '#fff0ca', ambient: '#d2e0e5'
  },
  interior: {
    floor: ['tile', '#8e8478'], wall: ['plaster', '#9b8571'], trim: '#554036', cloth: '#814f47',
    sun: '#ebceaf', ambient: '#c4c9d7', lamps: 'desk', rooms: [[-7.5, 5.5, -7.5, 5.5]]
  },
  'fundicion-cazal': {
    floor: ['concrete', '#858782'], wall: ['brick', '#ac7967'], trim: '#565557', cloth: '#a78556',
    sun: '#ffc58a', ambient: '#b5c5ce', industrial: true
  }
};

export const interiorProfile = id => Object.hasOwn(profiles, id) ? profiles[id] : null;

export const windowLightStrength = level => level === 'off' ? 0 : level === 'reduced' ? .10 : .26;

export function roomFloor(cells, rooms) {
  if (!rooms) return cells;
  return cells.flatMap(cell => rooms.flatMap(([left, right, near, far]) => {
    const x0 = Math.max(left, cell.x - cell.width / 2);
    const x1 = Math.min(right, cell.x + cell.width / 2);
    const z0 = Math.max(near, cell.z - cell.depth / 2);
    const z1 = Math.min(far, cell.z + cell.depth / 2);
    if (x1 <= x0 || z1 <= z0) return [];
    return [{ ...cell, x: (x0 + x1) / 2, z: (z0 + z1) / 2, width: x1 - x0, depth: z1 - z0 }];
  }));
}

export function floorFinish(id, profile, { x, z }) {
  if (id === 'cazal-mafia-house' && Math.abs(x) < 4 && z >= -4) return ['tile', '#817572'];
  if (id === 'vivienda' && Math.abs(x) <= 1 && z > 0) return ['tile', '#86796d'];
  if (id === 'vivienda' && (Math.abs(x) > 6 || Math.abs(z) > 5)) return ['concrete', '#272b29'];
  return profile.floor;
}
