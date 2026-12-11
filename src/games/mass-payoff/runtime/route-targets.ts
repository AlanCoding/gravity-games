import {targetAmounts,completeTarget,type Target} from './targets';
import {contents} from './materials';
import type {World,Schedule,Flight} from './state';
/** Stock still needed at this origin for finite deliveries; in-flight cargo is
 * already owned by its flight and must not be retained a second time. */
export function finiteExportStock(w:World,location:string){
 const stock:Record<string,number>={};
 for(const s of w.schedules){const t=s.target;if(s.plan.origin!==location||!s.enabled||!t?.enabled||t.mode.kind!=='Once'||t.progress.completedAt!==undefined)continue;
  for(const [item,q] of Object.entries(targetAmounts(t))){const incoming=w.flights.filter(f=>f.scheduleId===s.id&&!f.arrived).reduce((n,f)=>n+contents(f.plan.cargo,item),0);stock[item]=(stock[item]??0)+Math.max(0,q-(t.progress.completed[item]??0)-incoming);}
 }
 return stock;
}
/** A finite target credits arrivals, never departures or later inventory consumption. */
export function routeTargetRules(w:World,s:Schedule){
 const t=s.target;if(!t)return;
 if(!t.enabled||t.progress.completedAt!==undefined){s.enabled=false;return;}
 const amounts=targetAmounts(t);
 s.rules=Object.entries(amounts).map(([item,q])=>{
  if(t.mode.kind==='Maintain')return {item,priority:0,target:q};
  if(t.mode.kind==='Grow')return {item,priority:0};
  const incoming=w.flights.filter(f=>f.scheduleId===s.id&&!f.arrived).reduce((n,f)=>n+contents(f.plan.cargo,item),0);
  return {item,priority:0,cap:Math.max(0,q-(t.progress.completed[item]??0)-incoming)};
 });
}
export function creditRouteTarget(w:World,f:Flight){
 const s=w.schedules.find(s=>s.id===f.scheduleId),t=s?.target;if(!t||t.progress.completedAt!==undefined||t.mode.kind==='Maintain'||t.mode.kind==='Reserve')return;
 for(const id of Object.keys(t.composition))t.progress.completed[id]=(t.progress.completed[id]??0)+contents(f.plan.cargo,id)+(!f.plan.returnToOrigin?(f.craft[id]??0):0);
 const amounts=targetAmounts(t);
 if(t.mode.kind==='Grow'){
  const rows=Object.entries(amounts).filter(([,q])=>q>0);
  const cycles=rows.length?Math.floor(Math.min(...rows.map(([id,q])=>(t.progress.completed[id]??0)/q))+1e-9):0;
  if(cycles>0){for(const [id,q] of rows)t.progress.completed[id]=Math.max(0,(t.progress.completed[id]??0)-cycles*q);t.progress.cycles=(t.progress.cycles??0)+cycles;}
 }else if(Object.entries(amounts).every(([id,q])=>(t.progress.completed[id]??0)+1e-8>=q)){completeTarget(w,t);s!.enabled=false;}
}
export function setRouteTarget(w:World,id:string,target:Target){
 if(['Reserve','Reduce','Gate'].includes(target.mode.kind))throw new Error('Reserve and Reduce belong to a location');
 const s=w.schedules.find(s=>s.id===id);if(!s)throw new Error('Unknown route');s.target=structuredClone(target);if(s.target.mode.kind==='Grow')s.target.progress.scale=1;s.enabled=true;s.next=w.time;routeTargetRules(w,s);
}
