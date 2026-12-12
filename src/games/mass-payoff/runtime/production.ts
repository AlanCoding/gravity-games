import {assertAreaRoom} from './site-area';
import {operatingProgram} from './human-capacity';
import {allocatePowerLinks} from './service-links';
import {recordTargetOutput} from './targets';
import {assertQueuedInputs} from './queued-inputs';
import {robotCount,robotEnergy,subtractRobotClaim,normalizePools} from './pools';
import {committedRobotEnergy,workingRobots,robotAllowance} from './robot-energy';
import {installOnlineCatalog,onlineId} from './online-catalog';
import { admitCompletedCrew } from './crew';
import { items, recipes, locations, constructionRobot, type Recipe } from '../data/catalog';
import { defaultElementForms } from '../data/forms';
import { canOperate, recipeEnvironmentBlocker } from '../data/environment';
import { Q, clone, exact, add, min, type Ledger, ceilDiv, close, sufficient } from './exact';
import { definition, runtimeRecipe, isFluid, tankInfo, baseId, isRobot } from './content';
import { type World, type Job, available, debit, nextId, detachWear, atomic, checkPopulationChange, settleMaintenanceCredit } from './state';
import { deposit, depositOutput,assertSharedContainment, quoteInputs, acquire, takeMaterials, contents, ledgerMass, planMaterialTransaction, type Quote } from './materials';
export interface ProductionOptions { sequential?:boolean; lanes?:number; robotLimit?:number; inputs?:Ledger; batchId?:string; support?:boolean; automatic?:boolean }
export function checkedInputs(r:Recipe,count:number,inputs:Ledger):Ledger {
  const remaining={...inputs};
  for(const [id,q] of Object.entries(r.inputs)){const needed=exact(q)*count;if(!sufficient(remaining[id]??0,needed))throw new Error('Construction input plan omits a recipe material');add(remaining,id,-needed);}
  const elements:Ledger={};
  for(const [id,q] of Object.entries(remaining)){const i=definition(id),els=Object.entries(i.composition);if(q<0||i.kind!=='material-form'||els.length!==1||els[0][1]!==1)throw new Error('Invalid pure-element substitution');add(elements,els[0][0],q);}
  for(const el of new Set([...Object.keys(elements),...Object.keys(r.elementInputs)]))if(!close(elements[el]??0,exact(r.elementInputs[el]??0)*count))throw new Error('Construction input plan changes the material equation');
  return {...inputs};
}
export interface ProductionPreview { inputs:Ledger; outputs:Ledger; refund?:Ledger; reserved:Ledger; functions:Record<string,number>; totalFunctions:Record<string,number>; duration:number; rate:number; quote:Quote }
/** Construction can trade throughput for time, never material or rated speed.
 * Whole working robots and their charging load are included in the rate search. */
export function constructionRate(r:Recipe,budget:Record<string,number>,count=1,batteryPowerW=0):number {
  const demand:Record<string,number>={};
  for(const u of r.uses)if(u.kind==='require-function')demand[u.function]=(demand[u.function]??0)+u.amount*count;
  if(!demand.construction||r.id.startsWith('test-'))return 1;
  const unit=constructionRobot.assemblyKgPerDay/86400;
  // No fractional rate can run without even one worker and its baseline power.
  if((budget.construction??0)+1e-9<unit||(budget['electric-power']??0)+batteryPowerW+1e-8<constructionRobot.sitePowerW)throw new Error('Needs a working construction robot and power for its charging');
  const feasible=(rate:number)=>{
    const robots=Math.ceil(demand.construction*rate/unit-1e-9);
    if(robots<1||robots*unit>(budget.construction??0)+1e-9)return false;
    if((demand['heat-rejection']??0)*rate>(budget['heat-rejection']??0)+1e-8)return false;
    const processW=(demand['electric-power']??0)*rate,grid=budget['electric-power']??0;
    if(processW>grid+1e-8||processW+robots*constructionRobot.sitePowerW>grid+batteryPowerW+1e-8)return false;
    return true;
  };
  if(feasible(1))return 1;
  let low=0,high=1;
  for(let i=0;i<60;i++){const mid=(low+high)/2;if(feasible(mid))low=mid;else high=mid;}
  if(low<=0)throw new Error('Needs a working construction robot and power for its charging');
  return low;
}
/** Saved functions are process demand; active equipment demand is derived so old
 * committed jobs also pay for their actual working robots without changing WIP. */
export function operatingFunctions(functions:Record<string,number>,reserved:Ledger){
  const result={...functions},robots=Number(reserved[onlineId('robot')]??0);
  if(robots){result['electric-power']=(result['electric-power']??0)+robots*constructionRobot.sitePowerW;}
  return result;
}
export function nativeFunctionBudget(w:World,loc:string) {
  const l=locations.find(l=>l.id===loc)!;const budget:Record<string,number>={};
  const free=available(w,loc);
  if(l.gravityMps2>=1)budget['gravity-area']=1e100;
  for(const [key,q] of Object.entries(free)){const item=definition(key);if(item.provides.length&&canOperate(item,l))for(const p of item.provides)budget[p.function]=(budget[p.function]??0)+Number(q)*p.amount*(p.scaling==='solar'?l.solarAvailability/l.solarDistanceAu**2:1);}
  const flowClaims=new Map<string,Record<string,number>>();
  for(const j of w.batches)if(j.location===loc&&running(j)){
    if(j.pipelineKey){const held=flowClaims.get(j.pipelineKey)??{};for(const [fn,q] of Object.entries(j.functions))held[fn]=Math.max(held[fn]??0,q);flowClaims.set(j.pipelineKey,held);continue;}
    for(const [f,q] of Object.entries(operatingFunctions(j.functions,j.reserved)))budget[f]=(budget[f]??0)-q;
    for(const [f,q] of Object.entries(j.emits??{}))budget[f]=(budget[f]??0)+q;
  }
  for(const held of flowClaims.values())for(const [fn,q] of Object.entries(held))budget[fn]=(budget[fn]??0)-q;
  for(const b of w.legacyBatches??[])if(b.location===loc)for(const [fn,q] of Object.entries(b.functions??{}))budget[fn]=(budget[fn]??0)-q;
  for(const [id,q] of Object.entries(w.inventories[loc]))for(const [fn,n] of Object.entries(items[id]?.baselineServices??{}))budget[fn]=(budget[fn]??0)-n*q;
  return budget;
}
/** Export only service capacity beyond the resident program, including between
 * living batches. A gap between two admissions is not spare life-support power. */
export function powerExportBudget(w:World,loc:string){
 const budget=nativeFunctionBudget(w,loc);
 if(!w.humanSupport[loc])return budget;
 const required=operatingProgram(w,loc).functions,claims=new Map<string,Record<string,number>>();
 for(const b of w.batches)if(b.location===loc&&b.support&&running(b)){
  const key=b.pipelineKey??b.id,claim=claims.get(key)??{};
  for(const [fn,q] of Object.entries(b.functions))claim[fn]=Math.max(claim[fn]??0,q);
  claims.set(key,claim);
 }
 for(const fn of ['electric-power','heat-rejection']){
  const active=[...claims.values()].reduce((n,c)=>n+(c[fn]??0),0);
  budget[fn]=(budget[fn]??0)-Math.max(0,(required[fn]??0)-active);
 }
 return budget;
}
export function gridFunctionBudget(w:World,loc:string){
 const budget=nativeFunctionBudget(w,loc);
 if(w.serviceLinks?.some(l=>l.enabled)){
  const deltas=allocatePowerLinks(w,l=>powerExportBudget(w,l)).deltas[loc]??{};
  for(const [key,q] of Object.entries(deltas))budget[key]=(budget[key]??0)+q;
 }
 if((budget['electric-power']??0)<-1e-6||(budget['heat-rejection']??0)<-1e-6)budget.intelligence=(budget.intelligence??0)-(available(w,loc)['online-gpu-cluster']??0)*1e6;
 return budget;
}
export function functionBudget(w:World,loc:string){
 const budget=gridFunctionBudget(w,loc),energy=robotEnergy(w.inventories[loc]);
 if(energy>1e-5&&(budget['electric-power']??0)<0)budget['electric-power']+=Math.min(-budget['electric-power'],workingRobots(w,loc)*constructionRobot.sitePowerW);
 return budget;
}
function requiredMaterials(r:Recipe,count:number,free:Ledger):Ledger {
  const inputs:Ledger={};for(const [id,q] of Object.entries(r.inputs))inputs[id]=exact(q)*count;
  const availableInputs={...free};
  for(const [id,q] of Object.entries(inputs))if(!isFluid(id))availableInputs[id]=(availableInputs[id]??0)>q?availableInputs[id]-q:0;
  for(const [el,kg] of Object.entries(r.elementInputs)) {
    let remaining=exact(kg)*count;
    const forms=Object.values(items).filter(i=>i.kind==='material-form'&&Object.keys(i.composition).length===1&&i.composition[el]===1).sort((a,b)=>a.id.localeCompare(b.id));
    for(const item of forms){const take=min(remaining,contents(availableInputs,item.id));if(take){add(inputs,item.id,take);remaining-=take;}if(!remaining)break;}
    if(remaining)add(inputs,defaultElementForms[el],remaining);
  }
  return inputs;
}
export function compileProduction(w:World,loc:string,recipeId:string,count=1,buy=false,options:ProductionOptions={}):ProductionPreview {
  installOnlineCatalog();
  if(!Number.isFinite(count)||count<=0)throw new Error('At least one batch is required');
  if(recipeId==='build-reservoir'&&!w.qualifications.includes('reservoir-pressure-test'))throw new Error('Requires the physical reservoir pressure qualification');
  const r=runtimeRecipe(recipeId),l=locations.find(l=>l.id===loc);if(!l||l.travelAllowed===false)throw new Error('No industrial operations at accounting locations');
  if(r.sourceAtmosphere)throw new Error('Use the atmospheric capture operation or its automatic process');
  for(const [id,q] of Object.entries({...r.inputs,...r.outputs}))if(items[id].discrete&&!Number.isSafeInteger(q*count))throw new Error('Whole Item inputs and outputs require whole quantities');
  if(Object.keys(r.inputs).some(id=>items[id].populationGroup||items[id].specialRule))throw new Error('Protected people/customer/legacy Items cannot be generic ingredients');
  const environmentBlocker=recipeEnvironmentBlocker(r,l,items);if(environmentBlocker)throw new Error(environmentBlocker);
  if(loc==='venus')throw new Error('Venus surface machinery is not qualified');
  const useCount=options.lanes??(options.sequential?1:count);
  if(useCount<=0||useCount>Math.max(1,count))throw new Error('Working lanes must be whole and between one and the batch count');
  const free=available(w,loc),reserved:Ledger={},functions:Record<string,number>={};
  const budget=functionBudget(w,loc),battery=robotAllowance(w,loc);
  for(const u of r.uses) {
    if(u.kind==='use-item'){
      const raw=exact(u.quantity)*useCount,q=items[u.item]?.discrete?Math.ceil(raw-1e-10):raw;add(reserved,u.item,q);
      if((u.item==='robot'?robotCount(free):free[u.item]??0)<reserved[u.item])throw new Error(`Needs ${reserved[u.item]/Q} available ${definition(u.item).name}`);
      for(const p of items[u.item].provides)budget[p.function]=(budget[p.function]??0)-Number(q)*p.amount;
    } else functions[u.function]=(functions[u.function]??0)+u.amount*Number(useCount);
  }
  if(r.subjectItem){if((free[r.subjectItem]??0)<useCount*Q)throw new Error('Support subject is absent or already assigned');}
  if(options.robotLimit!==undefined){
    if(options.robotLimit<1||options.robotLimit*Q<(reserved[onlineId('robot')]??0))throw new Error('Working robot limit must cover the minimum crew');
    budget.construction=Math.min(budget.construction??0,Number(options.robotLimit-(reserved[onlineId('robot')]??0)/Q)*constructionRobot.assemblyKgPerDay/86400);
  }
  let requestedRate=constructionRate(r,budget,Number(useCount),battery.powerW);
  const construction=functions.construction??0;
  if(construction){
   const workers=Math.ceil(construction*requestedRate/(constructionRobot.assemblyKgPerDay/86400)-1e-9)+(reserved.robot??0);
   const watts=Math.max(0,(functions['electric-power']??0)*requestedRate+workers*constructionRobot.sitePowerW-(budget['electric-power']??0));
   const seconds=Math.ceil(r.durationSeconds/requestedRate)*count/useCount;
   if(watts*constructionRobot.chargingEfficiency*seconds>battery.energyJ+1e-4){
    try{requestedRate=constructionRate(r,budget,Number(useCount));}
    catch{throw new Error('Robot charge cannot cover this whole batch; use a smaller deployment or recharge');}
   }
  }
  const batchSeconds=Math.ceil(r.durationSeconds/requestedRate),rate=functions.construction&&!r.id.startsWith('test-')?r.durationSeconds/batchSeconds:1;
  if(rate<1)for(const fn of ['construction','electric-power','heat-rejection'])if(functions[fn])functions[fn]*=rate;
  // Services are live capacity. A finite operation cannot borrow a provider
  // that ends partway through its committed interval.
  const duration=Number(batchSeconds)*(Object.keys(r.outputs).some(id=>items[id].discrete)?ceilDiv(count,useCount):count/useCount);
  for(const [id,q] of Object.entries(functions))if((budget[id]??0)+1e-8<q)throw new Error(`${id.replace(/-/g,' ')} short: ${q.toPrecision(4)} required, ${Math.max(0,budget[id]??0).toPrecision(4)} available`);
  // Reserve whole construction providers; they remain inventory and cannot fly away.
  for(const fn of ['construction','service-work'])if(functions[fn]) {
    let need=functions[fn];
    for(const [id,q] of Object.entries(free)) {
      const item=definition(id),p=item.provides.find(p=>p.function===fn);if(!p||!canOperate(item,l))continue;
      let n=min((q-(reserved[id]??0))/Q,Number(Math.ceil(Math.max(0,need)/p.amount-1e-9)));
      if(isRobot(id)&&options.robotLimit!==undefined)n=min(n,options.robotLimit-(reserved[onlineId('robot')]??0)/Q);
      if(n>0){add(reserved,isRobot(id)?'robot':id,n*Q);need-=Number(n)*p.amount;}
    }
    // Capacity from reserved providers is handled by the quantity floor, not subtracted twice.
    delete functions[fn];
  }
  const totalFunctions=operatingFunctions(functions,reserved);
  for(const [id,q] of Object.entries(totalFunctions))if((budget[id]??0)+(id==='electric-power'?Math.min((reserved.robot??0)*constructionRobot.sitePowerW,battery.powerW):0)+1e-8<q)throw new Error(`${id.replace(/-/g,' ')} short including working robots: ${q.toPrecision(4)} required, ${Math.max(0,budget[id]??0).toPrecision(4)} available`);
  const batteryNeeded=Math.max(0,(totalFunctions['electric-power']??0)-(budget['electric-power']??0))*constructionRobot.chargingEfficiency*duration;
  if(batteryNeeded>battery.energyJ+1e-4)throw new Error('Robot charge cannot cover this whole batch; use a smaller deployment or recharge');
  const inputFree={...free};for(const [id,q] of Object.entries(reserved)){if(id==='robot')subtractRobotClaim(inputFree,q);else add(inputFree,id,-q);}
  const inputs=options.inputs?checkedInputs(r,count,options.inputs):requiredMaterials(r,count,inputFree);
  // Input quoting mutates only this site's stock, purchasing ledgers and wear.
  // Keep those isolated without copying every remote flight and support WIP for
  // each daily instruction attempt. Shared jobs/support allocations are read-only.
  const check:World={...w,inventories:{...w.inventories,[loc]:{...w.inventories[loc]}},source:{...w.source},offerUsed:{...w.offerUsed},wear:w.wear.map(c=>({...c})),humanSupport:clone(w.humanSupport),batches:[...w.batches,{id:'preview',location:loc,reserved,functions:{},inputs:{},outputs:{},recipe:r.id,count,start:0,finish:0,paused:false}]};
  const quote=quoteInputs(check,loc,inputs,buy);acquire(check,loc,quote);
  const outputs:Ledger=Object.fromEntries(Object.entries(r.outputs).map(([id,q])=>[id,exact(q)*count]));
  if(Math.abs(ledgerMass(inputs)-ledgerMass(outputs))>Math.max(1e-7,ledgerMass(inputs)*1e-10))throw new Error(`Unbalanced material equation: ${r.id}`);
  assertAreaRoom(w,loc,inputs,outputs);
  const physical=planMaterialTransaction(available(check,loc),inputs,outputs);
  for(const id of new Set([...Object.keys(check.inventories[loc]),...Object.keys(physical.remaining)])){const used=(available(check,loc)[id]??0)-(physical.remaining[id]??0);if(used)add(check.inventories[loc],id,-used);}
  if(robotEnergy(check.inventories[loc])+1e-4<batteryNeeded+committedRobotEnergy(w,loc))throw new Error('Robot charge would be consumed as an ingredient');
  const afterInputs=functionBudget(check,loc);for(const [fn,q] of Object.entries(operatingFunctions({},reserved)))afterInputs[fn]=(afterInputs[fn]??0)+q;
  for(const [fn,q] of Object.entries(totalFunctions))if((afterInputs[fn]??0)+(fn==='electric-power'?Math.min((reserved.robot??0)*constructionRobot.sitePowerW,robotEnergy(check.inventories[loc])>1e-5?(reserved.robot??0)*constructionRobot.sitePowerW:0):0)+1e-7<q)throw new Error(`${fn} would be consumed as an ingredient; retain working site capacity`);
  Object.assign(inputs,physical.inputs);for(const id of Object.keys(inputs))if(!(id in physical.inputs))delete inputs[id];
  const finalOutputs=physical.outputs;
  Object.assign(check.batches[check.batches.length-1],{functions,inputs,outputs:finalOutputs,start:w.time,finish:w.time+duration});assertSharedContainment(check,loc);
  if(Object.keys(w.humanSupport).length&&!options.support)checkPopulationChange(w,check);

  return {inputs,outputs:finalOutputs,refund:physical.refund,reserved,functions,totalFunctions,duration,rate,quote};
}
export function startProduction(w:World,loc:string,recipe:string,count=1,buy=false,instructionId?:string,options:ProductionOptions={}) {
  // Compile against isolated preview stock before allocating transaction state.
  // Blocked recurring instructions should not pay for a transaction at every
  // event despite never admitting a batch. Successful work retains
  // the same atomic material/population guards and commits this exact preview.
  const p=compileProduction(w,loc,recipe,count,buy,options);
  if((options.automatic||instructionId)&&!options.support)assertQueuedInputs(w,loc,p.inputs,p.quote.purchases);
  if(Object.keys(w.humanSupport).length)return atomic(w,d=>startProductionUnchecked(d,loc,recipe,count,instructionId,options,p));
  return startProductionUnchecked(w,loc,recipe,count,instructionId,options,p);
}
function startProductionUnchecked(w:World,loc:string,recipe:string,count:number,instructionId:string|undefined,options:ProductionOptions,p:ProductionPreview) {
  acquire(w,loc,p.quote);
  const material:Ledger={},vessels:Ledger={};
  for(const [id,q] of Object.entries(p.inputs))if(tankInfo(id))vessels[id]=q;else material[id]=q;
  const ages=Object.entries(p.inputs).flatMap(([id,q])=>detachWear(w,loc,id,q));
  takeMaterials(w,loc,material);for(const [id,q] of Object.entries(vessels))debit(w,loc,id,q);
  const job:Job={id:options.batchId??nextId(w,'batch'),status:'running',actorItem:runtimeRecipe(recipe).actorItem,ages,support:options.support,automatic:options.automatic,location:loc,recipe,count,inputs:p.inputs,refundInputs:p.refund,outputs:p.outputs,reserved:p.reserved,functions:p.functions,start:w.time,finish:w.time+p.duration,paused:false,sequential:options.sequential,instructionId};
  if(options.lanes!==undefined)job.lanes=options.lanes;
  // Online Items supply passive services; material batches never duplicate them.
  w.batches.push(job);return job.id;
}
export const running=(b:Job)=>(b.status??'running')==='running';
export function finishProduction(w:World) {
 for(const b of w.batches)if(running(b)&&b.finish<=w.time){
  settleMaintenanceCredit(w,b.id);
  for(const [id,q] of Object.entries(b.outputs))depositOutput(w,b.location,id,q);
  // Commission/decommission preserves remaining life rather than rejuvenating hardware.
  if(/^(commission|decommission)-/.test(b.recipe)&&b.ages?.length){
   const target=Object.keys(b.outputs).find(id=>items[id]?.online||items[id]?.onlineId);
   if(target){
    const q=b.outputs[target];let left=q;
    const createdDue=w.time+(items[target].lifetimeDays??0)*86400;
    // Remove just the freshly credited output, not other same-date stock.
    for(const c of w.wear)if(c.location===b.location&&c.item===target&&c.due===createdDue&&left){const n=Math.min(left,c.quantity);c.quantity-=n;left-=n;}
    for(const age of b.ages){const remaining=age.storedRemaining??Math.max(0,age.due-b.start);w.wear.push({location:b.location,item:target,quantity:age.quantity,due:w.time+remaining,...(!items[target].online?{storedRemaining:remaining}:{})});}
    w.wear=w.wear.filter(c=>c.quantity>0);
   }
  }
  // A recovered mechanical component keeps the worst remaining-life fraction
  // of its aged parent. Storage and disassembly must not provide free renewal.
  if (/^(scrap|disassemble)-/.test(b.recipe) && b.ages?.length) {
   const fraction = Math.min(1, ...b.ages.map(age => {
    const source = items[age.item];
    const lifetime = (source.lifetimeDays ?? items[source.onlineId ?? '']?.lifetimeDays ?? 3650) * 86400;
    return (age.storedRemaining ?? Math.max(0, age.due - b.start)) / lifetime;
   }));
   for (const [id, quantity] of Object.entries(b.outputs)) {
    const component = items[id], online = component?.online?component:items[component?.onlineId ?? ''];
    if (!online?.lifetimeDays) continue;
    const remaining = fraction * online.lifetimeDays * 86400;
    let fresh=quantity;for(const c of w.wear)if(c.location===b.location&&c.item===id&&c.due===w.time+online.lifetimeDays*86400&&fresh){const n=Math.min(fresh,c.quantity);c.quantity-=n;fresh-=n;}
    w.wear=w.wear.filter(c=>c.quantity>0);
    w.wear.push({location:b.location, item:id, quantity, due:w.time + remaining,...(!component.online?{storedRemaining:remaining}:{})});
   }
  }
  normalizePools(w.inventories[b.location]);
  admitCompletedCrew(w,b.location,b.recipe,b.count);if(b.recipe==='test-reservoir-pressure'&&!w.qualifications.includes('reservoir-pressure-test'))w.qualifications.push('reservoir-pressure-test');
  const ins=w.instructions.find(i=>i.id===b.instructionId);if(ins?.remaining!==undefined){ins.remaining-=b.count;if(ins.remaining<=0)ins.enabled=false;}
  recordTargetOutput(w,b.location,b.targetId,b.outputs);b.status='completed';b.reserved={};b.inputs={};b.functions={};b.pipelineReserved={};
 }
 w.batches=w.batches.filter(b=>running(b)||b.status==='queued'||b.rootId||b.solution);
}
export function cancelBatch(w:World,id:string,tree=false){
 const first=w.batches.find(b=>b.id===id);if(!first)return;
 const targets=new Set([id]);if(tree)for(const b of w.batches)if(b.rootId===(first.rootId??first.id))targets.add(b.id);
 let changed=true;while(changed){changed=false;for(const b of w.batches)if(b.status==='queued'&&b.dependencies?.some(d=>targets.has(d))&&!targets.has(b.id)){targets.add(b.id);changed=true;}}
 for(const b of w.batches)if(targets.has(b.id)&&!['completed','cancelled'].includes(b.status??'')){
  if(running(b)){
   const policy=w.supplyPolicies?.find(p=>p.id===b.supplyPolicyId);if(policy?.kind==='fill'&&policy.remaining!==undefined)policy.remaining+=b.supplyQuantity??0;
   settleMaintenanceCredit(w,b.id,true);
   if(['driver charge and launch','catcher transfer'].includes(b.recipe))throw new Error('A committed flight has its own lifecycle');
   for(const [item,q] of Object.entries(b.refundInputs??b.inputs)){const source=Object.entries(b.sourceInputs??{}).find(([,s])=>s[item])?.[0];if(source)add(w.inventories[source],item,q);else deposit(w.inventories[b.location],item,q);}
   if(b.ages)w.wear.push(...b.ages.map(c=>({...c,due:c.storedRemaining!==undefined?c.due:c.due+(w.time-b.start)})));
  }
  normalizePools(w.inventories[b.location]);
  b.status='cancelled';b.inputs={};b.outputs={};b.reserved={};b.functions={};b.pipelineReserved={};
 }
}
export function cancelLocation(w:World,loc:string){for(const b of [...w.batches])if(b.location===loc&&!['driver charge and launch','catcher transfer'].includes(b.recipe))cancelBatch(w,b.id);}
/** Compatibility command: pausing production was removed; this now cancels work. */
export const pauseJob=cancelBatch;
export function startInstruction(w:World,loc:string,recipe:string,count=1,remaining?:number,buyInputs=false,options:ProductionOptions={}) {
  if(options.lanes!==undefined&&(options.lanes<1||options.lanes>count))throw new Error('Working lanes must be between one and the batch count');
  const r=runtimeRecipe(recipe),free=available(w,loc);
  const host=r.uses.find(u=>u.kind==='use-item');if(host&&host.kind==='use-item'&&(free[host.item]??0)<Q)throw new Error(`Install ${host.item} at this location first`);
  if(options.robotLimit!==undefined&&options.robotLimit<1)throw new Error('Working robot limit must be positive');
  const id=nextId(w,'processor');w.instructions.push({id,location:loc,recipe,count,priority:0,enabled:true,blocker:'',remaining,buyInputs,...(options.lanes!==undefined?{lanes:options.lanes}:{}),...(options.robotLimit!==undefined?{robotLimit:options.robotLimit}:{})});return id;
}
export function runInstructions(w:World) {
  for(const queued of [...w.batches].filter(b=>b.status==='queued')){
   if(queued.dependencies?.some(id=>w.batches.find(b=>b.id===id)?.status!=='completed'))continue;
   try{
    const recipe=runtimeRecipe(queued.recipe),free=available(w,queued.location),budget=functionBudget(w,queued.location);
    let lanes=queued.count;
    for(const u of recipe.uses)if(u.kind==='use-item')lanes=Math.min(lanes,(free[u.item]??0)/u.quantity);
    // Construction throttles to real workers. Other services must be available
    // now; identical repetitions share as many real machines as can operate.
    if(!recipe.uses.some(u=>u.kind==='require-function'&&u.function==='construction')){
      const demand:Record<string,number>={};for(const u of recipe.uses)if(u.kind==='require-function')demand[u.function]=(demand[u.function]??0)+u.amount;
      for(const [fn,q] of Object.entries(demand))if(q>0)lanes=Math.min(lanes,(budget[fn]??0)/q);
    }
    lanes=Math.floor(lanes+1e-10);
    const id=startProduction(w,queued.location,queued.recipe,queued.count,false,undefined,{sequential:recipe.uses.some(u=>u.kind==='use-item'),...(lanes>1?{lanes}:{}),inputs:queued.inputPlan,batchId:queued.id});
    const current=w.batches.filter(b=>b.id===id),run=current[current.length-1];Object.assign(run,{rootId:queued.rootId,solution:queued.solution,dependencies:queued.dependencies});w.batches=w.batches.filter(b=>b!==current[0]||b===run);
   }catch(e){const current=w.batches.find(b=>b.id===queued.id);if(current)current.blocker=(e as Error).message;}
  }
  for(const ins of [...w.instructions].sort((a,b)=>b.priority-a.priority))if(ins.enabled&&!w.batches.some(j=>running(j)&&j.instructionId===ins.id)){
    if(ins.after&&w.instructions.some(i=>i.id===ins.after&&(i.remaining??1)>0)){ins.blocker='Waiting for the preceding construction step';continue;}
    try{startProduction(w,ins.location,ins.recipe,ins.remaining===undefined?ins.count:min(ins.count,ins.remaining),ins.buyInputs??false,ins.id,{sequential:ins.sequential,robotLimit:ins.robotLimit,lanes:ins.lanes===undefined?undefined:min(ins.lanes,ins.remaining??ins.count),inputs:ins.inputPlan});(w.instructions.find(i=>i.id===ins.id)??ins).blocker='';}catch(error){(w.instructions.find(i=>i.id===ins.id)??ins).blocker=(error as Error).message;}
  }
}
export { constructionSolution, queueSolution } from './construction';
export type { SolutionNode, SolutionStep } from './construction';
// Whole craft refurbishment is a real material/time operation.
if(!items['worn-starbarge'])items['worn-starbarge']={...items.starbarge,id:'worn-starbarge',name:'Starhauler · needs refurbishment',provides:[]};
items['starbarge-refurbishment-residue']={...items.steel,id:'starbarge-refurbishment-residue',name:'Starhauler refurbishment residue',composition:items.starbarge.composition};
recipes.push({id:'refurbish-starbarge',inputs:{'worn-starbarge':1,steel:90,'aluminum-metal':15,electronics:10,polymer:5},elementInputs:{},outputs:{starbarge:1,'starbarge-refurbishment-residue':120},uses:[{kind:'use-item',item:'refurbishment-bay',quantity:1},{kind:'use-item',item:'repair-unit',quantity:1},{kind:'require-function',function:'construction',amount:120/(14*86400),unit:'kg/s'},{kind:'require-function',function:'electric-power',amount:200000,unit:'W'},{kind:'require-function',function:'heat-rejection',amount:200000,unit:'W'}],durationSeconds:14*86400,emits:[],environment:'any',evidence:items.starbarge.evidence});
export function actionable(id:string) { const key=baseId(id);return ['starbarge','frostfire','worn-starbarge','scoop-diver','mass-driver','transit-person','transit-true-believer','transit-redneck'].includes(key)||recipes.some(r=>r.uses.some(u=>u.kind==='use-item'&&u.item===key)); }

items['tested-steel-residue']={...items.steel,id:'tested-steel-residue',name:'Tested steel coupons'};
recipes.push({id:'test-reservoir-pressure',inputs:{steel:100},elementInputs:{},outputs:{'tested-steel-residue':100},uses:[{kind:'use-item',item:'industrial-vessel',quantity:1},{kind:'use-item',item:'repair-unit',quantity:1},{kind:'require-function',function:'electric-power',amount:2e6,unit:'W'},{kind:'require-function',function:'heat-rejection',amount:2e6,unit:'W'},{kind:'require-function',function:'construction',amount:100/86400,unit:'kg/s'}],durationSeconds:2*86400,emits:[],environment:'any',evidence:{status:'assumption',source:'Deterministic structural coupon and cyclic pressure-rig qualification; 345.6 GJ electric test budget. Subscale proof is a game abstraction, not real megastructure certification.',uncertaintyFactor:5}});
