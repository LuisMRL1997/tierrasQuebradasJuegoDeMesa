import {
  ACESFilmicToneMapping, AnimationMixer, Clock, Color, CylinderGeometry,
  DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, OrthographicCamera,
  PCFSoftShadowMap, PlaneGeometry, Scene, WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const cameras = {
  isometric: { position: [3.0, 2.35, 4.6], height: 2.30, target: 0.88 },
  closeup: { position: [1.65, 1.68, 4.6], height: 1.18, target: 1.31 },
  front: { position: [0, 1.0, 4.6], height: 2.15, target: 0.91 },
  back: { position: [0, 1.0, -4.6], height: 2.15, target: 0.91 },
};

function stage(scene) {
  const key = new DirectionalLight(0xffe3bd, 3.1);
  key.position.set(-3, 5, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -2.8;
  key.shadow.camera.right = key.shadow.camera.top = 2.8;
  key.shadow.camera.far = 15;
  key.shadow.normalBias = 0.017;
  const rim = new DirectionalLight(0x91c0f6, 2.3);
  rim.position.set(2.5, 3, -3.5);
  scene.add(key, rim, new HemisphereLight(0xbdd3ee, 0x7a5b50, 1.75));

  const floor = new Mesh(new PlaneGeometry(200, 200), new MeshStandardMaterial({ color: 0x151c22, roughness: 0.82 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.14;
  floor.receiveShadow = true;
  scene.add(floor);

  function pedestal(top, bottom, depth, center, color, metalness) {
    const mesh = new Mesh(new CylinderGeometry(top, bottom, depth, 64),
      new MeshStandardMaterial({ color, metalness, roughness: 0.6 }));
    mesh.position.y = center;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  pedestal(0.69, 0.74, 0.105, -0.085, 0x242b30, 0.22);
  pedestal(0.67, 0.69, 0.018, -0.037, 0x89704d, 0.40);
  pedestal(0.64, 0.67, 0.025, -0.018, 0x34404a, 0.18);
}

export function createViewerScene(viewport, character, { context, onError } = {}) {
  const renderer = new WebGLRenderer({ canvas: viewport.querySelector("canvas"), context, antialias: true });
  const scene = new Scene();
  scene.background = new Color(0x151c22);
  stage(scene);
  scene.add(character.model, character.helper);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minZoom = 0.65;
  controls.maxZoom = 2.7;
  controls.maxPolarAngle = Math.PI * 0.51;
  let cameraHeight;

  function resize() {
    const { clientWidth: width, clientHeight: height } = viewport;
    if (!width || !height) return;
    const halfHeight = Math.max(cameraHeight, 1.1 * height / width) / 2;
    camera.left = -halfHeight * width / height;
    camera.right = halfHeight * width / height;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function setCamera(name) {
    const preset = cameras[name];
    controls.reset();
    cameraHeight = preset.height;
    camera.position.fromArray(preset.position);
    camera.zoom = 1;
    controls.target.set(0, preset.target, 0);
    controls.update();
    resize();
  }

  const mixer = new AnimationMixer(character.model);
  const clock = new Clock();
  let action;
  let playing = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function setClip(name) {
    const clip = character.animations.find(candidate => candidate.name === name);
    if (!clip) return;
    mixer.stopAllAction();
    action = mixer.clipAction(clip).reset().play();
    mixer.update(0);
    action.paused = !playing;
  }

  function setPlaying(value) {
    playing = value;
    if (action) action.paused = !playing;
  }

  setCamera("isometric");
  setClip("idle");
  character.setExpressionTime(mixer.time);
  const observer = new ResizeObserver(resize);
  observer.observe(viewport);
  renderer.setAnimationLoop(() => {
    try {
      const delta = Math.min(clock.getDelta(), 0.05);
      if (playing) {
        mixer.update(delta);
        character.setExpressionTime(mixer.time);
      }
      controls.update();
      renderer.render(scene, camera);
    } catch (error) {
      if (!onError) throw error;
      onError();
    }
  });

  function dispose() {
    renderer.setAnimationLoop(null);
    observer.disconnect();
    controls.dispose();
    mixer.stopAllAction();
    mixer.uncacheRoot(character.model);
    scene.remove(character.model, character.helper);
    scene.traverse(node => {
      node.geometry?.dispose();
      node.material?.dispose();
      node.shadow?.dispose();
    });
    scene.clear();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  return { setCamera, setClip, setPlaying, isPlaying: () => playing, dispose };
}
