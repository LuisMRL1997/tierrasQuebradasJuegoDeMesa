import { armorSets, offhands, weapons } from "../characters3d/equipment-catalog.mjs";
import { characterPresets } from "../characters3d/presets.mjs";
import { families } from "../creatures3d/catalog.mjs";
import { creaturePresets } from "../creatures3d/presets.mjs";
import { bases } from "../monsters3d/catalog.mjs";
import { monsterPresets } from "../monsters3d/presets.mjs";
import { monsterAnatomy } from "../monsters3d/schema.mjs";
import { listAnimations } from "./catalog.mjs";
import { labDemos } from "./lab-demos.mjs";
import { createLabScene } from "./lab-scene.mjs";

const categories = {
  movement: "Movimiento", melee: "Cuerpo a cuerpo", ranged: "A distancia",
  magic: "Magia", flight: "Vuelo y levitación", creature: "Criaturas",
};
const specialGrips = {
  arco_compuesto: "bow", pistola: "pistol", carabina_resortes: "rifle",
  baston_conductor: "staff", foco_canalizacion: "focus", amplificador_campo: "focus",
};
const cueLabels = { play: "inicio", complete: "fin" };

function fill(select, entries, preferred = select.value) {
  select.replaceChildren(...entries.map(([value, text]) => new Option(text, value)));
  if (entries.some(([value]) => value === preferred)) select.value = preferred;
}

const labels = catalog => Object.entries(catalog).map(([id, item]) => [id, item.label]);
const names = presets => Object.entries(presets).map(([id, item]) => [id, item.name]);
const bestiary = { ...creaturePresets, ...monsterPresets };
const anatomyOf = preset => monsterAnatomy({ base: "creature", creature: bestiary[preset], ...bestiary[preset] });

export async function startLab() {
  const get = id => document.getElementById(id);
  const status = get("status");
  const cueLog = get("cue-log");
  const mode = get("mode");
  const preset = get("humanoid-preset");
  const weapon = get("weapon");
  const offhand = get("offhand");
  const armor = get("armor");
  const creature = get("creature");
  const category = get("category");
  const animation = get("animation");
  const demoSelect = get("demo");
  const play = get("play");
  const replay = get("replay");
  const skip = get("skip");
  const speed = get("speed");
  const camera = get("camera");
  const fieldsets = [...document.querySelectorAll(".lab-controls fieldset")];
  let lastRun;
  let busy = true;
  let playing = false;
  let offhandSuppressed = false;
  let scene;

  function log(event) {
    const item = document.createElement("li");
    const anchor = event.anchor;
    item.dataset.cue = event.type;
    item.textContent = [cueLabels[event.type] ?? event.type, event.animationId,
      anchor && (anchor.socket && anchor.socket !== anchor.name ? `${anchor.name} → ${anchor.socket}` : anchor.name)]
      .filter(Boolean).join(" · ");
    cueLog.prepend(item);
    if (cueLog.childElementCount > 32) cueLog.lastElementChild.remove();
  }

  function setStatus(text, state = "ready") {
    status.dataset.state = state;
    status.textContent = text;
  }

  const isLastClip = () => lastRun?.id === animation.value && lastRun.onCreature === (category.value === "creature");

  function controls() {
    if (!scene) return;
    const matches = lastRun?.type === "demo" || isLastClip();
    const resumable = scene.hasPlayback();
    const label = matches && resumable ? playing ? "Pausar" : "Reanudar" : "Reproducir";
    if (play.textContent !== label) play.textContent = label;
    play.disabled = !animation.value;
    replay.disabled = !lastRun;
    skip.disabled = !resumable;
    const playback = playing ? "playing" : resumable ? "paused" : "idle";
    if (status.dataset.playback !== playback) status.dataset.playback = playback;
  }

  function syncAnimations() {
    const anatomy = category.value === "creature" ? anatomyOf(creature.value) : "humanoid";
    // Los monstruos humanoides no tienen clips propios de criatura: usan toda la biblioteca humanoide.
    const everything = anatomy === "humanoid" && category.value === "creature";
    fill(animation, listAnimations({ ...(!everything && { category: category.value }), anatomy, headCount: creaturePresets[creature.value]?.headCount })
      .map(({ id, label }) => [id, `${label} · ${id}`]));
    controls();
  }

  function syncMode() {
    get("stage-mode").textContent = mode.selectedOptions[0].textContent;
    get("humanoid-controls").hidden = mode.value === "creature";
    get("creature-control").hidden = mode.value === "humanoid";
    fill(category, Object.entries(categories).filter(([id]) =>
      mode.value === "demo" || (mode.value === "creature") === (id === "creature")));
    syncAnimations();
  }

  function selectPreset(id) {
    const config = characterPresets[id];
    preset.value = id;
    weapon.value = config.weapon;
    offhand.value = config.offhand;
    armor.value = Object.keys(armorSets).find(tier => armorSets[tier].armorChest === config.armorChest) ?? "none";
  }

  async function applyHero() {
    const { id, label, ...kit } = armorSets[armor.value];
    const result = await scene.applyCharacter({
      ...characterPresets[preset.value], ...kit, weapon: weapon.value, offhand: offhand.value,
    });
    offhandSuppressed = result.offhandSuppressed;
  }

  function settings() {
    return {
      crossFade: Number(get("transition").value), visualHeight: Number(get("visual-height").value),
      weapon: weapon.value, grip: specialGrips[weapon.value] ?? weapons[weapon.value]?.grip,
    };
  }

  async function change(action, message = "Escenario listo.") {
    if (busy) return;
    busy = true;
    fieldsets.forEach(fieldset => { fieldset.disabled = true; });
    setStatus("Preparando el escenario…", "loading");
    try {
      await action();
      setStatus(offhandSuppressed && mode.value !== "creature"
        ? `${message} El arma oculta el equipo auxiliar.` : message);
    } catch (error) {
      setStatus(`No se pudo preparar el escenario. ${error.message}`, "error");
    } finally {
      busy = false;
      fieldsets.forEach(fieldset => { fieldset.disabled = false; });
      controls();
    }
  }

  function clearPlayback() {
    scene.reset();
    cueLog.replaceChildren();
    lastRun = null;
  }

  function playClip(id, fromDemo = false, onCreature = category.value === "creature") {
    if (fromDemo) {
      scene.reset();
      scene.layout(mode.value);
    }
    lastRun = { id, type: "clip", onCreature };
    cueLog.replaceChildren();
    scene.play(id, { ...settings(), onCreature: lastRun.onCreature });
    playing = true;
    controls();
  }

  function playDemo(id, previousWeapon = weapon.value) {
    const demo = labDemos[id];
    return change(async () => {
      clearPlayback();
      mode.value = "demo";
      selectPreset(demo.preset);
      armor.value = demo.armor;
      weapon.value = id === "ranged" && previousWeapon === "pistola" ? "pistola" : demo.weapon;
      offhand.value = demo.offhand;
      if (demo.creature) creature.value = demo.creature;
      camera.value = "duel";
      scene.setCamera(camera.value);
      await Promise.all([applyHero(), demo.creature && scene.applyCreature(bestiary[creature.value])]);
      syncMode();
      await scene.playDemo(demo, settings(), characterPresets.exploradora_alba);
      lastRun = { id, type: "demo", weapon: weapon.value };
      playing = true;
    }, `Secuencia: ${demo.label}.`);
  }

  fill(preset, names(characterPresets));
  fill(weapon, [["none", "Sin arma"], ...labels(weapons)]);
  fill(offhand, [["none", "Sin equipo auxiliar"], ...labels(offhands)]);
  fill(armor, labels(armorSets));
  fill(creature, names(bestiary).map(([id, name]) => [id, `${name} · ${families[anatomyOf(id)] ?? bases[anatomyOf(id)]}`]));
  fill(demoSelect, labels(labDemos));
  selectPreset("operador_asalto");
  creature.value = "lobo_gris";
  syncMode();

  scene = await createLabScene(get("viewport"), {
    onEvent: log,
    onFrame(value) {
      if (playing === value) return;
      playing = value;
      controls();
    },
  });
  await Promise.all([applyHero(), scene.applyCreature(bestiary[creature.value])]);
  scene.layout(mode.value);
  busy = false;
  fieldsets.forEach(fieldset => { fieldset.disabled = false; });
  controls();
  setStatus("Escenario listo.");

  mode.addEventListener("change", () => {
    clearPlayback();
    scene.layout(mode.value);
    syncMode();
    setStatus("Escenario listo.");
  });
  preset.addEventListener("change", () => {
    selectPreset(preset.value);
    change(applyHero);
  });
  for (const select of [weapon, offhand, armor]) select.addEventListener("change", () => change(applyHero));
  creature.addEventListener("change", () => change(async () => {
    clearPlayback();
    await scene.applyCreature(bestiary[creature.value]);
    scene.layout(mode.value);
    syncAnimations();
  }));
  category.addEventListener("change", syncAnimations);
  animation.addEventListener("change", controls);
  camera.addEventListener("change", () => scene.setCamera(camera.value));
  get("show-skeleton").addEventListener("change", event => scene.setSkeleton(event.target.checked));
  get("show-anchors").addEventListener("change", event => scene.setAnchors(event.target.checked));
  for (const [id, unit] of [["transition", " s"], ["speed", "×"], ["visual-height", " m"]]) {
    get(id).addEventListener("input", event => {
      const value = Number(event.target.value);
      get(`${id}-value`).textContent = `${value.toFixed(2)}${unit}`;
      if (event.target === speed) scene.setSpeed(value);
    });
  }
  play.addEventListener("click", () => {
    if ((lastRun?.type === "demo" || isLastClip()) && scene.setPlaying(!playing)) {
      playing = !playing;
      controls();
    } else {
      playClip(animation.value, lastRun?.type === "demo");
    }
  });
  skip.addEventListener("click", () => {
    scene.skip();
    playing = false;
    controls();
  });
  replay.addEventListener("click", () => {
    if (lastRun?.type === "demo") playDemo(lastRun.id, lastRun.weapon);
    else if (lastRun) playClip(lastRun.id, false, lastRun.onCreature);
  });
  get("run-demo").addEventListener("click", () => playDemo(demoSelect.value));
}
