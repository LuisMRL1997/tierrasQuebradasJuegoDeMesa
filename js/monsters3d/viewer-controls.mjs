// Controles del visor para fichas de monstruos y construcciones.
import { weapons } from "../characters3d/equipment-catalog.mjs";
import { finishes, groups, monsterParts, paletteFields, proportions } from "./catalog.mjs";
import { proportionRange, sizeRange } from "./schema.mjs";

function field(title, control) {
  const label = document.createElement("label");
  label.textContent = title;
  label.append(control);
  return label;
}

function select(entries, value, change) {
  const control = document.createElement("select");
  for (const [id, text] of entries) control.add(new Option(text, id));
  control.value = value;
  control.addEventListener("change", () => change(control.value));
  return control;
}

function input(type, value, change, range) {
  const control = document.createElement("input");
  control.type = type;
  if (range) Object.assign(control, { min: range.min, max: range.max, step: "any" });
  control.value = value;
  control.addEventListener("change", () => change(type === "number" ? control.valueAsNumber : control.value));
  return control;
}

export function renderMonsterControls(container, config, apply) {
  const set = changes => apply({ ...config, ...changes });
  const nodes = [
    field("Grupo", select(Object.entries(groups), config.group, group => set({ group }))),
    field("Escala", input("number", config.size, size => set({ size }), sizeRange)),
    field("Anchura", input("number", config.width, width => set({ width }), proportionRange)),
    field("Material", select(Object.entries(finishes).map(([id, item]) => [id, item.label]), config.finish,
      finish => set({ finish }))),
    field("Opacidad", input("number", config.opacity, opacity => set({ opacity }), { min: 0.2, max: 1 })),
    ...Object.entries(paletteFields).map(([key, title]) => field(`Color · ${title}`,
      input("color", config.palette[key], color => set({ palette: { ...config.palette, [key]: color } })))),
  ];
  if (config.base === "humanoid") {
    const character = changes => set({ character: { ...config.character, ...changes } });
    nodes.push(
      field("Piel", input("color", config.character.skinColor, skinColor => character({ skinColor }))),
      field("Arma", select([["none", "Sin arma"], ...Object.entries(weapons).map(([id, item]) => [id, item.label])],
        config.character.weapon, weapon => character({ weapon }))),
      ...Object.entries(proportions).map(([key, { label }]) => field(label, input("number",
        config.proportions?.[key] ?? 1,
        value => set({ proportions: { ...config.proportions, [key]: value } }), proportionRange))),
    );
  }
  if (config.base === "creature") {
    for (const [key, title] of [["coatColor", "Piel o coraza"], ["secondaryColor", "Vetas"], ["eyeColor", "Ojos"]]) {
      nodes.push(field(title, input("color", config.creature[key],
        color => set({ creature: { ...config.creature, [key]: color } }))));
    }
  }
  const pieces = document.createElement("fieldset");
  const legend = document.createElement("legend");
  legend.textContent = "Piezas";
  pieces.append(legend, ...Object.values(monsterParts).map(({ id, label }) => {
    const box = document.createElement("input");
    box.type = "checkbox";
    box.value = id;
    box.checked = config.parts.includes(id);
    box.addEventListener("change", () => set({
      parts: box.checked ? [...config.parts, id] : config.parts.filter(part => part !== id),
    }));
    const wrapper = field(label, box);
    wrapper.className = "check";
    return wrapper;
  }));
  container.replaceChildren(...nodes, pieces);
}
