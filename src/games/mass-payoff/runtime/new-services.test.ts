import {describe,it,expect} from 'vitest';
import {initialWorld,credit,DAY} from './state';
import {commercialIncome} from './engine';
import {functionBudget,nativeFunctionBudget,powerExportBudget} from './production';
import {operatingProgram} from './human-capacity';
import {setPowerLink,allocatePowerLinks} from './service-links';
import {serialize,deserialize} from './persistence';
import {cargoAllowance,journeyPropellant,journeyRoutes,launch,completeFlights} from './transport';
import {deposit,ledgerMass} from './materials';
import {solarElectricJourney} from './solar-electric';
import {items} from '../data/catalog';
describe('generic intelligence service',()=>{
 it('exports unused GPU tokens, without selling human capacity',()=>{
  const w=initialWorld();credit(w,'leo','ai-satellite',1,true);
  expect(commercialIncome(w).aiDailyUsd).toBeCloseTo(500000);
  w.batches.push({id:'consumer',location:'leo',recipe:'test',count:1,inputs:{},outputs:{},reserved:{},functions:{intelligence:250000},start:0,finish:DAY,paused:false});
  expect(functionBudget(w,'leo').intelligence).toBe(750000);
  expect(commercialIncome(w).aiDailyUsd).toBeCloseTo(375000);
  credit(w,'mars','person-true-believer',100,true);expect(commercialIncome(w).aiDailyUsd).toBeCloseTo(375000);
 });
 it('does not give sleeping transit occupants an intelligence service',()=>{
  expect(items['person-true-believer'].provides.some(p=>p.function==='intelligence')).toBe(true);
  expect(items['transit-true-believer'].provides.some(p=>p.function==='intelligence')).toBe(false);
 });
 it('requires commissioned, powered and cooled GPU racks',()=>{
  const w=initialWorld();credit(w,'mars','gpu-cluster',1,true);expect(commercialIncome(w).aiDailyUsd).toBe(0);
  credit(w,'mars','online-gpu-cluster',1,true);expect(commercialIncome(w).aiDailyUsd).toBe(0);
  credit(w,'mars','online-solar-array',100000,true);credit(w,'mars','online-radiator',2000,true);
  expect(commercialIncome(w).aiDailyUsd).toBeCloseTo(500000);
  w.inventories.mars['online-radiator']=0;expect(commercialIncome(w).aiDailyUsd).toBe(0);
 });
});
describe('power links',()=>{
 it('keeps resident operating power between batches, without double-charging an active support claim',()=>{
  const w=initialWorld();credit(w,'llo','person-true-believer',1,true);credit(w,'llo','online-solar-array',1e8,true);credit(w,'llo','online-radiator',1e8,true);
  w.humanSupport.llo={version:1,step:DAY,next:0,carries:{},target:{'person-true-believer':1},maintenance:{},cycles:0,provisional:true};
  const functions=operatingProgram(w,'llo').functions,native=nativeFunctionBudget(w,'llo'),spare=powerExportBudget(w,'llo');
  expect(functions['electric-power']).toBeGreaterThan(0);expect(native['electric-power']-spare['electric-power']).toBeCloseTo(functions['electric-power'],3);
  w.batches.push({id:'support',location:'llo',recipe:'fixture',support:true,count:1,inputs:{},outputs:{},reserved:{},functions:{'electric-power':functions['electric-power'],'heat-rejection':functions['heat-rejection']},start:0,finish:DAY,paused:false});
  expect(powerExportBudget(w,'llo')['electric-power']).toBe(nativeFunctionBudget(w,'llo')['electric-power']);
 });
 it('withdraws source power, adds only converted power, and charges cooling',()=>{
  const w=initialWorld();credit(w,'leo','online-solar-array',100000,true);credit(w,'leo','online-radiator',20000,true);credit(w,'leo','online-power-transmitter',1,true);credit(w,'earth','online-power-receiver',1,true);
  const beforeA=nativeFunctionBudget(w,'leo'),beforeB=nativeFunctionBudget(w,'earth');setPowerLink(w,'leo','earth',10e6);
  const flow=allocatePowerLinks(w,loc=>nativeFunctionBudget(w,loc)).flows[0];expect(flow.inputW).toBe(10e6);expect(flow.receivedW).toBe(6.4e6);
  expect(functionBudget(w,'leo')['electric-power']).toBe(beforeA['electric-power']-10e6);
  expect(functionBudget(w,'earth')['electric-power']).toBe(beforeB['electric-power']+6.4e6);
  expect(functionBudget(w,'leo')['heat-rejection']).toBeCloseTo(beforeA['heat-rejection']-2e6);
  expect(serialize(deserialize(serialize(w)))).toBe(serialize(w));
 });
 it('cannot duplicate receiver capacity or operate without hardware',()=>{
  const w=initialWorld();credit(w,'llo','online-power-transmitter',1,true);credit(w,'moon-equator','online-power-receiver',1,true);
  setPowerLink(w,'llo','moon-equator',20e6);setPowerLink(w,'llo','moon-pole',20e6);
  const flows=allocatePowerLinks(w,()=>({'electric-power':100e6,'heat-rejection':100e6})).flows;
  expect(flows[0].inputW).toBe(10e6);expect(flows[1].inputW).toBe(0);
  expect(()=>setPowerLink(w,'earth','mars',100)).toThrow();
 });
});
describe('solar electric freight',()=>{
 const plan={origin:'leo',destination:'llo',craft:'sol-invictus',returnToOrigin:false,cargo:{},buyInputs:false};
 it('accounts finite burn time, oxygen, return fuel and capture',()=>{
  const outbound=solarElectricJourney(plan,100000,journeyRoutes,0),round=solarElectricJourney({...plan,returnToOrigin:true},100000,journeyRoutes,0);
  expect(cargoAllowance(plan)).toBe(200000);expect(outbound.arrivalSeconds).toBeGreaterThan(100*DAY);
  expect(round.propellant['liquid-oxygen']).toBeGreaterThan(outbound.propellant['liquid-oxygen']);expect(round.duration).toBeGreaterThan(round.arrivalSeconds);
  expect(journeyPropellant(plan,100000).methane).toBeUndefined();
  const ve=2500*9.80665;expect(items['sol-invictus'].kgPerUnit).toBe(45000);expect(3e6-100*ve/2).toBeLessThanOrEqual(10000*200);
 });
 it('rejects surface transfers and derates at Mars',()=>{
  expect(cargoAllowance({...plan,destination:'mars'})).toBe(0);
  const mars=solarElectricJourney({...plan,destination:'mars-orbit'},100000,journeyRoutes,0);
  expect(mars.arrivalSeconds).toBeGreaterThan(260*DAY);expect(mars.phases[0]).toContain('onboard solar');
 });
 it('delivers cargo once and returns the same tug using carried oxygen',()=>{
  const w=initialWorld(),trip={...plan,returnToOrigin:true,cargo:{steel:100000}};
  credit(w,'leo','sol-invictus',1,true);credit(w,'leo','steel',100000,true);credit(w,'leo','industrial-vessel',1,true);
  const fuel=journeyPropellant(trip,100000)['liquid-oxygen'];deposit(w.inventories.leo,'liquid-oxygen',fuel);
  const before=ledgerMass(w.inventories.leo);launch(w,trip);const flight=w.flights[0];
  w.time=flight.arrival;completeFlights(w);expect(w.inventories.llo.steel).toBe(100000);expect(w.inventories.leo['sol-invictus']??0).toBe(0);
  w.time=flight.finish;completeFlights(w);expect(w.inventories.leo['sol-invictus']).toBe(1);expect(w.inventories.llo.steel).toBe(100000);expect(w.flights).toHaveLength(0);
  expect(ledgerMass(w.inventories.leo)+ledgerMass(w.inventories.llo)+ledgerMass(w.exhaust)).toBeCloseTo(before,6);
  expect(w.exhaust['liquid-oxygen']).toBeCloseTo(fuel,6);
 });
});
