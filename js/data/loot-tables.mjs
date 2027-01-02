// Tablas de botín. Cada entrada pesa «weight» frente a las demás; una tabla puede
// indicar su región y admite entradas de objetos especiales con su propia probabilidad.
import { CROCODILE_CUIRASS_ID } from './armor.mjs';

export const LOOT_TABLES = Object.freeze({
  urbanDumpster: {
    region: 'cazal',
    entries: [
      { weight: 35, category: 'item', key: 'bread' },
      { weight: 20, category: 'item', key: 'knife' },
      { weight: 15, category: 'item', key: 'potion' },
      { weight: 30, category: 'coins', min: 1, max: 5 }
    ]
  },
  ratRelics: {
    entries: ['ratKingFang', 'luckyRatTail', 'scurryingPaw'].map(key => ({ weight: 1, category: 'relic', key }))
  },
  crocodileHide: {
    entries: [
      ...['armor:' + CROCODILE_CUIRASS_ID, 'accessory:crocodileGloves', 'accessory:crocodileBoots']
        .map(key => ({ weight: 1, category: 'gear', key })),
      { weight: 1, category: 'relic', key: 'crocodileJaw' }
    ]
  },
  mobsterLedger: { entries: [{ weight: 1, category: 'book', key: 'talent' }] },
  ratPrince: { entries: [
    { weight: 1, category: 'relic', key: 'ratPrinceCrown' },
    ...['burrowGloves', 'burrowBoots', 'boneClaws'].map(key => ({ weight: 1, category: 'gear', key: `accessory:${key}` }))
  ] },
  bridgeBag: { entries: [{ weight: 1, category: 'item', key: 'bread' }] },
  neighborCrate: { entries: [{ weight: 1, category: 'item', key: 'potion' }] },
  warehouseSafe: { entries: [{ weight: 1, category: 'coins', min: 11, max: 11 }] },
  canalCache: { entries: [{ weight: 1, category: 'coins', min: 7, max: 7 }] },
  caveManual: { entries: [{ weight: 1, category: 'book', key: 'intellect' }] },
  cavePouch: { entries: [{ weight: 1, category: 'coins', min: 4, max: 4 }] },
  caveKit: { entries: [{ weight: 1, category: 'item', key: 'potion' }] },
  sluiceCache: { entries: [{ weight: 1, category: 'item', key: 'potion' }] },
  mafiaReserve: { entries: [{ weight: 1, category: 'coins', min: 12, max: 12 }] }
});

// Lo que paga un comerciante por una pieza de botín sin precio propio.
export const SALE_VALUES = Object.freeze({ weapon: 20, armor: 18, accessory: 12, relic: 8, book: 10 });

// Cofres, barriles o armarios futuros se declaran aquí con su tabla.
export const CONTAINER_TYPES = Object.freeze({
  dumpster: { name: 'Basurero', table: 'urbanDumpster' },
  bridgeBag: { name: 'Bolsa del puente', table: 'bridgeBag' },
  neighborCrate: { name: 'Cajón vecinal', table: 'neighborCrate' },
  warehouseSafe: { name: 'Doble fondo', table: 'warehouseSafe' },
  canalCache: { name: 'Alijo del canal', table: 'canalCache' },
  caveManual: { name: 'Cofre de la grieta', table: 'caveManual' },
  cavePouch: { name: 'Bolsa desgarrada', table: 'cavePouch' },
  caveKit: { name: 'Estuche de latón', table: 'caveKit' },
  sluiceCache: { name: 'Registro de mantenimiento', table: 'sluiceCache' },
  mafiaReserve: { name: 'Reserva de la banda', table: 'mafiaReserve' }
});
