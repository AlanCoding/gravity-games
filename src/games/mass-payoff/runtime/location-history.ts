/** Bounded daily census, not a per-item/per-event log. 13 thirty-day buckets.
 * Daily sampled means intentionally do not claim exact short-batch utilization. */
import {items,locations,recipes} from '../data/catalog';
import {canOperate} from '../data/environment';
import {definition} from './content';
import {functionBudget,powerExportBudget,running} from './production';
import {allocatePowerLinks} from './service-links';
import {reserved,DAY,type World} from './state';
export interface Census {samples:number;produced:Record<string,number>;consumed:Record<string,number>;imported:Record<string,number>;exported:Record<string,number>;owned:Record<string,number>;busy:Record<string,number>}
export interface HistoryBucket {day:number;locations:Record<string,Census>}
export interface LocationHistory {lastDay:number;buckets:HistoryBucket[]}
const actorItems=new Set(['robot','online-lunar-sling','mass-driver','online-orbital-catcher',...recipes.flatMap(r=>r.uses.flatMap(u=>u.kind==='use-item'?[u.item]:[]))]);
const add=(to:Record<string,number>,key:string,n:number)=>{if(n)to[key]=(to[key]??0)+n;};
export function locationCensus(w:World,loc:string,flows=allocatePowerLinks(w,l=>powerExportBudget(w,l)).flows):Census{
 const l=locations.find(l=>l.id===loc)!,result:Census={samples:1,produced:{},consumed:{},imported:{},exported:{},owned:{},busy:{}};
 const held=reserved(w,loc),net=functionBudget(w,loc);
 for(const [id,q] of Object.entries(w.inventories[loc])){
  if(q<=0)continue;const item=definition(id);
  if(item.kind==='equipment'&&(actorItems.has(id)||(held[id]??0)>0)){result.owned[id]=q;result.busy[id]=Math.min(q,held[id]??0);}
  if(!canOperate(item,l))continue;
  for(const p of item.provides)add(result.produced,p.function,q*p.amount*(p.scaling==='solar'?l.solarAvailability/l.solarDistanceAu**2:1));
 }
 for(const b of w.batches)if(b.location===loc&&running(b))for(const [id,q] of Object.entries(b.emits??{}))add(result.produced,id,q);
 for(const f of flows){if(f.source===loc)add(result.exported,'electric-power',f.inputW);if(f.destination===loc)add(result.imported,'electric-power',f.receivedW);}
 for(const id of new Set([...Object.keys(result.produced),...Object.keys(net),...Object.keys(result.imported)])){
  if(id==='gravity-area'&&l.gravityMps2>=1)continue;
  add(result.consumed,id,Math.max(0,(result.produced[id]??0)+(result.imported[id]??0)-(result.exported[id]??0)-(net[id]??0)));
 }
 return result;
}
export function recordLocationHistory(w:World){
 const day=Math.floor(w.time/DAY);if(w.locationHistory?.lastDay===day)return;
 const h=w.locationHistory??={lastDay:day,buckets:[]};h.lastDay=day;
 const bucketDay=Math.floor(day/30)*30;let b=h.buckets[h.buckets.length-1];
 if(!b||b.day!==bucketDay){b={day:bucketDay,locations:{}};h.buckets.push(b);h.buckets=h.buckets.filter(x=>x.day>=bucketDay-360).slice(-13);}
 const flows=allocatePowerLinks(w,l=>powerExportBudget(w,l)).flows;
 for(const loc of locations)if(loc.kind!=='accounting'&&Object.entries(w.inventories[loc.id]).some(([id,q])=>q>0&&items[id]?.kind==='equipment')){
  const c=locationCensus(w,loc.id,flows),old=b.locations[loc.id];if(!old){b.locations[loc.id]=c;continue;}old.samples++;
  for(const key of ['produced','consumed','imported','exported','owned','busy'] as const)for(const [id,q] of Object.entries(c[key]))add(old[key],id,q);
 }
}
export function historyMean(w:World,loc:string){
 const sum:Census={samples:0,produced:{},consumed:{},imported:{},exported:{},owned:{},busy:{}};
 for(const b of w.locationHistory?.buckets??[]){const c=b.locations[loc];if(!c)continue;sum.samples+=c.samples;for(const key of ['produced','consumed','imported','exported','owned','busy'] as const)for(const [id,q] of Object.entries(c[key]))add(sum[key],id,q);}
 const utilization=Object.fromEntries(Object.entries(sum.owned).map(([id,q])=>[id,q?Math.min(1,(sum.busy[id]??0)/q):0]));
 for(const key of ['produced','consumed','imported','exported'] as const)for(const id of Object.keys(sum[key]))sum[key][id]/=Math.max(1,sum.samples);
 return {...sum,utilization};
}
