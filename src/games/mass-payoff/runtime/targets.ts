import {projectedQuantity,automaticClaimQuantity} from './inventory-targets';
import {locationItem} from './automation';
import {allTargets,allocateReservation,withTargetAccess} from './target-reservations';
/** Shared inventory objectives. Definitions are configuration; progress is execution state. */
import {items} from '../data/catalog';
import {constructionPrefills,marsIndustryStock} from '../data/construction-prefills';
import {humanProgram} from './human-capacity';
import {contents} from './materials';
import {definition,tankInfo,tankMap,isFluid} from './content';
import {robotCount} from './pools';
import {nextId,available,type World,type ConstructionPolicy} from './state';
import type {Ledger} from './exact';
export type TargetMode={kind:'Maintain';scale:number}|{kind:'Grow'}|{kind:'Once';scale:number}|{kind:'Reduce';scale:number}|{kind:'Reserve';scale:number;releaseAt:number}|{kind:'Gate';scale:number};
export type TargetCondition =
 | {kind:'Inventory';location:string;amounts:Ledger}
 | {kind:'Window';period:number;offset:number;before:number;after:number;notBefore:number};
export interface Target {
 /** AND dependencies between globally identified production or route Targets. */
 workflow?:{dependsOn:string[];activatedAt?:number};
 /** Optional completion threshold; actual stock, never promised production. */
 condition?:TargetCondition;
 nextTargetId?:string;
 /** Stable claim priority survives handoff to a route or another location. */
 reservationOrder?:number;
 /** Inherited input claims, by location; stock remains in shared inventory. */
 reservations?:Record<string,Ledger>;
 id:string;name:string;composition:Ledger;minimum?:Ledger;mode:TargetMode;enabled:boolean;
 /** Derived template instructions use existing recipes; no private inventory. */
 support?:{population:number;permanent:boolean;rates:Ledger;buffer:Ledger};
 progress:{scale:number;completed:Ledger;completedAt?:number;cycles?:number};
}
export interface LocationPlan {targets:Target[];executor:ConstructionPolicy}
export function stockTargetQuantity(stock:Ledger,id:string){return id==='robot'?robotCount(stock):tankMap[id]?Object.entries(stock).reduce((n,[key,q])=>n+(key===id||(key==='tank'||key.startsWith('tank|'))&&tankInfo(key)?.design.id===id?q:0),0):contents(stock,id);}
export function targetQuantity(w:World,loc:string,id:string){return stockTargetQuantity(w.inventories[loc],id);}
export function targetAmounts(t:Target):Ledger {
 const scale=t.mode.kind==='Grow'?t.progress.scale:t.mode.scale;
 return Object.fromEntries(Object.entries(t.composition).map(([id,q])=>{const n=Math.max(t.minimum?.[id]??0,q*scale);return [id,items[id]?.discrete?((t.mode.kind==='Grow'||t.mode.kind==='Reduce')?Math.floor(n+1e-9):Math.ceil(n-1e-9)):n];}));
}
export function updateGrowth(w:World,loc:string,t:Target){
 if(t.mode.kind!=='Grow')return;
 // Equipment alone determines replication scale; stored fuels/materials do not inflate it.
 const rows=Object.entries(t.composition).filter(([id])=>items[id]?.kind==='equipment');
 const unit=rows.reduce((n,[id,q])=>n+q*definition(id).kgPerUnit,0);
 const built=rows.reduce((n,[id])=>n+targetQuantity(w,loc,id)*definition(id).kgPerUnit,0);
 if(unit)t.progress.scale=Math.max(t.progress.scale,1.25*built/unit);
}
export function makeTarget(w:World,name:string,composition:Ledger,mode:TargetMode,condition?:TargetCondition):Target{
 const t:Target={id:nextId(w,'target'),name,composition:{...composition},mode:{...mode},condition,enabled:true,progress:{scale:.1,completed:{}}};if(mode.kind==='Reserve')t.reservationOrder=w.nextId++;validateTarget(t);return t;
}
export function validateTarget(t:Target){
 if(!t||!t.id||!['Maintain','Grow','Once','Reserve','Reduce','Gate'].includes(t.mode?.kind)||typeof t.enabled!=='boolean')throw new Error('Invalid target');
 if(t.mode.kind!=='Grow'&&(!Number.isFinite(t.mode.scale)||t.mode.scale<0))throw new Error('Invalid target scale');
 for(const stock of [t.composition,t.minimum??{},t.progress?.completed??{}])for(const [id,q] of Object.entries(stock))if(!items[id]||!Number.isFinite(q)||q<0)throw new Error('Invalid target quantity');
 if(t.reservationOrder!==undefined&&(!Number.isSafeInteger(t.reservationOrder)||t.reservationOrder<0))throw new Error('Invalid reservation priority');
 if(t.mode.kind==='Reserve'&&(!Number.isFinite(t.mode.releaseAt)||t.mode.releaseAt<0))throw new Error('Invalid reservation release time');
 if(t.workflow&&(!Array.isArray(t.workflow.dependsOn)||!t.workflow.dependsOn.every(id=>typeof id==='string')||(t.workflow.activatedAt!==undefined&&(!Number.isFinite(t.workflow.activatedAt)||t.workflow.activatedAt<0))))throw new Error('Invalid workflow');
 if(t.condition){const c=t.condition;if(c.kind==='Inventory'){if(!c.location||!c.amounts||!Object.keys(c.amounts).length)throw new Error('Choose inventory threshold items');for(const [id,q] of Object.entries(c.amounts))if(!items[id]||!Number.isFinite(q)||q<0)throw new Error('Invalid threshold');}else if(c.kind==='Window'){if(![c.period,c.offset,c.before,c.after,c.notBefore].every(Number.isFinite)||c.period<=0||c.before<0||c.after<0||c.before+c.after>=c.period||c.notBefore<0)throw new Error('Invalid window');}else throw new Error('Unknown condition');}
 if(t.mode.kind==='Gate'&&!t.condition)throw new Error('Gate needs a condition');
 if(!t.progress||!Number.isFinite(t.progress.scale)||t.progress.scale<0)throw new Error('Invalid target progress');
}
export function configureLocationIndustry(w:World,loc:string,preset='mars-industry'){
 const source=constructionPrefills[preset];if(!source||!w.inventories[loc])throw new Error('Unknown location/template');
 const t=makeTarget(w,source.name,Object.fromEntries(source.rows.map(r=>[r.item,r.perScale])),{kind:'Grow'});
 t.minimum=Object.fromEntries(source.rows.filter(r=>r.minimum).map(r=>[r.item,r.minimum!]));
 if(loc==='mars'){for(const [id,row] of Object.entries(marsIndustryStock)){t.composition[id]=row.perScale;if(row.minimum)t.minimum[id]=row.minimum;}w.gasPolicies??={};w.gasPolicies[loc]??={};for(const id of ['co2','hydrogen-gas','oxygen-gas'])w.gasPolicies[loc][id]=marsIndustryStock[id].minimum??0;}
 const executor:ConstructionPolicy={enabled:true,preset,rows:source.rows.map(r=>({...r})),next:w.time,scale:.1,blockers:{},started:0,imports:true,growth:1.25};
 w.locationPlans??={};w.locationPlans[loc]={targets:[...(w.locationPlans[loc]?.targets.filter(t=>t.mode.kind!=='Grow')??[]),t],executor};
 delete w.locationItems[`${loc}|robot`]?.construction;
 return t.id;
}
export function configureHumanTarget(w:World,loc:string,population:number,permanent=false){
 if(!Number.isSafeInteger(population)||population<=0)throw new Error('Choose a positive whole population');
 const plan=w.locationPlans?.[loc];if(!plan)throw new Error('Configure location industry first');
 const p=humanProgram(loc,{'person-true-believer':population},undefined,permanent?true:'biological');
 const buffer:Ledger={...p.buffer};
 // A closed nutrient cycle still needs circulating stock. Net-zero sulfur
 // must remain a target even when surplus N/P satisfies recovery coproducts.
 // Two operating days cover a daily recovery batch plus usable working stock.
 for(const [id,r] of Object.entries(p.processes))if(r.outputs.food)for(const [input,q] of Object.entries(r.inputs))if(p.processes['recover-biological-waste']?.outputs[input])buffer[input]=Math.max(buffer[input]??0,q*p.rates[id]*2);
 const quantities:Ledger={...p.installation};for(const [id,q] of Object.entries(buffer))quantities[id]=(quantities[id]??0)+q;
 // Explicit commissioning stock, not a recursive production request. Keep a
 // small replenishable buffer of each stored design alongside installed demand.
 // These buffers are construction aids, not part of the admission certificate.
 for(const [id,q] of Object.entries(p.installation)){
  const stored=items[id]?.offlineId;if(!stored)continue;
  quantities[stored]=Math.max(quantities[stored]??0,items[stored].discrete?Math.max(1,Math.ceil(q*.01)):q*.01);
 }
 const t=makeTarget(w,permanent?'Permanent human support':'Human preparation',Object.fromEntries(Object.entries(quantities).map(([id,q])=>[id,q/population])),{kind:'Maintain',scale:population});
 t.support={population,permanent,rates:{...p.rates},buffer};
 // Editing a template preserves identity so existing policy links remain valid.
 const previous=plan.targets.find(t=>t.support);if(previous){t.id=previous.id;t.enabled=previous.enabled;t.nextTargetId=previous.nextTargetId;t.reservations=previous.reservations;t.reservationOrder=previous.reservationOrder;t.workflow=previous.workflow;t.condition=previous.condition;}
 // Updating preparation replaces its previous request, not an additive private colony.
 plan.targets=[t,...plan.targets.filter(t=>!t.support)];plan.executor.next=w.time;
 // Preparation must run its production recipes before residents arrive. Waiting
 // for activateSupport() made a food target impossible to bootstrap on a site
 // whose bioreactor had no default selected recipe.
 for(const [id,r] of Object.entries(p.processes))if(p.rates[id]>0&&r.actorItem){const actor=locationItem(w,loc,r.actorItem);actor.autoEnabled=true;const row=actor.processes.find(row=>row.recipe===id);if(row)row.enabled=true;else actor.processes.push({recipe:id,enabled:true});actor.next=w.time;}
 return t.id;
}
export function maintainedFloors(w:World,loc:string,priority=Infinity):Ledger{
 const floors:Ledger={};for(const t of (w.locationPlans?.[loc]?.targets??[]).slice(0,Math.max(0,priority)))if(t.enabled&&t.mode.kind==='Maintain')for(const [id,q] of Object.entries(targetAmounts(t)))if(items[id]?.kind!=='equipment'&&id!=='biomatter')floors[id]=(floors[id]??0)+q;
 return floors;
}
export function targetSupport(w:World,loc:string){return w.locationPlans?.[loc]?.targets.find(t=>t.enabled&&t.support);}
export function recordTargetOutput(w:World,loc:string,targetId:string|undefined,outputs:Ledger){
 if(!targetId)return;const t=w.locationPlans?.[loc]?.targets.find(t=>t.id===targetId);if(!t||t.mode.kind!=='Once'||t.progress.completedAt!==undefined)return;
 for(const id of Object.keys(t.composition))t.progress.completed[id]=(t.progress.completed[id]??0)+contents(outputs,id)+(isFluid(id)?outputs[id]??0:0);
 if(Object.entries(targetAmounts(t)).every(([id,q])=>(t.progress.completed[id]??0)+1e-8>=q))completeTarget(w,t);
}

export interface RecipeTarget {target:Target;priority:number;outputs:Ledger;priorityOutputs:Ledger;reduction?:{score:number;count:number}}
/** Match an ordinary process to the first location objective it can advance. */
export function recipeTarget(w:World,loc:string,recipe:{id:string;outputs:Ledger;inputs?:Ledger},view={quantity:(id:string)=>targetQuantity(w,loc,id),projected:(id:string)=>projectedQuantity(w,loc,id)},amounts=targetAmounts):RecipeTarget|undefined{
 const targets=w.locationPlans?.[loc]?.targets??[],cumulative:Ledger={};
 for(const [priority,t] of [...targets.entries()].sort((a,b)=>Number(b[1].mode.kind==='Reduce')-Number(a[1].mode.kind==='Reduce'))){
  if(!t.enabled||t.progress.completedAt!==undefined||['Reserve','Gate'].includes(t.mode.kind))continue;
  const all=amounts(t),outputs:Ledger={};
  if(t.mode.kind==='Reduce'){
   let score=0,count=0;
   for(const [id,cap] of Object.entries(all)){
    // Named material inputs only. Element substitution is not an instruction
    // to consume this particular Item, and net-zero loops cannot clear it.
    const net=(recipe.inputs?.[id]??0)-(recipe.outputs[id]??0);if(net<=0)continue;
    const have=view.quantity(id),excess=Math.max(0,have-cap);
    if(excess>1e-8){score=Math.max(score,excess/Math.max(have,cap,1));count=Math.max(count,excess/net);}
   }
   if(count>0)return {target:t,priority:-1,outputs:{},priorityOutputs:{},reduction:{score,count}};
   continue;
  }
  for(const id of Object.keys(recipe.outputs))if(all[id]!==undefined)cumulative[id]=(cumulative[id]??0)+all[id];
  for(const id of Object.keys(recipe.outputs))if(all[id]!==undefined)outputs[id]=t.mode.kind==='Once'?Math.max(0,view.quantity(id)-automaticClaimQuantity(w,loc,id))+Math.max(0,all[id]-(t.progress.completed[id]??0)):cumulative[id];
  const deficient=targets.length===1||Object.entries(outputs).some(([id,q])=>q>view.projected(id)+1e-8);
  // With one target retain the existing admission path. With ordered targets,
  // satisfied outputs must not mask a lower-priority request for the same Item.
  if(Object.keys(outputs).length&&(targets.length===1||deficient)||t.support?.rates[recipe.id]!==undefined&&!Object.keys(outputs).length){
   // Priority chooses whose shortage we serve first, not a tiny throughput cap.
   // One shared material stream can replenish its reserve and industrial stock
   // in the same batch. Finite orders retain their own completion accounting.
   const priorityOutputs={...outputs};
   if(targets.length>1&&t.mode.kind!=='Once')for(const id of Object.keys(outputs))outputs[id]=Math.max(outputs[id],targets.filter(next=>next.enabled&&next.mode.kind!=='Once'&&next.mode.kind!=='Reserve'&&next.mode.kind!=='Reduce'&&next.progress.completedAt===undefined).reduce((sum,next)=>sum+(amounts(next)[id]??0),0));
   return {target:t,priority,outputs,priorityOutputs};
  }
 }
 return undefined;
}

export function maintainedInventory(w:World,loc:string){const stock:Ledger={};for(const t of w.locationPlans?.[loc]?.targets??[])if(t.enabled&&t.mode.kind==='Maintain')for(const [id,q] of Object.entries(targetAmounts(t)))stock[id]=(stock[id]??0)+q;return stock;}

/** Link existing configured stages. A successor is dormant until handoff. */
export function linkTargets(w:World,fromId:string,toId:string){
 const rows=allTargets(w),from=rows.find(r=>r.target.id===fromId),to=rows.find(r=>r.target.id===toId);
 if(!from||!to||fromId===toId)throw new Error('Choose two existing distinct targets');
 if(!['Once','Reserve'].includes(from.target.mode.kind)||from.target.progress.completedAt!==undefined)throw new Error('Only unfinished Once or Reserve stages can link');
 if(to.target.progress.completedAt!==undefined||Object.values(to.target.progress.completed).some(q=>q>0)||(to.schedule&&w.flights.some(f=>f.scheduleId===to.schedule!.id))||w.batches.some(b=>b.targetId===toId&&b.status!=='cancelled'))throw new Error('Successor must not already have started');
 if(rows.some(r=>r.target.id!==fromId&&r.target.nextTargetId===toId))throw new Error('A target has only one predecessor');
 for(let t:Target|undefined=to.target;t;t=rows.find(r=>r.target.id===t!.nextTargetId)?.target)if(t.id===fromId)throw new Error('Target chains cannot cycle');
 const previous=from.target.nextTargetId;from.target.nextTargetId=toId;try{validateTargetLinks(w);}catch(e){from.target.nextTargetId=previous;throw e;}to.target.enabled=false;if(to.schedule)to.schedule.enabled=false;
}
export function completeTarget(w:World,t:Target){
 if(t.progress.completedAt!==undefined)return;
 const next=allTargets(w).find(r=>r.target.id===t.nextTargetId);
 let claims=t.reservations;
 if(t.mode.kind==='Reserve'){
  const row=allTargets(w).find(r=>r.target.id===t.id)!;
  const requested=targetAmounts(t);for(const [id,q] of Object.entries(claims?.[row.location]??{}))requested[id]=Math.max(requested[id]??0,q);
  const held=withTargetAccess(w,t.id,()=>allocateReservation(available(w,row.location),requested));
  const amounts:Ledger={};for(const [id,q] of Object.entries(held)){const tank=tankInfo(id);const key=tank?.fill?tank.material:id;amounts[key]=(amounts[key]??0)+(tank?.fill?q*tank.fill:q);}
  claims={...claims,[row.location]:amounts};
 }
 t.progress.completedAt=w.time;t.enabled=false;delete t.reservations;
 if(next){next.target.enabled=!next.target.workflow;next.target.reservations=claims;if(claims)next.target.reservationOrder=t.reservationOrder;if(next.schedule){next.schedule.enabled=next.target.enabled;next.schedule.next=w.time;}const plan=w.locationPlans?.[next.location];if(plan)plan.executor.next=w.time;}
}
export function conditionMet(w:World,c:TargetCondition){
 if(c.kind==='Inventory')return Object.entries(c.amounts).every(([id,q])=>targetQuantity(w,c.location,id)+1e-8>=q);
 if(w.time<c.notBefore)return false;
 const phase=((w.time-c.offset)%c.period+c.period)%c.period;return phase<=c.after||phase>=c.period-c.before;
}
export function advanceTargetPolicies(w:World){
 const rows=allTargets(w),byId=new Map(rows.map(r=>[r.target.id,r]));
 // Fixed point makes fan-in/fan-out independent of insertion order, without
 // invoking any production or transport action from workflow evaluation.
 for(let pass=0;pass<=rows.length;pass++){let changed=false;
  for(const {target:t,location,schedule} of rows){
   if(t.progress.completedAt!==undefined)continue;
   if(t.workflow&&t.workflow.dependsOn.some(id=>byId.get(id)?.target.progress.completedAt===undefined)){t.enabled=false;if(schedule)schedule.enabled=false;continue;}
   if(t.workflow&&t.workflow.activatedAt===undefined&&t.workflow.dependsOn.every(id=>byId.get(id)?.target.progress.completedAt!==undefined)){
    t.workflow.activatedAt=w.time;t.enabled=true;if(schedule){schedule.enabled=true;schedule.next=w.time;}if(w.locationPlans?.[location])w.locationPlans[location].executor.next=w.time;changed=true;
   }
   if(t.enabled&&((t.mode.kind==='Reserve'&&t.mode.releaseAt<=w.time)||(t.condition&&conditionMet(w,t.condition)))){completeTarget(w,t);if(schedule)schedule.enabled=false;changed=true;}
  }if(!changed)break;
 }
}
export function setTargetDependencies(w:World,id:string,dependsOn:string[]){
 const rows=allTargets(w),row=rows.find(r=>r.target.id===id);if(!row)throw new Error('Unknown target');
 if(row.target.progress.completedAt!==undefined||w.batches.some(b=>b.targetId===id&&b.status==='running')||(row.schedule&&w.flights.some(f=>f.scheduleId===row.schedule!.id)))throw new Error('Cannot rewire completed or in-flight work');
 if(!Array.isArray(dependsOn)||!dependsOn.every(id=>typeof id==='string'))throw new Error('Dependencies must be target IDs');
 const old=row.target.workflow;row.target.workflow={dependsOn:[...new Set(dependsOn)]};
 try{validateTargetLinks(w);}catch(e){row.target.workflow=old;throw e;}
 // Editing a graph must not execute half-built branches. Conditions are
 // evaluated by the event loop after the complete configuration is committed.
 const ready=row.target.workflow!.dependsOn.every(parent=>rows.find(r=>r.target.id===parent)?.target.progress.completedAt!==undefined);
 row.target.enabled=ready;if(ready)row.target.workflow!.activatedAt=w.time;
 if(row.schedule){row.schedule.enabled=ready;if(ready)row.schedule.next=w.time;}
}
export function createGate(w:World,location:string,name:string,condition:TargetCondition){
 if(!w.inventories[location])throw new Error('Unknown location');
 const t=makeTarget(w,name,{}, {kind:'Gate',scale:1},condition);
 w.locationPlans??={};w.locationPlans[location]??={targets:[],executor:{enabled:false,preset:'custom',rows:[],next:w.time,scale:1,blockers:{},started:0,imports:false,growth:1.25}};
 w.locationPlans[location].targets.push(t);return t.id;
}
export function cancelTarget(w:World,id:string){const row=allTargets(w).find(r=>r.target.id===id);if(!row)throw new Error('Unknown target');row.target.enabled=false;if(w.automaticReservations)w.automaticReservations=w.automaticReservations.filter(a=>a.ownerTargetId!==id);if(row.target.workflow)row.target.workflow.activatedAt??=w.time;delete row.target.reservations;if(row.schedule)row.schedule.enabled=false;}
export function validateTargetLinks(w:World){
 const rows=allTargets(w),ids=new Set<string>(),incoming=new Set<string>();
 const byId=new Map(rows.map(r=>[r.target.id,r.target]));
 const edges=new Map(rows.map(r=>[r.target.id,[...(r.target.workflow?.dependsOn??[]),...rows.filter(p=>p.target.nextTargetId===r.target.id).map(p=>p.target.id)]]));
 const done=new Set<string>(),path=new Set<string>();
 const visit=(id:string)=>{if(path.has(id))throw new Error('Workflow cycle');if(done.has(id))return;if(!byId.has(id))throw new Error('Missing dependency');path.add(id);for(const parent of edges.get(id)??[])visit(parent);path.delete(id);done.add(id);};
 for(const {target:t} of rows){visit(t.id);if(t.condition?.kind==='Inventory'&&!w.inventories[t.condition.location])throw new Error('Unknown threshold location');}

 for(const {target:t,schedule} of rows){if(ids.has(t.id))throw new Error('Duplicate target');ids.add(t.id);if(schedule&&['Reserve','Reduce','Gate'].includes(t.mode.kind))throw new Error('Reserve and Reduce belong to a location');
  for(const [loc,amounts] of Object.entries(t.reservations??{})){if(!w.inventories[loc])throw new Error('Unknown reservation location');for(const [id,q] of Object.entries(amounts))if(!items[id]||!Number.isFinite(q)||q<0)throw new Error('Invalid inherited reservation');}
 }
 for(const policy of w.supplyPolicies??[])if(policy.targetId&&!ids.has(policy.targetId))throw new Error('Missing supply workflow target');
 for(const {target:t} of rows){const seen=new Set<string>();for(let cursor:Target|undefined=t;cursor;cursor=rows.find(r=>r.target.id===cursor!.nextTargetId)?.target){if(seen.has(cursor.id))throw new Error('Target cycle');seen.add(cursor.id);if(cursor.nextTargetId&&!ids.has(cursor.nextTargetId))throw new Error('Missing successor');}if(t.nextTargetId){if(incoming.has(t.nextTargetId))throw new Error('Multiple predecessors');incoming.add(t.nextTargetId);}}
}

export function createReserve(w:World,location:string,name:string,composition:Ledger,releaseAt:number){
 if(!w.inventories[location]||releaseAt<w.time)throw new Error('Choose a location and a present/future release time');
 const t=makeTarget(w,name,composition,{kind:'Reserve',scale:1,releaseAt});
 w.locationPlans??={};w.locationPlans[location]??={targets:[],executor:{enabled:false,preset:'custom',rows:[],next:w.time,scale:1,blockers:{},started:0,imports:false,growth:1.25}};
 w.locationPlans[location].targets.push(t);return t.id;
}

/** Retained stock for output containment/venting; unlike Maintain floors this
 * does not prohibit spending a Grow buffer as an ordinary process input. */
export function targetStock(w:World,loc:string):Ledger{
 const amounts:Ledger={};for(const t of w.locationPlans?.[loc]?.targets??[])if(t.enabled&&t.progress.completedAt===undefined&&['Grow','Maintain'].includes(t.mode.kind))for(const [id,q] of Object.entries(targetAmounts(t)))amounts[id]=(amounts[id]??0)+q;return amounts;
}

/** Ordered input-clearing policy. It admits ordinary batches; active work is
 * neither cancelled nor paused, and cancellation never disables this Target. */
export function createReduce(w:World,location:string,name:string,composition:Ledger){
 const plan=w.locationPlans?.[location];if(!plan)throw new Error('Configure location targets first');
 const t=makeTarget(w,name,composition,{kind:'Reduce',scale:1});
 plan.targets.unshift(t);plan.executor.next=w.time;return t.id;
}
