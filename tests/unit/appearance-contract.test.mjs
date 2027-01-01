import assert from "node:assert/strict";
import test from "node:test";
import {
  APPEARANCE_SCHEMA_VERSION, defaultAppearanceForClass, isValidAppearance,
  mergeAppearanceWithGear, randomizeAppearance, sanitizeAppearance,
} from "../../js/characters3d/appearance-contract.mjs";
import { armorSlots, offhands, weapons } from "../../js/characters3d/equipment-catalog.mjs";
import { normalizeCharacterConfig } from "../../js/characters3d/schema.mjs";
import { CLASS_THEMES } from "../../js/data/class-themes.mjs";
import { ARM, CROCODILE_CUIRASS_ID } from "../../js/data/armor.mjs";
import { OFFHAND } from "../../js/data/offhands.mjs";
import { WEAP, WEAPON_FAMILY } from "../../js/data/weapons.mjs";

test("genera apariencias compactas con los acentos de clase y acepta partidas sin ficha", () => {
  assert.ok(isValidAppearance(undefined));
  for (const [cls, { accent }] of Object.entries(CLASS_THEMES)) {
    const appearance = defaultAppearanceForClass(cls);
    assert.equal(appearance.version, APPEARANCE_SCHEMA_VERSION);
    assert.equal(appearance.shirtColor, accent.toUpperCase());
    assert.equal(appearance.capeColor, accent.toUpperCase());
    assert.ok(isValidAppearance(appearance));
  }
  assert.equal(defaultAppearanceForClass("constructor").body, "humanoid_female");
});

test("recupera apariencias incompletas y desecha versiones y campos ajenos", () => {
  const base = defaultAppearanceForClass("barbaro");
  for (const value of [null, [], "ficha", { version: 2, body: "humanoid_female" }]) {
    assert.equal(isValidAppearance(value), false);
    assert.deepEqual(sanitizeAppearance(value, "barbaro"), base);
  }
  const partial = Object.freeze({ body: "humanoid_female", hairColor: "#abcdef", beard: "short",
    build: "constructor", modelVariant: "original", weapon: "pistola" });
  assert.equal(isValidAppearance(partial), false);
  assert.equal(isValidAppearance({ ...base, portrait: 1 }), false);
  assert.ok(isValidAppearance({ ...base, modelVariant: "original" }));
  assert.equal(isValidAppearance({ ...base, modelVariant: "inexistente" }), false);
  assert.deepEqual(sanitizeAppearance(partial, "barbaro"), { ...base, body: "humanoid_female",
    hairColor: "#ABCDEF", beardColor: "#ABCDEF" });
});

test("elige piezas y colores válidos con azar inyectado y sin equipo", () => {
  const first = randomizeAppearance(() => 0);
  const last = randomizeAppearance(() => 0.999);
  assert.ok(isValidAppearance(first));
  assert.ok(isValidAppearance(last));
  assert.notEqual(first.body, last.body);
  assert.notEqual(first.hairColor, last.hairColor);
  assert.deepEqual(randomizeAppearance(() => 0), first);
});

test("proyecta solo las piezas reales y conserva el atuendo inicial", () => {
  const raw = Object.freeze({ ...defaultAppearanceForClass("arcanista"), beardColor: "#AABBCC",
    weapon: "pica_industrial", offhand: "none", armorChest: "chest_pesado" });
  const hero = Object.freeze({ id: "p0", cls: "arcanista", name: "Ada", weapon: 3,
    offhand: "shield", gear: Object.freeze({ armor: 7 }) });
  const config = mergeAppearanceWithGear(raw, hero, "  Ada del Norte ");
  assert.deepEqual(normalizeCharacterConfig(config), config);
  assert.equal(config.name, "Ada del Norte");
  assert.equal(config.weapon, "pistola");
  assert.equal(config.offhand, "escudo_antidisturbios");
  assert.equal(config.beardColor, "#AABBCC");
  for (const slot of Object.keys(armorSlots)) {
    assert.equal(config[slot], slot === "armorChest" ? "chest_chaqueta_pesada" : "none");
  }
  assert.equal(config.pants, "long");
  assert.equal(config.boots, "shoes");
  for (const accessory of ["gloves", "belt", "cape"]) assert.equal(config[accessory], "none");
  assert.equal(mergeAppearanceWithGear(raw, { ...hero, weapon: 2 }).offhand, "none");
  const empty = mergeAppearanceWithGear(undefined, {});
  assert.equal(empty.weapon, "none");
  assert.equal(empty.offhand, "none");
  assert.ok(Object.keys(armorSlots).every(slot => empty[slot] === "none"));
});

test("selecciona el diseño de cada armadura y lo tiñe con el color de camisa", () => {
  const designs = ["none", "chest_camisa_normal", "chest_chaqueta_pesada", "chest_camisa_liviana",
    "chest_camisa_normal", "chest_camisa_astucia", "chest_camisa_pericia", "chest_chaqueta_pesada",
    "chest_camisa_versatilidad", "chest_camisa_astucia", "chest_camisa_pericia"];
  for (const [armor, item] of ARM.entries()) {
    const family = ARM.findIndex(base => base.name === item.name.split(" Mk ")[0]);
    const expected = armor === CROCODILE_CUIRASS_ID ? "chest_cocodrilo" : designs[family];
    const config = mergeAppearanceWithGear({ shirtColor: "#a1b2c3" }, { gear: { armor } });
    assert.equal(config.armorChest, expected, item.name);
    assert.equal(config.armorHead, "none");
    const field = expected === "none" ? "shirtColor" : armorSlots.armorChest[expected].materials.armor_primary;
    assert.equal(config[field], "#A1B2C3");
  }
});

test("los accesorios de cocodrilo solo ocupan sus ranuras si están equipados", () => {
  const gear = { armor: 0, gloves: "crocodileGloves", boots: "crocodileBoots" };
  const config = mergeAppearanceWithGear(undefined, { gear });
  assert.equal(config.armorChest, "none");
  assert.equal(config.armorGloves, "gloves_cocodrilo");
  assert.equal(config.armorBoots, "boots_cocodrilo");
  const invalid = mergeAppearanceWithGear(undefined, { gear: { armor: -1, gloves: gear.boots, boots: gear.gloves } });
  assert.equal(invalid.armorChest, "none");
  assert.equal(invalid.armorGloves, "none");
  assert.equal(invalid.armorBoots, "none");
});

test("cada grado conserva el modelo propio de su familia de arma y auxiliar", () => {
  const weaponModels = new Map(Object.values(weapons).map(item => [item.catalogIndex, item.id]));
  const offhandModels = new Map(Object.values(offhands).map(item => [item.catalogKey, item.id]));
  for (const [weapon, [, , , hands]] of WEAP.entries()) {
    const config = mergeAppearanceWithGear(undefined, { weapon, offhand: "auxPistol20" });
    assert.ok(weaponModels.has(WEAPON_FAMILY[weapon]), weapon);
    assert.equal(config.weapon, weaponModels.get(WEAPON_FAMILY[weapon]), weapon);
    assert.equal(config.offhand, hands === 1 ? "pistola_auxiliar" : "none", weapon);
  }
  for (const key of Object.keys(OFFHAND)) {
    const expected = key === "none" ? "none" : offhandModels.get(key.replace(/\d+$/, ""));
    assert.ok(expected, key);
    assert.equal(mergeAppearanceWithGear(undefined, { offhand: key }).offhand, expected, key);
  }
  const invalid = mergeAppearanceWithGear(undefined, { weapon: -1, offhand: "auxPistol999" });
  assert.equal(invalid.weapon, "none");
  assert.equal(invalid.offhand, "none");
});
