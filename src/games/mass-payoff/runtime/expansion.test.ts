import {it,expect} from 'vitest';
import './register';
import {initialWorld,credit,totalMass,DAY} from './state';
import {items,recipes} from '../data/catalog';
import {launch,completeFlights,cargoAllowance,compileJourney} from './transport';
import {deposit} from './materials';
import {recordLocationHistory,historyMean} from './location-history';
import {serialize,deserialize} from './persistence';
import {startProduction,finishProduction,cancelBatch,cancelLocation} from './production';
import {configureExpansionWorkflow} from './expansion-workflows';
it('captures payload with explicit orbital impulse repayment and conserved material',()=>{
 const w=initialWorld();for(const [loc,stock] of [['moon-equator',{'online-lunar-sling':1,'cargo-canister':1,'online-solar-array':1e7,'online-radiator':1e7,'lunar-solar-array':1000}],['llo',{'online-orbital-catcher':1,'online-solar-array':1e7,'online-radiator':1e7,'cryo-vessel':1}]] as const)for(const [id,q] of Object.entries(stock))credit(w,loc,id,q,true);
 deposit(w.inventories.llo,'liquid-oxygen',1000);w.source['liquid-oxygen']=1000;const before=totalMass(w);
 const plan={mode:'MassDriver' as const,launcher:'lunar-sling' as const,origin:'moon-equator',destination:'llo',craft:'cargo-canister',returnToOrigin:false,buyInputs:false,cargo:{'lunar-solar-array':1000}};
 launch(w,plan);expect(w.exhaust['liquid-oxygen']).toBeGreaterThan(0);expect(w.batches.some(b=>b.location==='llo'&&b.functions['electric-power']>0)).toBe(true);
 expect(()=>cancelBatch(w,w.batches.find(b=>b.recipe==='catcher transfer')!.id)).toThrow('lifecycle');
 cancelLocation(w,'llo');expect(w.batches.some(b=>b.recipe==='catcher transfer'&&b.location==='llo')).toBe(true);
 expect(()=>deserialize(serialize(w))).not.toThrow();
 w.time=w.flights[0].finish;completeFlights(w);expect(w.inventories.llo['lunar-solar-array']).toBe(1000);expect(w.inventories.llo['cargo-canister']).toBe(1);expect(Math.abs(totalMass(w)-before)/before).toBeLessThan(1e-12);
});
it('qualifies ion cargo to Mercury orbit but never an ion landing',()=>{
 const plan={origin:'llo',destination:'mercury-orbit',craft:'lunar-ion-tug',returnToOrigin:false,buyInputs:false,cargo:{}};
 expect(cargoAllowance(plan)).toBeGreaterThan(0);expect(cargoAllowance({...plan,destination:'mercury'})).toBe(0);
 const w=initialWorld();credit(w,'llo','lunar-ion-tug',1,true);credit(w,'llo','cryo-vessel',3,true);deposit(w.inventories.llo,'liquid-oxygen',250000);w.source['liquid-oxygen']=250000;
 expect(compileJourney(w,{...plan,cargo:{}}).arrivalSeconds).toBeGreaterThan(150*DAY);
});
it('keeps daily history bounded and preserves its sampled means on reload',()=>{
 const w=initialWorld();credit(w,'llo','online-solar-array',10000,true);credit(w,'llo','online-radiator',10000,true);credit(w,'llo','factory',2,true);
 w.batches.push({id:'busy',location:'llo',recipe:'fixture',count:1,inputs:{},outputs:{},reserved:{factory:1},functions:{'electric-power':100000},start:0,finish:2000*DAY,paused:false});
 for(let d=0;d<800;d++){w.time=d*DAY;recordLocationHistory(w);recordLocationHistory(w);}
 expect(w.locationHistory!.buckets.length).toBe(13);expect(historyMean(w,'llo').utilization.factory).toBe(.5);
 expect(historyMean(w,'llo').consumed['electric-power']).toBeCloseTo(100000);w.batches=[];w.time+=DAY;recordLocationHistory(w);expect(historyMean(w,'llo').utilization.factory).toBeLessThan(.5);w.batches=[];expect(historyMean(deserialize(serialize(w)),'llo')).toEqual(historyMean(w,'llo'));
});
it('keeps new content and refined electronics element-balanced',()=>{
 for(const r of recipes.filter(r=>/lunar-ion|orbital-catcher|cargo-canister|chondritic|make-electronics/.test(r.id))){
 const a:Record<string,number>={...r.elementInputs},b:Record<string,number>={};
 for(const [stock,sum] of [[r.inputs,a],[r.outputs,b]] as const)for(const [id,q] of Object.entries(stock))for(const [el,f] of Object.entries(items[id].composition))sum[el]=(sum[el]??0)+q*items[id].kgPerUnit*f;
 for(const el of new Set([...Object.keys(a),...Object.keys(b)]))expect(Math.abs((a[el]??0)-(b[el]??0))/Math.max(1,a[el]??0),r.id+el).toBeLessThan(1e-10);
 }
});
it('creates the three strategy configurations without granting any inventory',()=>{
 for(const goal of ['islands','heliocentric-42','mercury'] as const){const w=initialWorld(),mass=totalMass(w);configureExpansionWorkflow(w,goal);expect(totalMass(w)).toBe(mass);expect(w.schedules.some(s=>s.plan.craft==='cargo-canister')).toBe(true);}
});

it('builds two Island Three hulls from accounted materials in a prepared engineering fixture',()=>{
 const w=initialWorld(),r=recipes.find(r=>r.id==='build-island-three-hull')!;
 // Explicit late-industry fixture, not a normal-start win or a time-integrated upkeep proof.
 for(const [id,q] of Object.entries({...r.inputs}))credit(w,'llo',id,q*2,true);
 const forms:Record<string,string>={Al:'aluminum-metal'};
 for(const [el,q] of Object.entries(r.elementInputs))credit(w,'llo',forms[el]??el,q*2,true);
 for(const [id,q] of Object.entries({robot:1e9,'online-solar-array':1e11,'online-radiator':1e11}))credit(w,'llo',id,q,true);
 const before=totalMass(w);startProduction(w,'llo',r.id,2);
 expect(w.batches[0].outputs['island-three-hull']).toBe(2);w.time=w.batches[0].finish;finishProduction(w);
 expect(w.inventories.llo['island-three-hull']).toBe(2);expect(Math.abs(totalMass(w)-before)/before).toBeLessThan(1e-12);
});
it('delivers scientific cargo by ion tug to the heliocentric location',()=>{
 const w=initialWorld();for(const [id,q] of Object.entries({'lunar-ion-tug':1,'question-satellite':1,'cryo-vessel':3}))credit(w,'llo',id,q,true);
 deposit(w.inventories.llo,'liquid-oxygen',250000);w.source['liquid-oxygen']=250000;
 launch(w,{origin:'llo',destination:'heliocentric-compute',craft:'lunar-ion-tug',returnToOrigin:false,buyInputs:false,cargo:{'question-satellite':1}});
 const before=totalMass(w);w.time=w.flights[0].finish;completeFlights(w);
 expect(w.inventories['heliocentric-compute']['question-satellite']).toBe(1);
 expect(Math.abs(totalMass(w)-before)/before).toBeLessThan(1e-12);
});
