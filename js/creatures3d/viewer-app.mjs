import { getAnimation } from "../animations3d/catalog.mjs";
import { createBestiaryAssembler } from "../monsters3d/bestiary-assembler.mjs";
import { groups } from "../monsters3d/catalog.mjs";
import { createPresetStore } from "../monsters3d/preset-store.mjs";
import { monsterPresets } from "../monsters3d/presets.mjs";
import { renderMonsterControls } from "../monsters3d/viewer-controls.mjs";
import { builds, families, partAsset, parts, patterns, rigCatalog, species } from "./catalog.mjs";
import { creaturePresets } from "./presets.mjs";
import { sizeRange } from "./schema.mjs";
import { createViewerScene } from "./viewer-scene.mjs";

const appearanceFields = [
  ["species", "Especie", species], ["headCount", "Cabezas"], ["size", "Tamaño"], ["build", "Complexión", builds],
  ["coatColor", "Color principal"], ["secondaryColor", "Color secundario"], ["pattern", "Patrón", patterns],
  ["eyeColor", "Ojos"], ["ears", "Orejas"], ["tail", "Cola"], ["antlers", "Cornamenta"],
  ["fangs", "Colmillos"], ["horns", "Cuernos"], ["accessory", "Accesorio"],
  ["crest", "Cresta o melena"], ["beak", "Pico"], ["claws", "Garras"], ["plates", "Placas"], ["spines", "Espinas"],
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
    if (entries && field !== "species") {
      populate(control, Object.entries(entries).map(([value, item]) => [value, item.label ?? item]));
    } else if (field === "size" || field === "headCount") {
      const { min, max } = field === "size" ? sizeRange : { min: 1, max: 5 };
      control.type = "number";
      control.min = min;
      control.max = max;
      control.step = field === "size" ? "any" : "1";
    } else if (!catalog) {
      control.type = "color";
    }
    control.addEventListener("change", () => changeAppearance(field, control.type === "number" ? control.valueAsNumber : control.value));
    label.append(control);
    container.append(label);
    return control;
  });
}

export async function startViewer() {
  const byId = id => document.getElementById(id);
  const status = byId("status");
  const preset = byId("preset");
  const familySelect = byId("family");
  const editor = byId("config-json");
  const camera = byId("camera");
  const animation = byId("animation");
  const play = byId("play");
  const showSkeleton = byId("skeleton");
  const viewport = byId("viewport");
  const creature = await createBestiaryAssembler();
  // El acceso se difiere: con el almacenamiento bloqueado, leer window.localStorage ya lanza.
  const store = createPresetStore({
    getItem: key => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
  });
  const monster = byId("monster");
  const saved = byId("saved");
  const scene = createViewerScene(viewport, creature);
  let current;
  let syncedJson = editor.value;
  let draft;
  let selectedPreset = "";
  let version = 0;
  let renderedFamily;
  let renderedHeadCount;
  let renderedMonster;

  function inform(message, state = "ready") {
    status.textContent = message;
    status.dataset.state = state;
  }

  function restoreControls() {
    if (!current) return;
    const isMonster = Object.hasOwn(current, "base");
    byId("appearance").hidden = isMonster;
    byId("monster-fields").hidden = !isMonster;
    monster.value = isMonster && Object.hasOwn(monsterPresets, current.id) ? current.id : "";
    preset.value = selectedPreset;
    if (isMonster) {
      renderMonsterControls(byId("monster-fields"), current, show);
      return;
    }
    const family = species[current.species].family;
    familySelect.value = family;
    for (const field of fields) {
      if (field.id === "species") {
        field.replaceChildren();
        populate(field, Object.values(species).filter(item => item.family === family).map(item => [item.id, item.label]));
      } else if (parts[field.id]) {
        const available = Object.values(parts[field.id]).filter(part => partAsset(part, family));
        field.parentElement.hidden = !available.length;
        field.replaceChildren();
        populate(field, [["none", "Sin pieza"], ...available.map(part => [part.id, part.label])]);
      } else if (field.id === "headCount") {
        field.parentElement.hidden = family !== "hydra";
      }
      field.value = current[field.id] ?? "";
    }
  }

  function restoreAnimations(family, headCount) {
    const isMonster = Object.hasOwn(current, "base");
    if (!isMonster && !renderedMonster && family === renderedFamily && headCount === renderedHeadCount) {
      scene.setClip(animation.value);
      return;
    }
    const previous = family === renderedFamily ? animation.value : "idle";
    const available = isMonster
      ? creature.animations.map(clip => [clip.name, getAnimation(clip.name)?.label ?? clip.name])
      : Object.entries(rigCatalog[family].animations).filter(([name]) =>
        !name.startsWith("attack_head_") || Number(name.at(-1)) <= headCount);
    animation.replaceChildren();
    populate(animation, available);
    const idle = available.find(([name]) => name === "idle" || name.endsWith("_idle"))?.[0] ?? available[0][0];
    animation.value = available.some(([name]) => name === previous) ? previous : idle;
    scene.setClip(animation.value);
    renderedFamily = family;
    renderedHeadCount = headCount;
    renderedMonster = isMonster;
  }

  async function show(input, { presetId = "", appliedJson } = {}) {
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
      const anatomy = result.anatomy ?? result.family;
      restoreAnimations(anatomy, current.headCount);
      scene.fitModel(result.scale, anatomy);
      byId("creature-name").textContent = current.name;
      byId("stats").textContent = result.anatomy
        ? `${result.attached} piezas acopladas` : `${result.bones} huesos · ${result.meshes} mallas`;
      const preserveDraft = editor.value !== syncedJson && editor.value !== appliedJson;
      if (!preserveDraft) {
        syncedJson = JSON.stringify(current, null, 2);
        editor.value = syncedJson;
      }
      inform(preserveDraft ? "Criatura lista. Se conserva el borrador JSON sin aplicar." : "Criatura lista.");
    } catch (error) {
      if (request !== version) return;
      draft = current;
      restoreControls();
      inform(`${error.message}${current ? " Se conserva la vista anterior." : ""}`, "error");
    }
  }

  const exampleForSpecies = Object.fromEntries(Object.values(creaturePresets).reverse()
    .map(example => [example.species, example]));
  function showSpecies(value) {
    const example = exampleForSpecies[value];
    if (example) show(example, { presetId: example.id });
    else show({ id: value, species: value });
  }
  const fields = buildFields(byId("fields"), (field, value) => {
    if (field === "species") {
      showSpecies(value);
    } else {
      show({ ...draft, [field]: value });
    }
  });
  byId("species").parentElement.after(byId("family-field"));
  populate(preset, [["", "Ficha personalizada"], ...Object.entries(creaturePresets).map(([id, config]) => [id, config.name])]);
  populate(familySelect, Object.entries(families));
  familySelect.addEventListener("change", () => {
    showSpecies(Object.values(species).find(item => item.family === familySelect.value).id);
  });
  preset.addEventListener("change", () => {
    if (preset.value) show(creaturePresets[preset.value], { presetId: preset.value });
  });
  monster.add(new Option("—", ""));
  for (const [group, label] of Object.entries(groups)) {
    const options = document.createElement("optgroup");
    options.label = label;
    options.append(...Object.values(monsterPresets).filter(item => item.group === group)
      .map(item => new Option(item.name, item.id)));
    if (options.children.length) monster.append(options);
  }
  monster.addEventListener("change", () => {
    if (monster.value) show(monsterPresets[monster.value]);
  });
  function listSaved() {
    saved.replaceChildren(new Option("—", ""), ...store.list().map(item => new Option(item.name, item.id)));
  }
  listSaved();
  saved.addEventListener("change", () => {
    const config = store.list().find(item => item.id === saved.value);
    if (config) show(config);
  });
  byId("save-preset").addEventListener("click", () => {
    if (!current) return;
    try {
      store.save(current);
      listSaved();
      inform("Preset guardado en este navegador.");
    } catch (error) {
      inform(`No se pudo guardar el preset. ${error.message}`, "error");
    }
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
    show(input, { appliedJson: source });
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
    const json = editor.value;
    try {
      await navigator.clipboard.writeText(json);
      inform("Ficha JSON copiada.");
    } catch {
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
  for (const id of ["preset", "appearance", "camera", "animation", "play", "skeleton", "config-json", "apply", "copy", "export", "import-file", "monster", "saved", "save-preset"]) {
    byId(id).disabled = false;
  }
}
