// Radiancia: reglas históricas, con dependencias de la campaña vigente.
export function createRadianceHerbal(context) {
  // El alcance de plantación y la distancia del vínculo son distintos.
  function herbalLimit(p,n=(0,context.rank)(p,'herbal')||1){
    return (0,context.getStats)({...p,tiger:false,bear:false,wolf:false}).move+2+Math.max(0,n-1)
  }
  function activeHerbal(p,game=context.state){
    return (game?.fam||[]).find(f=>f.herbal&&f.owner===p.id&&(0,context.alive)(f))
  }
  function enforceHerbalLinks(game=context.state){
    if(game?.phase!=='battle')return;
    for(const f of game.fam||[]){
      if(!f.herbal||f.radPosthumous||!(0,context.alive)(f))continue;
      const p=game.party.find(a=>a.id===f.owner);
      if(!(0,context.alive)(p)||(0,context.distance)(p,f)>(0,context.herbalLimit)(p)){
        f.hp=0;
        game.log.unshift('La Herbal de '+(p?.name||'su Teurgo')+' se marchita: '+(!(0,context.alive)(p)?'ha perdido a su Teurgo.':'se ha roto el vínculo por distancia.'));
        game.log=game.log.slice(0,70);
        (0,context.lastFlower)(f,game)
      }
    }
  }
  function photosynthesisStart(p){
    const f=(0,context.activeHerbal)(p);
    const r=(0,context.talRank)(p,'photosynthesis');
    if(!r||!f)return 0;
    const d=(0,context.distance)(p,f);
    if(d<1||d>(r>=2?2:1))return 0;
    const v=Math.min(r>=3?2:1,Math.max(0,(0,context.getStats)(p).fv-p.fv));
    p.fv+=v;
    if(v)(0,context.log)(p.name+' · Fotosíntesis: +'+v+' FV.');
    return v
  }
  function lastFlower(f,game=context.state){
    if(!f?.herbal||(0,context.alive)(f)||f.lastBloomDone||!game||game.phase!=='battle')return 0;
    f.lastBloomDone=true;
    const p=game.party.find(a=>a.id===f.owner);
    if(!p)return 0;
    const n=(0,context.talRank)(p,'lastflower');
    if(!n)return 0;
    let total=0;
    for(const t of game.party.filter(a=>(0,context.alive)(a)&&(0,context.distance)(a,f)<=n)){
      const h=(0,context.restore)(t,p.level+n-1);
      if(h){
        total+=h;
        game.log.unshift(p.name+' · Última flor: +'+h+' PS a '+t.name+'.')
      }
    }
    game.log=game.log.slice(0,70);
    return total
  }
  function herbalBreaksAt(p,x,y){
    const f=(0,context.activeHerbal)(p);
    return !!f&&(0,context.distance)({x,y},f)>(0,context.herbalLimit)(p)
  }
  function herbalEnd(p){
    (0,context.enforceHerbalLinks)();
    let f=(0,context.activeHerbal)(p);
    if(f){
      (0,context.healMost)(f,f.heal,t=>{
        const r=(0,context.talRank)(p,'pollination');
        if(r){
          (0,context.addRejuv)(p,t,r>=3?2:1);
          if(r>=2)(0,context.addRenew)(p,t)
        }
      });
      let n=(0,context.talRank)(p,'field');
      if(n)for(let t of context.state.party.filter(a=>(0,context.alive)(a)&&(0,context.distance)(a,f)<=Math.min(n,2))){
        let h=(0,context.restore)(t,n);
        if(h)(0,context.log)(p.name+' · Jardín vital: +'+h+' PS a '+t.name)
      }
    }
  }
  function territoryIntercept(t){
    if(!t?.herbal)return t;
    const p=context.state.party.find(a=>a.id===t.owner),r=(0,context.talRank)(p||{},'territory');
    if(!(0,context.alive)(p)||!r||!(p.tiger||p.bear)||(0,context.distance)(p,t)>2)return t;
    if(p.territoryRound!==context.state.round){
      p.territoryRound=context.state.round;
      p.territoryCount=0
    }
    if((p.territoryCount||0)>=r)return t;
    p.territoryCount=(p.territoryCount||0)+1;
    (0,context.log)(p.name+' · Territorio salvaje: intercepta el ataque a Herbal.');
    return p
  }
  function maintainHerbal(p,game=context.state){
    if(!(0,context.alive)(p)||p.cls!=='aruspice'||game?.phase!=='battle')return 0;
    const f=(0,context.activeHerbal)(p,game);
    if(!f||p.fv>=1)return 0;
    f.hp=0;
    game.log.unshift('La Herbal de '+p.name+' se marchita por falta de Voluntad.');
    game.log=game.log.slice(0,70);
    (0,context.lastFlower)(f,game);
    return 1;
  }
  return {
    herbalLimit,
    activeHerbal,
    enforceHerbalLinks,
    photosynthesisStart,
    lastFlower,
    herbalBreaksAt,
    herbalEnd,
    territoryIntercept,
    maintainHerbal
  };
}
