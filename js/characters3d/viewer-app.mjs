import { createCharacterAssembler } from "./assembler.mjs";
import { builds, components, skeletonFamilies } from "./catalog.mjs";
import { armorSets, armorSlots, materialFinishes, offhands, weapons } from "./equipment-catalog.mjs";
import { characterPresets } from "./presets.mjs";
import { createViewerScene } from "./viewer-scene.mjs";

const appearanceFields = [
  ["body", "Cuerpo"], ["build", "Complexión"],
  ["skinColor", "Piel"], ["eyeColor", "Ojos"],
  ["hair", "Peinado"], ["hairColor", "Color de cabello"],
  ["beard", "Barba"], ["beardColor", "Color de barba"],
  ["shirt", "Prenda superior"], ["shirtColor", "Color de prenda superior"],
  ["pants", "Pantalones"], ["pantsColor", "Color de pantalones"],
  ["boots", "Calzado"], ["bootsColor", "Color de calzado"],
  ["gloves", "Guantes"], ["glovesColor", "Color de guantes"],
  ["belt", "Cinturón"], ["beltColor", "Color de cinturón"],
  ["cape", "Capa"], ["capeColor", "Color de capa"],
];

const weaponFields = [
  ["weapon", "Arma principal", weapons],
  ["weaponFinish", "Acabado del arma", materialFinishes],
  ["weaponPrimaryColor", "Color del arma"],
  ["weaponAccentColor", "Acento del arma"],
];
const offhandFields = [
  ["offhand", "Equipo auxiliar", offhands],
  ["offhandFinish", "Acabado auxiliar", materialFinishes],
  ["offhandPrimaryColor", "Color auxiliar"],
  ["offhandAccentColor", "Acento auxiliar"],
];
const armorFields = [
  ["armorHead", "Cabeza"], ["armorShoulders", "Hombreras"], ["armorChest", "Pecho"],
  ["armorBack", "Espalda"], ["armorBracers", "Brazales"], ["armorGloves", "Guanteletes"],
  ["armorBelt", "Cinturón"], ["armorLegs", "Piernas"], ["armorBoots", "Botas"],
  ["armorAccessory", "Accesorio"],
].map(([field, label]) => [field, label, armorSlots[field]]);
armorFields.push(
  ["armorPrimaryColor", "Color de armadura"],
  ["armorSecondaryColor", "Color secundario"],
  ["armorAccentColor", "Acento de armadura"],
  ["armorFinish", "Acabado de armadura", materialFinishes],
);

const armorSetEntries = Object.values(armorSets).map(({ id, label, ...patch }) => ({ id, label, patch }));

function populate(select, entries) {
  for (const [value, label] of entries) select.add(new Option(label, value));
}

function buildFields(container, definitions, changeAppearance) {
  return definitions.map(([field, title, catalog = field === "build" ? builds : components[field]]) => {
    const label = document.createElement("label");
    label.textContent = title;
    const color = field.endsWith("Color");
    const control = document.createElement(color ? "input" : "select");
    control.id = field;
    if (color) {
      control.type = "color";
    } else {
      const entries = Object.entries(catalog).map(([value, item]) => [value, item.label]);
      if (catalog !== builds && catalog !== materialFinishes && field !== "body") entries.unshift(["none", "Sin pieza"]);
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
  const modelVariant = byId("model-variant");
  const animation = byId("animation");
  const play = byId("play");
  const showSkeleton = byId("skeleton");
  const armorSet = byId("armor-set");
  const offhandNote = byId("offhand-note");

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

  function syncFields() {
    for (const field of fields) field.value = current[field.id];
    const unequipped = Object.keys(armorSlots).every(slot => current[slot] === "none");
    armorSet.value = unequipped ? "none" : armorSetEntries.find(({ patch }) =>
      Object.entries(patch).every(([field, value]) => current[field] === value))?.id ?? "";
  }

  async function show(input, { keepEditor = false, presetId = "", variant } = {}) {
    const request = ++version;
    draft = input;
    if (variant === undefined) modelVariant.disabled = true;
    inform("Preparando el personaje…", "loading");
    try {
      const result = variant === undefined ? await character.apply(input) : await character.setVariant(variant);
      if (!result || request !== version) return;
      current = result.config;
      draft = current;
      syncFields();
      modelVariant.value = character.getVariant();
      offhandNote.hidden = !result.offhandSuppressed;
      byId("character-name").textContent = current.name;
      byId("stats").textContent = `${result.bones} huesos · ${result.meshes}/${result.totalMeshes} mallas visibles`;
      if (variant === undefined) editor.value = JSON.stringify(current, null, 2);
      preset.value = presetId;
      inform("Personaje listo.");
    } catch (error) {
      if (request !== version) return;
      draft = current;
      modelVariant.value = character.getVariant();
      if (current) {
        syncFields();
        if (!keepEditor) editor.value = JSON.stringify(current, null, 2);
      }
      inform(`${error.message}${current ? " Se conserva la vista anterior." : ""}`, "error");
    } finally {
      if (request === version) modelVariant.disabled = false;
    }
  }

  const changeField = (field, value) => show({ ...draft, [field]: value });
  const fields = [
    ...buildFields(byId("fields"), appearanceFields, changeField),
    ...buildFields(byId("weapon-fields"), weaponFields, changeField),
    ...buildFields(byId("offhand-fields"), offhandFields, changeField),
    ...buildFields(byId("armor-fields"), armorFields, changeField),
  ];
  populate(armorSet, [["", "Conjunto personalizado"], ...armorSetEntries.map(({ id, label }) => [id, label])]);
  armorSet.addEventListener("change", () => {
    const selected = armorSetEntries.find(({ id }) => id === armorSet.value);
    if (selected) show({ ...draft, ...selected.patch });
  });
  populate(preset, [["", "Ficha personalizada"], ...Object.entries(characterPresets).map(([id, config]) => [id, config.name])]);
  populate(animation, Object.entries(skeletonFamilies.humanoid.animations));
  preset.addEventListener("change", () => {
    if (preset.value) show(characterPresets[preset.value], { presetId: preset.value });
  });
  camera.addEventListener("change", () => scene.setCamera(camera.value));
  modelVariant.addEventListener("change", () => {
    show(draft, { variant: modelVariant.value, presetId: preset.value, keepEditor: true });
  });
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

  function applyJson(text) {
    let input;
    try {
      input = JSON.parse(text);
    } catch {
      inform(`El texto no es JSON válido.${current ? " Se conserva la vista anterior." : ""}`, "error");
      return;
    }
    show(input, { keepEditor: true });
  }

  byId("apply").addEventListener("click", () => applyJson(editor.value));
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

  byId("export-json").addEventListener("click", () => {
    if (!current) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(current, null, 2) + "\n"], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${current.id}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  const fileInput = byId("import-json");
  byId("import-json-button").addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    fileInput.value = "";
    if (!file) return;
    const request = version;
    let content;
    try {
      content = await file.text();
    } catch {
      if (request === version) inform("No se pudo leer el archivo. Se conserva la vista anterior.", "error");
      return;
    }
    if (request !== version) return;
    editor.value = content;
    applyJson(content);
  });

  await show(characterPresets.herrero_cazal, { presetId: "herrero_cazal" });
  for (const id of [
    "preset", "appearance", "equipment", "camera", "model-variant", "animation", "play", "skeleton",
    "config-json", "apply", "copy", "export-json", "import-json", "import-json-button",
  ]) {
    byId(id).disabled = false;
  }
}
