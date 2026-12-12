/** Prepared 100-km LLO capture. Momentum is repaid with explicit orbital oxygen
 * exhaust and electric work; no free repeated insertion or perpetual orbit. */
import {items} from '../data/catalog';
import {idealLloDelivery} from '../data/delivery';
import {functionBudget} from './production';
import {available,debit,nextId,log,type World,type JourneyPlan} from './state';
import {ledgerMass,contents,takeMaterials} from './materials';
import {add,clone} from './exact';
export function catcherPhysics(plan:JourneyPlan,mass:number){
 if(plan.origin!=='moon-equator'||plan.destination!=='llo'||plan.returnToOrigin||plan.craft!=='cargo-canister')throw new Error('Catcher requires a one-way lunar canister delivery');
 const r=idealLloDelivery(),packet=mass+100,limit=plan.launcher==='lunar-sling'?3000:10000;
 if(packet>limit)throw new Error('Catcher package exceeds launcher limit');
 const dv=r.insertionMps+100,ve=3000,propellantKg=packet*dv/ve;
 return {r,packet,propellantKg,launchEnergy:plan.launcher==='lunar-sling'?3*29781249570.826416:.5*packet*r.launchMps**2/.7,
  receiverEnergy:.5*propellantKg*ve**2/.6+.5*packet*dv**2};
}
export function quoteCatcher(w:World,plan:JourneyPlan){
 const p=catcherPhysics(plan,ledgerMass(plan.cargo)),launcher=plan.launcher==='lunar-sling'?'online-lunar-sling':'mass-driver',free=available(w,plan.origin),orbital=available(w,'llo');
 if(!(ledgerMass(plan.cargo)>0))throw new Error('Select catcher cargo');
 if((free[launcher]??0)<1||(free['cargo-canister']??0)<1||(orbital['online-orbital-catcher']??0)<1)throw new Error('Needs available launcher, canister and orbital catcher');
 for(const [id,q] of Object.entries(plan.cargo))if((free[id]??0)<q||!items[id]||items[id].maxAccelerationMps2<(plan.launcher==='lunar-sling'?50*9.80665:1000)||items[id].populationGroup)throw new Error('Catcher cargo missing or unqualified for acceleration');
 if(contents(orbital,'liquid-oxygen')<p.propellantKg)throw new Error('Catcher needs orbital oxygen for momentum repayment');
 const a=functionBudget(w,plan.origin),b=functionBudget(w,'llo'),launchPower=Math.min(a['electric-power']??0,a['heat-rejection']??0),receivePower=Math.min(10e6,b['electric-power']??0,b['heat-rejection']??0);
 if(launchPower<=0||receivePower<=0)throw new Error('Catcher and launcher need power and cooling');
 const charge=Math.ceil(Math.max(p.launchEnergy/launchPower,plan.launcher==='lunar-sling'?6633.486:p.packet/1e6*86400));
 const duration=charge+Math.ceil(p.r.flightSeconds+p.receiverEnergy/receivePower);
 return {...p,launcher,charge,duration};
}
export function launchCatcher(w:World,plan:JourneyPlan,scheduleId?:string){
 const p=quoteCatcher(w,plan);
 for(const [id,q] of Object.entries(plan.cargo))debit(w,plan.origin,id,q);debit(w,plan.origin,'cargo-canister',1);
 const fuel=takeMaterials(w,'llo',{'liquid-oxygen':p.propellantKg});for(const [id,q] of Object.entries(fuel))add(w.exhaust,id,q);
 const id=nextId(w,'catcher-flight');w.flights.push({id,scheduleId,plan:clone(plan),cargo:clone(plan.cargo),craft:{'cargo-canister':1},propellant:{},departure:w.time,arrival:w.time+p.duration,finish:w.time+p.duration,arrived:false,phases:[`Orbital catch and momentum repayment: ${p.propellantKg.toFixed(2)} kg oxygen, ${(p.receiverEnergy/1e6).toFixed(2)} MJ`]});
 for(const [location,actor,energy,duration] of [[plan.origin,p.launcher,p.launchEnergy,p.charge],['llo','online-orbital-catcher',p.receiverEnergy,p.duration]] as const)w.batches.push({id:nextId(w,'catcher-work'),location,actorItem:actor,recipe:'catcher transfer',count:1,inputs:{},outputs:{},reserved:{[actor]:1},functions:{'electric-power':energy/duration,'heat-rejection':energy/duration},start:w.time,finish:w.time+duration,paused:false});
 log(w,'Lunar cargo caught; orbital momentum repayment and capture energy paid.');return id;
}
