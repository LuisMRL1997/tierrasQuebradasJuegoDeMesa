import { createCharacterAssembler } from './assembler.mjs';
import { createAssetCache } from '../combat3d/asset-cache.mjs';
import { createViewerScene } from './viewer-scene.mjs';

export function createCreatorPreviewScene(viewport, onError) {
  const canvas = viewport.querySelector('canvas');
  const context = canvas.getContext('webgl2', { antialias: true });
  if (!context) throw new Error('La vista previa necesita WebGL 2.');

  const loader = createAssetCache();
  let character;
  let scene;
  let closed = false;
  canvas.addEventListener('webglcontextlost', onError);

  const ready = createCharacterAssembler({ loader }).then(assembler => {
    if (closed) {
      assembler.dispose();
      return;
    }
    character = assembler;
    scene = createViewerScene(viewport, character, { context, onError });
  });

  return {
    async apply(config, variant) {
      await ready;
      if (!closed) return character.apply(config, { variant });
    },
    setCamera(preset) {
      scene?.setCamera(preset);
    },
    dispose() {
      if (closed) return;
      closed = true;
      canvas.removeEventListener('webglcontextlost', onError);
      scene?.dispose();
      character?.dispose();
      loader.dispose();
      if (!scene) context.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
