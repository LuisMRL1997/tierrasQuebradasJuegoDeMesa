// Traduce los anuncios de la exploración a pasos, interacciones, ambiente y música.
import { STEP_MATERIALS } from './catalog/exploration.mjs';

const BY_KIND = {
  pickup: 'world.pickup', chest: 'world.pickup', hidden: 'world.pickup', door: 'world.door.open',
  conversation: 'world.dialogue', quest: 'world.dialogue', merchant: 'world.dialogue', rest: 'world.dialogue'
};

export function connectExploration(events, audio) {
  const offs = [
    events.on('step', ({ surface, run }) => audio.play(STEP_MATERIALS[surface] ?? 'step.stone', run ? { volume: 1.35, pitch: 1.12 } : {})),
    events.on('door', () => {
      audio.play('world.door.open');
      audio.play('world.door.close', { delay: 0.6 });
    }),
    events.on('interaction', ({ kind }) => {
      audio.play(BY_KIND[kind] ?? 'world.interact');
      if (kind === 'quest') audio.music.set('narrative', {});
    }),
    events.on('step', () => audio.music.set('narrative', null)),
    events.on('leave', () => audio.play('world.leave')),
    events.on('enter', ({ scenario }) => {
      audio.play('world.enter', { delay: 0.2 });
      audio.ambience.enter(scenario);
      audio.music.set('narrative', null);
      audio.music.set('scenario', { id: scenario });
    })
  ];
  return () => offs.forEach(off => off());
}
