import * as THREE from 'three';

const WARNING = '#ff613b';
const HIT = '#ff9b7e';
const CRITICAL = '#ffdf78';
const ARMOR = '#a8dbff';
const HEAL = '#acf39b';
const NUMBER_LIFETIME = 0.85;
const PULSE_LIFETIME = 0.18;

function warningMesh({ type, aim, angle, length, from }) {
  const geometry = new THREE.BufferGeometry();
  const points = [];
  let outline;
  if (type === 'arc') {
    const heading = Math.atan2(aim.x, aim.z);
    const edge = index => {
      const theta = heading + angle * (index / 10 - 1);
      return [Math.sin(theta) * length, 0, Math.cos(theta) * length];
    };
    for (let index = 0; index < 20; index++) points.push(0, 0, 0, ...edge(index), ...edge(index + 1));
    outline = [[0, 0, 0], ...Array.from({ length: 21 }, (_, index) => edge(index))];
  } else {
    const width = 0.28;
    const left = [aim.z * width, 0, -aim.x * width];
    const right = [-left[0], 0, -left[2]];
    const end = point => [point[0] + aim.x * length, 0, point[2] + aim.z * length];
    points.push(...left, ...right, ...end(right), ...left, ...end(right), ...end(left));
    outline = [left, right, end(right), end(left)];
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const material = new THREE.MeshBasicMaterial({
    color: WARNING, opacity: 0.52, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -1
  });
  const mesh = new THREE.Mesh(geometry, material);
  const border = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(outline.map(point => new THREE.Vector3(...point))),
    new THREE.LineBasicMaterial({ color: '#ffad76', transparent: true, opacity: 0.9, depthWrite: false })
  );
  mesh.add(border);
  mesh.position.set(from.x, from.y + 0.1, from.z);
  return mesh;
}

function label(event, reduced, document) {
  const text = event.kind === 'heal' ? `+${Math.ceil(event.gain)}`
    : event.damage === 0 ? '0 · ARMADURA' : event.critical ? `${Math.ceil(event.damage)} · CRÍT.` : String(Math.ceil(event.damage));
  const color = event.kind === 'heal' ? HEAL : event.damage === 0 ? ARMOR : event.critical ? CRITICAL : HIT;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.width = 256;
  canvas.height = 64;
  ctx.font = 'bold 29px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#29141b';
  ctx.strokeText(text, 128, 32);
  ctx.fillStyle = color;
  ctx.fillText(text, 128, 32);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  sprite.position.set(event.at.x, event.at.y + 1.14, event.at.z);
  if (!reduced) sprite.position.y += 0.04;
  sprite.scale.set(1.65, 0.41, 1);
  return sprite;
}

function removeMesh(mesh) {
  mesh.removeFromParent();
  mesh.traverse(part => {
    part.geometry.dispose();
    part.material.dispose();
  });
}

function removeNumber(sprite) {
  sprite.removeFromParent();
  sprite.material.map.dispose();
  sprite.material.dispose();
}

export function createCombatFeedback(group, document, reduced) {
  const warnings = new Map();
  const numbers = [];
  const pulses = new Map();
  const pulseGeometry = new THREE.SphereGeometry(0.36, 8, 6);
  let shake = 0;

  function removePulse(target, pulse) {
    pulse.mesh.removeFromParent();
    pulse.mesh.material.dispose();
    pulses.delete(target);
  }

  return {
    setReduced(value) {
      reduced = value;
      if (reduced) shake = 0;
    },
    hit(event) {
      if (event.kind === 'hit' || event.gain > 0) {
        const sprite = label(event, reduced, document);
        if (sprite) {
          if (numbers.length >= 24) removeNumber(numbers.shift().sprite);
          group.add(sprite);
          numbers.push({ sprite, age: 0 });
        }
      }
      if (event.kind !== 'hit') return;
      const old = pulses.get(event.target);
      if (old) removePulse(event.target, old);
      const color = event.damage === 0 ? ARMOR : event.critical ? CRITICAL : HIT;
      const mesh = new THREE.Mesh(pulseGeometry, new THREE.MeshBasicMaterial({
        color, opacity: 0.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
      }));
      mesh.scale.y = 1.35;
      group.add(mesh);
      pulses.set(event.target, {
        mesh, age: 0, aim: event.impactAim,
        push: event.damage === 0 ? 0 : event.critical ? 0.18 : 0.09
      });
      if (!reduced && event.damage > 0 && (event.critical || event.damage >= 4)) shake = 0.14;
    },
    pose(unit, actor) {
      const pulse = pulses.get(unit.id);
      if (pulse) {
        const fraction = Math.max(0, 1 - pulse.age / PULSE_LIFETIME);
        if (!reduced && pulse.aim) {
          actor.root.position.x += pulse.aim.x * pulse.push * fraction;
          actor.root.position.z += pulse.aim.z * pulse.push * fraction;
        }
        pulse.mesh.position.copy(actor.root.position);
        pulse.mesh.position.y += 0.38;
        pulse.mesh.material.opacity = fraction * (reduced ? 0.2 : 0.45);
      }
      if (!reduced && unit.windup && unit.hp > 0) actor.root.rotation.x = -0.14;
    },
    draw(game, dt) {
      for (const [id, warning] of warnings) {
        if (game.units.some(unit => unit.id === id && unit.hp > 0 && unit.windup === warning.windup)) continue;
        removeMesh(warning.mesh);
        warnings.delete(id);
      }
      for (const unit of game.units) {
        if (!unit.windup || unit.hp <= 0) continue;
        const { windup } = unit;
        if (!warnings.has(unit.id)) {
          const mesh = warningMesh(windup);
          group.add(mesh);
          warnings.set(unit.id, { mesh, windup });
        }
        const progress = (game.time - windup.start) / (windup.due - windup.start);
        warnings.get(unit.id).mesh.material.opacity = reduced ? 0.55 : 0.34 + progress * 0.33;
      }
      for (const [id, pulse] of pulses) {
        pulse.age += dt;
        if (pulse.age >= PULSE_LIFETIME) removePulse(id, pulse);
      }
      for (let index = numbers.length - 1; index >= 0; index--) {
        const number = numbers[index];
        number.age += dt;
        if (number.age >= NUMBER_LIFETIME) {
          removeNumber(number.sprite);
          numbers.splice(index, 1);
        } else {
          if (!reduced) number.sprite.position.y += dt * 0.52;
          number.sprite.material.opacity = Math.min(1, (NUMBER_LIFETIME - number.age) * 4);
        }
      }
      shake = Math.max(0, shake - dt);
      return Math.sin(shake * 85) * shake * 0.24;
    },
    dispose() {
      for (const warning of warnings.values()) removeMesh(warning.mesh);
      for (const number of numbers) removeNumber(number.sprite);
      for (const [target, pulse] of pulses) removePulse(target, pulse);
      pulseGeometry.dispose();
    }
  };
}
