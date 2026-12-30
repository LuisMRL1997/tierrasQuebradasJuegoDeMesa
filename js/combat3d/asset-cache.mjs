import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export function createAssetCache(loader = new GLTFLoader()) {
  const requests = new Map();
  const resources = new Set();
  let closed = false;

  return {
    loadAsync(url) {
      if (!requests.has(url)) {
        const request = loader.loadAsync(url).then(asset => {
          const owned = new Set();
          asset.scene.traverse(node => {
            if (node.geometry) owned.add(node.geometry);
            if (node.skeleton) owned.add(node.skeleton);
            for (const material of [node.material].flat().filter(Boolean)) {
              owned.add(material);
              for (const value of Object.values(material)) {
                if (value?.isTexture) owned.add(value);
              }
            }
          });
          for (const item of owned) {
            if (closed) item.dispose();
            else resources.add(item);
          }
          return asset;
        }, error => {
          requests.delete(url);
          throw error;
        });
        requests.set(url, request);
      }
      return requests.get(url);
    },
    dispose() {
      closed = true;
      for (const item of resources) item.dispose();
      resources.clear();
      requests.clear();
    }
  };
}
