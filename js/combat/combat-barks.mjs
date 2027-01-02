import { COMBAT_BARKS } from '../data/combat-barks.mjs';

const FORMS = {
  arcanista: ['arcanista', 'arcanista', 'arcanista'],
  aruspice: ['teurgo', 'teurga', 'viajante'],
  evocador: ['hechicero', 'hechicera', 'viajante'],
  conjurador: ['zahorí', 'zahorí', 'zahorí'],
  barbaro: ['bárbaro', 'bárbara', 'viajante'],
  encantador: ['encantador', 'encantadora', 'viajante'],
  mistico: ['místico', 'mística', 'viajante']
};
const GENDER = { male: 0, female: 1, neutral: 2 };
const ATTACKS = new Set(['Ataque básico', 'Ataque mágico']);
const COOLDOWN = 6500;
const CHANCE = .25;
const LIMIT = 2;

export function renderBark(line, cls, gender, speakerGender = 'neutral') {
  const index = Object.hasOwn(GENDER, gender) ? GENDER[gender] : 2;
  const speakerIndex = Object.hasOwn(GENDER, speakerGender) ? GENDER[speakerGender] : 2;
  const tokens = {
    clase: (Object.hasOwn(FORMS, cls) ? FORMS[cls] : ['viajante', 'viajante', 'viajante'])[index],
    desdichado: ['desdichado', 'desdichada', 'una persona sin suerte'][index],
    estupido: ['estúpido', 'estúpida', 'idiota'][index],
    hambre: ['hambriento', 'hambrienta', 'pasando hambre'][speakerIndex]
  };
  return line.replace(/\{(clase|desdichado|estupido|hambre)\}/g, (_, token) => tokens[token]);
}

// Usa solo la identidad cosmética seleccionada. Un guardado sin cuerpo explícito recibe frases neutras.
const genderOf = unit => unit.appearance3d?.body === 'humanoid_female' ? 'female'
  : unit.appearance3d?.body === 'humanoid_male' ? 'male' : 'neutral';

export function captureBarkCast(state) {
  return {
    seed: [state?.stage, state?.exploration?.combat?.encounter],
    party: new Map((state?.party ?? []).map(unit => [unit.id, { cls: unit.cls, gender: genderOf(unit) }])),
    enemies: new Map((state?.enemies ?? []).map(unit => [unit.id, { name: unit.name, kind: unit.foeKind, gender: genderOf(unit) }]))
  };
}

// Azar de presentación reproducible a partir del evento; no consume el RNG del motor.
function sampleHash(value) {
  let hash = 2166136261;
  for (const char of value) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (hash >>> 0) / 4294967296;
}

export class CombatBarkTracker {
  constructor({ now = () => performance.now(), sample = sampleHash } = {}) {
    this.now = now;
    this.sample = sample;
    this.reset();
  }

  reset() {
    this.last = -Infinity;
    this.spoken = new Set();
    this.count = new Map();
    this.seen = new WeakSet();
  }

  consider(events, cast) {
    const now = this.now();
    for (const event of events) {
      if (!event || typeof event !== 'object' || this.seen.has(event)) continue;
      this.seen.add(event);
      if (now - this.last < COOLDOWN || event.side !== 'Enemigo' || !ATTACKS.has(event.action) ||
          event.moved || !Number.isFinite(event.from) || !Number.isFinite(event.to) ||
          event.from <= 0 || event.to > event.from) continue;
      const enemy = cast.enemies.get(event.sourceId);
      const target = cast.party.get(event.targetId);
      const profile = enemy && Object.hasOwn(COMBAT_BARKS, enemy.kind) ? COMBAT_BARKS[enemy.kind] : null;
      if (!target || !profile || !Object.hasOwn(profile, target.cls) || (this.count.get(event.sourceId) ?? 0) >= LIMIT) continue;
      const key = JSON.stringify([cast.seed, event.sourceId, event.targetId, event.round, event.action, event.from, event.to]);
      if (this.sample(key + ':chance') >= CHANCE) continue;
      const lines = profile[target.cls].filter(line => !this.spoken.has(line));
      if (!lines.length) continue;
      const line = lines[Math.min(lines.length - 1, Math.floor(this.sample(key + ':line') * lines.length))];
      const text = renderBark(line, target.cls, target.gender, enemy.gender);
      this.spoken.add(line);
      this.count.set(event.sourceId, (this.count.get(event.sourceId) ?? 0) + 1);
      this.last = now;
      return { speaker: enemy.name, text, sourceId: event.sourceId, targetId: event.targetId };
    }
    return null;
  }
}
