import * as THREE from 'three';
import { createSceneRandom } from '../random.mjs';

function rippleTexture(own) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#243d3d';
  ctx.fillRect(0, 0, 256, 256);
  const random = createSceneRandom(637);
  for (let i = 0; i < 170; i++) {
    const x = random() * 256;
    const y = random() * 256;
    const length = 5 + random() * 39;
    const light = random() > 0.38;
    const tint = light ? '134,163,151' : '10,25,28';
    const ramp = ctx.createLinearGradient(x, y, x + 1, y + length);
    ramp.addColorStop(0, `rgba(${tint},0)`);
    ramp.addColorStop(0.5, `rgba(${tint},${0.1 + random() * 0.28})`);
    ramp.addColorStop(1, `rgba(${tint},0)`);
    ctx.strokeStyle = ramp;
    ctx.lineWidth = 0.6 + random() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 3, y + length * 0.55, x + 1, y + length);
    ctx.stroke();
  }
  const texture = own(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function basin(root, zone, bedMaterial, surfaceMaterial, own) {
  const { x, z, width, depth, elevation, canal } = zone;
  const surface = elevation - (canal ? 0.39 : 0.26);
  const plane = material => {
    const geometry = own(new THREE.PlaneGeometry(width, depth, 12, 20).rotateX(-Math.PI / 2));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, surface, z);
    mesh.receiveShadow = true;
    root.add(mesh);
    return geometry;
  };
  const bed = plane(bedMaterial);
  const floor = bed.attributes.position;
  const colors = [];
  const silt = new THREE.Color('#625447');
  const deep = new THREE.Color('#1b2020');
  for (let i = 0; i < floor.count; i++) {
    const px = floor.getX(i);
    const pz = floor.getZ(i);
    const distance = Math.min(width / 2 - Math.abs(px), depth / 2 - Math.abs(pz));
    const shade = Math.min(1, distance / (width * 0.36));
    floor.setY(i, -0.07 - shade * (canal ? 0.83 : 0.4));
    colors.push(...silt.clone().lerp(deep, shade).multiplyScalar(0.91 + 0.09 * Math.sin(px * 13 + pz * 19)).toArray());
  }
  bed.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  bed.computeVertexNormals();
  plane(surfaceMaterial);
}

function banks(root, zones, own) {
  const random = createSceneRandom(908);
  const stones = [];
  for (const { x, z, width, depth, elevation, canal } of zones) {
    const drop = canal ? 0.39 : 0.26;
    for (const alongX of [true, false]) {
      const span = alongX ? width : depth;
      const cross = alongX ? depth : width;
      const count = Math.ceil(span / 0.58);
      for (const side of [-1, 1]) {
        for (const [offset, height, inset, tint] of [
          [drop, 0.21, 0.095, '#403d34'],
          [drop * 0.46, drop * 0.91, 0.12, '#645b50'],
          [0.025, 0.05, 0.17, '#827a6c']
        ]) {
          const run = alongX ? span : span - inset * 2;
          for (let i = 0; i < count; i++) {
            const along = (i + 0.5) * run / count - run / 2;
            const across = side * (cross - inset) / 2;
            const length = run / count - 0.013;
            stones.push({
              x: x + (alongX ? along : across), y: elevation - offset, z: z + (alongX ? across : along),
              w: alongX ? length : inset, h: height, d: alongX ? inset : length,
              color: new THREE.Color(tint).multiplyScalar(0.77 + random() * 0.25)
            });
          }
        }
      }
    }
  }
  const mesh = own(new THREE.InstancedMesh(own(new THREE.BoxGeometry()),
    own(new THREE.MeshStandardMaterial({ roughness: 0.96 })), stones.length));
  const matrix = new THREE.Matrix4();
  stones.forEach(({ x, y, z, w, h, d, color }, index) => {
    matrix.makeScale(w, h, d).setPosition(x, y, z);
    mesh.setMatrixAt(index, matrix);
    mesh.setColorAt(index, color);
  });
  mesh.receiveShadow = true;
  root.add(mesh);
}

export function buildWater(root, zones, own) {
  if (!zones.length) return;
  const bed = own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  const surface = own(new THREE.MeshStandardMaterial({
    map: rippleTexture(own), transparent: true, opacity: 0.68, depthWrite: false,
    roughness: 0.34
  }));
  for (const zone of zones) basin(root, zone, bed, surface, own);
  banks(root, zones, own);
}
