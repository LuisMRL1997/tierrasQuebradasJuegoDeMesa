// Contrato de sonido y ambientación: la exploración anuncia lo que ocurre y un futuro motor de audio
// lo escucha. Aquí no se reproduce nada.
export const EVENTS = Object.freeze({
  step: ['surface', 'run'],
  footstep: ['surface', 'run', 'x', 'z'],
  door: ['scenario', 'id'],
  interaction: ['scenario', 'id', 'kind'],
  enter: ['scenario'],
  leave: ['scenario'],
  combatStart: ['scenario', 'encounter'],
  combatPrelude: ['sound'],
  combatEnd: ['scenario', 'encounter', 'won'],
  ambience: ['scenario', 'lighting', 'effects'],
  ambienceZone: ['scenario', 'zone']
});

export function createEventBus(target = new EventTarget()) {
  return {
    emit(type, detail) {
      if (!Object.hasOwn(EVENTS, type)) throw new Error(`Evento de exploración desconocido «${type}».`);
      target.dispatchEvent(new CustomEvent(`tq:exploration:${type}`, { detail }));
    },
    on(type, listener) {
      const handler = event => listener(event.detail);
      target.addEventListener(`tq:exploration:${type}`, handler);
      return () => target.removeEventListener(`tq:exploration:${type}`, handler);
    }
  };
}
