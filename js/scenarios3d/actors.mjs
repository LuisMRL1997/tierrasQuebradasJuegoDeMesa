// Personajes del sistema 3D existente, a la escala de una casilla.
import * as THREE from 'three';
import { AnimationPlaybackController } from '../animations3d/playback-controller.mjs';
import { createCharacterAssembler } from '../characters3d/assembler.mjs';
import { characterPresets } from '../characters3d/presets.mjs';
import { cazalCivilians } from '../characters3d/cazal-civilians.mjs';
import { creaturePresets } from '../creatures3d/presets.mjs';
import { createBestiaryAssembler } from '../monsters3d/bestiary-assembler.mjs';
import { monsterPresets } from '../monsters3d/presets.mjs';

export const ACTOR_HEIGHT = 1;
// Alto sin escalar de un humanoide: animales y pueblos conservan su proporción respecto a él.
const HUMANOID_HEIGHT = 1.8;

// El héroe lleva un aro y una luz propia para no perderse en los rincones oscuros.
function highlight(root) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.33, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffd28a', transparent: true, opacity: 0.8 }));
  ring.position.y = 0.07;
  const light = new THREE.PointLight('#ffe2bd', 2.2, 2.6, 1.4);
  light.position.set(0.35, 1.35, 0.55);
  root.add(ring, light);
  const mark = on => { ring.visible = on; light.visible = on; };
  const release = () => {
    ring.geometry.dispose();
    ring.material.dispose();
    light.dispose();
  };
  return { mark, release };
}

export async function createActor(preset, loader, { hero = false, model: bestiaryModel = null, staticPose = false } = {}) {
  const bestiary = bestiaryModel ?? (typeof preset === 'string' ? creaturePresets[preset] ?? monsterPresets[preset] : null);
  const assembler = await (bestiary ? createBestiaryAssembler : createCharacterAssembler)({ loader });
  // Admite el nombre de un preset o la ficha completa del personaje.
  try {
    await assembler.apply(bestiary ?? (typeof preset === 'string' ? characterPresets[preset] ?? cazalCivilians[preset] : preset));
  } catch (error) {
    assembler.dispose();
    throw error;
  }
  const { model } = assembler;
  if (bestiary) model.scale.multiplyScalar(ACTOR_HEIGHT / HUMANOID_HEIGHT);
  else {
    const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    model.scale.multiplyScalar(ACTOR_HEIGHT / size.y);
  }
  model.traverse(node => { if (node.isMesh) node.castShadow = !staticPose; });
  const root = new THREE.Group();
  root.add(model);
  const halo = hero ? highlight(root) : null;
  const mixer = new THREE.AnimationMixer(model);
  const controller = new AnimationPlaybackController({ THREE, mixer, existingClips: assembler.animations });
  let current = null;
  const actor = {
    root,
    get animation() { return current; },
    play(name) {
      if (name === current) return;
      current = name;
      controller.play(name);
    },
    update: dt => controller.update(dt),
    mark: on => halo?.mark(on),
    dispose() {
      root.removeFromParent();
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      assembler.dispose();
      halo?.release();
    }
  };
  actor.play('idle');
  if (staticPose) actor.update(0);
  return actor;
}
