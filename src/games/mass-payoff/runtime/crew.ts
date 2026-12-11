import {onlineId} from './online-catalog';
import { Q, exact, add, type Ledger } from './exact';
import { transitGroups, transitBom } from './content';
import { type World, available, debit, nextId } from './state';
import { admissionCapacity, admitResidents, activateSupport, assessPopulation, obligations } from './support';
import { takeMaterials } from './materials';
import { functionBudget } from './production';
export function reservedPassengers(w:World,group:string) {
  const id=Object.keys(transitGroups).find(id=>transitGroups[id]===group)!;
  let n=0;for(const s of Object.values(w.inventories))n+=s[id]??0;for(const f of w.flights)if(!f.arrived)n+=f.cargo[id]??0;for(const j of w.batches.filter(b=>(b.status??'running')==='running')){n+=j.outputs[id]??0;if(j.recipe===`wake:${id}`)n+=j.count*Q;}return n;
}
export function prepareCrew(w:World,group:string,count:number) {
  if(count<=0)throw new Error('Positive passenger count required');
  if(admissionCapacity(w,'mars',group)<count*Q)throw new Error('Prepare sufficient Mars settlement capacity first');
  const support=activateSupport(w,'mars');if(group==='person-true-believer')support.provisional=true;
  const berth=Object.keys(transitGroups).find(id=>transitGroups[id]===group);if(!berth)throw new Error('Unknown resident group');
  const requirements:Ledger={[group]:count*Q,'medical-supplies':exact(2)*count};for(const [id,q] of Object.entries(transitBom))requirements[id]=exact(q)*count;
  if((available(w,'earth')[onlineId('service-robot')]??0)<count*Q)throw new Error('One unassigned service robot per parallel hibernation is required');
  for(const fn of ['electric-power','heat-rejection'])if((functionBudget(w,'earth')[fn]??0)<2000*Number(count))throw new Error('Hibernation requires 2 kW power/cooling per person');
  takeMaterials(w,'earth',requirements);
  const target=w.humanSupport.earth?.target;if(target?.[group]>(w.inventories.earth[group]??0))target[group]=w.inventories.earth[group]??0;
  w.batches.push({id:nextId(w,'embark'),actorItem:onlineId('service-robot'),status:'running',location:'earth',recipe:`prepare:${berth}`,count,inputs:requirements,outputs:{[berth]:count*Q,'medical-residue':exact(2)*count},reserved:{[onlineId('service-robot')]:count*Q},functions:{'electric-power':2000*Number(count),'heat-rejection':2000*Number(count)},start:w.time,finish:w.time+3600,paused:false});
}
export function wakeCrew(w:World,loc:string,berth:string,count:number) {
  const group=transitGroups[berth];if(!group||count<=0)throw new Error('Choose supported transit berths');
  if(loc!=='mars')throw new Error('These berths have reserved Mars admission');
  const assessment=assessPopulation(w,loc,obligations(w,loc),!w.humanSupport[loc]?.provisional);if(!assessment.feasible)throw new Error(assessment.blockers[0]);
  const free=available(w,loc);for(const id of ['reanimation-chamber','service-robot'])if((free[onlineId(id)]??0)<count*Q)throw new Error(`Need ${count} unassigned ${id}`);
  for(const fn of ['electric-power','heat-rejection'])if((functionBudget(w,loc)[fn]??0)<2000*Number(count))throw new Error('Reanimation requires 2 kW power/cooling per person');
  const inputs=takeMaterials(w,loc,{'medical-supplies':exact(2)*count});debit(w,loc,berth,count*Q);inputs[berth]=count*Q;
  const outputs:Ledger={[group]:count*Q,'medical-residue':exact(2)*count};for(const [id,q] of Object.entries(transitBom))add(outputs,id,exact(q)*count);
  w.batches.push({id:nextId(w,'wake'),actorItem:onlineId('reanimation-chamber'),status:'running',location:loc,recipe:`wake:${berth}`,count,inputs,outputs,reserved:{[onlineId('reanimation-chamber')]:count*Q,[onlineId('service-robot')]:count*Q},functions:{'electric-power':2000*Number(count),'heat-rejection':2000*Number(count)},start:w.time,finish:w.time+3600,paused:false});
}
export function admitCompletedCrew(w:World,loc:string,recipe:string,count:number) {if(recipe.startsWith('wake:'))admitResidents(w,loc,transitGroups[recipe.slice(5)],count*Q);}
