// Migraciones históricas de equipo, encantamientos y estadísticas de enemigos.
export function createEquipmentMigrations(deps) {
  const {
    oldCost55, COSTS_55, hasLearned, ARM, THROW_SKILLS, wildAmmoName, round58,
  } = deps;

  function migrate55(game){
    if(!game||game.scale55||!Array.isArray(game.party))return game;
    for(const p of game.party.concat(Array.isArray(game.enemies)?game.enemies:[])){
      if(!p||typeof p!=='object')continue;
      const legacy={};
      for(const [slot,v] of Object.entries({weapon:p.weapon,armor:p.gear?.armor,offhand:p.offhand})){
        const old=oldCost55[slot][v];
        if(Number.isInteger(old)&&old!==COSTS_55[old])legacy[slot]=v
      }
      if(Object.keys(legacy).length)p.legacy55=legacy
    }
    game.scale55=true;
    return game
  }

  function migrate40(x){
    if(!Array.isArray(x?.party))return x;
    if(Array.isArray(x.fam))x.fam=x.fam.filter(f=>!(f?.name==='Dron'&&f.id==='f'+f.owner&&!f.turret32));
    for(const p of x.party){
      const l=p?.learned;
      if(p?.cls==='encantador'&&l&&Number.isInteger(l.drone)&&l.drone>=1&&l.drone<=5){
        delete l.drone;
        if(!hasLearned(p))p.refund42=true;
      }
      if(l&&typeof l==='object'&&Number.isInteger(l.enRange)&&l.enRange>=1&&l.enRange<=5){
        l.enFocus=Math.max(l.enFocus||0,l.enRange);
        delete l.enRange
      }
      if(p?.weapon32?.k==='enRange')p.weapon32.k='enFocus';
      if(p?.crit32===true)p.crit32=1;
    }
    return x
  }

  function migrate58(x){
    for(const e of x.enemies||[]){
      if(!e.initiative53||e.stats58)continue;
      const v=e.versatility53||0,d=e.dex53||0,a=e.agility||0;
      e.saves=Math.max(0,Math.floor(d/10)-Math.max(0,Math.floor(a/10)-(e.saves||0)));
      if(!e.gear)continue;
      const diff=Math.floor(v/3)-Math.floor(v/2);
      e.hp=Math.min(e.hp,e.max+=diff);
      e.dmg+=diff-Math.floor(d/3);
      e.mobility50+=Math.floor(v/4);
      e.maxFV+=Math.floor((e.cunning||0)/5);
      e.regen53=(e.regen53||0)+Math.floor((e.spirit53||0)/3);
      if(e.durCap57!=null&&ARM[e.gear.armor]?.dur)e.durCap57+=Math.floor(a/5);
      e.stats58=true
    }
    for(const t of [...(x.fam||[]),...x.party.map(p=>p.enShoulder)])for(const shot of t?.rounds32||[]){
      const k=Object.keys(THROW_SKILLS).find(k=>wildAmmoName(k)===shot.name);
      if(k&&k!=='throwConj')shot.power=round58({},k)
    }
  }

  return {
    migrate55, migrate40, migrate58,
  };
}
