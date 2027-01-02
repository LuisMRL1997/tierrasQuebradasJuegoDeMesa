import {appendWeaponEffects,appendOffhandEffects} from '../../js/data/equipment-effects.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { historicArmor, historicFamilies, historicRequirements, historicWeapons } from '../helpers/historic-catalogs.mjs';
import * as catalogs from '../../js/data/catalogs.mjs';
import * as attributes from '../../js/data/attributes.mjs';
import * as abilityData from '../../js/data/abilities.mjs';
import * as talents from '../../js/data/talents.mjs';
import * as classCatalog from '../../js/data/class-catalog.mjs';
import * as relics from '../../js/data/relics.mjs';
import { ACCESSORIES } from '../../js/data/unique-gear.mjs';
import * as progression from '../../js/data/progression.mjs';
import * as items from '../../js/data/items.mjs';
import * as throwables from '../../js/data/throwables.mjs';
import * as enemies from '../../js/data/enemies.mjs';
import * as enemyCatalog from '../../js/data/enemy-repertoires.mjs';
import * as aruspiceAbilities from '../../js/data/classes/aruspice/abilities.mjs';
import * as conjuradorAbilities from '../../js/data/classes/conjurador/abilities.mjs';
import * as evocadorAbilities from '../../js/data/classes/evocador/abilities.mjs';
import * as arcanistaAbilities from '../../js/data/classes/arcanista/abilities.mjs';
import * as barbaroAbilities from '../../js/data/classes/barbaro/abilities.mjs';
import * as encantadorAbilities from '../../js/data/classes/encantador/abilities.mjs';
import * as misticoAbilities from '../../js/data/classes/mistico/abilities.mjs';
import * as arcanistaTalents from '../../js/data/classes/arcanista/talents.mjs';
import * as barbaroTalents from '../../js/data/classes/barbaro/talents.mjs';
import * as encantadorTalents from '../../js/data/classes/encantador/talents.mjs';
import * as evocadorTalents from '../../js/data/classes/evocador/talents.mjs';
import * as aruspiceTalents from '../../js/data/classes/aruspice/talents.mjs';
import * as conjuradorTalents from '../../js/data/classes/conjurador/talents.mjs';
import * as misticoTalents from '../../js/data/classes/mistico/talents.mjs';
import * as weaponsModule from '../../js/data/weapons.mjs';
import * as armorModule from '../../js/data/armor.mjs';
import * as offhandsModule from '../../js/data/offhands.mjs';
import * as equipmentGenerators from '../../js/data/equipment-generators.mjs';
import * as equipmentProgression from '../../js/data/equipment-progression.mjs';

const root = path.resolve(import.meta.dirname, '../..');

const serialize = value => JSON.stringify(value, (key, item) =>
  item === undefined ? { $undefined: true } : item
);

const hash = value => crypto.createHash('sha256').update(serialize(value)).digest('hex');

test('los catálogos generales conservan sus cantidades históricas', () => {
  assert.deepEqual(attributes.ATTR, [
    'Fuerza', 'Agilidad', 'Intelecto', 'Astucia', 'Aguante', 'Espíritu', 'Versatilidad', 'Suerte', 'Maestría', 'Pericia'
  ]);
  assert.equal(attributes.POINTS, 5);
  assert.equal(attributes.ADESC.length, 10);
  assert.equal(Object.keys(catalogs.C).length, 7);
  assert.equal(Object.keys(catalogs.S).length, 294);
  assert.equal(Object.keys(talents.TAL).length, 706);
  assert.equal(classCatalog.ULT.length, 18);
  assert.equal(historicWeapons.length, 556);
  assert.equal(catalogs.WEAP.length, 557);
  assert.equal(historicArmor.length, 217);
  assert.equal(catalogs.ARM.length, 218);
  assert.equal(Object.keys(throwables.THROW_ITEMS).length, 5);
  assert.equal(Object.keys(relics.REL).filter(key => !['contrabandSeal', 'ratPrinceCrown'].includes(key)).length, 41);
  assert.ok(relics.REL.ratPrinceCrown);
  assert.equal(Object.keys(relics.RELIC_CATALOG).length, 30);
  assert.equal(Object.keys(progression.BOOKS).length, 11);
  assert.equal(Object.keys(progression.TRAITS).length, 20);
  assert.equal(catalogs.MAPS.length, 5);
  assert.equal(Object.keys(enemies.ENEMY_ARCHETYPES).length, 7);
});

test('las habilidades por clase, ARC y tech32 conservan orden, contenido y exclusiones', () => {
  const classTalentCatalogs = [
    aruspiceTalents.talents,
    conjuradorTalents.talents,
    evocadorTalents.talents,
    arcanistaTalents.talents,
    barbaroTalents.talents,
    encantadorTalents.talents,
    misticoTalents.talents
  ];
  const composedTalents = { signature: talents.TAL.signature, ...Object.assign({}, ...classTalentCatalogs) };
  const classTalentKeys = classTalentCatalogs.flatMap(catalog => Object.keys(catalog));
  assert.equal(new Set(classTalentKeys).size, classTalentKeys.length);
  assert.deepEqual(Object.keys(talents.TAL), talents.TAL_ORDER);
  assert.deepEqual(talents.TAL, Object.fromEntries(talents.TAL_ORDER.map(key => [key, composedTalents[key]])));
  assert.equal(classTalentKeys.length, 705);
  assert.deepEqual(classTalentCatalogs.map(catalog => Object.keys(catalog).length), [97, 182, 87, 77, 108, 94, 60]);

  const abilityClassCatalogs = [
    aruspiceAbilities.abilities,
    conjuradorAbilities.abilities,
    evocadorAbilities.abilities,
    arcanistaAbilities.abilities,
    barbaroAbilities.abilities,
    encantadorAbilities.abilities,
    misticoAbilities.abilities
  ];
  const arcIds = ['acDis', 'acVoid', 'acSing', 'acDrain', 'acGather', 'acVolley', 'acExtract', 'acEmbed',
    'acPush', 'acPull', 'acCollision', 'acTeleport', 'acSlow', 'acHaste', 'acZone', 'acSheep',
    'acClone', 'acGravity', 'acSwap', 'acCollapse', 'acHug', 'acTouch', 'acVamp', 'acChrono',
    'acHyper', 'acWish', 'acHole', 'acOmni', 'acUbi',
    'acSleep', 'acPhotonGeyser', 'acTransfusion', 'acStrangle', 'acDrainForce', 'acDrainWill',
    'acAbyssDevour', 'acDrainSoul', 'acSingularCut', 'acGravityPull', 'acPetrify', 'acTimeRewind', 'acStar'];
  const techIds = ['enRepair', 'enShoulder', 'enIntense', 'enCharged', 'enSuper', 'enSkate', 'enGrenade', 'enContact', 'enProximity',
    'enEdge', 'enCrit', 'enFocus', 'enBlunt', 'enDrive', 'enChannel', 'enLife', 'enWill', 'enInsight', 'enAdapt', 'enSkill', 'enLight'];
  const arcExcluded = ['acOmniNext', 'acUbiSwap'];
  const techExcluded = ['enTime', 'enSuit', 'enMaster', 'enEject', 'enHarpoon', 'enDismantle', 'enMissile', 'enFlare', 'enHeavy', 'enImprove'];

  assert.deepEqual(Object.keys(arcanistaAbilities.ARC), arcIds);
  assert.deepEqual(Object.keys(encantadorAbilities.tech32), techIds);
  assert.deepEqual(arcanistaAbilities.ARC, Object.fromEntries(arcIds.map(key => [key, abilityData.S[key]])));
  assert.deepEqual(encantadorAbilities.tech32, Object.fromEntries(techIds.map(key => [key, abilityData.S[key]])));
  // Recolectar se conserva como dato para partidas antiguas, pero ya no se puede aprender.
  assert.deepEqual(arcIds.filter(key => key !== 'acGather'), [...catalogs.C.arcanista.skills]);
  for (const key of techIds) assert.ok(catalogs.C.encantador.skills.includes(key));
  for (const key of arcExcluded) {
    assert.ok(Object.hasOwn(abilityData.S, key));
    assert.ok(!Object.hasOwn(arcanistaAbilities.ARC, key));
  }
  for (const key of techExcluded) {
    assert.ok(Object.hasOwn(abilityData.S, key));
    assert.ok(Object.hasOwn(abilityData.RANGE_RULES, key));
    assert.ok(!Object.hasOwn(encantadorAbilities.tech32, key));
  }
  for (const key of ['laser', 'teleport', 'chrono', 'stars', 'drain']) assert.ok(Object.hasOwn(abilityData.S, key));
  assert.deepEqual(abilityClassCatalogs.map(catalog => Object.keys(catalog).length), [34, 84, 38, 49, 33, 35, 8]);
  assert.equal(Object.keys(abilityData.S).length, 294);
  assert.equal(Object.keys(abilityData.RANGE_RULES).length, 235);
  assert.equal(abilityData.FIXED_WEAPON_SKILLS.size, 48);

  for (const key of ['baClamor','baRage','baFrenzyCombat','baFrenzyWar','baFrenzyChallenge']) {
    assert.ok(catalogs.C.barbaro.skills.includes(key));
  }
  // Huella de habilidades y alcances tras la actualización de Pericia y del daño con armas.
  const outsideBaryon = k => !Object.hasOwn(conjuradorAbilities.abilities,k);
  const keys = Object.keys(catalogs.S).filter(k=>outsideBaryon(k)&&!k.startsWith('rad'));
  // Ráfaga subió de 2 a 3 FV; conserva la huella de todos los demás datos.
  assert.equal(catalogs.S.acVolley[3],3);
  assert.equal(catalogs.S.enTime[4], '3 acciones. Requiere Disparo de pulsos. Seis disparos normales sin acción ni FV durante este turno; consumen munición, incluso si agotas el Aura.');
  assert.match(catalogs.S.link[4],/menor rango entre el del aliado y tu reserva libre/);
  assert.doesNotMatch(catalogs.S.imitate[4],/por nivel adicional/);
  // Normaliza únicamente los textos sustituidos para conservar las huellas históricas.
  const historicSkill = k => k==='acVolley' ? catalogs.S[k].map((v,i)=>i===3?2:v) :
    k==='enTime' ? catalogs.S[k].map((v,i)=>i===4?'3 acciones. Requiere Disparo de pulsos y pistola. Seis disparos normales gratis durante este turno, incluso si agotas el Aura.':v) :
    k==='link' ? catalogs.S[k].map((v,i)=>i===4?v.replace('el del aliado y tu reserva libre','el del aliado, Vínculo y tu reserva libre'):v) :
    k==='imitate' ? catalogs.S[k].map((v,i)=>i===4?v.replace('4 de daño + Astucia.','4 de daño + Astucia y 1 más por nivel adicional.'):v) : catalogs.S[k];
  assert.equal(hash({keys,catalog:Object.fromEntries(keys.map(k=>[k,historicSkill(k)]))}),
    '995d37769af0184fa270eee373a047a34e24f448177f9960cdd9db6712276dfd');
  assert.equal(hash({rangeRules:Object.fromEntries(Object.entries(abilityData.RANGE_RULES).filter(([k])=>outsideBaryon(k))),
    fixedWeaponSkills:[...abilityData.FIXED_WEAPON_SKILLS].filter(outsideBaryon)}),
    '5f3d3cbe19b0fa29377aac28ac5af53b2e531c2ce27bd0c89857fd53a4e012db');
  const oldKeys=Object.keys(catalogs.S).filter(k=>!k.startsWith('rad'));
  const abilitySnapshot = { keys: oldKeys, catalog:Object.fromEntries(oldKeys.map(k=>[k,historicSkill(k)])) };
  assert.equal(hash(abilitySnapshot), 'bb453f69c4ead2522a6f9b21b69e17db50e4e1d0702024589b2182c14e1963d1');
  assert.deepEqual(catalogs.S, abilityData.S);
  const abilityConfigSnapshot = {
    rangeRules: abilityData.RANGE_RULES,
    fixedWeaponSkills: [...abilityData.FIXED_WEAPON_SKILLS]
  };
  assert.equal(hash(abilityConfigSnapshot), '8e0db0feb96bbb6f2a9aa6b06917d3adf5b832c8852ce90a773aeb727d6c2e14');
  assert.equal(new Set(abilityClassCatalogs.flatMap(catalog => Object.keys(catalog))).size,
    abilityClassCatalogs.reduce((sum, catalog) => sum + Object.keys(catalog).length, 0));
  for (const catalog of abilityClassCatalogs) {
    assert.deepEqual(catalog, Object.fromEntries(Object.keys(catalog).map(key => [key, catalogs.S[key]])));
  }
});

test('los repertorios enemigos conservan la huella de catálogos de la fase 2.5', () => {
  const decks = {};
  const caps = [];
  const schools = {};
  for (const [cls, roles] of Object.entries(enemyCatalog.ENEMY_PROFILES)) {
    decks[cls] = Object.values(roles).map(({ talent, cap, skills }) => {
      caps.push(cap);
      return [talent, skills.join(' ')];
    });
  }
  for (const [role, { talent, cap, skills }] of Object.entries(enemyCatalog.SUMMONER_PROFILES)) {
    schools[role] = [talent, cap, skills.join(' ')];
  }
  const previous = [
    enemyCatalog.FAMILIARS,
    enemyCatalog.MASTERY_LABELS,
    enemyCatalog.RADIANCE_POOLS,
    decks,
    caps,
    [...enemyCatalog.ONCE_PER_COMBAT],
    [...enemyCatalog.MELEE_ONLY],
    schools
  ];
  assert.equal(hash(previous), '42154523c83c1c9ebf7eba3f2dcac2271b805119c201be3b5aac602e8f74aa16');
});

test('los generadores de equipo preservan hashes, orden y ejemplos catalogados', () => {
  const expected = {
    WEAP: 'a173514e18e9a438d4fdaf1efc8ce9a751aa9fe7e1b7f946a786a1ba140df257',
    WREQ: 'a7ece4262fca5eb3c12170d44e86c1c22da7fa5126241ee5715ca813e3c32d48',
    WEAPON_ATTRS: '0f280099b3e7fefab30b0c0005a93508cc85264410ddfb598d21646fb83353c3',
    OFFHAND: '870c4b50ee79d82121c41ce122183c6d14dcb014a132569c34d8e79a6b6e7d89',
    ARM: '85e5a578f2325043f1f2808d35ba367ac685da1eb65ae55a52933038a81823b9',
    WEAPON_FAMILY: '89f40db9020c5ac94a9717d3a7477382b77e481248d67eecacf6669a2baa0ecd',
    SPELL_ADJUSTMENT_093: 'e38861faa152d069daf2f06a2560bd8af4d26e3d1ac047e49e542690fd045bae',
    COSTS_55: 'f35dae4128bfb127e30d166ada288384737c65568312e1caba391b72c013675a',
    LEGACY_WEAPON_REQUIREMENTS_55: 'f1f76a13d85025b27c0cbee1640d2674902e7d47c474ce440074955d8b4ac93b',
    LEGACY_ARMOR_REQUIREMENTS_55: '8639e682b75d72f879decc8e3fcf3debdd542b276da8c38b53af7c41c2b14cce',
    LEGACY_OFFHAND_REQUIREMENTS_55: '128fddfbc208e1eb8a3067850a5a78599cfee449dc3b29f50bd8a3c872f1c737',
    ARMOR_BUCKETS_55: 'd709d6ef5eb896abb09368a2fc1c8e5adfaaba37b1ce74a677eef900aa2b66a3',
    ITEMS: 'cb71c0b451eddbad1afd3c4eac1af8c6ad1210562c1c01c18339da446961d753',
    THROW_ITEMS: 'b0072ccd9c7e205f33c896c2af0178ac4372f316096d16b0b1a51c15397fc00d',
    THROW_SKILLS: '24e27a0edf8509df5b8c4ebe9c5df1dc54aae358023e5b39a1a24d7655be35db',
    AMMO_BAGS: '82fa79b5b44f7ed638fc5058a9e9e08e853d58c027b03284645187ba69b5f3a0'
  };
  const actual = {
    WEAP: historicWeapons,
    WREQ: historicRequirements,
    WEAPON_ATTRS: catalogs.WEAPON_ATTRS,
    OFFHAND: catalogs.OFFHAND,
    ARM: historicArmor,
    WEAPON_FAMILY: historicFamilies,
    SPELL_ADJUSTMENT_093: catalogs.SPELL_ADJUSTMENT_093,
    COSTS_55: equipmentProgression.COSTS_55,
    LEGACY_WEAPON_REQUIREMENTS_55: catalogs.LEGACY_WEAPON_REQUIREMENTS_55,
    LEGACY_ARMOR_REQUIREMENTS_55: catalogs.LEGACY_ARMOR_REQUIREMENTS_55,
    LEGACY_OFFHAND_REQUIREMENTS_55: catalogs.LEGACY_OFFHAND_REQUIREMENTS_55,
    ARMOR_BUCKETS_55: [...catalogs.ARMOR_BUCKETS_55],
    ITEMS: items.ITEMS,
    THROW_ITEMS: throwables.THROW_ITEMS,
    THROW_SKILLS: throwables.THROW_SKILLS,
    AMMO_BAGS: throwables.AMMO_BAGS
  };
  for (const [key, expectedHash] of Object.entries(expected)) assert.equal(hash(actual[key]), expectedHash, key);

  assert.deepEqual(Object.keys(catalogs.OFFHAND), Object.keys(offhandsModule.OFFHAND));
  assert.deepEqual(catalogs.WEAP, weaponsModule.WEAP);
  assert.deepEqual(catalogs.ARM, armorModule.ARM);
  assert.deepEqual(Object.keys(catalogs.WEAP), Object.keys(weaponsModule.WEAP));
  assert.equal(weaponsModule.BASE_WEAP.length, 12);
  assert.equal(weaponsModule.BASE_WREQ.length, 12);
  assert.deepEqual(Object.keys(weaponsModule.BASE_WEAPON_ATTRS), ['9', '10', '11']);
  assert.equal(armorModule.BASE_ARM.length, 11);
  assert.deepEqual(Object.keys(offhandsModule.BASE_OFFHAND), ['none', 'shield', 'knife', 'focus', 'manual', 'cell']);
  assert.equal(historicWeapons.length, 556);
  assert.equal(historicRequirements.length, 556);
  assert.equal(historicFamilies.length, 556);
  assert.equal(Object.keys(catalogs.WEAPON_ATTRS).length, 83);
  assert.equal(Object.keys(catalogs.OFFHAND).length, 211);
  assert.equal(historicArmor.length, 217);
  assert.equal(catalogs.LEGACY_WEAPON_REQUIREMENTS_55.length, 134);
  assert.equal(catalogs.LEGACY_ARMOR_REQUIREMENTS_55.length, 107);
  assert.equal(Object.keys(catalogs.LEGACY_OFFHAND_REQUIREMENTS_55).length, 51);
  assert.deepEqual(equipmentProgression.COSTS_55, [0, 1, 3, 5, 7, 10, 12, 15, 17, 20, 22, 25, 27, 30, 32, 35, 37, 40, 42, 45, 47, 50]);
  assert.deepEqual(catalogs.SPELL_ADJUSTMENT_093, { 4: 1, 30: -2 });
  // Las familias antiguas ocultas preservan sus filas e identificadores.
  assert.equal(hash(historicWeapons.slice(0,277).filter((_,i)=>![0,1,3,8].includes(historicFamilies[i]))),
    '14a33d421c85cbc8e0afa2662356970f3e657c462d24650b90c97a50365e8d77');
  assert.deepEqual(catalogs.WEAP[0], ['Espada', 2, 1, 1, 'Sin efectos adicionales.']);
  assert.equal(catalogs.WEAP[11][0], 'Amplificador de campo');
  assert.deepEqual(catalogs.WEAPON_ATTRS[11], { 8: 3 });
  assert.equal(catalogs.WEAP[12][0], 'Espada Mk I');
  assert.equal(catalogs.WEAP[30][0], 'Cuchilla de demolición');
  assert.equal(catalogs.WEAP[30][1], 3);
  assert.equal(catalogs.WREQ[30], 0);
  assert.equal(catalogs.WEAPON_FAMILY[30], 30);
  assert.equal(catalogs.WEAP[133][0], 'Cuchilla de demolición Mk X');
  assert.equal(catalogs.WREQ[133], 22);
  assert.equal(catalogs.WEAP[276][0], 'Cuchilla de demolición Mk XXI');
  assert.equal(catalogs.WEAP[276][1], 24);
  assert.equal(catalogs.WREQ[276], 50);
  assert.equal(catalogs.WEAPON_FAMILY[276], 30);
  assert.equal(catalogs.ARM[0].name, 'Ropa de aprendiz');
  assert.equal(Object.hasOwn(catalogs.ARM[0], 'attrs'), false);
  assert.deepEqual([catalogs.ARM[4].name, catalogs.ARM[4].req, catalogs.ARM[4].armor, catalogs.ARM[4].dur, catalogs.ARM[4].price],
    ['Chaleco reforzado', 1, 4, 5, 10]);
  assert.equal(catalogs.ARM[12].name, 'Chaleco estándar Mk II');
  assert.equal(catalogs.ARM[12].req, 3);
  assert.equal(catalogs.ARM[17].name, 'Chaleco reforzado Mk I');
  assert.equal(catalogs.ARM[17].req, 3);
  assert.equal(catalogs.ARM[150].name, 'Chaleco reforzado Mk XX');
  assert.equal(catalogs.ARM[150].req, 50);
  assert.equal(catalogs.ARM[216].name, 'Chaqueta de puntería Mk XXI');
  assert.equal(catalogs.ARM[216].req, 50);
  assert.deepEqual(catalogs.ARM[216].attrs, { 9: 23 });
  assert.equal(catalogs.ARM.filter(armor => Object.hasOwn(armor, 'attrs')).length, 109);
  assert.equal(catalogs.ARM.filter(armor => Object.hasOwn(armor, 'attrs') && armor.attrs === undefined).length, 0);
  assert.equal(Object.hasOwn(catalogs.ARM[11], 'attrs'), false);
  assert.equal(catalogs.ARM[11].attrs, undefined);
  assert.ok(catalogs.ARMOR_BUCKETS_55 instanceof Map);
  assert.equal(catalogs.ARMOR_BUCKETS_55.size, equipmentProgression.COSTS_55.length);
  const allArmorIndices = [];
  for (const cost of equipmentProgression.COSTS_55) {
    const bucket = catalogs.ARMOR_BUCKETS_55.get(cost);
    assert.ok(Array.isArray(bucket), `bucket ${cost}`);
    assert.deepEqual(bucket, historicArmor.flatMap((armor, index) => armor.req === cost ? [index] : []));
    allArmorIndices.push(...bucket);
  }
  assert.equal(allArmorIndices.length, historicArmor.length);
  assert.equal(new Set(allArmorIndices).size, historicArmor.length);
  assert.deepEqual(Object.keys(catalogs.OFFHAND).slice(0, 17),
    ['none', 'shield', 'knife', 'focus', 'manual', 'cell', 'shield1', 'knife1', 'focus1', 'manual1', 'cell1', 'shield2', 'knife2', 'focus2', 'manual2', 'cell2', 'shield3']);
  assert.equal(catalogs.OFFHAND.none.req, 0);
  assert.equal(catalogs.OFFHAND.shield.block, 1);
  assert.equal(catalogs.OFFHAND.knife.knifeBonus, 1);
  assert.deepEqual(catalogs.OFFHAND.focus.attrs, { 3: 2 });
  assert.equal(catalogs.OFFHAND.shield20.name, 'Escudo antidisturbios Mk XX');
  assert.equal(catalogs.OFFHAND.shield20.req, 50);
  assert.equal(catalogs.OFFHAND.shield20.block, 21);
  assert.equal(catalogs.OFFHAND.focus20.name, 'Foco portátil Mk XX');
  assert.equal(catalogs.OFFHAND.focus20.req, 50);
  assert.deepEqual(catalogs.OFFHAND.focus20.attrs, { 3: 22 });
  assert.equal(catalogs.OFFHAND.focus20.desc, '+22 Astucia.');
  for (let index = 0; index < catalogs.WEAP.length; index++) {
    assert.ok(Array.isArray(catalogs.WEAP[index]) && catalogs.WEAP[index].length === 5, `arma ${index}`);
    assert.ok(Number.isInteger(catalogs.WREQ[index]) && equipmentProgression.COSTS_55.includes(catalogs.WREQ[index]), `requisito de arma ${index}`);
    assert.ok(Number.isInteger(catalogs.WEAPON_FAMILY[index]) && catalogs.WEAPON_FAMILY[index] >= 0 && catalogs.WEAPON_FAMILY[index] < catalogs.WEAP.length, `familia de arma ${index}`);
  }
  for (const [index, weaponAttributes] of Object.entries(catalogs.WEAPON_ATTRS)) {
    assert.ok([9, 10, 11, 534].includes(catalogs.WEAPON_FAMILY[Number(index)]) && weaponAttributes && typeof weaponAttributes === 'object', `atributos de arma ${index}`);
  }
  for (const armor of catalogs.ARM) {
    assert.equal(typeof armor.name, 'string');
    assert.equal(typeof armor.armor, 'number');
    assert.equal(typeof armor.dur, 'number');
    assert.equal(typeof armor.price, 'number');
    assert.ok(equipmentProgression.COSTS_55.includes(armor.req), armor.name);
  }
  for (const [key, item] of Object.entries(catalogs.OFFHAND)) assert.ok(equipmentProgression.COSTS_55.includes(item.req), key);
  assert.deepEqual(catalogs.LEGACY_ARMOR_REQUIREMENTS_55.slice(12, 19), [2, 1, 2, 1, 2, 2, 3]);
  assert.equal(catalogs.LEGACY_ARMOR_REQUIREMENTS_55[12], 2);
  assert.equal(catalogs.ARM[12].req, 3);
  assert.equal(catalogs.LEGACY_WEAPON_REQUIREMENTS_55[13], 2);
  assert.equal(catalogs.WREQ[13], 3);
  assert.equal(catalogs.LEGACY_OFFHAND_REQUIREMENTS_55.shield2, 3);
  assert.equal(catalogs.OFFHAND.shield2.req, 5);
  assert.deepEqual(Object.keys(throwables.THROW_ITEMS), ['knife', 'stone', 'shuriken', 'disc', 'tomahawk']);
  assert.deepEqual(Object.keys(throwables.AMMO_BAGS), ['knife', 'shuriken', 'disc', 'stone']);
  assert.deepEqual(Object.keys(throwables.THROW_SKILLS), ['throwKnife', 'throwStone', 'throwShuriken', 'throwDisc', 'throwTomahawk']);
  for (const [key, item] of Object.entries(throwables.THROW_ITEMS)) {
    assert.equal(throwables.THROW_SKILLS[item.skill], key);
    assert.equal(items.ITEMS[key].name, item.name);
    assert.equal(items.ITEMS[key].desc,
      `Daño del arma principal +${item.bonus}; alcance movimiento${item.range ? ` +${item.range}` : ''}. Consume una acción.`);
  }
  for (const [key, bag] of Object.entries(throwables.AMMO_BAGS)) {
    assert.ok(Object.hasOwn(throwables.THROW_ITEMS, key), key);
    assert.equal(bag.prices.length, bag.counts.length - 1, key);
    assert.ok(bag.counts.every((count, index) => index === 0 || count > bag.counts[index - 1]), key);
  }
});

test('los generadores de equipo son puros e independientes de sus catálogos exportados', () => {
  const deepFreeze = value => {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.freeze(value);
      for (const child of Object.values(value)) deepFreeze(child);
    }
    return value;
  };
  const frozenWeapons = [
    structuredClone(weaponsModule.BASE_WEAP),
    structuredClone(weaponsModule.BASE_WREQ),
    structuredClone(weaponsModule.BASE_WEAPON_ATTRS)
  ];
  const frozenArmor = structuredClone(armorModule.BASE_ARM);
  const frozenOffhand = structuredClone(offhandsModule.BASE_OFFHAND);
  frozenWeapons.forEach(deepFreeze);
  deepFreeze(frozenArmor);
  deepFreeze(frozenOffhand);

  const builtWeapons = equipmentGenerators.buildWeaponsCatalog(...frozenWeapons);
  const builtArmor = equipmentGenerators.buildArmorCatalog(frozenArmor);
  const builtOffhand = equipmentGenerators.buildOffhandCatalog(frozenOffhand);
  appendWeaponEffects(builtWeapons);appendOffhandEffects(builtOffhand);
  assert.equal(serialize(builtWeapons.WEAP), serialize(historicWeapons));
  assert.equal(serialize(builtWeapons.WREQ), serialize(historicRequirements));
  assert.equal(serialize(builtWeapons.WEAPON_ATTRS), serialize(catalogs.WEAPON_ATTRS));
  assert.equal(serialize(builtWeapons.WEAPON_FAMILY), serialize(historicFamilies));
  assert.equal(serialize(builtWeapons.SPELL_ADJUSTMENT_093), serialize(catalogs.SPELL_ADJUSTMENT_093));
  assert.equal(serialize(builtWeapons.LEGACY_WEAPON_REQUIREMENTS_55), serialize(catalogs.LEGACY_WEAPON_REQUIREMENTS_55));
  assert.equal(serialize(armorModule.redesignArmor(builtArmor.ARM)), serialize(historicArmor));
  assert.equal(serialize(builtArmor.ARM), serialize(armorModule.ENEMY_ARM.slice(0, builtArmor.ARM.length)));
  assert.equal(serialize(builtArmor.LEGACY_ARMOR_REQUIREMENTS_55), serialize(catalogs.LEGACY_ARMOR_REQUIREMENTS_55));
  assert.equal(serialize([...builtArmor.ARMOR_BUCKETS_55]), serialize([...catalogs.ARMOR_BUCKETS_55]));
  assert.equal(serialize(builtOffhand.OFFHAND), serialize(catalogs.OFFHAND));
  assert.equal(serialize(builtOffhand.LEGACY_OFFHAND_REQUIREMENTS_55), serialize(catalogs.LEGACY_OFFHAND_REQUIREMENTS_55));

  const builtWeaponsAgain = equipmentGenerators.buildWeaponsCatalog(...frozenWeapons);
  const builtArmorAgain = equipmentGenerators.buildArmorCatalog(frozenArmor);
  const builtOffhandAgain = equipmentGenerators.buildOffhandCatalog(frozenOffhand);
  appendWeaponEffects(builtWeaponsAgain);appendOffhandEffects(builtOffhandAgain);
  builtWeapons.WEAP[0][0] = 'alterado';
  builtWeapons.WREQ[0] = 999;
  builtWeapons.WEAPON_ATTRS[9][1] = 999;
  builtWeapons.WEAPON_FAMILY[0] = -1;
  builtWeapons.SPELL_ADJUSTMENT_093[30] = 0;
  builtWeapons.LEGACY_WEAPON_REQUIREMENTS_55[0] = 999;
  builtArmor.ARM[5].attrs[3] = 999;
  builtArmor.ARM[0].name = 'alterado';
  builtArmor.LEGACY_ARMOR_REQUIREMENTS_55[0] = 999;
  builtOffhand.OFFHAND.focus.attrs[3] = 999;
  builtOffhand.OFFHAND.shield.name = 'alterado';
  builtOffhand.LEGACY_OFFHAND_REQUIREMENTS_55.none = 999;
  assert.equal(catalogs.WEAP[0][0], 'Espada');
  assert.equal(catalogs.WREQ[0], 0);
  assert.equal(catalogs.WEAPON_ATTRS[9][1], 2);
  assert.equal(catalogs.WEAPON_FAMILY[0], 0);
  assert.equal(catalogs.ARM[5].attrs[3], 2);
  assert.equal(catalogs.ARM[0].name, 'Ropa de aprendiz');
  assert.equal(catalogs.OFFHAND.focus.attrs[3], 2);
  assert.equal(catalogs.OFFHAND.shield.name, 'Escudo antidisturbios');
  assert.equal(serialize(builtWeaponsAgain.WEAP), serialize(historicWeapons));
  assert.equal(serialize(armorModule.redesignArmor(builtArmorAgain.ARM)), serialize(historicArmor));
  assert.equal(serialize(builtOffhandAgain.OFFHAND), serialize(catalogs.OFFHAND));
  assert.equal(serialize([weaponsModule.BASE_WEAP, weaponsModule.BASE_WREQ, weaponsModule.BASE_WEAPON_ATTRS]), serialize(frozenWeapons));
  assert.equal(serialize(armorModule.BASE_ARM), serialize(frozenArmor));
  assert.equal(serialize(offhandsModule.BASE_OFFHAND), serialize(frozenOffhand));
  const exported = {
    ...catalogs,
    WEAP: historicWeapons,
    WREQ: historicRequirements,
    WEAPON_FAMILY: historicFamilies,
    ARM: historicArmor,
    ARMOR_BUCKETS_55: [...catalogs.ARMOR_BUCKETS_55],
    COSTS_55: equipmentProgression.COSTS_55,
    ITEMS: items.ITEMS,
    THROW_ITEMS: throwables.THROW_ITEMS,
    THROW_SKILLS: throwables.THROW_SKILLS,
    AMMO_BAGS: throwables.AMMO_BAGS
  };
  for (const [key, expectedHash] of Object.entries({
    WEAP: 'a173514e18e9a438d4fdaf1efc8ce9a751aa9fe7e1b7f946a786a1ba140df257',
    WREQ: 'a7ece4262fca5eb3c12170d44e86c1c22da7fa5126241ee5715ca813e3c32d48',
    WEAPON_ATTRS: '0f280099b3e7fefab30b0c0005a93508cc85264410ddfb598d21646fb83353c3',
    OFFHAND: '870c4b50ee79d82121c41ce122183c6d14dcb014a132569c34d8e79a6b6e7d89',
    ARM: '85e5a578f2325043f1f2808d35ba367ac685da1eb65ae55a52933038a81823b9',
    WEAPON_FAMILY: '89f40db9020c5ac94a9717d3a7477382b77e481248d67eecacf6669a2baa0ecd',
    SPELL_ADJUSTMENT_093: 'e38861faa152d069daf2f06a2560bd8af4d26e3d1ac047e49e542690fd045bae',
    COSTS_55: 'f35dae4128bfb127e30d166ada288384737c65568312e1caba391b72c013675a',
    LEGACY_WEAPON_REQUIREMENTS_55: 'f1f76a13d85025b27c0cbee1640d2674902e7d47c474ce440074955d8b4ac93b',
    LEGACY_ARMOR_REQUIREMENTS_55: '8639e682b75d72f879decc8e3fcf3debdd542b276da8c38b53af7c41c2b14cce',
    LEGACY_OFFHAND_REQUIREMENTS_55: '128fddfbc208e1eb8a3067850a5a78599cfee449dc3b29f50bd8a3c872f1c737',
    ARMOR_BUCKETS_55: 'd709d6ef5eb896abb09368a2fc1c8e5adfaaba37b1ce74a677eef900aa2b66a3',
    ITEMS: 'cb71c0b451eddbad1afd3c4eac1af8c6ad1210562c1c01c18339da446961d753',
    THROW_ITEMS: 'b0072ccd9c7e205f33c896c2af0178ac4372f316096d16b0b1a51c15397fc00d',
    THROW_SKILLS: '24e27a0edf8509df5b8c4ebe9c5df1dc54aae358023e5b39a1a24d7655be35db',
    AMMO_BAGS: '82fa79b5b44f7ed638fc5058a9e9e08e853d58c027b03284645187ba69b5f3a0'
  })) assert.equal(hash(exported[key]), expectedHash, key);
});

test('las rutas de retratos apuntan a imágenes válidas dentro de assets/portraits', () => {
  for (const urls of Object.values(catalogs.PORTRAITS)) {
    for (const url of urls) {
      assert.ok(url.startsWith('./assets/portraits/'), `portrait path should be relative: ${url}`);
      const file = path.resolve(root, url);
      assert.ok(file.startsWith(path.resolve(root, 'assets', 'portraits') + path.sep), `portrait path should stay in the asset directory: ${url}`);
      const bytes = fs.readFileSync(file);
      if (url.endsWith('.png')) assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], `invalid PNG: ${url}`);
      else if (url.endsWith('.webp')) assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', `invalid WebP: ${url}`);
      else assert.fail(`unsupported portrait file type: ${url}`);
    }
  }
});

test('armaduras, accesorios y reliquias no incrementan Fuerza ni Intelecto', () => {
  for (const item of [...catalogs.ARM, ...Object.values(ACCESSORIES), ...Object.values(relics.REL), ...Object.values(relics.RELIC_CATALOG)]) {
    assert.equal(item.attrs?.[0] ?? 0, 0, item.name);
    assert.equal(item.attrs?.[2] ?? 0, 0, item.name);
  }
  for (const [key, attrs] of Object.entries({
    colossusGauntlet: { 9: 2 },
    foresightCrystal: { 3: 1, 8: 2 },
    raiderClaw: { 1: 1, 9: 1 },
    veteranInsignia: { 4: 1, 5: 1, 6: 1, 9: 1 }
  })) {
    assert.deepEqual(relics.REL[key].attrs, attrs);
    assert.deepEqual(relics.RELIC_CATALOG[key], relics.REL[key]);
  }
});
