import type {World,LocationItem} from './state';
import type {Recipe} from '../data/catalog';
import {isFluid} from './content';
import {targetQuantity,stockTargetQuantity} from './targets';
import {running} from './production';
export type ProcessPolicy=LocationItem['processes'][number];
/** Production buffers exclude held inputs. Committed outputs count toward goals
 * without becoming spendable; physical whole-output gates can include held stock. */
export function automaticClaimQuantity(w:World,loc:string,id:string){return (w.automaticReservations??[]).filter(a=>a.location===loc).reduce((n,a)=>n+stockTargetQuantity(a.heldInputs,id),0);}
export function projectedQuantity(w:World,loc:string,id:string,includeHeldInputs=false){
 return Math.max(0,targetQuantity(w,loc,id)-(includeHeldInputs?0:automaticClaimQuantity(w,loc,id)))+w.batches.filter(b=>b.location===loc&&(running(b)||b.status==='queued')).reduce((n,b)=>n+stockTargetQuantity(b.outputs,id)+(isFluid(id)?b.outputs[id]??0:0),0);
}
export const proportionalShortfall=(target:number,have:number)=>target>0?Math.max(0,(target-have)/target):0;
export function processTargets(row:ProcessPolicy):Record<string,number>{return {...(row.targetItem&&row.target!==undefined?{[row.targetItem]:row.target}:{}),...row.targets};}
export function setProcessTarget(row:ProcessPolicy,id:string,target:number){row.targets={...processTargets(row),[id]:target};delete row.target;delete row.targetItem;}
/** Fixed coproduct ratios: run enough for the most demanding deficient output. */
export function processDemand(w:World,loc:string,row:ProcessPolicy,r:Recipe,quantity=(id:string)=>projectedQuantity(w,loc,id)){
 const targets=Object.entries(processTargets(row));if(!targets.length)return {score:0,count:Infinity};
 let score=0,count=0;
 for(const [id,target] of targets){const output=r.outputs[id];if(!(output>0))continue;const have=quantity(id);score=Math.max(score,proportionalShortfall(target,have));count=Math.max(count,Math.max(0,target-have)/output);}
 return {score,count};
}

/** Admission-pass view. A successful material/batch mutation invalidates it;
 * no cache survives an event, cancellation, load or reservation-owner change. */
export function inventoryProjection(w:World,loc:string){
 const owned=new Map<string,number>(),pending=new Map<string,number>();
 const quantity=(id:string)=>{if(!owned.has(id))owned.set(id,targetQuantity(w,loc,id));return owned.get(id)!;};
 return {quantity,projected:(id:string)=>{if(!pending.has(id))pending.set(id,Math.max(0,quantity(id)-automaticClaimQuantity(w,loc,id))+w.batches.filter(b=>b.location===loc&&(running(b)||b.status==='queued')).reduce((n,b)=>n+stockTargetQuantity(b.outputs,id)+(isFluid(id)?b.outputs[id]??0:0),0));return pending.get(id)!;},clear:()=>{owned.clear();pending.clear();}};
}
