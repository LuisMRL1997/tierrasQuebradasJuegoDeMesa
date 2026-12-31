import assert from "node:assert/strict";
import test from "node:test";

import { getAnimation, registerAnimation } from "../../js/animations3d/catalog.mjs";
import { AnimationPlaybackController, fromPlaybackEvents } from "../../js/animations3d/playback-controller.mjs";
import { CombatPlayback } from "../../js/combat/playback.mjs";

function makeDriver() {
  return {
    time: 0, log: [],
    start({ id }, { crossFade, loop }) {
      this.log.push(["start", id, crossFade, loop]);
      return id;
    },
    update(delta) {
      this.time += delta;
    },
    finish(handle) {
      if (handle) this.log.push(["finish", handle]);
    },
  };
}

test("el reloj visual sincroniza lanzamiento, velocidad, pausa y final de la acción", () => {
  const driver = makeDriver();
  const clock = { getDelta: () => 0.05 };
  const player = new AnimationPlaybackController({ driver, clock });
  const times = [];
  const vfx = [];
  const completions = [];
  const id = "ranged_bow_shoot";
  const { releaseAt, duration } = getAnimation(id);
  player.play(id, {
    speed: 0.5, crossFade: 0.21,
    onRelease: cue => times.push([driver.time, cue]),
    vfx: cue => vfx.push(cue),
    onComplete: state => completions.push(state),
  });
  assert.deepEqual(driver.log, [["start", id, 0.21, false]]);
  player.update();
  assert.equal(driver.time, 0.05);
  player.pause();
  player.update(10);
  assert.equal(driver.time, 0.05);
  player.resume();
  player.setSpeed(2);
  player.update(releaseAt * duration - 0.03);
  assert.equal(times.length, 0);
  player.update(0.1);
  assert.equal(times.length, 1);
  const [[releaseTime, cue]] = times;
  assert.ok(Math.abs(releaseTime - releaseAt * duration / 0.5) < 1e-9);
  assert.equal(cue.at, releaseAt);
  assert.equal(cue.type, "release");
  assert.equal(cue.anchor.socket, "socket_hand_l");
  assert.ok(cue.anchors.some(anchor => anchor.type === "tile"));
  assert.deepEqual(vfx, [cue]);
  player.update(2);
  assert.deepEqual(completions, [{ animationId: id, skipped: false }]);
  assert.equal(times.length, 1);
  assert.equal(player.isPlaying, false);
});

test("los cues propagan el modelo del arma hasta el origen de lanzamiento", () => {
  const player = new AnimationPlaybackController();
  const cues = [];
  player.play("ranged_rifle_shoot", { weapon: "carabina_resortes", vfx: cue => cues.push(cue) });
  player.update(3);
  assert.deepEqual(cues.find(cue => cue.type === "release").anchor.offset, [0, 0.077, 0.56]);
});

test("los cues se emiten una sola vez inclusive en clips repetidos y en fronteras 0 y 1", () => {
  const id = "prueba_cues";
  registerAnimation({ id, label: "Prueba", anatomy: "humanoid", category: "magic", duration: 1,
    releaseAt: 0, impactAt: 1, loop: true, vfxAnchors: ["hand_r", "target"] });
  const player = new AnimationPlaybackController();
  const cues = [];
  player.play(id, { vfx: cue => cues.push([cue.type, cue.at, cue.anchor.type]) });
  assert.deepEqual(cues, [["release", 0, "socket"]]);
  player.update(0.99);
  assert.equal(cues.length, 1);
  player.update(0.01);
  player.update(10);
  assert.deepEqual(cues, [["release", 0, "socket"], ["impact", 1, "target"]]);
  assert.equal(player.isPlaying, true);
  player.skip();
  assert.equal(player.isPlaying, false);
});

test("una secuencia conserva el orden y continúa después del miembro paralelo más lento", () => {
  const left = makeDriver();
  const right = makeDriver();
  const player = new AnimationPlaybackController({ driver: left });
  const completions = [];
  const step = (animationId, settings = {}) => ({
    animationId, onComplete: ({ animationId: id }) => completions.push(id), ...settings,
  });
  player.playSequence([
    step("walk"),
    { parallel: [step("melee_unarmed_jab"), step("dragon_roar", { driver: right })] },
    step("combat_idle", { loop: true, cycles: 2 }),
  ]);
  player.update(0.8);
  assert.deepEqual(completions, []);
  player.update(0.75);
  assert.deepEqual(completions, ["walk", "melee_unarmed_jab"]);
  assert.deepEqual(right.log, [["start", "dragon_roar", 0.15, false]]);
  assert.ok(Math.abs(right.time - (1.55 - getAnimation("walk").duration)) < 1e-9);
  player.update(10);
  assert.deepEqual(completions, ["walk", "melee_unarmed_jab", "dragon_roar", "combat_idle"]);
  assert.deepEqual(left.log.at(-2), ["start", "combat_idle", 0.15, true]);
  assert.equal(player.isPlaying, false);
});

test("una reacción paralela empieza en la misma frontera que el impacto", () => {
  const driver = makeDriver();
  const reactions = [];
  const player = new AnimationPlaybackController();
  const attack = getAnimation("melee_unarmed_jab");
  const delay = attack.duration * attack.impactAt;
  player.playSequence([{ parallel: [
    { animationId: attack.id, onImpact: () => reactions.push(driver.log.length) },
    { animationId: "quadruped_hit", delay, driver },
  ] }]);
  player.update(delay - 0.01);
  assert.deepEqual(driver.log, []);
  player.update(0.01);
  assert.deepEqual(reactions, [0]);
  assert.deepEqual(driver.log, [["start", "quadruped_hit", 0.15, false]]);
  assert.equal(driver.time, 0);
  player.update(1);
  assert.equal(player.isPlaying, false);
  assert.throws(() => player.play("idle", { delay: -1 }), /Retraso de animación/);
});

test("el desplazamiento visual interpola sin alterar posiciones y omitir aplica el destino sin efectos", () => {
  const path = [];
  const completed = [];
  const driver = makeDriver();
  const player = new AnimationPlaybackController({ driver, onDisplacement: point => path.push(point) });
  const fromPos = Object.freeze({ x: 1, y: 3 });
  const toPos = Object.freeze({ x: 5, y: 7 });
  const onComplete = state => completed.push(state);
  player.playSequence([
    { animationId: "walk", fromPos, toPos, onComplete },
    { animationId: "ranged_pistol_shoot", onRelease: () => assert.fail("No hay efectos al omitir"), onComplete },
  ]);
  player.update(getAnimation("walk").duration / 2);
  assert.deepEqual(path, [{ x: 1, y: 3 }, { x: 3, y: 5 }]);
  player.skip();
  assert.deepEqual(path.at(-1), toPos);
  assert.notEqual(path.at(-1), toPos);
  assert.deepEqual(completed, [
    { animationId: "walk", skipped: true }, { animationId: "ranged_pistol_shoot", skipped: true },
  ]);
  assert.deepEqual(driver.log, [["start", "walk", 0.15, false], ["finish", "walk"]]);
  player.skip();
  assert.equal(completed.length, 2);
});

test("acepta secuencias vacías y no reemplaza la acción actual si falla la validación", () => {
  const player = new AnimationPlaybackController();
  player.playSequence([{ parallel: [] }]);
  assert.equal(player.isPlaying, false);
  player.play("idle");
  assert.throws(() => player.playSequence(["walk", "sin_clip"]), /Animación desconocida/);
  assert.throws(() => player.play("run", { fromPos: [0, 0], toPos: [0] }), /Desplazamiento visual/);
  assert.throws(() => player.play("flight_land", { visualHeight: -1 }), /Altura visual/);
  assert.throws(() => player.setSpeed(0), /Velocidad/);
  assert.throws(() => player.update(-1), /Tiempo de animación/);
  assert.equal(player.isPlaying, true);
});

test("el adaptador lee eventos reales del registrador y solo interpola casillas confirmadas", () => {
  const combat = new CombatPlayback();
  const actor = { id: "player", name: "Héroe", hp: 8, x: 0, y: 1 };
  const enemy = { id: "enemy", name: "Lobo", hp: 3, x: 3, y: 1 };
  const state = { round: 1, party: [actor], enemies: [enemy], fam: [] };
  combat.begin(state, actor, "Avanzar");
  actor.x = 2;
  combat.checkpoint(state);
  combat.actor(state, actor, "Atacar");
  enemy.hp = 0;
  combat.impact(state, enemy, 3, actor);
  const events = Object.freeze(combat.finish(state).map(Object.freeze));
  const before = JSON.stringify(events);
  const steps = fromPlaybackEvents(events, (event, { intent }) => {
    if (intent === "move") return "walk";
    if (intent === "death") return { parallel: ["quadruped_death"] };
    if (event.action === "Atacar") {
      event.action = "Mutación de la copia";
      return "melee_1h_thrust";
    }
  });
  assert.deepEqual(steps, [
    { animationId: "walk", fromPos: { x: 0, y: 1 }, toPos: { x: 2, y: 1 } },
    { animationId: "melee_1h_thrust" },
    { parallel: ["quadruped_death"] },
  ]);
  assert.equal(JSON.stringify(events), before);
  assert.deepEqual(fromPlaybackEvents([], () => assert.fail()), []);
  assert.deepEqual(fromPlaybackEvents(events, () => null), []);
});

test("el driver del mixer reutiliza GLB, transiciona y mantiene la pose final", () => {
  function action(clip) {
    return {
      fade: null, stopped: false, paused: false,
      reset() { this.paused = false; },
      setEffectiveTimeScale(scale) { this.scale = scale; },
      setEffectiveWeight() {},
      setLoop(mode) { this.mode = mode; },
      play() {},
      crossFadeTo(next, duration) { this.fade = { next, duration }; },
      stop() { this.stopped = true; },
      getClip() { return clip; },
    };
  }
  const existingClips = [{ name: "idle", duration: 3.6 }, { name: "walk", duration: 1.04 }];
  const [idle, walk] = existingClips.map(action);
  const updates = [];
  const mixer = {
    clipAction(clip) { return clip === existingClips[0] ? idle : walk; },
    update(delta) { updates.push(delta); },
  };
  const THREE = { LoopRepeat: 2201, LoopOnce: 2200 };
  const player = new AnimationPlaybackController({ mixer, THREE, existingClips });
  player.play("idle");
  assert.equal(idle.mode, THREE.LoopRepeat);
  player.play("walk", { loop: false, crossFade: 0.2, speed: 2 });
  assert.deepEqual(idle.fade, { next: walk, duration: 0.2 });
  player.update(0.1);
  assert.equal(idle.stopped, false);
  player.update(0.1);
  assert.equal(idle.stopped, true);
  assert.equal(walk.mode, THREE.LoopOnce);
  assert.equal(walk.scale, 2);
  player.skip();
  assert.equal(walk.time, 1.04);
  assert.equal(walk.paused, true);
  assert.equal(updates.at(-1), 0);
});
