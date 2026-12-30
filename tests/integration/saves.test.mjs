import test from 'node:test';
import assert from 'node:assert/strict';
import {SaveRepository} from '../../js/storage/saves.mjs';
class Storage {
  data=new Map();get length(){return this.data.size}
  key(i){return [...this.data.keys()][i]} getItem(k){return this.data.get(k)??null}
  setItem(k,v){if(this.full)throw Error('QuotaExceededError');this.data.set(k,v)}
  removeItem(k){this.data.delete(k)}
}
const fixture={stage:0,phase:'battle',round:2,party:[{name:'Ada',cls:'barbaro',portrait:2,hp:4}]};
test('la biblioteca migra una vez y guarda dos campañas de forma independiente',()=>{
  const s=new Storage(),r=new SaveRepository(s),original=JSON.stringify(fixture);
  s.setItem('tq-cazal-v5',original);r.migrate();r.migrate();assert.equal(r.list().length,1);
  r.write('test',{...fixture,round:9},'Segundo grupo');assert.equal(r.read('test').round,9);
  assert.equal(r.read('original').round,2);assert.equal(s.getItem('tq-cazal-v5'),original);
  s.setItem('tq:campaign:roto','{');assert.equal(r.list().length,2);assert.equal(r.unreadable,1);
  s.full=true;assert.throws(()=>r.write('test',fixture,'Otro nombre'));assert.equal(r.read('test').round,9);
  assert.equal(r.list().find(c=>c.id==='test').phase,'battle','la portada no puede desincronizarse de la partida');
  r.remove('test');assert.equal(r.list().some(c=>c.id==='test'),false);
  assert.equal(s.getItem('tq-cazal-v5'),original,'borrar una campaña nunca borra el guardado v5 original');
});
test('el archivo recibe la apariencia y el equipo guardados sin reescribir la partida',()=>{
  const s=new Storage(),r=new SaveRepository(s);
  const look={weapon:'hacha',offhand:'escudo',gear:{armor:3},appearance3d:{skin:'#8d5a3b'}};
  r.write('a',{...fixture,party:[{...fixture.party[0],...look}]},'Grupo');
  const stored=s.getItem('tq:campaign:a');
  const [member]=r.list()[0].group;
  assert.deepEqual({weapon:member.weapon,offhand:member.offhand,gear:member.gear,appearance3d:member.appearance3d},look);
  assert.equal(member.name,'Ada');assert.equal(s.getItem('tq:campaign:a'),stored);
});
