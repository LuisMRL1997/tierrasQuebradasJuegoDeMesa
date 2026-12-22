module.exports = function equivalenciaEfectos34() {
 const assert = require('node:assert/strict');
 const crypto = require('node:crypto');
 const originalRandom = Math.random;
 const rolls = [], snapshots = [];
 let seed = 1934;
 const clone = value => JSON.parse(JSON.stringify(value));
 const hash = value => crypto.createHash('sha256')
  .update(JSON.stringify(value)).digest('hex');
 Math.random = () => {
  seed = seed * 16807 % 2147483647;
  const roll = seed / 2147483647;
  rolls.push(roll);
  return roll;
 };

 function hero(id, cls, x, talents = []) {
  return {
   id,name:id,cls,attrs:[5,5,5,5,5,5,5,5,5,5],
   level:10,hp:40,fv:8,actions:4,attacks:0,
   weapon:0,armor:0,armorDur:0,offhand:'none',
   gear:{armor:0,relics:[]},talents,learned:{},
   inventory:{stone:1},used:{},talTurn:{},pain:{},
   saves:0,x,y:1,relicBattle:{},relicTurn:{}
  };
 }
 function fixture(cls,hp,talents=[]) {
  const p=hero('p0',cls,1,talents);
  const a=hero('p1','mistico',2);
  const e={id:'e0',name:'Enemigo',hp,max:40,
   x:3,y:1,armor:0,armorDur:0,range:1};
  const b={id:'e1',name:'Vecino',hp:40,max:40,
   x:3,y:2,armor:0,armorDur:0,range:1};
  state={party:[p,a],order:['p0','p1'],active:0,
   phase:'battle',practice:true,enemies:[e,b],
   fam:[],walls:[],airZones:[],geysers:[],log:[],
   stage:1,round:1,relicInventory:[],
   progressionVersion:1,traits:[]};
  return {p,a,e,b};
 }
 function record(label, result=null) {
  snapshots.push({label,result,state:clone(state)});
 }
 const enemyCases={
  empty(e){},
  fire(e){ e.immolation={p0:2,p1:{damage:3,turns:2}};
   e.ignition={p0:{damage:1,turns:1}}; },
  radiant(e){e.bleedTurns=2;e.bindingVines={p0:2,p1:1};
   e.briarFire={p0:{power:2,turns:2}};
   e.claws={p0:{count:2,level:2}};
   e.greatClaws={p1:{count:1,level:1}};},
  poison(e){e.wildPoison={p0:{count:2,power:1}};
   e.wildParasite={damage:2};},
  spirit(e){e.evCrystal={owner:'p0',count:2,cap:3};
   e.evPrison={p0:{damage:2,turns:2}};
   e.evTear={p0:{damage:1,turns:2,hits:1}};
   e.evChill={damage:1};e.evLance=true;},
  physical(e){e.baRends={p0:{n:2,turns:3}};
   e.burn44={p0:{n:1,left:2}};
   e.edgeBleed40={owner:'p0',n:1,turns:2};
   e.disarmed26=true;e.baChallenge={id:'p0',turns:2};
   e.inhibit44=2;e.sealed=2;e.airDaze=2;e.airWeak=2;},
  gravity(e){e.acGravity={x:2,y:1,travel:2,damage:2,still:1};},
  mixed(e){for(const [k,fn] of Object.entries(enemyCases))
   if(k!=='mixed')fn(e);}
 };
 try {
  for(const cls of Object.keys(C)) {
   for(const hp of [0,1,7,40]) {
    for(const [name,setup] of Object.entries(enemyCases)) {
     const {e}=fixture(cls,hp);
     setup(e);
     for(let turn=0;turn<3;turn++){
      clawEnd(e);
      record([cls,hp,name,turn]);
     }
    }
   }
   for(const hp of [0,1,7,40]) {
    for(const mode of ['normal','inmune','salvamento']) {
     const {p}=fixture(cls,40);
     p.hp=hp;
     if(mode==='inmune')p.divine31=true;
     if(mode==='salvamento')p.saves=1;
     burn63(p,2);
     venom63(p,{ai62:{talent:'Toxicidad',rank:2}});
     Object.assign(p,{parasite63:{id:'e0',left:2},
      break62:2,armor:2,armorDur:2,prison62:2,
      numb62:6,heavy62:1,stunned62:1,progress63:2,
      mute62:2,disarm62:1,taunt62:'e0',lock62:'e0'});
     for(let turn=0;turn<3;turn++){
      beginHero62(p);record([cls,hp,mode,turn,'inicio']);
      endHero62(p);record([cls,hp,mode,turn,'fin']);
     }
    }
   }
  }
  for(const side of ['hero','enemy']) {
   for(const mode of ['default','all','legacy','selected']) {
    const {p,a,e}=fixture('conjurador',40,
     ['normality','normPurify','normRestore']);
    const t=side==='hero'?a:e;
    enemyCases.mixed(t);
    Object.assign(t,{root:2,normRootMagic:true,
     normHeal:{p0:2,p1:3},normNull:{p0:1},
     normInterf:{p1:2},shield:4,thorns:{p0:1},
     distortionMarks:2,distSources:['p0','p0']});
    const options=normEffectOptions(t,side==='hero')
     .map(({k,label})=>({k,label}));
    const keys=mode==='all'?options.map(o=>o.k):
     mode==='selected'?options.filter((_,i)=>i%2===0).map(o=>o.k):undefined;
    const result=mode==='legacy'?conjPurge(t):normPurge(p,t,keys);
    record([side,mode],{options,result});
   }
  }
  for(const talent of [[],['renew'],['renew','renew2']]){
   const {p,a}=fixture('aruspice',40,talent);
   a.hp=3;
   addRejuv(p,a,2);addRejuv(a,a);
   for(let i=0;i<3;i++)addRenew(p,a);
   record(['renew',talent,'aplicar']);
   renewEnd(a);record(['renew',talent,'resolver']);
   expireRejuv(p);record(['renew',talent,'expirar']);
  }
  const result={snapshots:snapshots.length,randomCalls:rolls.length,
   randomHash:hash(rolls),stateHash:hash(snapshots)};
  console.log('EQUIVALENCIA34',JSON.stringify(result));
  assert.equal(result.snapshots,1193);
  assert.equal(result.randomCalls,0);
  assert.equal(result.randomHash,
   '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945');
  assert.equal(result.stateHash,
   'c60afa9bdcfbc3b1307dc6ea5bac9b7ba4cca323d5cd8db22273d02b5cbcbc94');
  console.log('Fase 3.4: 1193 estados de efectos identicos a 3.3 OK');
 }finally{
  Math.random=originalRandom;
 }
};
