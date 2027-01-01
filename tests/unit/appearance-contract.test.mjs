import assert from "node:assert/strict";
import test from "node:test";
import {
  APPEARANCE_SCHEMA_VERSION, defaultAppearanceForClass, isValidAppearance,
  mergeAppearanceWithGear, randomizeAppearance, sanitizeAppearance,
} from "../../js/characters3d/appearance-contract.mjs";
import { armorSlots } from "../../js/characters3d/equipment-catalog.mjs";
import { normalizeCharacterConfig } from "../../js/characters3d/schema.mjs";
import { CLASS_THEMES } from "../../js/data/class-themes.mjs";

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

test("proyecta solo equipo real y cubre las diez ranuras de armadura", () => {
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
    assert.equal(armorSlots[slot][config[slot]].tier, "intermedio");
  }
  assert.equal(mergeAppearanceWithGear(raw, { ...hero, weapon: 2 }).offhand, "none");
  const empty = mergeAppearanceWithGear(undefined, {});
  assert.equal(empty.weapon, "none");
  assert.equal(empty.offhand, "none");
  assert.ok(Object.keys(armorSlots).every(slot => empty[slot] === "none"));
});
