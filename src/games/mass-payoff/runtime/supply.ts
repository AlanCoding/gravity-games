import {allTargets,targetAccessScope} from './target-reservations';
import {assertQueuedInputs} from './queued-inputs';
import {add} from './exact';
import {items,locations} from '../data/catalog';
import {type World,available,transferAtomic,DAY,YEAR,validateQuantity} from './state';
import {contents,purchaseAtomic} from './materials';
import {fillVessels} from './industry';
import {tankInfo,tankMap,runtimeOffers} from './content';
import {running,functionBudget} from './production';
import {productionStep} from './automation';
export type SupplyOrder = {targetId?:string} & (
 | {kind:'purchase';item:string;target:number;cashFloor:number}
 // batchKg is the hourly admission allowance; larger scheduling steps group it.
 | {kind:'fill';location:string;design:string;material:string;target:number;batchKg:number;lanes:number;buy:boolean;remaining?:number});
export type SupplyPolicy=SupplyOrder & {id:string;enabled:boolean;next:number;blocker:string;executions:number;quantity:number};
export const supplyKey=(o:SupplyOrder)=>o.kind==='purchase'?`purchase:${o.item}`:`fill:${o.location}:${o.design}:${o.material}`;
export function validateSupply(o:SupplyOrder){
 if(!Number.isFinite(o.target)||o.target<0)throw new Error('Target must be finite and nonnegative');
 if(o.kind==='purchase'){
  if(!runtimeOffers[o.item]||!Number.isFinite(o.cashFloor)||o.cashFloor<0)throw new Error('Choose a purchasable item and cash reserve');validateQuantity(o.item,o.target);
 }else if(o.kind==='fill'){
  if(!locations.some(l=>l.id===o.location&&l.kind!=='accounting')||!tankMap[o.design]?.capacity[o.material]||!Number.isFinite(o.batchKg)||o.batchKg<=0||!Number.isSafeInteger(o.lanes)||o.lanes<1||typeof o.buy!=='boolean'||o.remaining!==undefined&&(!Number.isFinite(o.remaining)||o.remaining<0))throw new Error('Invalid filling policy');
 }else throw new Error('Unknown supply policy');
}
export function setSupply(w:World,order:SupplyOrder){
 validateSupply(order);const id=supplyKey(order),old=w.supplyPolicies?.find(p=>p.id===id);
 const p:SupplyPolicy={...order,id,enabled:true,next:w.time,blocker:'',executions:old?.executions??0,quantity:old?.quantity??0};
 w.supplyPolicies??=[];if(old)w.supplyPolicies[w.supplyPolicies.indexOf(old)]=p;else w.supplyPolicies.push(p);return id;
}
/** Owned purchasing stock includes committed outputs and temporarily away craft;
 * it does not buy a replacement every time a ship departs or enters refurbishment. */
export function purchasingStock(w:World,item:string){
 let q=contents(w.inventories.earth,item)+(w.inventories.earth[`worn-${item}`]??0);
 for(const b of w.batches)if(b.location==='earth'&&running(b))q+=contents(b.outputs,item);
 for(const f of w.flights)if(f.plan.origin==='earth')q+=f.craft[item]??0;
 return q;
}
export function filledStock(w:World,p:Extract<SupplyPolicy,{kind:'fill'}>){
 const sum=(stock:Record<string,number>)=>Object.entries(stock).reduce((n,[id,q])=>{const t=tankInfo(id);return n+(t?.design.id===p.design&&t.material===p.material?t.fill*q:0);},0);
 return sum(w.inventories[p.location])+w.batches.filter(b=>b.location===p.location&&running(b)).reduce((n,b)=>n+sum(b.outputs),0);
}
export function runSupply(w:World,kind?:SupplyOrder['kind']){
 for(const candidate of [...(w.supplyPolicies??[])]){
  if(kind&&candidate.kind!==kind)continue;
  let p=w.supplyPolicies!.find(p=>p.id===candidate.id)!;if(!p.enabled||p.next>w.time)continue;
  if(p.targetId&&!allTargets(w).some(r=>r.target.id===p.targetId&&r.target.enabled&&r.target.progress.completedAt===undefined)){p.blocker='Waiting for workflow target';continue;}
  const step=p.kind==='purchase'?DAY:productionStep(w);
  p.next=w.time+step;
  const close=targetAccessScope(w,p.targetId);
  try{
   if(p.kind==='purchase'){
    let q=Math.max(0,p.target-purchasingStock(w,p.item));
    if(q<1e-8){p.blocker='Stock target satisfied';continue;}
    if(w.cash===null)throw new Error('Earth purchasing ended with retirement');
    const used=w.offerYear===Math.floor(w.time/YEAR)?(w.offerUsed[p.item]??0):0;
    q=Math.min(q,Math.max(0,w.cash-p.cashFloor)/runtimeOffers[p.item].price,Math.max(0,runtimeOffers[p.item].yearly-used));
    if(items[p.item]?.discrete)q=Math.floor(q);
    if(q<1e-8)throw new Error('Waiting for cash above reserve or annual seller allowance');
    const item=p.item;purchaseAtomic(w,'earth',item,q);
    p=w.supplyPolicies!.find(v=>v.id===candidate.id)!;p.quantity+=q;p.executions++;p.blocker='';
   }else{
    if(w.batches.some(b=>running(b)&&b.supplyPolicyId===p.id)){p.blocker='Filling batch underway';continue;}
    if(p.remaining!==undefined&&p.remaining<1e-8){p.blocker='Order admitted';continue;}
    const hours=step/3600,free=available(w,p.location),workshops=Math.min(p.lanes,Math.floor(free['repair-unit']??0));
    if(workshops<1)throw new Error('Waiting for a free transfer workshop');
    const budget=functionBudget(w,p.location),power=Math.min(workshops*100000,budget['electric-power']??0,budget['heat-rejection']??0);
    if(power<=0)throw new Error('Waiting for transfer power and cooling');
    const q=Math.min(power*step/1e6,Math.max(0,p.target-filledStock(w,p)),p.batchKg*hours,Math.max(p.batchKg,workshops*360*hours),p.remaining??Infinity,
      (free[p.design]??0)*tankMap[p.design].capacity[p.material],p.buy?Infinity:contents(free,p.material));
    if(q<1e-8){p.blocker=filledStock(w,p)+1e-8>=p.target?'Stock target satisfied':'Waiting for empty receiving shells or local material';continue;}
    // Group hourly allowances without changing the physical 1 MJ/kg cost or
    // 100 kW/workshop rate. Outputs remain unavailable until transfer finishes.
    const lanes=Math.min(workshops,Math.max(1,Math.ceil(q/(360*hours))));
    const order=p;
    transferAtomic(w,d=>{
      assertQueuedInputs(d,order.location,{[order.material]:q,[order.design]:Math.ceil(q/tankMap[order.design].capacity[order.material])});
      // Completed target vessels are not feedstock for their own replenishment.
      const held=Object.entries(d.inventories[order.location]).filter(([id])=>{const t=tankInfo(id);return t?.design.id===order.design&&t.material===order.material;});
      for(const [id,n] of held)add(d.inventories[order.location],id,-n);
      fillVessels(d,order.location,order.design,order.material,q,order.buy,lanes);
      for(const [id,n] of held)add(d.inventories[order.location],id,n);
const b=d.batches[d.batches.length-1];b.supplyPolicyId=order.id;b.supplyQuantity=q;},order.location);
    p=w.supplyPolicies!.find(v=>v.id===candidate.id)!;if(p.kind==='fill'&&p.remaining!==undefined)p.remaining=Math.max(0,p.remaining-q);p.quantity+=q;p.executions++;p.blocker='';
   }
  }catch(e){p=w.supplyPolicies!.find(v=>v.id===candidate.id)!;p.blocker=(e as Error).message;}finally{close();}
 }
}
