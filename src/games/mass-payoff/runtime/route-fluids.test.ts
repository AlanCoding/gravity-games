import {it,expect} from 'vitest';
import './register';
import {initialWorld,credit,totalMass,sourceMass} from './state';
import {tankKey,tankInfo} from './content';
import {contents,ledgerMass,assertSharedContainment} from './materials';
import {newSchedule,loadSchedule,targetShortfall,dispatchSchedule,compileJourney,launch,cargoAllowance} from './transport';
it('counts full, remainder and inbound tank contents against a material target',()=>{
 const w=initialWorld(),full=tankKey('cinderburn-lox-tank','liquid-oxygen',3760),partial=tankKey('cinderburn-lox-tank','liquid-oxygen',1000);
 credit(w,'earth',full,10,true);credit(w,'leo',partial,1,true);
 const id=newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{},buyInputs:true},[{item:'liquid-oxygen',target:8000,priority:1}]);const s=w.schedules.find(s=>s.id===id)!;
 expect(targetShortfall(w,s,'liquid-oxygen',8000)).toBe(7000);
 expect(loadSchedule(w,s).cargo).toEqual({[full]:2});
 dispatchSchedule(w,s,true);expect(targetShortfall(w,s,'liquid-oxygen',8000)).toBe(0);expect(loadSchedule(w,s).cargo).toEqual({});
 expect(w.flights[0].cargo[full]).toBe(2);expect(w.flights[0].cargo['liquid-oxygen']).toBeUndefined();
});
it('refuels a direct Mars flight from station tanks, leaves shells and a single remainder, and conserves mass',()=>{
 const w=initialWorld(),o=tankKey('cinderburn-lox-tank','liquid-oxygen',3760),h=tankKey('cryo-vessel','liquid-hydrogen',7100);
 credit(w,'leo',o,50,true);credit(w,'leo',h,5,true);credit(w,'leo','frostfire',1,true);credit(w,'leo','steel',2500,true);
 const p={origin:'leo',destination:'mars',craft:'frostfire',returnToOrigin:false,cargo:{steel:2500},buyInputs:false};
 const localBefore=ledgerMass(w.inventories.leo),before=totalMass(w)-sourceMass(w),fuel=compileJourney(w,p).propellant;launch(w,p);
 expect(contents(w.inventories.leo,'liquid-oxygen')).toBeCloseTo(188000-fuel['liquid-oxygen']);
 expect(contents(w.inventories.leo,'liquid-hydrogen')).toBeCloseTo(35500-fuel['liquid-hydrogen']);
 expect(w.inventories.leo['cinderburn-lox-tank']).toBeGreaterThan(0);expect(w.inventories.leo['cryo-vessel']).toBeGreaterThan(0);
 for(const material of ['liquid-oxygen','liquid-hydrogen'])expect(Object.keys(w.inventories.leo).filter(id=>{const t=tankInfo(id);return t?.material===material&&t.fill<t.design.capacity[material];})).toHaveLength(1);
 expect(()=>assertSharedContainment(w)).not.toThrow();expect((totalMass(w)-sourceMass(w))-before).toBeCloseTo(0,2);
 expect(ledgerMass(w.inventories.leo)+w.flights.reduce((n,f)=>n+ledgerMass(f.cargo)+ledgerMass(f.craft)+ledgerMass(f.propellant),0)).toBeCloseTo(localBefore,7);
 expect(cargoAllowance(p)).toBeCloseTo(2568.083,2);
});
it('protects pending material-target cargo from Earth departure fuel purchases',()=>{
 const w=initialWorld(),full=tankKey('cinderburn-lox-tank','liquid-oxygen',3760);credit(w,'earth',full,50,true);
 const id=newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{},buyInputs:true},[{item:'liquid-oxygen',target:188000,priority:1}]);const s=w.schedules.find(s=>s.id===id)!;
 dispatchSchedule(w,s,true);expect((w.inventories.earth[full]??0)+(w.flights[0].cargo[full]??0)).toBe(50);
});
it('retains the vessel needed by a queued construction step when loading by fluid',()=>{
 const w=initialWorld(),full=tankKey('cinderburn-lox-tank','liquid-oxygen',3760);credit(w,'leo',full,4,true);
 w.batches.push({id:'queued-test',rootId:'root-test',location:'leo',recipe:'test',count:1,status:'queued',inputPlan:{'liquid-oxygen':3760},inputs:{},outputs:{},reserved:{},functions:{},start:0,finish:0,paused:false});
 const id=newSchedule(w,{origin:'leo',destination:'mars-orbit',craft:'frostfire',returnToOrigin:false,cargo:{},buyInputs:false},[{item:'liquid-oxygen',target:15040,priority:1}]);
 expect(loadSchedule(w,w.schedules.find(s=>s.id===id)!).cargo).toEqual({[full]:3});
});
