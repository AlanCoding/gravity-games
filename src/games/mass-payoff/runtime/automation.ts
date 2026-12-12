import {directInputs,findAutomaticReservation,reserveFailedWholeOutput,reconcileAutomaticReservations,removeAutomaticReservation,inputShare,fundAutomaticReservation,type InputRequest} from './automatic-reservations';
import {constructionProcess,targetProcess,startTargetConstruction} from './target-production';
import {targetAccessScope} from './target-reservations';
import {targetSupport,maintainedFloors,targetAmounts,recipeTarget,recordTargetOutput} from './targets';
import {finiteExportStock} from './route-targets';
import {processDemand,processTargets,inventoryProjection} from './inventory-targets';
import {firstAdmissionAllowance} from './settlement-policy';
import {captureGas} from './industry';
import {queuedInputFloors} from './queued-inputs';
import {releaseGas} from './gas-release';
import {normalizePools,robotCount} from './pools';
import {recipeEnvironmentBlocker} from '../data/environment';
import {items,recipes,locations,type Recipe,constructionRobot} from '../data/catalog';
import {maintenanceKgPerDay,repairCapacityKgPerDay} from './online-catalog';
import {recordDeath} from './survival';
import {type World,type LocationItem,DAY,available,nextId,checkPopulationChange} from './state';
import {type Ledger,add,sufficient} from './exact';
import {outputReserves,assertSharedContainment,planMaterialTransaction,contents} from './materials';
import {functionBudget,running,startProduction,constructionRate} from './production';
import {operatingProgram,obligations,populationSize,residentTypes} from './human-capacity';
export const STEP=3600;
export const productionStep=(w:World)=>w.productionStep??STEP;
export function setProductionCadence(w:World,seconds:number){
 if(!Number.isInteger(seconds)||seconds<3600||seconds>DAY||DAY%seconds)throw new Error('Production cadence must divide a day, from one hour to one day');
 w.productionStep=seconds;
 for(const s of Object.values(w.humanSupport)){s.step=seconds;s.next=Math.max(w.time,s.next);}
}
export const locationItemKey=(loc:string,id:string)=>`${loc}|${id}`;
export function locationItem(w:World,loc:string,id:string):LocationItem{
 w.locationItems??={};return w.locationItems[locationItemKey(loc,id)]??={autoEnabled:true,processes:(items[id]?.defaultProcesses??(items[id]?.supportRecipe?[items[id].supportRecipe!]:[])).map(recipe=>({recipe,enabled:true})),blockers:{},next:Math.floor(w.time/productionStep(w))*productionStep(w)};
}
export function resetProcesses(w:World,loc:string,id:string){const s=locationItem(w,loc,id);s.processes=(items[id]?.defaultProcesses??(items[id]?.supportRecipe?[items[id].supportRecipe!]:[])).map(recipe=>({recipe,enabled:true}));s.blockers={};}
export function moveProcess(w:World,loc:string,id:string,recipe:string,delta:number){const rows=locationItem(w,loc,id).processes,i=rows.findIndex(r=>r.recipe===recipe),to=i+delta;if(i>=0&&to>=0&&to<rows.length)[rows[i],rows[to]]=[rows[to],rows[i]];}
export function enableSupportProcesses(w:World,loc:string){
 const p=operatingProgram(w,loc);
 // Surplus process gas has an explicit atmosphere/exhaust destination. Retain
 // startup and queued feed; solid tailings remain ordinary local inventory.
 const net:Ledger={},netAdd=(id:string,q:number)=>{net[id]=(net[id]??0)+q;};for(const [id,n] of Object.entries(p.rates)){const r=p.processes[id];if(!r.sourceAtmosphere)for(const [i,q] of Object.entries(r.inputs))netAdd(i,-q*n);for(const [el,q] of Object.entries(r.elementInputs)){const i=Object.values(items).find(i=>i.kind==='material-form'&&i.composition[el]===1&&Object.keys(i.composition).length===1);if(i)netAdd(i.id,-q*n);}for(const [i,q] of Object.entries(r.outputs))netAdd(i,q*n);}
 for(const [id,q] of Object.entries(net))if(q>1e-7&&(id.endsWith('-gas')||id==='co2')){w.gasPolicies??={};w.gasPolicies[loc]??={};w.gasPolicies[loc][id]=Math.max(w.gasPolicies[loc][id]??0,p.buffer[id]??0);}

 for(const id of Object.keys(p.rates)){const r=recipes.find(r=>r.id===id)!;if(!r?.actorItem)continue;const s=locationItem(w,loc,r.actorItem);if(!s.processes.some(row=>row.recipe===id))s.processes.push({recipe:id,enabled:true});}
}
function inputFor(r:Recipe,count:number,stock:Ledger,floors:Ledger){
 const input:Ledger=Object.fromEntries(Object.entries(r.inputs).map(([id,q])=>[id,q*count]));
 for(const [el,q] of Object.entries(r.elementInputs)){
  let left=q*count;for(const i of Object.values(items))if(i.kind==='material-form'&&i.composition[el]===1&&Object.keys(i.composition).length===1){const n=Math.min(left,Math.max(0,contents(stock,i.id)-(floors[i.id]??0)-(input[i.id]??0)));if(n){add(input,i.id,n);left-=n;}if(left<=1e-10)break;}
  if(left>1e-8)throw new Error(`Missing ${el}`);
 }return input;
}
let recipeIndex:{size:number;byId:Map<string,Recipe>;byActor:Map<string,Recipe[]>}|undefined;
function automaticRecipeIndex(){
 if(!recipeIndex||recipeIndex.size!==recipes.length){const byId=new Map(recipes.map(r=>[r.id,r])),byActor=new Map<string,Recipe[]>();for(const r of recipes)if(r.actorItem){const rows=byActor.get(r.actorItem)??[];rows.push(r);byActor.set(r.actorItem,rows);}recipeIndex={size:recipes.length,byId,byActor};}return recipeIndex;
}
/** All machines of a type admit one aggregate batch per recipe/tick. */
export function runAutomaticProduction(w:World){
 reconcileAutomaticReservations(w);
 runAutomaticProductionPass(w,true);
 reconcileAutomaticReservations(w);
 if(!w.gameOver)runAutomaticProductionPass(w,false);
 reconcileAutomaticReservations(w);
}
function runAutomaticProductionPass(w:World,essentialPass:boolean){
 const STEP=productionStep(w);
 const {byId,byActor}=automaticRecipeIndex();
 for(const loc of Object.keys(w.inventories)){
  if(locations.find(l=>l.id===loc)?.travelAllowed===false)continue;
  if(!Object.keys(w.inventories[loc]).some(id=>byActor.has(id)&&(w.locationItems[locationItemKey(loc,id)]?.next??w.time)<=w.time))continue;
  const people=obligations(w,loc),supportTarget=targetSupport(w,loc),program=supportTarget?{installation:targetAmounts(supportTarget),rates:supportTarget.support!.rates,processes:Object.fromEntries(recipes.filter(r=>supportTarget.support!.rates[r.id]!==undefined).map(r=>[r.id,r]))}:populationSize(people)?operatingProgram(w,loc,people):undefined;
  // Arrival capacity is reserved for incoming passengers, but only people
  // physically awake here consume a living batch at this location.
  const operatingRate=(r:Recipe)=>{const planned=program?.rates[r.id];if(planned!==undefined&&supportTarget){const service=r.emits.find(e=>e.function==='services');if(service)return Math.min(planned,residentTypes.reduce((n,id)=>n+(w.inventories[loc][id]??0),0)/(service.amount*DAY));}return planned!==undefined&&r.subjectItem&&items[r.subjectItem]?.populationGroup?Math.min(planned,w.inventories[loc][r.subjectItem]??0):planned;};
  const admission=firstAdmissionAllowance(w,loc);
  const committedFloors=queuedInputFloors(w,loc),queuedFloors={...committedFloors};for(const [id,q] of Object.entries(maintainedFloors(w,loc)))queuedFloors[id]=Math.max(queuedFloors[id]??0,q);for(const [id,q] of Object.entries(admission.materials))queuedFloors[id]=Math.max(queuedFloors[id]??0,q);
  const used:Record<string,number>={},serviceUsed:Record<string,number>={};
  const planned=!!w.locationPlans?.[loc];
  const projection=inventoryProjection(w,loc),amountCache=new Map<string,Ledger>();
  const amounts=(t:Parameters<typeof targetAmounts>[0])=>{if(!amountCache.has(t.id))amountCache.set(t.id,targetAmounts(t));return amountCache.get(t.id)!;};
  let revision=0;const demandCache=new Map<string,ReturnType<typeof processDemand>>();
  // Admissions change stock/projections, not the configured amounts or scale.
  const invalidate=()=>{projection.clear();demandCache.clear();objectiveCache.clear();revision++;};
  const objectiveCache=new Map<string,ReturnType<typeof recipeTarget>>();
  const objectiveFor=(r:Recipe)=>{if(!objectiveCache.has(r.id))objectiveCache.set(r.id,recipeTarget(w,loc,r,projection,amounts));return objectiveCache.get(r.id);};
  const essential=(r:Recipe)=>!!r.subjectItem||r.id==='maintain-infrastructure'||!!objectiveFor(r)?.reduction;
  const eligible=planned?recipes.filter(r=>targetProcess(r)&&r.actorItem):[];
  const rowsFor=(actor:string)=>{
   const configured=locationItem(w,loc,actor).processes;
   if(!planned)return configured;
   const rows=(byActor.get(actor)??[]).filter(r=>targetProcess(r)&&(objectiveFor(r)||r.subjectItem||r.id==='maintain-infrastructure')).map(r=>configured.find(p=>p.recipe===r.id)??{recipe:r.id,enabled:true});
   return rows;
  };
  const demand=(row:LocationItem['processes'][number],r:Recipe)=>{
   if(!planned)return processDemand(w,loc,row,r,projection.projected);
   if(demandCache.has(r.id))return demandCache.get(r.id)!;
   const objective=objectiveFor(r);
   const result=objective?.reduction??(objective&&Object.keys(objective.outputs).length?processDemand(w,loc,{recipe:r.id,enabled:true,targets:objective.outputs},r,projection.projected):{score:0,count:r.subjectItem||r.id==='maintain-infrastructure'?Infinity:0});
   demandCache.set(r.id,result);return result;
  };
  let actorIds=Object.keys(w.inventories[loc]).filter(id=>(items[id]?.defaultProcesses?.length??0)>0||w.locationItems?.[locationItemKey(loc,id)]);
  if(planned)for(const r of eligible)if((w.inventories[loc][r.actorItem!]??0)>0&&!actorIds.includes(r.actorItem!))actorIds.push(r.actorItem!);
  // People/biology consume material without exclusively occupying the subject.
  if(program)for(const id of Object.keys(program.rates)){const actor=program.processes[id].actorItem;if(actor&&!actorIds.includes(actor))actorIds.push(actor);}
  actorIds=actorIds.filter(id=>(w.locationItems[locationItemKey(loc,id)]?.next??w.time)<=w.time);
  // Essential support first, industrial replenishment next, propellant stockpiles last.
  // This is independent of inventory insertion order. Recipe order within an
  // actor remains player-configurable, with targeted output deficits breaking priority.
  const priorities=new Map<string,number>(),objectives=new Map<string,ReturnType<typeof recipeTarget>>();
  const objectivePriority=(r:Recipe)=>{if(r.id==='maintain-infrastructure')return -2;if(!objectives.has(r.id))objectives.set(r.id,objectiveFor(r));return objectives.get(r.id)?.priority??1e6;};
  const priority=(actor:string)=>{let value=priorities.get(actor);if(value===undefined){value=(byActor.get(actor)??[]).some(r=>r.subjectItem)?-3:actor==='online-repair-bot'?-2:w.locationPlans?.[loc]?Math.min(1e6,...(byActor.get(actor)??[]).map(r=>objectivePriority(r))):actor==='online-repair-bot'?-2:program&&Object.values(program.processes).some(r=>r.actorItem===actor)?-1:['make-methane-unit','liquefy-oxygen-unit'].includes(actor)?1:0;priorities.set(actor,value);}return value;};
  const deficits=new Map<string,number>();
  const deficit=(actor:string)=>{let score=deficits.get(actor);if(score===undefined){score=Math.max(0,...rowsFor(actor).filter(row=>row.enabled).map(row=>{const r=byId.get(row.recipe);return r?demand(row,r).score:0;}));deficits.set(actor,score);}return score;};
  // At equal Target priority/deficit, restore existing capital before building new.
  const repairActor=(id:string)=>rowsFor(id).some(row=>row.enabled&&row.recipe.startsWith('repair-'));
  actorIds.sort((a,b)=>priority(a)-priority(b)||deficit(b)-deficit(a)||Number(repairActor(b))-Number(repairActor(a))||a.localeCompare(b));
  const requests:InputRequest[]=[];
  if(planned&&!essentialPass){
   for(const actor of actorIds)if(locationItem(w,loc,actor).autoEnabled)for(const row of rowsFor(actor)){
    const r=byId.get(row.recipe)!;if(!row.enabled||essential(r)||r.sourceAtmosphere)continue;
    const objective=objectiveFor(r),count=demand(row,r).count;if(!objective||!(count>1e-8))continue;
    const reservation=findAutomaticReservation(w,loc,objective.target.id,r.id);
    if(reservation){requests.push({key:reservation.id,reservationId:reservation.id,bill:Object.fromEntries(Object.entries(reservation.requestedInputs).map(([id,q])=>[id,Math.max(0,q-contents(reservation.heldInputs,id))]))});continue;}
    const stock=available(w,loc),minimum=directInputs(r),whole=Object.keys({...r.inputs,...r.outputs}).some(id=>items[id]?.discrete);
    if(Object.entries(minimum).some(([id,q])=>contents(stock,id)<(whole?q:1e-10)))continue;
    let capacity=w.inventories[loc][actor]??0;
    // Robot-led recipes specify construction throughput, not one lane per robot.
    // Use the same kg/s budget as admission when requesting this tick's inputs.
    const construction=r.uses.reduce((sum,u)=>sum+(u.kind==='require-function'&&u.function==='construction'?u.amount:0),0);
    if(actor==='robot'&&construction>0){
     capacity=robotCount(stock)*constructionRobot.assemblyKgPerDay/86400/construction;
     for(const u of r.uses)if(u.kind==='use-item'&&u.item==='robot'&&u.quantity>0)capacity=Math.min(capacity,robotCount(stock)/u.quantity);
    }
    requests.push({key:r.id,bill:directInputs(r,Math.min(count,Math.max(1,capacity*STEP/r.durationSeconds)))});
   }
   // Finite persistent claims get one equal share, alongside this tick's direct work.
   for(const request of [...requests].filter(r=>r.reservationId)){
    const a=w.automaticReservations!.find(a=>a.id===request.reservationId)!;
    fundAutomaticReservation(w,a,inputShare(w,loc,requests,request.key));requests.splice(requests.indexOf(request),1);invalidate();
   }
  }
  for(const actor of actorIds){
   const settings=locationItem(w,loc,actor);if(settings.next>w.time)continue;if(!essentialPass)settings.next=Math.floor(w.time/STEP+1)*STEP;if(!settings.autoEnabled)continue;
   let waitingForPriority=false;
   const remaining=rowsFor(actor).filter(row=>essential(byId.get(row.recipe)!)===essentialPass);let orderedRevision=-1;
   while(remaining.length){
    // Targeted work competes by current shortfall; equal scores retain the
    // configured order (including repair-before-scrap defaults).
    const score=(row:typeof remaining[number])=>{const r=byId.get(row.recipe);return r?demand(row,r).score:0;};
    const configuredOrder=(id:string)=>{const i=settings.processes.findIndex(row=>row.recipe===id);return i<0?1e6:i;};
    if(orderedRevision!==revision){remaining.sort((a,b)=>{const ar=byId.get(a.recipe)!,br=byId.get(b.recipe)!;return (planned?objectivePriority(ar)-objectivePriority(br):0)||score(b)-score(a)||configuredOrder(a.recipe)-configuredOrder(b.recipe);});orderedRevision=revision;}
    const row=remaining.shift()!;if(waitingForPriority){settings.blockers[row.recipe]='Yielding capacity to a higher-priority process';continue;}if(!row.enabled)continue;const r=byId.get(row.recipe);if(!r||r.actorItem!==actor)continue;if(r.subjectItem&&!(w.inventories[loc][r.subjectItem]??0))continue;if(r.subjectItem&&items[r.subjectItem]?.populationGroup&&loc==='earth'&&w.cash!==null&&program?.rates[r.id]===undefined)continue;if(!Object.keys(r.inputs).length&&!Object.keys(r.elementInputs).length)continue;
    const owner=objectiveFor(r)?.target;
    const auto=owner?findAutomaticReservation(w,loc,owner.id,r.id):undefined;
    const previousAccess=w.productionAccess;
    const limits=planned&&!essentialPass?(auto?Object.fromEntries(Object.keys(auto.requestedInputs).map(id=>[id,contents(auto.heldInputs,id)])):inputShare(w,loc,requests,r.id)):undefined;
    w.productionAccess={location:loc,recipeId:r.id,essential:essentialPass,limits};
    const closeAccess=targetAccessScope(w,owner?.id),batchCountBefore=w.batches.length;
    try{
     const objective=objectiveFor(r);
     if(!objective&&w.locationPlans?.[loc]?.targets.some(t=>t.mode.kind==='Once'&&Object.keys(r.outputs).some(id=>t.composition[id]!==undefined)))continue;
     const supportOutputs=objective&&Object.keys(objective.outputs).length?objective.outputs:supportTarget&&program?.rates[r.id]!==undefined&&!r.subjectItem&&!/recover|maintain|provide|operate/.test(r.id)?Object.fromEntries(Object.entries(targetAmounts(supportTarget)).filter(([id])=>r.outputs[id])):undefined;
     const goals=supportOutputs?{...supportOutputs}:undefined;
     // Human preparation adds priority and demand; it must not erase existing
     // construction-feed or refueling requests, including fixed coproducts.
     if(!planned&&goals&&supportTarget&&objective?.target.mode.kind!=='Once')for(const [id,q] of Object.entries(processTargets(row)))goals[id]=Math.max(goals[id]??0,q);
     const requested=planned?demand(row,r).count:processDemand(w,loc,goals&&Object.keys(goals).length?{...row,targets:goals}:row,r).count,required=operatingRate(r);
     const targetCount=Number.isFinite(requested)?Math.max(requested,r.subjectItem?(required??0)*STEP/86400:0):requested;
     if(targetCount<1e-8){delete settings.blockers[r.id];continue;}
     const environment=recipeEnvironmentBlocker(r,locations.find(l=>l.id===loc)!,items);if(environment)throw new Error(environment);
     if(r.sourceAtmosphere){
      if(!['earth','mars','mars-orbit','scoop-orbit'].includes(loc))throw new Error('No accessible atmosphere at this location');
      const captureBudget=functionBudget(w,loc);
      const lanes=Math.max(0,Math.floor(Math.min(available(w,loc)[actor]??0,(captureBudget['electric-power']??0)/2e6,(captureBudget['heat-rejection']??0)/2e6)));if(!lanes)throw new Error('No free capture equipment');
      const id=Object.keys(r.outputs)[0],rate=program?.rates[r.id];
      const kg=Math.min(targetCount*r.outputs[id],1000*lanes*STEP/r.durationSeconds,rate===undefined||Number.isFinite(requested)?Infinity:rate*1000*STEP/86400);
      if(kg<=0)continue;
      const usedLanes=Math.min(lanes,Math.max(1,Math.ceil(kg*r.durationSeconds/(1000*STEP)-1e-10)));
      const batchId=captureGas(w,loc,id,kg,usedLanes),batch=w.batches.find(b=>b.id===batchId)!;
      batch.targetId=objective?.target.id;batch.automatic=true;batch.support=rate!==undefined;invalidate();delete settings.blockers[r.id];continue;
     }
     if(Object.entries(r.inputs).some(([id,q])=>q>0&&contents(w.inventories[loc],id)<=0))throw new Error('Waiting for local inputs');
     const floors=essentialPass?{}:objective?maintainedFloors(w,loc,objective.priority):program?.rates[r.id]!==undefined?{}:queuedFloors;if(objective&&!objective.target.support&&!objective.reduction)for(const [id,q] of Object.entries(committedFloors))floors[id]=Math.max(floors[id]??0,q);
     // Living/support work takes precedence. Discretionary processing must not
     // consume a finite route's cargo before that route gets a departure window.
     if(!essentialPass&&program?.rates[r.id]===undefined&&!objective?.reduction){const local=maintainedFloors(w,loc);for(const [id,q] of Object.entries(finiteExportStock(w,loc)))floors[id]=Math.max(floors[id]??0,(local[id]??0)+q);}
     if(w.productionAccess?.limits)for(const [id,q] of Object.entries(floors))if(w.productionAccess.limits[id]!==undefined)w.productionAccess.limits[id]+=q;
     const free=available(w,loc),usable=(id:string)=>Math.max(0,contents(free,id)-(floors[id]??0)),pipelineKey=`${loc}|${actor}|${r.id}`;
     const inputFloors={...floors};
     // A site reserve includes stock outside this recipe's fair-share allowance.
     // Charge only the portion inside its share; otherwise even a tiny recipe
     // incorrectly needs the entire site's reserve in its own allocation.
     const siteFree=objective?.target.mode.kind==='Maintain'?available({...w,productionAccess:undefined},loc):free;
     const shareReserve=(id:string,q:number)=>Math.max(0,q-Math.max(0,contents(siteFree,id)-contents(free,id)));
     const reserveLimit=(count:number)=>{
      if(!objective||objective.target.mode.kind!=='Maintain'||r.subjectItem)return count;
      const priorityDemand=Object.keys(objective.priorityOutputs).length?processDemand(w,loc,{recipe:r.id,enabled:true,targets:objective.priorityOutputs},r).count:0;
      const essential=Math.max(priorityDemand,(operatingRate(r)??0)*STEP/86400),reserves=targetAmounts(objective.target);
      for(const [id,q] of Object.entries(r.inputs))if(q>0)count=Math.min(count,essential+Math.max(0,usable(id)-shareReserve(id,reserves[id]??0))/q);
      for(const [el,q] of Object.entries(r.elementInputs))if(q>0){const forms=Object.values(items).filter(i=>i.kind==='material-form'&&i.composition[el]===1&&Object.keys(i.composition).length===1);let have=0,keep=0;for(const i of forms){have+=usable(i.id);const reserve=shareReserve(i.id,reserves[i.id]??0);keep+=Math.min(usable(i.id),reserve);inputFloors[i.id]=Math.max(floors[i.id]??0,reserve-essential*q);}count=Math.min(count,essential+Math.max(0,have-keep)/q);}
      return count;
     };
     if(planned&&constructionProcess(r)){
      if(!w.locationPlans![loc].executor.enabled||!objective)continue;
      startTargetConstruction(w,loc,r,targetCount,floors,objective.target.id);
      w.locationPlans![loc].executor.started++;invalidate();delete settings.blockers[r.id];continue;
     }
     // Whole-item recipes occupy their crew through a finite completion event.
     // A single one-day machine must not round to zero at every hourly admission.
     if(Object.keys({...r.inputs,...r.outputs}).some(id=>items[id]?.discrete)){
      let count=Math.min(Math.max(0,(free[actor]??0)),targetCount);
      for(const u of r.uses)if(u.kind==='use-item')count=Math.min(count,(free[u.item]??0)/u.quantity);
      for(const [id,q] of Object.entries(r.inputs))if(q>0)count=Math.min(count,usable(id)/q);
      for(const [el,q] of Object.entries(r.elementInputs)){const have=Object.values(items).filter(i=>i.kind==='material-form'&&Object.keys(i.composition).length===1&&i.composition[el]===1).reduce((n,i)=>n+usable(i.id),0);count=Math.min(count,have/q);}
      count=Math.floor(reserveLimit(count)+1e-10);if(count<1)throw new Error('Waiting for a whole batch and a free actor');
      const id=startProduction(w,loc,r.id,count,false,undefined,{automatic:true,support:program?.rates[r.id]!==undefined});w.batches.find(b=>b.id===id)!.targetId=objective?.target.id;invalidate();delete settings.blockers[r.id];continue;
     }
     const own=w.batches.find(b=>running(b)&&b.pipelineKey===pipelineKey)?.pipelineReserved??{};
     const rate=operatingRate(r),maintenance=r.id==='maintain-infrastructure';
     const actorPipelines=new Map<string,number>();for(const b of w.batches)if(running(b)&&b.location===loc&&b.actorItem===actor&&b.pipelineKey)actorPipelines.set(b.pipelineKey,Math.max(actorPipelines.get(b.pipelineKey)??0,b.pipelineReserved?.[actor]??0));
     const actorHeld=[...actorPipelines.values()].reduce((a,b)=>a+b,0);
     // Only this recipe may reuse its delayed pipeline's capacity. Other
     // recipes keep their claims even when they cannot admit another batch.
     const roundingSlack=Math.ceil(actorHeld-1e-10)-actorHeld;
     let capacity=Math.max(0,(free[actor]??0)+roundingSlack+(own[actor]??0)-(used[actor]??0));
     if(r.subjectItem)capacity=w.inventories[loc][r.subjectItem]??0;
     if(capacity<=0)throw new Error('No free online actor');
     const budget=functionBudget(w,loc);
     for(const [fn,q] of Object.entries(serviceUsed))budget[fn]=(budget[fn]??0)-q;
     const previousBatch=w.batches.find(b=>running(b)&&b.pipelineKey===pipelineKey);
     for(const [fn,q] of Object.entries(previousBatch?.functions??{}))budget[fn]=(budget[fn]??0)+q;
     budget.construction=(budget.construction??0)+(own['robot']??0)*constructionRobot.assemblyKgPerDay/86400;
     let amount=Math.min(targetCount,capacity*STEP/r.durationSeconds*constructionRate(r,budget,capacity));
     if(rate!==undefined&&!Number.isFinite(requested)&&(!maintenance||!supportTarget))amount=Math.min(amount,rate*STEP/86400);
     const upkeep=maintenance?Object.entries(w.inventories[loc]).reduce((n,[id,q])=>n+q*maintenanceKgPerDay(id),0):0;
     if(maintenance)amount=Math.min(amount,capacity*repairCapacityKgPerDay*STEP/86400,upkeep*STEP/86400);
     for(const [id,q] of Object.entries(r.inputs))if(q>0)amount=Math.min(amount,usable(id)/q);
     amount=reserveLimit(amount);
     for(const [el,q] of Object.entries(r.elementInputs))if(q>0){const have=Object.values(items).filter(i=>i.kind==='material-form'&&Object.keys(i.composition).length===1&&i.composition[el]===1).reduce((n,i)=>n+usable(i.id),0);amount=Math.min(amount,have/q);}
     // Bound aggregate throughput by services and auxiliary actors before
     // admitting inputs. Less available power means a smaller batch, not no work.
     const servicePerLane:Ledger={};
     for(const u of r.uses){
      if(u.kind==='require-function'&&!items[actor]?.baselineServices?.[u.function]&&!['habitat-volume','information','services','service-work','construction'].includes(u.function))servicePerLane[u.function]=(servicePerLane[u.function]??0)+u.amount;
      if(u.kind==='use-item'&&!r.subjectItem&&u.quantity>0)amount=Math.min(amount,Math.max(0,u.item===actor?capacity:(free[u.item]??0)+(own[u.item]??0))*STEP/(u.quantity*r.durationSeconds));
     }
     for(const [fn,q] of Object.entries(servicePerLane))if(q>0)amount=Math.min(amount,Math.max(0,budget[fn]??0)*STEP/(q*r.durationSeconds));
     const discrete=Object.entries({...r.inputs,...r.outputs}).filter(([id])=>items[id]?.discrete);
     if(discrete.length){amount=Math.floor(amount);for(const [,q] of discrete)if(!Number.isInteger(amount*q))amount=0;}
     if(amount<=1e-12)throw new Error('Waiting for local inputs');
     if(r.subjectItem&&rate!==undefined&&!sufficient(amount,rate*STEP/86400))throw new Error('Human/biological feed unavailable');
     const duration=amount*r.durationSeconds,concurrency=r.subjectItem?0:duration/STEP;
     const functions:Ledger={},pipelineReserved:Ledger={};
     for(const u of r.uses){if(u.kind==='use-item'&&!r.subjectItem){const n=u.quantity*concurrency;pipelineReserved[u.item]=n;if(!sufficient(u.item===actor?capacity:(free[u.item]??0)+(own[u.item]??0),pipelineReserved[u.item]))throw new Error(`Busy ${u.item}`);}else if(u.kind==='require-function'&&!items[actor]?.baselineServices?.[u.function])functions[u.function]=(functions[u.function]??0)+u.amount*(duration/STEP);}
     if(functions.construction){const workers=Math.ceil(functions.construction/(constructionRobot.assemblyKgPerDay/86400)-1e-10);if(!sufficient(robotCount(free)+(own['robot']??0),workers))throw new Error('Busy construction robots');pipelineReserved['robot']=workers;functions['electric-power']=(functions['electric-power']??0)+workers*constructionRobot.sitePowerW;}
     // Online service providers already pay baseline requirements at site scope.
     for(const [fn,q] of Object.entries(functions))if(!['habitat-volume','information','services','service-work','construction'].includes(fn)&&(budget[fn]??0)+1e-7<q)throw new Error(`Insufficient ${fn}`);
     const input=inputFor(r,amount,free,inputFloors),outputs=Object.fromEntries(Object.entries(r.outputs).map(([id,q])=>[id,q*amount]));
     // A short industrial batch occupies this admission interval; residence time
     // may extend beyond it. This also keeps its power unavailable to charging.
     const delay=r.subjectItem||r.emits.length?0:Math.max(STEP,r.processingDelaySeconds??r.durationSeconds);
     const tx=planMaterialTransaction(free,input,outputs,delay>0,outputReserves(w,loc));
     const batch={targetId:objective?.target.id,id:nextId(w,'batch'),status:'running' as const,actorItem:actor,location:loc,recipe:r.id,count:amount,inputs:tx.inputs,refundInputs:tx.refund,outputs:tx.outputs,reserved:{},functions,start:w.time,finish:w.time+delay,paused:false,support:!!program&&rate!==undefined,automatic:true,pipelineKey,pipelineReserved};
     if(delay){const stock={...w.inventories[loc]};for(const id of new Set([...Object.keys(free),...Object.keys(tx.remaining)]))add(stock,id,(tx.remaining[id]??0)-(free[id]??0));assertSharedContainment({...w,inventories:{...w.inventories,[loc]:stock},batches:[...w.batches,batch]},loc);}
     if(program&&rate===undefined){
      const stock={...w.inventories[loc]};for(const id of new Set([...Object.keys(free),...Object.keys(tx.remaining)]))add(stock,id,(tx.remaining[id]??0)-(free[id]??0));
      const draft={...w,inventories:{...w.inventories,[loc]:stock},batches:delay?[...w.batches,batch]:w.batches};checkPopulationChange(w,draft);
     }
     for(const id of new Set([...Object.keys(free),...Object.keys(tx.remaining)]))add(w.inventories[loc],id,(tx.remaining[id]??0)-(free[id]??0));
     if(delay){delete batch.functions.construction;w.batches.push(batch);}else {for(const [id,q] of Object.entries(tx.outputs))add(w.inventories[loc],id,q);recordTargetOutput(w,loc,objective?.target.id,tx.outputs);}
     for(const [id,q] of Object.entries(tx.vented))releaseGas(w,loc,id,q);
     normalizePools(w.inventories[loc]);
     if(maintenance&&upkeep>0){
      let parts=amount;const protectedCounts={...program?.installation};
      // Keep the required quantity healthy first; surplus online assets can age.
      // Prefer the maintained cohort, avoiding rotation that ages the entire fleet.
      const cohorts=w.wear.filter(c=>c.location===loc&&items[c.item]?.online).sort((a,b)=>b.due-a.due);
      const cover=(c:typeof cohorts[number],limit:number)=>{const cost=maintenanceKgPerDay(c.item)*STEP/86400;if(!cost)return 0;let n=Math.min(c.quantity,limit,parts/cost);if(items[c.item].discrete)n=Math.floor(n+1e-10);if(sufficient(n,c.quantity))n=c.quantity;if(n<=1e-10)return 0;parts=Math.max(0,parts-n*cost);if(n<c.quantity-1e-10){c.quantity-=n;w.wear.push({...c,quantity:n,due:c.due+STEP,maintenanceCredits:{...c.maintenanceCredits,[batch.id]:STEP}});}else{c.due+=STEP;c.maintenanceCredits={...c.maintenanceCredits,[batch.id]:STEP};}return n;};
      if(program)for(const c of cohorts){const n=cover(c,protectedCounts[c.item]??0);protectedCounts[c.item]=Math.max(0,(protectedCounts[c.item]??0)-n);}
      // Supplied upkeep beyond the support minimum protects the rest of the base.
      // A split leaves the uncovered remainder in the original cohort.
      for(const c of cohorts)if(c.maintenanceCredits?.[batch.id]===undefined)cover(c,c.quantity);
     }
     if(!delay)used[actor]=(used[actor]??0)+concurrency;if(!delay)for(const [fn,q] of Object.entries(functions))serviceUsed[fn]=(serviceUsed[fn]??0)+q;
     invalidate();delete settings.blockers[r.id];
    }catch(e){if(owner&&!essentialPass&&!recipeEnvironmentBlocker(r,locations.find(l=>l.id===loc)!,items))reserveFailedWholeOutput(w,loc,owner,r);settings.blockers[r.id]=(e as Error).message;if(!planned&&/No free online actor|No free capture equipment|Busy /.test((e as Error).message))waitingForPriority=true;if(program&&r.subjectItem&&items[r.subjectItem]?.populationGroup){recordDeath(w,loc,r.subjectItem,(e as Error).message);return;}}
    finally{closeAccess();if(previousAccess)w.productionAccess=previousAccess;else delete w.productionAccess;
     const index=requests.findIndex(request=>request.key===r.id);if(index>=0)requests.splice(index,1);
     if(auto&&w.batches.slice(batchCountBefore).some(b=>b.recipe===r.id&&b.targetId===owner?.id))removeAutomaticReservation(w,auto.id);
    }
   }
  }
 }
}
