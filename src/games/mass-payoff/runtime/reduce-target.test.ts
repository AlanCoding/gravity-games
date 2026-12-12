import {it,expect} from 'vitest';
import './register';
import {initialWorld,credit,DAY,totalMass,available} from './state';
import {configureLocationIndustry,makeTarget,createReduce,createReserve,cancelTarget,recipeTarget,targetAmounts} from './targets';
import {runAutomaticProduction,setProductionCadence,locationItem} from './automation';
import {cancelBatch,finishProduction} from './production';
import {serialize,deserialize} from './persistence';
import {setRouteTarget} from './route-targets';
import {newSchedule} from './transport';
function fixture(worn=3,cap=0){
 const w=initialWorld();setProductionCadence(w,DAY);configureLocationIndustry(w,'earth','earth-orbital');
 w.locationPlans!.earth.targets=[makeTarget(w,'Enough working ships',{starbarge:1},{kind:'Maintain',scale:1})];
 for(const [id,q] of Object.entries({robot:1000,'refurbishment-bay':10,'repair-unit':10,'worn-starbarge':worn,steel:10000,electronics:10000,polymer:10000,'aluminum-metal':10000}))credit(w,'earth',id,q,true);
 createReduce(w,'earth','Clear worn ships',{'worn-starbarge':cap});return w;
}
it('repairs excess inputs even when the working-ship output target is satisfied',()=>{
 const w=fixture();runAutomaticProduction(w);const batch=w.batches.find(b=>b.recipe==='refurbish-starbarge')!;
 expect(batch.count).toBe(3);expect(batch.targetId).toBe(w.locationPlans!.earth.targets[0].id);expect(w.inventories.earth['worn-starbarge']??0).toBe(0);
});
it('stops at a positive cap; cancellation refunds inputs without disabling the Target',()=>{
 const w=fixture(5,2),mass=totalMass(w);runAutomaticProduction(w);const b=w.batches.find(b=>b.recipe==='refurbish-starbarge')!;
 expect(b.count).toBe(3);expect(w.inventories.earth['worn-starbarge']).toBe(2);cancelBatch(w,b.id);
 expect(w.inventories.earth['worn-starbarge']).toBe(5);expect(w.locationPlans!.earth.targets[0].enabled).toBe(true);expect(totalMass(w)).toBe(mass);
 w.time=DAY;runAutomaticProduction(w);expect(w.batches.filter(b=>b.status==='running'&&b.recipe==='refurbish-starbarge')).toHaveLength(1);
});
it('takes the available worker before lower-priority construction and never overclaims it',()=>{
 const w=fixture(1);w.inventories.earth.robot=1;
 w.locationPlans!.earth.targets.push(makeTarget(w,'Build factory',{factory:3},{kind:'Maintain',scale:1}));
 runAutomaticProduction(w);expect(w.batches.some(b=>b.recipe==='refurbish-starbarge')).toBe(true);expect(w.batches.some(b=>b.recipe==='build-factory')).toBe(false);expect(available(w,'earth').robot??0).toBe(0);
});
it('does not preempt an existing batch and starts after its crew becomes free',()=>{
 const w=fixture(1);w.inventories.earth.robot=1;
 w.batches.push({id:'existing',location:'earth',recipe:'existing',count:1,status:'running',inputs:{},outputs:{},reserved:{robot:1},functions:{},start:0,finish:DAY,paused:false});
 runAutomaticProduction(w);expect(w.batches.find(b=>b.id==='existing')!.status).toBe('running');expect(w.batches.some(b=>b.recipe==='refurbish-starbarge')).toBe(false);
 w.time=DAY;finishProduction(w);runAutomaticProduction(w);expect(w.batches.some(b=>b.recipe==='refurbish-starbarge')).toBe(true);
});
it('uses unspent reservations before pull demand but still respects ingredients and disabled actors',()=>{
 const w=fixture(1);const id=createReserve(w,'earth','Hold ship',{'worn-starbarge':1},10*DAY);runAutomaticProduction(w);const first=w.batches.find(b=>b.recipe==='refurbish-starbarge')!;expect(first).toBeDefined();cancelBatch(w,first.id);
 cancelTarget(w,id);w.time=DAY;w.inventories.earth.electronics=0;runAutomaticProduction(w);expect(w.batches.some(b=>b.recipe==='refurbish-starbarge'&&b.status==='running')).toBe(false);expect(w.supplyPolicies??[]).toHaveLength(0);
 credit(w,'earth','electronics',10,true);locationItem(w,'earth','refurbishment-bay').autoEnabled=false;w.time=2*DAY;runAutomaticProduction(w);expect(w.batches.some(b=>b.recipe==='refurbish-starbarge'&&b.status==='running')).toBe(false);
});
it('uses configured scrapping when robot repair lacks its electronics',()=>{
 const w=fixture(0);w.locationPlans!.earth.targets=[];createReduce(w,'earth','Broken robots',{'broken-robot':0});w.inventories.earth.electronics=0;
 credit(w,'earth','broken-robot',1,true);credit(w,'earth','robot-repair-factory',1,true);runAutomaticProduction(w);
 expect(w.batches.some(b=>b.recipe==='repair-robot')).toBe(false);expect(w.batches.some(b=>b.recipe==='scrap-broken-robot')).toBe(true);
});
it('rejects net-zero consumption and does not interpret Reduce as output demand',()=>{
 const w=fixture(1);w.locationPlans!.earth.targets=w.locationPlans!.earth.targets.slice(0,1);
 expect(recipeTarget(w,'earth',{id:'cycle',inputs:{'worn-starbarge':1},outputs:{'worn-starbarge':1}})).toBeUndefined();
 expect(recipeTarget(w,'earth',{id:'produce',inputs:{steel:1},outputs:{'worn-starbarge':1}})).toBeUndefined();
});
it('preserves zero caps on reload, rounds discrete caps down, and rejects route ownership',()=>{
 const w=fixture(1),loaded=deserialize(serialize(w));expect(loaded.locationPlans!.earth.targets[0].composition['worn-starbarge']).toBe(0);
 const t=makeTarget(w,'Cap',{'worn-starbarge':.5},{kind:'Reduce',scale:1});expect(targetAmounts(t)['worn-starbarge']).toBe(0);
 const id=newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:false,cargo:{},buyInputs:true},[]);expect(()=>setRouteTarget(w,id,t)).toThrow(/location/);
});

it('Reduce wins regardless of its position and can spend materials claimed for a future fab',()=>{
 const w=fixture(1);const targets=w.locationPlans!.earth.targets;
 const reduce=targets.shift()!;targets.push(reduce);
 createReserve(w,'earth','Save electronics for fab',{electronics:10000},10*DAY);
 const before=totalMass(w);runAutomaticProduction(w);
 const repair=w.batches.find(b=>b.recipe==='refurbish-starbarge')!;
 expect(repair?.targetId).toBe(reduce.id);expect(totalMass(w)).toBe(before);
 expect(available(w,'earth').electronics??0).toBe(0);
});
