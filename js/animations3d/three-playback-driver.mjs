import { createThreeClip } from "./clip-builder.mjs";

export function createThreePlaybackDriver({ THREE, mixer, existingClips = [] }) {
  let current;
  const retiring = new Map();
  const stop = action => {
    action.stop();
    retiring.delete(action);
  };

  return {
    start(entry, { loop, speed, visualHeight, crossFade }) {
      const clip = createThreeClip(entry.id, { THREE, existingClips, visualHeight });
      if (!clip) throw new RangeError(`Clip no disponible: ${entry.id}`);
      const action = mixer.clipAction(clip);
      retiring.delete(action);
      action.reset();
      action.setEffectiveTimeScale(speed * clip.duration / entry.duration);
      action.setEffectiveWeight(1);
      action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
      action.clampWhenFinished = !loop;
      action.play();

      if (current && current !== action) {
        if (crossFade > 0) {
          current.crossFadeTo(action, crossFade, false);
          retiring.set(current, crossFade);
        } else {
          stop(current);
        }
      }
      current = action;
      return action;
    },
    update(dt) {
      mixer.update(dt);
      for (const [action, remaining] of retiring) {
        if (remaining <= dt) stop(action);
        else retiring.set(action, remaining - dt);
      }
    },
    hold(action) {
      if (!action) return;
      action.paused = true;
    },
    finish(action) {
      if (!action || current !== action) return;
      action.time = action.getClip().duration;
      action.paused = true;
      mixer.update(0);
    },
  };
}
