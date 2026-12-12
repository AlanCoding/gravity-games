import {it,expect} from 'vitest';
import './register';
import {initialWorld,credit,DAY,totalMass} from './state';
import {items,recipes} from '../data/catalog';
import {driverPropulsion} from './industry';
import {launch,completeFlights,newSchedule,dispatchSchedule} from './transport';
import {deposit,purchaseAtomic} from './materials';
import {functionBudget,compileProduction} from './production';
import {humanProgram} from './human-capacity';
import {setPowerLink} from './service-links';
import {siteArea,assertAreaRoom} from './site-area';
import {makeTarget} from './targets';
import {setRouteTarget} from './route-targets';
import {serialize,deserialize} from './persistence';
it('conserves every element in lunar minerals, panels and cylinder construction',()=>{
 for(const r of recipes.filter(r=>/lunar|sling|island-three|orbital-habitat|make-silica/.test(r.id))){
  const a:Record<string,number>={...r.elementInputs},b:Record<string,number>={};
  for(const [stock,total] of [[r.inputs,a],[r.outputs,b]] as const)for(const [id,q] of Object.entries(stock))for(const [el,f] of Object.entries(items[id].composition))total[el]=(total[el]??0)+q*items[id].kgPerUnit*f;
  for(const el of new Set([...Object.keys(a),...Object.keys(b)]))expect(Math.abs((a[el]??0)-(b[el]??0)),`${r.id}: ${el}`).toBeLessThan(Math.max(1e-7,(a[el]??0)*1e-10));
 }
 expect(items['lunar-trace-regolith'].composition.Cu).toBeCloseTo(.000005,12);
 expect(items['lunar-solar-array'].composition.Cu??0).toBe(0);
});
it('sling routes pay for insertion fuel, a complete cycle, and preserve delivered panels',()=>{
 const w=initialWorld(),loc='moon-equator';for(const [id,q] of Object.entries({'online-lunar-sling':1,cinderburn:1,'online-solar-array':1e7,'online-radiator':1e7,'lunar-solar-array':1000,'aluminum-metal':1000,'cryo-vessel':1}))credit(w,loc,id,q,true);
 deposit(w.inventories[loc],'liquid-oxygen',1000);w.source['liquid-oxygen']=1000;
 const before=totalMass(w),plan={mode:'MassDriver' as const,launcher:'lunar-sling' as const,origin:loc,destination:'llo',craft:'cinderburn',returnToOrigin:false,buyInputs:false,cargo:{'lunar-solar-array':1000}};
 const f=launch(w,plan);const flight=w.flights.find(x=>x.id===f)!;
 expect(flight.propellant['liquid-oxygen']).toBeGreaterThan(0);
 const charge=w.batches.find(b=>b.recipe==='driver charge and launch')!;
 expect(charge.functions['electric-power']*(charge.finish-charge.start)).toBeCloseTo(3*29781249570.826416,2);
 expect(charge.finish-charge.start).toBeGreaterThanOrEqual(6633);
 const loaded=deserialize(serialize(w));expect(loaded.flights[0].plan.launcher).toBe('lunar-sling');
 w.time=flight.finish;completeFlights(w);expect(w.inventories.llo['lunar-solar-array']).toBe(1000);expect(w.inventories.llo['broken-cinderburn']).toBe(1);
 expect(Math.abs(totalMass(w)-before)/before).toBeLessThan(1e-12);
 expect(()=>driverPropulsion(3000,Infinity,'lunar-sling')).toThrow('package');
});
it('orbital floor and gravity come from rotating habitats, not surface buildings',()=>{
 const w=initialWorld();credit(w,'llo','online-minimal-habitat',1,true);
 expect(functionBudget(w,'llo')['habitat-volume']??0).toBe(0);
 credit(w,'llo','online-orbital-habitat',1,true);credit(w,'llo','online-solar-array',1e6,true);credit(w,'llo','online-radiator',1e6,true);
 expect(functionBudget(w,'llo')['habitat-volume']).toBe(10000);
 expect(functionBudget(w,'llo')['gravity-area']).toBeCloseTo(10000/3);
 expect(humanProgram('llo',{'person-true-believer':10},w.inventories.llo,false).installation['online-orbital-habitat']).toBeGreaterThan(0);
 expect(humanProgram('mars',{'person-true-believer':10},undefined,false).installation['online-orbital-habitat']).toBeUndefined();
});
it('beamed power actually enables a lunar process with no local generator',()=>{
 const w=initialWorld();for(const [id,q] of Object.entries({'online-solar-array':1e6,'online-radiator':100000,'online-power-transmitter':1}))credit(w,'llo',id,q,true);
 for(const [id,q] of Object.entries({'online-radiator':100000,'online-power-receiver':1,refinery:1,alumina:102,'gas-vessel':10}))credit(w,'moon-equator',id,q,true);
 expect(()=>compileProduction(w,'moon-equator','electrolyze-alumina',1)).toThrow();
 setPowerLink(w,'llo','moon-equator',10e6);
 expect(compileProduction(w,'moon-equator','electrolyze-alumina',1).outputs['aluminum-metal']).toBe(54);
 expect(functionBudget(w,'llo')['electric-power']).toBe(120e6-10e6);
});
it('shares lunar orbit/surface panel area and reserves committed work',()=>{
 const w=initialWorld(),limit=siteArea(w,'llo').limits.solar;
 credit(w,'llo','online-solar-array',limit*.6,true);credit(w,'moon-equator','online-solar-array',limit*.3,true);
 w.batches.push({id:'area',recipe:'fixture',location:'moon-pole',count:1,inputs:{},outputs:{'online-solar-array':limit*.1},reserved:{},functions:{},start:0,finish:DAY,paused:false});
 expect(()=>assertAreaRoom(w,'llo',{}, {'online-solar-array':1000})).toThrow('solar area');
 w.batches=[];expect(()=>assertAreaRoom(w,'llo',{}, {'online-solar-array':1000})).not.toThrow();
 credit(w,'llo','solar-array',limit*100,true);expect(siteArea(w,'llo').used.solar).toBeCloseTo(limit*.9,0);
});
it('Earth ground limit is distinct from low-orbit collector area',()=>{
 const w=initialWorld();credit(w,'earth','factory',1e9,true);
 expect(()=>assertAreaRoom(w,'earth',{}, {factory:1})).toThrow('ground area');
 expect(()=>assertAreaRoom(w,'leo',{}, {factory:1})).not.toThrow();
});

it('rejects an over-limit factory purchase before spending money or changing stock',()=>{
 const w=initialWorld();credit(w,'earth','factory',1e9,true);const before=serialize(w);
 expect(()=>purchaseAtomic(w,'earth','factory',1)).toThrow('ground area');expect(serialize(w)).toBe(before);
});
it('counts stationary process hosts even without an individually authored footprint',()=>{
 const w=initialWorld();credit(w,'moon-equator','food-bioreactor',1,true);
 expect(siteArea(w,'moon-equator').used.ground).toBeGreaterThan(0);
});

it('keeps broken installed panels in the area budget and counts integral satellite arrays',()=>{
 const w=initialWorld();credit(w,'llo','broken-online-solar-array',1000,true);
 expect(siteArea(w,'llo').used.solar).toBe(1000);
 const before=siteArea(w,'leo').used.solar;credit(w,'leo','ai-satellite',1,true);
 expect(siteArea(w,'leo').used.solar-before).toBe(5000);
});

it('can relocate installed arrays within a full shared envelope without counting them twice',()=>{
 const w=initialWorld(),limit=siteArea(w,'llo').limits.solar;credit(w,'moon-equator','online-solar-array',limit,true);
 expect(()=>assertAreaRoom(w,'llo',{'online-solar-array':1000},{'online-solar-array':1000},'moon-equator')).not.toThrow();
});

it('dispatches an automated sling manifest within its smaller package limit',()=>{
 const w=initialWorld(),loc='moon-equator';for(const [id,q] of Object.entries({'online-lunar-sling':1,cinderburn:1,'online-solar-array':1e7,'online-radiator':1e7,'lunar-solar-array':10000,'aluminum-metal':1000,'cryo-vessel':1}))credit(w,loc,id,q,true);
 deposit(w.inventories[loc],'liquid-oxygen',1000);w.source['liquid-oxygen']=1000;
 const id=newSchedule(w,{mode:'MassDriver',launcher:'lunar-sling',origin:loc,destination:'llo',craft:'cinderburn',returnToOrigin:false,buyInputs:false,cargo:{}},[]);
 setRouteTarget(w,id,makeTarget(w,'Solar export',{'lunar-solar-array':1},{kind:'Grow'}));
 dispatchSchedule(w,w.schedules.find(s=>s.id===id)!,true);
 expect(w.flights).toHaveLength(1);const f=w.flights[0];
 expect(f.cargo['lunar-solar-array']).toBeGreaterThan(1000);expect(f.cargo['lunar-solar-array']).toBeLessThan(2000);
 w.time=f.finish;completeFlights(w);expect(w.inventories.llo['lunar-solar-array']).toBeGreaterThan(1000);
});
