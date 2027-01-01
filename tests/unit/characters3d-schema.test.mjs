import assert from "node:assert/strict";
import test from "node:test";

import { appearanceDefaults, normalizeCharacterConfig } from "../../js/characters3d/schema.mjs";
import { characterPresets } from "../../js/characters3d/presets.mjs";
import { equipmentSockets } from "../../js/characters3d/catalog.mjs";
import { armorSetPatch, armorSets, armorSlots, isOffhandCompatible, materialFinishes, offhands, weapons } from "../../js/characters3d/equipment-catalog.mjs";
import { OFFHAND } from "../../js/data/offhands.mjs";
import { BASE_WEAP, WEAP, WEAPON_FAMILY } from "../../js/data/weapons.mjs";

test("acepta el ejemplo JSON del herrero y normaliza los campos de apariencia", () => {
  const input = JSON.parse(`{
    "id": "herrero_cazal",
    "body": "humanoid_male",
    "skinColor": "#c79470",
    "hair": "short",
    "hairColor": "#382820",
    "beard": "full",
    "shirt": "short_sleeve",
    "shirtColor": "#594536",
    "pants": "long",
    "boots": "leather",
    "gloves": "none"
  }`);
  const normalized = normalizeCharacterConfig(input);
  assert.equal(normalized.boots, characterPresets.herrero_cazal.boots);
  assert.equal(normalized.skinColor, "#C79470");
  assert.equal(normalized.name, "herrero_cazal");
  assert.equal(input.skinColor, "#c79470");
  assert.equal(normalizeCharacterConfig({ ...input, name: "  El herrero  " }).name, "El herrero");
  for (const preset of Object.values(characterPresets)) {
    assert.deepEqual(normalizeCharacterConfig(JSON.parse(JSON.stringify(preset))), preset);
  }
});

test("admite una ficha sin personalización y conserva la ausencia de prendas", () => {
  assert.deepEqual(normalizeCharacterConfig({ id: "alba", body: "humanoid_female" }), {
    ...appearanceDefaults, id: "alba", name: "alba", body: "humanoid_female",
  });
});

test("acepta un color de barba independiente y usa el color del pelo en fichas antiguas", () => {
  const base = { id: "herrero", body: "humanoid_male", beard: "full", hairColor: "#123abc" };
  assert.equal(normalizeCharacterConfig(base).beardColor, "#123ABC");
  assert.equal(normalizeCharacterConfig({ ...base, beardColor: "#456def" }).beardColor, "#456DEF");
  assert.throws(() => normalizeCharacterConfig({ ...base, beardColor: null }), /color de beardColor/);
});

test("rechaza fichas vacías, identificadores o colores inválidos y piezas ajenas al catálogo", () => {
  const base = { id: "alba", body: "humanoid_female" };
  for (const value of [null, [], "{}"]) assert.throws(() => normalizeCharacterConfig(value), /objeto JSON/);
  assert.throws(() => normalizeCharacterConfig({}), /El id/);
  const errors = [
    [{ id: "Alba" }, /El id/],
    [{ name: "   " }, /El nombre/],
    [{ body: "constructor" }, /El cuerpo/],
    [{ body: "none" }, /El cuerpo/],
    [{ build: "ancha" }, /La complexión/],
    [{ hair: "goatee" }, /Componente no válido en hair/],
    [{ shirtColor: "#123" }, /#RRGGBB/],
    [{ talento: "inválido" }, /Campo desconocido/],
  ];
  for (const [patch, message] of errors) {
    assert.throws(() => normalizeCharacterConfig({ ...base, ...patch }), message);
  }
});

test("el catálogo visual conserva los índices de armas y las claves de equipo auxiliar", () => {
  const legacyWeapons = Object.values(weapons).slice(0, BASE_WEAP.length);
  assert.deepEqual(legacyWeapons.map(weapon => weapon.label), BASE_WEAP.map(([label]) => label));
  for (const [index, weapon] of legacyWeapons.entries()) {
    assert.equal(weapon.catalogIndex, index);
    assert.equal(weapon.grip, BASE_WEAP[index][3] === 1 ? "one_hand" : "two_hand");
    assert.equal(weapon.socket, weapon.id === "arco_compuesto" ? "socket_hand_l" : "socket_hand_r");
    assert.equal(weapon.compatibleWithOffhand, weapon.grip === "one_hand");
  }
  assert.deepEqual(new Set(Object.values(weapons).map(({ catalogIndex }) => catalogIndex)), new Set(WEAPON_FAMILY));
  for (const { catalogIndex, grip, compatibleWithOffhand } of Object.values(weapons)) {
    assert.equal(grip, WEAP[catalogIndex][3] === 1 ? "one_hand" : "two_hand");
    assert.equal(compatibleWithOffhand, grip === "one_hand");
  }
  assert.deepEqual(Object.fromEntries(Object.values(offhands).map(item => [item.catalogKey, item.label])),
    Object.fromEntries(Object.entries(OFFHAND).filter(([key]) => key !== "none" && !/\d$/.test(key))
      .map(([key, item]) => [key, item.name])));
  for (const { socket } of Object.values(offhands)) assert.ok(Object.hasOwn(equipmentSockets, socket));
  assert.equal(offhands.reserva_canalizacion.socket, "socket_hip_l");
});

test("los conjuntos completan las diez ranuras y declaran un acabado y colores", () => {
  assert.equal(Object.keys(armorSlots).length, 10);
  assert.deepEqual(Object.keys(armorSets), ["none", "ligero", "intermedio", "pesado"]);
  for (const [tier, set] of Object.entries(armorSets)) {
    assert.ok(Object.hasOwn(materialFinishes, set.armorFinish));
    for (const channel of ["Primary", "Secondary", "Accent"]) assert.match(set[`armor${channel}Color`], /^#[0-9A-F]{6}$/);
    for (const [slot, pieces] of Object.entries(armorSlots)) {
      assert.equal(Object.values(pieces).filter(piece => piece.tier).length, 3);
      if (tier === "none") assert.equal(set[slot], "none");
      else assert.equal(pieces[set[slot]].tier, tier);
    }
  }
});

test("quitar armadura conserva los colores y el acabado personalizados", () => {
  const custom = { ...armorSets.pesado, armorPrimaryColor: "#123456", armorFinish: "satin" };
  const stripped = { ...custom, ...armorSetPatch("none") };
  for (const slot of Object.keys(armorSlots)) assert.equal(stripped[slot], "none");
  for (const field of ["armorPrimaryColor", "armorSecondaryColor", "armorAccentColor", "armorFinish"]) {
    assert.equal(stripped[field], custom[field]);
  }
  assert.equal(armorSetPatch("ligero").armorFinish, armorSets.ligero.armorFinish);
  assert.equal(armorSetPatch(""), null);
});

test("la compatibilidad visual distingue manos libres, armas a dos manos e identificadores inválidos", () => {
  assert.equal(isOffhandCompatible("machete_industrial", "escudo_antidisturbios"), true);
  assert.equal(isOffhandCompatible("none", "foco_portatil"), true);
  assert.equal(isOffhandCompatible("arco_compuesto", "none"), true);
  assert.equal(isOffhandCompatible("arco_compuesto", "reserva_canalizacion"), false);
  assert.equal(isOffhandCompatible("constructor", "none"), false);
  assert.equal(isOffhandCompatible("machete_industrial", "constructor"), false);
});
