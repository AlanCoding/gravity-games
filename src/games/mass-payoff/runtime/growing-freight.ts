/** Authored configuration for an established industrial base. No inventory grants,
 * dependency requests, growth callbacks or per-ship controller objects. */
import {constructionPrefills} from '../data/construction-prefills';
import {makeTarget,configureLocationIndustry,createReduce} from './targets';
import {setRouteTarget} from './route-targets';
import {newSchedule} from './transport';
import {setSupply} from './supply';
import {runtimeOffers} from './content';
import {DAY,type World} from './state';
import type {Ledger} from './exact';

export const criticalFreight:Ledger={electronics:4,polymer:2,'native-copper':2,'aluminum-metal':6};
export const earthShipIndustry:Ledger={
 robot:400,factory:32,'launch-pad':8,'refurbishment-bay':12,'repair-unit':24,
 'online-solar-array':400000,'online-radiator':200000,'online-repair-bot':4,
 'cinderburn-lox-tank':1000,'cryo-vessel':100,starbarge:32,booster:8,'ai-satellite':32,'ai-compute':32000,
 'starhauler-lox-tank':32,'starhauler-methane-tank':32,'starhauler-engine-cluster':32,'starhauler-airframe':32,
 'booster-lox-tank':8,'booster-methane-tank':8,'booster-engine-cluster':8,'booster-airframe':8,'flight-computer':400,
 'solar-array':200000,radiator:100000,'repair-bot':4,
 steel:4000000,electronics:1000000,polymer:500000,'aluminum-metal':1000000,'native-copper':250000,
 'silicon-solid':500000,'native-iron':100000,graphite:100000,battery:50000,'power-electronics':30000,'precision-parts':10000,
};
constructionPrefills['earth-shipping']={name:'Earth shipping industry',rows:Object.entries(earthShipIndustry).map(([item,perScale])=>({item,perScale}))};
export function configureGrowingFreight(w:World,bootstrap=false){
 if(!w.locationPlans?.mars||(!bootstrap&&!(w.inventories.mars.factory>0)))throw new Error('Establish Mars industry before switching to growth freight');
 configureEarthShipping(w);
 w.locationPlans!.mars.executor.imports=false;
 for(const s of w.schedules)if(s.name.startsWith('Mars supply')||s.name==='Orbital industry'||s.name==='Mars return · LEO'||s.name.startsWith('Growth ·'))s.enabled=false;
 function route(name:string,origin:string,destination:string,composition:Ledger,priority:number,returnToOrigin=false){
  const id=newSchedule(w,{origin,destination,craft:'starbarge',returnToOrigin,cargo:{},buyInputs:origin==='earth'},[],'full');
  const s=w.schedules.find(s=>s.id===id)!;Object.assign(s,{name:`Growth · ${name}`,priority,fleetLimit:100000,buyCargo:origin==='earth',interval:DAY});
  setRouteTarget(w,id,makeTarget(w,name,composition,{kind:'Grow'}));return s;
 }
 const business=route('orbital revenue','earth','leo',{'ai-satellite':1},100,true);business.fleetLimit=8;
 setRouteTarget(w,business.id,makeTarget(w,'Orbital revenue',{'ai-satellite':10000},{kind:'Maintain',scale:1}));
 // One upstream composition prevents fuel and freight from starving each other.
 const cargo=Object.fromEntries(Object.entries(criticalFreight).map(([id,q])=>[id,q*100000/14]));
 const upstream=route('LEO freight and propellant','earth','leo',{...cargo,'liquid-oxygen':470000,methane:131000},80,true);
 upstream.minimumPayloadKg=80000;upstream.fleetLimit=32;
 // These are short-hop service caps, not ship purchase targets. At 100 t/load,
 // 32 shuttles are well above this test's material flow; spare ships ferry onward.
 const ferry=route('ship delivery','earth','leo',{starbarge:1},70);ferry.allowEmpty=true;
 const mars=route('Mars freight','leo','mars',criticalFreight,60);mars.minimumPayloadCapacityKg=80000;mars.minimumPayloadKg=80000;
 const back=route('Mars return','mars','leo',{},50);back.allowEmpty=true;
 return w.schedules.filter(s=>s.name.startsWith('Growth ·')).map(s=>s.id);
}

/** Common paid Earth production and propellant preparation for strategy presets. */
export function configureEarthShipping(w:World){
 configureLocationIndustry(w,'earth','earth-shipping');
 if(!w.locationPlans!.earth.targets.some(t=>t.mode.kind==='Reduce'&&t.composition['worn-starbarge']===0))createReduce(w,'earth','Repair worn Starhaulers',{'worn-starbarge':0});
 // The explicit targets replace the old hidden fleet/stock scaling helper.
 for(const p of w.supplyPolicies??[])if(p.kind==='purchase'&&['starbarge','booster','ai-satellite'].includes(p.item))p.enabled=false;
 for(const [item,target] of Object.entries({'silicon-solid':1000000,'native-iron':200000,graphite:200000,steel:20000000,electronics:4000000,polymer:2000000,'aluminum-metal':4000000,'native-copper':1000000,battery:100000,'power-electronics':60000,'precision-parts':20000}))if(runtimeOffers[item])setSupply(w,{kind:'purchase',item,target,cashFloor:1e8});
 // Existing market/filling operations replenish finite stock. Values are buffers,
 // not limits on cumulative shipments or free propellant.
 for(const [item,target] of Object.entries({'liquid-oxygen':100000000,methane:30000000,'cinderburn-lox-tank':30000,'cryo-vessel':1000}))if(runtimeOffers[item])setSupply(w,{kind:'purchase',item,target,cashFloor:1e8});
 for(const [design,material,target] of [['cinderburn-lox-tank','liquid-oxygen',80000000],['cryo-vessel','methane',24000000]] as const)setSupply(w,{kind:'fill',location:'earth',design,material,target,batchKg:design==='cryo-vessel'?71000:90240,lanes:32,buy:true});
}
