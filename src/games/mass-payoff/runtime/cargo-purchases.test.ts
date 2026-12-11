import {it,expect} from 'vitest';
import './register';
import {initialWorld,credit} from './state';
import {newSchedule,loadSchedule,dispatchSchedule,completeFlights} from './transport';
import {runtimeOffers,tankKey} from './content';
import {serialize,deserialize} from './persistence';
import {routePrefills} from '../data/route-prefills';
import {configureMarsService} from './mars-service';
const materials=['polymer','native-copper','electronics'];
function emptyEarth(){const w=initialWorld();for(const id of materials){w.exhaust[id]=(w.exhaust[id]??0)+(w.inventories.earth[id]??0);delete w.inventories.earth[id];}return w;}
const plan={origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:false,cargo:{},buyInputs:true};
it('buys selected cargo at departure, delivers through LEO, and stops at destination targets',()=>{
 const w=emptyEarth();const rows=materials.map(item=>({item,target:100,priority:10}));
 const id=newSchedule(w,plan,rows,'interval'),s=w.schedules.find(s=>s.id===id)!;s.buyCargo=true;
 const before=serialize(w),quote=loadSchedule(w,s);expect(quote.purchases).toEqual(Object.fromEntries(materials.map(id=>[id,100])));expect(serialize(w)).toBe(before);
 const source={...w.source},cash=w.cash!;dispatchSchedule(w,s,true);expect(w.flights).toHaveLength(1);
 for(const id of materials){expect(w.flights[0].cargo[id]).toBe(100);expect(w.source[id]-(source[id]??0)).toBe(100);}
 expect(w.cash).toBeLessThan(cash-materials.reduce((n,id)=>n+100*runtimeOffers[id].price,0));
 expect(loadSchedule(w,s).cargo).toEqual({});expect(loadSchedule(w,s).purchases).toEqual({});
 w.time=w.flights[0].finish;completeFlights(w);
 credit(w,'leo',tankKey('cryo-vessel','methane',42000),10,true);credit(w,'leo',tankKey('cinderburn-lox-tank','liquid-oxygen',3760),200,true);
 const onward=newSchedule(w,{...plan,origin:'leo',destination:'mars',buyInputs:false},rows,'interval');
 dispatchSchedule(w,w.schedules.find(s=>s.id===onward)!,true);expect(w.flights).toHaveLength(1);
 w.time=w.flights[0].finish;completeFlights(w);for(const id of materials)expect(w.inventories.mars[id]).toBe(100);
 expect(deserialize(serialize(w)).schedules.find(s=>s.id===id)!.buyCargo).toBe(true);
});
it('rolls back cargo purchasing if launch fees cannot be paid',()=>{
 const w=emptyEarth();w.cash=1000;const id=newSchedule(w,plan,[{item:'polymer',cap:10,priority:1}],'interval'),s=w.schedules.find(s=>s.id===id)!;s.buyCargo=true;
 const cash=w.cash,source={...w.source},stock={...w.inventories.earth};expect(()=>dispatchSchedule(w,s,true)).toThrow();expect(w.cash).toBe(cash);expect(w.source).toEqual(source);expect(w.inventories.earth).toEqual(stock);expect(w.flights).toHaveLength(0);
});
it('respects offer limits, cargo capacity, protected origin stock, and absence of off-Earth sellers',()=>{
 const w=emptyEarth();credit(w,'earth','polymer',50,true);w.offerYear=0;w.offerUsed.polymer=runtimeOffers.polymer.yearly-25;
 const id=newSchedule(w,plan,[{item:'polymer',target:1000000,keep:50,priority:1}],'interval'),s=w.schedules.find(s=>s.id===id)!;s.buyCargo=true;
 expect(loadSchedule(w,s).purchases.polymer).toBe(25);expect(loadSchedule(w,s).cargo.polymer).toBe(25);
 w.offerUsed.polymer=0;expect(loadSchedule(w,s).mass).toBeLessThanOrEqual(100000);
 expect(loadSchedule(w,{...s,plan:{...s.plan,origin:'leo',destination:'mars'}}).purchases).toEqual({});
 expect(loadSchedule(w,{...s,buyCargo:false}).purchases).toEqual({});
});
it('configures larger paid Mars buffers and purchases cargo only on the Earth leg',()=>{
 const w=initialWorld();configureMarsService(w,routePrefills[0].rows.map(r=>({...r})),32);
 for(const id of materials){expect(runtimeOffers[id].yearly).toBeGreaterThanOrEqual(Math.max(...routePrefills[0].rows.filter(r=>r.item===id).map(r=>r.target)));}
 expect(w.schedules.filter(s=>s.buyCargo).map(s=>s.plan.origin)).toEqual(['earth']);
 expect(w.schedules.find(s=>s.plan.destination==='mars')!.rules.find(r=>r.item==='polymer'&&r.target===1000000)).toBeDefined();
});
