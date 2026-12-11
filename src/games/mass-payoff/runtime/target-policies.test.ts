import {it,expect} from 'vitest';
import './register';
import {initialWorld,credit,available,DAY,totalMass,type World} from './state';
import {createReserve,makeTarget,linkTargets,advanceTargetPolicies,cancelTarget,recordTargetOutput} from './targets';
import {withTargetAccess} from './target-reservations';
import {takeMaterials,contents,deposit,ledgerMass} from './materials';
import {newSchedule,dispatchSchedule,cargoAllowance,journeyPropellant,departureEnvelope} from './transport';
import {setRouteTarget} from './route-targets';
import {deserialize,serialize} from './persistence';
import {ventGas} from './venting';
import {advance} from './engine';
function chain(w:World){const reserve=createReserve(w,'leo','Stage',{steel:100},DAY),next=makeTarget(w,'Use once',{robot:1},{kind:'Once',scale:1});w.locationPlans!.leo.targets.push(next);linkTargets(w,reserve,next.id);return {reserve,next};}
it('protects partial arrivals immediately and atomically passes stock to a dormant successor',()=>{
 const w=initialWorld(),{next}=chain(w);credit(w,'leo','steel',40,true);expect(available(w,'leo').steel).toBe(0);expect(()=>takeMaterials(w,'leo',{steel:1})).toThrow();credit(w,'leo','steel',80,true);expect(available(w,'leo').steel).toBe(20);
 w.time=DAY;advanceTargetPolicies(w);expect(next.enabled).toBe(true);expect(available(w,'leo').steel).toBe(20);
 withTargetAccess(w,next.id,()=>takeMaterials(w,'leo',{steel:70}));expect(next.reservations!.leo.steel).toBe(30);expect(available(w,'leo').steel).toBe(20);
 const restored=deserialize(serialize(w));advanceTargetPolicies(restored);expect(restored.locationPlans!.leo.targets[1].reservations!.leo.steel).toBe(30);cancelTarget(restored,next.id);expect(available(restored,'leo').steel).toBe(50);
});
it('only passes existing stock, never claims nonexistent material at release',()=>{const w=initialWorld(),{next}=chain(w);credit(w,'leo','steel',10,true);w.time=DAY;advanceTargetPolicies(w);credit(w,'leo','steel',100,true);expect(next.reservations!.leo.steel).toBe(10);expect(available(w,'leo').steel).toBe(100);});
it('does not release a Once on a date and activates its successor exactly once on completion',()=>{const w=initialWorld();createReserve(w,'mars','Unused',{},100*DAY);const first=makeTarget(w,'Build',{robot:2},{kind:'Once',scale:1}),second=makeTarget(w,'Next',{steel:1},{kind:'Once',scale:1});w.locationPlans!.mars.targets.push(first,second);linkTargets(w,first.id,second.id);w.time=20*DAY;advanceTargetPolicies(w);recordTargetOutput(w,'mars',first.id,{robot:1});expect(second.enabled).toBe(false);recordTargetOutput(w,'mars',first.id,{robot:1});expect(second.enabled).toBe(true);second.enabled=false;recordTargetOutput(w,'mars',first.id,{robot:1});expect(second.enabled).toBe(false);expect(()=>linkTargets(w,second.id,second.id)).toThrow();});
it('reserves contained gas and shells without changing mass or making extra remainders',()=>{const w=initialWorld();credit(w,'leo','gas-vessel',10,true);deposit(w.inventories.leo,'oxygen-gas',50);const mass=totalMass(w);createReserve(w,'leo','Oxygen',{'oxygen-gas':30},DAY);expect(contents(available(w,'leo'),'oxygen-gas')).toBeLessThanOrEqual(20);expect(()=>ventGas(w,'leo','oxygen-gas',30)).toThrow();expect(totalMass(w)).toBe(mass);w.time=DAY;advanceTargetPolicies(w);expect(contents(available(w,'leo'),'oxygen-gas')).toBeCloseTo(50);});
it('the event clock releases a reserve at its exact time',()=>{const w=initialWorld();credit(w,'leo','steel',5,true);createReserve(w,'leo','Short hold',{steel:5},123);advance(w,122);expect(available(w,'leo').steel).toBe(0);advance(w,1);expect(available(w,'leo').steel).toBe(5);});
it('competing reservations cannot claim the same stock',()=>{const w=initialWorld();credit(w,'leo','steel',100,true);const a=createReserve(w,'leo','First',{steel:80},DAY),b=createReserve(w,'leo','Second',{steel:80},DAY);expect(withTargetAccess(w,a,()=>available(w,'leo').steel)).toBe(80);expect(withTargetAccess(w,b,()=>available(w,'leo').steel)).toBe(20);});
it('late departures have smooth fuel demand, fixed duration, and shrinking physical payload',()=>{const plan={origin:'leo',destination:'mars',craft:'starbarge',returnToOrigin:false,cargo:{},buyInputs:false};const before=journeyPropellant(plan,1000,30*DAY),after=journeyPropellant(plan,1000,30*DAY+1);expect(after.methane-before.methane).toBeLessThan(1);expect(after.methane).toBeGreaterThan(before.methane);expect(departureEnvelope(plan,31*DAY).days).toBe(260.3);expect(cargoAllowance(plan,140*DAY)).toBeLessThan(cargoAllowance(plan,30*DAY));expect(cargoAllowance(plan,140*DAY)).toBeGreaterThan(0);expect(departureEnvelope(plan,779*DAY).extraDv).toBeCloseTo(departureEnvelope(plan,DAY).extraDv,7);});
it('a linked route consumes its own claims and launches beyond the old cutoff',()=>{const w=initialWorld();w.time=31*DAY;const plan={origin:'leo',destination:'mars',craft:'starbarge',returnToOrigin:false,cargo:{steel:1000},buyInputs:false};credit(w,'leo','starbarge',1,true);credit(w,'leo','steel',1000,true);credit(w,'leo','cryo-vessel',100,true);for(const [id,q] of Object.entries(journeyPropellant(plan,ledgerMass(plan.cargo),w.time)))deposit(w.inventories.leo,id,q);const id=newSchedule(w,plan,[]),s=w.schedules.find(s=>s.id===id)!;setRouteTarget(w,id,makeTarget(w,'Deliver',{steel:1000},{kind:'Once',scale:1}));const reserve=createReserve(w,'leo','Hold',{steel:1000,starbarge:1},w.time);linkTargets(w,reserve,s.target!.id);advanceTargetPolicies(w);const before=totalMass(w);dispatchSchedule(w,s);expect(w.flights,s.blocker).toHaveLength(1);expect(w.flights[0].arrival-w.time).toBe(260.3*DAY);expect(totalMass(w)).toBeCloseTo(before,5);expect(w.schedules.find(s=>s.id===id)!.target!.reservations!.leo.steel).toBe(0);});

import {configureLocationIndustry,configureHumanTarget,targetAmounts} from './targets';
import {configurePassengerService} from './passenger-service';
import {isFluid} from './content';
import {setProductionCadence} from './automation';
import {passengerTemplate} from './awake-transit';
it('runs the linked awake two-leg sequence and keeps the arrival alive for 30 days',()=>{
 const w=initialWorld();w.time=31*DAY;setProductionCadence(w,DAY);
 for(const loc of ['mars','leo']){
  configureLocationIndustry(w,loc);configureHumanTarget(w,loc,1);w.locationPlans![loc].targets.pop();w.locationPlans![loc].executor.enabled=false;
  const stock=targetAmounts(w.locationPlans![loc].targets[0]);
  for(const [id,q] of Object.entries(stock))if(!isFluid(id))credit(w,loc,id,q,true);
  credit(w,loc,'gas-vessel',100,true);
  for(const [id,q] of Object.entries(stock))if(isFluid(id))deposit(w.inventories[loc],id,q*2);
  for(const id of ['steel','electronics','polymer','native-copper','food','medical-supplies','textiles','liquid-water'])credit(w,loc,id,10000,true);
 }
 const ids=configurePassengerService(w,1,400,w.time+DAY),reserve=w.locationPlans!.leo.targets.find(t=>t.mode.kind==='Reserve')!;
 // Test fixture infrastructure/stock, not normal-start evidence. Every flight
 // still uses real manifests, burns, delays and the ordinary living processes.
 credit(w,'leo','cryo-vessel',100,true);credit(w,'leo','gas-vessel',200,true);
 for(const [id,q] of Object.entries(targetAmounts(reserve)))if(!isFluid(id))credit(w,'leo',id,q,true);
 for(const [id,q] of Object.entries(targetAmounts(reserve)))if(isFluid(id))deposit(w.inventories.leo,id,q*1.1);
 const first=w.schedules.find(s=>s.id===ids[0])!;
 const supplies=targetAmounts(passengerTemplate(w,1,30));credit(w,'earth','gas-vessel',100,true);
 for(const [id,q] of Object.entries(supplies))if(id!=='person-true-believer'){if(isFluid(id))deposit(w.inventories.earth,id,q);else credit(w,'earth',id,q,true);}
 // Keep normal starting industry idle; biological automation remains enabled.

 advance(w,DAY);expect(w.flights.some(f=>f.scheduleId===ids[0]),first.blocker).toBe(true);
 advance(w,DAY);expect(w.flights.some(f=>f.scheduleId===ids[1]),JSON.stringify(w.schedules.map(s=>s.blocker))).toBe(true);
 for(let i=0;i<291;i++)advance(w,DAY);
 expect(w.gameOver).toBeUndefined();expect(w.inventories.mars['person-true-believer']).toBe(1);
 expect(w.schedules.find(s=>s.id===ids[1])!.target!.progress.completedAt).toBeDefined();expect(w.inventories.mars.food).toBeGreaterThan(0);
 expect(()=>deserialize(serialize(w))).not.toThrow();
});
it('rejects cyclic links and keeps chained reservations across two release dates',()=>{
 const w=initialWorld();credit(w,'leo','steel',100,true);const a=createReserve(w,'leo','A',{steel:100},DAY),b=createReserve(w,'leo','B',{steel:50},2*DAY);linkTargets(w,a,b);expect(()=>linkTargets(w,b,a)).toThrow('cycle');w.time=DAY;advanceTargetPolicies(w);expect(available(w,'leo').steel).toBe(0);w.time=2*DAY;advanceTargetPolicies(w);expect(available(w,'leo').steel).toBe(100);
});
it('a blocked successor cannot let unrelated refueling or material withdrawals steal its gas',()=>{
 const w=initialWorld();credit(w,'leo','cryo-vessel',10,true);deposit(w.inventories.leo,'methane',50000);const r=createReserve(w,'leo','Fuel',{methane:50000},DAY),id=newSchedule(w,{origin:'leo',destination:'mars',craft:'starbarge',returnToOrigin:false,cargo:{},buyInputs:false},[]);setRouteTarget(w,id,makeTarget(w,'Cargo',{steel:1000},{kind:'Once',scale:1}));linkTargets(w,r,w.schedules[0].target!.id);w.time=DAY;advanceTargetPolicies(w);const before=serialize(w);dispatchSchedule(w,w.schedules[0]);expect(w.flights).toHaveLength(0);expect(contents(available(w,'leo'),'methane')).toBe(0);expect(()=>takeMaterials(w,'leo',{methane:1})).toThrow();expect(w.schedules[0].target!.reservations!.leo.methane).toBe(50000);expect(w.targetAccess).toBeUndefined();expect(JSON.parse(before).inventories).toEqual(w.inventories);
});
it('a handoff retains priority over a later competing location reserve',()=>{
 const w=initialWorld();credit(w,'leo','steel',100,true);
 const a=createReserve(w,'leo','First',{steel:80},DAY);createReserve(w,'leo','Second',{steel:80},2*DAY);
 const id=newSchedule(w,{origin:'leo',destination:'mars',craft:'starbarge',returnToOrigin:false,cargo:{},buyInputs:false},[]);setRouteTarget(w,id,makeTarget(w,'Ship first',{steel:80},{kind:'Once',scale:1}));const target=w.schedules[0].target!.id;linkTargets(w,a,target);w.time=DAY;advanceTargetPolicies(w);
 expect(withTargetAccess(w,target,()=>available(w,'leo').steel)).toBe(80);
 const restored=deserialize(serialize(w));expect(withTargetAccess(restored,target,()=>available(restored,'leo').steel)).toBe(80);
});

import {recipes} from '../data/catalog';
import {defaultElementForms} from '../data/forms';
import {runConstructionPolicies} from './construction-policy';
import {finishProduction} from './production';
it('a construction successor spends its inherited components through ordinary batches',()=>{
 const w=initialWorld();const recipe=recipes.find(r=>r.id==='build-robot')!;const bill={...recipe.inputs};for(const [el,q] of Object.entries(recipe.elementInputs))bill[defaultElementForms[el]]=(bill[defaultElementForms[el]]??0)+q;
 for(const [id,q] of Object.entries({factory:2,robot:100,'online-solar-array':1e7,'online-radiator':1e7,...bill}))credit(w,'mars',id,q,true);
 const r=createReserve(w,'mars','Robot components',bill,DAY),t=makeTarget(w,'One robot',{robot:1},{kind:'Once',scale:1});w.locationPlans!.mars.targets.push(t);linkTargets(w,r,t.id);w.locationPlans!.mars.executor.enabled=true;
 runConstructionPolicies(w);expect(w.batches.some(b=>b.targetId===t.id)).toBe(false);
 w.time=DAY;advanceTargetPolicies(w);runConstructionPolicies(w);runAutomaticProduction(w);const batch=w.batches.find(b=>b.targetId===t.id&&b.recipe==='build-robot');expect(batch,JSON.stringify(w.locationPlans!.mars.executor.blockers)).toBeDefined();
 for(const id of Object.keys(bill))expect(w.locationPlans!.mars.targets.find(t=>t.id===batch!.targetId)!.reservations!.mars[id]??0).toBeCloseTo(0);
 w.time=batch!.finish;finishProduction(w);expect(w.locationPlans!.mars.targets.find(x=>x.id===t.id)!.progress.completedAt).toBe(w.time);
});

import {runAutomaticProduction} from './automation';
it('human preparation activates food production before any humans arrive',()=>{
 const w=initialWorld();setProductionCadence(w,DAY);configureLocationIndustry(w,'mars');configureHumanTarget(w,'mars',100);const goal=w.locationPlans!.mars.targets[0];
 for(const [id,q] of Object.entries(targetAmounts(goal)))if(!isFluid(id)&&id!=='food')credit(w,'mars',id,q,true);
 for(const [id,q] of Object.entries(targetAmounts(goal)))if(isFluid(id))deposit(w.inventories.mars,id,q);
 runAutomaticProduction(w);expect(w.inventories.mars['person-true-believer']??0).toBe(0);expect(w.batches.some(b=>b.location==='mars'&&b.recipe==='grow-food')).toBe(true);
});
it('hands off empty shells under their actual Item ID and reloads while active',()=>{
 const w=initialWorld();credit(w,'leo','gas-vessel',20,true);const r=createReserve(w,'leo','Shells',{'gas-vessel':10},DAY),t=makeTarget(w,'Use shells',{steel:1},{kind:'Once',scale:1});w.locationPlans!.leo.targets.push(t);linkTargets(w,r,t.id);w.time=DAY;advanceTargetPolicies(w);expect(t.reservations!.leo).toEqual({'gas-vessel':10});const restored=deserialize(serialize(w));expect(available(restored,'leo')['gas-vessel']).toBe(10);
});

import {completeTarget} from './targets';
it('a zero-delay completion passes only the unconsumed claim to its successor',()=>{
 const w=initialWorld(),{next}=chain(w);credit(w,'leo','steel',100,true);const last=makeTarget(w,'Next job',{robot:1},{kind:'Once',scale:1});w.locationPlans!.leo.targets.push(last);linkTargets(w,next.id,last.id);w.time=DAY;advanceTargetPolicies(w);
 withTargetAccess(w,next.id,()=>{takeMaterials(w,'leo',{steel:20});completeTarget(w,next);});expect(last.reservations!.leo.steel).toBe(80);expect(available(w,'leo').steel).toBe(0);
});
