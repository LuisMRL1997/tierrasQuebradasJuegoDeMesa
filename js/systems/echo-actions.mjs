export function createEchoActions(context) {
  const copiedActionLayer = delegate => function(x,y){
    let p=(0,context.current)(),k=context.selected;
    if(p?.cls!=='mistico')return delegate(x,y);
    if(!(0,context.valid)(p,k,x,y))return;
    if(!['link','imitate',...(0,context.ecoEnemyKeys)(p)].includes(k))return (0,context.ecoBorrow)(p,k,()=>delegate(x,y));
    let t=(0,context.at)(x,y);
    p.actions--;
    p.fv-=(0,context.skillDef)(p,k)[3];
    if((0,context.skillDef)(p,k)[3]>0)(0,context.echoFocus)(p);
    if(k==='link'){
      (0,context.ecoClear)(p);
      if(t===p){
        p.ecoSelfUsed=true;
        p.ecoSelfActive=true;
        p.actions++;
        (0,context.log)(p.name+' · Alter ego: +1 acción.')
      }
      else{
        p.copyAlly=t.id;
        (0,context.establish)(p,t);
        if(p.copyAlly)(0,context.log)(p.name+' establece Vínculo con '+t.name+'.')
      }
      if(p.copyAlly||p.ecoSelfActive)(0,context.echoPulse28)(p,t,'ecoWave');
    }
    else if(k==='imitate'){
      (0,context.ecoClear)(p);
      if(p.imitationUsed)p.secondImitation=true;else p.firstImitation=t.id;
      p.imitationUsed=true;
      if((0,context.echoRank)(p,'ecoUsurp')){
        t.ecoSkip=true;
        (0,context.log)(t.name+' · Usurpación anula su próximo ataque.')
      }
      let before=(0,context.getStats)(p).actions;
      delete p.ecoAfter29;
      p.copyEnemy={id:t.id,luck:t.luck??t.attrs?.[7]??(context.state.stage+1),armor:Math.max(0,t.armor||0),agility:t.agility??Math.max(0,3*((0,context.enemyMove)(t)-1)),name:t.name,range:(0,context.enemyRange)(t),magic:context.state.stage>0&&!t.sealed};
      p.actions+=Math.max(0,(0,context.getStats)(p).actions-before-(p.ecoSpeedGranted||0));
      p.ecoSpeedGranted=Math.max(p.ecoSpeedGranted||0,(0,context.getStats)(p).actions-before);
      (0,context.log)(p.name+' imita a '+t.name+' e inflige '+(0,context.presenceHit)(p,t,3+(0,context.rank)(p,'imitate')+(0,context.skill58)(p))+' de daño.')
    }
    else {
      let magic=k==='echoCast';
      (0,context.hurt)(p,t,(0,context.physicalBase)(p,!magic&&p.copyEnemy.range===1)+(magic?0:(0,context.general58)(p)+(0,context.dexBonus)(p)),0,magic,magic)
    }
    context.selected='move';
    (0,context.check)();
    (0,context.save)();
    (0,context.render)()
  };

  const actionLayer = delegate => function(x,y){
    let p=(0,context.current)(),k=context.selected;
    if(!p)return;
    let prev=context.echoAttacker,prevMagic=context.echoMagic;
    context.echoAttacker=p;
    context.echoMagic=false;
    try{
      if(p.cls==='mistico'){
        if(!(0,context.valid)(p,k,x,y))return;
        if(k==='acStar'){
          let t=(0,context.at)(x,y);
          p.ecoStars--;
          let v=(0,context.star58)(p,t);
          (0,context.log)(p.name+' · Lluvia de estrellas: '+v+' de daño.');
          context.selected='move';
          (0,context.check)();
          (0,context.save)();
          (0,context.render)();
          return
        }
        let copied=(0,context.ecoEnemyKeys)(p).includes(k)||!!(0,context.ecoSource)(p)&&!['link','imitate'].includes(k)&&(0,context.availableSkills)(p).includes(k);
        context.echoMagic=(0,context.hasTalent)(p,'power')&&(k==='imitate'||k==='echoCast'||(copied&&(0,context.skillDef)(p,k)[3]>0));
        if(copied&&(0,context.echoRank)(p,'ecoMirror'))p.ecoNext=2*(0,context.echoRank)(p,'ecoMirror');
        if(k==='hit'||k==='throwConj'||Object.hasOwn(context.THROW_SKILLS,k)){
          const target=(0,context.at)(x,y);
          (0,context.loseLink)(p);
          if(target&&!(0,context.alive)(target)){
            context.selected='move';
            (0,context.check)();
            (0,context.save)();
            (0,context.render)();
            return
          }
        }
      }
      (0,context.trackResonance)(p,k,x,y);
      return delegate(x,y)
    }finally{
      (0,context.resolveResonance)();
      context.echoAttacker=prev;
      context.echoMagic=prevMagic;
      (0,context.checkLinks)()
    }
  };

  const restLayer = delegate => function(){
    let p=(0,context.current)();
    if(p?.cls==='mistico'&&(0,context.canUseSkill)(p,'rest')&&context.state.phase==='battle'){
      (0,context.loseLink)(p);
      (0,context.endSelf28)(p);
    }
    return delegate()
  };
  return { copiedActionLayer, actionLayer, restLayer };
}
