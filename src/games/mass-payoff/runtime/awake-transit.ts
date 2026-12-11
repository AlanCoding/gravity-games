import {recipes,items} from '../data/catalog';
import {contents,withdraw,deposit,ledgerMass,retainedEmptyShells} from './materials';
import {tankMap} from './content';
import {targetSupport,targetAmounts,makeTarget,maintainedInventory} from './targets';
import {obligations,populationSize,assessPopulation,residentTypes} from './human-capacity';
import {type World,type Flight,DAY,available} from './state';
import type {Ledger} from './exact';
export const awakeCount=(stock:Ledger)=>Object.entries(stock).reduce((n,[id,q])=>n+(residentTypes.some(group=>group===id)?q:0),0);
/** Canned template per awake person; enough empty shells for all retained CO2. */
export function passengerTemplate(w:World,count:number,days=400){
 if(!Number.isSafeInteger(count)||count<=0||!Number.isFinite(days)||days<=0)throw new Error('Choose whole passengers and positive provision days');
 const r=recipes.find(r=>r.id==='support-person-true-believer')!;
 const t=makeTarget(w,`${count} awake passengers · ${days} days`,{'person-true-believer':1,'passenger-cabin':1,food:r.inputs.food*days,'liquid-water':r.inputs['liquid-water']*days,'oxygen-gas':r.inputs['oxygen-gas']*days,'gas-vessel':Math.ceil(r.outputs.co2*days/tankMap['gas-vessel'].capacity.co2)+1},{kind:'Once',scale:count});
 return t;
}
export function assertPreparedDestination(w:World,loc:string,count:number,passengers:Ledger={"person-true-believer":count}){
 if(!count)return;
 const t=targetSupport(w,loc);if(!t)throw new Error(`Set a human-support Maintain target at ${loc}`);
 if(populationSize(obligations(w,loc))+count>t.support!.population)throw new Error('Passenger count exceeds prepared population target');
 // The target is the requested population, not a second admission certificate.
 // Assess the actual arriving group and count support inputs already in process.
 const population={...obligations(w,loc)};for(const [id,q] of Object.entries(passengers))population[id]=(population[id]??0)+q;const check=assessPopulation(w,loc,population,false);if(!check.feasible)throw new Error(`Destination support unavailable: ${check.blockers[0]}`);
}
export function validateAwakeCargo(w:World,destination:string,cargo:Ledger,seconds:number){
 const people=awakeCount(cargo);if(!people)return;
 if((cargo['passenger-cabin']??0)<people)throw new Error('One self-contained passenger cabin per awake person is required');
 assertPreparedDestination(w,destination,people,Object.fromEntries(Object.entries(cargo).filter(([id])=>residentTypes.some(group=>group===id))));
 const check={...cargo};
 for(const [id,n] of Object.entries(cargo))if(residentTypes.some(group=>group===id)){const r=recipes.find(r=>r.id===items[id].supportRecipe)!;for(const [input,q] of Object.entries(r.inputs))if(contents(check,input)+1e-7<q*n*seconds/DAY)throw new Error(`Awake transit needs ${input} for the entire journey`);for(const [input,q] of Object.entries(r.inputs))withdraw(check,input,q*n*seconds/DAY);for(const [output,q] of Object.entries(r.outputs))deposit(check,output,q*n*seconds/DAY);}
 if(Math.abs(ledgerMass(check)-ledgerMass(cargo))>Math.max(1e-5,ledgerMass(cargo)*1e-10))throw new Error('Transit mass balance mismatch');
}
/** Finite provisions, not a closed biosphere. Inputs and waste remain in cargo. */
export function advanceAwakeFlight(w:World,f:Flight){
 if(f.arrived||!awakeCount(f.cargo))return;
 const until=Math.min(w.time,f.arrival),elapsed=until-(f.livingAt??f.departure);if(elapsed<=0)return;
 for(const [id,n] of Object.entries({...f.cargo}))if(residentTypes.some(group=>group===id)){const r=recipes.find(r=>r.id===items[id].supportRecipe)!;for(const [input,q] of Object.entries(r.inputs))withdraw(f.cargo,input,q*n*elapsed/DAY);for(const [output,q] of Object.entries(r.outputs))deposit(f.cargo,output,q*n*elapsed/DAY);}
 f.livingAt=until;
}

import {type Schedule} from './state';
import {tankInfo,unitMass} from './content';
/** Load whole proportional passenger bundles. Never launch people ahead of supplies. */
export function loadAwakeTarget(w:World,s:Schedule,capacity:number){
 const t=s.target!;const per=t.composition,group=Object.keys(per).find(id=>residentTypes.some(group=>group===id))!;
 const committed=w.flights.filter(f=>f.scheduleId===s.id&&!f.arrived).reduce((n,f)=>n+(f.plan.cargo[group]??0),0);
 const remaining=t.mode.kind==='Once'?Math.max(0,targetAmounts(t)[group]-(t.progress.completed[group]??0)-committed):t.mode.kind==='Maintain'?Math.max(0,targetAmounts(t)[group]-populationSize(obligations(w,s.plan.destination))):Infinity;
 const source=available(w,s.plan.origin),floors=maintainedInventory(w,s.plan.origin);let max=Math.floor(Math.min(source[group]??0,remaining));
 // Passenger count provides a finite search bound even for Grow.
 const build=(count:number)=>{
  const cargo:Ledger={};
  for(const [id,q] of Object.entries(per)){
   const amount=q*count/(per[group]||1);
   if(id==='oxygen-gas'){
    if(contents(source,id)-amount+1e-8<(floors[id]??0))throw new Error('Passenger supplies would spend maintained oxygen');
    let left=amount;for(const [key,n] of Object.entries(source)){const tank=tankInfo(key);if(tank?.material!==id||left<=1e-8)continue;const take=Math.min(n,Math.ceil(left/tank.fill));cargo[key]=take;left-=take*tank.fill;}
    if(left>1e-8)throw new Error('Waiting for passenger oxygen tanks');
   }else{const needed=items[id]?.discrete?Math.ceil(amount):amount;if((source[id]??0)-retainedEmptyShells(source,cargo,id,floors[id]??0)+1e-8<needed)throw new Error(`Waiting for passenger ${id}`);cargo[id]=needed;}
  }
  if(Object.entries(cargo).reduce((n,[id,q])=>n+unitMass(id)*q,0)>capacity)throw new Error('Passenger bundle exceeds cargo capacity');
  return cargo;
 };
 let lo=0,hi=max;while(lo<hi){const mid=Math.ceil((lo+hi)/2);try{build(mid);lo=mid;}catch{hi=mid-1;}}
 if(!lo){if(max)build(1);throw new Error('Waiting for passengers or completed target');}
 const cargo=build(lo);return {cargo,purchases:{} as Ledger,full:true,reason:'provisioned passenger bundle',mass:ledgerMass(cargo)};
}
