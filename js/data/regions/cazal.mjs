// Primera región urbana: qué hay en sus mapas y con qué reglas se relaciona. La geometría y los
// diálogos viven en assets/scenarios; misiones, encuentros y botín, en sus catálogos.
import { STORE_RELIC_KEYS } from '../relics.mjs';
import { THROW_ITEMS } from '../throwables.mjs';

const series = (prefix, count) => Array.from({ length: count }, (_, index) => `${prefix}-${index + 1}`);

export const CAZAL_REGION = Object.freeze({
  id: 'cazal',
  start: 'alveric-office',
  subzones: {
    office: 'alveric-office', city: 'cazal-streets', sewers: 'cazal-sewers', hideout: 'cazal-mafia-house',
    warehouse: 'cazal-warehouse', caves: 'cazal-rat-caves'
  },
  // Salir de la región exige reunir al grupo; las transiciones entre subzonas son individuales.
  exit: { map: 'cazal-streets', transition: 'salida-region', target: null, requiresParty: true },
  quests: [
    'nino-desaparecido', 'serpientes-alcantarillas', 'limpieza-ciudad',
    'pertenencia-perdida', 'comerciante-amenazado', 'contrabando-cazal', 'herramientas-taller', 'precio-del-silencio'
  ],
  merchants: [
    { npc: 'mercader-arrojadizas', sells: 'throwables', stock: Object.keys(THROW_ITEMS) },
    { npc: 'mercader-alimentos', sells: 'food', stock: ['bread'] },
    { npc: 'mercader-pociones', sells: 'potions', stock: ['potion'] },
    { npc: 'mercader-reliquias', sells: 'relics', stock: STORE_RELIC_KEYS }
  ],
  trash: { map: 'cazal-streets', quest: 'limpieza-ciudad', interactions: series('basura', 10) },
  containers: { map: 'cazal-streets', type: 'dumpster', interactions: series('basurero', 5) },
  stashes: [
    { map: 'cazal-streets', interaction: 'bolsa-puente', type: 'bridgeBag' },
    { map: 'cazal-streets', interaction: 'cajon-vecinal', type: 'neighborCrate' },
    { map: 'cazal-warehouse', interaction: 'fondo-caja', type: 'warehouseSafe' },
    { map: 'cazal-sewers', interaction: 'alijo-canaleros', type: 'canalCache' },
    { map: 'cazal-rat-caves', interaction: 'bolsa-arrastrada', type: 'cavePouch' },
    { map: 'cazal-rat-caves', interaction: 'estuche-agrietado', type: 'caveKit' },
    { map: 'cazal-rat-caves', interaction: 'cofre-grieta', type: 'caveManual' },
    { map: 'cazal-sewers', interaction: 'registro-compuerta', type: 'sluiceCache' },
    { map: 'cazal-mafia-house', interaction: 'reserva-banda', type: 'mafiaReserve' }
  ],
  // Cada zona: la interacción que la marca, el encuentro escalable y la región de batalla del mapa.
  encounters: [
    { interaction: 'serpientes', map: 'cazal-sewers', region: 'camara-serpientes', encounter: 'sewerSnakes' },
    { interaction: 'cocodrilo', map: 'cazal-sewers', region: 'guarida-cocodrilo', encounter: 'sewerCrocodile', boss: true },
    { interaction: 'ratas-basurero', map: 'cazal-streets', region: 'basurero-ratas', encounter: 'dumpRats' },
    { interaction: 'malandros-sur', map: 'cazal-streets', region: 'callejon-sur', encounter: 'alleyThugs' },
    { interaction: 'ladrones-oeste', map: 'cazal-streets', region: 'atajo-oeste', encounter: 'alleyBurglars' },
    { interaction: 'matones-este', map: 'cazal-streets', region: 'patio-este', encounter: 'alleyBruisers' },
    { interaction: 'mafioso', map: 'cazal-mafia-house', region: 'despacho', encounter: 'mobsterBoss', boss: true },
    { interaction: 'ratas-tunel', map: 'cazal-rat-caves', region: 'tunel', encounter: 'caveRatsTunnel' },
    { interaction: 'ratas-bifurcacion', map: 'cazal-rat-caves', region: 'bifurcacion', encounter: 'caveRatsFork' },
    { interaction: 'ratas-raices', map: 'cazal-rat-caves', region: 'raices', encounter: 'caveRatsRoots' },
    { interaction: 'principe-rata', map: 'cazal-rat-caves', region: 'madriguera', encounter: 'ratPrince', boss: true },
    { interaction: 'ratas-colector', map: 'cazal-sewers', region: 'colector-sur', encounter: 'collectorRats' },
    { interaction: 'serpientes-compuerta', map: 'cazal-sewers', region: 'distribuidor', encounter: 'sluiceSnakes' },
    { interaction: 'vigilantes', map: 'cazal-mafia-house', region: 'puesto-oeste', encounter: 'mafiaWatch' },
    { interaction: 'cobradores', map: 'cazal-mafia-house', region: 'mercancia-robada', encounter: 'mafiaCollectors' }
  ]
});
