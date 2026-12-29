// Fichas iniciales para la prueba de red: el servidor valida todas las reglas.
// No representan todavía el creador completo del modo individual.
export const heroPresets = Object.freeze([
  {id:'barbaro',label:'Bárbaro',detail:'Carga · combate cercano',attrs:[5,0,0,0,0,0,0,0,0,0],learned:{charge:1},talents:['baIra']},
  {id:'aruspice',label:'Teurgo',detail:'Curación · apoyo',attrs:[0,0,5,0,0,0,0,0,0,0],learned:{heal:1},talents:['wildAruspice']},
  {id:'conjurador',label:'Zahorí',detail:'Fuego · daño a distancia',attrs:[0,0,1,0,4,0,0,0,0,0],learned:{summon:1},talents:['fire']},
  {id:'evocador',label:'Hechicero',detail:'Choque espectral · ataque',attrs:[0,0,1,0,4,0,0,0,0,0],learned:{evshock:1},talents:['evOssuary']}
]);
export function createPresetHero(id,name) {
  const preset=heroPresets.find(item=>item.id===id);
  if (!preset) throw new Error('Clase no disponible en esta prueba');
  return structuredClone({name:name.trim(),cls:id,portrait:1,weapon:0,
    attrs:preset.attrs,learned:preset.learned,talents:preset.talents});
}
