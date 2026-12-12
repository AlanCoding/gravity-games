/** A bounded import-led alternative, expressed only through existing route Targets. */
import {makeTarget} from './targets';
import {setRouteTarget} from './route-targets';
import {criticalFreight} from './growing-freight';
import type {World} from './state';
export function configureImportLedFreight(w:World){
 const find=(name:string)=>{const s=w.schedules.find(s=>s.name===`Growth · ${name}`);if(!s?.target)throw new Error('Configure the Planet B workflow first');return s;};
 const upstream=find('LEO freight and propellant'),ferry=find('ship delivery'),mars=find('Mars freight');
 // Retain node identity/dependencies; edits affect future flights only.
 const replace=(s:typeof upstream,composition:Record<string,number>,mode:Parameters<typeof makeTarget>[3])=>{
  const old=s.target!,t=makeTarget(w,old.name,composition,mode);t.id=old.id;t.workflow=old.workflow;t.condition=old.condition;setRouteTarget(w,s.id,t);
 };
 upstream.priority=90;
 replace(upstream,{...Object.fromEntries(Object.entries(criticalFreight).map(([id,q])=>[id,q*100000/14])),'liquid-oxygen':940000,methane:262000},{kind:'Grow'});
 ferry.priority=30;replace(ferry,{starbarge:64},{kind:'Maintain',scale:1});
 // Only send full-size cargoes; the upstream fuel ratio covers the fixed tank maximum.
 mars.minimumPayloadCapacityKg=100000;mars.minimumPayloadKg=100000;
 return {upstream:upstream.id,ferry:ferry.id,mars:mars.id};
}
