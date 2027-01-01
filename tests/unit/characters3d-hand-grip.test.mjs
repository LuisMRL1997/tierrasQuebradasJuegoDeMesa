import assert from "node:assert/strict";
import test from "node:test";
import { weapons, offhands } from "../../js/characters3d/equipment-catalog.mjs";
import { heldGrip, handMount, handVisibility } from "../../js/characters3d/hand-grip.mjs";

test("todas las piezas en la mano eligen un agarre, no las montadas en armadura o cadera", () => {
  for (const component of [...Object.values(weapons), ...Object.values(offhands)]) {
    const grip = heldGrip(component);
    if (!component.socket.startsWith("socket_hand_")) {
      assert.equal(grip, null, component.id);
      continue;
    }
    assert.equal(grip.side, component.socket.at(-1), component.id);
    assert.ok(["axial", "vertical"].includes(grip.pose), component.id);
  }
  assert.deepEqual(heldGrip(weapons.arco_compuesto), { side: "l", pose: "vertical" });
  assert.deepEqual(heldGrip(weapons.carabina_resortes), { side: "r", pose: "vertical" });
  assert.deepEqual(heldGrip(weapons.katana), { side: "r", pose: "axial" });
  assert.deepEqual(heldGrip(offhands.incienso), { side: "l", pose: "vertical" });
  const [x, y, z] = handMount("l");
  assert.deepEqual(handMount("r"), [-x, y, z]);
});

test("la postura de una mano no afecta la otra ni atraviesa un guante", () => {
  const poses = new Map([["r", "axial"]]);
  const covered = new Set(["body_hand_r"]);
  assert.ok(handVisibility("body_hand_l_open", covered, poses));
  assert.ok(!handVisibility("body_hand_r_axial", covered, poses));
  assert.ok(handVisibility("glove_hand_r_axial", covered, poses));
  assert.ok(!handVisibility("glove_hand_r_open", covered, poses));
  assert.ok(!handVisibility("glove_hand_r_vertical", covered, poses));
});
