import {subtractTargetReservations,subtractAutomaticReservations} from './target-reservations';
import {normalizePools,validatePools,robotCount,subtractRobotClaim} from './pools';
import {installOnlineCatalog,onlineId} from './online-catalog';
import { economy, locations, items } from '../data/catalog';
import { populationScenario } from '../data/population';
import { initialContractPayloads } from '../data/contracts';
import { Q, exact, add, type Ledger, clone } from './exact';
import { isFluid, tankMap, tankKey, pruneItemTypes, dynamicItemTypes, definition, massOf, baseId, isRobot } from './content';
export type Job=ProcessBatch;
export interface BuildPriority {item:string;perScale:number;minimum?:number}
export interface ConstructionPolicy {settlementTarget?:number;enabled:boolean;preset:string;rows:BuildPriority[];next:number;scale:number;blockers:Record<string,string>;started:number;imports:boolean;growth:number}
export interface LocationItem {construction?:ConstructionPolicy;autoEnabled:boolean;processes:{recipe:string;enabled:boolean;targetItem?:string;target?:number;targets?:Record<string,number>}[];blockers:Record<string,string>;next:number}
export interface ManifestRule { item: string; priority: number; cap?: number; target?:number;keep?:number;targetLocations?:string[] }
export interface JourneyPlan { mode?:'Spacecraft'|'MassDriver'; launcher?:'mass-driver'|'lunar-sling'; origin:string; destination:string; craft:string; returnToOrigin:boolean; cargo:Ledger; buyInputs:boolean; contracts?:string[] }
export interface Flight { livingAt?:number; id:string; scheduleId?:string; plan:JourneyPlan; cargo:Ledger; craft:Ledger; propellant:Ledger; returnPropellant?:Ledger; departure:number; launchAt?:number; arrival:number; finish:number; arrived:boolean; phases:string[]; ages?:WearCohort[] }
export interface Schedule { minimumPayloadKg?:number; minimumPayloadCapacityKg?:number; target?:import("./targets").Target; buyCargo?:boolean; allowEmpty?:boolean; remaining?:Ledger; id:string; name:string; plan:JourneyPlan; rules:ManifestRule[]; trigger:'manual'|'full'|'interval'; interval:number; next:number; priority:number; fleetLimit:number; enabled:boolean; blocker:string }
export interface ProcessBatch {
 targetId?:string;
 supplyPolicyId?:string; supplyQuantity?:number;
 // The serialized paused=false field is retained for historical tool readers;
 // execution has no paused state and the loader rejects true.
 refundInputs?:Ledger; pipelineKey?:string; pipelineReserved?:Ledger;
 status?:'queued'|'running'|'completed'|'cancelled'; actorItem?:string; dependencies?:string[]; rootId?:string; solution?:unknown; blocker?:string; inputPlan?:Ledger; sourceInputs?:Record<string,Ledger>; ages?:WearCohort[]; support?:boolean; automatic?:boolean;
 id:string; location:string; recipe:string; count:number; inputs:Ledger; outputs:Ledger; reserved:Ledger; start:number; finish:number; paused:boolean; waitingReserved?:Ledger; pauseReason?:string; remaining?:number; instructionId?:string; functions:Record<string,number>; sequential?:boolean; emits?:Record<string,number>; lanes?:number }
export interface Instruction { id:string; location:string; recipe:string; count:number; priority:number; enabled:boolean; blocker:string; remaining?:number; buyInputs?:boolean; sequential?:boolean; inputPlan?:Ledger; after?:string; lanes?:number; robotLimit?:number }
export interface WearCohort { location:string; item:string; quantity:number; due:number; storedRemaining?:number; maintenanceCredits?:Record<string,number> }
export interface SupportCertificate { location:string; population:Ledger; floors:Ledger; rates:Record<string,number>; carries:Ledger; pending:{due:number;outputs:Ledger}[]; next:number; cycles:number; version:number; detail:string; startupExcess?:Ledger }
export interface HumanSupport { provisional?:boolean; warningDays?:number; version:1; step:number; next:number; carries:Ledger; target:Ledger; maintenance:Ledger; cycles:number; legacyWear?:{item:string;quantity:number;rate:number;carry:number;life:number}[] }
export interface LegacyBatch { location:string; recipe:string; due:number; outputs:Ledger; reserved?:Ledger; functions?:Record<string,number> }
export interface World {
 locationHistory?:import('./location-history').LocationHistory;
 serviceLinks?:import("./service-links").ServiceLink[];
 /** Transient admission context; never saved. */
 targetAccess?:string;
 productionAccess?:import('./automatic-reservations').ProductionAccess;
 automaticReservations?:import('./automatic-reservations').AutomaticReservation[];
 locationPlans?:Record<string,import("./targets").LocationPlan>;
 gameOver?:{time:number;location:string;cause:string;group:string};
  supplyPolicies?:import('./supply').SupplyPolicy[];
  gasPolicies?:Record<string,Record<string,number>>;
  version:1|2|3|4; productionStep?:number; locationItems:Record<string,LocationItem>; time:number; cash:number|null; inventories:Record<string,Ledger>;
  flights:Flight[]; schedules:Schedule[]; batches:Job[]; instructions:Instruction[]; wear:WearCohort[];
  supports:SupportCertificate[]; paidContracts:string[]; qualifications:string[]; endings:Record<string,number>;
  humanSupport:Record<string,HumanSupport>; legacyBatches:LegacyBatch[];
  source:Ledger; exhaust:Ledger; offerUsed:Ledger; offerYear:number; customerCarry:number; customerSerial:number;
  questionWork:number; revenueCarry:number; legacyCarry:Ledger; nextId:number; padReady:Record<string,number>; logs:{time:number;text:string}[];
}
export const DAY=86400, YEAR=31557600;
export const nextId=(w:World,prefix:string)=>`${prefix}-${w.nextId++}`;
export function log(w:World,text:string) {w.logs.unshift({time:w.time,text});w.logs=w.logs.slice(0,40);}
export function initialWorld():World {
  installOnlineCatalog();
  const inventories:Record<string,Ledger>={};
  for(const l of locations) inventories[l.id]=Object.fromEntries(Object.entries(l.initialInventoryKg).map(([id,kg])=>[id,kg*Q]));
  const earth=inventories.earth;
  for(const [id,q] of Object.entries({...economy.startingInventory,...populationScenario.initialEarthInventory})) add(earth,id,exact(q));
  for(const payload of initialContractPayloads){add(earth,payload.payloadItem,-exact(payload.units));add(earth,`nasa|${payload.contractId}`,exact(payload.units));}
  add(earth,'commercial-satellite',-10*Q);add(earth,'customer|initial',10*Q);
  const w:World={version:4,locationItems:{},time:0,cash:exact(economy.startingCashUsd),inventories,flights:[],schedules:[],batches:[],instructions:[],wear:[],supports:[],humanSupport:{},legacyBatches:[],paidContracts:[],qualifications:['starbarge-established'],endings:{},source:{},exhaust:{},offerUsed:{},offerYear:0,customerCarry:0,customerSerial:0,questionWork:0,revenueCarry:0,legacyCarry:{},nextId:1,padReady:{},logs:[]};
  // Explicit starter capital supplied by the legacy economy, not recurring free fuel.
  for(const [id,q] of Object.entries({'industrial-vessel':4,'refurbishment-bay':1,'repair-unit':1,robot:100,'solar-array':100000,radiator:50000,factory:2})) credit(w,'earth',id,exact(q),true);
  for(const [id,kg] of Object.entries({methane:1e6,'liquid-oxygen':3.6e6})) fillInitial(w,'earth',id,exact(kg));
  for(const [id,q] of Object.entries({...earth})){const online=onlineId(id);if(online!==id){add(earth,id,-q);credit(w,'earth',online,q);for(const [part,n] of Object.entries(items[online].componentBill??{}))if(part!==id)add(w.source,part,n*q);}}
  credit(w,'earth','online-repair-bot',2,true);
  for(const [id,q] of Object.entries(earth)) if(items[id]?.endOfLife&&!w.wear.some(c=>c.location==='earth'&&c.item===id)) age(w,'earth',id,q);
  log(w,'Welcome to Mass Payoff. Three Starhaulers, two boosters, one slightly nervous accountant.');
  return w;
}
function fillInitial(w:World,loc:string,id:string,amount:number) {
  // Each of these starter stocks fits one preseeded industrial vessel.
  const stock=w.inventories[loc];add(stock,'industrial-vessel',-Q);add(stock,tankKey('industrial-vessel',id,amount),Q);add(w.source,id,amount);
}
export function age(w:World,location:string,item:string,quantity:number) {
  if(isRobot(item))item='robot';
  const i=definition(item);if(i.onlineId||tankMap[item]||!i.endOfLife||!i.lifetimeDays||item.includes('|'))return;
  const due=w.time+Number(Math.ceil(i.lifetimeDays*86400));
  const cohort=w.wear.find(c=>c.location===location&&c.item===item&&c.due===due&&!Object.keys(c.maintenanceCredits??{}).length);
  if(cohort)cohort.quantity+=quantity;else w.wear.push({location,item,quantity,due});
}
export function credit(w:World,location:string,item:string,quantity:number,source=false) {
  add(w.inventories[location],item,quantity);normalizePools(w.inventories[location]);age(w,location,item,quantity);if(source)add(w.source,item.startsWith('customer|')?baseId(item):item,quantity);
}
const batchReservations=new WeakMap<LegacyBatch[],{length:number;locations:Record<string,Ledger>}>();
export function reserved(w:World,location:string):Ledger {
  const stock:Ledger={};
  for(const j of w.batches)if(j.location===location&&(j.status??'running')==='running')for(const [id,q] of Object.entries(j.reserved))add(stock,id,q);
  const pipelines=new Map<string,Ledger>();
  for(const b of w.batches)if(b.location===location&&(b.status??'running')==='running'&&b.pipelineKey&&b.pipelineReserved){const held=pipelines.get(b.pipelineKey)??{};for(const [id,q] of Object.entries(b.pipelineReserved))held[id]=Math.max(held[id]??0,q);pipelines.set(b.pipelineKey,held);}
  const pooled:Ledger={};for(const held of pipelines.values())for(const [id,q] of Object.entries(held))add(pooled,id,q);for(const [id,q] of Object.entries(pooled))add(stock,id,items[id]?.discrete?Math.ceil(q-1e-10):q);
  if(w.legacyBatches){
    let cached=batchReservations.get(w.legacyBatches);
    if(!cached){cached={length:0,locations:{}};batchReservations.set(w.legacyBatches,cached);}
    // Batches append during a tick and are replaced as an array on completion.
    // Only visit newly admitted work; never rescan the whole delay pipeline.
    for(let i=cached.length;i<w.legacyBatches.length;i++){const b=w.legacyBatches[i];if(b.reserved)for(const [id,q] of Object.entries(b.reserved))add(cached.locations[b.location]??={},id,q);}
    cached.length=w.legacyBatches.length;
    for(const [id,q] of Object.entries(cached.locations[location]??{}))add(stock,id,q);
  }
  // Legacy floors are read only while validating an old save, never in v2 play.
  if(w.version===1)for(const s of w.supports)if(s.location===location)for(const [id,q] of Object.entries(s.floors))add(stock,id,q);
  return stock;
}
export function available(w:World,location:string):Ledger {
  const stock={...w.inventories[location]};const floor=reserved(w,location);
  for(const [id,q] of Object.entries(floor)){if(id==='robot'){subtractRobotClaim(stock,q);continue;}const next=(stock[id]??0)-q;if(next< -1e-8)throw new Error(`Equipment overallocated at ${location}: ${id} (${stock[id]??0} owned, ${q} claimed)`);stock[id]=Math.max(0,next);}
  subtractTargetReservations(w,location,stock);
  subtractAutomaticReservations(w,location,stock);
  return stock;
}
export function debit(w:World,location:string,item:string,q:number,internal=false) {
  validateQuantity(item,q);
  if(!internal&&(available(w,location)[item]??0)<q)throw new Error(`Missing or assigned: ${item}`);
  if(definition(item).specialRule==='earth-economy')throw new Error('EarthEconomy can only be retired after independent support');
  detachWear(w,location,item,q);add(w.inventories[location],item,-q);
}
export function detachWear(w:World,location:string,item:string,quantity:number):WearCohort[] {
  if(isRobot(item))item='robot';
  // Ordinary material/tank transfers have no equipment age to detach.
  if(!definition(item).endOfLife&&!definition(item).onlineId&&!w.humanSupport?.[location]?.legacyWear?.some(c=>c.item===item))return [];
  let left=quantity;const removed:WearCohort[]=[];
  // Legacy pooled stock has no individual ages. Transfers inherit its earliest
  // owed retirement, conservatively, rather than receiving a fresh lifetime.
  for(const cohort of w.humanSupport?.[location]?.legacyWear??[])if(cohort.item===item&&left&&cohort.quantity){const take=minQuantity(cohort.quantity,left),remaining=cohort.life*Q-cohort.carry;cohort.quantity-=take;left-=take;removed.push({location,item,quantity:take,due:w.time+(remaining>0?remaining/cohort.rate:0)});}
  for(const c of w.wear.filter(c=>c.location===location&&c.item===item).sort((a,b)=>a.due-b.due))if(left){const take=c.quantity<left?c.quantity:left;c.quantity-=take;left-=take;removed.push({...c,quantity:take,...(c.maintenanceCredits?{maintenanceCredits:{...c.maintenanceCredits}}:{})});}
  w.wear=w.wear.filter(c=>c.quantity>0);return removed;
}
const minQuantity=(a:number,b:number)=>a<b?a:b;
export function validateQuantity(item:string,q:number) { if(!Number.isFinite(q)||q<0||definition(item).discrete&&!Number.isSafeInteger(q))throw new Error('Whole items require an integer count'); }
export function totalMass(w:World):number {
  let mass=0;
  const sum=(s:Ledger)=>{for(const [id,q] of Object.entries(s))mass+=massOf(id,q);};
  Object.values(w.inventories).forEach(sum);sum(w.exhaust);
  for(const j of w.batches)if((j.status??'running')==='running')sum(j.inputs);
  for(const f of w.flights){sum(f.craft);sum(f.propellant);if(!f.arrived)sum(f.cargo);}
  for(const s of w.supports)for(const pending of s.pending)sum(pending.outputs);
  for(const b of w.legacyBatches??[])sum(b.outputs);
  return mass;
}
export function sourceMass(w:World) {return Object.entries(w.source).reduce((n,[id,q])=>n+massOf(id,q),0);}
let populationGuard:((before:World,after:World)=>void)|undefined;
export function registerPopulationGuard(guard:typeof populationGuard){populationGuard=guard;}
let materialGuard:((w:World)=>void)|undefined;
export function registerMaterialGuard(guard:(w:World)=>void){materialGuard=guard;}
export function checkPopulationChange(before:World,after:World){populationGuard?.(before,after);}
let nextTypePrune=512;
export function atomic<T>(w:World,operation:(draft:World)=>T):T {const draft=clone(w);const value=operation(draft);for(const stock of Object.values(draft.inventories))normalizePools(stock);materialGuard?.(draft);populationGuard?.(w,draft);Object.assign(w,draft);if(dynamicItemTypes.size>nextTypePrune){pruneItemTypes(w);nextTypePrune=dynamicItemTypes.size+512;}return value;}
/** Transaction for inventory transfers that only append flights/batches. Existing
 * flights, batches, policies and instructions are read-only within the callback.
 * Keep the same guards and rollback as atomic without cloning remote work.
 * When wearLocation is supplied, the callback may change age cohorts only there;
 * remote cohorts are shared read-only. Omitting it retains full age isolation. */
export function transferAtomic<T>(w:World,operation:(draft:World)=>T,wearLocation?:string):T {
 const draft:World={...w,inventories:Object.fromEntries(Object.entries(w.inventories).map(([id,stock])=>[id,{...stock}])),source:{...w.source},offerUsed:{...w.offerUsed},padReady:{...w.padReady},logs:[...w.logs],batches:[...w.batches],flights:[...w.flights],humanSupport:clone(w.humanSupport),wear:w.wear.map(c=>wearLocation!==undefined&&c.location!==wearLocation?c:c.maintenanceCredits?{...c,maintenanceCredits:{...c.maintenanceCredits}}:{...c})};
 const value=operation(draft);for(const stock of Object.values(draft.inventories))normalizePools(stock);materialGuard?.(draft);populationGuard?.(w,draft);Object.assign(w,draft);
 if(dynamicItemTypes.size>nextTypePrune){pruneItemTypes(w);nextTypePrune=dynamicItemTypes.size+512;}return value;
}
/** Pending upkeep may extend a cohort's deadline, but cancellation refunds its
 * parts and removes that extension wherever the equipment has since moved. */
export function settleMaintenanceCredit(w:World,batchId:string,cancel=false){
 const cohorts=[...w.wear,...w.flights.flatMap(f=>f.ages??[]),...w.batches.flatMap(b=>b.ages??[])];
 for(const c of cohorts){const seconds=c.maintenanceCredits?.[batchId];if(seconds===undefined)continue;
  if(cancel){c.due-=seconds;if(c.storedRemaining!==undefined)c.storedRemaining-=seconds;}
  delete c.maintenanceCredits![batchId];if(!Object.keys(c.maintenanceCredits!).length)delete c.maintenanceCredits;
 }
}
export function validateWorld(w:World) {
  for(const [loc,policies] of Object.entries(w.gasPolicies??{})){
    if(!locations.some(l=>l.id===loc&&l.kind!=='accounting')||!policies||typeof policies!=='object'||Array.isArray(policies))throw new Error('Invalid gas policy location');
    for(const [id,keep] of Object.entries(policies))if(!items[id]||!(id.endsWith('-gas')||id==='co2')||!Number.isFinite(keep)||keep<0)throw new Error('Invalid gas reserve');
  }
  if(w.productionStep!==undefined&&(!Number.isInteger(w.productionStep)||w.productionStep<3600||w.productionStep>DAY||DAY%w.productionStep))throw new Error('Invalid production step');
  if(![1,2,3,4].includes(w.version)||!Number.isFinite(w.time)||w.time<0||w.cash!==null&&(!Number.isFinite(w.cash)||w.cash<0))throw new Error('Invalid save state');
  for(const l of locations)if(!w.inventories[l.id])throw new Error('Missing location');
  for(const stock of Object.values(w.inventories))validatePools(stock);
  for(const [loc,stock] of Object.entries(w.inventories))for(const [id,q] of Object.entries(stock)){
    if(typeof q!=='number')throw new Error('Invalid quantity');validateQuantity(id,q);
    if(isFluid(id)&&locations.find(l=>l.id===loc)?.travelAllowed!==false)throw new Error('Uncontained gas in save');
    if(tankMap[id]&&q%Q)throw new Error('Fractional tank');
  }
  if((w.inventories.earth['earth-economy']??0)!==(w.cash===null?0:Q))throw new Error('Invalid legacy economy');
}
/** Validate saved material owners, whole counts, protected floors and conserved people.
 * Derived numerical reference certificates are versioned and never accepted as a UI boolean. */
export function validateOwners(w:World) {
  for(const key of ['flights','schedules','batches','instructions','wear','supports','paidContracts','qualifications','logs'] as const)if(!Array.isArray(w[key]))throw new Error(`Invalid save collection: ${key}`);
  const stamp=(t:unknown)=>{if(typeof t!=='number'||!Number.isFinite(t)||t<0)throw new Error('Invalid saved timestamp');};
  const quantity=(s:Ledger)=>{if(!s||typeof s!=='object'||Array.isArray(s))throw new Error('Invalid saved inventory');for(const [id,q] of Object.entries(s)){if(typeof q!=='number')throw new Error('Invalid exact balance');validateQuantity(id,q);}};
  const ids=new Set<string>();const identity=(id:string)=>{if(!/^[a-z]+(?:-[a-z]+)*-\d+$/.test(id)||ids.has(id))throw new Error('Duplicate or invalid operation id');ids.add(id);};
  quantity(w.source);quantity(w.exhaust);quantity(w.offerUsed);stamp(w.questionWork);stamp(w.customerCarry);stamp(w.revenueCarry);stamp(w.offerYear);
  if(!Number.isSafeInteger(w.nextId)||w.nextId<1||!Number.isSafeInteger(w.customerSerial)||w.customerSerial<0)throw new Error('Invalid save sequence');
  const owners:Ledger[]=[...Object.values(w.inventories)];
  if(w.version>=2){
    if(!w.humanSupport||typeof w.humanSupport!=='object'||Array.isArray(w.humanSupport)||!Array.isArray(w.legacyBatches))throw new Error('Invalid shared support collections');
    for(const b of w.legacyBatches){if(!w.inventories[b.location]||typeof b.recipe!=='string')throw new Error('Invalid production batch');stamp(b.due);quantity(b.outputs);if(b.reserved)quantity(b.reserved);if(b.functions)for(const q of Object.values(b.functions))if(!Number.isFinite(q)||q<0)throw new Error('Invalid batch power');owners.push(b.outputs);}
  }
  for(const f of w.flights){identity(f.id);stamp(f.departure);if(f.launchAt!==undefined){stamp(f.launchAt);if(f.launchAt<f.departure||f.launchAt>f.arrival)throw new Error('Invalid launch time');}stamp(f.arrival);stamp(f.finish);if(f.departure>f.arrival||f.arrival>f.finish||typeof f.arrived!=='boolean'||!w.inventories[f.plan.origin]||!w.inventories[f.plan.destination])throw new Error('Invalid flight timeline');quantity(f.cargo);quantity(f.craft);quantity(f.propellant);if(!f.arrived)owners.push(f.cargo);}
  for(const j of w.batches){identity(j.id);stamp(j.start);stamp(j.finish);if(typeof j.count!=='number'||j.count<=0||j.paused!==false||!w.inventories[j.location])throw new Error('Invalid job');if(j.lanes!==undefined&&(typeof j.lanes!=='number'||j.lanes<1||j.lanes>Math.max(1,j.count)))throw new Error('Invalid production lanes');quantity(j.inputs);quantity(j.outputs);quantity(j.reserved);if(j.waitingReserved)quantity(j.waitingReserved);if((j.status??'running')==='running')owners.push(j.inputs);}
  const batchById=new Map(w.batches.map(b=>[b.id,b]));
  for(const b of w.batches){
    if(b.status&&!['queued','running','completed','cancelled'].includes(b.status))throw new Error('Invalid batch status');
    if(b.dependencies?.some(id=>!batchById.has(id)||batchById.get(id)?.location!==b.location))throw new Error('Invalid construction dependency');
    if(b.rootId&&!w.batches.some(x=>x.id===b.rootId&&x.location===b.location&&x.solution))throw new Error('Missing construction root');
    if(b.status==='queued'&&(Object.keys(b.inputs).length||Object.keys(b.reserved).length))throw new Error('Queued batch owns inputs');
    if(b.refundInputs)quantity(b.refundInputs);
    if(b.pipelineReserved)for(const [id,q] of Object.entries(b.pipelineReserved)){definition(id);if(!Number.isFinite(q)||q<0)throw new Error('Invalid pipeline allocation');}
    for(const q of Object.values(b.functions))if(!Number.isFinite(q)||q<0)throw new Error('Invalid batch service claim');

  }
  if(!w.locationItems||typeof w.locationItems!=='object')throw new Error('Invalid LocationItem configuration');
  for(const [key,c] of Object.entries(w.locationItems)){const [loc,id]=key.split('|');if(!w.inventories[loc]||!items[id]||typeof c.autoEnabled!=='boolean'||!Array.isArray(c.processes)||new Set(c.processes.map(r=>r.recipe)).size!==c.processes.length)throw new Error('Invalid LocationItem configuration');stamp(c.next);for(const r of c.processes)if(r.targets)for(const [id,n] of Object.entries(r.targets))if(!items[id]||!Number.isFinite(n)||n<0)throw new Error('Invalid process stock targets');for(const r of c.processes)if(r.target!==undefined&&(!r.targetItem||!items[r.targetItem]||!Number.isFinite(r.target)||r.target<0))throw new Error('Invalid process stock target');if(c.construction){const p=c.construction;if(id!=='robot'||typeof p.enabled!=='boolean'||typeof p.imports!=='boolean'||!Number.isFinite(p.growth)||p.growth<=1||p.growth>2||!Array.isArray(p.rows)||new Set(p.rows.map(r=>r.item)).size!==p.rows.length)throw new Error('Invalid construction policy');stamp(p.next);if(p.settlementTarget!==undefined&&(!Number.isSafeInteger(p.settlementTarget)||p.settlementTarget<0))throw new Error('Invalid settlement target');for(const r of p.rows)if(!items[r.item]||!Number.isFinite(r.perScale)||r.perScale<0||r.minimum!==undefined&&(!Number.isFinite(r.minimum)||r.minimum<0))throw new Error('Invalid construction composition');}}
  // Starting a queued step replaces its concrete record at the end of the
  // batch array. Dependency identity is a graph, not an array-order invariant.
  const degree=new Map(w.batches.map(b=>[b.id,b.dependencies?.length??0])),children=new Map<string,string[]>();
  for(const b of w.batches)for(const parent of b.dependencies??[]){const list=children.get(parent)??[];list.push(b.id);children.set(parent,list);}
  const ready=w.batches.filter(b=>!degree.get(b.id)).map(b=>b.id);let visited=0;
  for(let i=0;i<ready.length;i++){visited++;for(const child of children.get(ready[i])??[]){const left=degree.get(child)!-1;degree.set(child,left);if(!left)ready.push(child);}}
  if(visited!==w.batches.length)throw new Error('Invalid construction dependency cycle');
  for(const s of w.schedules){if(s.minimumPayloadKg!==undefined&&(!Number.isFinite(s.minimumPayloadKg)||s.minimumPayloadKg<0))throw new Error('Invalid minimum loaded payload');if(s.minimumPayloadCapacityKg!==undefined&&(!Number.isFinite(s.minimumPayloadCapacityKg)||s.minimumPayloadCapacityKg<0))throw new Error('Invalid minimum payload capacity');if(s.buyCargo!==undefined&&typeof s.buyCargo!=='boolean')throw new Error('Invalid cargo-purchase setting');if(s.allowEmpty!==undefined&&typeof s.allowEmpty!=='boolean')throw new Error('Invalid empty-ferry setting');if(s.remaining)for(const [id,q] of Object.entries(s.remaining))validateQuantity(id,q);identity(s.id);if(!['full','manual','interval'].includes(s.trigger)||typeof s.interval!=='number'||s.interval<=0||!Number.isSafeInteger(s.fleetLimit)||s.fleetLimit<1||!Number.isFinite(s.priority))throw new Error('Invalid schedule');for(const r of s.rules){definition(r.item);if(r.target!==undefined)validateQuantity(r.item,r.target);if(r.keep!==undefined)validateQuantity(r.item,r.keep);if(r.targetLocations?.some(l=>!w.inventories[l]))throw new Error('Invalid route target location');if(!Number.isFinite(r.priority)||r.cap!==undefined&&(typeof r.cap!=='number'||r.cap<0))throw new Error('Invalid loading rule');}}
  const processed=new Set<string>();
  for(const i of w.instructions){
    identity(i.id);
    if(typeof i.count!=='number'||i.count<=0||!Number.isFinite(i.priority)||!w.inventories[i.location]||typeof i.enabled!=='boolean'||i.sequential!==undefined&&typeof i.sequential!=='boolean'||i.remaining!==undefined&&(typeof i.remaining!=='number'||i.remaining<0))throw new Error('Invalid processor');
    // Automatic queues are ordered, finite chains. A missing, forward or cyclic
    // dependency must not silently turn into an immediately runnable instruction.
    if(i.robotLimit!==undefined&&(typeof i.robotLimit!=='number'||i.robotLimit<1))throw new Error('Invalid working robot limit');
    if(i.lanes!==undefined&&(typeof i.lanes!=='number'||i.lanes<1||i.lanes>i.count))throw new Error('Invalid processor lanes');
    if(i.after!==undefined&&(!processed.has(i.after)||w.instructions.find(p=>p.id===i.after)?.location!==i.location))throw new Error('Invalid construction dependency');
    if(i.inputPlan){quantity(i.inputPlan);if(!i.sequential||i.remaining!==0&&i.remaining!==i.count)throw new Error('Invalid construction batch plan');}
    processed.add(i.id);
  }
  for(const s of w.supports){if(![1,2,3].includes(s.version)||!w.inventories[s.location]||!/^\d+ blocks · person/.test(s.detail))throw new Error('Unsupported support certificate version');quantity(s.floors);quantity(s.population);if(s.startupExcess)quantity(s.startupExcess);stamp(s.next);for(const q of Object.values(s.rates))if(!Number.isFinite(q)||q<0)throw new Error('Invalid support rate');for(const p of s.pending){stamp(p.due);quantity(p.outputs);} }
  for(const loc of Object.keys(w.inventories))for(const [id,q] of Object.entries(reserved(w,loc)))if(q>(id==='robot'?robotCount(w.inventories[loc]):w.inventories[loc][id]??0))throw new Error('Saved allocations exceed physical inventory');
  const groups:Ledger={};for(const s of owners)for(const [id,q] of Object.entries(s)){const group=definition(id).populationGroup??(w.gameOver&&id===`remains-${w.gameOver.group}`?definition(w.gameOver.group).populationGroup:undefined);if(group)add(groups,group,q);}
  const expected={ordinary:exact(8198000000),'true-believer':exact(1000000),redneck:exact(1000000)};
  for(const [group,q] of Object.entries(expected))if(groups[group]!==q)throw new Error(`Conserved population mismatch: ${group}`);
  for(const p of initialContractPayloads){const id=`nasa|${p.contractId}`,actual=owners.reduce((n,s)=>n+(s[id]??0),0);if(actual!==exact(p.units))throw new Error('NASA package duplicated or missing');}
}
