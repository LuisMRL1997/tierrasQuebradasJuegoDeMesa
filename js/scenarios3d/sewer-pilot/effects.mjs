import * as THREE from 'three';
import { createSceneRandom } from '../random.mjs';
import { sewerEffectProfile, waterDepth } from './layout.mjs';

export function sewerEffects(root, zones, own) {
  const rig = new THREE.Group();
  rig.name = 'sewer-effects';
  root.add(rig);
  if (!zones.length) return () => {};
  const random = createSceneRandom(612);
  const dummy = new THREE.Object3D();
  const transparent = (color, opacity) => own(new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, depthWrite: false
  }));
  const globe = own(new THREE.SphereGeometry(1, 7, 5));
  const ring = own(new THREE.RingGeometry(0.86, 1, 14).rotateX(-Math.PI / 2));
  const flies = new THREE.MeshBasicMaterial({ color: '#12130b' });
  own(flies);
  function instances(geometry, material, count) {
    const mesh = own(new THREE.InstancedMesh(geometry, material, zones.length * count));
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    rig.add(mesh);
    return mesh;
  }
  const bubbles = instances(globe, transparent('#89b784', 0.47), 5);
  const ripples = instances(ring, transparent('#8fb588', 0.39), 5);
  const droplets = instances(globe, transparent('#abcbd0', 0.6), 2);
  const swarm = instances(globe, flies, 7);
  const fogCanvas = document.createElement('canvas');
  fogCanvas.width = fogCanvas.height = 64;
  const ctx = fogCanvas.getContext('2d');
  const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, '#d7e0b6');
  fade.addColorStop(0.48, '#cddd9e65');
  fade.addColorStop(1, '#b4c48e00');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 64, 64);
  const vapor = instances(own(new THREE.PlaneGeometry()), own(new THREE.MeshBasicMaterial({
    map: own(new THREE.CanvasTexture(fogCanvas)), transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide
  })), 2);
  const seeds = zones.map(zone => ({
    ...zone,
    phases: Array.from({ length: 7 }, () => random()),
    y: zone.elevation + (zone.canal ? -waterDepth : 0.01)
  }));

  function place(mesh, index, zone, x, y, z, w, h, d, yaw = 0) {
    const c = Math.cos(zone.angle);
    const s = Math.sin(zone.angle);
    dummy.position.set(zone.x + x * c + z * s, zone.y + y, zone.z + z * c - x * s);
    dummy.rotation.y = yaw;
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  }

  let time = 0;
  return (dt, level, camera) => {
    const profile = sewerEffectProfile(level);
    rig.visible = profile.speed > 0;
    if (!rig.visible) return;
    time += dt * profile.speed;
    bubbles.count = ripples.count = seeds.length * profile.water;
    swarm.count = seeds.length * profile.flies;
    droplets.count = seeds.length * profile.droplets;
    vapor.count = seeds.length * profile.vapor;
    seeds.forEach((zone, i) => {
      const { width, depth, phases } = zone;
      for (let spot = 0; spot < profile.water; spot++) {
        const j = spot * (profile.water === 2 ? 3 : 1);
        const phase = (phases[j] + time * (0.44 + j * 0.055)) % 1;
        const x = (phases[j] - 0.5) * width * 0.57;
        const z = (j / 5 - 0.4) * depth * 0.8;
        const bubble = phase < 0.73 ? (0.028 + phase * 0.065) : 0;
        const ripple = phase >= 0.73 ? 0.045 + (phase - 0.73) * Math.min(width * 0.68, 0.65) : 0;
        const index = i * profile.water + spot;
        place(bubbles, index, zone, x, bubble * 0.48, z, bubble, bubble * 0.72, bubble);
        place(ripples, index, zone, x, 0.008, z, ripple, 1, ripple * 0.9);
      }
      for (let j = 0; j < profile.flies; j++) {
        const cycle = phases[j] * 6.28 + time * (2 + j % 3);
        place(swarm, i * 7 + j, zone, Math.cos(cycle) * width * 0.26,
          0.29 + 0.11 * Math.sin(cycle * 2), Math.sin(cycle * 1.4) * depth * 0.22, 0.020, 0.015, 0.025);
      }
      for (let j = 0; j < profile.droplets; j++) {
        const phase = (phases[j + 5] + time * (0.81 + j * 0.15)) % 1;
        place(droplets, i * 2 + j, zone, width * 0.21, (1 - phase * phase) * 1.72,
          (j - 0.5) * depth * 0.49, 0.018, 0.045, 0.018);
      }
      for (let j = 0; j < profile.vapor; j++) {
        const rise = (phases[j] + time * 0.2) % 1;
        const spread = (0.26 + rise * 0.73) * Math.sin(rise * Math.PI);
        const yaw = Math.atan2(camera.position.x - zone.x, camera.position.z - zone.z);
        place(vapor, i * profile.vapor + j, zone, Math.sin(rise * 4 + j) * width * 0.2, 0.16 + rise * 1.0,
          (j - 0.5) * depth * 0.39, spread * 1.6, spread, 1, yaw);
      }
    });
    for (const mesh of rig.children) mesh.instanceMatrix.needsUpdate = true;
  };
}
