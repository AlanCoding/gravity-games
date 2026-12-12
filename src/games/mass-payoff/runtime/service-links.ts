import type {World} from './state';

/** Power is a flow, not cargo or inventory. Hardware remains ordinary Items. */
export interface ServiceLink {id:string;source:string;destination:string;watts:number;enabled:boolean}
export const powerLinks=[['leo','earth'],['mars-orbit','mars'],['llo','moon-equator'],['llo','moon-pole']] as const;
export const beamModel={transmitterW:10e6,receiverW:8e6,transmitterEfficiency:.8,receiverEfficiency:.8};
export function validateServiceLinks(w:World){
 const ids=new Set<string>();
 for(const l of w.serviceLinks??[]){
  if(!l.id||ids.has(l.id)||typeof l.enabled!=='boolean'||!Number.isFinite(l.watts)||l.watts<0||!powerLinks.some(([a,b])=>a===l.source&&b===l.destination))throw new Error('Invalid power link');
  ids.add(l.id);
 }
}
export function setPowerLink(w:World,source:string,destination:string,watts:number){
 const link={id:`power:${source}:${destination}`,source,destination,watts,enabled:true};
 validateServiceLinks({...w,serviceLinks:[link]});
 w.serviceLinks=(w.serviceLinks??[]).filter(l=>l.id!==link.id);w.serviceLinks.push(link);
 return link.id;
}
export function allocatePowerLinks(w:World,native:(loc:string)=>Record<string,number>){
 const txEfficiency=beamModel.transmitterEfficiency,rxEfficiency=beamModel.receiverEfficiency,txLoss=1-txEfficiency,rxLoss=txEfficiency*(1-rxEfficiency);
 const budgets=new Map<string,Record<string,number>>(),deltas:Record<string,Record<string,number>>={};
 const transmitters=new Map<string,number>(),receivers=new Map<string,number>();
 const budget=(loc:string)=>{if(!budgets.has(loc))budgets.set(loc,{...native(loc)});return budgets.get(loc)!;};
 const change=(loc:string,key:string,n:number)=>{const d=deltas[loc]??={};d[key]=(d[key]??0)+n;};
 const flows=(w.serviceLinks??[]).filter(l=>l.enabled).map(l=>{
  const a=budget(l.source),b=budget(l.destination);
  const tx=transmitters.get(l.source)??(w.inventories[l.source]['online-power-transmitter']??0)*beamModel.transmitterW;
  const rx=receivers.get(l.destination)??(w.inventories[l.destination]['online-power-receiver']??0)*beamModel.receiverW;
  const input=Math.max(0,Math.min(l.watts,tx,rx/txEfficiency,a['electric-power']??0,(a['heat-rejection']??0)/txLoss,(b['heat-rejection']??0)/rxLoss));
  const received=input*txEfficiency*rxEfficiency;
  transmitters.set(l.source,tx-input);receivers.set(l.destination,rx-input*txEfficiency);
  a['electric-power']=(a['electric-power']??0)-input;a['heat-rejection']=(a['heat-rejection']??0)-input*txLoss;b['heat-rejection']=(b['heat-rejection']??0)-input*rxLoss;
  // Received power is deliberately not added to native budgets: no forwarding
  // or circular amplification. Existing process claims precede discretionary links.
  change(l.source,'electric-power',-input);change(l.source,'heat-rejection',-input*txLoss);
  change(l.destination,'electric-power',received);change(l.destination,'heat-rejection',-input*rxLoss);
  return {...l,inputW:input,receivedW:received};
 });
 return {deltas,flows};
}
