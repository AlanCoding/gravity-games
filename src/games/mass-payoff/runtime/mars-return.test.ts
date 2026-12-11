import {it,expect} from 'vitest';
import './register';
import {initialWorld,credit,DAY} from './state';
import {advance} from './engine';
import {locationItem,runAutomaticProduction,setProductionCadence} from './automation';
import {newSchedule,dispatchSchedule,journeyPropellant,completeFlights} from './transport';
import {contents} from './materials';
import {recipes} from '../data/catalog';
const back={origin:'mars',destination:'leo',craft:'starbarge',returnToOrigin:false,cargo:{},buyInputs:false};
it('makes return propellant from Mars feed, waits for it, and returns the same spacecraft to LEO',()=>{
 const w=initialWorld();setProductionCadence(w,DAY);
 for(const [id,q] of Object.entries({starbarge:1,'chemical-plant':2,'electrolyze-water-unit':2,'make-methane-unit':2,'liquefy-oxygen-unit':2,'online-solar-array':3000000,'online-radiator':1000000,'gas-vessel':6000,'cryo-vessel':30}))credit(w,'mars',id,q,true);
 w.gasPolicies={mars:{co2:20000,'hydrogen-gas':3000,'oxygen-gas':20000}};
 const fuel=journeyPropellant(back);
 locationItem(w,'mars','chemical-plant').processes=[{recipe:'capture-co2',enabled:true,targetItem:'co2',target:20000}];
 locationItem(w,'mars','make-methane-unit').processes=[{recipe:'make-methane',enabled:true,targetItem:'methane',target:fuel.methane}];
 locationItem(w,'mars','liquefy-oxygen-unit').processes=[{recipe:'liquefy-oxygen',enabled:true,targetItem:'liquid-oxygen',target:fuel['liquid-oxygen']}];
 const id=newSchedule(w,back,[],'interval'),s=w.schedules.find(s=>s.id===id)!;s.allowEmpty=true;s.interval=DAY;
 dispatchSchedule(w,s);expect(w.flights).toHaveLength(0);expect(w.inventories.mars.starbarge).toBe(1);
 advance(w,180*DAY);expect(contents(w.inventories.mars,'methane')).toBeGreaterThanOrEqual(fuel.methane-1e-7);expect(contents(w.inventories.mars,'liquid-oxygen')).toBeGreaterThanOrEqual(fuel['liquid-oxygen']-1e-7);
 expect(w.source.methane??0).toBe(1000000); // Earth starter fuel only; none bought for Mars.
 w.time=780*DAY;dispatchSchedule(w,s);const flight=w.flights.find(f=>f.scheduleId===id)!;expect(flight).toBeDefined();expect(flight.propellant.methane).toBeCloseTo(fuel.methane);expect(w.inventories.mars.starbarge??0).toBe(0);
 w.time=flight.finish;completeFlights(w);expect(w.inventories.leo.starbarge).toBe(1);expect(w.inventories.mars['cryo-vessel']).toBeGreaterThan(0);
});
it('drains a lower-priority pipeline so phosphorus can take its machine',()=>{
 const w=initialWorld();setProductionCadence(w,DAY);
 for(const [id,q] of Object.entries({refinery:1,hydroxylapatite:1000,'online-solar-array':3000000,'online-radiator':1000000,'gas-vessel':10000}))credit(w,'mars',id,q,true);
 const lower=recipes.find(r=>r.id==='recover-copper-bearing-basalt')!,before=lower.processingDelaySeconds;lower.processingDelaySeconds=3*DAY;
 try{
  const c=locationItem(w,'mars','refinery');c.processes=[{recipe:lower.id,enabled:true}];runAutomaticProduction(w);
  expect(w.batches.some(b=>b.location==='mars'&&b.recipe===lower.id)).toBe(true);
  c.processes.unshift({recipe:'refine-hydroxylapatite',enabled:true,targetItem:'red-phosphorus',target:100});
  advance(w,DAY);expect(w.batches.filter(b=>b.location==='mars'&&b.recipe===lower.id)).toHaveLength(1);
  advance(w,4*DAY);expect(w.inventories.mars['red-phosphorus']).toBeGreaterThan(0);
 }finally{lower.processingDelaySeconds=before;}
});

import {configureMarsService} from './mars-service';
import {configureConstruction,runConstructionPolicies} from './construction-policy';
import {serialize,deserialize} from './persistence';
it('sizes both fuel targets against shared shells and controls electrolysis by hydrogen',()=>{
 const w=initialWorld();configureMarsService(w,[{item:'robot',target:10,priority:1}],4);configureConstruction(w,'mars','mars-industry');
 for(const [id,q] of Object.entries({robot:10,starbarge:20,'online-solar-array':250000,'online-radiator':100000,'chemical-plant':1,'electrolyze-water-unit':1,'make-methane-unit':1,'liquefy-oxygen-unit':1,'cryo-vessel':12,'gas-vessel':2000}))credit(w,'mars',id,q,true);
 runConstructionPolicies(w);
 const methane=locationItem(w,'mars','make-methane-unit').processes.find(r=>r.recipe==='make-methane')!.targets!.methane!;
 const oxygen=locationItem(w,'mars','liquefy-oxygen-unit').processes.find(r=>r.recipe==='liquefy-oxygen')!.targets!['liquid-oxygen']!;
 expect(methane).toBeGreaterThan(0);expect(Math.ceil(methane/42000)+Math.ceil(oxygen/114000)).toBeLessThanOrEqual(12);
 expect(locationItem(w,'mars','electrolyze-water-unit').processes.find(r=>r.recipe==='electrolyze-water')!.targets!['hydrogen-gas']).toBeGreaterThan(0);
 expect(w.gasPolicies!.mars['liquid-oxygen']).toBeUndefined();expect(()=>deserialize(serialize(w))).not.toThrow();
});

import {configureSettlement} from './construction-policy';
it('lets nutrient startup work use capacity being kept available for first admission',()=>{
 const w=initialWorld();setProductionCadence(w,DAY);configureConstruction(w,'mars','mars-industry');configureSettlement(w,'mars',1000);
 for(const [id,q] of Object.entries({refinery:2,'chip-fab':1,hydroxylapatite:1000,'online-solar-array':3000000,'online-radiator':1000000,'gas-vessel':10000}))credit(w,'mars',id,q,true);
 locationItem(w,'mars','refinery').processes=[{recipe:'refine-hydroxylapatite',enabled:true,targetItem:'red-phosphorus',target:100}];
 runAutomaticProduction(w);expect(w.batches.some(b=>b.location==='mars'&&b.recipe==='refine-hydroxylapatite')).toBe(true);
});

import {firstAdmissionAllowance} from './settlement-policy';
it('keeps steel and electronics for first admission without withholding upstream mineral feed',()=>{
 const w=initialWorld();configureConstruction(w,'mars','mars-industry');configureSettlement(w,'mars',1000);credit(w,'mars','chip-fab',1,true);
 const allowance=firstAdmissionAllowance(w,'mars');
 expect(allowance.materials.steel).toBeGreaterThan(0);expect(allowance.materials.electronics).toBeGreaterThan(0);
 expect(allowance.materials.hydroxylapatite).toBeUndefined();expect(allowance.materials['copper-bearing-basalt']).toBeUndefined();
});
