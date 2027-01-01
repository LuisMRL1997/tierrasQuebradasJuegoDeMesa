import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as catalogs from '../../js/data/catalogs.mjs';
import { TAL_ORDER } from '../../js/data/talents.mjs';
import { commonAbilities } from '../../js/data/common-abilities.mjs';
import { CLASS_TALENTS, PROGRESSION_METADATA } from '../../js/data/progression-metadata.mjs';
import { SKILL_PREREQUISITES } from '../../js/systems/character-learning.mjs';
import { ENEMY_AMMO, DUELIST_FAMILIES } from '../../js/data/enemy-equipment.mjs';
import { QUESTS } from '../../js/data/quests.mjs';
import { CAZAL_REGION } from '../../js/data/regions/cazal.mjs';
import { ENCOUNTERS, SCALING_PROFILES } from '../../js/data/encounter-scaling.mjs';
import { REGION_FOES, FOE_SKILLS } from '../../js/data/region-foes.mjs';
import { LOOT_TABLES, CONTAINER_TYPES } from '../../js/data/loot-tables.mjs';
import { isGearKey } from '../../js/systems/unique-gear.mjs';
import { validateRegistry } from '../../js/scenarios3d/registry.mjs';
import { validatePrefabs } from '../../js/scenarios3d/prefabs.mjs';
import { inspectCatalogue } from '../../js/scenarios3d/validator.mjs';
import { SOUND_CATALOG } from '../../js/audio/catalog/index.mjs';
import * as humanoids from '../../js/characters3d/catalog.mjs';
import * as equipment from '../../js/characters3d/equipment-catalog.mjs';
import * as creatures from '../../js/creatures3d/catalog.mjs';
import * as monsters from '../../js/monsters3d/catalog.mjs';
import * as variants from '../../js/characters3d/model-variants.mjs';
import { validateCatalogs } from './content-catalogs.mjs';
import { validateRegion } from './content-region.mjs';
import { assetReferences, missingAssets } from './content-assets.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const mapRoot = new URL('../../assets/scenarios/', import.meta.url);
const read = file => readFile(new URL(file, mapRoot), 'utf8');

export async function inspectContent() {
  const classes = Object.keys(catalogs.C);
  const skills = await Promise.all(classes.map(cls => import('../../js/data/classes/' + cls + '/abilities.mjs')));
  const talents = await Promise.all(classes.map(cls => import('../../js/data/classes/' + cls + '/talents.mjs')));
  const catalogErrors = validateCatalogs({
    ...catalogs, TAL_ORDER, CLASS_TALENTS, metadata: PROGRESSION_METADATA, prerequisites: SKILL_PREREQUISITES,
    skillSources: [commonAbilities, ...skills.map(module => module.abilities)].flatMap(Object.keys),
    talentSources: talents.flatMap(module => Object.keys(module.talents)), ENEMY_AMMO, DUELIST_FAMILIES
  });
  const registry = validateRegistry(JSON.parse(await read('registry.json')));
  validatePrefabs(JSON.parse(await read('prefabs.json')));
  const reports = await inspectCatalogue(registry, read);
  const maps = new Map(await Promise.all(Object.entries(registry.maps).map(async ([id, entry]) =>
    [id, JSON.parse(await read(entry.file))])));
  const regionErrors = validateRegion({
    region: CAZAL_REGION, quests: QUESTS, maps, encounters: ENCOUNTERS, profiles: SCALING_PROFILES,
    foes: REGION_FOES, foeSkills: FOE_SKILLS, lootTables: LOOT_TABLES, containers: CONTAINER_TYPES,
    items: catalogs.ITEMS, relics: catalogs.REL, books: catalogs.BOOKS, weapons: catalogs.WEAP, isGearKey
  });
  const assets = assetReferences([SOUND_CATALOG, humanoids, equipment, creatures, monsters, variants]);
  const audioErrors = [];
  const audioPaths = [];
  for (const [id, sound] of Object.entries(SOUND_CATALOG)) {
    for (const path of sound.files ?? []) {
      if (typeof path !== 'string' || !path.startsWith('assets/audio/')) audioErrors.push('Audio ' + id + ': ruta inválida.');
      else audioPaths.push(path);
    }
  }
  const referenced = [...new Set([...assets, ...audioPaths])];
  const assetErrors = [...audioErrors, ...missingAssets(root, referenced)];
  const mapErrors = reports.flatMap(report => report.issues.filter(issue => issue.level === 'error').map(issue => report.id + ': ' + issue.message));
  const warnings = reports.flatMap(report => report.issues.filter(issue => issue.level !== 'error').map(issue => report.id + ': ' + issue.message));
  return {
    counts: { classes: classes.length, skills: Object.keys(catalogs.S).length, talents: Object.keys(catalogs.TAL).length,
      maps: maps.size, quests: Object.keys(QUESTS).length, encounters: Object.keys(ENCOUNTERS).length, assets: referenced.length },
    errors: [...catalogErrors, ...mapErrors, ...regionErrors, ...assetErrors], warnings
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = process.argv.slice(2);
    if (args.some(arg => !['--json', '--all'].includes(arg))) throw new Error('Uso: node scripts/dev/validate-content.mjs [--json] [--all]');
    const report = await inspectContent();
    if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
    else {
      console.log(Object.entries(report.counts).map(([key, count]) => key + ': ' + count).join(' | '));
      for (const message of report.errors) console.error('ERROR: ' + message);
      const warnings = args.includes('--all') ? report.warnings : report.warnings.slice(0, 8);
      for (const message of warnings) console.log('AVISO: ' + message);
      console.log(report.errors.length + ' errores; ' + report.warnings.length + ' avisos.');
      if (warnings.length !== report.warnings.length) console.log('Usa --all para ver todos los avisos.');
    }
    process.exitCode = Number(report.errors.length > 0);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
