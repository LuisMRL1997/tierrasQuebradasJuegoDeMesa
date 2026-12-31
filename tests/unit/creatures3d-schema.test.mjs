import assert from "node:assert/strict";
import test from "node:test";

import { partAsset, parts, species } from "../../js/creatures3d/catalog.mjs";
import { creaturePresets } from "../../js/creatures3d/presets.mjs";
import { normalizeCreatureConfig } from "../../js/creatures3d/schema.mjs";

const minimum = { id: "mi_bestia", species: "canine_wolf" };

test("una ficha mínima obtiene valores editables sin depender del visor", () => {
  const normalized = normalizeCreatureConfig(minimum);
  assert.equal(normalized.name, "mi_bestia");
  assert.equal(normalized.size, 1);
  assert.equal(normalized.build, "standard");
  assert.equal(normalized.pattern, "solid");
  for (const field of Object.keys(parts)) assert.equal(normalized[field], "none");
  assert.deepEqual(minimum, { id: "mi_bestia", species: "canine_wolf" });
  assert.deepEqual(normalizeCreatureConfig(JSON.parse(JSON.stringify(normalized))), normalized);
});

test("normaliza variantes, nombres y colores y admite los extremos de tamaño", () => {
  const input = { ...minimum, name: "  Bestia del hielo  ", size: 0.6, build: "heavy", coatColor: "#aabbcc",
    pattern: "striped", secondaryColor: "#de1234", eyeColor: "#11aa44", elementalColor: "#346abc", elemental: "ice_crystals" };
  for (const [field, catalog] of Object.entries(parts)) {
    input[field] = Object.values(catalog).find(part => partAsset(part, "quadruped"))?.id ?? "none";
  }
  const actual = normalizeCreatureConfig(input);
  assert.deepEqual(actual, { ...input, name: "Bestia del hielo", coatColor: "#AABBCC", secondaryColor: "#DE1234",
    eyeColor: "#11AA44", elementalColor: "#346ABC" });
  assert.equal(normalizeCreatureConfig({ ...minimum, size: 1.8 }).size, 1.8);
  for (const [field, catalog] of Object.entries(parts)) {
    for (const part of Object.values(catalog)) {
      const body = Object.values(species).find(item => item.family === part.family);
      assert.equal(normalizeCreatureConfig({ ...minimum, species: body.id, [field]: part.id })[field], part.id);
    }
  }
});

test("rechaza fichas vacías o ausentes, valores inválidos, campos desconocidos y nombres heredados", () => {
  for (const input of [null, [], 1, "{}", undefined]) assert.throws(() => normalizeCreatureConfig(input), /objeto JSON/);
  assert.throws(() => normalizeCreatureConfig({}), /id debe/);
  const invalid = [
    [{ id: "Mi bestia" }, /id debe/], [{ name: "  " }, /nombre/], [{ name: "a".repeat(81) }, /nombre/],
    [{ species: "constructor" }, /especie/], [{ species: undefined }, /especie/], [{ size: null }, /tamaño/],
    [{ size: "1" }, /tamaño/], [{ size: NaN }, /tamaño/], [{ size: 0.59 }, /tamaño/], [{ size: 1.81 }, /tamaño/],
    [{ build: "__proto__" }, /complexión/], [{ pattern: "none" }, /patrón/], [{ eyeColor: "#fff" }, /color de eyeColor/],
    [{ ears: "capa" }, /en ears/], [{ tail: null }, /en tail/], [{ elemental: "constructor" }, /en elemental/],
    [{ damage: 100 }, /Campo desconocido: damage/],
  ];
  for (const [patch, error] of invalid) assert.throws(() => normalizeCreatureConfig({ ...minimum, ...patch }), error);
});

test("los ejemplos cubren todas las especies y el lobo de hielo reutiliza el cuerpo canino", () => {
  assert.deepEqual(Object.keys(creaturePresets).slice(0, 5), ["lobo_gris", "tigre_dorado", "oso_pardo", "ciervo_albo", "lobo_hielo"]);
  const available = new Set();
  for (const preset of Object.values(creaturePresets)) {
    assert.deepEqual(normalizeCreatureConfig(preset), preset);
    available.add(preset.species);
  }
  assert.deepEqual([...available], Object.keys(species));
  const { lobo_gris, lobo_hielo } = creaturePresets;
  assert.equal(lobo_hielo.species, lobo_gris.species);
  assert.equal(lobo_hielo.elemental, "ice_crystals");
  assert.equal(lobo_gris.elemental, "none");
});

test("las hidras predeterminan y validan las cabezas; las otras familias no admiten el campo", () => {
  const water = { ...minimum, species: "hydra_water" };
  assert.equal(normalizeCreatureConfig(water).headCount, 3);
  assert.equal(normalizeCreatureConfig({ ...water, species: "hydra_head" }).headCount, 1);
  for (const headCount of [1, 2, 3, 4, 5]) assert.equal(normalizeCreatureConfig({ ...water, headCount }).headCount, headCount);
  for (const headCount of [0, 6, 2.5, "3", null, undefined]) {
    assert.throws(() => normalizeCreatureConfig({ ...water, headCount }), /entero entre 1 y 5/);
  }
  assert.throws(() => normalizeCreatureConfig({ ...minimum, headCount: 1 }), /Solo las hidras/);
  assert.throws(() => normalizeCreatureConfig({ ...water, crest: "mane" }), /incompatible.*crest/);
});

test("los pelajes del caballo son fichas sobre un mismo cuerpo y los animales pequeños conservan su anatomía", () => {
  const horses = Object.values(creaturePresets).filter(preset => preset.species === "equine_horse");
  assert.equal(horses.length, 5);
  assert.equal(new Set(horses.map(({ coatColor }) => coatColor)).size, 5);
  for (const horse of horses) {
    assert.deepEqual([horse.ears, horse.tail, horse.crest], ["equine", "horse_tail", "horse_mane"], horse.id);
    assert.doesNotThrow(() => normalizeCreatureConfig(horse));
  }
  assert.equal(species.rat.family, species.mouse.family);
  assert.notEqual(species.rat.asset, species.mouse.asset);
  assert.notEqual(species.snake.family, species.king_cobra.family);
  assert.throws(() => normalizeCreatureConfig({ id: "x", species: "rat", tail: "horse_tail" }));
});
