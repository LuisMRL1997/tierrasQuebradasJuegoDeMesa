import assert from "node:assert/strict";
import test from "node:test";

import { armorSets, armorSlots, isOffhandCompatible, materialFinishes, offhands, weapons } from "../../js/characters3d/equipment-catalog.mjs";
import { characterPresets } from "../../js/characters3d/presets.mjs";
import { normalizeCharacterConfig } from "../../js/characters3d/schema.mjs";

const legacy = {
  id: "guardia_prueba", name: "Guardia de prueba", body: "humanoid_female", build: "slim",
  hair: "short", shirt: "long_sleeve", shirtColor: "#537a69", pants: "long", boots: "leather",
};

test("normaliza fichas completas de Fase 1 con el equipamiento vacío y los acabados por defecto", () => {
  const config = normalizeCharacterConfig(legacy);
  assert.deepEqual(Object.fromEntries(Object.keys(legacy).map(key => [key, config[key]])), {
    ...legacy, shirtColor: "#537A69",
  });
  assert.deepEqual(
    Object.entries(config).filter(([key]) => /^(weapon|offhand|armor)/.test(key)),
    Object.entries({
      weapon: "none", weaponPrimaryColor: "#8B959E", weaponAccentColor: "#D99438", weaponFinish: "metallic",
      offhand: "none", offhandPrimaryColor: "#6E7A85", offhandAccentColor: "#4FB0C6", offhandFinish: "metallic",
      ...Object.fromEntries(Object.keys(armorSlots).map(slot => [slot, "none"])),
      armorPrimaryColor: "#5A646E", armorSecondaryColor: "#3C4248", armorAccentColor: "#C98E3E", armorFinish: "satin",
    }),
  );
  for (const id of ["herrero_cazal", "exploradora_alba", "guardia_norte"]) {
    const oldPreset = characterPresets[id];
    assert.equal(oldPreset.weapon, "none");
    assert.equal(oldPreset.offhand, "none");
    assert.ok(Object.keys(armorSlots).every(slot => oldPreset[slot] === "none"));
  }
});

test("acepta todas las armas, piezas auxiliares y armaduras en su propia ranura", () => {
  assert.equal(Object.keys(weapons).length, 27);
  assert.equal(Object.keys(offhands).length, 10);
  assert.deepEqual(Object.keys(armorSlots), [
    "armorHead", "armorShoulders", "armorChest", "armorBack", "armorBracers", "armorGloves",
    "armorBelt", "armorLegs", "armorBoots", "armorAccessory",
  ]);
  for (const [slot, items] of Object.entries({ weapon: weapons, offhand: offhands, ...armorSlots })) {
    for (const item of Object.keys(items)) assert.equal(normalizeCharacterConfig({ ...legacy, [slot]: item })[slot], item);
    for (const bad of ["constructor", "item_inexistente", null]) {
      assert.throws(() => normalizeCharacterConfig({ ...legacy, [slot]: bad }), new RegExp(slot));
    }
  }
  assert.throws(() => normalizeCharacterConfig({ ...legacy, armorChest: "head_pesado" }), /armorChest/);
});

test("normaliza colores del equipo y valida los cuatro acabados por categoría", () => {
  assert.deepEqual(Object.keys(materialFinishes), ["matte", "satin", "metallic", "weathered"]);
  for (const [id, finish] of Object.entries(materialFinishes)) {
    assert.ok(finish.roughness >= 0 && finish.roughness <= 1);
    assert.ok(finish.metalness >= 0 && finish.metalness <= 1);
    for (const field of ["weaponFinish", "offhandFinish", "armorFinish"]) {
      assert.equal(normalizeCharacterConfig({ ...legacy, [field]: id })[field], id);
      assert.throws(() => normalizeCharacterConfig({ ...legacy, [field]: "brillante" }), new RegExp(field));
    }
  }
  for (const field of [
    "weaponPrimaryColor", "weaponAccentColor", "offhandPrimaryColor", "offhandAccentColor",
    "armorPrimaryColor", "armorSecondaryColor", "armorAccentColor",
  ]) {
    assert.equal(normalizeCharacterConfig({ ...legacy, [field]: "#aabbcc" })[field], "#AABBCC");
    assert.throws(() => normalizeCharacterConfig({ ...legacy, [field]: "#abc" }), /#RRGGBB/);
  }
});

test("un arma a dos manos no invalida ni borra el equipo auxiliar elegido en el JSON", () => {
  for (const { id, grip } of Object.values(weapons)) {
    for (const offhand of Object.keys(offhands)) {
      const config = normalizeCharacterConfig({ ...legacy, weapon: id, offhand });
      assert.equal(config.offhand, offhand);
      assert.equal(isOffhandCompatible(config.weapon, config.offhand), grip === "one_hand");
    }
    assert.ok(isOffhandCompatible(id, "none"));
  }
});

test("los tres conjuntos se reutilizan como datos de un NPC o enemigo sin registrar un preset", () => {
  for (const [presetId, tier, weapon, offhand] of [
    ["explorador_ligero", "ligero", "pistola", "cuchillo_auxiliar"],
    ["operador_asalto", "intermedio", "machete_industrial", "escudo_antidisturbios"],
    ["coloso_placas", "pesado", "hacha_demolicion", "none"],
  ]) {
    const preset = characterPresets[presetId];
    const { id, label, ...set } = armorSets[tier];
    assert.equal(preset.weapon, weapon);
    assert.equal(preset.offhand, offhand);
    for (const [field, value] of Object.entries(set)) assert.equal(preset[field], value);
    const npc = { ...legacy, id: `enemigo_${tier}`, ...set, weapon, offhand };
    const config = normalizeCharacterConfig(JSON.parse(JSON.stringify(npc)));
    assert.equal(config.id, npc.id);
    assert.deepEqual(normalizeCharacterConfig(JSON.parse(JSON.stringify(config))), config);
  }
});
