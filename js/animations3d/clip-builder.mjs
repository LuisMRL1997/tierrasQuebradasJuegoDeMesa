import { getAnimation } from "./catalog.mjs";
import { creatureFrames } from "./creature-clips.mjs";
import { humanoidFrames } from "./humanoid-clips.mjs";

export const defaultVisualHeight = 0.55;

function quaternion([pitch = 0, yaw = 0, roll = 0]) {
  const [x, y, z] = [pitch, yaw, roll].map(value => value * Math.PI / 360);
  const [sx, sy, sz] = [x, y, z].map(Math.sin);
  const [cx, cy, cz] = [x, y, z].map(Math.cos);
  return [
    sx * cy * cz + cx * sy * sz, cx * sy * cz - sx * cy * sz,
    cx * cy * sz + sx * sy * cz, cx * cy * cz - sx * sy * sz,
  ];
}

function compileFrames(frames, duration) {
  const joints = new Set(frames.flatMap(([, pose]) => Object.keys(pose)));
  const times = frames.map(([time]) => time * duration);
  const tracks = [];
  if (joints.delete("root")) {
    const values = frames.flatMap(([, pose]) => pose.root ?? [0, 0, 0]);
    tracks.push({ joint: "root", property: "position", times, values });
  }
  const rootAxes = ["rootPitch", "rootYaw", "rootRoll"];
  if (rootAxes.filter(axis => joints.delete(axis)).length) {
    const values = frames.flatMap(([, pose]) => quaternion(rootAxes.map(axis => pose[axis])));
    tracks.push({ joint: "root", property: "quaternion", times, values });
  }
  for (const joint of joints) {
    const values = frames.flatMap(([, pose]) => quaternion([pose[joint] ?? 0].flat()));
    tracks.push({ joint, property: "quaternion", times, values });
  }
  return tracks;
}

function heightFor(entry, height = defaultVisualHeight) {
  if (!entry.supportsVisualHeight) return undefined;
  if (!Number.isFinite(height) || height < 0) throw new RangeError("Altura visual no válida");
  return height;
}

export function buildClipData(id, options = {}) {
  const entry = getAnimation(id);
  if (!entry) return null;
  const { duration, baseClip, loop } = entry;
  const visualHeight = heightFor(entry, options.visualHeight);
  const frames = entry.anatomy === "humanoid" ? humanoidFrames(entry, visualHeight) : creatureFrames(entry);
  const definition = typeof entry.tracks === "function" ? entry.tracks({ ...options, visualHeight }) : entry.tracks;
  const tracks = definition ?? (frames ? compileFrames(frames, duration) : []);
  return { id, duration, baseClip, loop, tracks };
}

const compiledByThree = new WeakMap();

export function createThreeClip(id, { THREE, existingClips = [], ...options } = {}) {
  const entry = getAnimation(id);
  if (!entry) return null;
  if (entry.baseClip) {
    const existing = existingClips.find(clip => clip.name === entry.baseClip);
    if (existing) return existing;
  }
  if (!THREE) return null;

  const visualHeight = heightFor(entry, options.visualHeight);
  const cache = compiledByThree.get(THREE) ?? new Map();
  compiledByThree.set(THREE, cache);
  const key = JSON.stringify([id, visualHeight]);
  const cacheable = typeof entry.tracks !== "function";
  if (cacheable && cache.has(key)) return cache.get(key);
  const { tracks, duration } = buildClipData(id, options);
  if (!tracks.length) return null;
  const threeTracks = tracks.map(({ joint, property, times, values }) => {
    const Track = property === "quaternion" ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack;
    return new Track(`${joint}.${property}`, times, values);
  });
  const clip = new THREE.AnimationClip(id, duration, threeTracks);
  if (cacheable) cache.set(key, clip);
  return clip;
}
