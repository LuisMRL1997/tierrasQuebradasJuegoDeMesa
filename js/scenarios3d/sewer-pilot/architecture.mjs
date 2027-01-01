import * as THREE from 'three';
import { catalog } from '../catalog/index.mjs';
import { corridorSide } from './layout.mjs';

function chamberSide(board, { x, z, rotation = 0 }) {
  const dx = board.x + board.columns * board.cell / 2 - x;
  const dz = board.z + board.rows * board.cell / 2 - z;
  const turn = rotation * Math.PI / 180;
  const across = dx * Math.sin(turn) + dz * Math.cos(turn);
  const along = dx * Math.cos(turn) - dz * Math.sin(turn);
  const halfWidth = (Math.abs(Math.cos(turn)) * board.columns + Math.abs(Math.sin(turn)) * board.rows) * board.cell / 2;
  const halfDepth = (Math.abs(Math.sin(turn)) * board.columns + Math.abs(Math.cos(turn)) * board.rows) * board.cell / 2;
  return Math.abs(along) <= halfWidth && Math.abs(across) >= halfDepth && Math.abs(across) <= halfDepth + 2
    ? Math.sign(across) : 0;
}

export function sewerArchitecture(map, materials, own, board) {
  const box = own(new THREE.BoxGeometry(1, 1, 1));
  const pipe = own(new THREE.CylinderGeometry(1, 1, 1, 12).rotateZ(Math.PI / 2));
  const ring = own(new THREE.TorusGeometry(1, 0.13, 8, 24));
  const outlet = own(new THREE.CylinderGeometry(1, 1, 1, 24).rotateX(Math.PI / 2));
  const dark = own(new THREE.MeshStandardMaterial({ color: '#111a15', roughness: 0.93 }));
  const lamp = own(new THREE.MeshStandardMaterial({ color: '#d48640', emissive: '#ff9a3b', emissiveIntensity: 1.6 }));
  const valve = own(new THREE.MeshStandardMaterial({ color: '#773d2b', roughness: 0.72, metalness: 0.35 }));
  const faded = new Map([[materials.concrete, materials.faded]]);

  function skin(mesh, material) {
    if (!faded.has(material)) {
      const copy = own(material.clone());
      copy.setValues({ transparent: true, opacity: 0.24, depthWrite: false });
      faded.set(material, copy);
    }
    mesh.material = material;
    mesh.userData.solidMaterial = material;
    mesh.userData.fadedMaterial = faded.get(material);
  }

  function add(group, geometry, material, x, y, z, w, h, d) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    skin(mesh, material);
    group.add(mesh);
    return mesh;
  }

  function wall(object, group) {
    const [w, h, d] = object.size ?? catalog.muro.size;
    const side = corridorSide(map, object, w) || (board && chamberSide(board, object));
    if ((!object.options?.opening || object.options.opening === 'ninguno')
        && (!object.options?.state || object.options.state === 'habitada')) {
      group.clear();
      add(group, box, materials.concrete, 0, h / 2, 0, w, h, d);
    } else {
      for (const mesh of group.children) skin(mesh, materials.concrete);
    }
    if (!side) return;
    const face = side * d / 2;
    add(group, box, materials.sludge, 0, 0.15, face, w, 0.30, 0.032);
    add(group, pipe, materials.steel, 0, h * 0.72, face + side * 0.12, w, 0.085, 0.085);
    add(group, pipe, materials.steel, -w * 0.29, h * 0.72, face + side * 0.12, 0.09, 0.12, 0.12);

    const rib = add(group, vault, materials.concrete, -w * 0.48, h - 0.54, face, 1, 1, side);
    rib.name = 'sewer-vault-rib';
    if ((Math.round(object.x + object.z) % 4 + 4) % 4 > 1) return rib;
    add(group, ring, valve, -w * 0.29, h * 0.72, face + side * 0.26, 0.115, 0.115, 0.115);
    add(group, box, valve, -w * 0.29, h * 0.72, face + side * 0.26, 0.22, 0.035, 0.035).rotation.z = Math.PI / 4;
    add(group, outlet, dark, w * 0.15, 0.65, face + side * 0.035, 0.41, 0.41, 0.07);
    add(group, ring, materials.concrete, w * 0.15, 0.65, face + side * 0.085, 0.44, 0.44, 0.44);
    add(group, box, materials.steel, w * 0.15, 0.65, face + side * 0.092, 0.044, 0.84, 0.045);
    add(group, box, materials.steel, w * 0.27, h - 0.24, face + side * 0.06, 0.26, 0.2, 0.14);
    add(group, box, lamp, w * 0.27, h - 0.24, face + side * 0.14, 0.19, 0.095, 0.045);
    return rib;
  }

  const profile = new THREE.Shape();
  profile.moveTo(0, 0);
  profile.lineTo(0, 0.64);
  profile.bezierCurveTo(0, 1.05, 0.22, 1.48, 0.89, 1.71);
  profile.lineTo(0.89, 1.48);
  profile.bezierCurveTo(0.41, 1.30, 0.20, 0.94, 0.20, 0.58);
  profile.lineTo(0.20, 0);
  profile.closePath();
  const vault = own(new THREE.ExtrudeGeometry(profile, {
    depth: 0.16, bevelEnabled: false, curveSegments: 7
  }).rotateY(-Math.PI / 2));
  return (object, group) => {
    if (object.type === 'muro') return wall(object, group);
    else if (['tuberia', 'reja'].includes(object.type)) {
      for (const mesh of group.children) skin(mesh, materials.steel);
    } else if (['suelo', 'canal_aguas', 'charco', 'rejilla_paso'].includes(object.type)) group.visible = false;
  };
}
