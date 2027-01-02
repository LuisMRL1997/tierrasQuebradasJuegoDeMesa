import * as THREE from 'three';
import { installAudio } from '../audio/index.mjs';
import { terrainAt, segmentHitsBox } from '../scenarios3d/collision.mjs';
import { explorationPresentation } from '../scenarios3d/exploration-presentation.mjs';
import { loadMap } from '../scenarios3d/registry.mjs';
import { createView } from '../scenarios3d/view.mjs';
import { cazalCombatants } from './cazal.mjs';
import { bindInput } from './input.mjs';
import { KITS } from './kits.mjs';
import { SESSION_ATTRIBUTES } from './loadout.mjs';
import { bindLoadoutPanel } from './loadout-panel.mjs';
import { realtimePresentation } from './presentation.mjs';
import { createSimulation } from './simulation.mjs';
import { createRealtimeStore, RealtimeSaveConflict } from './store.mjs';

const $ = id => document.getElementById(id);
const ITEM_NAMES = { potion: 'Poción', bread: 'Pan', water: 'Agua', rest: 'Descansar', repair: 'Reparar' };
const SOUND = {
  windup: 'combat.swing', dodge: 'combat.dodge', break: 'combat.armorbreak', death: 'combat.death', heal: 'combat.heal'
};
const KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4'];
const CHECKPOINT_SECONDS = 1;
const announce = text => { $('callout').textContent = text; };
const report = text => { $('status').textContent = text; };
const button = (parent, text) => {
  const item = document.createElement('button');
  item.type = 'button';
  item.textContent = text;
  parent.append(item);
  return item;
};

async function start() {
  const viewport = $('viewport');
  const footer = document.querySelector('footer');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const audio = installAudio(window, { button: true });
  const requested = new URLSearchParams(location.search).get('clase');
  const cls = Object.hasOwn(KITS, requested) ? requested : 'arcanista';
  const kit = KITS[cls];
  const store = createRealtimeStore(localStorage, cls, navigator.locks);
  $('class-name').textContent = kit.name;
  let saved;
  let invalidSave = false;
  try {
    saved = store.load();
  } catch (error) {
    report(`${error.message} Se conserva el guardado; los cambios de esta sesión no se escribirán.`);
    invalidSave = true;
  }
  const map = await loadMap('cazal-streets');
  const view = createView(viewport, { presentationFor: explorationPresentation });
  const visual = realtimePresentation(view, motion.matches, cls, document);
  const reducedEffects = $('reduced-effects');
  const setEffects = () => {
    const reduced = motion.matches || reducedEffects.checked;
    view.setEffects(reduced ? 'reduced' : 'full');
    visual.setReduced(reduced);
  };
  reducedEffects.addEventListener('change', setEffects);
  motion.addEventListener('change', setEffects);
  setEffects();
  let frame;
  let stopped = false;
  const spoken = new Set();
  let checkpoint;
  let pendingCheckpoint;
  const persist = async (snapshot = game.save()) => {
    if (invalidSave) return false;
    const next = JSON.stringify(snapshot);
    if (next === pendingCheckpoint?.next) return pendingCheckpoint.result;
    if (!pendingCheckpoint && next === checkpoint) return true;
    const result = store.save(snapshot).then(() => {
      checkpoint = next;
      return true;
    }).catch(error => {
      if (error instanceof RealtimeSaveConflict) {
        invalidSave = true;
        report(error.message);
      } else {
        report('No se pudo guardar el progreso experimental en este navegador.');
      }
      return false;
    }).finally(() => {
      if (pendingCheckpoint?.result === result) pendingCheckpoint = undefined;
    });
    pendingCheckpoint = { next, result };
    return result;
  };
  const game = createSimulation({
    map, spawn: map.spawns.find(point => point.id === 'plaza'), enemies: cazalCombatants(map, cls), save: saved,
    cls, weapon: kit.weapon, skills: kit.skills, initialBars: kit.bars,
    enableLoadout: true, attributes: SESSION_ATTRIBUTES,
    onEvent(event) {
      visual.event(event, game.time);
      if (event.kind === 'cast' && event.actor === 'hero') {
        if (event.skill !== 'basic') audio.cast(event.skill);
        persist();
      }
      if (event.kind === 'cast' && (event.skill === 'basic' || event.skill === 'enemy')) {
        audio.play(event.type === 'projectile' ? 'combat.shot' : 'combat.melee', { position: event.from });
      }
      if (event.kind === 'hit') {
        audio.play(!event.damage ? 'combat.armor' : event.critical ? 'combat.critical' : 'combat.damage', { position: event.at });
      }
      if (SOUND[event.kind]) audio.play(SOUND[event.kind], { position: event.at });
      if (event.kind === 'windup') {
        const actor = game.units.find(unit => unit.id === event.actor);
        if (actor.line && !spoken.has(actor.id)) {
          spoken.add(actor.id);
          announce(`${actor.name}: ${actor.line}`);
        }
      }
      if (event.kind === 'reward') {
        persist();
        announce(`Enemigo derrotado · ${event.coins} monedas. El sector queda despejado al guardar.`);
      }
      if (event.kind === 'recover' || (event.kind === 'hit' && event.target === 'hero')) persist();
      if (event.kind === 'death' && event.target === 'hero') {
        audio.play('combat.defeat');
        showDefeat();
      }
    }
  });
  if (game.loadoutWarning) {
    invalidSave = true;
    report(`${game.loadoutWarning} Se conserva el guardado; no se escribirán los cambios de esta sesión.`);
  }
  checkpoint = JSON.stringify(game.save());
  function showDefeat() {
    announce('Has caído en las calles de Cazal.');
    $('restart').hidden = false;
  }
  const dispose = () => {
    stopped = true;
    cancelAnimationFrame(frame);
    motion.removeEventListener('change', setEffects);
    visual.dispose();
    view.dispose();
  };
  window.addEventListener('pagehide', event => {
    persist();
    if (!event.persisted) dispose();
  });
  try {
    await visual.setHeroGear(game.hero, game.loadout);
    await Promise.all([view.show(map), visual.prepare(game.units)]);
  } catch (error) {
    if (!stopped) dispose();
    throw error;
  }
  if (stopped) return;
  view.setZoom(9);
  view.focus.set(game.hero.x, game.hero.y, game.hero.z);
  const skills = KEYS.map((key, index) => button($('skills'), key.at(-1)));
  const hotkeys = [...KEYS];
  const items = Object.fromEntries(Object.keys(ITEM_NAMES).map(key => [key, button($('items'), ITEM_NAMES[key])]));
  const assignments = skills.map((_, slot) => {
    const label = document.createElement('label');
    label.textContent = `Ranura ${slot + 1}`;
    const select = document.createElement('select');
    select.onchange = () => { if (game.assign(game.bar, slot, select.value)) persist(); };
    const input = document.createElement('input');
    input.value = String(slot + 1);
    input.maxLength = 1;
    input.setAttribute('aria-label', `Tecla de ranura ${slot + 1}`);
    input.onchange = () => {
      const key = input.value.toUpperCase();
      const code = /^[0-9]$/.test(key) ? `Digit${key}` : /^[A-Z]$/.test(key) ? `Key${key}` : '';
      if (!code || hotkeys.includes(code) || ['W', 'A', 'S', 'D', 'Q', 'R', 'F'].includes(key)) {
        input.value = hotkeys[slot].at(-1);
        return;
      }
      hotkeys[slot] = code;
      input.value = key;
    };
    label.append(select, input);
    $('assignments').append(label);
    return select;
  });
  const swap = () => {
    game.setBar((game.bar + 1) % game.bars.length);
    showBar();
  };
  function showBar() {
    $('bar').textContent = `Barra ${game.bar + 1}/${game.bars.length}`;
    assignments.forEach((select, slot) => { select.value = game.bars[game.bar][slot]; });
  }
  function showLearned() {
    const ids = game.loadout.learned;
    for (const select of assignments) {
      select.replaceChildren(...(ids.length ? ids.map(id => new Option(kit.skills[id].name, id)) : [new Option('Sin técnica', '')]));
      select.disabled = ids.length === 0;
    }
    showBar();
  }
  $('bar').onclick = swap;
  $('restart').onclick = async () => {
    const snapshot = game.save();
    delete snapshot.hero;
    if (await persist(snapshot)) {
      invalidSave = true;
      location.reload();
    }
  };
  const useItem = key => {
    if (game.recovery?.id === key) return game.cancelRecovery();
    game.recover(key);
  };
  for (const [key, item] of Object.entries(items)) item.onclick = () => useItem(key);
  const ray = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0));
  const pointer = new THREE.Vector2();
  const hit = new THREE.Vector3();
  const input = bindInput({
    viewport, stick: $('stick'), aimStick: $('aim-stick'), basic: $('basic'), skills, sprint: $('sprint'), hotkeys, swap, useItem,
    fire: game.request, blocked: () => $('loadout').open,
    getAim(x, y) {
      const box = viewport.getBoundingClientRect();
      pointer.set((x - box.left) * 2 / box.width - 1, 1 - (y - box.top) * 2 / box.height);
      ray.setFromCamera(pointer, view.camera);
      ground.constant = -game.hero.y;
      return ray.ray.intersectPlane(ground, hit) && { x: hit.x - game.hero.x, z: hit.z - game.hero.z };
    },
    screenVector: (x, z) => ({ x: (x + z) * Math.SQRT1_2, z: (z - x) * Math.SQRT1_2 })
  });
  const equipmentDialog = $('loadout');
  bindLoadoutPanel({
    dialog: equipmentDialog, open: $('open-loadout'), game, cls, attributes: SESSION_ATTRIBUTES, skills: kit.skills,
    onOpen() {
      game.suspend();
      input.clear();
    },
    onApply(old, next) {
      showLearned();
      readout();
      if (['weapon', 'armor', 'offhand'].some(key => old[key] !== next[key])) {
        visual.setHeroGear(game.hero, next).catch(() => report('No se pudo mostrar el nuevo equipo en 3D.'));
      }
      persist();
    }
  });
  const readout = () => {
    const { hero, recovery } = game;
    for (const [id, max] of [['hp', 'maxHp'], ['fv', 'maxFv'], ['stamina', 'maxStamina']]) {
      $(id).max = hero[max];
      $(id).value = hero[id];
      $(id).title = `${Math.ceil(hero[id])}/${Math.ceil(hero[max])}`;
    }
    $('coins').textContent = `${game.coins} monedas · ${game.units.filter(unit => unit.team === 'enemy' && unit.hp > 0).length} rivales`;
    $('armor').textContent = `Armadura: ${hero.durability}/${hero.maxDurability} · Salvamentos: ${hero.savedAt.filter(at => at <= game.time).length}`;
    const resource = game.classResource;
    $('class-resource').textContent = `${resource.name}: ${resource.value}/${resource.max}`;
    $('progress').hidden = !recovery;
    if (recovery) $('progress').value = (game.time - recovery.start) / (recovery.end - recovery.start);
    game.bars[game.bar].forEach((id, index) => {
      const skill = kit.skills[id];
      const wait = Math.max(0, (hero.cooldowns[id] ?? 0) - game.time);
      const cost = [skill?.fv && `${skill.fv} FV`, skill?.resource && `${skill.resource} ${resource.name}`].filter(Boolean).join(' + ');
      const text = skill ? `${hotkeys[index].at(-1)} · ${skill.name} · ${wait > 0 ? wait.toFixed(1) + ' s' : cost}`
        : `${hotkeys[index].at(-1)} · Sin técnica`;
      if (skills[index].textContent !== text) skills[index].textContent = text;
      skills[index].disabled = !skill;
      skills[index].dataset.wait = String(!skill || wait > 0 || hero.fv < skill.fv || resource.value < (skill.resource ?? 0) || Boolean(recovery));
    });
    for (const [key, item] of Object.entries(items)) {
      item.textContent = recovery?.id === key ? `Cancelar ${ITEM_NAMES[key]}` : key === 'rest' ? ITEM_NAMES[key]
        : `${ITEM_NAMES[key]} ×${game.inventory[key]}`;
    }
  };
  showLearned();
  readout();
  announce('Explora Cazal. Mantén a los rivales a distancia o esquiva su ataque al ver la señal roja.');
  if (game.hero.hp <= 0) showDefeat();
  audio.music.set('scenario', { id: map.id });
  footer.inert = false;
  let last;
  let lastHud = -1;
  let lastCheckpoint = game.time;
  let fighting = false;
  let visible = !document.hidden;
  document.addEventListener('visibilitychange', () => {
    visible = !document.hidden;
    last = undefined;
    game.suspend();
    if (!visible) persist();
  });
  function tick(now) {
    const elapsed = last === undefined ? 0 : (now - last) / 1000;
    last = equipmentDialog.open ? undefined : now;
    if (visible && !equipmentDialog.open) {
      game.setIntent(input.read());
      input.flush();
      game.advance(elapsed);
      if (game.time - lastCheckpoint >= CHECKPOINT_SECONDS) {
        lastCheckpoint = game.time;
        persist();
      }
      const active = game.units.some(unit => unit.windup);
      if (active !== fighting) {
        fighting = active;
        audio.music.set('combat', active ? { cls, intensity: 0.5 } : null);
      }
      if (now - lastHud >= 90) {
        readout();
        lastHud = now;
      }
      const dt = Math.min(0.05, elapsed);
      view.focus.lerp(new THREE.Vector3(game.hero.x, terrainAt(map, game.hero.x, game.hero.z).elevation, game.hero.z),
        Math.min(1, dt * 9));
      const shake = visual.draw(game, dt);
      view.render(dt, camera => {
        const from = camera.position.toArray();
        const to = [game.hero.x, game.hero.y + 0.65, game.hero.z];
        for (const item of view.built.occluders) view.built.fade(item, segmentHitsBox(from, to, item.min, item.max));
      }, { cameraOffsetX: shake });
    }
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
}

start().catch(error => {
  announce('No se pudo iniciar Cazal en tiempo real.');
  report(error.message);
});
