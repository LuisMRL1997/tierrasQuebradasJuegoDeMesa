import { createCreatureAssembler } from "./assembler.mjs";
import { animations, builds, families, parts, patterns, species } from "./catalog.mjs";
import { creaturePresets } from "./presets.mjs";
import { sizeRange } from "./schema.mjs";
import { createViewerScene } from "./viewer-scene.mjs";

const appearanceFields = [
  ["species", "Especie", species], ["size", "Tamaño"], ["build", "Complexión", builds],
  ["coatColor", "Pelaje"], ["secondaryColor", "Color secundario"], ["pattern", "Patrón", patterns],
  ["eyeColor", "Ojos"], ["ears", "Orejas"], ["tail", "Cola"], ["antlers", "Cornamenta"],
  ["fangs", "Colmillos"], ["horns", "Cuernos"], ["accessory", "Accesorio"],
  ["elemental", "Efecto elemental"], ["elementalColor", "Color elemental"],
];

function populate(select, entries) {
  for (const [value, label] of entries) select.add(new Option(label, value));
}

function buildFields(container, changeAppearance) {
  return appearanceFields.map(([field, title, entries]) => {
    const label = document.createElement("label");
    label.textContent = title;
    const catalog = entries ?? parts[field];
    const control = document.createElement(catalog ? "select" : "input");
    control.id = field;
    if (catalog) {
      const options = Object.entries(catalog).map(([value, item]) => [
        value, field === "species" ? `${item.label} · ${families[item.family]}` : item.label ?? item,
      ]);
      if (parts[field]) options.unshift(["none", "Sin pieza"]);
      populate(control, options);
    } else if (field === "size") {
      control.type = "number";
      control.min = sizeRange.min;
      control.max = sizeRange.max;
      control.step = "any";
    } else {
      control.type = "color";
    }
    control.addEventListener("change", () => changeAppearance(field, field === "size" ? control.valueAsNumber : control.value));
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
  const viewport = byId("viewport");
  const creature = await createCreatureAssembler();
  const scene = createViewerScene(viewport, creature);
  let current;
  let draft;
  let selectedPreset = "";
  let version = 0;

  function inform(message, state = "ready") {
    status.textContent = message;
    status.dataset.state = state;
  }

  function restoreControls() {
    if (!current) return;
    for (const field of fields) field.value = current[field.id];
    preset.value = selectedPreset;
  }

  async function show(input, { presetId = "" } = {}) {
    const request = ++version;
    draft = input;
    inform("Preparando la criatura…", "loading");
    try {
      const result = await creature.apply(input);
      if (!result || request !== version) return;
      current = result.config;
      draft = current;
      selectedPreset = presetId;
      restoreControls();
      scene.fitModel(result.scale);
      byId("creature-name").textContent = current.name;
      byId("stats").textContent = `${result.bones} huesos · ${result.meshes} mallas`;
      editor.value = JSON.stringify(current, null, 2);
      inform("Criatura lista.");
    } catch (error) {
      if (request !== version) return;
      draft = current;
      restoreControls();
      inform(`${error.message}${current ? " Se conserva la vista anterior." : ""}`, "error");
    }
  }

  const exampleForSpecies = Object.fromEntries(Object.values(creaturePresets).filter(example => example.id !== "lobo_hielo")
    .map(example => [example.species, example]));
  const fields = buildFields(byId("fields"), (field, value) => {
    if (field === "species") {
      const example = exampleForSpecies[value];
      if (example) show(example, { presetId: example.id });
      else show({ id: value, species: value });
    } else {
      show({ ...draft, [field]: value });
    }
  });
  populate(preset, [["", "Ficha personalizada"], ...Object.entries(creaturePresets).map(([id, config]) => [id, config.name])]);
  populate(animation, Object.entries(animations));
  preset.addEventListener("change", () => {
    if (preset.value) show(creaturePresets[preset.value], { presetId: preset.value });
  });
  camera.addEventListener("change", () => scene.setCamera(camera.value));
  animation.addEventListener("change", () => scene.setClip(animation.value));
  showSkeleton.addEventListener("change", () => {
    creature.helper.visible = showSkeleton.checked;
  });

  function showPlayback() {
    play.textContent = scene.isPlaying() ? "Pausar" : "Reproducir";
    play.setAttribute("aria-pressed", String(scene.isPlaying()));
  }
  play.addEventListener("click", () => {
    scene.setPlaying(!scene.isPlaying());
    showPlayback();
  });
  viewport.addEventListener("creature-playback-finished", showPlayback);
  showPlayback();

  function applyJson(source) {
    let input;
    try {
      input = JSON.parse(source);
    } catch {
      inform(`El texto no es JSON válido.${current ? " Se conserva la vista anterior." : ""}`, "error");
      return;
    }
    show(input);
  }

  byId("apply").addEventListener("click", () => applyJson(editor.value));
  const file = byId("import-file");
  file.addEventListener("change", async () => {
    const selected = file.files[0];
    file.value = "";
    if (!selected) return;
    try {
      editor.value = await selected.text();
      applyJson(editor.value);
    } catch {
      inform("No se pudo leer el archivo. Se conserva la vista anterior.", "error");
    }
  });

  byId("copy").addEventListener("click", async () => {
    if (!current) return;
    const json = JSON.stringify(current, null, 2);
    try {
      await navigator.clipboard.writeText(json);
      inform("Ficha JSON copiada.");
    } catch {
      editor.value = json;
      editor.focus();
      editor.select();
      inform("No se pudo copiar automáticamente. El texto está seleccionado para copiarlo.", "error");
    }
  });

  byId("export").addEventListener("click", () => {
    if (!current) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(current, null, 2) + "\n"], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${current.id}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  await show(creaturePresets.lobo_gris, { presetId: "lobo_gris" });
  for (const id of ["preset", "appearance", "camera", "animation", "play", "skeleton", "config-json", "apply", "copy", "export", "import-file"]) {
    byId(id).disabled = false;
  }
}
