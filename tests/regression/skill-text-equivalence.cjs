module.exports = function skillTextEquivalence() {
 const assert=require('node:assert/strict'), crypto=require('node:crypto');
 const entries=[], states=[], random=[];
 const original=Math.random;
 let seed=1968;
 Math.random=()=>{seed=seed*16807%2147483647;const value=seed/2147483647;random.push(value);return value};
 try{
  for(const cls of Object.keys(C)){
   for(const n of [1,3,5]){
    const p={id:'p0',name:'Ada',cls,attrs:[5,5,5,5,5,5,5,5,5,5],
     level:10,weapon:0,hp:20,fv:12,actions:4,attacks:0,armor:0,armorDur:0,
     gear:{armor:1,relics:[]},offhand:'none',talents:cls==='conjurador'?
      ['fire','air','water','earth','wild','normality','distortion','tempestSpec']:[],
     learned:{},inventory:{stone:2,knife:2,gel:2},conjured:{conjknives:[3]},
     used:{},talTurn:{},pain:{},saves:0,x:1,y:1};
    state={party:[p],order:['p0'],active:0,phase:'battle',enemies:[],fam:[],walls:[],
     log:[],stage:0,round:1,airZones:[],geysers:[],acZones:[],items:{gel:2}};
    const keys=[...new Set([...skillPool(p),'move','hit','rest','collectStones','throwKnife','throwConj','gel'])];
    for(const k of keys)if(S[k])p.learned[k]=n;
    for(const k of keys.filter(k=>S[k])){
     entries.push([cls,n,k,skillDef(p,k),skillDescription(p,k),skillDescription(p,k,n)]);
    }
    states.push(structuredClone(state));
    p.physical59=1;p.daze62=1;
    for(const k of ['move','hit','collectStones','throwKnife'])entries.push([cls,n,'modified',k,skillDef(p,k)]);
    if(cls==='aruspice'){
     for(const form of ['tiger','wolf','bear']){
      p[form]=true;entries.push([cls,n,form,skillDef(p,'hit'),skillDef(p,'move')]);delete p[form];
     }
    }
    states.push(structuredClone(state));
   }
  }
  const digest=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const result={entries:entries.length,randomCalls:random.length,textHash:digest(entries),stateHash:digest(states),randomHash:digest(random)};
  assert.deepEqual(result,{
   entries:825,randomCalls:0,
   textHash:'dccec7dfa6adea8485b077d55b8dcb69e62cfbc05dbeab448d2d17616711d382',
   stateHash:'d3b52439622c26f66e431b518f13e191c021c86181fe2fb55bde8e9986abc2fb',
   randomHash:'4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
  });
  console.log('Fase 6.8: 825 consultas de habilidades, estados y ausencia de tiradas idénticos a 6.7 OK');
 }finally{Math.random=original}
};
