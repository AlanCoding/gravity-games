import {describe,it,expect} from 'vitest';
import './register';
import {initialWorld,credit,DAY,atomic} from './state';
import {setSupply,runSupply,purchasingStock} from './supply';
import {deliveryOrder,dispatchSchedule} from './transport';
import {advance} from './engine';
import {contents,ledgerMass} from './materials';
import {serialize,deserialize} from './persistence';
import {cancelBatch,running} from './production';
import {tankKey,runtimeOffers} from './content';
describe('standing supply and finite delivery',()=>{
 it('buys only a deficit, respects a cash floor and replenishes after consumption',()=>{
  const w=initialWorld(),cash=w.cash!;setSupply(w,{kind:'purchase',item:'steel',target:1000,cashFloor:cash-100*runtimeOffers.steel.price});
  runSupply(w);expect(w.inventories.earth.steel).toBeCloseTo(100);expect(w.cash).toBeCloseTo(cash-100*runtimeOffers.steel.price);
  const same=serialize(w);runSupply(w);expect(serialize(w)).toBe(same);
  setSupply(w,{kind:'purchase',item:'steel',target:1000,cashFloor:0});runSupply(w);expect(w.inventories.earth.steel).toBe(1000);
 });
 it('does not buy replacements for a craft temporarily away',()=>{
  const w=initialWorld();credit(w,'earth','steel',200000,true);const owned=purchasingStock(w,'starbarge');
  const id=deliveryOrder(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{},buyInputs:true},{steel:200000},3);
  dispatchSchedule(w,w.schedules.find(s=>s.id===id)!);expect(purchasingStock(w,'starbarge')).toBe(owned);
 });
 it('dispatches a final partial load, decrements only successful departures and stops at the quota',()=>{
  const w=initialWorld();credit(w,'earth','steel',150000,true);
  const id=deliveryOrder(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{},buyInputs:true},{steel:125000},3);
  const get=()=>w.schedules.find(s=>s.id===id)!;dispatchSchedule(w,get());expect(get().remaining!.steel).toBe(25000);
  dispatchSchedule(w,get());expect(get().remaining!.steel).toBe(25000); // launch pad busy
  advance(w,10*DAY);expect(get().remaining!.steel).toBe(0);expect(w.inventories.leo.steel).toBe(125000);expect(w.inventories.earth.steel).toBe(25000);
 });
 it('fills batches without consuming previous target outputs; supports parallel workshops and reload',()=>{
  const w=initialWorld();credit(w,'earth','cryo-vessel',4,true);credit(w,'earth','repair-unit',1,true);
  const before=ledgerMass(w.inventories.earth);
  const source=w.source['liquid-hydrogen']??0;
  setSupply(w,{kind:'fill',location:'earth',design:'cryo-vessel',material:'liquid-hydrogen',target:14200,batchKg:7100,lanes:2,buy:true,remaining:14200});
  advance(w,1);const b=w.batches.find(b=>b.supplyPolicyId)!;expect(b.reserved['repair-unit']).toBe(2);expect(b.finish-b.start).toBe(3600);
  const loaded=deserialize(serialize(w));advance(w,2*DAY);advance(loaded,2*DAY);expect(serialize(w)).toBe(serialize(loaded));
  expect(w.inventories.earth[tankKey('cryo-vessel','liquid-hydrogen',7100)]).toBe(2);
  expect(w.supplyPolicies![0].executions).toBe(20);expect(contents(w.inventories.earth,'liquid-hydrogen')).toBe(14200);
  expect(w.source['liquid-hydrogen']-source).toBe(14200);expect(ledgerMass(w.inventories.earth)).toBeGreaterThan(before);
 });
 it('does not burn future delivery cargo as propulsion fuel',()=>{
  const w=initialWorld(),key=tankKey('cinderburn-lox-tank','liquid-oxygen',3760);credit(w,'earth',key,50,true);
  const id=deliveryOrder(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{},buyInputs:true},{[key]:50},3);
  advance(w,15*DAY);expect(w.schedules.find(s=>s.id===id)!.remaining![key]).toBe(0);expect(w.inventories.leo[key]).toBe(50);
 });
 it('cancellation refunds fill inputs and leaves the standing order independent and retryable',()=>{
  const w=initialWorld();credit(w,'earth','cryo-vessel',3,true);setSupply(w,{kind:'fill',location:'earth',design:'cryo-vessel',material:'liquid-hydrogen',target:7100,batchKg:7100,lanes:1,buy:true,remaining:7100});
  advance(w,1);const b=w.batches.find(b=>b.supplyPolicyId)!;atomic(w,d=>cancelBatch(d,b.id));const p=w.supplyPolicies![0];expect(p.kind==='fill'&&p.remaining).toBe(7100);expect(p.enabled).toBe(true);
  // A refunded filled target satisfies the stock goal; it must not churn its own output.
  advance(w,DAY);expect(w.batches.filter(running).filter(b=>b.supplyPolicyId)).toHaveLength(0);expect(contents(w.inventories.earth,'liquid-hydrogen')).toBe(7100);
 });
});

it('does not stack filling groups beyond the configured workshop allocation',()=>{
 const w=initialWorld();credit(w,'earth','repair-unit',9,true);credit(w,'earth','cryo-vessel',30,true);
 setSupply(w,{kind:'fill',location:'earth',design:'cryo-vessel',material:'liquid-hydrogen',target:71000,batchKg:14200,lanes:2,buy:true});advance(w,3*3600);
 const fills=w.batches.filter(b=>running(b)&&b.supplyPolicyId);expect(fills).toHaveLength(1);expect(fills[0].reserved['repair-unit']).toBe(2);
});

import {setProductionCadence} from './automation';
it('groups a day of filling without losing throughput or changing energy and material costs',()=>{
 const run=(step:number)=>{const w=initialWorld();setProductionCadence(w,step);credit(w,'earth','gas-vessel',1000,true);setSupply(w,{kind:'fill',location:'earth',design:'gas-vessel',material:'oxygen-gas',target:8640,batchKg:360,lanes:1,buy:true,remaining:8640});const cash=w.cash!,source=w.source['oxygen-gas']??0;let energy=0;const seen=new Set<string>();
  for(let h=0;h<24;h++){runSupply(w,'fill');for(const b of w.batches.filter(b=>b.supplyPolicyId))if(!seen.has(b.id)){seen.add(b.id);energy+=(b.functions['electric-power']??0)*(b.finish-b.start);}if(h===0&&step===DAY)expect(contents(w.inventories.earth,'oxygen-gas')).toBe(0);advance(w,3600);}
  return {kg:contents(w.inventories.earth,'oxygen-gas'),purchased:w.source['oxygen-gas']-source,cost:cash-w.cash!,energy,batches:w.supplyPolicies![0].executions};};
 const hourly=run(3600),daily=run(DAY);expect(hourly.kg).toBeCloseTo(8640);expect(daily.kg).toBeCloseTo(hourly.kg);expect(daily.purchased).toBeCloseTo(hourly.purchased);expect(daily.cost).toBeCloseTo(hourly.cost);expect(daily.energy).toBe(8640e6);expect(daily.energy).toBe(hourly.energy);expect(hourly.batches).toBe(24);expect(daily.batches).toBe(1);
});
it('a daily fill uses available shells rather than blocking on a full-day quantity',()=>{
 const w=initialWorld();setProductionCadence(w,DAY);credit(w,'earth','gas-vessel',2,true);setSupply(w,{kind:'fill',location:'earth',design:'gas-vessel',material:'oxygen-gas',target:8640,batchKg:360,lanes:1,buy:true});runSupply(w,'fill');expect(w.batches.find(b=>b.supplyPolicyId)!.supplyQuantity).toBeCloseTo(26.2);
});
