import assert from "node:assert/strict";
import test from "node:test";

import { appearanceDefaults, normalizeCharacterConfig } from "../../js/characters3d/schema.mjs";
import { characterPresets } from "../../js/characters3d/presets.mjs";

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
