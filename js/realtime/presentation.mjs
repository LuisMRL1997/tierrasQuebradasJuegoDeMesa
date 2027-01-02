import * as THREE from 'three';
import { createAssetCache } from '../combat3d/asset-cache.mjs';
import { mergeAppearanceWithGear } from '../characters3d/appearance-contract.mjs';
import { createActor } from '../scenarios3d/actors.mjs';
import { createGameEffects } from '../vfx3d/catalog.mjs';
import { createVfxStage } from '../vfx3d/stage.mjs';
import { createCombatFeedback } from './combat-feedback.mjs';

const COLORS = {
  enemy: '#ff754e', basic: '#f5ce8b', acDis: '#ebbbff', acTeleport: '#8866ff',
  acPull: '#6ecdeb', acPush: '#ff9c5d', acVoid: '#a784f4', acVolley: '#ac90ff'
};
const position = ({ x, y = 0, z }, lift = 0) => new THREE.Vector3(x, y + lift, z);

const creatureAttack = { rat: 'rodent_attack', serpent: 'serpent_attack', sewerCrocodile: 'crocodile_attack' };
const creatureHit = { rat: 'rodent_hit', serpent: 'serpent_hit', sewerCrocodile: 'crocodile_hit' };

export function realtimePresentation(view, reduced, cls, document, appearance) {
  const loader = createAssetCache();
  const group = new THREE.Group();
  view.scene.add(group);
  const actors = new Map();
  const cues = new Map();
  const shots = new Map();
  const walls = new Map();
  const fading = [];
  const shotGeo = new THREE.SphereGeometry(0.08, 8, 6);
  const shotMaterials = ['#c9a7ff', '#ffc281'].map(color => new THREE.MeshBasicMaterial({ color }));
  const wallGeometry = new THREE.BoxGeometry(0.64, 0.95, 0.64);
  const wallMaterial = new THREE.MeshStandardMaterial({ color: '#83bcf0', emissive: '#182f65', roughness: 0.35 });
  const reticle = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(), 0.93, 0xffce93, 0.23, 0.17);
  group.add(reticle);
  const catalog = createGameEffects();
  const fx = createVfxStage({ scene: view.scene, getUnit: id => actors.get(id), quality: 'medium', reduced });
  const feedback = createCombatFeedback(group, document, reduced);
  let disposed = false;
  let heroModel;
  let gearRevision = 0;

  function place(unit, actor, turn = 1) {
    actor.root.position.set(unit.x, unit.y, unit.z);
    const yaw = actor.root.rotation.y;
    const delta = Math.atan2(unit.aim.x, unit.aim.z) - yaw;
    actor.root.rotation.set(0, yaw + Math.atan2(Math.sin(delta), Math.cos(delta)) * turn, 0);
  }

  async function add(unit) {
    const hero = unit.id === 'hero';
    actors.set(unit.id, null);
    try {
      const model = hero ? heroModel : unit.model;
      const actor = await createActor(model, loader, { hero });
      if (disposed || !actors.has(unit.id)) return actor.dispose();
      place(unit, actor);
      actor.mark(hero);
      actors.set(unit.id, actor);
      group.add(actor.root);
    } catch (error) {
      actors.delete(unit.id);
      throw error;
    }
  }

  function trace(event, color, duration, lift = 0.14) {
    const geometry = new THREE.BufferGeometry().setFromPoints([position(event.from, lift), position(event.to, lift)]);
    const material = new THREE.LineBasicMaterial({ color, transparent: true, depthWrite: false });
    const mesh = new THREE.Line(geometry, material);
    group.add(mesh);
    fading.push({ mesh, age: 0, duration });
  }

  function flash(at, color, radius, duration) {
    const geometry = new THREE.RingGeometry(radius * 0.76, radius, 24).rotateX(-Math.PI / 2);
    const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, depthWrite: false });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position(at, 0.09));
    group.add(mesh);
    fading.push({ mesh, age: 0, duration });
  }

  function remove(effect) {
    effect.mesh.removeFromParent();
    effect.mesh.geometry.dispose();
    effect.mesh.material.dispose();
  }

  return {
    prepare: units => Promise.all(units.map(add)),
    async setHeroGear(hero, { weapon, armor, offhand }) {
      heroModel = mergeAppearanceWithGear(appearance, { cls, weapon, offhand, gear: { armor } });
      const previous = actors.get(hero.id);
      if (!previous) return;
      const revision = ++gearRevision;
      const actor = await createActor(heroModel, loader, { hero: true });
      if (disposed || revision !== gearRevision) {
        actor.dispose();
        return;
      }
      place(hero, actor);
      actor.mark(true);
      actors.set(hero.id, actor);
      group.add(actor.root);
      previous.dispose();
    },
    setReduced(value) {
      reduced = value;
      feedback.setReduced(value);
      fx.configure({ reduced });
    },
    event(event, time) {
      const { kind, actor, target, skill, type, from, to, at } = event;
      if (kind === 'cast') {
        const color = COLORS[skill] ?? COLORS.basic;
        const enemy = skill === 'enemy';
        const physical = enemy || skill === 'basic';
        const name = physical && type === 'projectile' ? 'ranged_pistol_shoot' : physical ? 'melee_1h_slash_h' : 'cast_one_hand';
        cues.set(actor, { name, kind, end: time + 0.38 });
        if (type !== 'projectile') trace(event, color, 0.27, type === 'beam' ? 0.55 : 0.23);
        if (type === 'arc' || type === 'dash') flash(type === 'dash' ? to : from, color, 0.82, 0.36);
        if (!enemy && skill !== 'basic' && type !== 'projectile') {
          const effect = catalog.resolve(skill, 'generic:cast');
          fx.play(effect, { targets: [{ point: position(to, 0.35).toArray() }], source: actor, still: reduced });
        }
      } else if (kind === 'hit' || kind === 'dodge' || kind === 'break' || kind === 'heal') {
        const color = kind === 'dodge' ? '#8ff5f4' : kind === 'heal' ? '#adf07e' : event.critical ? '#ffe97d' : '#ff6b6b';
        flash(at, color, event.critical ? 0.52 : 0.32, 0.3);
        if (kind === 'hit' || kind === 'heal') feedback.hit(event);
        if (kind === 'hit') cues.set(target, { name: 'react_hit', kind, end: time + 0.25 });
      }
    },
    draw(game, dt) {
      const ids = new Set(game.units.map(unit => unit.id));
      for (const [id, actor] of actors) {
        if (ids.has(id)) continue;
        actor?.dispose();
        actors.delete(id);
        cues.delete(id);
      }
      for (const unit of game.units) {
        if (!actors.has(unit.id)) add(unit).catch(console.error);
        const actor = actors.get(unit.id);
        if (!actor) continue;
        const cue = cues.get(unit.id);
        place(unit, actor, reduced || unit.windup || (cue?.kind === 'cast' && cue.end > game.time) ? 1 : Math.min(1, dt * 24));
        const animation = cue?.kind === 'hit' ? creatureHit[unit.kind] : creatureAttack[unit.kind];
        const creature = creatureAttack[unit.kind]?.split('_')[0];
        const idle = creature ? `${creature}_idle` : 'idle';
        actor.play(unit.hp <= 0 ? creature ? `${creature}_death` : 'death'
          : unit.windup ? creature ? idle : 'combat_idle'
          : cue?.end > game.time ? animation ?? cue.name
          : unit.moving ? creature ? `${creature}_walk` : unit.running ? 'run' : 'walk' : idle);
        feedback.pose(unit, actor);
        actor.update(dt);
      }
      reticle.position.copy(position(game.hero, 0.1));
      reticle.setDirection(new THREE.Vector3(game.hero.aim.x, 0, game.hero.aim.z));
      reticle.visible = game.hero.hp > 0;
      const active = new Set();
      for (const shot of game.projectiles) {
        active.add(shot.id);
        if (!shots.has(shot.id)) {
          const mesh = new THREE.Mesh(shotGeo, shotMaterials[Number(shot.owner.team === 'enemy')]);
          shots.set(shot.id, mesh);
          group.add(mesh);
        }
        shots.get(shot.id).position.copy(position(shot.position, 0.49));
      }
      for (const [id, mesh] of shots) if (!active.has(id)) {
        mesh.removeFromParent();
        shots.delete(id);
      }
      const barriers = new Set(game.barriers.map(wall => wall.id));
      for (const wall of game.barriers) {
        if (walls.has(wall.id)) continue;
        const mesh = new THREE.Mesh(wallGeometry, wallMaterial);
        mesh.position.copy(position(wall, 0.475));
        walls.set(wall.id, mesh);
        group.add(mesh);
      }
      for (const [id, mesh] of walls) if (!barriers.has(id)) {
        mesh.removeFromParent();
        walls.delete(id);
      }
      for (let index = fading.length - 1; index >= 0; index--) {
        const effect = fading[index];
        effect.age += dt;
        if (effect.age >= effect.duration) {
          remove(effect);
          fading.splice(index, 1);
        } else effect.mesh.material.opacity = 1 - effect.age / effect.duration;
      }
      fx.update(dt, dt);
      return feedback.draw(game, dt);
    },
    dispose() {
      disposed = true;
      for (const actor of actors.values()) actor?.dispose();
      for (const effect of fading) remove(effect);
      reticle.dispose();
      shotGeo.dispose();
      for (const material of shotMaterials) material.dispose();
      wallGeometry.dispose();
      wallMaterial.dispose();
      fx.dispose();
      feedback.dispose();
      group.removeFromParent();
      loader.dispose();
    }
  };
}
