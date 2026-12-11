import {it,expect} from 'vitest';
import './register';
import {initialWorld,credit,totalMass,DAY} from './state';
import {configureLocationIndustry,makeTarget} from './targets';
import {configureMarsService} from './mars-service';
import {configureGrowingFreight,criticalFreight,earthShipIndustry} from './growing-freight';
import {newSchedule,dispatchSchedule,loadSchedule} from './transport';
import {setRouteTarget,creditRouteTarget} from './route-targets';

it('replaces legacy scaling with explicit location and repeating route Targets without granting inventory',()=>{
 const w=initialWorld();credit(w,'mars','factory',1,true);configureLocationIndustry(w,'mars');configureMarsService(w,[{item:'electronics',target:1000,priority:1}],32);
 const before=totalMass(w),cash=w.cash;configureGrowingFreight(w);
 expect(totalMass(w)).toBe(before);expect(w.cash).toBe(cash);
 expect(w.locationPlans!.earth.targets.find(t=>t.mode.kind==='Grow')!.composition).toEqual(earthShipIndustry);
 expect(w.locationPlans!.mars.executor.imports).toBe(false);
 expect(w.supplyPolicies?.some(p=>p.kind==='purchase'&&p.item==='starbarge'&&p.enabled)).toBe(false);
 expect(w.schedules.filter(s=>s.enabled)).toHaveLength(5);
 const mars=w.schedules.find(s=>s.name==='Growth · Mars freight')!;
 expect(mars.target?.composition).toEqual(criticalFreight);expect(mars.rules.every(r=>r.priority===0)).toBe(true);expect(mars.minimumPayloadKg).toBe(80000);
 expect(w.schedules.find(s=>s.name==='Growth · Mars return')!.fleetLimit).toBe(mars.fleetLimit);
});
it('does not launch a small load merely because the ship has useful payload capacity',()=>{
 const w=initialWorld();credit(w,'earth','electronics',100,true);
 const id=newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{},buyInputs:true},[],'full'),s=w.schedules.find(s=>s.id===id)!;
 setRouteTarget(w,id,makeTarget(w,'Freight',{electronics:1},{kind:'Grow'}));s.minimumPayloadKg=80000;
 dispatchSchedule(w,s);expect(w.flights).toHaveLength(0);expect(s.blocker).toBe('Waiting for selected minimum loaded payload');
});
it('loads critical freight in the declared mass ratios when all inputs exist',()=>{
 const w=initialWorld();for(const id of Object.keys(criticalFreight))credit(w,'leo',id,1e6,true);
 const id=newSchedule(w,{origin:'leo',destination:'mars',craft:'starbarge',returnToOrigin:false,cargo:{},buyInputs:false},[]),s=w.schedules.find(s=>s.id===id)!;
 setRouteTarget(w,id,makeTarget(w,'Freight',criticalFreight,{kind:'Grow'}));
 const load=loadSchedule(w,s);expect(load.mass).toBeCloseTo(100000);expect(load.cargo.electronics).toBeCloseTo(100000*4/14);expect(load.cargo['native-copper']).toBeCloseTo(100000*2/14);
});
it('credits an exported spacecraft toward a route Target, but not a returning carrier',()=>{
 const w=initialWorld();const id=newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:false,cargo:{},buyInputs:true},[]),s=w.schedules.find(s=>s.id===id)!;
 setRouteTarget(w,id,makeTarget(w,'Ships',{starbarge:1},{kind:'Grow'}));s.allowEmpty=true;dispatchSchedule(w,s);
 const f=w.flights[0];expect(f).toBeDefined();creditRouteTarget(w,f);expect(s.target!.progress.cycles).toBe(1);
 const cycles=s.target!.progress.cycles;creditRouteTarget(w,{...f,plan:{...f.plan,returnToOrigin:true}});expect(s.target!.progress.cycles).toBe(cycles);expect(f.arrival).toBeLessThan(DAY);
});
