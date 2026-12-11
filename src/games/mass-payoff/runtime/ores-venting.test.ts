import {describe,it,expect} from 'vitest';
import './register';
import {items,recipes,marsOres,locations} from '../data/catalog';
import {initialWorld,credit,DAY} from './state';
import {contents,deposit} from './materials';
import {tankInfo} from './content';
import {ventGas,setGasPolicy,runGasPolicies} from './venting';
import {advance} from './engine';
import {locationItem} from './automation';
import {serialize,deserialize} from './persistence';
import {actionCounts} from '../../../../tools/mass_payoff_playthroughs/action-counts';
const fixture=()=>{const w=initialWorld();w.inventories.mars={};return w;};
describe('selective Mars ore recovery',()=>{
 it('balances every element, including unrecovered target in tailings',()=>{
  for(const ore of marsOres){const r=recipes.find(r=>r.id===`recover-${ore.id}`)!;
   for(const [element,fraction] of Object.entries(items[ore.id].composition)){
    const output=Object.entries(r.outputs).reduce((sum,[id,q])=>sum+q*(items[id].composition[element]??0),0);
    expect(output).toBeCloseTo(fraction*1000,10);
   }
   expect(Object.values(r.outputs).reduce((a,b)=>a+b,0)).toBeCloseTo(1000,10);
   expect(locations.find(l=>l.id==='mars')!.naturalItems).toContain(ore.id);
  }
 });
 it('runs an automatic refinery and retains tailings over many ticks',()=>{
  const w=fixture();for(const [id,q] of Object.entries({'refinery':1,'online-solar-array':1e6,'online-radiator':1e5,'copper-bearing-basalt':10000}))credit(w,'mars',id,q,true);
  locationItem(w,'mars','refinery').processes=[{recipe:'recover-copper-bearing-basalt',enabled:true}];
  advance(w,2*DAY);
  expect(w.inventories.mars['native-copper']).toBeCloseTo(1.8,8);
  expect(w.inventories.mars['copper-bearing-basalt-tailings']).toBeCloseTo(9998.2,7);
 });
});
describe('shared gas disposal',()=>{
 it('retains gas by default, vents only surplus, and reuses the same empty shell for another gas',()=>{
  const w=fixture();w.inventories.mars={'gas-vessel':2};deposit(w.inventories.mars,'oxygen-gas',26.2);
  runGasPolicies(w);expect(contents(w.inventories.mars,'oxygen-gas')).toBeCloseTo(26.2);
  const before=w.inventories['mars-atmosphere']['oxygen-gas'];setGasPolicy(w,'mars','oxygen-gas',10);runGasPolicies(w);
  expect(contents(w.inventories.mars,'oxygen-gas')).toBeCloseTo(10);
  expect(w.inventories['mars-atmosphere']['oxygen-gas']-before).toBeCloseTo(16.2,1);
  expect(w.inventories.mars['gas-vessel']).toBe(1);
  deposit(w.inventories.mars,'nitrogen-gas',11.5);
  expect(contents(w.inventories.mars,'nitrogen-gas')).toBeCloseTo(11.5);
  expect(Object.keys(w.inventories.mars).filter(id=>{const t=tankInfo(id);return t&&t.fill>0&&t.fill<t.design.capacity[t.material];})).toHaveLength(1);
  expect(deserialize(serialize(w)).gasPolicies).toEqual(w.gasPolicies);
 });
 it('accounts for vacuum disposal and rejects liquids without mutating inventory',()=>{
  const w=fixture();w.inventories.leo={'gas-vessel':1};deposit(w.inventories.leo,'oxygen-gas',10);
  ventGas(w,'leo','oxygen-gas',10);expect(w.exhaust['oxygen-gas']).toBe(10);expect(w.inventories.leo['gas-vessel']).toBe(1);
  const before=serialize(w);expect(()=>ventGas(w,'leo','liquid-oxygen',10)).toThrow();expect(serialize(w)).toBe(before);
  expect(()=>setGasPolicy(w,'mars','oxygen-gas',NaN)).toThrow();
 });
 it('counts submitted quantities once but never hides repeated script actions',()=>{
  const entries=[{command:{kind:'purchase',item:'robot',quantity:1000000}},{command:{kind:'purchase',item:'robot',quantity:1},error:'no cash'},{command:{kind:'advance',seconds:DAY}},{command:{kind:'gas-policy',location:'mars',material:'oxygen-gas',keepKg:100}}];const report=actionCounts(entries);
  expect(report.attempted).toBe(3);expect(report.failed).toBe(1);expect(report.simulationAdvances).toBe(1);
 });
});
