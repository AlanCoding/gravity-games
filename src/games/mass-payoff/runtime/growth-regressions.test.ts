import {it,expect} from 'vitest';
import './register';
import {initialWorld,credit,DAY} from './state';
import {functionBudget} from './production';
import {setSupply,runSupply} from './supply';
import {setProductionCadence} from './automation';
import {newSchedule,dispatchSchedule} from './transport';
it('bounds a power-starved automatic fill to one cadence and one workshop',()=>{
 const w=initialWorld();setProductionCadence(w,DAY);credit(w,'earth','repair-unit',90,true);credit(w,'earth','cryo-vessel',100,true);
 const budget=functionBudget(w,'earth');
 w.batches.push({id:'test-load',actorItem:'factory',location:'earth',recipe:'test-load',status:'running',count:1,inputs:{},outputs:{},reserved:{},functions:{'electric-power':budget['electric-power']-1800},start:0,finish:100*DAY,paused:false});
 setSupply(w,{kind:'fill',location:'earth',design:'cryo-vessel',material:'liquid-oxygen',target:1e6,batchKg:90240,lanes:90,buy:true});runSupply(w,'fill');
 const b=w.batches.find(b=>b.supplyPolicyId)!;expect(b).toBeDefined();expect(b.supplyQuantity).toBeCloseTo(155.52);expect(b.finish-b.start).toBeLessThanOrEqual(DAY+1);expect(b.reserved['repair-unit']).toBe(1);expect(b.functions['electric-power']).toBeCloseTo(1800);
});
it('waits automatically for useful payload capacity without a date cliff',()=>{
 const w=initialWorld();w.time=140*DAY;
 const id=newSchedule(w,{origin:'leo',destination:'mars',craft:'starbarge',returnToOrigin:false,cargo:{},buyInputs:false},[],'interval'),s=w.schedules.find(s=>s.id===id)!;s.minimumPayloadCapacityKg=80000;
 dispatchSchedule(w,s);expect(s.blocker).toBe('Waiting for selected minimum payload capacity');expect(w.flights).toHaveLength(0);
 w.time=780*DAY;dispatchSchedule(w,s);expect(s.blocker).not.toBe('Waiting for selected minimum payload capacity');
});
