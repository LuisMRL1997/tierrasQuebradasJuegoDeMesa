import {
  ACESFilmicToneMapping, AnimationMixer, Clock, Color, CylinderGeometry,
  DirectionalLight, HemisphereLight, LoopOnce, Mesh, MeshStandardMaterial, OrthographicCamera,
  PCFSoftShadowMap, Scene, WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const cameras = {
  isometric: { direction: [5.6, 3.25, 4.0], target: [0, 0.9, 0], height: 3.66 },
  closeup: { direction: [4.2, 1.6, 4.7], target: [0, 1.50, 1.0], height: 1.8 },
  front: { direction: [0, 0.4, 7], target: [0, 1.03, 0], height: 3.54 },
  side: { direction: [7, 0.6, 0], target: [0, 1.0, -0.04], height: 3.77 },
  back: { direction: [0, 0.4, -7], target: [0, 1.0, 0], height: 3.54 },
};
const framing = {
  quadruped: { extent: 1, focus: 1 },
  avian: { extent: 1.05, focus: 1.26 },
  arthropod: { extent: 0.83, focus: 0.71 },
  hydra: { extent: 1.12, focus: 0.94 },
  dragon: { extent: 1.28, focus: 1.24 },
  rodent: { extent: 0.3, focus: 0.9 },
  serpent: { extent: 0.55, focus: 0.45 },
  cobra: { extent: 0.6, focus: 0.75 },
  crocodile: { extent: 1.28, focus: 0.3 },
  humanoid: { extent: 0.95, focus: 1 },
  turret: { extent: 0.75, focus: 0.62 },
  drone: { extent: 0.75, focus: 0.82 },
  crawler: { extent: 0.62, focus: 0.3 },
  static: { extent: 0.8, focus: 0.65 },
};

function stage(scene) {
  const key = new DirectionalLight(0xffe0b8, 3.0);
  key.position.set(4, 7, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -4.2;
  key.shadow.camera.right = key.shadow.camera.top = 4.2;
  key.shadow.camera.far = 18;
  key.shadow.normalBias = 0.018;
  const rim = new DirectionalLight(0x96c4ff, 2.0);
  rim.position.set(-4, 4, -5);
  scene.add(key, rim, new HemisphereLight(0xbdcfe2, 0x73594c, 1.55));

  for (const [top, bottom, thickness, y, color] of [
    [2.0, 2.10, 0.12, -0.137, 0x222b33],
    [1.97, 2.0, 0.028, -0.063, 0x8a6b4a],
    [1.94, 1.97, 0.049, -0.0245, 0x384653],
  ]) {
    const platform = new Mesh(new CylinderGeometry(top, bottom, thickness, 56),
      new MeshStandardMaterial({ color, roughness: 0.72 }));
    platform.position.y = y;
    platform.receiveShadow = true;
    scene.add(platform);
  }
}

export function createViewerScene(viewport, creature) {
  const scene = new Scene();
  scene.background = new Color(0x151c22);
  stage(scene);
  scene.add(creature.model, creature.helpers);

  const renderer = new WebGLRenderer({ canvas: viewport.querySelector("canvas"), antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minZoom = 0.54;
  controls.maxZoom = 3.2;
  controls.maxPolarAngle = Math.PI / 2;
  let cameraName = "isometric";
  let scale = [1, 1, 1];
  let family = "quadruped";

  function resize() {
    const { clientWidth: width, clientHeight: height } = viewport;
    if (!width || !height) return;
    const closeup = cameraName === "closeup";
    const extent = Math.max(scale[1], closeup ? scale[0] : scale[2], closeup ? 0 : 0.83);
    const framedExtent = extent * framing[family].extent;
    const cameraHeight = cameras[cameraName].height * framedExtent;
    const halfHeight = Math.max(cameraHeight, (closeup ? 1.6 : 3.72) * framedExtent * height / width) / 2;
    camera.left = -halfHeight * width / height;
    camera.right = halfHeight * width / height;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function setCamera(name) {
    cameraName = name;
    const { direction, target } = cameras[name];
    controls.target.fromArray(target.map((value, axis) => value * scale[axis]));
    controls.target.y *= framing[family].focus;
    camera.position.fromArray(direction).add(controls.target);
    camera.zoom = 1;
    controls.update();
    resize();
  }

  function fitModel(newScale, newFamily) {
    if (newFamily !== family || newScale.some((value, axis) => value !== scale[axis])) {
      scale = newScale;
      family = newFamily;
      setCamera(cameraName);
    }
  }

  let mixer = new AnimationMixer(creature.root);
  const clock = new Clock();
  let action;
  let playing = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function finishPlayback() {
    playing = false;
    viewport.dispatchEvent(new Event("creature-playback-finished"));
  }

  function setClip(name) {
    const clip = creature.animations.find(candidate => candidate.name === name);
    if (!clip) return;
    mixer.stopAllAction();
    if (mixer.getRoot() !== creature.root) {
      mixer = new AnimationMixer(creature.root);
      mixer.addEventListener("finished", finishPlayback);
    }
    action = mixer.clipAction(clip).reset();
    if (/(^|_)(death|fall|takeoff|land|liftoff)$/.test(name)) {
      action.setLoop(LoopOnce, 1);
      action.clampWhenFinished = true;
    }
    action.play();
    mixer.update(0);
    action.paused = !playing;
  }

  function setPlaying(value) {
    playing = value;
    if (!action) return;
    if (value && action.clampWhenFinished && action.time >= action.getClip().duration) action.reset().play();
    action.paused = !playing;
  }

  mixer.addEventListener("finished", finishPlayback);
  setCamera("isometric");
  setClip("idle");
  new ResizeObserver(resize).observe(viewport);
  renderer.setAnimationLoop(() => {
    mixer.update(Math.min(clock.getDelta(), 0.05));
    controls.update();
    renderer.render(scene, camera);
  });

  return { setCamera, fitModel, setClip, setPlaying, isPlaying: () => playing };
}
