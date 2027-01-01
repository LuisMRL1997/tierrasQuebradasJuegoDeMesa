import { normalizeCharacterConfig } from './schema.mjs';

const civilian = (body, shirtColor, skinColor, hairColor, style = {}) => ({
  body: `humanoid_${body}`, shirt: 'long_sleeve', shirtColor, skinColor, hairColor,
  hair: 'short', pants: 'long', pantsColor: '#3C3837', boots: 'leather', belt: 'belt_leather',
  ...style
});

const clothing = {
  cuchillera: civilian('female', '#954835', '#BC896B', '#30221E', { build: 'broad', hair: 'ponytail' }),
  panadera: civilian('female', '#D1B48F', '#886347', '#432F26', { hair: 'ponytail' }),
  boticario: civilian('male', '#54776A', '#CCA989', '#C3B8A9', { build: 'slim', beard: 'goatee' }),
  anticuario: civilian('male', '#755569', '#997055', '#BBB1A4', { beard: 'full' }),
  vagabundo_cazal: civilian('male', '#62564A', '#A27A5F', '#4D4033', { hair: 'long', beard: 'full' }),
  vecino_cazal: civilian('male', '#74704E', '#BB8266', '#3B2C26'),
  vecina_cazal: civilian('female', '#765544', '#BA997B', '#63554A', { hair: 'long' }),
  pregonero_cazal: civilian('male', '#8A6242', '#9F765F', '#34251E', { build: 'slim' }),
  pescadero_cazal: civilian('male', '#536673', '#9B654A', '#33261F', { build: 'broad', beard: 'full' }),
  guardia_retirado: civilian('male', '#485D69', '#B99A7B', '#B3ACA4', { beard: 'goatee' }),
  aprendiz_cazal: civilian('female', '#93693D', '#AC7556', '#412A24', { build: 'slim', hair: 'ponytail' }),
  limpiabotas_cazal: civilian('male', '#76614C', '#AA775B', '#382D26', { build: 'slim' })
};

export const cazalCivilians = Object.freeze(Object.fromEntries(Object.entries(clothing).map(([id, style]) =>
  [id, Object.freeze(normalizeCharacterConfig({ ...style, id, name: id.replaceAll('_', ' ') }))])));
