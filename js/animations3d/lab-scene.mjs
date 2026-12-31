import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

import { createCharacterAssembler } from "../characters3d/assembler.mjs";
import { createBestiaryAssembler } from "../monsters3d/bestiary-assembler.mjs";
import { resolveAnchor } from "./anchors.mjs";
import { getAnimation } from "./catalog.mjs";
import { AnimationPlaybackController, createThreePlaybackDriver } from "./playback-controller.mjs";

const cameras = {
  isometric: { direction: [3.6, 3.1, 7], height: 4.2 },
  duel: { direction: [0.9, 2, 7], height: 3.55 },
  closeup: { direction: [3.8, 1.4, 6.8], height: 2.45 },
  front: { direction: [0, 0.5, 7], height: 3.5 },
  side: { direction: [7, 1, 0], height: 3.8 },
};

function stage(scene) {
  const key = new THREE.DirectionalLight(0xffdab3, 3.3);
  key.position.set(3, 7, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -4.5;
  key.shadow.camera.right = key.shadow.camera.top = 4.5;
  key.shadow.camera.far = 19;
  key.shadow.normalBias = 0.022;
  const rim = new THREE.DirectionalLight(0x82b9f9, 2.35);
  rim.position.set(-3, 4, -5);
  scene.add(key, rim, new THREE.HemisphereLight(0xb7cee4, 0x71604e, 1.65));

  for (const [top, bottom, thickness, y, color] of [
    [3.45, 3.56, 0.18, -0.163, 0x1c242d],
    [3.42, 3.45, 0.028, -0.059, 0xa4804c],
    [3.38, 3.42, 0.045, -0.0225, 0x344452],
  ]) {
    const platform = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, thickness, 48),
      new THREE.MeshStandardMaterial({ color, roughness: 0.79 }));
    platform.position.y = y;
    platform.receiveShadow = true;
    scene.add(platform);
  }
  const grid = new THREE.GridHelper(4, 8, 0x778a9c, 0x526577);
  grid.position.y = 0.004;
  scene.add(grid);
}

function createActor(assembler, scene, anatomy, targetHeight) {
  const group = new THREE.Group();
  const target = new THREE.Object3D();
  target.position.y = targetHeight;
  group.add(assembler.model, target);
  // SkeletonHelper already uses the model root matrixWorld. Keep its parent untransformed.
  scene.add(group, assembler.helpers ?? assembler.helper);
  const actor = { group, target, assembler, anatomy };
  actor.onDisplacement = point => group.position.fromArray(point);
  return actor;
}

function configureActor(actor, anatomy) {
  const root = actor.assembler.root ?? actor.assembler.model;
  actor.mixer?.stopAllAction();
  actor.anatomy = anatomy;
  actor.mixer = new THREE.AnimationMixer(root);
  actor.driver = createThreePlaybackDriver({ THREE, mixer: actor.mixer, existingClips: actor.assembler.sourceAnimations ?? actor.assembler.animations });
  actor.controller = new AnimationPlaybackController({ driver: actor.driver, onDisplacement: actor.onDisplacement });
  const idle = getAnimation(anatomy === "humanoid" ? "idle" : `${anatomy}_idle`);
  actor.driver.start(idle, { loop: true, speed: 1, crossFade: 0 });
  actor.mixer.update(0);
}

function castShadows(actor) {
  actor.assembler.model.traverse(node => {
    if (node.isMesh) node.castShadow = true;
  });
}

export async function createLabScene(viewport, { onEvent, onFrame } = {}) {
  const [character, creature] = await Promise.all([createCharacterAssembler(), createBestiaryAssembler()]);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x111b26);
  stage(scene);
  const hero = createActor(character, scene, "humanoid", 1.25);
  const beast = createActor(creature, scene, "quadruped", 0.9);
  let echo;
  let rival = beast;
  let runner;
  let playbackSpeed = 1;
  let playing = false;
  let mode = "humanoid";
  let cameraName = "isometric";
  let anchorVisible = true;
  let skeletonVisible = false;
  let focused = hero;

  const renderer = new THREE.WebGLRenderer({ canvas: viewport.querySelector("canvas"), antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 55);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minZoom = 0.65;
  controls.maxZoom = 3.2;
  controls.maxPolarAngle = Math.PI / 2;

  const marker = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0x7ee9ff, depthTest: false }));
  marker.renderOrder = 10;
  marker.visible = false;
  scene.add(marker);
  const tile = new THREE.Object3D();
  scene.add(tile);
  let markerAnchor;
  let markerTime = 0;

  function resize() {
    const { clientWidth: width, clientHeight: height } = viewport;
    if (!width || !height) return;
    const pair = mode === "demo";
    const large = focused.anatomy === "dragon" || focused.anatomy === "hydra";
    const view = cameras[cameraName];
    const extent = pair ? 6.9 : large ? 5.5 : cameraName === "closeup" ? 2.65 : 4.0;
    const halfHeight = Math.max(view.height + (pair ? 0.25 : large ? 0.5 : 0), extent * height / width) / 2;
    camera.left = -halfHeight * width / height;
    camera.right = halfHeight * width / height;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function setCamera(name) {
    const view = cameras[name];
    cameraName = name;
    controls.target.set(0, mode === "demo" ? 1.08 : name === "closeup" ? 1.22 : 1, 0);
    camera.position.fromArray(view.direction).add(controls.target);
    camera.zoom = 1;
    controls.update();
    resize();
  }

  function setSkeleton(value) {
    skeletonVisible = value;
    for (const actor of [hero, beast, echo]) {
      if (actor) actor.assembler.helper.visible = value && actor.group.visible;
    }
  }

  async function applyCreature(config) {
    const result = await creature.apply(config);
    castShadows(beast);
    configureActor(beast, result.anatomy ?? result.family);
    setSkeleton(skeletonVisible);
    return result;
  }

  function layout(nextMode, { rivalX = 1.2, useEcho = false, dragon = false } = {}) {
    mode = nextMode;
    rival = useEcho ? echo : beast;
    focused = mode === "creature" ? beast : hero;
    hero.group.visible = mode !== "creature";
    beast.group.visible = mode === "creature" || (mode === "demo" && !useEcho);
    if (echo) echo.group.visible = mode === "demo" && useEcho;
    hero.group.position.set(mode === "demo" ? -1.95 : 0, 0, 0);
    rival.group.position.set(mode === "demo" ? rivalX : 0, 0, 0);
    hero.group.rotation.y = mode === "demo" ? Math.PI / 2 : 0;
    rival.group.rotation.y = mode === "demo" ? -Math.PI / 2 : 0;
    beast.group.scale.setScalar(dragon ? 0.76 : 1);
    setSkeleton(skeletonVisible);
    setCamera(cameraName);
  }

  function cue(actor, event, settings) {
    const other = mode === "demo" ? (actor === hero ? rival : hero) : actor;
    tile.position.set(other.group.position.x, 0.08, other.group.position.z);
    markerAnchor = event.anchor && resolveAnchor(event.anchor.name, {
      anatomy: actor.anatomy, grip: settings.grip ?? getAnimation(event.animationId).grip,
      weapon: settings.weapon,
      getSocket: actor.assembler.getSocket,
      root: actor.assembler.model, target: other.target, tile,
    });
    markerTime = 0.62;
    marker.material.color.setHex(event.type === "release" ? 0x7ee9ff : 0xffbd72);
    onEvent?.(event);
  }

  function reset() {
    runner = null;
    playing = false;
    marker.visible = false;
    markerTime = 0;
    for (const actor of [hero, beast, echo]) {
      if (actor?.mixer) configureActor(actor, actor.anatomy);
    }
  }

  function run(controller) {
    runner = controller;
    runner.setSpeed(playbackSpeed);
    runner.resume();
    playing = runner.isPlaying;
  }

  function play(id, settings) {
    markerTime = 0;
    const entry = getAnimation(id);
    const actor = mode !== "creature" && !settings.onCreature && entry.anatomy === "humanoid" ? hero : beast;
    actor.controller.play(id, { ...settings, vfx: event => cue(actor, event, settings) });
    onEvent?.({ type: "play", animationId: id });
    run(actor.controller);
  }

  async function playDemo(demo, settings, echoConfig) {
    if (demo.echo) {
      if (!echo) echo = createActor(await createCharacterAssembler(), scene, "humanoid", 1.25);
      await echo.assembler.apply(echoConfig);
      castShadows(echo);
      configureActor(echo, "humanoid");
    }
    reset();
    setSkeleton(skeletonVisible);
    const dragon = beast.anatomy === "dragon" && !demo.echo;
    layout("demo", { useEcho: demo.echo, rivalX: dragon ? 1.75 : 1.2, dragon });
    const bind = step => {
      if (step.parallel) return { parallel: step.parallel.map(member => bind(member)) };
      const actor = step.actor === "hero" ? hero : rival;
      const { grip, weapon, ...options } = settings;
      const selected = { ...options, ...(actor === hero && { grip, weapon }), ...step };
      return {
        ...selected, driver: actor.driver, onDisplacement: actor.onDisplacement,
        vfx: event => cue(actor, event, selected),
        onComplete: state => { if (!state.skipped) onEvent?.({ type: "complete", ...state }); },
      };
    };
    const sequence = new AnimationPlaybackController();
    sequence.playSequence(demo.steps(settings.weapon).map(bind));
    run(sequence);
  }

  const clock = new THREE.Clock();
  new ResizeObserver(resize).observe(viewport);
  setCamera("isometric");
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.06);
    runner?.update(dt);
    if (playing) markerTime -= dt;
    if (!runner?.isPlaying) markerTime = 0;
    marker.visible = anchorVisible && !!markerAnchor && markerTime > 0;
    if (marker.visible) markerAnchor.node.localToWorld(marker.position.fromArray(markerAnchor.offset));
    if (playing && !runner?.isPlaying) playing = false;
    controls.update();
    renderer.render(scene, camera);
    onFrame?.(playing);
  });

  return {
    async applyCharacter(config) {
      const result = await character.apply(config);
      castShadows(hero);
      if (!hero.mixer) configureActor(hero, "humanoid");
      return result;
    },
    applyCreature, layout, play, playDemo, reset, setCamera, setSkeleton,
    setAnchors(value) { anchorVisible = value; },
    setSpeed(value) { playbackSpeed = value; runner?.setSpeed(value); },
    hasPlayback() { return runner?.isPlaying ?? false; },
    setPlaying(value) {
      if (!runner?.isPlaying) return false;
      playing = value;
      if (value) runner.resume();
      else runner.pause();
      return true;
    },
    skip() { runner?.skip(); playing = false; markerTime = 0; },
  };
}
