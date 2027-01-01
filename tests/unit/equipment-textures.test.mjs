import assert from "node:assert/strict";
import test from "node:test";
import { createEquipmentCanvases, createEquipmentTextureCache, equipmentSurface } from "../../js/characters3d/equipment-textures.mjs";

const styles = ["steel", "edge", "plate", "runes", "wood", "wrap", "leather", "scales", "weave", "plaid", "lightning", "chevron"];

function recordingCanvas() {
  const calls = [];
  const context = {};
  for (const method of ["fillRect", "beginPath", "moveTo", "lineTo", "stroke", "fill", "closePath"]) {
    context[method] = (...args) => calls.push([method, context.fillStyle, context.strokeStyle, ...args]);
  }
  return { calls, getContext: () => context };
}

test("los mapas de equipo son deterministas y no necesitan roundRect", () => {
  const pictures = new Set();
  for (const style of styles) {
    const first = createEquipmentCanvases(style, recordingCanvas);
    const second = createEquipmentCanvases(style, recordingCanvas);
    assert.deepEqual(Object.keys(first), ["color", "bump", "roughness"]);
    for (const [channel, canvas] of Object.entries(first)) {
      assert.equal(canvas.width, 256);
      assert.equal(canvas.height, 256);
      assert.deepEqual(canvas.calls, second[channel].calls);
    }
    assert.notDeepEqual(first.color.calls, first.bump.calls);
    assert.notDeepEqual(first.color.calls, first.roughness.calls);
    pictures.add(JSON.stringify(first.color.calls));
  }
  assert.equal(pictures.size, styles.length);
  assert.throws(() => createEquipmentCanvases("steel", () => ({ getContext: () => null })), /textura/);
});

test("solo libera los mapas compartidos cuando se desmonta el último usuario", () => {
  let disposed = 0;
  const cache = createEquipmentTextureCache(style => ({ color: { style, dispose: () => disposed++ } }));
  const first = cache.acquire();
  const second = cache.acquire();
  const maps = first.get("steel");
  assert.equal(second.get("steel"), maps);
  first.release();
  first.release();
  assert.equal(first.get("steel"), undefined);
  assert.equal(disposed, 0);
  second.release();
  assert.equal(disposed, 1);
  const third = cache.acquire();
  assert.notEqual(third.get("steel"), maps);
  third.release();
  assert.equal(disposed, 2);
});

test("elige el acabado por pieza y por material", () => {
  assert.equal(equipmentSurface({ id: "guadana" }, "grip"), "wood");
  assert.equal(equipmentSurface({ id: "katana" }, "grip"), "wrap");
  assert.equal(equipmentSurface({ id: "varita_magica" }, "accent"), "runes");
  assert.equal(equipmentSurface({ id: "chest_camisa_versatilidad", texture: "plaid" }, "armor_primary"), "plaid");
  assert.equal(equipmentSurface({ id: "head_ligero" }, "armor_primary"), "plate");
  assert.equal(equipmentSurface({ id: "pistola_auxiliar" }, "metal_dark"), "steel");
});
