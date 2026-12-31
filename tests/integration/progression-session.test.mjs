import test from 'node:test';
import assert from 'node:assert/strict';
import { createCommandSession } from '../../js/engine/command-session.mjs';
import { CLASS_TALENTS, PROGRESSION_METADATA } from '../../js/data/progression-metadata.mjs';
import { createCombatSession } from '../helpers/combat-session.mjs';
import { EXAMPLE_METADATA } from '../fixtures/progression-example.mjs';

const session = () => createCombatSession({ progressionMetadata: EXAMPLE_METADATA });
const barbarian = (overrides = {}) => ({
  id: 'p0', name: 'Ada', cls: 'barbaro', level: 1, attrs: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0], weapon: 0,
  gear: { armor: 1, relics: [] }, offhand: 'none', talents: ['baIra'], learned: { pummel: 1 }, ...overrides
});
const sheet = (overrides = {}) => ({
  name: 'Ada', cls: 'barbaro', portrait: 1, weapon: 0, attrs: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  learned: { pummel: 1 }, talents: ['baIra'], ...overrides
});
const create = hero => createCommandSession({ randomSeed: 1, progressionMetadata: EXAMPLE_METADATA })
  .dispatch({ type: 'game.create', party: [hero] });
const codes = (game, hero) => game.buildProgression.creationIssues(hero).map(issue => issue.code);

test('la creación exige una ofensiva inicial y avisa sin bloquear por los puntos reservados', () => {
  const game = session();
  assert.deepEqual(codes(game, barbarian()), []);
  assert.deepEqual(codes(game, barbarian({ learned: { knockdown: 1 } })), ['INITIAL_OFFENSE']);
  assert.deepEqual(codes(game, barbarian({ attrs: Array(10).fill(0), talents: [], learned: {} })),
    ['ATTRIBUTES', 'SKILL', 'INITIAL_OFFENSE', 'TALENT']);
  assert.match(game.buildProgression.creationWarnings(barbarian({ learned: {} }))[0], /puedes reservarlos/);
  assert.equal(create(sheet()).ok, true);
  assert.equal(create(sheet({ learned: { knockdown: 1 } })).code, 'INVALID_CHARACTER');
});

test('sin metadatos la creación no exige ofensiva inicial', () => {
  assert.deepEqual(codes(createCombatSession({progressionMetadata:{}}), barbarian({ learned: { knockdown: 1 } })), []);
});

test('el nivel del catálogo limita cada rango y cada talento', () => {
  const game = session();
  const hero = barbarian({ learned: { charge: 1 } });
  assert.equal(game.canRank(hero, 'charge'), false);
  assert.deepEqual(game.buildProgression.evaluate(hero, 'skill', 'charge').requirements, ['Requiere nivel 3.']);
  hero.level = 3;
  assert.equal(game.canRank(hero, 'charge'), true);
  const novice = barbarian({ talents: ['baStrength'] });
  assert.equal(game.initialTalent(novice), false);
  assert.equal(game.initialTalent({ ...novice, level: 2 }), true);
});

test('una recomendación negativa o un descarte no impiden aprender', () => {
  const game = session();
  const hero = barbarian({ level: 2, learned: { knockdown: 1 }, discarded: { skills: ['lowKick'], talents: [] } });
  assert.equal(game.buildProgression.evaluate(hero, 'skill', 'lowKick').status, 'discarded');
  assert.equal(game.canRank(hero, 'lowKick'), true);
  assert.equal(game.buildProgression.evaluate(hero, 'skill', 'shout').status, 'lowCompat');
  assert.equal(game.canRank(hero, 'shout'), true);
});

test('el repertorio completo de las siete clases solo contiene claves de catálogo', () => {
  const game = createCombatSession();
  for (const cls of Object.keys(CLASS_TALENTS)) {
    const hero = barbarian({ cls, talents: [], learned: {} });
    const all = game.buildProgression.repertoire(hero);
    assert.ok(all.skill.length > 0 && all.talent.length > 0, cls);
    for (const [kind, keys] of Object.entries(all)) {
      for (const key of keys) {
        assert.doesNotThrow(() => game.buildProgression.evaluate(hero, kind, key), `${cls} ${key}`);
        assert.ok(game.characterOperations.changeDiscard(hero, kind, key), `${cls} ${key}`);
      }
    }
  }
});

test('los descartes viajan en la ficha y en el guardado, y las partidas antiguas siguen valiendo', () => {
  const discarded = { skills: ['charge'], talents: ['baStrength'] };
  const result = create(sheet({ discarded }));
  assert.deepEqual(result.snapshot.party[0].discarded, discarded);
  assert.equal(create(sheet({ discarded: { skills: ['nada'] } })).code, 'INVALID_CHARACTER');

  const game = createCombatSession();
  const save = structuredClone(result.snapshot);
  assert.ok(game.validImport(structuredClone(save)));
  assert.deepEqual(game.initState(structuredClone(save)).party[0].discarded, discarded);
  delete save.party[0].discarded;
  assert.ok(game.validImport(structuredClone(save)));
  save.party[0].discarded = { skills: ['<img>'] };
  assert.ok(!game.validImport(save));
});

test('el refugio no avanza con atributos sin repartir, pero sí con puntos de habilidad', () => {
  const game = createCombatSession();
  const state = { phase: 'victory', stage: 0, party: [barbarian({ upgrade: 1, tp: 0 })] };
  assert.equal(game.campOperations.advanceMission(structuredClone(state)), null);
  assert.equal(game.campOperations.advanceMission(structuredClone(state), { allowPending: true }), 'encounter');
  state.party[0].upgrade = 0;
  assert.equal(game.campOperations.advanceMission(state), 'encounter');
});

test('otra escuela no permite saltarse la ofensiva inicial del Zahorí', () => {
  const game = createCombatSession({progressionMetadata: {skills: {immolate: {categories: ['initialOffense']}}}});
  const zahori = (school, learned) => barbarian({cls: 'conjurador', talents: [school], learned});
  assert.ok(codes(game, zahori('water', {conjbread: 1})).includes('INITIAL_OFFENSE'));
  assert.ok(codes(game, zahori('fire', {conjbread: 1})).includes('INITIAL_OFFENSE'));
  assert.ok(!codes(game, zahori('fire', {immolate: 1})).includes('INITIAL_OFFENSE'));
});

test('la técnica gratuita de una escuela respeta el nivel de su primer rango', () => {
  const game = createCombatSession({progressionMetadata: {skills: {waterlash: {levels: [3]}}}});
  const hero = barbarian({cls: 'conjurador', talents: ['water'], learned: {}});
  assert.equal(game.rank(hero, 'waterlash'), 0);
  assert.equal(game.canRank(hero, 'waterlash'), false);
  hero.level = 3;
  assert.equal(game.rank(hero, 'waterlash'), 1);
});

test('las condiciones de reliquia reconocen la instancia equipada', () => {
  const metadata = {skills: {pummel: {synergies: [{when: {relic: ['beggarCore']}}]}}};
  const game = createCombatSession({progressionMetadata: metadata});
  game.state = {party: [], relicInventory: [{id: 'r1', key: 'beggarCore'}]};
  const status = relics => game.buildProgression
    .evaluate(barbarian({gear: {armor: 1, relics}}), 'skill', 'pummel').status;
  assert.equal(status(['r1']), 'recommended');
  assert.equal(status(['r2']), 'neutral');
  assert.equal(status([]), 'neutral');
});

test('el repertorio del Zahorí incluye Invocar dragón antes de Tempestad', () => {
  const game = createCombatSession();
  const hero = barbarian({cls: 'conjurador', talents: [], learned: {}});
  assert.ok(game.buildProgression.repertoire(hero).skill.includes('invokedragon'));
  assert.ok(game.characterOperations.changeDiscard(hero, 'skill', 'invokedragon'));
});

test('los rangos reales del Arcanista se separan tres niveles, sin bloquear builds por afinidad', () => {
  const game = createCombatSession();
  const bases = {
    acReap:1, acCrit:3, acDeep:1, acDevastate:7, acAmbush:3, acCarve:3,
    acMass:5, acPierce:5, acForce:1, acSky:1, acJump:1, acDilation:7,
    acInertia:3, acVoracious:1, acConsume:3, acLock:3, acDestiny:1
  };
  for (const [key,start] of Object.entries(bases)) {
    const hero = barbarian({ cls:'arcanista', talents:[], learned:{acDis:1}, level:start, tp:3 });
    for (let i=0;i<3;i++) {
      const next=key+(i?i+1:'');
      hero.level=start+3*i-1;
      if (hero.level>0) assert.equal(game.characterOperations.changeTalent(hero,next,false), false,next);
      hero.level=start+3*i;
      assert.equal(game.characterOperations.changeTalent(hero,next,false), true,next);
      if (i) assert.equal(game.characterOperations.changeTalent({...hero,talents:[],tp:1},next,false),false,next+' requiere el rango previo');
      assert.ok(hero.talents.includes(next));
    }
  }
  const telekinetic = barbarian({ cls:'arcanista', learned:{acVolley:1}, talents:[], level:3 });
  assert.equal(game.buildProgression.evaluate(telekinetic,'talent','acCarve').status,'recommended');
  assert.equal(game.buildProgression.evaluate({...telekinetic,learned:{acDis:1}},'talent','acCarve').status,'lowCompat');
  assert.equal(game.characterOperations.changeTalent({...telekinetic,learned:{acDis:1},tp:1},'acCarve',false),true);
});

test('los guardados previos conservan Tallado I antes de nivel 3 y los rangos nuevos son importables', () => {
  const game=createCombatSession();
  const create=createCommandSession({randomSeed:1});
  const result=create.dispatch({type:'game.create',party:[sheet({cls:'arcanista',attrs:[0,0,2,0,0,0,0,0,3,0],learned:{acDis:1},talents:['acPost']})]});
  assert.equal(result.ok,true);
  const old=structuredClone(result.snapshot);
  old.party[0].learned={acClone:2}; // Héroe creado antes de los requisitos: no borrar ni bloquear combate.
  old.party[0].talents=['acCarve'];
  assert.equal(game.validImport(structuredClone(old)),true);
  const restored=game.initState(structuredClone(old)).party[0];
  assert.deepEqual(restored.talents,['acCarve']);
  assert.equal(restored.learned.acClone,2);
  assert.equal(game.canRank(restored,'acTeleport'),true);
  const updated=structuredClone(old);
  updated.party[0].level=9;
  updated.party[0].talents=['acCarve','acCarve2','acCarve3'];
  assert.equal(game.validImport(structuredClone(updated)),true);
  assert.deepEqual(game.initState(structuredClone(updated)).party[0].talents,updated.party[0].talents);
});

test('Arcanista: primera ofensiva obligatoria, también en el comando de creación', () => {
  const game=createCombatSession();
  const draft=barbarian({id:undefined,cls:'arcanista',learned:{},talents:['acSky'],attrs:[0,0,3,0,0,0,0,0,2,0]});
  assert.equal(game.canRank(draft,'acTeleport'),false);
  assert.match(game.buildProgression.evaluate(draft,'skill','acTeleport').requirements.join(' '),/ofensiva inicial/i);
  for (const skill of ['acDis','acVoid','acVolley']) {
    assert.equal(game.canRank(draft,skill),true);
    const hero=sheet({cls:'arcanista',attrs:draft.attrs,learned:{acTeleport:1,[skill]:1},talents:['acSky']});
    assert.equal(createCommandSession({randomSeed:1}).dispatch({type:'game.create',party:[hero]}).ok,true,skill);
    assert.equal(game.canRank({...draft,learned:{[skill]:1}},'acTeleport'),true);
  }
  const hero=sheet({cls:'arcanista',attrs:draft.attrs,learned:{acTeleport:1},talents:['acSky']});
  assert.equal(createCommandSession({randomSeed:1}).dispatch({type:'game.create',party:[hero]}).code,'INVALID_CHARACTER');
  assert.equal(game.canRank({...draft,id:'saved'},'acTeleport'),true,'un guardado previo no queda bloqueado');
});

test('Arcanista: todos los rangos tienen umbrales reales y las definitivas solo uno', () => {
  const game=createCombatSession();
  const hero=barbarian({cls:'arcanista',learned:{},talents:[]});
  const keys=game.skillPool(hero);
  assert.ok(!keys.includes('acGather'));
  assert.equal(keys.length,41);
  for (const key of keys) {
    const levels=PROGRESSION_METADATA.skills[key]?.levels;
    assert.equal(levels?.length,game.maxSkill26(key),key);
    for (let i=0;i<levels.length;i++) {
      const level=levels[i], learned=i?{[key]:i}:{};
      if(i) assert.equal(level,levels[i-1]+2,key);
      if(level>1) assert.equal(game.canRank({...hero,level:level-1,learned},key),false,key);
      assert.equal(game.canRank({...hero,level,learned},key),true,key);
    }
  }
  for (const key of CLASS_TALENTS.arcanista) {
    const level=PROGRESSION_METADATA.talents[key]?.level;
    assert.ok(Number.isInteger(level)&&level>=1,key);
    if (/[23]$/.test(key)) {
      const previous=key.slice(0,-1)+(key.endsWith('3')?'2':'');
      assert.equal(level,PROGRESSION_METADATA.talents[previous].level+3,key);
    }
  }
  for (const key of ['acDrain','acPush','acPull','acTeleport','acTransfusion'])
    assert.equal(PROGRESSION_METADATA.skills[key]?.levels[0],1,key);
  assert.equal(PROGRESSION_METADATA.skills.acPhotonGeyser?.levels[0],3);
});

test('Arcanista: la build cambia las recomendaciones, pero no cierra alternativas', () => {
  const game=createCombatSession();
  const hero=barbarian({cls:'arcanista',level:9,learned:{acDis:1},talents:[]});
  const status=(key,kind='skill')=>game.buildProgression.evaluate(hero,kind,key).status;
  assert.equal(status('acVoid'),'recommended');
  assert.equal(status('acVolley'),'neutral');
  assert.equal(status('acPull'),'lowCompat');
  assert.equal(status('acCrit','talent'),'recommended');
  assert.ok(game.canRank(hero,'acVoid')&&game.canRank(hero,'acVolley')&&game.canRank(hero,'acPull'));
  hero.learned.acVoid=1;
  assert.equal(status('acDis'),'recommended');
  assert.equal(status('acPull'),'recommended');
  hero.learned={acVolley:1,acExtract:1};
  assert.equal(status('acDis'),'neutral');
  assert.equal(status('acCarve','talent'),'recommended');
  assert.equal(status('acVolley'),'recommended');
  assert.equal(status('acEmbed'),'recommended');
  hero.discarded={skills:['acEmbed'],talents:[]};
  assert.equal(status('acEmbed'),'discarded');
  assert.ok(game.canRank(hero,'acEmbed'));
});

test('Arcanista: las tres ofensivas iniciales preceden a las técnicas bloqueadas', () => {
  const game = createCombatSession();
  const hero = barbarian({ id: undefined, cls: 'arcanista', level: 1, learned: {}, talents: [] });
  const progression = game.buildProgression;
  const keys = game.skillPool(hero);
  assert.deepEqual(new Set(progression.sort(hero, 'skill', keys).slice(0, 3)),
    new Set(['acDis', 'acVoid', 'acVolley']));
  hero.learned.acDis = 1;
  const ordered = progression.sort(hero, 'skill', keys);
  const split = ordered.findIndex(key => progression.evaluate(hero, 'skill', key).requirements.length);
  assert.ok(split > 0);
  assert.ok(ordered.slice(split).every(key => progression.evaluate(hero, 'skill', key).requirements.length));
  assert.ok(ordered.indexOf('acVoid') < split);
});
