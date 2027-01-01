import assert from "node:assert/strict";
import test from "node:test";
import { expressionAt } from "../../js/characters3d/facial-motion.mjs";
import { fittedArm, fittedPoint } from "../../js/characters3d/tailoring.mjs";
import { components } from "../../js/characters3d/catalog.mjs";
import { sanitizeAppearance } from "../../js/characters3d/appearance-contract.mjs";

test("la misma prenda sigue hombros, cintura y cadera sin desplazar manos ni cabeza", () => {
  const fit = (sex, y, x = .18) => fittedPoint("humanoid_" + sex, x, y, .1);
  for (const y of [1.39, 1.11]) assert.ok(fit("female", y)[0] < fit("male", y)[0]);
  assert.ok(fit("female", .9)[0] > fit("male", .9)[0]);
  for (const sex of ["female", "male"]) {
    for (const [x, y] of [[.4,.91], [.06,1.66], [.12,.2]]) {
      assert.deepEqual(fit(sex,y,x), [x,y,.1]);
    }
  }
});

test("los estilos nuevos sobreviven a la carga de una ficha antigua", () => {
  for (const slot of ["hair", "beard"]) {
    for (const {id} of Object.values(components[slot])) {
      const data = JSON.parse(JSON.stringify({[slot]:id, modelVariant: "original"}));
      assert.equal(sanitizeAppearance(data, "barbaro")[slot], id);
    }
  }
});

test("el codo sigue el eje del brazo y el ajuste respeta el agarre", () => {
  for (const body of ["humanoid_male","humanoid_female"]) {
    for (const sign of [-1,1]) {
      const x = .394*sign;
      assert.deepEqual(fittedArm(body,x,.926,.032),[x,.926,.032]);
      const elbow = fittedArm(body,sign*.327,1.145,0);
      const shoulder = fittedArm(body,sign*.228,1.4,0);
      assert.ok(Math.abs(elbow[0]) > Math.abs(shoulder[0]));
      assert.ok(Math.abs(elbow[0]) < Math.abs(x));
      assert.ok(Math.abs(shoulder[0]) < .22);
    }
  }
});

test("el parpadeo cierra los dos ojos y anula la mirada lateral", () => {
  assert.equal(expressionAt(0)[0],0);
  assert.equal(expressionAt(2.45)[0],1);
  assert.equal(Math.abs(expressionAt(2.45)[1]),0);
  assert.ok(expressionAt(2.45+8.8)[0] > .999);
  for (let i=0;i<200;i++) {
    const [blink,glance,smile] = expressionAt(i/10);
    assert.ok(blink>=0 && blink<=1 && Math.abs(glance)<=1 && smile>=0 && smile<=1);
  }
});
