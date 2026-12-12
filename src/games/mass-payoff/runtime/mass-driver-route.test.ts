import {it,expect} from 'vitest';
import {initialWorld,credit,DAY,totalMass} from './state';
import {deposit} from './materials';
import {newSchedule,dispatchSchedule,cargoAllowance,launch} from './transport';
import {makeTarget} from './targets';
import {setRouteTarget} from './route-targets';
import {advance} from './engine';
import {serialize,deserialize} from './persistence';
const plan={mode:'MassDriver' as const,origin:'moon-equator',destination:'llo',craft:'cinderburn',returnToOrigin:false,cargo:{},buyInputs:false};
function prepared(){
 const w=initialWorld();for(const [id,q] of Object.entries({'mass-driver':1,cinderburn:2,'online-solar-array':1e6,'online-radiator':1e6,'aluminum-metal':1000,'cryo-vessel':1}))credit(w,'moon-equator',id,q,true);
 deposit(w.inventories['moon-equator'],'liquid-oxygen',1000);w.source['liquid-oxygen']=(w.source['liquid-oxygen']??0)+1000;
 return w;
}
it('runs a finite Target through the ordinary Route dispatcher, with capture fuel and no mass loss',()=>{
 const w=prepared(),before=totalMass(w),id=newSchedule(w,plan,[]),route=w.schedules.find(s=>s.id===id)!;
 setRouteTarget(w,id,makeTarget(w,'Lunar rock',{anorthite:8000},{kind:'Once',scale:1}));dispatchSchedule(w,route,true);
 expect(w.flights).toHaveLength(1);expect(w.flights[0].scheduleId).toBe(id);expect(w.flights[0].propellant['liquid-oxygen']).toBeGreaterThan(0);expect(w.batches.find(b=>b.recipe==='driver charge and launch')!.functions['electric-power']).toBeGreaterThan(0);
 const copy=deserialize(serialize(w));advance(w,DAY);advance(copy,DAY);
 expect(w.inventories.llo.anorthite).toBe(8000);expect(w.inventories.llo['broken-cinderburn']).toBe(1);expect(route.target!.progress.completedAt).toBeDefined();
 expect(Math.abs(totalMass(w)-before)/before).toBeLessThan(2e-12);expect(serialize(w)).toBe(serialize(copy));
});
it('rejects surface arrival, missing insertion fuel and fragile cargo without spending stock',()=>{
 expect(cargoAllowance({...plan,destination:'mars'})).toBe(0);
 const w=prepared();credit(w,'moon-equator','robot',1,true);const before=serialize(w);
 expect(()=>launch(w,{...plan,cargo:{robot:1}})).toThrow('1,000');expect(serialize(w)).toBe(before);
 w.inventories['moon-equator']['aluminum-metal']=0;expect(()=>launch(w,{...plan,cargo:{anorthite:8000}})).toThrow();expect(w.flights).toHaveLength(0);
});
