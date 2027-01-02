import * as THREE from 'three';
import { createSceneRandom } from '../random.mjs';
import { LEVELS } from '../ambience.mjs';

const stations = [
  { x: -1.7, z: 16, tint: '#ffaf63', strength: 34, color: '#ffa743' },
  { x: 6.2, z: 6.7, tint: '#79dfcd', strength: 31, color: '#59c6a4', mineral: true },
  { x: -3.85, z: -10.8, tint: '#ff9c59', strength: 34, color: '#ff983e' }
];
const dirt = ['#58554a', '#434343', '#716655', '#434c49', '#675b49'];
const rootColor = '#50392e';

export function dressCave(root, objects, own, tactical) {
  const batches = new Map();
  const random = createSceneRandom(29174);
  const stamp = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  function add(kind, point, scale, color, rotation) {
    stamp.position.set(...point);
    stamp.scale.set(...scale);
    if (rotation?.isQuaternion) stamp.quaternion.copy(rotation);
    else stamp.rotation.set(...(rotation ?? [0, 0, 0]));
    stamp.updateMatrix();
    if (!batches.has(kind)) batches.set(kind, []);
    batches.get(kind).push([stamp.matrix.clone(), new THREE.Color(color)]);
  }
  function branch(kind, a, b, width, color) {
    const start = new THREE.Vector3(...a), delta = new THREE.Vector3(...b).sub(start);
    const middle = start.addScaledVector(delta, 0.5);
    const length = delta.length();
    const turn = new THREE.Quaternion().setFromUnitVectors(up, delta.normalize());
    add(kind, middle.toArray(), [width, length, width], color, turn);
  }
  function roots(x, z, angle) {
    for (let i = 0; i < 7; i++) {
      let point = [x + (i - 3) * 0.18, 2.45 + random() * 0.28, z];
      for (let j = 0; j < 5; j++) {
        const bend = Math.sin(j * 1.12 + i) * 0.2;
        const next = [point[0] + bend + Math.cos(angle) * j * 0.042,
          Math.max(0.06, point[1] - 0.41 - random() * 0.22), point[2] + Math.sin(angle) * j * 0.055];
        branch('root', point, next, (0.11 + (i % 3) * 0.025) * (1 - j * 0.15), rootColor);
        point = next;
      }
    }
  }
  const walls = new Set(objects.filter(object => object.type === 'pared_roca').map(object => object.id));
  if (walls.has('tunel-este')) roots(2.28, 15.5, -Math.PI / 2);
  if (walls.has('camara-oeste')) roots(-3.9, -12, Math.PI / 2);
  if (walls.has('recodo-oeste')) roots(-8.8, 0.5, Math.PI / 2);

  function rubble(x, z, count, span) {
    for (let i = 0; i < count; i++) {
      const angle = random() * Math.PI * 2, dist = Math.sqrt(random()) * span;
      const size = 0.042 + random() ** 2 * 0.17;
      add('chip', [x + Math.cos(angle) * dist, size * 0.28, z + Math.sin(angle) * dist],
        [size, size * 0.66, size * 1.6], dirt[i % dirt.length], [0, random() * 6, 0.3]);
    }
  }
  for (const [x, z, span] of [[2, 16, 1.5], [-2.2, 14, 1.55], [6.8, 6, 2.2], [-8, -7, 2], [3.6, -9.2, 2],
    [-3.4, -9.7, 1.25], [-5.3, -18, 1.7], [1.5, 8.5, 1.1], [-1.7, 1.7, 1.6]]) rubble(x, z, 25, span);

  function remains(x, z, count) {
    for (let i = 0; i < count; i++) {
      const px = x + (random() - 0.5) * 1.7, pz = z + (random() - 0.5) * 1.45;
      const angle = random() * Math.PI, length = 0.13 + random() * 0.36;
      const a = [px, 0.047, pz], b = [px + Math.cos(angle) * length, 0.053, pz + Math.sin(angle) * length];
      branch('bone', a, b, 0.047, '#aa936e');
      for (const point of [a, b]) add('chip', point, [0.072, 0.075, 0.074], '#b3a084');
    }
    add('chip', [x, 0.105, z], [0.24, 0.19, 0.26], '#a59172', [0.3, 1.5, 0.2]);
    for (let j = 0; j < 3; j++) {
      add('scrap', [x + j * 0.19, 0.026 + j * 0.007, z - 0.31], [0.43, 0.025, 0.16],
        j === 1 ? '#634842' : '#45372d', [0, 0.4 + j * 0.15, 0]);
    }
  }
  remains(-2.2, -10.5, 14);
  remains(3.7, -8, 10);
  remains(-9.5, 7.3, 5);
  if (!tactical) {
    for (let i = 0; i < 4; i++) {
      const x = -3.4 + i * 0.17, z = -11.86;
      branch('root', [x, 1.13, z], [x + 0.12, 0.76, z + 0.03], 0.025, '#282426');
      branch('root', [x + 0.12, 0.76, z + 0.03], [x + 0.19, 0.63, z + 0.01], 0.016, '#30292a');
    }
  }

  const lights = stations.map(({ x, z, tint, strength, color, mineral }) => {
    const light = own(new THREE.PointLight(tint, strength, mineral ? 5.5 : 7, 1.8));
    light.position.set(x, mineral ? 1 : 1.65, z);
    root.add(light);
    if (mineral) {
      for (let i = 0; i < 13; i++) {
        const height = 0.07 + random() * 0.25;
        add('crystal', [x + (random() - 0.5) * 1.1, height * 0.5, z + (random() - 0.5) * 0.75],
          [height * 0.48, height, height * 0.48], color, [0.18, random() * 6, (random() - 0.5) * 0.7]);
      }
    } else {
      add('scrap', [x, 0.075, z], [0.29, 0.15, 0.22], '#302822');
      add('crystal', [x, 0.22, z], [0.18, 0.25, 0.16], color, [0, 0, 0.32]);
      for (const dx of [-0.11, 0.11]) {
        for (const dz of [-0.085, 0.085]) {
          branch('root', [x + dx, 0.13, z + dz], [x + dx, 0.34, z + dz], 0.022, '#44352b');
        }
      }
      add('scrap', [x, 0.34, z], [0.25, 0.037, 0.2], '#493929');
    }
    return light;
  });
  const geometry = {
    chip: () => new THREE.IcosahedronGeometry(0.5, 0),
    crystal: () => new THREE.ConeGeometry(0.5, 1, 5),
    root: () => new THREE.CylinderGeometry(0.32, 0.5, 1, 5),
    bone: () => new THREE.CylinderGeometry(0.5, 0.55, 1, 6),
    scrap: () => new THREE.BoxGeometry(1, 1, 1)
  };
  for (const [kind, list] of batches) {
    const material = kind === 'crystal' ? new THREE.MeshBasicMaterial() : new THREE.MeshStandardMaterial({ roughness: 0.88 });
    const mesh = own(new THREE.InstancedMesh(own(geometry[kind]()), own(material), list.length));
    list.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    root.add(mesh);
  }
  if (tactical) return () => {};
  return caveMotes(root, lights, own, random);
}

function caveMotes(root, lights, own, random) {
  const count = 72;
  const homes = Array.from({ length: count }, (_, i) => {
    const { x, z } = stations[i % stations.length];
    return [x + (random() - 0.5) * 2.7, random() * 2.25, z + (random() - 0.5) * 2.4];
  });
  const geometry = own(new THREE.BufferGeometry());
  const position = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  geometry.setAttribute('position', position);
  const material = own(new THREE.PointsMaterial({ color: '#cfccb5', opacity: 0.42,
    transparent: true, size: 1.45, sizeAttenuation: false, depthWrite: false }));
  const points = new THREE.Points(geometry, material);
  points.name = 'cave-motes';
  points.frustumCulled = false;
  root.add(points);
  let time = 0;
  return (dt, level) => {
    const quality = LEVELS[level] ?? 1;
    points.visible = quality > 0;
    geometry.setDrawRange(0, Math.round(count * quality));
    time += dt;
    for (let i = 0; i < lights.length; i++) {
      const flicker = i === 1 ? 0 : Math.sin(time * 7.7 + i) * 0.07 + Math.cos(time * 12.3) * 0.035;
      lights[i].intensity = stations[i].strength * (1 + flicker * quality);
    }
    if (!quality) return;
    for (let i = 0; i < count; i++) {
      const [x, y, z] = homes[i];
      const drop = i % 3 === 1;
      position.setXYZ(i, x + (drop ? 0 : Math.sin(time * 0.4 + i) * 0.19),
        drop ? ((y - time * 1.55) % 2.25 + 2.25) % 2.25 : y + Math.cos(time * 0.6 + i) * 0.14, z);
    }
    position.needsUpdate = true;
  };
}
