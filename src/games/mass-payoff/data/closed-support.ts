import {recipeEnvironmentBlocker} from './environment';
import {operatingUses} from './construction-power';
import { items,recipes,locations,type Stock,type Recipe } from './catalog';
import { defaultElementForms } from './forms';
import { providedFunctions } from './function-allocation';
import { functionUnits,type FunctionId } from './requirements';
import { allocateHabitat,habitats,occupantNeeds,type HabitatClaim } from './population';

/** An allocation from ONE location inventory, not another inventory or location. */
export interface SupportPlan {
  location:string;
  installation:Stock;
  batchesPerDay:Stock;
  habitatClaims:HabitatClaim[];
}
/** Checks a proposed steady-state rate solution. It neither discovers schedules nor
 * certifies safe admission: startup buffers and bounded downtime/reserve requirements still need compilation.
 * All working capital is conservatively charged full-use wear; no EarthEconomy credit.
 */
export function auditSupportRates(plan:SupportPlan,includeRobotPower=true,process:(r:Recipe)=>Recipe=r=>r) {
  const location=locations.find(l=>l.id===plan.location);
  if(!location||location.travelAllowed===false)throw new Error('Invalid support location');
  const issues:string[]=[],net:Stock={},elementNeed:Stock={},use:Stock={},required:Stock={},emitted:Stock={},subjects:Stock={},operatingHabitats:Stock={};
  const add=(map:Stock,id:string,q:number)=>{map[id]=(map[id]??0)+q;};
  for(const [id,q] of Object.entries(plan.installation)) {
    const item=items[id];
    if(!item||!Number.isFinite(q)||q<0||(item.discrete&&!Number.isSafeInteger(q)))throw new Error('Invalid installation');
    if(item.specialRule&&q>0)issues.push(`Exceptional source forbidden: ${id}`);
    const lifeDays=item.wear?item.wear.activeUseSeconds/86400:item.lifetimeDays;
    const broken=item.wear?.brokenItem??item.endOfLife?.brokenItem;
    if(q>0&&lifeDays) {
      if(!broken)issues.push(`Missing end-of-life form: ${id}`);
      else {add(net,id,-q/lifeDays);add(net,broken,q/lifeDays);}
    }
  }
  for(const [id,batches] of Object.entries(plan.batchesPerDay)) {
    const found=recipes.find(r=>r.id===id),recipe=found&&process(found);
    if(!recipe||!Number.isFinite(batches)||batches<0)throw new Error('Invalid recipe rate');
    if(batches===0)continue;
    if(id==='provide-satellite-information'&&location.id!=='leo')issues.push('Satellite information requires a validated operating orbit and communication link');
    if(recipeEnvironmentBlocker(recipe,location,items))issues.push(`Incompatible recipe environment: ${id}`);
    for(const [item,q] of Object.entries(recipe.inputs))add(net,item,-q*batches);
    for(const [element,kg] of Object.entries(recipe.elementInputs))add(elementNeed,element,kg*batches);
    for(const [item,q] of Object.entries(recipe.outputs))add(net,item,q*batches);
    const concurrent=batches*recipe.durationSeconds/86400;
    for(const requirement of operatingUses(recipe,includeRobotPower)) {
      if(requirement.kind==='use-item')add(use,requirement.item,requirement.quantity*concurrent);
      else add(required,requirement.function,requirement.amount*concurrent);
    }
    for(const output of recipe.emits)add(emitted,output.function,output.amount*concurrent);
    if(recipe.subjectItem)add(subjects,recipe.subjectItem,concurrent);
    for(const [habitat] of Object.entries(habitats))if(id===`operate-${habitat}`)add(operatingHabitats,habitat,concurrent);
  }
  for(const [id,q] of Object.entries(use))if(q>(plan.installation[id]??0)+1e-8)issues.push(`Equipment throughput: ${id}`);
  const context={solarAvailability:location.solarAvailability,solarDistanceAu:location.solarDistanceAu,vacuum:location.vacuum,gravityMps2:location.gravityMps2,id:location.id};
  const available=providedFunctions(plan.installation,context);
  // Fractional concurrency is a rate average, never a fractional physical machine.
  for(const [id,q] of Object.entries(use)) {
    const unit=providedFunctions({[id]:1},context);
    for(const fn of Object.keys(functionUnits) as FunctionId[])available[fn]-=unit[fn]*Math.min(q,plan.installation[id]??0);
  }
  if(location.gravityMps2>=1)available['gravity-area']=1e100;
  const functionMargin:Stock={};
  for(const fn of Object.keys(functionUnits) as FunctionId[]) {
    functionMargin[fn]=available[fn]+(emitted[fn]??0)-(required[fn]??0);
    if(functionMargin[fn]<-1e-8*Math.max(1,required[fn]??0))issues.push(`Function deficit: ${fn}`);
  }
  for(const [id,q] of Object.entries(plan.installation))if(items[id].supportRecipe&&Math.abs((subjects[id]??0)-q)>1e-8)issues.push(`Unsupported subjects: ${id}`);
  for(const [id,q] of Object.entries(subjects))if(q>(plan.installation[id]??0)+1e-8)issues.push(`Absent support subjects: ${id}`);
  const occupants=Object.fromEntries(Object.entries(plan.installation).filter(([id])=>id in occupantNeeds));
  try {
    const allocation=allocateHabitat(operatingHabitats,occupants,plan.habitatClaims);
    if(Object.values(allocation.unassigned).some(q=>q>1e-8))issues.push('Unassigned habitat occupants');
  } catch {issues.push('Invalid habitat quality or allocation');}
  // Exact Item flows settle first; only genuine remaining pure-form output can meet
  // flexible element requirements. A compound's elemental fraction is never spendable.
  for(const [element,kg] of Object.entries(elementNeed)) {
    let remaining=kg;
    for(const id of Object.keys(net).sort()) {
      const item=items[id];
      if(Object.keys(item.composition).length!==1||item.composition[element]!==1||item.kind!=='material-form')continue;
      const take=Math.min(remaining,Math.max(0,net[id])*item.kgPerUnit);
      net[id]-=take/item.kgPerUnit;remaining-=take;
    }
    if(remaining>1e-7*Math.max(1,kg))issues.push(`Make-up feed required: ${defaultElementForms[element]}`);
  }
  for(const [id,q] of Object.entries(net))if(q< -1e-6)issues.push(`Material deficit: ${id}`);
  // Reserve working backups for discrete equipment that must replace/repair itself.
  for(const [id,q] of Object.entries(plan.installation))if(q>0&&items[id].discrete&&(items[id].wear||items[id].endOfLife)) {
    if(q-(use[id]??0)<1-1e-8)issues.push(`No standby equipment: ${id}`);
  }
  const robotUnit=items.robot.provides.find(p=>p.function==='construction')!.amount;
  if(functionMargin.construction<robotUnit-1e-8)issues.push('No working construction reserve');
  return {rateFeasible:issues.length===0,admissionCertified:false as const,issues,netItemsPerDay:net,functionMargin,equipmentUse:use,requiredFunctions:required};
}
