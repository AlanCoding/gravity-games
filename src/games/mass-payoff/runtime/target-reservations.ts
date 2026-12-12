import type {World} from './state';
import type {Target} from './targets';
import type {Ledger} from './exact';
import {tankInfo,isFluid,definition} from './content';

export function allTargets(w:World){return [...Object.entries(w.locationPlans??{}).flatMap(([location,p])=>p.targets.map(target=>({target,location,schedule:undefined as World['schedules'][number]|undefined}))),...w.schedules.flatMap(schedule=>schedule.target?[{target:schedule.target,location:schedule.plan.origin,schedule}]:[])];}
function quantities(t:Target){const scale=t.mode.kind==='Grow'?t.progress.scale:t.mode.scale;return Object.fromEntries(Object.entries(t.composition).map(([id,q])=>[id,definition(id).discrete?Math.ceil(Math.max(t.minimum?.[id]??0,q*scale)-1e-9):Math.max(t.minimum?.[id]??0,q*scale)]));}
/** Claim whole physical vessels; a gas reservation never creates loose fluid,
 * a second partial tank, or fractional cargo shells. Earlier targets win. */
export function allocateReservation(stock:Ledger,amounts:Ledger):Ledger {
 const claim:Ledger={};
 for(const [id,amount] of Object.entries(amounts)){
  let left=amount;
  const keys=isFluid(id)?Object.keys(stock).filter(k=>tankInfo(k)?.material===id).sort((a,b)=>tankInfo(a)!.fill-tankInfo(b)!.fill||a.localeCompare(b)):[id];
  for(const key of keys){const per=isFluid(id)?tankInfo(key)!.fill:1;const q=Math.min(stock[key]??0,isFluid(id)?Math.ceil(Math.max(0,left)/per):Math.max(0,left));if(q){claim[key]=(claim[key]??0)+q;stock[key]-=q;left-=q*per;}if(left<=1e-8)break;}
 }
 return claim;
}
/** Input stock has already excluded active workers/process ownership. */
export function targetReservations(w:World,location:string,stock:Ledger,candidates=allTargets(w)){
 const rows:{target:Target;claim:Ledger}[]=[];
 for(const {target:t,location:loc} of candidates.sort((a,b)=>(a.target.reservationOrder??Infinity)-(b.target.reservationOrder??Infinity))){
  if((!t.enabled&&!(t.workflow&&t.workflow.activatedAt===undefined&&t.reservations))||t.progress.completedAt!==undefined)continue;
  const amounts={...t.reservations?.[location]};
  if(t.mode.kind==='Reserve'&&loc===location)for(const [id,q] of Object.entries(quantities(t)))amounts[id]=Math.max(amounts[id]??0,q);
  if(Object.keys(amounts).length)rows.push({target:t,claim:allocateReservation(stock,amounts)});
 }
 return rows;
}
export function subtractTargetReservations(w:World,location:string,stock:Ledger){
 if(w.productionAccess?.location===location&&w.productionAccess.essential)return;
 // Reduce has precedence over unspent claims, never over inputs already in a batch.
 if(w.targetAccess&&allTargets(w).some(({target:t})=>t.id===w.targetAccess&&t.mode.kind==='Reduce'&&t.enabled&&t.progress.completedAt===undefined))return;
 const candidates=allTargets(w).filter(({target:t,location:loc})=>(t.enabled||t.workflow&&t.workflow.activatedAt===undefined&&t.reservations)&&t.progress.completedAt===undefined&&(t.reservations?.[location]||t.mode.kind==='Reserve'&&loc===location));
 if(!candidates.length)return;
 const work={...stock};for(const {target,claim} of targetReservations(w,location,work,candidates))if(target.id!==w.targetAccess)for(const [id,q] of Object.entries(claim))stock[id]=Math.max(0,(stock[id]??0)-q);
}
/** Scope access to a single admission. Successful consumption spends the
 * inherited claim; failed transactions neither release nor consume it. */
export function targetAccessScope(w:World,id:string|undefined){
 const previous=w.targetAccess;
 // Nested quotes for the same owner must not debit the claim twice.
 if(!id||id===previous)return ()=>{};
 const t=allTargets(w).find(row=>row.target.id===id)?.target;
 const before=Object.fromEntries(Object.keys(t?.reservations??{}).map(loc=>[loc,{...w.inventories[loc]}]));
 w.targetAccess=id;
 return ()=>{try{const rows=allTargets(w);let current=rows.find(row=>row.target.id===id)?.target;
  // Zero-delay production may finish and hand off inside this admission. Debit
  // the transferred budget too, rather than reserving already-consumed inputs.
  while(current&&!current.reservations&&current.progress.completedAt!==undefined&&current.nextTargetId)current=rows.find(row=>row.target.id===current!.nextTargetId)?.target;
  for(const loc of Object.keys(before)){const amounts=current?.reservations?.[loc];if(!amounts)continue;for(const key of Object.keys(amounts)){
   const sum=(stock:Ledger)=>isFluid(key)?Object.entries(stock).reduce((n,[k,q])=>n+(tankInfo(k)?.material===key?tankInfo(k)!.fill*q:0),0):stock[key]??0;
   amounts[key]=Math.max(0,amounts[key]-Math.max(0,sum(before[loc])-sum(w.inventories[loc])));
  }}
 }finally{if(previous===undefined)delete w.targetAccess;else w.targetAccess=previous;}};
}
export function withTargetAccess<T>(w:World,id:string|undefined,operation:()=>T):T{
 const close=targetAccessScope(w,id);try{return operation();}finally{close();}
}

export function subtractAutomaticReservations(w:World,loc:string,stock:Ledger){
 const access=w.productionAccess;if(access?.location===loc&&access.essential)return;
 for(const a of w.automaticReservations??[])if(a.location===loc&&!(a.ownerTargetId===w.targetAccess&&a.recipeId===access?.recipeId))for(const [id,q] of Object.entries(a.heldInputs))stock[id]=Math.max(0,(stock[id]??0)-q);
 if(access?.location!==loc||!access.limits)return;
 const work={...stock},allow=allocateReservation(work,access.limits);
 for(const id of Object.keys(stock))if(access.limits[id]!==undefined||tankInfo(id)?.material&&access.limits[tankInfo(id)!.material]!==undefined)stock[id]=Math.min(stock[id],allow[id]??0);
}
