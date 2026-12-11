import {describe,it,expect,afterEach} from 'vitest';
import './register';
import {recipes} from '../data/catalog';
afterEach(()=>{for(let i=recipes.length-1;i>=0;i--)if(recipes[i].id.startsWith('test-delayed-'))recipes.splice(i,1);});
import {initialWorld,credit,available,reserved,DAY} from './state';
import {advance} from './engine';
import {locationItem} from './automation';
import {serialize,deserialize} from './persistence';
const fixture=()=>{for(const id of ['plasma-arc-maintenance-residue','plasma-arc-service-trash'])recipes.push({...recipes.find(r=>r.id===id)!,id:`test-delayed-${id}`,processingDelaySeconds:86400});const w=initialWorld();w.inventories.mars={};for(const [id,q] of Object.entries({'plasma-arc-plant':1,'online-solar-array':1000000,'online-radiator':100000,'industrial-vessel':20}))credit(w,'mars',id,q,true);locationItem(w,'mars','plasma-arc-plant').processes=[{recipe:'test-delayed-plasma-arc-maintenance-residue',enabled:true},{recipe:'test-delayed-plasma-arc-service-trash',enabled:true}];return w;};
describe('shared machinery across delayed recipe pipelines',()=>{
 it('does not lend an occupied machine to another recipe when the first feed runs out',()=>{
  const w=fixture();credit(w,'mars','maintenance-residue',1000/24,true);advance(w,1);credit(w,'mars','service-trash',1000,true);
  expect(available(w,'mars')['plasma-arc-plant']).toBe(0);
  expect(()=>advance(w,3600)).not.toThrow();expect(w.inventories.mars['service-trash']).toBe(1000);
  const loaded=deserialize(serialize(w));advance(w,DAY);advance(loaded,DAY);expect(serialize(w)).toBe(serialize(loaded));expect(w.inventories.mars['service-trash']).toBeLessThan(1000);
 });
 it('can share the unused fraction without claiming a second whole machine',()=>{
  const w=fixture();credit(w,'mars','maintenance-residue',1000/48,true);credit(w,'mars','service-trash',1000,true);
  advance(w,1);expect(reserved(w,'mars')['plasma-arc-plant']).toBe(1);expect(w.batches.filter(b=>b.location==='mars'&&b.pipelineKey)).toHaveLength(2);
  expect(()=>advance(w,3600)).not.toThrow();expect(reserved(w,'mars')['plasma-arc-plant']).toBe(1);
 });
});
