import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { catalog } from '../catalog/index.mjs';
import { windowLightStrength } from './layout.mjs';

export function interiorDetails(id, profile, finish, own, tactical) {
  const geometries = new Map();
  const beams = [];
  const box = (size, at) => new THREE.BoxGeometry(...size).translate(...at);
  const ring = (radius, width, at) => new THREE.CylinderGeometry(radius, radius * .7, width, 12).translate(...at);

  function part(group, key, kind, color, build) {
    if (!geometries.has(key)) {
      const pieces = build();
      const geometry = own(mergeGeometries(pieces));
      for (const piece of pieces) piece.dispose();
      geometries.set(key, geometry);
    }
    const [solid, faded] = finish(kind, color);
    const mesh = new THREE.Mesh(geometries.get(key), solid);
    mesh.userData.solidMaterial = solid;
    mesh.userData.fadedMaterial = faded;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function trim(group, w, h, d) {
    const wood = profile.industrial ? 'metal' : 'wood';
    return part(group, `trim:${w}:${h}:${d}`, wood, profile.trim, () => {
      const rails = [
        box([w, .05, d + .1], [0, h - .03, 0]),
        box([w, .055, d + .08], [0, .12, 0])
      ];
      if (h < 1.1 || profile.industrial) return rails;
      const line = h * .43;
      rails.push(box([w, .055, d + .10], [0, line, 0]));
      const panels = Math.max(1, Math.round(w / .8));
      for (let i = 0; i < panels; i++) {
        const x = w * ((i + .5) / panels - .5);
        for (const side of [-1, 1]) {
          rails.push(box([w / panels - .085, line - .21, .033], [x, line * .5 + .06, side * (d / 2 + .01)]));
        }
      }
      return rails;
    });
  }

  function desk(group, w, h, d, lamp) {
    part(group, `desk:${w}:${h}:${d}`, 'wood', profile.trim, () => [
      box([w * .98, .046, d * .97], [0, h - .04, 0]),
      ...[-1, 1].flatMap(side => [1, 2].map(row =>
        box([w * .20, h * .24, .032], [side * w * .31, h * row * .28, d / 2 - .027])))
    ]);
    part(group, `dossier:${w}:${h}:${d}`, 'paper', '#c4a480', () => [
      box([w * .22, .012, d * .24], [w * .20, h + .064, -d * .19]),
      box([w * .18, .012, d * .23], [w * .21, h + .078, -d * .18])
    ]);
    if (!lamp) return;
    part(group, `reading-lamp:${w}:${h}:${d}`, 'metal', '#aa7640', () => {
      const x = -w * .32;
      const z = -d * .22;
      return [ring(.086, .034, [x, h + .055, z]), ring(.017, .28, [x, h + .20, z])];
    });
    const shade = new THREE.Mesh(own(new THREE.CylinderGeometry(.065, .15, .12, 16)),
      own(new THREE.MeshStandardMaterial({ color: '#d99d55', emissive: '#ad4d12', emissiveIntensity: .42 })));
    shade.position.set(-w * .32, h + .37, -d * .22);
    group.add(shade);
  }

  function industrialLamp(group, w, h, d) {
    const shade = group.children.at(-1);
    shade.scale.set(w * 1.7, .21, d * 1.7);
    shade.rotation.z = Math.PI;
    shade.position.y = h + .48;
    group.children[0].visible = false;
    group.children[1].scale.y = .48;
    group.children[1].position.y = h + .72;
    if (group.userData.light) group.userData.light.position.y += .48;
    part(group, `hood:${w}:${h}`, 'metal', '#444f50', () => [
      ring(w * .94, .04, [0, h + .58, 0]),
      ring(w * .34, .12, [0, h + .67, 0])
    ]);
  }

  function safe(group, w, h, d) {
    const x = w * .34;
    const z = d * .13;
    part(group, `safe:${w}:${h}:${d}`, 'metal', '#536064', () => [
      box([.37, .33, .29], [x, h + .21, z]),
      box([.30, .26, .032], [x, h + .21, z + .15])
    ]);
    part(group, `safe-lock:${w}:${h}:${d}`, 'metal', '#be9a69', () => [
      ring(.047, .044, [0, 0, 0]).rotateX(Math.PI / 2).translate(x, h + .21, z + .177)
    ]);
    part(group, `office-runner:${w}:${d}`, 'rug', profile.cloth, () => [
      box([w * 1.12, .021, 2.2], [-w * .1, .015, d * .6 + 1.02])
    ]);
  }

  function pallet(group, w, d) {
    for (const mesh of group.children) mesh.position.y += .10;
    part(group, `pallet:${w}:${d}`, 'wood', '#936a44', () => [
      ...[-1, 0, 1].map(row => box([w * 1.15, .04, d * .31], [0, .08, row * d * .38])),
      ...[-1, 1].map(side => box([w * .18, .06, d * 1.07], [side * w * .42, .03, 0]))
    ]);
  }

  function windowLight(group, w, d) {
    const geometry = own(new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([
      -w / 2, .019, d, -w * .9, .019, 2.35, w * .9, .019, 2.35, w / 2, .019, d
    ], 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 1, 1], 2));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const material = own(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { strength: { value: .26 } },
      vertexShader: `varying vec2 coords;
        void main() { coords = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 coords; uniform float strength;
        void main() {
          float mullion = smoothstep(.013, .035, abs(coords.x - .5));
          float feather = smoothstep(0., .13, min(coords.x, 1.-coords.x));
          gl_FragColor = vec4(.83, .65, .38, strength * coords.y * mullion * feather);
        }`
    }));
    const mesh = new THREE.Mesh(geometry, material);
    beams.push(mesh);
    group.add(mesh);
  }

  return {
    decorate(object, group) {
      const { type } = object;
      const [w, h, d] = object.size ?? catalog[type].size;
      if (type === 'wall' || (type === 'muro' && !['puerta', 'ventana', 'arco'].includes(object.options?.opening))) {
        return trim(group, w, h, d);
      } else if (type === 'desk') {
        desk(group, w, h, d, profile.lamps === 'desk');
        if (id === 'cazal-mafia-house') safe(group, w, h, d);
      } else if (type === 'lamp' && profile.industrial) {
        industrialLamp(group, w, h, d);
      } else if (type === 'window' && !tactical) {
        windowLight(group, w, d);
      } else if (type === 'crate') {
        const bands = part(group, `crate:${w}:${h}:${d}`, 'wood', '#997451', () => [
          box([w * .085, h * .8, .024], [-w * .32, h / 2, d / 2]),
          box([w * .085, h * .8, .024], [w * .32, h / 2, d / 2]),
          box([.024, h * .8, d * .085], [w / 2, h / 2, -d * .32]),
          box([.024, h * .8, d * .085], [w / 2, h / 2, d * .32])
        ]);
        if (id === 'cazal-warehouse' && !tactical) pallet(group, w, d);
        return bands;
      }
    },
    update(level) {
      const strength = windowLightStrength(level);
      for (const beam of beams) {
        beam.visible = strength > 0;
        beam.material.uniforms.strength.value = strength;
      }
    }
  };
}
