import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { getAnchor, resolveAnchor } from "../../js/animations3d/anchors.mjs";
import { getAnimation, listAnimations, registerAnatomy, registerAnimation, resolveIntent } from "../../js/animations3d/catalog.mjs";
import { buildClipData, createThreeClip } from "../../js/animations3d/clip-builder.mjs";
import { skeletonFamilies } from "../../js/characters3d/catalog.mjs";
import { rigCatalog } from "../../js/creatures3d/catalog.mjs";

const humanoidIds = {
  movement: "idle walk run turn_left turn_right jump walk_back combat_enter combat_idle combat_exit fall death",
  melee: "attack_melee melee_unarmed_jab melee_unarmed_heavy melee_1h_slash_h melee_1h_slash_v melee_1h_thrust melee_2h_slash_h melee_2h_slash_v melee_2h_heavy melee_blunt_smash melee_kick melee_spin_attack melee_charge defense_shield_block defense_dodge react_hit react_stun",
  ranged: "ranged_throw ranged_bow_shoot ranged_pistol_shoot ranged_rifle_shoot ranged_blowgun_shoot",
  magic: "cast_one_hand cast_two_hands cast_channel cast_staff cast_focus cast_device cast_summon cast_self_buff cast_ally_ward cast_heal cast_war_cry cast_nova cast_transform",
  flight: "flight_liftoff flight_hover_arcane flight_glide flight_ascend flight_descend flight_cast flight_land flight_telekinesis_suspended flight_jetpack_hover flight_jetpack_dash",
};
const additions = {
  quadruped: ["stun", "dodge"], avian: ["walk", "hit", "death"], arthropod: ["run"],
  hydra: ["attack_breath"], dragon: ["roar"], rodent: [], serpent: [], cobra: [], crocodile: [],
};

function decodeRig(asset) {
  const bytes = readFileSync(new URL(`../../${asset}`, import.meta.url));
  return JSON.parse(bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)));
}

test("el catálogo conserva los nombres de GLB y publica todas las familias de la fase 5", () => {
  for (const [category, ids] of Object.entries(humanoidIds)) {
    assert.deepEqual(listAnimations({ anatomy: "humanoid", category }).map(({ id }) => id), ids.split(" "));
  }
  for (const [anatomy, rig] of Object.entries(rigCatalog)) {
    const entries = listAnimations({ anatomy, category: "creature" });
    const existing = entries.filter(({ baseClip }) => baseClip);
    assert.deepEqual(existing.map(({ baseClip }) => baseClip), Object.keys(rig.animations));
    for (const name of additions[anatomy]) {
      assert.ok(entries.some(({ id, baseClip }) => id === `${anatomy}_${name}` && !baseClip));
    }
  }
  for (const entry of listAnimations()) {
    assert.equal(typeof entry.loop, "boolean", entry.id);
    assert.ok(entry.duration > 0 && entry.label && Array.isArray(entry.vfxAnchors), entry.id);
    for (const cue of [entry.releaseAt, entry.impactAt]) {
      assert.ok(cue === null || (cue >= 0 && cue <= 1), entry.id);
    }
  }
});

test("las intenciones comunes delegan en la anatomía y no inventan vuelo para las terrestres", () => {
  const attacks = {
    humanoid: "attack_melee", quadruped: "quadruped_attack_bite", avian: "avian_attack",
    arthropod: "arthropod_attack", hydra: "hydra_attack_head_1", dragon: "dragon_attack_bite",
    rodent: "rodent_attack", serpent: "serpent_attack", cobra: "cobra_attack",
    crocodile: "crocodile_attack",
  };
  for (const [anatomy, attack] of Object.entries(attacks)) {
    assert.equal(resolveIntent(anatomy, "attack_melee"), attack);
    for (const intent of ["idle", "move", "move_fast", "attack_heavy", "hit", "stun", "dodge", "death"]) {
      assert.equal(getAnimation(resolveIntent(anatomy, intent))?.anatomy, anatomy, `${anatomy}/${intent}`);
    }
  }
  for (const anatomy of ["avian", "dragon"]) {
    assert.equal(resolveIntent(anatomy, "flight_takeoff"), `${anatomy}_takeoff`);
    assert.equal(resolveIntent(anatomy, "flight_hover"), `${anatomy}_fly`);
    assert.equal(resolveIntent(anatomy, "flight_land"), `${anatomy}_land`);
  }
  assert.equal(resolveIntent("quadruped", "flight_takeoff"), null);
  assert.equal(resolveIntent("hydra", "attack_ranged"), "hydra_attack_breath");
  assert.equal(resolveIntent("dragon", "roar"), "dragon_roar");
  assert.equal(resolveIntent("fantasma", "idle"), null);
  assert.equal(resolveIntent("humanoid", "desconocida"), null);
});

test("la hidra de una cabeza no ofrece ataques de cabezas ausentes", () => {
  const headAttacks = headCount => listAnimations({ anatomy: "hydra", category: "creature", headCount })
    .filter(({ baseClip }) => baseClip?.startsWith("attack_head_")).map(({ baseClip }) => baseClip);
  assert.deepEqual(headAttacks(1), ["attack_head_1"]);
  assert.deepEqual(headAttacks(2), ["attack_head_1", "attack_head_2"]);
  assert.deepEqual(headAttacks(3), ["attack_head_1", "attack_head_2", "attack_head_3"]);
  assert.deepEqual(listAnimations({ anatomy: "dragon", headCount: 1 }), listAnimations({ anatomy: "dragon" }));
});

test("los anclajes específicos se corresponden con la geometría de cada emisor", () => {
  for (const [weapon, grip, expected] of [
    ["carabina_resortes", "rifle", [0, 0.077, 0.56]],
    ["foco_canalizacion", "focus", [0, 0, 0.292]],
    ["amplificador_campo", "focus", [0, 0, 0.52]],
    ["pistola", "pistol", [0, 0.079, 0.251]],
  ]) {
    const anchor = getAnchor("weapon_muzzle", { weapon, grip });
    assert.equal(anchor.socket, "socket_hand_r");
    assert.deepEqual(anchor.offset, expected);
    assert.deepEqual(getAnchor("weapon_tip", { weapon, grip }).offset, expected);
  }
  assert.equal(getAnchor("weapon_tip", { weapon: "arco_compuesto" }).socket, "socket_hand_l");
  assert.deepEqual(getAnchor("weapon_tip", {
    weapon: "carabina_resortes", weaponAnchors: { weapon_tip: ["socket_hand_l", [0, 1, 0]] }
  }).offset, [0, 1, 0]);
});

test("la intención humanoide selecciona agarres, gestos y estilos de suspensión", () => {
  for (const [grip, id] of [["one_hand", "melee_1h_slash_h"], ["two_hand", "melee_2h_slash_h"], ["unarmed", "melee_unarmed_jab"]]) {
    assert.equal(resolveIntent("humanoid", "attack_melee", { grip }), id);
  }
  for (const grip of ["bow", "pistol", "rifle", "blowgun"]) {
    assert.equal(resolveIntent("humanoid", "attack_ranged", { grip }), `ranged_${grip}_shoot`);
  }
  assert.equal(resolveIntent("humanoid", "attack_ranged"), "ranged_throw");
  assert.equal(resolveIntent("humanoid", "attack_heavy", { grip: "two_hand" }), "melee_2h_heavy");
  assert.equal(resolveIntent("humanoid", "cast", { grip: "staff" }), "cast_staff");
  assert.equal(resolveIntent("humanoid", "cast", { grip: "focus" }), "cast_focus");
  assert.equal(resolveIntent("humanoid", "flight_hover"), "flight_hover_arcane");
  assert.equal(resolveIntent("humanoid", "flight_hover", { flightStyle: "tech" }), "flight_jetpack_hover");
  assert.equal(resolveIntent("humanoid", "flight_hover", { flightStyle: "telekinesis" }), "flight_telekinesis_suspended");
});

test("todos los fotogramas y anclajes usan huesos o nodos de los GLB reales", () => {
  const rigs = { humanoid: skeletonFamilies.humanoid, ...rigCatalog };
  for (const [anatomy, { asset }] of Object.entries(rigs)) {
    const rig = decodeRig(asset);
    const jointNodes = rig.skins?.[0]?.joints.map(index => rig.nodes[index]) ?? rig.nodes.filter(({ name }) => !name.startsWith("socket_"));
    const joints = new Set(jointNodes.map(({ name }) => name));
    const nodes = new Set(rig.nodes.map(node => node.name));
    for (const entry of listAnimations({ anatomy })) {
      const { tracks } = buildClipData(entry.id);
      if (entry.baseClip) {
        const clip = rig.animations.find(clip => clip.name === entry.baseClip);
        assert.ok(clip, entry.id);
        const duration = Math.max(...clip.samplers.map(({ input }) => rig.accessors[input].max[0]));
        assert.ok(Math.abs(duration - entry.duration) < 1e-6, entry.id);
        assert.deepEqual(tracks, []);
      } else {
        assert.ok(tracks.length, entry.id);
        for (const { joint, property, times, values } of tracks) {
          assert.ok(joints.has(joint), `${entry.id}: ${joint}`);
          assert.equal(times[0], 0);
          assert.equal(times.at(-1), entry.duration);
          assert.ok(times.every((time, i) => !i || times[i - 1] < time), entry.id);
          assert.ok(values.every(Number.isFinite), entry.id);
          const stride = property === "position" ? 3 : 4;
          assert.equal(values.length, times.length * stride);
          if (stride === 4) {
            assert.ok(times.every((_, i) => Math.abs(Math.hypot(...values.slice(4 * i, 4 * i + 4)) - 1) < 1e-9));
          }
        }
      }
      for (const name of entry.vfxAnchors) {
        const anchor = getAnchor(name, { anatomy });
        assert.ok(anchor && (!anchor.socket || nodes.has(anchor.socket)), `${entry.id}: ${name}`);
      }
    }
  }
  assert.equal(buildClipData("desconocida"), null);
});

test("los disparos sincronizan sus fases y los anclajes distinguen el arco de la pistola", () => {
  for (const entry of listAnimations({ category: "ranged" })) {
    const { preparation, execution, recovery } = entry.phases;
    assert.ok(preparation < execution && execution < recovery && recovery < 1);
    assert.equal(entry.releaseAt, execution);
    assert.ok(buildClipData(entry.id).tracks[0].times.includes(execution * entry.duration));
    assert.ok(entry.vfxAnchors.includes(entry.projectileOrigin));
  }
  const bow = {};
  assert.equal(resolveAnchor("weapon_tip", {
    grip: "bow", getSocket: name => name === "socket_hand_l" ? bow : null,
  }).node, bow);
  assert.deepEqual(getAnchor("weapon_muzzle", { grip: "pistol" }).offset, [0, 0.05, 0.26]);
  assert.deepEqual(getAnchor("weapon_tip", { weaponAnchors: { weapon_tip: ["socket_hand_l", [0, 1, 0]] } }).offset, [0, 1, 0]);
  assert.equal(resolveAnchor("tile", { tile: 0 }).node, 0);
  assert.equal(resolveAnchor("hand_l"), null);
  assert.equal(getAnchor("no_existe"), null);
});

test("la levitación conserva posturas distintas y escala solo la altura visual", () => {
  const ids = ["flight_hover_arcane", "flight_jetpack_hover", "flight_telekinesis_suspended"];
  assert.deepEqual(ids.map(id => getAnimation(id).flightStyle), ["arcane", "tech", "telekinesis"]);
  const pose = ids.map(id => {
    const track = height => buildClipData(id, { visualHeight: height }).tracks.find(({ property }) => property === "position");
    assert.equal(track(0).values[1], 0);
    assert.equal(track(2).values[1], 2);
    return buildClipData(id).tracks.find(({ joint }) => joint === "chest").values;
  });
  assert.equal(new Set(pose.map(JSON.stringify)).size, 3);
  assert.equal(buildClipData("flight_liftoff").tracks[0].values[1], 0);
  assert.equal(buildClipData("flight_land").tracks[0].values.at(-2), 0);
  assert.throws(() => buildClipData(ids[0], { visualHeight: -0.2 }), /Altura visual/);
});

test("se pueden registrar nuevas anatomías con clips propios", () => {
  registerAnatomy("aberration", { intents: { hit: "aberration_hit" } });
  registerAnatomy("construct", { intents: { idle: "construct_idle" } });
  const track = { joint: "core", property: "position", times: [0, 1], values: [0, 0, 0, 0, 0.1, 0] };
  registerAnimation({ id: "aberration_hit", label: "Daño", anatomy: "aberration", category: "creature", duration: 1, tracks: [track] });
  registerAnimation({ id: "construct_idle", label: "Reposo", anatomy: "construct", category: "creature", duration: 1, baseClip: "idle" });
  assert.equal(resolveIntent("aberration", "hit"), "aberration_hit");
  assert.equal(resolveIntent("construct", "idle"), "construct_idle");
  assert.deepEqual(buildClipData("aberration_hit").tracks, [track]);
  assert.throws(() => registerAnatomy("humanoid"), /duplicada/);
  assert.throws(() => registerAnimation({ ...getAnimation("idle") }), /duplicada/);
  assert.throws(() => registerAnimation({ ...getAnimation("idle"), id: "invalid", releaseAt: 1.5 }), /no válida/);
});

test("Three reutiliza clips GLB y conserva la caché por altura y compilador", () => {
  class Track {
    constructor(name, times, values) {
      Object.assign(this, { name, times, values });
    }
  }
  class AnimationClip {
    constructor(name, duration, tracks) {
      Object.assign(this, { name, duration, tracks });
    }
  }
  const THREE = { AnimationClip, QuaternionKeyframeTrack: Track, VectorKeyframeTrack: Track };
  const existing = { name: "idle" };
  assert.equal(createThreeClip("idle", { THREE, existingClips: [existing] }), existing);
  assert.equal(createThreeClip("idle", { THREE }), null);
  assert.equal(createThreeClip("run"), null);
  const clip = createThreeClip("flight_hover_arcane", { THREE });
  assert.ok(clip.tracks.some(track => track.name === "root.position"));
  assert.ok(clip.tracks.some(track => track.name === "chest.quaternion"));
  assert.equal(createThreeClip("flight_hover_arcane", { THREE }), clip);
  assert.notEqual(createThreeClip("flight_hover_arcane", { THREE, visualHeight: 1 }), clip);
  assert.notEqual(createThreeClip("flight_hover_arcane", { THREE: { ...THREE } }), clip);
});
