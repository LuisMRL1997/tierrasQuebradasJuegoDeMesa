import assert from "node:assert/strict";
import { test } from "node:test";

import { getAnchor } from "../../js/animations3d/anchors.mjs";
import { getAnimation, listAnimations, resolveIntent } from "../../js/animations3d/catalog.mjs";
import { mapUnit } from "../../js/combat3d/unit-mapper.mjs";
import { MINIATURES } from "../../js/data/miniatures.mjs";
import "../../js/monsters3d/clips.mjs";
import { monsterParts, nodeRigs } from "../../js/monsters3d/catalog.mjs";
import { createPresetStore, presetStorageKey } from "../../js/monsters3d/preset-store.mjs";
import { monsterPresets } from "../../js/monsters3d/presets.mjs";
import { monsterAnatomy, normalizeMonsterConfig } from "../../js/monsters3d/schema.mjs";

const unit = (name, extra) => ({ id: "e1", name, x: 1, y: 2, hp: 5, ...extra });

test("todas las fichas publicadas sobreviven a exportarse e importarse como JSON", () => {
  for (const preset of Object.values(monsterPresets)) {
    assert.deepEqual(normalizeMonsterConfig(JSON.parse(JSON.stringify(preset))), preset);
  }
});

test("cada jefe, invocación y arquetipo pedido tiene ficha", () => {
  for (const id of ["acechador", "aberracion", "custodio", "vigia_fundicion", "guardian_pozo", "aberracion_disforme",
    "mutante_disforme", "esqueleto", "demonio_menor", "demonio_invocado", "torreta", "torreta_hombro",
    "robot_reparacion", "exotraje", "herbal", "parasito", "reflejo_arcano", "muro_cristal", "arana_acido",
    "bestia_caos", "centinela", "devastador", "duelista", "hostigador", "taumaturgo", "auxiliar", "mistico_enemigo"]) {
    assert.ok(monsterPresets[id], id);
    assert.ok(MINIATURES[id], id);
  }
});

test("rechaza fichas con campos, piezas o valores fuera de catálogo", () => {
  const valid = { id: "prueba", base: "turret" };
  for (const change of [{ extra: 1 }, { base: "nave" }, { parts: ["laser"] }, { size: 9 }, { width: "2" },
    { palette: { primary: "red" } }, { proportions: { head: 1 } }, { character: {} }, { creature: {} },
    { id: "../x" }, { opacity: 0 }, { finish: "goma" }]) {
    assert.throws(() => normalizeMonsterConfig({ ...valid, ...change }), TypeError, JSON.stringify(change));
  }
  assert.throws(() => normalizeMonsterConfig({ id: "prueba", base: "humanoid", proportions: { cola: 1 } }), TypeError);
});

test("cada anatomía usada resuelve las intenciones de combate con clips existentes", () => {
  for (const preset of Object.values(monsterPresets)) {
    const anatomy = monsterAnatomy(preset);
    for (const intent of ["idle", "attack_melee", "hit", "death"]) {
      assert.ok(getAnimation(resolveIntent(anatomy, intent)), `${preset.id} ${intent}`);
    }
  }
});

test("los clips propios solo animan articulaciones de su rig", () => {
  for (const [anatomy, { joints }] of Object.entries(nodeRigs)) {
    const names = new Set(joints.map(([name]) => name));
    const clips = listAnimations({ anatomy });
    assert.ok(clips.length >= 4, anatomy);
    for (const clip of clips) {
      for (const track of clip.tracks) assert.ok(names.has(track.joint), `${clip.id} ${track.joint}`);
    }
  }
  assert.equal(resolveIntent("drone", "repair"), "drone_repair");
  for (const [anatomy, { joints }] of Object.entries(nodeRigs)) {
    for (const anchor of ["head", "back", "chest", "jaw"]) {
      assert.ok(joints.some(([name]) => name === getAnchor(anchor, { anatomy }).socket), `${anatomy} ${anchor}`);
    }
  }
});

test("el combate sustituye las figuras provisionales de enemigos e invocaciones", () => {
  const names = ["Aberración", "Acechador", "Custodio Mayor", "Vigía de la Fundición", "Guardián del Pozo",
    "Esqueleto", "Demonio menor", "Demonio invocado", "Torreta", "Torreta automática", "Herbal", "Parásito",
    "Muro de cristal", "Araña de ácido", "Bestia del caos", "Reflejo de Ada", "Mutante de Ada"];
  for (const name of names) assert.equal(mapUnit(unit(name), "enemy").kind, "monster", name);
  assert.equal(mapUnit(unit("Cosa sin catálogo"), "enemy").kind, "provisional");
});

test("un arquetipo toma el color de su clase sin modificar la ficha ni la unidad", () => {
  const source = unit("Centinela bárbaro", { archetype: "centinela", enemyClass: "barbaro" });
  const before = structuredClone(source);
  const mapped = mapUnit(source, "enemy");
  assert.equal(mapped.config.id, "centinela");
  assert.equal(mapped.config.character.shirtColor, "#99572F");
  assert.notEqual(monsterPresets.centinela.character.shirtColor, "#99572F");
  assert.deepEqual(source, before);
});

test("exotraje, torreta de hombro y robot se acoplan sin reemplazar al héroe", () => {
  const hero = { id: "p0", name: "Ada", cls: "encantador", x: 0, y: 0, hp: 9 };
  const plain = mapUnit(hero, "ally");
  const equipped = mapUnit({ ...hero, suit37: { hp: 5 }, enShoulder: { rounds32: 2 }, enRepair: {} }, "ally");
  assert.equal(equipped.kind, "hero");
  assert.deepEqual(equipped.config, plain.config);
  assert.deepEqual(equipped.addons, ["exosuit_frame", "shoulder_turret", "companion_drone"]);
  for (const id of equipped.addons) assert.ok(monsterParts[id]);
});

test("el almacén de presets valida lo leído y conserva las variantes con otro nombre", () => {
  const data = new Map();
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const store = createPresetStore(storage);
  store.save({ id: "mia", base: "turret", size: 1.2 });
  store.save({ id: "mia", base: "turret", size: 1.4 });
  assert.deepEqual(store.list().map(item => [item.id, item.size]), [["mia", 1.4]]);
  store.save({ id: "mia", name: "Otra", base: "turret", size: 1.6 });
  store.save({ id: "mia", name: "Otra", base: "turret", size: 1.8 });
  assert.deepEqual(store.list().map(item => [item.id, item.name, item.size]), [["mia", "mia", 1.4], ["mia_2", "Otra", 1.8]]);
  data.set(presetStorageKey, JSON.stringify([{ id: "mala", base: "nave" }, null, { id: "lobo", species: "canine_wolf" }]));
  assert.deepEqual(store.list().map(item => item.id), ["lobo"]);
  data.set(presetStorageKey, "{");
  assert.deepEqual(store.list(), []);
});

test("los pueblos de la biblioteca son variantes modulares sin proporciones que despeguen los pies", () => {
  const folk = Object.values(monsterPresets).filter(preset => preset.group === "folk");
  assert.deepEqual(folk.map(({ id }) => id), ["duende", "duende_mujer", "enano", "enana", "hada", "hada_varon",
    "hombre_rata", "mujer_rata", "indigente", "indigente_mujer"]);
  for (const preset of folk) {
    assert.equal(preset.base, "humanoid", preset.id);
    assert.equal(preset.proportions?.legs, undefined, preset.id);
  }
  assert.ok(["hada", "hada_varon"].every(id => monsterPresets[id].parts.includes("fairy_wings")));
  assert.ok(["hombre_rata", "mujer_rata"].every(id => monsterPresets[id].parts.includes("rat_head")));
  assert.ok(["indigente", "indigente_mujer"].every(id => monsterPresets[id].parts.includes("patches")));
  assert.equal(monsterPresets.mujer_rata.character.body, "humanoid_female");
});
