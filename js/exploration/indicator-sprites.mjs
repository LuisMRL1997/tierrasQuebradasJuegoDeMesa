// Señales de misión sobre los PNJ y bolsas de basura por recoger. Solo dibuja.
import * as THREE from 'three';
import { terrainAt } from '../scenarios3d/collision.mjs';

const LOOKS = {
  ready: { glyph: '?', color: '#ffd23f' },
  available: { glyph: '!', color: '#ffd23f' },
  progress: { glyph: '?', color: '#b8b8c0' },
  talk: { glyph: '…', color: '#f4efe6', bubble: true },
  searched: { glyph: '✓', color: '#9aa39c' },
  ping: { glyph: '▼', color: '#54d6ff' }
};

function texture({ glyph, color, bubble }) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const paint = canvas.getContext('2d');
  paint.textAlign = 'center';
  paint.textBaseline = 'middle';
  paint.lineJoin = 'round';
  if (bubble) {
    paint.fillStyle = color;
    paint.beginPath();
    paint.ellipse(64, 56, 54, 40, 0, 0, Math.PI * 2);
    paint.moveTo(40, 88);
    paint.lineTo(30, 118);
    paint.lineTo(70, 94);
    paint.fill();
    paint.fillStyle = '#2b1b14';
    paint.font = 'bold 72px sans-serif';
    paint.fillText(glyph, 64, 44);
  } else {
    paint.font = 'bold 112px serif';
    paint.lineWidth = 14;
    paint.strokeStyle = '#2b1b14';
    paint.strokeText(glyph, 64, 68);
    paint.fillStyle = color;
    paint.fillText(glyph, 64, 68);
  }
  const result = new THREE.CanvasTexture(canvas);
  result.colorSpace = THREE.SRGBColorSpace;
  return result;
}

export function createIndicatorSprites(scene) {
  const group = new THREE.Group();
  scene.add(group);
  const paints = new Map();
  const bag = new THREE.SphereGeometry(0.28, 8, 6);
  const knot = new THREE.ConeGeometry(0.1, 0.18, 6);
  const plastic = new THREE.MeshStandardMaterial({ color: '#26302b', roughness: 0.55 });
  let shownKey = '';

  function paintFor(kind) {
    if (!paints.has(kind)) paints.set(kind, new THREE.SpriteMaterial({ map: texture(LOOKS[kind]), depthWrite: false }));
    return paints.get(kind);
  }

  function bagAt(elevation, x, z) {
    const body = new THREE.Mesh(bag, plastic);
    body.scale.y = 0.85;
    body.position.y = 0.23;
    const tie = new THREE.Mesh(knot, plastic);
    tie.position.y = 0.53;
    const result = new THREE.Group();
    result.add(body, tie);
    result.position.set(x, elevation, z);
    return result;
  }

  const clear = () => {
    group.clear();
    shownKey = '';
  };

  return {
    show(map, entries) {
      const key = `${map.id}:${entries.map(entry => `${entry.id}=${entry.kind}`).join()}`;
      if (key === shownKey) return;
      clear();
      shownKey = key;
      for (const { x, z, kind } of entries) {
        const { elevation } = terrainAt(map, x, z);
        if (kind === 'bag') {
          group.add(bagAt(elevation, x, z));
          continue;
        }
        const sprite = new THREE.Sprite(paintFor(kind));
        sprite.position.set(x, elevation + 1.85, z);
        sprite.scale.setScalar(0.55);
        group.add(sprite);
      }
    },
    clear,
    dispose() {
      clear();
      for (const resource of [bag, knot, plastic]) resource.dispose();
      for (const paint of paints.values()) {
        paint.map.dispose();
        paint.dispose();
      }
      group.removeFromParent();
    }
  };
}
