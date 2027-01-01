// Biblioteca de componentes: cada nombre combina una primitiva geométrica con parámetros.
// count = piezas, size = tamaño en casillas, duration = fracción del golpe, anchor = dónde nace.
const component = (family, primitive, params = {}) => Object.freeze({ family, primitive, params: Object.freeze(params) });

export const PRIMITIVES = Object.freeze([
  'burst', 'converge', 'rise', 'fall', 'orbit', 'ring', 'shell', 'slash', 'thrust', 'beam', 'chain',
  'tether', 'projectile', 'portal', 'column', 'cross', 'vines', 'shards', 'sigil', 'tiles', 'void', 'echoes'
]);

export const components = Object.freeze({
  corte: component('fisico', 'slash', { size: 0.55 }),
  corte_pesado: component('fisico', 'slash', { size: 0.78 }),
  estocada: component('fisico', 'thrust', { size: 0.6 }),
  contundente: component('fisico', 'burst', { count: 10, size: 0.45, shape: 'cube' }),
  punetazo: component('fisico', 'burst', { count: 7, size: 0.28 }),
  zarpazo: component('fisico', 'slash', { size: 0.45, count: 3 }),
  mordisco: component('fisico', 'converge', { count: 8, size: 0.35, shape: 'cone' }),
  critico: component('fisico', 'burst', { count: 18, size: 0.7, shape: 'star' }),
  bloqueo: component('fisico', 'shell', { size: 0.35, duration: 0.7 }),
  esquiva: component('fisico', 'echoes', { count: 3, size: 0.35 }),
  onda: component('fisico', 'ring', { size: 0.9 }),
  polvo: component('fisico', 'burst', { count: 14, size: 0.55, gravity: 0.6, color: 'secondary' }),

  flecha: component('distancia', 'projectile', { shape: 'arrow', size: 0.34 }),
  disparo: component('distancia', 'projectile', { shape: 'orb', size: 0.07, trail: 3 }),
  arrojadiza: component('distancia', 'projectile', { shape: 'blade', size: 0.2, spin: 14, arc: 0.35 }),
  disco: component('distancia', 'projectile', { shape: 'disc', size: 0.22, spin: 20, arc: 0.2 }),
  piedra: component('distancia', 'projectile', { shape: 'stone', size: 0.16, spin: 6, arc: 0.45 }),
  proyectil: component('distancia', 'projectile', { shape: 'orb', size: 0.15, trail: 5 }),
  multiple: component('distancia', 'projectile', { shape: 'orb', size: 0.11, count: 3, trail: 3 }),
  rebote: component('distancia', 'projectile', { shape: 'disc', size: 0.2, spin: 16, bounces: 2 }),
  rayo: component('distancia', 'beam', { size: 0.07 }),
  cadena: component('distancia', 'chain', { size: 0.12 }),
  descenso: component('distancia', 'projectile', { shape: 'orb', size: 0.13, count: 3, trail: 4, fromSky: true }),

  llamas: component('elemental', 'rise', { count: 16, size: 0.45, shape: 'cone' }),
  esquirlas: component('elemental', 'shards', { count: 7, size: 0.5 }),
  chispas: component('elemental', 'burst', { count: 14, size: 0.45, shape: 'spark' }),
  tornado: component('elemental', 'orbit', { count: 20, size: 0.45, height: 1.1, turns: 3 }),
  salpicadura: component('elemental', 'burst', { count: 14, size: 0.5, gravity: 1 }),
  escombros: component('elemental', 'burst', { count: 12, size: 0.55, gravity: 1.2, shape: 'cube' }),
  acido: component('elemental', 'burst', { count: 14, size: 0.4, gravity: 1.3, color: 'primary' }),
  explosion: component('elemental', 'burst', { count: 22, size: 0.9 }),
  corriente: component('elemental', 'ring', { size: 0.8, height: 0.45 }),

  luz: component('espiritual', 'rise', { count: 12, size: 0.4, color: 'glow' }),
  destello: component('espiritual', 'column', { size: 0.34 }),
  almas: component('espiritual', 'rise', { count: 6, size: 0.4, height: 1.3 }),
  drenaje: component('espiritual', 'tether', { count: 8, size: 0.06, reverse: true }),
  vinculo: component('espiritual', 'tether', { count: 6, size: 0.05 }),
  corrupcion: component('espiritual', 'converge', { count: 14, size: 0.55, color: 'secondary' }),
  portal: component('espiritual', 'portal', { size: 0.42 }),
  singularidad: component('espiritual', 'void', { count: 16, size: 0.6 }),
  distorsion: component('espiritual', 'shell', { size: 0.6, wire: true }),
  disolucion: component('espiritual', 'rise', { count: 20, size: 0.45, shape: 'cube' }),
  levitacion: component('espiritual', 'ring', { size: 0.42, rise: 0.6 }),
  transformacion: component('espiritual', 'orbit', { count: 16, size: 0.45, height: 0.9, turns: 2 }),
  invocacion: component('espiritual', 'portal', { size: 0.46, flat: true }),
  eco: component('espiritual', 'echoes', { count: 4, size: 0.4 }),

  curacion: component('apoyo', 'cross', { count: 4, size: 0.16 }),
  recurso: component('apoyo', 'converge', { count: 12, size: 0.5, color: 'glow' }),
  potenciacion: component('apoyo', 'rise', { count: 10, size: 0.4, shape: 'cone' }),
  escudo: component('apoyo', 'shell', { size: 0.52 }),
  aura: component('apoyo', 'ring', { size: 0.55, pulses: 3, height: 0.45 }),
  bendicion: component('apoyo', 'ring', { size: 0.4, height: 1.1 }),
  debilitamiento: component('apoyo', 'fall', { count: 10, size: 0.4 }),
  reparacion: component('apoyo', 'orbit', { count: 6, size: 0.4, shape: 'cube', turns: 1 }),
  estrellas: component('apoyo', 'orbit', { count: 3, size: 0.42, shape: 'star', turns: 1.5 }),

  circulo: component('campo', 'sigil', { size: 0.55 }),
  enredaderas: component('campo', 'vines', { count: 6, size: 0.55 }),
  anillos: component('campo', 'ring', { size: 0.42, height: 0.5, pulses: 2 }),
  cadenas: component('campo', 'orbit', { count: 14, size: 0.36, height: 0.5, turns: 0.5, shape: 'torus' }),
  prision: component('campo', 'shards', { count: 8, size: 0.9, caged: true }),
  trampa: component('campo', 'sigil', { size: 0.34 }),
  tecnologico: component('campo', 'shell', { size: 0.55, wire: true }),
  casillas: component('campo', 'tiles', { size: 0.92 })
});
