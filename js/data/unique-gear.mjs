// Piezas únicas de campaña: no se compran, no salen en sorteos genéricos ni las usan enemigos.
export const SERPENT_DAGGER = Object.freeze([
  'Colmillo de serpiente pequeño', 1, 1, 1,
  'Tu primer ataque o habilidad ofensiva acelera 1 golpe el crítico (recarga 2). Al usar una habilidad invoca una serpiente aliada (recarga 5).'
]);

export const CROCODILE_CUIRASS = Object.freeze({
  name: 'Pechera de piel de cocodrilo', armor: 3, dur: 3, req: 0, price: 0, attrs: { 6: 2 }, unique: true
});

export const ACCESSORIES = Object.freeze({
  crocodileGloves: { slot: 'gloves', name: 'Guantes de piel de cocodrilo', armor: 1, attrs: { 9: 2 }, desc: '+1 de protección y +2 Pericia.' },
  crocodileBoots: { slot: 'boots', name: 'Botas de piel de cocodrilo', armor: 1, move: 1, desc: '+1 de protección y movimiento +1.' },
  burrowGloves: { slot: 'gloves', name: 'Guantes de garra cosida', attrs: { 9: 1 }, desc: '+1 Pericia.' },
  burrowBoots: { slot: 'boots', name: 'Botas forradas de pelaje', move: 1, desc: '+1 movimiento.' },
  boneClaws: { slot: 'gloves', name: 'Guantes de placas de hueso', armor: 1, desc: '+1 de protección.' }
});

export const ACCESSORY_SLOTS = Object.freeze(['gloves', 'boots']);
