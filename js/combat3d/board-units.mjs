import * as THREE from 'three';
import { createCharacterAssembler } from '../characters3d/assembler.mjs';
import { createCreatureAssembler } from '../creatures3d/assembler.mjs';
import { AnimationPlaybackController } from '../animations3d/playback-controller.mjs';
import { idleClip } from './animation-bridge.mjs';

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
    const setHealth = hp => {
      health.max = Math.max(1, data.max, hp);
      health.value = Math.max(0, hp);
      health.setAttribute('aria-label', `${hp}/${health.max} PS`);
      label.title = `${name.textContent} · ${hp}/${health.max} PS`;
    };
    let assembler;
    let model;
    let mixer;
    let controller;
    let height;
    try {
      if (data.kind !== 'provisional') {
        assembler = data.kind === 'hero'
          ? await createCharacterAssembler({ loader, variant: data.variant })
          : await createCreatureAssembler({ loader, family: data.anatomy });
        await assembler.apply(data.config);
        model = assembler.model;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const factor = data.kind === 'hero' ? 0.96 / size.y : 0.94 / Math.max(size.x, size.z, size.y);
        model.scale.multiplyScalar(factor);
        height = Math.max(0.52, size.y * factor) + 0.11;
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
      assembler?.dispose();
      throw error;
    }
    root.add(model);
    return { root, model, base, label, height, setHealth, assembler, mixer, controller, data, signature };
  }

  async function sync(descriptions) {
    const request = ++revision;
    const batch = await Promise.allSettled(descriptions.map(data => {
      const signature = JSON.stringify([data.kind, data.config, data.variant, data.name, data.max]);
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

  function layout(camera, width, height) {
    for (const unit of units.values()) {
      const { x, z } = unit.root.position;
      position.set(x, unit.height, z).project(camera);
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
