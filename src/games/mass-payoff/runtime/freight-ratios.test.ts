import {describe,it,expect} from 'vitest';
import './register';
import {initialWorld,credit,DAY} from './state';
import {newSchedule,loadSchedule,cargoAllowance,dispatchSchedule,completeFlights} from './transport';
import {tankKey,tankMap} from './content';
import {ledgerMass,contents} from './materials';
import {makeTarget} from './targets';
import {setRouteTarget} from './route-targets';

function fixture(){
 const w=initialWorld();
 credit(w,'leo','polymer',1e6,true);credit(w,'leo','electronics',1e6,true);
 credit(w,'mars','polymer',500000,true);
 const id=newSchedule(w,{origin:'leo',destination:'mars',craft:'starbarge',returnToOrigin:false,buyInputs:false,cargo:{}},[]);
 return {w,id,s:w.schedules.find(s=>s.id===id)!};
}
describe('freight composition ratios',()=>{
 it('fills every Grow departure with its mix without waiting for earlier arrivals',()=>{
  const {w,id,s}=fixture();setRouteTarget(w,id,makeTarget(w,'Repeated mix',{electronics:2,polymer:1},{kind:'Grow'}));
  for(let n=0;n<2;n++){
   const load=loadSchedule(w,s);expect(load.cargo.electronics).toBeCloseTo(200000/3,5);expect(load.cargo.polymer).toBeCloseTo(100000/3,5);expect(load.full).toBe(true);
   w.flights.push({id:`inbound-${n}`,scheduleId:id,plan:{...s.plan,cargo:load.cargo},cargo:load.cargo,craft:{},propellant:{},departure:0,arrival:DAY,finish:DAY,arrived:false,phases:[]});
  }
 });
 it('buys a mixed manifest on Earth rather than reserving all money for the first row',()=>{
  const w=initialWorld(),id=newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,buyInputs:true,cargo:{}},[]),s=w.schedules.find(s=>s.id===id)!;
  setRouteTarget(w,id,makeTarget(w,'Purchased mix',{electronics:2,polymer:1},{kind:'Grow'}));s.buyCargo=true;
  const load=loadSchedule(w,s),capacity=cargoAllowance(s.plan,w.time);
  expect(load.cargo.electronics).toBeCloseTo(capacity*2/3,5);expect(load.cargo.polymer).toBeCloseTo(capacity/3,5);
  expect(load.purchases.electronics).toBeGreaterThan(0);expect(load.purchases.polymer).toBeGreaterThan(0);
  expect(w.inventories.earth.electronics??0).toBe(0);
 });
 it('uses available cargo when another component is unavailable',()=>{
  const {w,id,s}=fixture();w.inventories.leo.electronics=0;
  setRouteTarget(w,id,makeTarget(w,'Repeated mix',{electronics:2,polymer:1},{kind:'Grow'}));
  expect(loadSchedule(w,s).cargo).toEqual({polymer:100000});
 });
 it('delivers the purchased mix through both actual route legs',()=>{
  const w=initialWorld(),plan={origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:false,buyInputs:true,cargo:{}};
  const first=newSchedule(w,plan,[]),a=w.schedules.find(s=>s.id===first)!;
  setRouteTarget(w,first,makeTarget(w,'Earth mix',{electronics:2,polymer:1},{kind:'Grow'}));a.buyCargo=true;
  dispatchSchedule(w,a,true);expect(w.flights).toHaveLength(1);
  expect(w.flights[0].cargo.electronics/w.flights[0].cargo.polymer).toBeCloseTo(2,10);
  w.time=w.flights[0].finish;completeFlights(w);
  credit(w,'leo',tankKey('cryo-vessel','methane',42000),10,true);
  credit(w,'leo',tankKey('cinderburn-lox-tank','liquid-oxygen',3760),200,true);
  const second=newSchedule(w,{...plan,origin:'leo',destination:'mars',buyInputs:false},[]),b=w.schedules.find(s=>s.id===second)!;
  setRouteTarget(w,second,makeTarget(w,'Mars mix',{electronics:2,polymer:1},{kind:'Grow'}));
  dispatchSchedule(w,b,true);expect(w.flights).toHaveLength(1);
  expect(w.flights[0].cargo.electronics/w.flights[0].cargo.polymer).toBeCloseTo(2,10);
  const manifest={...w.flights[0].cargo};w.time=w.flights[0].finish;completeFlights(w);
  expect(w.inventories.mars.electronics).toBeCloseTo(manifest.electronics,5);expect(w.inventories.mars.polymer).toBeCloseTo(manifest.polymer,5);
 });
 it('packs a quadrillion-unit order without per-item work or fractional hardware',()=>{
  const {w,id,s}=fixture();credit(w,'leo','robot',1e15,true);
  setRouteTarget(w,id,makeTarget(w,'Large mix',{robot:1e15,polymer:1e15},{kind:'Once',scale:1}));
  const load=loadSchedule(w,s);expect(Number.isInteger(load.cargo.robot)).toBe(true);expect(load.cargo.robot).toBeGreaterThan(0);expect(load.mass).toBeLessThanOrEqual(100000+1e-7);
 });
 it('keeps mixed fluid manifests in whole tanks and counts shell mass',()=>{
  const {w,id,s}=fixture(),tank=tankKey('gas-vessel','oxygen-gas',tankMap['gas-vessel'].capacity['oxygen-gas']);credit(w,'leo',tank,10000,true);
  setRouteTarget(w,id,makeTarget(w,'Contained mix',{'oxygen-gas':2,polymer:1},{kind:'Grow'}));
  const load=loadSchedule(w,s);
  expect(Number.isInteger(load.cargo[tank])).toBe(true);expect(load.cargo[tank]).toBeGreaterThan(0);expect(load.cargo.polymer).toBeGreaterThan(0);
  expect(ledgerMass(load.cargo)).toBeLessThanOrEqual(100000+1e-7);
  expect(Math.abs(contents(load.cargo,'oxygen-gas')-2*load.cargo.polymer)).toBeLessThan(2* (tankMap['gas-vessel'].shellKg+tankMap['gas-vessel'].capacity['oxygen-gas']));
 });
 it('serves a missing material ahead of a half-satisfied earlier composition entry',()=>{
  const {w,id,s}=fixture();setRouteTarget(w,id,makeTarget(w,'Materials',{polymer:1e6,electronics:1e6},{kind:'Maintain',scale:1}));
  expect(loadSchedule(w,s).cargo.electronics).toBeCloseTo(100000*2/3,5);
  expect(loadSchedule(w,s).cargo.polymer).toBeCloseTo(100000/3,5);
 });
 it('includes inbound cargo when comparing relative shortages',()=>{
  const {w,id,s}=fixture();setRouteTarget(w,id,makeTarget(w,'Materials',{polymer:1e6,electronics:1e6},{kind:'Maintain',scale:1}));
  w.flights.push({id:'incoming',scheduleId:id,plan:{...s.plan,cargo:{electronics:750000}},cargo:{electronics:750000},craft:{},propellant:{},departure:0,arrival:DAY,finish:DAY,arrived:false,phases:[]});
  expect(loadSchedule(w,s).cargo.polymer).toBeCloseTo(100000*2/3,5);
  expect(loadSchedule(w,s).cargo.electronics).toBeCloseTo(100000/3,5);
 });
 it('balances equal-priority legacy targets but respects explicit higher priorities',()=>{
  const {w,s}=fixture();s.rules=[{item:'polymer',target:1e6,priority:5},{item:'electronics',target:1e6,priority:5}];
  expect(loadSchedule(w,s).cargo.electronics).toBeCloseTo(100000*2/3,5);
  expect(loadSchedule(w,s).cargo.polymer).toBeCloseTo(100000/3,5);
  s.rules[0].priority=6;expect(loadSchedule(w,s).cargo).toEqual({polymer:100000});
 });
 it('mixes a finite order according to remaining deliveries rather than current inventory',()=>{const kind='Once' as const;
  const {w,id,s}=fixture();const t=makeTarget(w,'Materials',{polymer:1e6,electronics:1e6},{kind,scale:1});
  t.progress.completed.polymer=500000;setRouteTarget(w,id,t);
  expect(loadSchedule(w,s).cargo.electronics).toBeCloseTo(100000*2/3,5);
  expect(loadSchedule(w,s).cargo.polymer).toBeCloseTo(100000/3,5);
 });
});

it('Maintain loads a large methane tank even when its fractional manifest share is smaller',()=>{
 const w=initialWorld(),id=newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,buyInputs:true,cargo:{}},[]),s=w.schedules.find(s=>s.id===id)!;
 const methane=tankKey('cryo-vessel','methane',42000),lox=tankKey('cinderburn-lox-tank','liquid-oxygen',3760);
 credit(w,'earth',methane,1000,true);credit(w,'earth',lox,10000,true);credit(w,'leo',lox,3000,true);
 setRouteTarget(w,id,makeTarget(w,'Orbital fuel',{'liquid-oxygen':20e6,methane:6e6},{kind:'Maintain',scale:1}));
 const load=loadSchedule(w,s);expect(load.cargo[methane]).toBeGreaterThan(0);expect(load.cargo[lox]).toBeGreaterThan(0);expect(load.mass).toBeLessThanOrEqual(cargoAllowance(s.plan,w.time));
});
it('an empty spacecraft ferry stops at its maintained destination fleet',()=>{
 const w=initialWorld(),id=newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:false,buyInputs:true,cargo:{}},[]),s=w.schedules.find(s=>s.id===id)!;
 s.allowEmpty=true;s.fleetLimit=2;setRouteTarget(w,id,makeTarget(w,'Orbital fleet',{starbarge:1},{kind:'Maintain',scale:1}));
 credit(w,'leo','starbarge',1,true);expect(()=>dispatchSchedule(w,s,true)).toThrow('cargo');expect(w.flights).toHaveLength(0);expect(s.blocker).toContain('cargo');
 w.inventories.leo.starbarge=0;dispatchSchedule(w,s,true);expect(w.flights).toHaveLength(1);
 w.padReady.earth=0;expect(()=>dispatchSchedule(w,s,true)).toThrow('cargo');expect(w.flights).toHaveLength(1);
});
