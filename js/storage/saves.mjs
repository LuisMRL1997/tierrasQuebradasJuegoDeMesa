const prefix = 'tq:campaign:';
export const LEGACY_SAVE_KEY = 'tq-cazal-v5';

// El retrato 3D necesita la apariencia y el equipo, que las portadas guardadas no tienen.
function withLooks(cover, party) {
  return {...cover, group: cover.group.map((member, i) => {
    const {weapon, offhand, gear, appearance3d} = party?.[i] ?? {};
    return {...member, weapon, offhand, gear, appearance3d};
  })};
}

function cover(id, game, title, updated) {
  return {id, title, updated, stage:game.stage, phase:game.phase,
    group:game.party.map(({name,cls,portrait}) => ({name,cls,portrait}))};
}

// Una campaña es un solo registro: portada y partida se guardan en la misma
// escritura, así no pueden quedar desincronizadas si falla el almacenamiento.
export class SaveRepository {
  constructor(storage) { this.getStorage = typeof storage==='function'?storage:()=>storage; }
  get storage(){return this.getStorage();}
  list() {
    const s = this.storage;
    this.unreadable=0;
    const usable=(c,id)=>c?.id===id && typeof c.title==='string' && Array.isArray(c.group)
      && c.group.every(p=>typeof p?.name==='string');
    return Array.from({length:s.length}, (_,i) => s.key(i))
      .filter(k => k?.startsWith(prefix))
      .flatMap(k => {
        const id=k.slice(prefix.length);
        try{const {cover:c,game}=JSON.parse(s.getItem(k));if(usable(c,id))return [withLooks(c,game?.party)];}catch{}
        this.unreadable++;return [];
      })
      .sort((a,b) => b.updated-a.updated);
  }
  read(id) {
    const record = JSON.parse(this.storage.getItem(prefix+id));
    if (!record?.game) throw Error('No se encontró la campaña.');
    return record.game;
  }
  write(id, game, title) {
    this.storage.setItem(prefix+id, JSON.stringify({cover:cover(id,game,title,Date.now()), game}));
  }
  remove(id) {
    const storage = this.storage;
    if (id === 'original') {
      storage.removeItem(LEGACY_SAVE_KEY);
    }
    storage.removeItem(prefix+id);
  }
  readLegacy() {
    return JSON.parse(this.storage.getItem(LEGACY_SAVE_KEY));
  }
  writeLegacy(game) {
    this.storage.setItem(LEGACY_SAVE_KEY, JSON.stringify(game));
  }
  migrate() {
    const raw = this.storage.getItem(LEGACY_SAVE_KEY);
    if (!raw || this.storage.getItem(prefix+'original')) return;
    const game = JSON.parse(raw);
    if (!Array.isArray(game?.party) || !game.party.length) throw Error('Guardado anterior ilegible.');
    this.write('original',game,'Expedición original');
    this.read('original');
  }
}
