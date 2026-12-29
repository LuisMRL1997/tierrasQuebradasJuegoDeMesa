// Catálogo del juego. Otro proyecto puede crear su propio registro con otras fuentes.
import { createEffectRegistry } from './registry.mjs';
import { arcanista } from './skills/arcanista.mjs';
import { barbaro } from './skills/barbaro.mjs';
import { encantador } from './skills/encantador.mjs';
import { hechicero } from './skills/hechicero.mjs';
import { mistico } from './skills/mistico.mjs';
import { teurgo } from './skills/teurgo.mjs';
import { fallbacks, universal } from './skills/universal.mjs';
import { zahori } from './skills/zahori.mjs';

export const skillSources = Object.freeze({
  aruspice: teurgo,
  conjurador: zahori,
  evocador: hechicero,
  arcanista,
  barbaro,
  encantador,
  mistico,
  universal
});

export const createGameEffects = () => createEffectRegistry({ sources: skillSources, fallbacks });
