import {items} from '../data/catalog';
import {describe,it,expect} from 'vitest';
import './register';
import {initialWorld,DAY,credit} from './state';
import {createGate,setTargetDependencies,advanceTargetPolicies,makeTarget,configureLocationIndustry,validateTargetLinks,completeTarget} from './targets';
import {allTargets} from './target-reservations';
import {newSchedule} from './transport';
import {setRouteTarget} from './route-targets';
import {serialize,deserialize} from './persistence';
const gate=(w:ReturnType<typeof initialWorld>,loc='mars',q=1)=>createGate(w,loc,'Inventory ready',{kind:'Inventory',location:loc,amounts:{factory:q}});
const find=(w:ReturnType<typeof initialWorld>,id:string)=>allTargets(w).find(r=>r.target.id===id)!.target;
describe('Target workflow',()=>{
 it('joins parallel predecessors across locations and activates a route',()=>{const w=initialWorld(),a=gate(w),b=gate(w,'leo');const sid=newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',cargo:{},returnToOrigin:false,buyInputs:true},[]);setRouteTarget(w,sid,makeTarget(w,'freight',{steel:100},{kind:'Once',scale:1}));const s=w.schedules.find(s=>s.id===sid)!;setTargetDependencies(w,s.target!.id,[a,b]);credit(w,'mars','factory',1,true);advanceTargetPolicies(w);expect(s.enabled).toBe(false);credit(w,'leo','factory',1,true);advanceTargetPolicies(w);expect(s.enabled).toBe(true);expect(s.target!.workflow!.activatedAt).toBe(w.time);});
 it('Grow completes at actual remote inventory, not queued output; fans out',()=>{const w=initialWorld();const id=configureLocationIndustry(w,'mars');find(w,id).condition={kind:'Inventory',location:'mars',amounts:{robot:10}};const a=gate(w,'earth',1e9),b=gate(w,'leo',1e9);setTargetDependencies(w,a,[id]);setTargetDependencies(w,b,[id]);advanceTargetPolicies(w);expect(find(w,a).enabled).toBe(false);credit(w,'mars','robot',10,true);advanceTargetPolicies(w);expect(find(w,id).enabled).toBe(false);expect(find(w,a).enabled&&find(w,b).enabled).toBe(true);});
 it('windows include both offsets, wait to next cycle, and persist',()=>{const w=initialWorld();const id=createGate(w,'earth','Window',{kind:'Window',period:780*DAY,offset:0,before:20*DAY,after:10*DAY,notBefore:100*DAY});w.time=759*DAY;advanceTargetPolicies(w);expect(find(w,id).progress.completedAt).toBeUndefined();w.time=760*DAY;advanceTargetPolicies(w);expect(find(w,id).progress.completedAt).toBe(w.time);expect(serialize(deserialize(serialize(w)))).toBe(serialize(w));});
 it('rejects missing dependencies and cycles without leaving partial edits',()=>{const w=initialWorld(),a=gate(w),b=gate(w);setTargetDependencies(w,b,[a]);expect(()=>setTargetDependencies(w,a,[b])).toThrow('cycle');expect(find(w,a).workflow).toBeUndefined();expect(()=>setTargetDependencies(w,a,['missing'])).toThrow();validateTargetLinks(w);});
 it('completion signals survive later consumption; never cancels existing work',()=>{const w=initialWorld(),a=gate(w),b=gate(w,'leo');credit(w,'mars','factory',1,true);advanceTargetPolicies(w);w.inventories.mars.factory=0;setTargetDependencies(w,b,[a]);expect(find(w,b).enabled).toBe(true);completeTarget(w,find(w,a));expect(find(w,b).enabled).toBe(true);});
});

import {loadSchedule} from './transport';
import {tankKey} from './content';
it('carries a whole lagging methane vessel on a later Grow shipment',()=>{
 const w=initialWorld(),id=newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',cargo:{},returnToOrigin:true,buyInputs:true},[]),s=w.schedules.find(s=>s.id===id)!;
 const t=makeTarget(w,'Mixed fuel',{steel:100000,methane:20000},{kind:'Grow'});setRouteTarget(w,id,t);
 credit(w,'earth','steel',1000000,true);const tank=tankKey('cryo-vessel','methane',42000);credit(w,'earth',tank,1,true);
 s.target!.progress.completed.steel=100000;
 const load=loadSchedule(w,s);expect(load.cargo[tank]).toBe(1);expect(load.mass).toBeLessThanOrEqual(100000);
});

import {setSupply,runSupply} from './supply';
import {configurePlanetBWorkflow,configureFabExpansionWorkflow} from './planet-b-workflow';
import {targetReservations} from './target-reservations';
import {createReserve,linkTargets} from './targets';
it('gates paid supply operations behind the target that owns them',()=>{
 const w=initialWorld(),a=gate(w),b=gate(w,'leo');setTargetDependencies(w,b,[a]);
 setSupply(w,{kind:'purchase',item:'steel',target:1000000,cashFloor:0,targetId:b});const before=w.cash;runSupply(w);expect(w.cash).toBe(before);
 credit(w,'mars','factory',1,true);advanceTargetPolicies(w);runSupply(w);expect(w.cash!).toBeLessThan(before!);
});
it('retains an inherited reservation while a second predecessor is unfinished',()=>{
 const w=initialWorld();credit(w,'leo','steel',100,true);const reserve=createReserve(w,'leo','Hold',{steel:100},DAY),other=gate(w),next=gate(w,'leo');linkTargets(w,reserve,next);setTargetDependencies(w,next,[reserve,other]);w.time=DAY;advanceTargetPolicies(w);
 expect(find(w,next).enabled).toBe(false);expect(targetReservations(w,'leo',{steel:100})[0].claim.steel).toBe(100);
 credit(w,'mars','factory',1,true);advanceTargetPolicies(w);expect(find(w,next).enabled).toBe(true);
});
it('installs the normal-start strategy without free inventory or hidden stage callbacks',()=>{
 const w=initialWorld(),stock=JSON.stringify(w.inventories),cash=w.cash;configurePlanetBWorkflow(w);validateTargetLinks(w);
 expect(JSON.stringify(w.inventories)).toBe(stock);expect(w.cash).toBe(cash);expect(w.productionStep).toBe(DAY);
 const rows=allTargets(w);expect(rows.filter(r=>r.target.enabled).length).toBeGreaterThan(2);expect(rows.find(r=>r.target.name==='Planet B · passengers to Mars')!.target.enabled).toBe(false);
 expect(serialize(deserialize(serialize(w)))).toBe(serialize(w));
});

import {cancelTarget} from './targets';
it('a route Target completion releases dependent location work',()=>{
 const w=initialWorld(),sid=newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',cargo:{},returnToOrigin:false,buyInputs:true},[]);setRouteTarget(w,sid,makeTarget(w,'Deliver steel',{steel:10},{kind:'Once',scale:1}));const t=w.schedules.find(s=>s.id===sid)!.target!,next=gate(w,'mars');setTargetDependencies(w,next,[t.id]);
 // Completion accounting is exercised without granting any workflow output.
 expect(find(w,next).enabled).toBe(false);completeTarget(w,t);advanceTargetPolicies(w);expect(find(w,next).enabled).toBe(true);
});
it('canceling a waiting target does not later auto-start it',()=>{const w=initialWorld(),a=gate(w),b=gate(w,'leo');setTargetDependencies(w,b,[a]);cancelTarget(w,b);credit(w,'mars','factory',1,true);advanceTargetPolicies(w);expect(find(w,b).enabled).toBe(false);expect(find(w,b).progress.completedAt).toBeUndefined();});

import {launch,completeFlights} from './transport';
it('arrival removes the new age credit rather than an equal-date maintained cohort',()=>{
 const w=initialWorld();credit(w,'leo','robot',16,true);
 const id=launch(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{robot:17},buyInputs:true}),f=w.flights.find(f=>f.id===id)!;
 const old=w.wear.find(c=>c.location==='leo'&&c.item==='robot')!;
 old.due+=f.arrival;old.maintenanceCredits={'fixture-maintenance':DAY};w.time=f.arrival;
 completeFlights(w);
 expect(old.quantity).toBe(16);expect(w.inventories.leo.robot).toBe(33);
 expect(w.wear.filter(c=>c.location==='leo'&&c.item==='robot').reduce((n,c)=>n+c.quantity,0)).toBe(33);
});

it('commits a complete capital-saving branch before evaluating already-satisfied gates',()=>{
 const w=initialWorld();configureLocationIndustry(w,'mars');credit(w,'mars','robot',10000,true);for(const [id,q] of Object.entries(items['chip-fab'].componentBill!))credit(w,'mars',id,q*4,true);
 configureFabExpansionWorkflow(w);validateTargetLinks(w);advanceTargetPolicies(w);
 const build=allTargets(w).find(r=>r.target.name==='Fab expansion · build 4')!.target;
 expect(build.enabled).toBe(true);expect(build.reservations!.mars.electronics).toBe(1020000);
 expect(allTargets(w).find(r=>r.target.name==='Fab expansion · save inputs for 8')!.target.enabled).toBe(false);
});
