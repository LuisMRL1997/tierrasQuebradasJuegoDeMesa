import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEchoBorrowing, createEchoLinks, createEchoMastery, createEchoImitation,
  createEchoReactions, createEchoActions, createEchoTurns
} from '../../js/systems/echo-combat.mjs';

function fixture(overrides = {}) {
  const p={id:'p0',name:'Místico',cls:'mistico',hp:6,fv:3,level:5,
    learned:{link:3,imitate:1},talents:['ecoAdapt','ecoGuard2','ecoRes2','ecoReturn2']};
  const a={id:'p1',name:'Aliado',cls:'arcanista',hp:9,fv:2,learned:{spell:4,ultimate:1}};
  const e={id:'e0',name:'Enemigo',hp:8};
  const logs=[],calls=[];
  const context={
    state:{phase:'battle',round:2,party:[p,a],enemies:[e]},
    ecoCtx:null, echoMatch:null, echoRealTarget:null, echoAttacker:null,
    echoMagic:false, normContext:null,wildPeriodic:false,
    ECHO_PASSIVES:['focus'],ecoKeys:[],ecoTree:{ecoWave:['Onda'],ecoDiscord:['Discordia']},
    alive:u=>u?.hp>0, rank:(u,k)=>u.learned[k]||0, wisdomFree:()=>3,
    skillPool:u=>Object.keys(u.learned),maxSkill26:k=>k==='ultimate'?1:5,
    specs:()=>['fire'],availableSkills:u=>Object.keys(u.learned),
    hasTalent:(u,k)=>!!u.talents?.includes(k),
    getStats:()=>({hp:10,fv:5,actions:3}),effectiveAttr:()=>9,
    area58:()=>1, distance:()=>1, acStarRange:()=>2, at:()=>e,
    valid:()=>true,immune31:()=>false, normEffectOptions:()=>[],
    presenceHit:(u,t,n)=>{calls.push(['pulse',t,n]);return n},
    masteryStart:u=>calls.push(['mastery',u]),log:m=>logs.push(m),
    damage:(u,n)=>{u.hp-=n},current:()=>p,selected:'move',
    beginArcaneStarsTurn:u=>calls.push(['begin',u]),
    endArcaneStarsTurn:()=>calls.push(['end']),
    acFadeFinish:u=>calls.push(['fade',u]),
    ...overrides
  };
  const borrowing=createEchoBorrowing(context);
  const links=createEchoLinks(context);
  const mastery=createEchoMastery(context);
  const imitation=createEchoImitation(context);
  const reactions=createEchoReactions(context);
  const actions=createEchoActions(context);
  const turns=createEchoTurns(context);
  Object.assign(context,borrowing,links,mastery,imitation,reactions);
  return {p,a,e,context,logs,calls,borrowing,links,mastery,imitation,reactions,actions,turns};
}

test('el préstamo limita rangos por reserva triangular y excluye definitivas',()=>{
  const {p,a,context,borrowing}=fixture();
  assert.deepEqual(borrowing.ecoRanks(p,a),{spell:2});
  context.wisdomFree=()=>1;
  assert.deepEqual(borrowing.ecoRanks(p,a),{spell:1});
  context.wisdomFree=()=>0;
  assert.deepEqual(borrowing.ecoRanks(p,a),{});
});

test('la lista de habilidades prestadas conserva las propias y excluye definitivas',()=>{
  const {p,a,borrowing}=fixture();
  p.copyAlly=a.id;
  const list=borrowing.availableSkillsLayer(u=>Object.keys(u.learned));
  assert.deepEqual(list(p),['link','imitate','spell']);
  delete p.copyAlly;
  p.copyEnemy={magic:true};
  assert.deepEqual(list(p),['link','imitate','echoBlow','echoCast']);
});

test('prestar una técnica conserva talentos de Eco y restaura el personaje incluso al fallar',()=>{
  const {p,a,context,borrowing}=fixture();
  p.copyAlly=a.id;
  p.talents.push('focus');
  a.cls='conjurador';
  context.availableSkills=borrowing.availableSkillsLayer(u=>Object.keys(u.learned));
  const before=structuredClone(p),originalLearned=p.learned,originalTalents=p.talents;
  assert.throws(()=>borrowing.ecoBorrow(p,'spell',()=>{
    assert.equal(p.cls,'conjurador');
    assert.deepEqual(p.learned,{spell:2});
    assert.deepEqual(p.talents,['focus','fire']);
    assert.equal(borrowing.echoRank(p,'ecoGuard'),2);
    throw Error('prueba');
  }),/prueba/);
  assert.deepEqual(p,before);
  assert.equal(p.learned,originalLearned);
  assert.equal(p.talents,originalTalents);
  assert.equal(context.ecoCtx,null);
});

test('las propias técnicas nunca cambian la clase ni consumen el préstamo',()=>{
  const {p,a,context,borrowing}=fixture();
  p.copyAlly=a.id;
  context.availableSkills=()=>['link','imitate','acStar','spell'];
  for(const k of ['link','imitate','acStar']){
    assert.equal(borrowing.ecoBorrow(p,k,()=>p.cls),'mistico');
    assert.equal(context.ecoCtx,null);
  }
  const use=borrowing.ultimateRestrictionLayer(()=>true);
  assert.equal(use(p,'ultimate'),false);
  assert.equal(use(a,'ultimate'),true);
});

test('Vínculo se rompe por falta de FV, muerte o pérdida del aliado',()=>{
  const {p,a,context,links}=fixture();
  for(const reason of ['fv','hp','ally']){
    p.hp=6;p.fv=3;a.hp=9;p.copyAlly=a.id;p.ecoStars=2;
    if(reason==='fv')p.fv=0;
    if(reason==='hp')p.hp=0;
    if(reason==='ally')a.hp=0;
    links.checkLinks();
    assert.equal(p.copyAlly,undefined);
    assert.equal(p.ecoStars,0);
  }
  context.state.phase='camp';
  p.copyAlly=a.id;
  links.checkLinks();
  assert.equal(p.copyAlly,a.id);
});

test('Disociación purga primero efectos de Normalidad y después estados históricos',()=>{
  const {p,a,context,links,logs}=fixture();
  p.copyAlly=a.id;p.talents.push('ecoDiss2');p.root=2;p.slow=3;
  let marked=true;
  context.normEffectOptions=()=>marked?[{label:'Marca',clear:()=>{marked=false}}]:[];
  links.loseLink(p);
  assert.equal(marked,false);
  assert.equal(p.root,0);
  assert.equal(p.slow,3);
  assert.equal(p.ecoCleansed,true);
  assert.match(logs[0],/Marca/);
  links.dissociate(p);
  assert.equal(p.slow,3);
});

test('el pulso de rango dos conserva el orden aliado y místico y golpea dos veces',()=>{
  const {p,a,e,links,calls}=fixture();
  p.talents.push('ecoWave2','ecoInterference2');
  links.echoPulse28(p,a,'ecoWave');
  assert.deepEqual(calls,[['pulse',e,5],['pulse',e,5]]);
});

test('Adaptación concede estrellas una sola vez por turno',()=>{
  const {p,a,links}=fixture();
  p.copyAlly=a.id;
  links.establish(p,a);
  assert.equal(p.ecoStars,3);
  assert.deepEqual(p.ecoSeen,[a.id]);
  p.ecoStars=1;
  links.establish(p,a);
  assert.equal(p.ecoStars,1);
});

test('maestría recupera FV y conserva el desbordamiento de Persistencia',()=>{
  const {p,mastery}=fixture();
  p.talents.push('ecoOverflow2');
  p.fv=4;p.ecoSelfActive=true;
  assert.equal(mastery.ecoRecover(p),10);
  assert.equal(p.fv,5);
  p.cls='barbaro';
  assert.equal(mastery.ecoRecover(p),0);
});

test('Concentración y descanso gratuito respetan las reservas de uso',()=>{
  const {p,mastery}=fixture();
  p.talents.push('focus','ecoRest2');
  p.fv=0;mastery.echoFocus(p);
  assert.equal(p.fv,1);
  p.fv=0;mastery.echoFocus(p);
  assert.equal(p.fv,0);
  assert.equal(mastery.freeEchoRest(p),true);
  p.evFrozenTurn=true;
  assert.equal(mastery.freeEchoRest(p),false);
  p.evFrozenTurn=false;p.ecoRestFreeUsed=true;
  assert.equal(mastery.freeEchoRest(p),false);
});

test('Enlace recibe daño real limitado por nivel, vida y orden del grupo',()=>{
  const {p,a,reactions}=fixture();
  p.copyAlly=a.id;p.hp=3;
  assert.equal(reactions.shareDamage(a,7),4);
  assert.equal(p.hp,0);
  assert.equal(p.copyAlly,undefined);
  assert.equal(a.hp,9);
});

test('Represalia restaura el contexto previo incluso si el daño falla',()=>{
  const {p,e,context,reactions}=fixture();
  p.copyEnemy={id:e.id};
  const prev={echoRealTarget:{},normContext:{},echoAttacker:p,wildPeriodic:false};
  Object.assign(context,prev);
  context.damage=(t,n)=>{
    assert.equal(t,e);assert.equal(n,5);
    assert.equal(context.echoRealTarget,e);
    assert.equal(context.normContext,null);
    assert.equal(context.echoAttacker,null);
    assert.equal(context.wildPeriodic,true);
    throw Error('daño');
  };
  assert.throws(()=>reactions.reprisal(p,7),/daño/);
  for(const k of Object.keys(prev))assert.equal(context[k],prev[k]);
  context.damage=(t,n)=>{t.hp-=n};
  assert.equal(reactions.reprisal(p,7),2);
  assert.equal(e.hp,3);
});

test('Resonancia se resuelve en la ronda de la técnica y consume la coincidencia',()=>{
  const {p,a,context,reactions}=fixture();
  p.copyAlly=a.id;
  context.availableSkills=()=>['spell'];
  reactions.trackResonance(p,'spell',0,0);
  reactions.trackResonance(a,'spell',0,0);
  assert.equal(context.echoMatch.p,a);
  reactions.resolveResonance();
  assert.deepEqual([p.fv,a.fv],[4,3]);
  assert.equal(context.echoMatch,null);
  reactions.resolveResonance();
  assert.deepEqual([p.fv,a.fv],[4,3]);
  context.state.round++;
  reactions.trackResonance(a,'spell',0,0);
  assert.equal(context.echoMatch,null);
});

test('Impostor y ocultación consultan la imitación y la ronda vigentes',()=>{
  const {p,e,context,imitation,links}=fixture();
  p.copyEnemy={id:e.id};
  p.talents.push('ecoHide','ecoFriends','ecoFriends2','ecoParasite','ecoReturn','ecoReturn3','ecoSwap');
  assert.equal(imitation.face29(p),e);
  assert.equal(imitation.face29(e),p);
  assert.equal(imitation.hidden29(e,p),true);
  links.ecoClear(p);
  const other={id:'e1'};
  assert.equal(imitation.hidden29(other,p),true);
  context.state.round++;
  assert.equal(imitation.hidden29(other,p),false);
});

test('el inicio y cierre de turno conservan el orden histórico del Eco',()=>{
  const {p,a,context,turns,calls}=fixture();
  p.copyAlly=a.id;p.ecoCleansed=true;p.ecoSpeedGranted=2;
  turns.beginMysticTurn(context.beginArcaneStarsTurn,p);
  assert.equal(p.copyAlly,undefined);
  assert.equal(p.ecoSpeedGranted,0);
  assert.equal(p.ecoCleansed,false);
  p.ecoSelfActive=true;p.wolf=true;p.wolfTurns=2;
  turns.endMysticTurn(context.endArcaneStarsTurn);
  assert.equal(p.ecoSelfActive,false);
  assert.equal(p.wolf,false);
  assert.equal(p.wolfTurns,0);
  assert.deepEqual(calls,[['begin',p],['fade',p],['end']]);
});
