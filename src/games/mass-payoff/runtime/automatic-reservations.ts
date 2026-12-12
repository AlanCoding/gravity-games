/** Material claims, not workflow nodes or executable batches. */
import {items,recipes,type Recipe} from '../data/catalog';
import {defaultElementForms} from '../data/forms';
import {available,nextId,reserved,type World} from './state';
import {contents} from './materials';
import {definition,isFluid,tankInfo} from './content';
import {targetAmounts,type Target} from './targets';
import {projectedQuantity} from './inventory-targets';
import {allocateReservation,subtractTargetReservations} from './target-reservations';
import {subtractRobotClaim} from './pools';
import type {Ledger} from './exact';
export interface AutomaticReservation {
 id:string; origin:'Automatic'; location:string; ownerTargetId:string; recipeId:string;
 batchCount:number; requestedInputs:Ledger; heldInputs:Ledger; createdAt:number;
}
export interface ProductionAccess {location:string;recipeId?:string;essential?:boolean;limits?:Ledger}
export function directInputs(r:Recipe,count=1):Ledger{
 const bill=Object.fromEntries(Object.entries(r.inputs).map(([id,q])=>[id,q*count]));
 for(const [el,q] of Object.entries(r.elementInputs)){const id=defaultElementForms[el];bill[id]=(bill[id]??0)+q*count;}return bill;
}
export function wholeOutputEligible(w:World,loc:string,t:Target,r:Recipe){
 if(!t.enabled||!['Grow','Maintain'].includes(t.mode.kind)||t.progress.completedAt!==undefined)return false;
 const goals=targetAmounts(t),discrete=Object.entries(r.outputs).filter(([id])=>items[id]?.discrete);
 return discrete.length>0&&discrete.every(([id,q])=>goals[id]!==undefined&&goals[id]-projectedQuantity(w,loc,id,true)+1e-8>=q);
}
export function findAutomaticReservation(w:World,loc:string,targetId:string,recipeId:string){return w.automaticReservations?.find(r=>r.location===loc&&r.ownerTargetId===targetId&&r.recipeId===recipeId);}
/** Called only after an unsuccessful admission, with a demonstrated input shortfall. */
export function reserveFailedWholeOutput(w:World,loc:string,t:Target,r:Recipe){
 if(!wholeOutputEligible(w,loc,t,r)||findAutomaticReservation(w,loc,t.id,r.id))return;
 const bill=directInputs(r),free=available(w,loc);
 if(Object.entries(bill).some(([id,q])=>/^(broken|worn)-/.test(id)&&contents(free,id)<q))return;
 if(!Object.entries(bill).some(([id,q])=>contents(free,id)+1e-8<q))return;
 (w.automaticReservations??=[]).push({id:nextId(w,'reservation'),origin:'Automatic',location:loc,ownerTargetId:t.id,recipeId:r.id,batchCount:1,requestedInputs:bill,heldInputs:{},createdAt:w.time});
}
export function removeAutomaticReservation(w:World,id:string){if(w.automaticReservations)w.automaticReservations=w.automaticReservations.filter(r=>r.id!==id);}
/** Claims stay in inventory. Priority spending/wear can reduce them, never duplicate them. */
export function reconcileAutomaticReservations(w:World){
 if(!w.automaticReservations?.length)return;
 w.automaticReservations=w.automaticReservations.filter(a=>{const t=w.locationPlans?.[a.location]?.targets.find(t=>t.id===a.ownerTargetId),r=recipes.find(r=>r.id===a.recipeId);return !!t&&!!r&&wholeOutputEligible(w,a.location,t,r)&&w.locationItems[`${a.location}|${r.actorItem}`]?.autoEnabled!==false;});
 const stocks:Record<string,Ledger>={};
 for(const a of w.automaticReservations){
  let stock=stocks[a.location];
  if(!stock){stock=stocks[a.location]={...w.inventories[a.location]};for(const [id,q] of Object.entries(reserved(w,a.location))){if(id==='robot')subtractRobotClaim(stock,q);else stock[id]=Math.max(0,(stock[id]??0)-q);}subtractTargetReservations(w,a.location,stock);}
  for(const [id,q] of Object.entries(a.heldInputs)){const held=Math.min(q,Math.max(0,stock[id]??0));if(held>1e-10)a.heldInputs[id]=held;else delete a.heldInputs[id];stock[id]=Math.max(0,(stock[id]??0)-held);}
 }
}
/** Equal capped shares of one input. No upstream requests or recipe traversal. */
export function equalShares(pool:number,needs:number[]){
 const shares=needs.map(()=>0);let remaining=needs.map((_,i)=>i),left=Math.max(0,pool);
 while(remaining.length&&left>1e-10){const share=left/remaining.length;let spent=0;const next:number[]=[];
  for(const i of remaining){const q=Math.min(share,Math.max(0,needs[i]-shares[i]));shares[i]+=q;spent+=q;if(needs[i]-shares[i]>1e-10)next.push(i);}if(spent<=1e-10)break;left-=spent;remaining=next;
 }return shares;
}
export interface InputRequest {key:string;bill:Ledger;reservationId?:string}
/** Recompute against unspent stock as each request leaves the admission roll-call.
 * Failed/underfilled ordinary work leaves its unused share for subsequent work. */
export function inputShare(w:World,loc:string,requests:InputRequest[],key:string):Ledger{
 const previous=w.productionAccess;delete w.productionAccess;const free=available(w,loc);w.productionAccess=previous;
 const index=requests.findIndex(r=>r.key===key);if(index<0)return {};
 return Object.fromEntries(Object.keys(requests[index].bill).map(id=>[id,equalShares(contents(free,id),requests.map(r=>r.bill[id]??0))[index]]));
}
export function fundAutomaticReservation(w:World,a:AutomaticReservation,grant:Ledger){
 const previous=w.productionAccess;delete w.productionAccess;const free=available(w,a.location);w.productionAccess=previous;
 const bounded=Object.fromEntries(Object.entries(grant).map(([id,q])=>[id,Math.max(0,Math.min(q,(a.requestedInputs[id]??0)-contents(a.heldInputs,id)))]));
 for(const [id,q] of Object.entries(bounded))if(!isFluid(id)&&definition(id).discrete)bounded[id]=Math.floor(q+1e-9);
 const claim=allocateReservation(free,bounded);for(const [id,q] of Object.entries(claim))a.heldInputs[id]=(a.heldInputs[id]??0)+q;
}
export function validateAutomaticReservations(w:World){
 if(w.automaticReservations!==undefined&&!Array.isArray(w.automaticReservations))throw new Error('Invalid automatic reservations');
 const ids=new Set<string>(),owners=new Set<string>(),held:Record<string,Ledger>={};
 for(const a of w.automaticReservations??[]){
  const r=recipes.find(r=>r.id===a.recipeId),t=w.locationPlans?.[a.location]?.targets.find(t=>t.id===a.ownerTargetId),key=`${a.location}|${a.ownerTargetId}|${a.recipeId}`;
  if(a.origin!=='Automatic'||!a.id||ids.has(a.id)||owners.has(key)||!r||!t||!['Grow','Maintain'].includes(t.mode.kind)||a.batchCount!==1||!Number.isFinite(a.createdAt)||a.createdAt<0)throw new Error('Invalid automatic reservation owner');
  ids.add(a.id);owners.add(key);const bill=directInputs(r);if(JSON.stringify(Object.entries(bill).sort())!==JSON.stringify(Object.entries(a.requestedInputs??{}).sort()))throw new Error('Invalid automatic reservation bill');
  for(const [id,q] of Object.entries(a.heldInputs??{})){if(!Number.isFinite(q)||q<0||definition(id).discrete&&!Number.isInteger(q))throw new Error('Invalid held reservation quantity');const material=tankInfo(id)?.material||id;if(!bill[material])throw new Error('Unrelated held reservation input');const s=held[a.location]??={};s[id]=(s[id]??0)+q;}
  for(const [id,q] of Object.entries(bill))if(!isFluid(id)&&contents(a.heldInputs,id)>q+1e-7)throw new Error('Automatic reservation exceeds its bill');
 }
 for(const [loc,stock] of Object.entries(held)){const busy=reserved(w,loc);for(const [id,q] of Object.entries(stock))if(q>(w.inventories[loc][id]??0)-(busy[id]??0)+1e-7)throw new Error('Automatic reservations exceed available inventory');}
}
