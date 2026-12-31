import test from 'node:test';
import assert from 'node:assert/strict';
import {createBrowserPlatform} from '../../js/ui/browser-platform.mjs';

test('el adaptador obtiene almacenamiento vigente y delega efectos al navegador', () => {
  const calls=[];
  let storage={};
  const anchor={click(){calls.push(['download',this.href,this.download])}};
  const window={
    document:{createElement:()=>anchor},
    get localStorage(){return storage},
    crypto:{randomUUID:()=> 'id', getRandomValues: values => {values[0]=431; return values}},
    confirm:m=>{calls.push(m);return true},
    alert:m=>calls.push(m),
    setTimeout:(fn,delay)=>{calls.push(delay);fn();return 5},
    clearTimeout:id=>calls.push(id),
    Blob,
    URL:{createObjectURL:blob=>{assert.equal(blob.type,'application/json');return 'blob:test'},
      revokeObjectURL:url=>calls.push(url)}
  };
  const platform=createBrowserPlatform(window);
  assert.equal(platform.getStorage(),storage);
  storage={updated:true};
  assert.equal(platform.getStorage(),storage);
  assert.equal(platform.makeId(),'id');
  assert.equal(platform.randomSeed,431);
  assert.equal(platform.confirm('confirmar'),true);
  platform.alert('aviso');
  platform.cancelSchedule(platform.schedule(()=>calls.push('timer'),10));
  platform.download('{}','partida.json');
  assert.deepEqual(calls,['confirmar','aviso',10,'timer',5,['download','blob:test','partida.json'],1000,'blob:test']);
});
