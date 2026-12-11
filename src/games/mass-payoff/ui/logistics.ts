import { locations } from '../data/catalog';
import { available, type World, type JourneyPlan } from '../runtime/state';
import { journeyRoutes, cargoAllowance, compileJourney } from '../runtime/transport';
import { contents } from '../runtime/materials';
import { definition, isFluid, massOf, tankInfo } from '../runtime/content';
import { Q, min, ceilDiv, type Ledger } from '../runtime/exact';

export interface MapRoute { from:string; to:string; dv:number|null; days:number; note:string; window?:number }
// Only executable runtime routes belong on the flight map. The older catalog
// also contains speculative routes, and must not imply that those can be flown.
export const mapRoutes:MapRoute[] = [
  ...journeyRoutes.map(r=>r.from==='leo'&&r.to==='mars'?{...r,dv:4500,note:'Starhauler atmospheric entry envelope: 4.5 km/s propulsive. Unshielded Frostfire: 10.1 km/s.'}:r),
  {from:'earth',to:'leo',dv:null,days:.1,note:'Fixed staged launch: 4,600 t propellant. A single delta-v does not describe this envelope.'},
  {from:'leo',to:'earth',dv:250,days:.1,note:'Starhauler heat shield, deorbit and landing reserve.'},
];
const allowanceCache = new Map<string,number>();
function allowance(from:string,to:string,craft:string) {
  const key=`${from}:${to}:${craft}`;
  if(!allowanceCache.has(key)) allowanceCache.set(key,cargoAllowance({origin:from,destination:to,craft,returnToOrigin:false,cargo:{},buyInputs:true}));
  return allowanceCache.get(key)!;
}
export interface SupplyLeg { from:string; to:string; craft:string; limit:number }
export function supplyPath(w:World,from:string,to:string,minimumMass:number):SupplyLeg[]|undefined {
  if(from===to)return [];
  const queue:{at:string;legs:SupplyLeg[]}[]=[{at:from,legs:[]}],seen=new Set([from]);
  for(let i=0;i<queue.length;i++) {
    const current=queue[i],free=available(w,current.at);
    for(const route of mapRoutes.filter(r=>r.from===current.at)) {
      if(seen.has(route.to))continue;
      const craft=['starbarge','frostfire'].sort((a,b)=>Number((free[b]??0)>(free[a]??0))-Number((free[b]??0)<(free[a]??0)))
        .find(c=>allowance(route.from,route.to,c)>=minimumMass);
      if(!craft)continue;
      const legs=[...current.legs,{from:route.from,to:route.to,craft,limit:allowance(route.from,route.to,craft)}];
      if(route.to===to)return legs;
      seen.add(route.to);queue.push({at:route.to,legs});
    }
  }
  return undefined;
}
export interface SupplyOption {
  from:string; available:number; cargoItem?:string; cargoQuantity?:number;
  delivered?:number; legs?:SupplyLeg[]; plan?:JourneyPlan;
  status:'ready'|'staging'|'setup'|'unreachable'; reason:string;
}
/** A read-only first-load proposal. Fluids travel in owned, whole filled shells.
 * Available stock excludes all committed jobs and resident-support floors. */
function supplyKeys(stock:Ledger,item:string,element?:string):string[] {
  return Object.keys(stock).filter(key=>{
    if(stock[key]<=0)return false;
    const tank=tankInfo(key),material=tank?.fill?tank.material:key;
    if(element){const form=definition(material);return form.kind==='material-form'&&Object.keys(form.composition).length===1&&form.composition[element]===1;}
    return isFluid(item)?tank?.material===item:key===item;
  }).sort((a,b)=>massOf(a,Q)<massOf(b,Q)?-1:1);
}
export function supplyQuantity(stock:Ledger,item:string,element?:string):number {
  if(!element)return contents(stock,item);
  return supplyKeys(stock,item,element).reduce((q,key)=>q+(tankInfo(key)?.fill? tankInfo(key)!.fill*stock[key]/Q:stock[key]),0);
}
export function supplyOptions(w:World,destination:string,item:string,requested:number,element?:string):SupplyOption[] {
  if(requested<=0)return [];
  const result:SupplyOption[]=[];
  for(const location of locations) {
    if(location.id===destination||location.travelAllowed===false)continue;
    const free=available(w,location.id),quantity=supplyQuantity(free,item,element);if(quantity<=0)continue;
    const candidates=supplyKeys(free,item,element);
    let option:SupplyOption={from:location.id,available:quantity,status:'unreachable',reason:'No modeled route can carry this Item. Large equipment may need construction at the destination.'};
    for(const cargoItem of candidates) {
      if(definition(cargoItem).specialRule||definition(cargoItem).populationGroup)continue;
      const step=definition(cargoItem).discrete?Q:1;
      const legs=supplyPath(w,location.id,destination,massOf(cargoItem,step));
      if(!legs?.length)continue;
      const limit=legs.reduce((m,l)=>min(m,l.limit),legs[0].limit),tank=tankInfo(cargoItem);
      const desired=tank?.fill?ceilDiv(requested,tank.fill)*Q:requested;
      const fit=(limit*Q/massOf(cargoItem,Q))/step*step;
      const cargoQuantity=min(free[cargoItem]??0,min(desired,fit));if(cargoQuantity<=0)continue;
      const plan:JourneyPlan={origin:location.id,destination:legs[0].to,craft:legs[0].craft,returnToOrigin:false,cargo:{[cargoItem]:cargoQuantity},buyInputs:true};
      let status:SupplyOption['status']=legs.length===1?'ready':'staging';
      let reason=legs.length===1?'First load is ready to dispatch.':`${legs.length} legs. First load ready; later legs need their own craft, fuel and departure window.`;
      try { compileJourney(w,plan); } catch(e) { status='setup';reason=(e as Error).message; }
      option={from:location.id,available:quantity,cargoItem,cargoQuantity,delivered:tank?.fill?tank.fill*cargoQuantity/Q:cargoQuantity,legs,plan,status,reason};
      // Prefer a load that can really leave now over a lighter but blocked shell.
      if(status!=='setup')break;
    }
    result.push(option);
  }
  const rank={ready:0,staging:1,setup:2,unreachable:3};
  return result.sort((a,b)=>rank[a.status]-rank[b.status]||a.from.localeCompare(b.from));
}
