import {describe,it,expect} from 'vitest';
import './register';
import {initialWorld,credit,available,DAY,atomic,validateWorld} from './state';
import {robotCapacityJ,robotKey,tankKey,tankInfo,definition,pruneItemTypes,dynamicItemTypes} from './content';
import {robotCount,robotEnergy,validatePools,setRobotEnergy} from './pools';
import {startProduction,cancelBatch,compileProduction,running,queueSolution} from './production';
import {advance} from './engine';
import {ledgerMass} from './materials';
import {serialize,deserialize} from './persistence';
import {compileJourney,launch} from './transport';
import {locationItem} from './automation';
const seed=(stock:Record<string,number>,loc='mars')=>{const w=initialWorld();if(loc==='mars')w.inventories.mars={};for(const [id,q] of Object.entries(stock))credit(w,loc,id,q,true);return w;};
const deployment=()=>seed({robot:10,'solar-array':100,steel:2,'native-copper':.5,electronics:.5});
describe('charged mobile robots and canonical remainder pools',()=>{
 it('deploys the first Mars power from internal charge and automatically recharges every robot',()=>{
  const w=deployment(),mass=ledgerMass(w.inventories.mars),before=robotEnergy(w.inventories.mars);
  startProduction(w,'mars','commission-solar-array',100);expect(robotCount(available(w,'mars'))).toBe(9);
  advance(w,DAY);expect(w.inventories.mars['online-solar-array']).toBe(100);
  expect(robotEnergy(w.inventories.mars)).toBeCloseTo(before-1800*DAY,2);
  expect(w.inventories.mars['uncharged-robot']).toBe(3);expect(w.inventories.mars.robot).toBe(7);
  advance(w,DAY);expect(w.inventories.mars.robot).toBe(10);expect(w.inventories.mars['uncharged-robot']).toBeUndefined();
  expect(ledgerMass(w.inventories.mars)).toBeCloseTo(mass,6);validateWorld(w);
 });
 it('keeps workers claimed through charge-type changes; cancellation refunds materials, not spent energy',()=>{
  const w=deployment(),id=startProduction(w,'mars','commission-solar-array',100);advance(w,3600);
  const energy=robotEnergy(w.inventories.mars),partial=Object.keys(w.inventories.mars).filter(id=>id.startsWith('robot-charge|'));
  expect(partial).toHaveLength(1);expect(w.inventories.mars[partial[0]]).toBe(1);expect(robotCount(available(w,'mars'))).toBe(9);
  expect(()=>deserialize(serialize(w))).not.toThrow();cancelBatch(w,id);
  expect(robotCount(available(w,'mars'))).toBe(10);expect(w.inventories.mars['solar-array']).toBe(100);expect(robotEnergy(w.inventories.mars)).toBe(energy);
  advance(w,DAY);expect(robotEnergy(w.inventories.mars)).toBe(energy);
 });
 it('charges both empty and remainder robots at finite power and preserves deterministic reload',()=>{
  const w=seed({'uncharged-robot':3,[robotKey(robotCapacityJ/2)]:1,'online-solar-array':100}),other=deserialize(serialize(w));
  const energy=robotEnergy(w.inventories.mars),watts=100*200*.3/1.524**2;
  advance(w,3600);expect(robotEnergy(w.inventories.mars)-energy).toBeCloseTo(watts*.9*3600,3);
  advance(other,1800);const loaded=deserialize(serialize(other));advance(loaded,1800);
  expect(robotEnergy(loaded.inventories.mars)).toBeCloseTo(robotEnergy(w.inventories.mars),5);
  advance(w,3*DAY);expect(w.inventories.mars.robot).toBe(4);validatePools(w.inventories.mars);
 });
 it('rejects a deployment larger than the available stored charge without changing inventory',()=>{
  const w=deployment();w.inventories.mars.robot=1;const before=serialize(w);
  expect(()=>startProduction(w,'mars','commission-solar-array',100)).toThrow('charge');expect(serialize(w)).toBe(before);
  w.inventories.mars.robot=0;w.inventories.mars['uncharged-robot']=10;expect(()=>compileProduction(w,'mars','commission-solar-array',100)).toThrow();
 });
 it('does not use batteries to power a factory or cooling equipment',()=>{
  const w=seed({robot:100,'factory':1,steel:100,'aluminum-metal':180,electronics:25,polymer:15,battery:120,'power-electronics':60});
  expect(()=>compileProduction(w,'mars','build-robot')).toThrow();
 });
 it('ships robots directly, preserving charge and wear at arrival',()=>{
  const w=seed({[robotKey(robotCapacityJ/2)]:1,'uncharged-robot':2},'earth');
  const key=robotKey(robotCapacityJ/2),plan={origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{[key]:1,'uncharged-robot':2},buyInputs:true};
  compileJourney(w,plan);atomic(w,d=>launch(d,plan));advance(w,DAY);
  expect(robotCount(w.inventories.leo)).toBe(3);expect(robotEnergy(w.inventories.leo)).toBe(robotCapacityJ/2);
  expect(w.wear.filter(c=>c.location==='leo'&&c.item==='robot').reduce((n,c)=>n+c.quantity,0)).toBe(3);expect(()=>deserialize(serialize(w))).not.toThrow();
 });
 it('normalizes deliveries into full tanks, empty shells and only one partial of each pool',()=>{
  const w=seed({[tankKey('cryo-vessel','methane',25000)]:3});
  expect(w.inventories.mars[tankKey('cryo-vessel','methane',42000)]).toBe(1);expect(w.inventories.mars[tankKey('cryo-vessel','methane',33000)]).toBe(1);expect(w.inventories.mars['cryo-vessel']).toBe(1);
  expect(ledgerMass(Object.fromEntries(Object.entries(w.inventories.mars).filter(([id])=>!!tankInfo(id))))).toBeCloseTo(78000,3);validatePools(w.inventories.mars);
  const bad={...w.inventories.mars,[tankKey('cryo-vessel','methane',100)]:1};expect(()=>validatePools(bad)).toThrow('one partial');
 });
 it('merges charge remainders and drops unused immutable definitions',()=>{
  const a=robotKey(robotCapacityJ*.6),b=robotKey(robotCapacityJ*.8),w=seed({[a]:1,[b]:1});definition(a);definition(b);
  expect(w.inventories.mars.robot).toBe(1);expect(robotCount(w.inventories.mars)).toBe(2);expect(robotEnergy(w.inventories.mars)).toBeCloseTo(robotCapacityJ*1.4,5);
  validatePools(w.inventories.mars);pruneItemTypes({inventories:w.inventories});expect(dynamicItemTypes.has(a)).toBe(false);expect(dynamicItemTypes.has(b)).toBe(false);
 });
 it('handles a quadrillion robots and tank arrivals without per-unit entries',()=>{
  const w=seed({robot:1e15,[tankKey('cryo-vessel','methane',21000)]:1e15});
  setRobotEnergy(w.inventories.mars,robotEnergy(w.inventories.mars));validatePools(w.inventories.mars);expect(robotCount(w.inventories.mars)).toBe(1e15);
  expect(Object.keys(w.inventories.mars).filter(id=>tankInfo(id)?.fill)).toHaveLength(1);expect(w.inventories.mars[tankKey('cryo-vessel','methane',42000)]).toBe(5e14);
 });
 it('reserves automatic maintenance power before recharging batteries',()=>{
  const w=seed({'uncharged-robot':10,'online-solar-array':100,'online-radiator':100,'online-repair-bot':1,steel:100,electronics:100,polymer:100,'native-copper':100});
  locationItem(w,'mars','online-repair-bot');advance(w,0);
  const batch=w.batches.find(b=>b.location==='mars'&&b.recipe==='maintain-infrastructure'&&running(b))!;expect(batch).toBeDefined();
  const watts=100*200*.3/1.524**2-(batch.functions['electric-power']??0);advance(w,1800);
  expect(robotEnergy(w.inventories.mars)).toBeCloseTo(watts*.9*1800,3);
 });
 it('plans and commits the initial solar deployment as one counted construction solution',()=>{
  const w=deployment(),solution=queueSolution(w,'mars','online-solar-array',100);
  expect(solution.feasible,solution.blockers.join('; ')).toBe(true);advance(w,DAY);
  expect(w.inventories.mars['online-solar-array']).toBe(100);expect(robotEnergy(w.inventories.mars)).toBeCloseTo(7*robotCapacityJ,2);
 });
 it('refunds cancelled maintenance parts and revokes its pending lifetime credit',()=>{
  const w=seed({'online-repair-bot':1,'online-solar-array':100,'online-radiator':100,steel:100,electronics:100,polymer:100,'native-copper':100});
  const original=w.wear.filter(c=>c.location==='mars').map(c=>({...c}));advance(w,0);
  const b=w.batches.find(b=>b.location==='mars'&&b.recipe==='maintain-infrastructure')!;
  const copy=deserialize(serialize(w));cancelBatch(copy,b.id);
  for(const age of original)expect(copy.wear.find(c=>c.location==='mars'&&c.item===age.item)?.due).toBe(age.due);
  expect(copy.inventories.mars.steel).toBe(100);expect(copy.wear.some(c=>c.maintenanceCredits?.[b.id])).toBe(false);
 });
 it('recombines returned tank contents with an existing remainder after whole cancellation',()=>{
  const w=seed({[tankKey('cryo-vessel','methane',20000)]:1});
  w.batches.push({id:'batch-test',recipe:'test',location:'mars',count:1,inputs:{[tankKey('cryo-vessel','methane',30000)]:1},outputs:{},reserved:{},functions:{},start:0,finish:DAY,paused:false});
  cancelBatch(w,'batch-test');validatePools(w.inventories.mars);
  expect(w.inventories.mars[tankKey('cryo-vessel','methane',42000)]).toBe(1);expect(w.inventories.mars[tankKey('cryo-vessel','methane',8000)]).toBe(1);
 });

});
