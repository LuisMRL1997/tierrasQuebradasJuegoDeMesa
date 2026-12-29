import test from 'node:test';
import assert from 'node:assert/strict';
import {createCombatSession} from '../helpers/combat-session.mjs';
import {createClassMigrations} from '../../js/systems/save-class-migrations.mjs';
import {characterModel} from '../helpers/character-model.mjs';
import {SPECIALIZATION_ATTRIBUTE, specializationAttributeBonus} from '../../js/systems/baryon-affinity.mjs';
import {relicCapacity} from '../../js/systems/relics.mjs';

const hero = (talents = [], cls = 'conjurador') => ({
  cls, name:'Zoe', level:7, attrs:Array(10).fill(0), talents, learned:{},
  weapon:0, offhand:'none', gear:{armor:1,relics:[]}
});

test('cada una de las nueve especializaciones concede exactamente sus dos atributos', () => {
  const c = characterModel();
  const expected = {fire:8,water:2,air:1,earth:4,wild:0,frost:7,electric:3,normality:5,distortion:5};
  assert.deepEqual(SPECIALIZATION_ATTRIBUTE, expected);
  assert.deepEqual(new Set(Object.keys(c.CJ_SPEC)), new Set(Object.keys(expected)));
  for (const [key,index] of Object.entries(expected)) {
    const p = hero([key]);
    const baseline = hero();
    const before = structuredClone(p);
    for (let i=0;i<10;i++) {
      const expectedBonus = Number(i===6 || i===index);
      assert.equal(c.effectiveAttr(p,i)-c.effectiveAttr(baseline,i),expectedBonus,key+' '+i);
    }
    assert.equal(c.rank(p,c.CJ_SPEC[key].skill),1,key);
    assert.deepEqual(p,before);
    assert.match(c.TAL[key][1], new RegExp('^\\+1 '+c.ATTR[index]+' y \\+1 Versatilidad'));
  }
});

test('Adaptabilidad I, II y III multiplican solamente los puntos de especialización', () => {
  const c = characterModel();
  const specs = ['wild','water','fire'];
  const p = hero(specs);
  p.attrs = Array(10).fill(4);
  p.bookAttrs = {0:2,2:2,6:2};
  const base = {...p,talents:[]};
  const rankCases = [[[],1,1],[['cjAdapt'],2,1],[['cjAdapt','cjAdapt2'],2,2],
    [['cjAdapt','cjAdapt2','cjAdapt3'],3,2]];
  for (const [ranks,versatility,other] of rankCases) {
    p.talents = [...specs,...ranks];
    const expected = [other,0,other,0,0,0,3*versatility,0,other,0];
    const before = structuredClone(p);
    assert.deepEqual(p.attrs.map((_,i)=>c.effectiveAttr(p,i)-c.effectiveAttr(base,i)),expected);
    assert.deepEqual(p.attrs.map((_,i)=>specializationAttributeBonus(JSON.parse(JSON.stringify(p)),i)),expected);
    assert.equal(c.strengthTotal(p)-c.strengthTotal(base),other);
    assert.equal(c.wisdom(p)-c.wisdom(base),other);
    assert.deepEqual(p,before);
  }
  p.talents.push('tempestSpec');
  assert.equal(specializationAttributeBonus(p,6),9);
  p.talents.push('wild');
  assert.equal(specializationAttributeBonus(p,0),2);
  assert.equal(specializationAttributeBonus({...p,cls:'barbaro'},6),0);
  assert.equal(specializationAttributeBonus({...p,ecoBorrowing:true},6),0);
  assert.equal(specializationAttributeBonus(hero(['tempestSpec']),6),0);
});

test('Adaptabilidad respeta los requisitos de rango y no sustituye la especialización inicial', () => {
  const c = characterModel();
  const p = hero(['fire']);
  const initial = {...p,level:1};
  assert.equal(c.initialTalent(initial),true);
  assert.equal(c.talentOptions(initial).includes('cjAdapt'),false);
  assert.equal(c.canTalent(p,'cjAdapt'),true);
  assert.equal(c.canTalent(p,'cjAdapt2'),false);
  assert.equal(c.canTalent(p,'cjAdapt3'),false);
  p.talents.push('cjAdapt');
  assert.equal(c.canTalent(p,'cjAdapt'),false);
  assert.equal(c.canTalent(p,'cjAdapt2'),true);
  assert.equal(c.canTalent(p,'cjAdapt3'),false);
  p.talents.push('cjAdapt2');
  assert.equal(c.canTalent(p,'cjAdapt3'),true);
  assert.equal(c.validSpecs(hero(['normality','distortion'])),false);
  assert.equal(c.canTalent({...hero(['normality']),id:'p0'},'distortion'),false);
});

test('Salvaje contribuye al presupuesto permanente de equipo y a las ranuras de reliquias', () => {
  const p=hero(['wild']);
  p.attrs[0]=3;
  const c=characterModel();
  assert.equal(c.strengthTotal(p),4);
  assert.equal(relicCapacity(p),3);
  assert.equal(relicCapacity({...p,talents:[]}),2);
});

test('las bonificaciones se conservan al crear, guardar y reabrir sin alterar puntos asignados', () => {
  const session=createCombatSession();
  const draft={...hero(['water']),level:1,portrait:1,attrs:[0,0,1,0,4,0,0,0,0,0],learned:{summon:1}};
  session.draft=[draft];
  session.start();
  const first=session.state.party[0];
  assert.ok(first);
  assert.deepEqual(first.attrs,draft.attrs);
  assert.equal(session.wisdom(first),3);
  assert.equal(session.effectiveAttr(first,6),1);
  first.level=7;
  first.talents.push('fire','wild','cjAdapt','cjAdapt2','cjAdapt3');
  const saved=JSON.parse(JSON.stringify(session.state));
  const reopened=session.initState(saved);
  const p=reopened.party[0];
  assert.deepEqual(p.attrs,draft.attrs);
  assert.equal(session.effectiveAttr(p,6),9);
  assert.equal(session.wisdom(p),4);
  assert.equal(session.effectiveAttr(p,8),2);
  assert.equal(session.effectiveAttr(p,0),2);
  assert.equal(session.validImport(reopened),true);
});

test('la migración Salvaje no cambia campañas sin la escuela ni borra cuchillos aprendidos de nuevo', () => {
  const {migrateWildStandard0110}=createClassMigrations({hasTalent:(p,k)=>p.talents.includes(k)});
  const nonWild={party:[hero(['fire'])]};
  const unchanged=structuredClone(nonWild);
  migrateWildStandard0110(nonWild);
  assert.deepEqual(nonWild,unchanged);
  const legacy={party:[{...hero(['wild']),learned:{poisonblade:3}}]};
  migrateWildStandard0110(legacy);
  assert.deepEqual(legacy.party[0].learned,{venomslash:3});
  legacy.party[0].learned.poisonblade=1;
  const before=structuredClone(legacy);
  migrateWildStandard0110(legacy);
  assert.deepEqual(legacy,before);
});
