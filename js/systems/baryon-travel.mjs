// Surf y excavación: validación, desplazamiento y resolución de la salida.
export function createBaryonTravelLayers(context) {
  function waveLane(q,dx,dy) {
    const line = [];
    while (!(0,context.free)(q.x,q.y)) {
      const e = (0,context.at)(q.x,q.y);
      if (!e || !context.state.enemies.includes(e) || e.root || e.evAnchor || (0,context.evImmobile)(e)) return null;
      line.unshift(e);
      q={x:q.x+dx,y:q.y+dy};
    }
    return line;
  }

  function rideSurf(p,x,y) {
    const dx=Math.sign(x-p.x),dy=Math.sign(y-p.y),seen=new Set(),n=(0,context.distance)(p,{x,y});
    const lanes=new Set((0,context.waterRank)(p,'surfWide')?[0,-1,1]:[0]);
    p.used.surf=true;
    for (let i=0;i<n;i++) {
      const q={x:p.x+dx,y:p.y+dy};
      for (const j of lanes) {
        const line=waveLane({x:q.x-j*dy,y:q.y+j*dx},dx,dy);
        if (!line) {
          if (!j) return;
          lanes.delete(j);
          continue;
        }
        for (const e of line) {
          (0,context.enemyTravel)(e,{x:e.x+dx,y:e.y+dy},1);
          if (!(0,context.alive)(e) || seen.has(e)) continue;
          seen.add(e);
          (0,context.hurt)(p,e,2);
          if ((0,context.waterRank)(p,'surfSlow')) e.surfSlow=1;
        }
      }
      Object.assign(p,q);
    }
  }

  function useLayer(delegate) {
    return function(p,k) {
      if (p?.burrow) return k==='emerge' && p.burrow.ready;
      if (k==='emerge' || (k==='surf'||k==='dig') && (p.root || (k==='surf'?p.used?.surf:p.digs>=2))) return false;
      return delegate(p,k);
    };
  }

  function validationLayer(delegate) {
    return function(p,k,x,y) {
      if (p?.burrow) return k==='emerge' && p.burrow.ready && (0,context.free)(x,y) &&
        (0,context.distance)(p.burrow,{x,y})<=p.burrow.radius;
      if (k!=='surf') return delegate(p,k,x,y);
      if (!(0,context.alive)(p) || context.state.phase!=='battle' || p.actions<1 || !(0,context.canUseSkill)(p,k)) return false;
      const a=x-p.x,b=y-p.y,d=Math.max(Math.abs(a),Math.abs(b)),dx=Math.sign(a),dy=Math.sign(b);
      return !!(d && d<=Math.min(3,(0,context.skillDef)(p,k)[2]) && (!a||!b||Math.abs(a)===Math.abs(b)) &&
        waveLane({x:p.x+dx,y:p.y+dy},dx,dy));
    };
  }

  function advancedLayer(delegate) {
    return function(p,k,t,x,y,st) {
      if (k==='surf') return rideSurf(p,x,y);
      if (k!=='dig') return delegate(p,k,t,x,y,st);
      p.digs=(p.digs||0)+1;
      p.burrow={x:p.x,y:p.y,radius:5,restore:(0,context.earthRank)(p,'digRestore'),
        stun:(0,context.earthRank)(p,'digStun'),crit:(0,context.earthRank)(p,'digCrit')};
      p.x=p.y=-100;
      (0,context.log)(p.name+' se esconde bajo tierra.');
    };
  }

  function actionLayer(delegate) {
    return function(x,y) {
      const p=(0,context.current)(),b=p?.burrow;
      if (!b) return delegate(x,y);
      if (!(0,context.valid)(p,'emerge',x,y)) return;
      delete p.burrow;
      Object.assign(p,{x,y,casting:'emerge'});
      for (const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(e,p)<=1)) {
        (0,context.hurt)(p,e,3+(0,context.rank)(p,'dig'));
        if (b.stun && (0,context.alive)(e)) (0,context.earthControl)(e,'stun',1);
      }
      p.casting=null;
      p.digCritReady=b.crit;
      context.selected='move';
      (0,context.check)();
      (0,context.save)();
      (0,context.render)();
    };
  }

  return {useLayer,validationLayer,advancedLayer,actionLayer};
}
