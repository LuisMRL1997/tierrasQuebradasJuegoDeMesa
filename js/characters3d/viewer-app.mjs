import { createCharacterAssembler } from "./assembler.mjs";
import { builds, components, skeletonFamilies } from "./catalog.mjs";
import { characterPresets } from "./presets.mjs";
import { createViewerScene } from "./viewer-scene.mjs";

const appearanceFields = [
  ["body", "Cuerpo"], ["build", "Complexión"],
  ["skinColor", "Piel"], ["eyeColor", "Ojos"],
  ["hair", "Peinado"], ["hairColor", "Cabello y barba"],
  ["beard", "Barba"],
  ["shirt", "Prenda superior"], ["shirtColor", "Color de prenda superior"],
  ["pants", "Pantalones"], ["pantsColor", "Color de pantalones"],
  ["boots", "Calzado"], ["bootsColor", "Color de calzado"],
  ["gloves", "Guantes"], ["glovesColor", "Color de guantes"],
  ["belt", "Cinturón"], ["beltColor", "Color de cinturón"],
  ["cape", "Capa"], ["capeColor", "Color de capa"],
];

function populate(select, entries) {
  for (const [value, label] of entries) select.add(new Option(label, value));
}

function buildFields(container, changeAppearance) {
  return appearanceFields.map(([field, title]) => {
    const label = document.createElement("label");
    label.textContent = title;
    const color = field.endsWith("Color");
    const control = document.createElement(color ? "input" : "select");
    control.id = field;
    if (color) {
      control.type = "color";
    } else {
      const entries = Object.entries(field === "build" ? builds : components[field])
        .map(([value, item]) => [value, item.label]);
      if (components[field] && field !== "body") entries.unshift(["none", "Sin pieza"]);
      populate(control, entries);
    }
    control.addEventListener("change", () => changeAppearance(field, control.value));
    label.append(control);
    container.append(label);
    return control;
  });
}

export async function startViewer() {
  const byId = id => document.getElementById(id);
  const status = byId("status");
  const preset = byId("preset");
  const editor = byId("config-json");
  const camera = byId("camera");
  const animation = byId("animation");
  const play = byId("play");
  const showSkeleton = byId("skeleton");

  function inform(message, state = "ready") {
    status.textContent = message;
    status.dataset.state = state;
  }

  camera.disabled = true;
  const character = await createCharacterAssembler();
  const scene = createViewerScene(byId("viewport"), character);
  let current;
  let draft;
  let version = 0;

  async function show(input, { keepEditor = false, presetId = "" } = {}) {
    const request = ++version;
    draft = input;
    inform("Preparando el personaje…", "loading");
    try {
      const result = await character.apply(input);
      if (!result || request !== version) return;
      current = result.config;
      draft = current;
      for (const field of fields) field.value = current[field.id];
      byId("character-name").textContent = current.name;
      byId("stats").textContent = `${result.bones} huesos · ${result.meshes}/${result.totalMeshes} mallas visibles`;
      editor.value = JSON.stringify(current, null, 2);
      preset.value = presetId;
      inform("Personaje listo.");
    } catch (error) {
      if (request !== version) return;
      draft = current;
      if (current) {
        for (const field of fields) field.value = current[field.id];
        if (!keepEditor) editor.value = JSON.stringify(current, null, 2);
      }
      inform(`${error.message}${current ? " Se conserva la vista anterior." : ""}`, "error");
    }
  }

  const fields = buildFields(byId("fields"), (field, value) => show({ ...draft, [field]: value }));
  populate(preset, [["", "Ficha personalizada"], ...Object.entries(characterPresets).map(([id, config]) => [id, config.name])]);
  populate(animation, Object.entries(skeletonFamilies.humanoid.animations));
  preset.addEventListener("change", () => {
    if (preset.value) show(characterPresets[preset.value], { presetId: preset.value });
  });
  camera.addEventListener("change", () => scene.setCamera(camera.value));
  animation.addEventListener("change", () => scene.setClip(animation.value));
  showSkeleton.addEventListener("change", () => {
    character.helper.visible = showSkeleton.checked;
  });

  function showPlayback() {
    play.textContent = scene.isPlaying() ? "Pausar" : "Reproducir";
  }
  play.addEventListener("click", () => {
    scene.setPlaying(!scene.isPlaying());
    showPlayback();
  });
  showPlayback();

  byId("apply").addEventListener("click", () => {
    let input;
    try {
      input = JSON.parse(editor.value);
    } catch {
      inform(`El texto no es JSON válido.${current ? " Se conserva la vista anterior." : ""}`, "error");
      return;
    }
    show(input, { keepEditor: true });
  });
  byId("copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(editor.value);
      inform("Ficha JSON copiada.");
    } catch {
      editor.focus();
      editor.select();
      inform("No se pudo copiar automáticamente. El texto está seleccionado para copiarlo.", "error");
    }
  });

  await show(characterPresets.herrero_cazal, { presetId: "herrero_cazal" });
  for (const id of ["preset", "appearance", "camera", "animation", "play", "skeleton", "config-json", "apply", "copy"]) {
    byId(id).disabled = false;
  }
}
