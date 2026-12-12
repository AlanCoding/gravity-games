import { items, type Item, type Recipe, type Stock } from './catalog';
import { functionUnits, type FunctionId } from './requirements';
import { resolveRecipeInputs } from './recipe-inputs';
import {canOperate,recipeEnvironmentBlocker} from './environment';
import {operatingUses} from './construction-power';
export interface OperatingContext { solarAvailability:number; solarDistanceAu:number; vacuum?:boolean; gravityMps2?:number; id?:string; functionSupply?:Partial<Record<FunctionId,number>>; qualifiedOccupants?:Stock; supportSubjects?:Stock }
/** Allocation is physical stock in use by this job. One allocation can supply multiple functions. */
export function providedFunctions(allocation:Stock,context:OperatingContext,definitions:Record<string,Item>=items):Record<FunctionId,number> {
  if(!Number.isFinite(context.solarAvailability)||context.solarAvailability<0||context.solarAvailability>1||!Number.isFinite(context.solarDistanceAu)||context.solarDistanceAu<=0)throw new Error('Invalid environment');
  const rates=Object.fromEntries(Object.keys(functionUnits).map(id=>[id,0])) as Record<FunctionId,number>;
  for(const [id,quantity] of Object.entries(allocation)) {
    const item=definitions[id];
    if(!item||!Number.isFinite(quantity)||quantity<0||(item.discrete&&!Number.isInteger(quantity)))throw new Error('Invalid in-use quantity');
    if(quantity>0&&!canOperate(item,context))throw new Error(`${item.name} operates only at vacuum locations`);
    for(const provider of item.provides) {
      if(provider.unit!==functionUnits[provider.function]||!Number.isFinite(provider.amount)||provider.amount<0)throw new Error('Invalid function provider');
      if(provider.scaling==='solar'&&provider.function!=='electric-power')throw new Error('Invalid solar function');
      const factor=provider.scaling==='solar'?context.solarAvailability/context.solarDistanceAu**2:1;
      rates[provider.function]+=quantity*provider.amount*factor;
      if(!Number.isFinite(rates[provider.function]))throw new Error('Capacity overflow');
    }
  }
  return rates;
}
/** Pure start-plan check, not a running scheduler. available excludes existing reservations. */
export function planRecipeStart(recipe:Recipe,available:Stock,inUse:Stock,context:OperatingContext) {
  const blocker=recipeEnvironmentBlocker(recipe,{...context,vacuum:context.vacuum===true},items);if(blocker)throw new Error(blocker);
  const remainingSupportSubjects={...context.supportSubjects};
  if(recipe.subjectItem) {
    if((remainingSupportSubjects[recipe.subjectItem]??0)<1)throw new Error('Unassigned support subject required');
    remainingSupportSubjects[recipe.subjectItem]-=1;
  }
  if(recipe.occupantItem&&(context.qualifiedOccupants?.[recipe.occupantItem]??0)<1)throw new Error('Qualified habitat allocation required');
  const rates=providedFunctions(inUse,context);if((context.gravityMps2??0)>=1)rates['gravity-area']=1e100;
  const unallocated={...available};
  for(const [id,q] of Object.entries(available))if(!items[id]||!Number.isFinite(q)||q<0||(items[id].discrete&&!Number.isInteger(q)))throw new Error('Invalid available inventory');
  for(const [id,q] of Object.entries(inUse)) {
    if((unallocated[id]??0)<q)throw new Error(`Unavailable equipment: ${id}`);
    unallocated[id]=(unallocated[id]??0)-q;
  }
  const exact:Stock={},required:Partial<Record<FunctionId,number>>={};
  for(const use of operatingUses(recipe)) {
    if(use.kind==='use-item') {
      if(!Number.isFinite(use.quantity)||use.quantity<0)throw new Error('Invalid in-use requirement');
      exact[use.item]=(exact[use.item]??0)+use.quantity;
    } else {
      if(use.unit!==functionUnits[use.function]||!Number.isFinite(use.amount)||use.amount<0)throw new Error('Invalid function requirement');
      required[use.function]=(required[use.function]??0)+use.amount;
    }
  }
  for(const [id,q] of Object.entries(exact))if((inUse[id]??0)<q)throw new Error(`Requires in-use ${id}`);
  const remainingFunctionSupply={...context.functionSupply},functionClaims:Partial<Record<FunctionId,number>>={};
  for(const [fn,amount] of Object.entries(remainingFunctionSupply))if(!(fn in functionUnits)||!Number.isFinite(amount)||amount<0)throw new Error('Invalid function supply');
  for(const [fn,amount] of Object.entries(required)) {
    const id=fn as FunctionId,needed=Math.max(0,amount-rates[id]);
    if((remainingFunctionSupply[id]??0)<needed)throw new Error(`Insufficient ${fn}`);
    if(needed>0){functionClaims[id]=needed;remainingFunctionSupply[id]=(remainingFunctionSupply[id]??0)-needed;}
  }
  const consumed=resolveRecipeInputs(recipe,unallocated);
  for(const [id,q] of Object.entries(consumed))unallocated[id]-=q;
  return {consumed,inUse:{...inUse},provided:rates,remainingSupportSubjects,functionClaims,remainingFunctionSupply,remainingAvailable:unallocated};
}
/** Cohorts group identical items by remaining working life, without per-robot simulation. */
export interface UseCohort { item:string; quantity:number; remainingUseSeconds:number }
export function advanceCohortUse(cohort:UseCohort,activeSeconds:number):UseCohort {
  const item=items[cohort.item],wear=item?.wear;
  if(!wear||!Number.isInteger(cohort.quantity)||cohort.quantity<=0||!Number.isFinite(cohort.remainingUseSeconds)||cohort.remainingUseSeconds<=0||cohort.remainingUseSeconds>wear.activeUseSeconds||!Number.isFinite(activeSeconds)||activeSeconds<0||activeSeconds>cohort.remainingUseSeconds)throw new Error('Advance must stop at the wear boundary');
  const remaining=cohort.remainingUseSeconds-activeSeconds;
  return remaining===0?{item:wear.brokenItem,quantity:cohort.quantity,remainingUseSeconds:0}:{...cohort,remainingUseSeconds:remaining};
}
