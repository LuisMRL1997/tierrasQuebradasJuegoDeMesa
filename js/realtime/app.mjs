import * as THREE from 'three';
import { installAudio } from '../audio/index.mjs';
import { terrainAt, segmentHitsBox } from '../scenarios3d/collision.mjs';
import { explorationPresentation } from '../scenarios3d/exploration-presentation.mjs';
import { loadMap } from '../scenarios3d/registry.mjs';
import { createView } from '../scenarios3d/view.mjs';
import { cazalCombatants } from './cazal.mjs';
import { CAZAL_START, createCampaign, crossPortal, nearbyAction, surveyCampaign } from './campaign.mjs';
import { open, choose } from '../exploration/story.mjs';
import { EXIT_FLAG, EXIT_TEXT, isRegionExit, merchantStock } from '../exploration/region-encounters.mjs';
import { applyEffects } from '../exploration/conditions.mjs';
import { rollLoot } from '../campaign/loot-roll.mjs';
import { awardVictory, effectiveAttributes, grantLoot, newProgress, rewardQuests, takeSecret } from './campaign-rewards.mjs';
import { merchantOffers, trade } from './merchant.mjs';
import { ATTRIBUTE_LABELS } from './character.mjs';
import { mapGeometry } from '../exploration/map-geometry.mjs';
import { fogWindows, surveyedTiles } from '../exploration/spatial-discovery.mjs';
import { drawGround, svg } from '../ui/map-drawing.mjs';
import { QUESTS } from '../data/quests.mjs';
import { questProgress } from '../exploration/quest-progress.mjs';
import { XP_PER_LEVEL } from '../campaign/experience.mjs';
import { chooseCharacter } from './creator.mjs';
import { createCombatAlerts } from './combat-alerts.mjs';
import { bindInput } from './input.mjs';
import { KITS } from './kits.mjs';
import { bindLoadoutPanel } from './loadout-panel.mjs';
import { defaultLoadout, ownsLoadout, startingEquipment } from './loadout.mjs';
import { realtimePresentation } from './presentation.mjs';
import { createSimulation } from './simulation.mjs';
import { THROW_ACTIONS } from './throwables.mjs';
import { RealtimeSaveConflict } from './store.mjs';
import { realtimeLibrary, showRealtimeLibrary } from './library.mjs';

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
  const query = new URLSearchParams(location.search);
  const requested = query.get('clase');
  const library = realtimeLibrary(localStorage, navigator.locks);
  if (query.has('partidas')) {
    showRealtimeLibrary($('rt-library'), library, path => location.assign(path), text => window.confirm(text));
    return;
  }
  const fresh = query.has('nueva');
  const slot = fresh ? crypto.randomUUID() : query.get('partida') ?? library.last ?? 'anterior';
  const store = library.open(slot);
  const reportFullStorage = () => report('El almacenamiento está lleno. Se conserva el guardado anterior.');
  const saved = await store.loadForPlay(reportFullStorage);
  let invalidSave = false;
  const character = saved.character ?? await chooseCharacter($('creator'), requested, async hero => {
    await store.save({ character: hero, defeated: [], coins: 0, campaign: createCampaign(hero.name),
      progress: { ...newProgress(), equipmentOwnership: true } });
  });
  if (!library.select(slot)) reportFullStorage();
  if (slot !== 'anterior' || query.has('partida')) history.replaceState(null, '', `?partida=${slot}`);
  const { cls, name, appearance } = character;
  const progress = saved.progress ?? { ...newProgress(), equipmentOwnership: true };
  const attributes = effectiveAttributes(character, progress);
  const kit = KITS[cls];
  const initialEquipment = startingEquipment(character.equipment ?? defaultLoadout(cls, character.attributes, kit.skills));
  const ownsEquipment = next => ownsLoadout(next, initialEquipment, progress.loot);
  if (saved.loadout) {
    const kitAtLoad = saved.loadout;
    kitAtLoad.relics = kitAtLoad.relics.filter(key => progress.loot.some(item => item.category === 'relic' && item.key === key));
    for (const slot of ['gloves', 'boots']) {
      if (kitAtLoad[slot] && !progress.loot.some(item => item.category === 'gear' && item.key === `accessory:${kitAtLoad[slot]}`)) delete kitAtLoad[slot];
    }
    const candidates = { weapon: `weapon:${kitAtLoad.weapon}`, armor: `armor:${kitAtLoad.armor}` };
    for (const [slot, key] of Object.entries(candidates)) {
      if (slot === 'armor' && kitAtLoad.armor === 0) continue;
      if (!progress.loot.some(item => item.category === 'gear' && item.key === key)) kitAtLoad[slot] = initialEquipment[slot];
    }
    if (kitAtLoad.offhand !== 'none' && !progress.loot.some(item => item.category === 'gear'
      && item.key === `offhand:${kitAtLoad.offhand}`)) kitAtLoad.offhand = initialEquipment.offhand;
  }
  $('class-name').textContent = `${name} · ${kit.name}`;
  let campaign = saved.campaign ?? createCampaign(name);
  const map = await loadMap(campaign.scenario);
  $('scenario-title').textContent = map.name;
  const view = createView(viewport, { presentationFor: explorationPresentation });
  const visual = realtimePresentation(view, motion.matches, cls, document, appearance);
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
  const combatAlert = createCombatAlerts({ cls, appearance, now: () => performance.now() });
  let checkpoint;
  let pendingCheckpoint;
  const snapshotGame = () => ({ ...game.save(), character, campaign, progress });
  const persist = async (snapshot = snapshotGame()) => {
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
    map, spawn: map.spawns.find(point => point.id === 'plaza') ?? map.spawns[0],
    enemies: cazalCombatants(map, progress.level), save: saved,
    cls, weapon: kit.weapon, skills: kit.skills, initialBars: kit.bars,
    enableLoadout: true, attributes, initialEquipment, ownsEquipment,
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
      const alert = combatAlert(event, game.units.find(unit => unit.id === (event.actor ?? event.target)), game.hero, game.time);
      if (alert) announce(alert);
      if (event.kind === 'reward') {
        const { state, experience } = awardVictory(progress, campaign, event.encounter, event.reward);
        campaign = state;
        const loot = experience && event.reward.loot ? grantLoot(progress, game, rollLoot(event.reward.loot, Math.random)) : null;
        if (loot) refreshAttributes();
        const level = experience?.levels ? ` · Nivel ${progress.level}` : '';
        persist();
        announce(`Encuentro superado · ${event.coins} monedas · ${experience?.xp ?? 0} PX${level}${loot ? ` · ${loot}` : ''}`);
      }
      if (event.kind === 'recover' || (event.kind === 'hit' && event.target === 'hero')) persist();
      if (event.kind === 'death' && event.target === 'hero') {
        audio.play('combat.defeat');
        showDefeat();
        persist();
      }
    }
  });
  function refreshAttributes() {
    Object.assign(attributes, effectiveAttributes(character, progress));
    game.equip(game.loadout);
  }
  if (game.loadoutWarning) {
    invalidSave = true;
    report(`${game.loadoutWarning} Se conserva el guardado; no se escribirán los cambios de esta sesión.`);
  }
  checkpoint = JSON.stringify(snapshotGame());
  function showDefeat() {
    announce(`Has caído en ${map.name}.`);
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
    select.onchange = () => {
      if (game.assign(game.bar, slot, select.value)) persist();
      else select.value = game.bars[game.bar][slot];
    };
    const input = document.createElement('input');
    input.value = String(slot + 1);
    input.maxLength = 1;
    input.setAttribute('aria-label', `Tecla de ranura ${slot + 1}`);
    input.onchange = () => {
      const key = input.value.toUpperCase();
      const code = /^[0-9]$/.test(key) ? `Digit${key}` : /^[A-Z]$/.test(key) ? `Key${key}` : '';
      if (!code || hotkeys.includes(code) || ['W', 'A', 'S', 'D', 'E', 'Q', 'R', 'F'].includes(key)) {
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
    const ids = [...game.loadout.learned, ...Object.keys(THROW_ACTIONS)];
    for (const select of assignments) {
      select.replaceChildren(...ids.map(id => new Option((kit.skills[id] ?? THROW_ACTIONS[id]).name, id)));
      select.disabled = ids.length === 0;
    }
    showBar();
  }
  $('bar').onclick = swap;
  $('restart').onclick = async () => {
    const snapshot = snapshotGame();
    delete snapshot.hero;
    snapshot.combat.heroStatus = {};
    snapshot.combat.grenades = [];
    snapshot.campaign = { ...campaign, scenario: CAZAL_START };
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
  const equipmentDialog = $('loadout');
  const storyDialog = $('story-dialog');
  let crossing = false;
  const paused = () => equipmentDialog.open || storyDialog.open || crossing;
  const input = bindInput({
    viewport, stick: $('stick'), aimStick: $('aim-stick'), basic: $('basic'), skills, sprint: $('sprint'), hotkeys, swap, useItem,
    fire: game.request, blocked: paused,
    getAim(x, y) {
      const box = viewport.getBoundingClientRect();
      pointer.set((x - box.left) * 2 / box.width - 1, 1 - (y - box.top) * 2 / box.height);
      ray.setFromCamera(pointer, view.camera);
      ground.constant = -game.hero.y;
      if (!ray.ray.intersectPlane(ground, hit)) return;
      const dx = hit.x - game.hero.x;
      const z = hit.z - game.hero.z;
      return { x: dx, z, distance: Math.hypot(dx, z) };
    },
    screenVector: (x, z) => ({ x: (x + z) * Math.SQRT1_2, z: (z - x) * Math.SQRT1_2 })
  });
  bindLoadoutPanel({
    dialog: equipmentDialog, open: $('open-loadout'), game, cls, attributes, skills: kit.skills,
    rewards: () => progress.loot, initial: initialEquipment,
    canEquip(next) {
      if (game.inCombat) return 'No puedes cambiar el equipo ni las técnicas durante el combate.';
      return next.talent && !progress.talents.includes(next.talent) && !progress.tp
        ? 'Necesitas un punto de talento para aprenderlo.' : '';
    },
    onOpen() {
      game.suspend();
      input.clear();
    },
    onApply(old, next) {
      if (next.talent && !progress.talents.includes(next.talent)) {
        progress.tp--;
        progress.talents.push(next.talent);
      }
      showLearned();
      readout();
      if (['weapon', 'armor', 'offhand'].some(key => old[key] !== next[key])) {
        visual.setHeroGear(game.hero, next).catch(() => report('No se pudo mostrar el nuevo equipo en 3D.'));
      }
      persist();
    }
  });
  const action = $('world-action');
  function showPage(page, select) {
    $('story-title').textContent = page.title;
    $('story-text').textContent = page.text ?? '';
    const options = $('story-options');
    options.replaceChildren();
    for (const option of page.options ?? []) {
      button(options, option.text).onclick = () => select(option);
    }
    if (!storyDialog.open) {
      game.suspend();
      input.clear();
      storyDialog.showModal();
    }
  }
  const currentAction = () => game.hero.hp > 0 && nearbyAction(campaign, map, game.hero);
  async function interact() {
    if (paused()) return;
    const target = currentAction();
    if (!target) return;
    const { item } = target;
    if (target.kind === 'transition') {
      if (isRegionExit(map.id, item.id)) {
        campaign = applyEffects(campaign, [`set:${EXIT_FLAG}`]);
        persist();
        return showPage({ title: item.prompt, text: EXIT_TEXT });
      }
      crossing = true;
      let leaving = false;
      game.suspend();
      input.clear();
      try {
      const next = await crossPortal(campaign, map, item, loadMap);
        if (!next.state) return showPage({ title: item.prompt, text: next.text });
        if (pendingCheckpoint) await pendingCheckpoint.result;
        const snapshot = snapshotGame();
        snapshot.campaign = next.state;
        snapshot.combat.grenades = [];
        Object.assign(snapshot.hero, { x: next.spawn.x, z: next.spawn.z });
        if (await persist(snapshot)) {
          leaving = true;
          invalidSave = true;
          location.reload();
        }
      } catch (error) {
        report(error.message);
      } finally {
        if (!leaving) crossing = false;
      }
      return;
    }
    const secret = takeSecret(progress, campaign, map, item, game);
    if (secret) {
      campaign = secret.state;
      refreshAttributes();
      persist();
      return showPage({ title: item.title, text: secret.text });
    }
    const render = page => {
      const options = [...page.options];
      if (item.kind === 'merchant') options.push({ text: 'Ver la mercancía', shop: true });
      if (item.kind === 'rest') options.push({ text: 'Descansar y reponer fuerzas', rest: true });
      showPage({ ...page, options }, option => {
        if (option.shop) return shop(item);
        if (option.rest) {
          storyDialog.close();
          game.recover('rest');
          return;
        }
        const result = choose(campaign, item, option);
        const rewards = rewardQuests(progress, campaign, result.state, game);
        campaign = result.state;
        if (rewards.length) {
          refreshAttributes();
          announce(`Recompensa: ${rewards.join(', ')}`);
        }
        persist();
        if (result.page) render(result.page);
        else storyDialog.close();
      });
    };
    const result = open(campaign, map, item);
    campaign = result.state;
    persist();
    render(result.page);
  }
  $('journal').onclick = function journal() {
    const options = Object.entries(campaign.quests).map(([key, status]) => {
      const goal = questProgress(campaign, key);
      return `${QUESTS[key].title} · ${status === 'done' ? 'Completada' : goal ? `${goal.done}/${goal.total} ${goal.unit}` : QUESTS[key].goal}`;
    });
    const choices = progress.upgrade ? Object.entries(ATTRIBUTE_LABELS).map(([id, label]) => ({
      id, text: `Subir ${label} (+1)`
    })) : [];
    showPage({ title: 'Diario de Cazal', text: [
      `Nivel ${progress.level} · ${progress.experience?.partial ?? 0}/${XP_PER_LEVEL} PX · ${progress.upgrade} puntos de atributo · ${progress.tp} puntos de talento`,
      ...options
    ].join('\n'), options: choices }, ({ id }) => {
      if (!progress.upgrade || game.hero.hp <= 0) return;
      progress.upgrade--;
      progress.bonuses[id] = (progress.bonuses[id] ?? 0) + 1;
      refreshAttributes();
      persist();
      journal();
    });
  };
  $('map-button').onclick = () => {
    showPage({ title: map.name, text: 'Plano de la zona explorada.' });
    const { width, depth } = map.size;
    const plan = svg(document, 'svg', { viewBox: `${-width / 2} ${-depth / 2} ${width} ${depth}`, id: 'rt-map',
      role: 'img', 'aria-label': 'Plano de la zona explorada' });
    const marker = svg(document, 'circle', { cx: game.hero.x, cy: game.hero.z, r: Math.max(width, depth) / 100, fill: '#ffcc79' });
    plan.append(drawGround(document, mapGeometry(map), fogWindows(surveyedTiles(campaign, map))), marker);
    $('story-options').append(plan);
  };
  function shop(item, message = '') {
    const offers = merchantOffers(merchantStock(map.id, item.id));
    const options = offers.flatMap(offer => [
      { text: `Comprar ${offer.name} · ${offer.price} monedas`, offer, action: 'buy' },
      ...(offer.kind === 'item' && game.inventory[offer.key] ? [{
        text: `Vender ${offer.name} · ${Math.max(1, Math.floor(offer.price / 2))} monedas`, offer, action: 'sell'
      }] : [])
    ]);
    if (item.id === 'herrero') options.push({
      text: 'Reparar armadura · 3 monedas', offer: { price: 3 }, action: 'repair'
    });
    showPage({ title: item.title, text: `${game.coins} monedas. ${message}`, options }, ({ offer, action: verb }) => {
      const result = trade(game, progress, offer, verb);
      persist();
      shop(item, result);
    });
  }
  action.onclick = interact;
  window.addEventListener('keydown', event => {
    if (event.code === 'KeyE' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey
        && !event.target.closest?.('input, select, textarea')) interact();
  });
  const readout = () => {
    const { hero, recovery } = game;
    for (const [id, max] of [['hp', 'maxHp'], ['fv', 'maxFv'], ['stamina', 'maxStamina']]) {
      $(id).max = hero[max];
      $(id).value = hero[id];
      $(id).title = `${Math.ceil(hero[id])}/${Math.ceil(hero[max])}`;
    }
    $('coins').textContent = `${game.coins} monedas · ${game.units.filter(unit => unit.team === 'enemy' && unit.hp > 0).length} rivales`;
    $('experience').textContent = `Nv. ${progress.level} · ${progress.experience?.partial ?? 0}/${XP_PER_LEVEL} PX`;
    const target = currentAction();
    action.hidden = !target;
    if (target) action.textContent = `${target.item.prompt} (E)`;
    $('armor').textContent = `Armadura: ${hero.durability}/${hero.maxDurability} · Salvamentos: ${hero.savedAt.filter(at => at <= game.time).length}`;
    const resource = game.classResource;
    $('class-resource').textContent = `${resource.name}: ${resource.value}/${resource.max}`;
    $('progress').hidden = !recovery;
    if (recovery) $('progress').value = (game.time - recovery.start) / (recovery.end - recovery.start);
    game.bars[game.bar].forEach((id, index) => {
      const skill = kit.skills[id] ?? THROW_ACTIONS[id];
      const wait = Math.max(0, (hero.cooldowns[id] ?? 0) - game.time);
      const cost = [skill?.fv && `${skill.fv} FV`, skill?.resource && `${skill.resource} ${resource.name}`,
        skill?.ammo && `${game.inventory[skill.ammo]} uds.`, id === 'throwStone' && '∞'].filter(Boolean).join(' + ');
      const text = skill ? `${hotkeys[index].at(-1)} · ${skill.name} · ${wait > 0 ? wait.toFixed(1) + ' s' : cost}`
        : `${hotkeys[index].at(-1)} · Sin técnica`;
      if (skills[index].textContent !== text) skills[index].textContent = text;
      skills[index].disabled = !skill;
      skills[index].dataset.wait = String(!skill || wait > 0 || hero.fv < skill.fv || resource.value < (skill.resource ?? 0)
        || Boolean(skill.ammo && !game.inventory[skill.ammo]) || Boolean(recovery));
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
    const blocked = paused();
    last = blocked ? undefined : now;
    if (visible && !blocked) {
      game.setIntent(input.read());
      input.flush();
      game.advance(elapsed);
      campaign = surveyCampaign(campaign, map, game.hero);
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
