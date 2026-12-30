import * as THREE from 'three';
import { createAssetCache } from '../combat3d/asset-cache.mjs';
import { createCharacterAssembler } from './assembler.mjs';

const SIZE = 192;

// Fotografía fichas de personaje con un único contexto WebGL compartido.
export async function createPortraitRenderer(document) {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(SIZE, SIZE, false);
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight(0xffebce, 2.6);
  sun.position.set(2, 3, 4);
  scene.add(sun, new THREE.HemisphereLight(0xcde5ff, 0x4c3933, 2.2));
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 30);
  const assembler = await createCharacterAssembler({ loader: createAssetCache() });
  const box = new THREE.Box3();

  return async function render(config, variant) {
    await assembler.apply(config, { variant });
    scene.add(assembler.model);
    box.setFromObject(assembler.model);
    const height = box.max.y - box.min.y;
    const centre = box.max.y - height * 0.24;
    camera.position.set(height * 0.35, centre + height * 0.05, height * 1.45);
    camera.lookAt(0, centre, 0);
    renderer.render(scene, camera);
    return canvas.toDataURL('image/png');
  };
}
