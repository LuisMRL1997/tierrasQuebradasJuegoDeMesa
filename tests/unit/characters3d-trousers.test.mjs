import test from "node:test";
import assert from "node:assert/strict";
import { trousers } from "../../scripts/characters3d/humanoid-legs.mjs";
import { fittedPoint } from "../../js/characters3d/tailoring.mjs";

for (const id of ["long", "shorts"]) {
  test(id + " comparte las aristas de la entrepierna y solo abre la cintura", () => {
    const [{ positions, indices }] = trousers(id, { cloth: 0, leather: 1, trim: 2, metal: 3 });
    const edges = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      for (let j = 0; j < 3; j++) {
        const a = indices[i+j], b = indices[i+(j+1)%3];
        const key = [Math.min(a,b), Math.max(a,b)].join(",");
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
    }
    for (const [key, count] of edges) {
      const waist = key.split(",").every(v => positions[v*3+1] > 1.03);
      assert.equal(count, waist ? 1 : 2, key);
    }
  });
}

test("el relieve de la cadera se limita a la parte posterior", () => {
  for (const body of ["humanoid_female", "humanoid_male"]) {
    const depth = (x,z) => fittedPoint(body,x,.86,z)[2];
    assert.ok(depth(.09,-.12) < depth(0,-.12));
    assert.equal(depth(.09,.12), depth(0,.12));
  }
});
