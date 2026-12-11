import { items,locations } from './catalog';
export interface PayloadRule { item:string; priority:number; maxUnits?:number }
export type LaunchTrigger = {kind:'when-full'} | {kind:'interval';seconds:number};
/** Configuration for repeated batch loading; priority here ranks cargo, not competing services. */
export interface BatchLoading { payloads:PayloadRule[]; trigger:LaunchTrigger }
/** Configuration records contain no inventory. A dispatch creates a separate physical mission. */
export interface TransportService {
  id: string;
  presetId: string;
  mode: 'manual' | 'automatic';
  vehicle: string;
  stops: string[];
  requestedVehicles: number;
  /** Per-flight loading manifest, not a maintained location inventory target. */
  cargoTarget: Record<string,number>;
  loading?: BatchLoading;
  priority: number;
}
export const servicePresets = [
  {id:'customer-launch',label:'Commercial launch',vehicle:'starbarge',stops:['earth','leo','earth']},
  {id:'satellite-deployment',label:'Deploy satellites',vehicle:'starbarge',stops:['earth','leo','earth']},
  {id:'lunar-freight',label:'Lunar freight',vehicle:'starbarge',stops:['industrial-orbit','heo','llo','moon-equator','llo','heo','industrial-orbit']},
  {id:'scoop-pickup',label:'Collect nitrogen and oxygen',vehicle:'sol-invictus',stops:['industrial-orbit','scoop-orbit','industrial-orbit']},
];
// These helpers accept only the control list: deletion cannot destroy or cancel a physical mission.
export function addService(services: readonly TransportService[], service: TransportService): TransportService[] {
  if(services.some(s=>s.id===service.id)||!service.id||!Number.isInteger(service.requestedVehicles)||service.requestedVehicles<1)throw new Error('Invalid service');
  return [...services,{...service,stops:[...service.stops],cargoTarget:{...service.cargoTarget},
    ...(service.loading?{loading:{trigger:{...service.loading.trigger},payloads:service.loading.payloads.map(rule=>({...rule}))}}:{})}];
}
export function deleteService(services: readonly TransportService[], id: string): TransportService[] {
  return services.filter(service=>service.id!==id);
}

/** The shared dispatch request is validated and committed by the physical mission engine. */
export interface DispatchRequest {
  requestId:string; sourceServiceId:string|null; vehicle:string; vehicleCount:number;
  stops:string[]; cargo:Record<string,number>;
  contractCargo: {contractId:string;payloadItem:string;units:number}[];
}
export function serviceDispatchRequest(service:TransportService,loadContext?:{available:Record<string,number>;payloadKg:number}):DispatchRequest {
  if(service.stops.some(id=>locations.find(l=>l.id===id)?.travelAllowed===false))throw new Error('Accounting locations cannot be travel destinations');
  if(service.loading&&!loadContext)throw new Error('Batch loading requires current inventory and a validated payload budget');
  if(service.loading&&Object.keys(service.cargoTarget).length)throw new Error('Choose a fixed manifest or batch loading');
  const cargo=service.loading?previewBatchLoad(service.loading,loadContext!.available,loadContext!.payloadKg).cargo:{...service.cargoTarget};
  return {requestId:service.id,sourceServiceId:service.id,vehicle:service.vehicle,vehicleCount:service.requestedVehicles,stops:[...service.stops],cargo,contractCargo:[]};
}

/** Read-only loading preview. The mission compiler still validates propulsion, tags and fleet.
 * Equal cargo priority uses displayed rule order. Whole Items that do not fit are skipped.
 * Interval scheduling and reservation/dispatch are runtime work, not performed here.
 */
export function previewBatchLoad(loading:BatchLoading,available:Record<string,number>,payloadKg:number) {
  if(!Number.isFinite(payloadKg)||payloadKg<=0)throw new Error('Invalid payload capacity');
  if(loading.trigger.kind==='interval'&&(!Number.isFinite(loading.trigger.seconds)||loading.trigger.seconds<=0))throw new Error('Invalid launch interval');
  const cargo:Record<string,number>={},seen=new Set<string>();let remainingKg=payloadKg;
  const rules=loading.payloads.map((rule,index)=>({...rule,index})).sort((a,b)=>b.priority-a.priority||a.index-b.index);
  for(const rule of rules) {
    const item=items[rule.item],stock=available[rule.item]??0;
    if(!item||item.kind==='special'&&item.specialRule!=='commercial-payload'||seen.has(rule.item)||!Number.isFinite(rule.priority)||!Number.isFinite(stock)||stock<0||(item.discrete&&!Number.isSafeInteger(stock)))throw new Error('Invalid payload rule');
    seen.add(rule.item);
    if(rule.maxUnits!==undefined&&(!Number.isFinite(rule.maxUnits)||rule.maxUnits<0||(item.discrete&&!Number.isSafeInteger(rule.maxUnits))))throw new Error('Invalid load cap');
    const fit=remainingKg/item.kgPerUnit;
    const quantity=Math.min(stock,rule.maxUnits??stock,item.discrete?Math.floor(fit):fit);
    if(quantity>0){cargo[rule.item]=quantity;remainingKg=Math.max(0,remainingKg-quantity*item.kgPerUnit);}
  }
  return {cargo,loadedKg:payloadKg-remainingKg,remainingKg};
}
/** No persistent service is inserted; both journeys use the same subsequent dispatch pipeline. */
export function excursionRequest(id:string,vehicle:string,origin:string,destination:string,cargo:Record<string,number>={}):DispatchRequest {
  if(!id || origin===destination)throw new Error('Invalid excursion');
  const temporary:TransportService={id,presetId:'excursion',mode:'manual',vehicle,stops:[origin,destination],requestedVehicles:1,cargoTarget:cargo,priority:0};
  return {...serviceDispatchRequest(temporary),sourceServiceId:null};
}

/** Untagged cargo and contract cargo are disjoint manifest entries; count both exactly once. */
export function dispatchPayloadKg(request:DispatchRequest):number {
  let total=0; const contracts=new Set<string>();
  const add=(id:string,quantity:number)=>{
    const item=items[id];
    if(!item || !Number.isFinite(quantity)||quantity<0||(item.discrete&&!Number.isInteger(quantity)))throw new Error('Invalid cargo');
    total+=quantity*item.kgPerUnit;
  };
  for(const [id,quantity] of Object.entries(request.cargo))add(id,quantity);
  for(const cargo of request.contractCargo){
    if(contracts.has(cargo.contractId))throw new Error('Duplicate contract allocation');
    contracts.add(cargo.contractId);add(cargo.payloadItem,cargo.units);
  }
  if(!Number.isFinite(total))throw new Error('Payload mass overflow');
  return total;
}
