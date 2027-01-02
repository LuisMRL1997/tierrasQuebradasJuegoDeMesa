import * as THREE from 'three';
import { createCharacterAssembler } from '../characters3d/assembler.mjs';
import { createCreatureAssembler } from '../creatures3d/assembler.mjs';
import { createMonsterAssembler } from '../monsters3d/assembler.mjs';
import { createPartAttachments } from '../monsters3d/part-attachments.mjs';
import { AnimationPlaybackController } from '../animations3d/playback-controller.mjs';
import { healthColor } from '../ui/health-color.mjs';
import { idleClip } from './animation-bridge.mjs';

const addonPalette = { primary: '#A6824C', secondary: '#3E3528', accent: '#D99438', glow: '#8CF2C8' };

// Los monstruos conservan su envergadura relativa sin salirse de la casilla.
function scaleFor(kind, size) {
  if (kind === 'hero') return 0.96 / size.y;
  const widest = Math.max(size.x, size.z);
  if (kind === 'creature') return 0.94 / Math.max(widest, size.y);
  return Math.min(Math.max(0.55, 0.55 / Math.max(widest, size.y)), 0.98 / widest, 1.45 / size.y);
}

export function createUnits(group, labels, loader) {
  const units = new Map();
  const ring = new THREE.RingGeometry(0.29, 0.37, 32).rotateX(-Math.PI / 2);
  const pawn = new THREE.CylinderGeometry(0.21, 0.29, 0.58, 6);
  const crown = new THREE.OctahedronGeometry(0.22);
  const materials = new Map();
  const position = new THREE.Vector3();
  let revision = 0;

  function surface(color) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color }));
    return materials.get(color);
  }

  function remove(unit) {
    unit.root.removeFromParent();
    unit.label.remove();
    unit.mixer?.stopAllAction();
    unit.mixer?.uncacheRoot(unit.model);
    unit.addons?.clear();
    unit.assembler?.dispose();
  }

  async function build(data, signature) {
    const root = new THREE.Group();
    const base = new THREE.Mesh(ring, surface(data.color));
    base.position.y = 0.014;
    root.add(base);
    const label = labels.ownerDocument.createElement('div');
    label.className = 'combat3d-label';
    label.dataset.unit = data.id;
    label.dataset.kind = data.kind;
    label.style.setProperty('--unit-color', data.color);
    const name = labels.ownerDocument.createElement('span');
    name.textContent = data.name;
    if (data.kind === 'provisional') name.setAttribute('aria-label', `${data.name} · Provisional`);
    label.append(name);
    const health = labels.ownerDocument.createElement('meter');
    label.append(health);
    let displayedHp;
    const setHealth = hp => {
      if (hp === displayedHp) return;
      displayedHp = hp;
      health.max = Math.max(1, data.max, hp);
      health.value = Math.max(0, hp);
      health.style.setProperty('--health-color', healthColor(health.value, health.max));
      health.setAttribute('aria-label', `${hp}/${health.max} PS`);
      label.title = `${name.textContent} · ${hp}/${health.max} PS`;
    };
    let assembler;
    let addons;
    let model;
    let mixer;
    let controller;
    let height;
    try {
      if (data.kind !== 'provisional') {
        if (data.kind === 'hero') assembler = await createCharacterAssembler({ loader });
        else if (data.kind === 'monster') assembler = await createMonsterAssembler({ loader });
        else assembler = await createCreatureAssembler({ loader, family: data.anatomy });
        await assembler.apply(data.config);
        model = assembler.model;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const factor = scaleFor(data.kind, size);
        model.scale.multiplyScalar(factor);
        height = Math.max(0.52, size.y * factor) + 0.11;
        if (data.addons?.length) {
          addons = createPartAttachments({ loader });
          addons.attach(await addons.fetchParts(data.addons),
            name => assembler.skeleton.bones.find(bone => bone.name === name), { palette: addonPalette, finish: 'metal' });
        }
        mixer = new THREE.AnimationMixer(model);
        controller = new AnimationPlaybackController({ THREE, mixer, existingClips: assembler.animations });
        controller.play(idleClip(data));
      } else {
        model = new THREE.Group();
        const body = new THREE.Mesh(pawn, surface(data.color));
        body.position.y = 0.29;
        const head = new THREE.Mesh(crown, surface('#f1d2a3'));
        head.position.y = 0.62;
        model.add(body, head);
        height = 0.84;
      }
    } catch (error) {
      addons?.clear();
      assembler?.dispose();
      throw error;
    }
    root.add(model);
    return { root, model, base, label, height, setHealth, assembler, addons, mixer, controller, data, signature };
  }

  async function sync(descriptions) {
    const request = ++revision;
    const batch = await Promise.allSettled(descriptions.map(data => {
      const signature = JSON.stringify([data.kind, data.config, data.addons, data.name, data.max]);
      const current = units.get(data.id);
      return current?.signature === signature ? current : build(data, signature);
    }));
    if (request !== revision || batch.some(result => result.status === 'rejected')) {
      for (const result of batch) {
        if (result.status === 'fulfilled' && units.get(result.value.data.id) !== result.value) remove(result.value);
      }
      if (request === revision) throw batch.find(result => result.status === 'rejected').reason;
      return;
    }
    const next = new Map(batch.map(result => [result.value.data.id, result.value]));
    for (const [id, unit] of units) if (next.get(id) !== unit) remove(unit);
    units.clear();
    descriptions.forEach((data, index) => {
      const unit = batch[index].value;
      unit.data = data;
      unit.root.position.set(data.x, 0, data.y);
      unit.root.visible = true;
      unit.root.userData.tile = `${data.x},${data.y}`;
      unit.label.hidden = false;
      unit.label.dataset.tile = unit.root.userData.tile;
      unit.base.material = surface(data.active ? '#fff0ac' : data.color);
      unit.base.scale.setScalar(data.active ? 1.22 : 1);
      unit.setHealth(data.hp);
      if (!unit.root.parent) {
        unit.root.rotation.y = data.side === 'enemy' ? 0 : Math.PI;
        group.add(unit.root);
        labels.append(unit.label);
      }
      units.set(data.id, unit);
    });
  }

  let lastCamera;
  let lastWidth;
  let lastHeight;
  function layout(camera, width, height, cameraVersion) {
    const changed = lastCamera !== cameraVersion || lastWidth !== width || lastHeight !== height;
    lastCamera = cameraVersion;
    lastWidth = width;
    lastHeight = height;
    for (const unit of units.values()) {
      const { x, y, z } = unit.root.position;
      if (!changed && unit.labelX === x && unit.labelY === y && unit.labelZ === z) continue;
      unit.labelX = x;
      unit.labelY = y;
      unit.labelZ = z;
      position.set(x, unit.height + y, z).project(camera);
      unit.label.style.left = `${(position.x + 1) * width / 2}px`;
      unit.label.style.top = `${(1 - position.y) * height / 2}px`;
      unit.label.style.zIndex = String(Math.round((1 - position.z) * 500));
    }
  }

  return {
    units, sync, layout,
    dispose() {
      revision++;
      for (const unit of units.values()) remove(unit);
      units.clear();
      ring.dispose();
      pawn.dispose();
      crown.dispose();
      for (const material of materials.values()) material.dispose();
    }
  };
}
