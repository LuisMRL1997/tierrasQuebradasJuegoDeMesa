import { ENEMY_COLORS } from './enemies.mjs';

function makeTheme(key, { accent, border, surface, ink, hasClass = true }) {
  return Object.freeze({ key, accent, border, glow: `${accent}55`, surface, ink, hasClass });
}

const variants = {
  aruspice: { surface: '#2b2415', ink: '#ffe69b' },
  conjurador: { surface: '#302019', ink: '#ffc599' },
  evocador: { surface: '#142820', ink: '#a9efc7' },
  arcanista: { accent: '#3b82f6', surface: '#14233f', ink: '#a9caff' },
  barbaro: { accent: '#b46a3c', surface: '#2d201a', ink: '#edbb9b' },
  encantador: { accent: '#f4f7fb', surface: '#252a32', ink: '#f4f7fb' },
  mistico: { surface: '#301e2d', ink: '#ffc6e5' }
};

export const CLASS_THEMES = Object.freeze(Object.fromEntries(
  Object.entries(variants).map(([key, variant]) => [key, makeTheme(key, {
    border: ENEMY_COLORS[key], accent: ENEMY_COLORS[key], ...variant
  })])
));

const neutral = makeTheme('neutral', {
  accent: '#abb6c2', border: '#53616d', surface: '#18212a', ink: '#e6eaf0', hasClass: false
});

export function resolveClassTheme(unitOrClassKey) {
  const keys = typeof unitOrClassKey === 'string'
    ? [unitOrClassKey] : [unitOrClassKey?.cls, unitOrClassKey?.magic];
  const key = keys.find(candidate => typeof candidate === 'string' && Object.hasOwn(CLASS_THEMES, candidate));
  return CLASS_THEMES[key] ?? neutral;
}

export function classThemeAttributes(unitOrClassKey) {
  const { key, accent, border, glow, surface, ink } = resolveClassTheme(unitOrClassKey);
  return `data-class-theme="${key}" style="--class:${accent};--class-accent:${accent};--class-border:${border};--class-glow:${glow};--class-surface:${surface};--class-ink:${ink}"`;
}
