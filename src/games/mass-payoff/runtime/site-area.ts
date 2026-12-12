/** Installed capacity has physical area. Stored equipment does not occupy deployed
 * array area. Low orbit and surface share a body's collector/radiator envelope. */
import {stationaryIndustry} from '../data/stationary';
import {items,locations,recipes} from '../data/catalog';
import type {World} from './state';
import type {Ledger} from './exact';
export type AreaKind='solar'|'radiator'|'ground';
export const earthLandAllowanceM2=1e12; // authored purchasable land: one million km²
export const bodyRadiiM:Record<string,number>={earth:6371000,moon:1737400,mars:3389500,mercury:2439700,venus:6051800,ceres:469700,vesta:262700,eros:8400,bennu:245,ryugu:448,phobos:11080,psyche:111000,jupiter:69911000,saturn:58232000,uranus:25362000,neptune:24622000};
export function areaDomain(loc:string){
 if(['earth','leo','scoop-orbit'].includes(loc))return 'earth';if(['moon-equator','moon-pole','llo'].includes(loc))return 'moon';if(['mars','mars-orbit'].includes(loc))return 'mars';
 if(loc.endsWith('-orbit')&&bodyRadiiM[loc.slice(0,-6)])return loc.slice(0,-6);
 return locations.find(l=>l.id===loc)?.bodyId??loc;
}
const footprint:Record<string,number>={factory:1000,refinery:5000,'chip-fab':100000,'chemical-plant':2000,separator:1000,'vacuum-pv-fabricator':1000,'launch-pad':1e6,'mass-driver':1e6,'online-lunar-sling':1e8,'robot-repair-factory':1000,'repair-unit':1000,'refurbishment-bay':10000,'civil-services-complex':100000};
export function itemArea(id:string,loc:string):Record<AreaKind,number>{
 const i=items[id],base=i?.offlineId??id,surface=locations.find(l=>l.id===loc)?.gravityMps2!>0;
 const deployed=!!(i?.online||i?.offlineId);
 const satellite=id.replace(/^broken-/, '');
 const integral=!surface&&['internet-satellite','ai-satellite','question-satellite'].includes(satellite)?recipes.find(r=>r.id===`build-${satellite}`)?.inputs:undefined;
 const solar=(integral?.['solar-array']??0)+(deployed?(base==='solar-array'?1:base==='lunar-solar-array'?.5:base==='scoop-diver'?400000:0):0);
 const radiator=(integral?.radiator??0)*.5+(deployed?(['radiator','lunar-radiator'].includes(base)?.5:base==='scoop-diver'?117955:0):0);
 const ground=surface?(footprint[id.replace(/^broken-/, '')]??footprint[base]??(i&&(stationaryIndustry(id)||deployed&&base.endsWith('-habitat'))?i.kgPerUnit/500:0))+solar+radiator:0;
 return {solar,radiator,ground};
}
const kinds:AreaKind[]=['solar','radiator','ground'];
function area(stock:Ledger,loc:string){const v={solar:0,radiator:0,ground:0};for(const [id,q] of Object.entries(stock)){const a=itemArea(id,loc);for(const k of kinds)v[k]+=q*a[k];}return v;}
export function siteArea(w:World,loc:string){
 const domain=areaDomain(loc),radius=bodyRadiiM[domain],sphere=radius?4*Math.PI*radius**2:Infinity;
 const limits={solar:sphere,radiator:sphere,ground:domain==='earth'?earthLandAllowanceM2:sphere},used={solar:0,radiator:0,ground:0};
 const include=(stock:Ledger,at:string)=>{if(areaDomain(at)!==domain)return;const a=area(stock,at);for(const k of kinds)used[k]+=a[k];};
 for(const [at,stock] of Object.entries(w.inventories))include(stock,at);
 for(const b of w.batches)if((b.status??'running')==='running'&&areaDomain(b.location)===domain){const a=area(b.inputs,b.location),z=area(b.outputs,b.location);for(const k of kinds)used[k]+=Math.max(a[k],z[k]);}
 for(const f of w.flights)if(!f.arrived)include(f.cargo,f.plan.destination);
 return {domain,limits,used};
}
/** Check a transaction before its inputs leave stock. Capacity is reserved for
 * construction WIP and inbound cargo, so concurrent projects cannot overbook. */
export function assertAreaRoom(w:World,loc:string,inputs:Ledger,outputs:Ledger,inputLocation=loc){
 const a=area(inputs,inputLocation),b=area(outputs,loc);if(!kinds.some(k=>b[k]>a[k]))return;
 const s=siteArea(w,loc);for(const k of kinds)if(b[k]>a[k]&&s.used[k]+b[k]-a[k]>s.limits[k]*(1+1e-12))throw new Error(`${s.domain} ${k} area limit: ${s.used[k].toPrecision(4)} / ${s.limits[k].toPrecision(4)} m² committed`);
}
