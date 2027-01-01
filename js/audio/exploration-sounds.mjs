// Traduce los anuncios de la exploración a pasos, interacciones, ambiente y música.
import { HEARING } from '../exploration/footsteps.mjs';
import { STEP_MATERIALS } from './catalog/exploration.mjs';

const BY_KIND = {
  pickup: 'world.pickup', chest: 'world.pickup', hidden: 'world.pickup', door: 'world.door.open',
  conversation: 'world.dialogue', quest: 'world.dialogue', merchant: 'world.dialogue', rest: 'world.dialogue'
};

// Pasos ajenos que pueden sonar a la vez, sin quitar voces a los propios.
const OTHERS = 3;

export function connectExploration(events, audio) {
  const others = new Set();
  const footstep = ({ surface, run, x, z }) => {
    if (others.size >= OTHERS || Math.hypot(x, z) > HEARING) return;
    const voice = audio.play(STEP_MATERIALS[surface] ?? 'step.stone', {
      position: { x, z }, listener: { x: 0, z: 0 }, volume: run ? 0.9 : 0.65, pitch: run ? 1.12 : 1,
      onEnd: ended => others.delete(ended)
    });
    if (voice && !voice.ended) others.add(voice);
  };
  const offs = [
    events.on('footstep', footstep),
    events.on('step', ({ surface, run }) => audio.play(STEP_MATERIALS[surface] ?? 'step.stone', run ? { volume: 1.35, pitch: 1.12 } : {})),
    events.on('door', () => {
      audio.play('world.door.open');
      audio.play('world.door.close', { delay: 0.6 });
    }),
    events.on('interaction', ({ kind }) => {
      const voice = audio.play(kind === 'merchant' ? 'campaign.merchant' : BY_KIND[kind] ?? 'world.interact');
      if (voice && ['quest', 'conversation'].includes(kind)) audio.engine?.duck?.({ amount: .35, duration: 1.7 });
      if (kind === 'quest') audio.music.set('narrative', {});
    }),
    events.on('step', () => audio.music.set('narrative', null)),
    events.on('leave', () => audio.play('world.leave')),
    events.on('combatPrelude', ({ sound }) => audio.play(sound)),
    events.on('ambienceZone', ({ scenario, zone }) => audio.ambience.enter(scenario, zone)),
    events.on('enter', ({ scenario }) => {
      audio.play('world.enter', { delay: 0.2 });
      audio.ambience.enter(scenario);
      audio.music.set('narrative', null);
      audio.music.set('scenario', { id: scenario });
    })
  ];
  return () => offs.forEach(off => off());
}
