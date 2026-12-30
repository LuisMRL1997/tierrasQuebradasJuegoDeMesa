// Escenarios que el servidor usa como verdad de colisiones, accesos y encuentros.
import {readdirSync,readFileSync} from 'node:fs';
import {validateMap} from '../js/scenarios3d/schema.mjs';

const folder=new URL('../assets/scenarios/',import.meta.url);
const excluded=new Set(['registry.json','prefabs.json']);
let cache;

export function scenarioMaps() {
  cache??=Object.freeze(Object.fromEntries(readdirSync(folder,{withFileTypes:true})
    .filter(entry=>entry.isFile()&&entry.name.endsWith('.json')&&!excluded.has(entry.name))
    .map(entry=>{
      const map=validateMap(JSON.parse(readFileSync(new URL(entry.name,folder),'utf8')));
      return [map.id,map];
    })));
  return cache;
}
