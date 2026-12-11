import {describe,it,expect} from 'vitest';
import './register';
import {initialWorld,credit,atomic,DAY,totalMass,sourceMass} from './state';
import {assertSharedContainment,deposit,withdraw,contents} from './materials';
import {cancelBatch,finishProduction} from './production';
import {tankInfo} from './content';
import {serialize,deserialize} from './persistence';
import {humanProgram} from './human-capacity';
import {items,recipes} from '../data/catalog';
import {recordDeath} from './survival';
import {advance} from './engine';
import {newSchedule,loadSchedule,dispatchSchedule} from './transport';
describe('pooled storage and settlement model',()=>{
 it('shares one oxygen shell across 100 pending packets, completing and refunding into one remainder',()=>{
  const w=initialWorld();credit(w,'mars','gas-vessel',1,true);deposit(w.inventories.mars,'oxygen-gas',10);w.source['oxygen-gas']=10;
  const before=totalMass(w)-sourceMass(w);
  for(let i=0;i<100;i++){withdraw(w.inventories.mars,'oxygen-gas',.1);w.batches.push({id:`packet-${i}`,location:'mars',recipe:'test',count:1,inputs:{'oxygen-gas':.1},outputs:{'oxygen-gas':.1},reserved:{},functions:{},start:0,finish:DAY,paused:false});}
  expect(()=>assertSharedContainment(w)).not.toThrow();
  expect(()=>atomic(w,d=>{d.inventories.mars={};})).toThrow('tanks');
  for(let i=0;i<50;i++)cancelBatch(w,`packet-${i}`);w.time=DAY;finishProduction(w);
  expect(contents(w.inventories.mars,'oxygen-gas')).toBeCloseTo(10);
  expect(Object.entries(w.inventories.mars).filter(([id,q])=>q>0&&tankInfo(id))).toHaveLength(1);
  expect(totalMass(w)-sourceMass(w)).toBeCloseTo(before,2);expect(()=>deserialize(serialize(w))).not.toThrow();
 });
 it('does not multiply industrial tanks by hourly packets or require duplicate fabs',()=>{
  const p=humanProgram('mars',{'person-true-believer':1});expect(p.installation['chip-fab']).toBe(1);expect(p.installation['industrial-vessel']??0).toBeLessThan(10);
  const settlers=humanProgram('mars',{'person-true-believer':1},undefined,false);expect(settlers.installation['chip-fab']).toBeUndefined();expect(settlers.buffer.food).toBeGreaterThanOrEqual(180*.62);
 });
 it('keeps facilities intact and requires upkeep inputs in their operations',()=>{
  expect(items['chip-fab'].endOfLife).toBeUndefined();expect(items['chip-fab'].lifetimeDays).toBeNull();
  expect(recipes.find(r=>r.id==='maintain-infrastructure')!.inputs.steel).toBeGreaterThan(0);
 });
 it('preserves mass on terminal death and freezes the clock across save/reload',()=>{
  const w=initialWorld();w.inventories.earth['person-true-believer']-=1;credit(w,'mars','person-true-believer',1);const before=totalMass(w);recordDeath(w,'mars','person-true-believer','No oxygen');expect(totalMass(w)).toBe(before);advance(w,DAY);expect(w.time).toBe(0);const loaded=deserialize(serialize(w));advance(loaded,DAY);expect(loaded.time).toBe(0);expect(loaded.gameOver?.cause).toBe('No oxygen');
 });
 it('counts inbound cargo before dispatching against destination targets',()=>{
  const w=initialWorld();credit(w,'earth','steel',100000,true);const id=newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{},buyInputs:true},[{item:'steel',priority:10,target:20000}]);const s=w.schedules.find(s=>s.id===id)!;
  expect(loadSchedule(w,s).cargo.steel).toBe(20000);dispatchSchedule(w,s);expect(loadSchedule(w,s).cargo).toEqual({});
 });
});

import {activateSupport} from './support';
it('ends play on an actual unsupplied living admission, rather than rolling back time',()=>{
 const w=initialWorld(),p=humanProgram('mars',{'person-true-believer':1},undefined,false);
 for(const [id,q] of Object.entries(p.stock))credit(w,'mars',id,q,true);
 w.inventories.earth['person-true-believer']-=1;credit(w,'mars','person-true-believer',1);activateSupport(w,'mars').provisional=true;
 delete w.inventories.mars.food;advance(w,7200);
 expect(w.gameOver?.group).toBe('person-true-believer');expect(w.time).toBeLessThan(7200);expect(w.inventories.mars['remains-person-true-believer']).toBe(1);expect(()=>deserialize(serialize(w))).not.toThrow();
});

import {configureMarsService} from './mars-service';
import {routePrefills} from '../data/route-prefills';
it('compiles the fixed Mars prefill into ordinary reusable policies without granting cargo',()=>{
 const w=initialWorld(),stock=JSON.stringify(w.inventories),cash=w.cash;
 const rows:{item:string;priority:number;target:number}[]=routePrefills[0].rows.map(r=>({...r}));configureMarsService(w,rows,32);
 expect(w.instructions.find(i=>i.recipe==='build-repair-bot')?.remaining).toBe(1);expect(w.schedules[1].trigger).toBe('interval');
 expect(w.schedules).toHaveLength(3);expect(w.schedules.map(s=>s.plan.origin)).toEqual(['earth','leo','mars']);expect(w.schedules.map(s=>s.plan.destination)).toEqual(['leo','mars','leo']);expect(w.schedules[0].rules.find(r=>r.item==='electronics')?.targetLocations).toEqual(['leo']);
 expect(JSON.stringify(w.inventories)).toBe(stock);expect(w.cash).toBe(cash);
 configureMarsService(w,rows,32);expect(w.schedules).toHaveLength(3);
 const purchase=w.supplyPolicies!.find(p=>p.kind==='purchase'&&p.item==='electronics')!;expect(purchase.target).toBeGreaterThanOrEqual(350000);
 expect(()=>deserialize(serialize(w))).not.toThrow();rows[0].target=-1;expect(()=>configureMarsService(w,rows,32)).toThrow();expect(routePrefills[0].rows[0].target).toBe(10);
});
it('accumulates duplicate priority tiers without losing manifest material',()=>{
 const w=initialWorld();credit(w,'earth','steel',10000,true);const id=newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{},buyInputs:true},[{item:'steel',priority:20,target:1000},{item:'steel',priority:10,target:5000}]);expect(loadSchedule(w,w.schedules.find(s=>s.id===id)!).cargo.steel).toBe(5000);
});

import {tankKey} from './content';
it('protects destination-target fuel cargo from the departure engine',()=>{
 const w=initialWorld(),key=tankKey('cinderburn-lox-tank','liquid-oxygen',3760);credit(w,'earth',key,50,true);
 const id=newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{},buyInputs:true},[{item:key,priority:100,target:50}]);w.schedules.find(s=>s.id===id)!.fleetLimit=3;
 advance(w,15*DAY);expect(w.inventories.leo[key]).toBe(50);
});

import {runAutomaticProduction,setProductionCadence} from './automation';
it('reserves incoming capacity without demanding their living batches before they are awake locally',()=>{
 const w=initialWorld(),p=humanProgram('mars',{'person-true-believer':635},undefined,false);
 for(const [id,q] of Object.entries(p.stock))credit(w,'mars',id,q,true);
 w.inventories.earth['person-true-believer']-=635;
 credit(w,'mars','person-true-believer',10);credit(w,'leo','transit-true-believer',625,true);
 activateSupport(w,'mars').provisional=true;setProductionCadence(w,DAY);
 const food=w.inventories.mars.food;runAutomaticProduction(w);
 expect(w.gameOver).toBeUndefined();expect(w.inventories.mars['person-true-believer']).toBe(10);
 expect(food-w.inventories.mars.food).toBeGreaterThanOrEqual(6.2-1e-8);expect(food-w.inventories.mars.food).toBeLessThan(10);
});
