export function createEchoLinks(context) {
  function ecoClear(p){
    if(!p)return;
    loseLink(p);
    endSelf28(p);
    if(p.copyEnemy&&(0,context.echoRank)(p,'ecoFriends')===2&&context.state?.phase==='battle')p.ecoAfter29={id:p.copyEnemy.id,round:context.state.round};
    delete p.copyEnemy
  }

  function echoPulse28(p,ally,key){
    const n=(0,context.echoRank)(p,key);
    if(!n||!ally||context.state?.phase!=='battle')return;
    const boost=(0,context.echoRank)(p,'ecoInterference'),radius=boost?2:1;
    const base=(n===3?4:2)+(0,context.area58)(p)+(boost===2?2:0);
    for(const origin of n>=2?[ally,p]:[ally]){
      for(const enemy of context.state.enemies){
        if(!(0,context.alive)(enemy)||(0,context.distance)(enemy,origin)>radius)continue;
        const hit=(0,context.presenceHit)(p,enemy,base);
        (0,context.log)(context.ecoTree[key][0]+' inflige '+hit+' a '+enemy.name+'.')
      }
    }
  }

  function endSelf28(p){
    if(!p.ecoSelfActive)return;
    p.ecoSelfActive=false;
    echoPulse28(p,p,'ecoDiscord')
  }

  function loseLink(p){
    if(!p?.copyAlly)return;
    const former=context.state.party.find(a=>a.id===p.copyAlly);
    delete p.copyAlly;
    p.ecoStars=0;
    dissociate(p);
    if(p.hp>0)p.hp=Math.min(p.hp,(0,context.getStats)(p).hp);
    (0,context.log)(p.name+' · Vínculo roto.');
    echoPulse28(p,former,'ecoDiscord')
  }

  function checkLinks(){
    if(context.state?.phase==='battle')for(let p of context.state.party)if((0,context.echoRank)(p,'ecoLegacy')&&(0,context.alive)(p))p.hp=Math.min(p.hp,(0,context.getStats)(p).hp);
    if(context.state?.phase==='battle')for(let p of context.state.party){
      if(p.copyAlly&&(!(0,context.alive)(p)||p.fv<=0||!context.state.party.some(a=>a.id===p.copyAlly&&(0,context.alive)(a))))loseLink(p);
      if(p.ecoSelfActive&&(!(0,context.alive)(p)||p.fv<=0))endSelf28(p)
    }
  }

  function establish(p,t){
    if(p.fv<=0){
      loseLink(p);
      return
    }
    let seen=p.ecoSeen??=[];
    if(!seen.includes(t.id))seen.push(t.id);
    let cls=(0,context.adapted)(p);
    if(!['aruspice','arcanista'].includes(cls)||p.talTurn?.echoTriggered)return;
    (p.talTurn??={}).echoTriggered=true;
    if(cls==='aruspice')(0,context.masteryStart)(p);
    else p.ecoStars=0; // Adaptación hereda ahora el daño directo al atacar, no proyectiles.
  }

  function dissociate(p){
    if(context.state?.phase!=='battle'||!(0,context.alive)(p)||!(0,context.echoRank)(p,'ecoDiss')||p.ecoCleansed)return;
    for(let remaining=(0,context.echoRank)(p,'ecoDiss');remaining>0;remaining--){
      let q=(0,context.normEffectOptions)(p,true)[0];
      if(!q)for(let [k,label] of [['root','Inmovilización'],['slow','Ralentización'],['stun','Aturdimiento'],['earthDazedActive','Atontamiento']])if(p[k]>0){
        q={label,clear:()=>{
            p[k]=0
          }};
        break
      }
      if(!q)return;
      q.clear();
      p.ecoCleansed=true;
      (0,context.log)(p.name+' · Disociación elimina '+q.label+'.')
    }
  }
  return { ecoClear, echoPulse28, endSelf28, loseLink, checkLinks, establish, dissociate };
}
