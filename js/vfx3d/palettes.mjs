// Tres tonos por identidad: cuerpo del efecto, contraste y núcleo luminoso.
const palette = (primary, secondary, glow) => Object.freeze({ primary, secondary, glow });

export const palettes = Object.freeze({
  sagrado: palette('#ffd66b', '#fff3cf', '#fffaf0'),
  naturaleza: palette('#5fbf4a', '#2f7d32', '#d8ff9a'),
  pecado: palette('#a3163a', '#4a0d1f', '#ff6b81'),
  fuego: palette('#ff5a1f', '#d7261e', '#ffd23f'),
  electricidad: palette('#ffe14d', '#f7b500', '#fffbe0'),
  hielo: palette('#cfefff', '#9fd4f5', '#ffffff'),
  agua: palette('#2f86e0', '#1d4f9c', '#a9dcff'),
  tierra: palette('#8a5a32', '#6b6259', '#c9a06a'),
  viento: palette('#dff5ee', '#a8d8cc', '#ffffff'),
  veneno: palette('#8fce2e', '#4c6b12', '#e4ff7a'),
  normalidad: palette('#ffb38a', '#ff9e80', '#ffd9b8'),
  deformidad: palette('#ff6a00', '#e0101a', '#ffb000'),
  eter: palette('#2fbf82', '#0f6b47', '#b8ffdc'),
  firmamento: palette('#2563ff', '#152a5e', '#d6e8ff'),
  abismo: palette('#5b21b6', '#2e1065', '#a78bfa'),
  petrificado: palette('#8d9bb0', '#566174', '#cfd8e6'),
  aura: palette('#b46a3c', '#7c3f22', '#e8a15a'),
  maquina: palette('#38d6ff', '#c9d3df', '#eafcff'),
  propulsion: palette('#ff9a3c', '#6c7683', '#fff0c2'),
  eco: palette('#e85fae', '#8e3b7a', '#ffc6e5'),
  acero: palette('#d7dde6', '#8b93a1', '#ffffff'),
  sangre: palette('#b3202a', '#5c0b12', '#ff7a7a'),
  neutro: palette('#cfd6df', '#7d8794', '#ffffff')
});
