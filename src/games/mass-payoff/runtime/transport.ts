import {catcherPhysics,quoteCatcher,launchCatcher} from './catcher';
import {assertAreaRoom,areaDomain} from './site-area';
import {driverPropulsion,quoteDriver,launchDriver} from './industry';
import {solarElectricJourney} from './solar-electric';
import {withTargetAccess} from './target-reservations';
import {validateAwakeCargo,advanceAwakeFlight,awakeCount,loadAwakeTarget} from './awake-transit';
import {activateSupport} from './support';
import {routeTargetRules,creditRouteTarget} from './route-targets';
import {maintainedInventory,targetAmounts} from './targets';
import {queuedCargoHolds} from './queued-inputs';
import {isRobot,isFluid,tankInfo,runtimeOffers} from './content';
import {onlineId} from './online-catalog';
import { spacecraft, spacecraftTankSpecs, spacecraftBills, items, locations, economy } from '../data/catalog';
import { explorationContracts } from '../data/contracts';
import { Q, exact, min, add, type Ledger, clone, sufficient } from './exact';
import { definition, massOf, unitMass, itemName } from './content';
import { type World, type JourneyPlan, type Schedule, type Flight, DAY, YEAR, nextId, available, validateQuantity, debit, credit, log, detachWear, atomic, transferAtomic, checkPopulationChange } from './state';
import { retainedEmptyShells, contents, quoteInputs, purchase, acquire, takeMaterials, protectCargo, ledgerMass, type Quote } from './materials';
export interface RouteModel { from:string; to:string; dv:number; days:number; mode:'vacuum'|'landing'|'ascent'; note:string; window?:number }
/** Deliberate conservative game envelopes, not precision ephemerides. Arrival burns are included. */
export const journeyRoutes:RouteModel[]=[
  {from:'llo',to:'heliocentric-compute',dv:3500,days:40,mode:'vacuum',note:'Lunar escape and 1 AU insertion; provisional envelope'},
  {from:'heliocentric-compute',to:'llo',dv:3500,days:40,mode:'vacuum',note:'Lunar capture paid'},
  {from:'llo',to:'mercury-orbit',dv:18000,days:150,mode:'vacuum',note:'Conservative electric-transfer budget including Mercury capture; no gravity-assist discount'},
  {from:'mercury-orbit',to:'llo',dv:18000,days:150,mode:'vacuum',note:'Return escape and lunar capture paid'},
  {from:'mercury-orbit',to:'mercury',dv:3500,days:.3,mode:'landing',note:'Powered landing; electric tug cannot land'},
  {from:'mercury',to:'mercury-orbit',dv:4000,days:.3,mode:'ascent',note:'Ascent losses and circularization'},

  {from:'leo',to:'llo',dv:4100,days:5,mode:'vacuum',note:'3.2 km/s departure + 0.9 km/s lunar insertion'},
  {from:'llo',to:'leo',dv:4100,days:5,mode:'vacuum',note:'Propulsive return and LEO capture; no free aerocapture'},
  {from:'leo',to:'heo',dv:3900,days:2,mode:'vacuum',note:'High Earth orbit insertion included'},
  {from:'heo',to:'leo',dv:3900,days:2,mode:'vacuum',note:'Propulsive LEO capture'},
  {from:'leo',to:'industrial-orbit',dv:500,days:1,mode:'vacuum',note:'Raised circular orbit; insertion included'},
  {from:'industrial-orbit',to:'leo',dv:500,days:1,mode:'vacuum',note:'Lowered circular orbit; insertion included'},
  {from:'industrial-orbit',to:'scoop-orbit',dv:1500,days:1,mode:'vacuum',note:'Match scoop ellipse and rendezvous'},
  {from:'scoop-orbit',to:'industrial-orbit',dv:1500,days:1,mode:'vacuum',note:'Rendezvous and circularize'},
  ...['moon-equator','moon-pole'].flatMap(to=>[
    {from:'llo',to,dv:2000,days:.2,mode:'landing' as const,note:'1.9 km/s descent plus 100 m/s margin'},
    {from:to,to:'llo',dv:2000,days:.2,mode:'ascent' as const,note:'Ascent and circularization'},
    {from:'leo',to,dv:6100,days:5.2,mode:'landing' as const,note:'Lunar transfer, 0.9 km/s capture, powered descent; fuel loaded in LEO'},
  ]),
  {from:'leo',to:'mars-orbit',dv:6000,days:260,mode:'vacuum',note:'3.6 km/s departure + 2.4 km/s propulsive capture; no aerobrake credit',window:780},
  {from:'mars-orbit',to:'mars',dv:4100,days:.3,mode:'landing',note:'Fully propulsive descent envelope; no free atmospheric landing'},
  {from:'mars',to:'mars-orbit',dv:4300,days:.3,mode:'ascent',note:'Ascent, gravity losses and capture included'},
  {from:'leo',to:'mars',dv:10100,days:260.3,mode:'landing',note:'Direct propulsive Mars capture + landing; small payload only; prefer staged refueling',window:780},
  {from:'mars',to:'leo',dv:10300,days:260.3,mode:'ascent',note:'Mars ascent and Earth transfer; fully propulsive capture for unshielded craft',window:780},
  {from:'mars-orbit',to:'leo',dv:6000,days:260,mode:'vacuum',note:'Departure + fully propulsive Earth capture',window:780},
];
/** Smooth periodic game envelope, not an ephemeris/Lambert solution. Keep
 * nominal travel time so fixed provisions remain valid. 12 km/s at half-cycle
 * makes poor dates physically infeasible through the ordinary tank limits. */
export function departureEnvelope(plan:Pick<JourneyPlan,'origin'|'destination'>,time:number){
 const route=journeyRoutes.find(r=>r.from===plan.origin&&r.to===plan.destination);
 const period=(route?.window??0)*DAY;
 const phase=period?((time%period)+period)%period:0;
 return {extraDv:period?12000*Math.sin(Math.PI*phase/period)**2:0,days:route?.days??0};
}
export interface JourneyPreview { plan:JourneyPlan; cargoMass:number; cargoLimit:number; propellant:Ledger; returnPropellant:Ledger; quote:Quote; arrivalSeconds:number; duration:number; phases:string[]; launch:boolean; blocker?:string }
const fuelFor=(massKg:number,dv:number,isp:number)=>massKg*Math.expm1(dv/(isp*9.80665));
function physics(plan:JourneyPlan,cargoMass:number,time=0) {
  const craft=spacecraft.find(c=>c.id===plan.craft);if(!craft)throw new Error('This Item has no validated transport profile');
  if(plan.mode==='MassDriver'&&plan.craft==='cargo-canister'){catcherPhysics(plan,cargoMass);return {propellant:{} as Ledger,returnPropellant:{} as Ledger,arrivalSeconds:86400,duration:86400,phases:['Orbital catcher; receiver pays oxygen and energy'],launch:false};}
  if(plan.mode==='MassDriver'){
   if(plan.craft!=='cinderburn'||plan.origin!=='moon-equator'||plan.destination!=='llo'||plan.returnToOrigin)throw new Error('Mass driver requires a one-way lunar equator to LLO Cinderburn');
   const p=driverPropulsion(cargoMass,Infinity,plan.launcher);return {propellant:p.fuel,returnPropellant:{} as Ledger,arrivalSeconds:p.duration,duration:p.duration,phases:['Lunar driver with paid insertion propellant and capture'],launch:false};
  }
  if(plan.craft==='cinderburn')throw new Error('Use the lunar mass-driver route');
  const launch=plan.origin==='earth';const payload=Number(cargoMass);
  if(!sufficient(craft.payloadKg,payload))throw new Error(`Cargo exceeds ${craft.payloadKg/1000} t allowance`);
  if(['sol-invictus','lunar-ion-tug'].includes(plan.craft))return solarElectricJourney(plan,payload,journeyRoutes,departureEnvelope(plan,time).extraDv);
  let totalFuel=0,returnTotal=0,duration=0,arrival=0,phases:string[]=[];
  if(launch) {
    if(plan.craft!=='starbarge'||plan.destination!=='leo')throw new Error('Earth launch envelope ends in LEO. Deliver tanks there, refuel, then plan a transfer.');
    totalFuel=4600000;returnTotal=plan.returnToOrigin?fuelFor(120000,250,370):0;arrival=.1*86400;duration=(plan.returnToOrigin?7:.1)*86400;
    phases=['Staged Earth launch · 3,400 t booster + 1,200 t ship propellant','LEO deployment',...(plan.returnToOrigin?['Reserved deorbit/landing envelope · booster and ship recovered','Whole-craft refurbishment required']:['Booster recovered; ship stays in LEO'])];
  } else if(plan.origin==='leo'&&plan.destination==='earth') {
    if(plan.craft!=='starbarge'||plan.returnToOrigin)throw new Error('Earth entry requires a one-way Starhauler heat-shield envelope');
    totalFuel=fuelFor(120000+payload,250,370);arrival=.1*86400;duration=arrival;phases=['250 m/s deorbit and landing reserve · heat shield envelope'];
  } else {
    const baseRoute=journeyRoutes.find(r=>r.from===plan.origin&&r.to===plan.destination);const r=baseRoute&&plan.craft==='starbarge'&&plan.origin==='leo'&&plan.destination==='mars'?{...baseRoute,dv:4500,note:'Starhauler atmospheric entry: 3.6 km/s departure + 0.9 km/s powered landing/margin; heat shield included in fixed airframe. Provisional game envelope.'}:baseRoute&&plan.craft==='starbarge'&&plan.origin==='mars'&&plan.destination==='leo'?{...baseRoute,dv:6000,note:'Starhauler Mars ascent and Earth transfer: 6 km/s powered envelope; atmospheric Earth capture into LEO. Fixed heat-shield airframe; provisional game envelope.'}:baseRoute;if(!r)throw new Error('No validated departure/capture model for this route');
    const timing=departureEnvelope(plan,time);
    const departureDv=r.dv+timing.extraDv;
    if(!craft.modes.includes(r.mode))throw new Error('Craft incompatible with this leg');
    let returnFuel=0;
    if(plan.returnToOrigin) {
      const back=journeyRoutes.find(r=>r.from===plan.destination&&r.to===plan.origin);
      if(!back)throw new Error('No validated return leg; use an explicit one-way itinerary');
      returnFuel=fuelFor(items[craft.id].kgPerUnit,back.dv+departureEnvelope({origin:plan.destination,destination:plan.origin},time+r.days*DAY).extraDv,craft.ispSeconds);duration=back.days*86400;
      const gravity=locations.find(l=>l.id===plan.destination)!.gravityMps2;
      if(gravity&&craft.thrustN/(items[craft.id].kgPerUnit+returnFuel)<gravity*1.15)throw new Error('Return liftoff thrust margin insufficient');
    }
    returnTotal=returnFuel;totalFuel=returnFuel+fuelFor(items[craft.id].kgPerUnit+payload+returnFuel,departureDv,craft.ispSeconds);
    if(totalFuel>craft.tankKg)throw new Error(`Propellant tank exceeded (${Math.ceil(totalFuel/1000)} / ${craft.tankKg/1000} t). Stage/refuel or reduce cargo.`);
    const g=r.mode==='ascent'?locations.find(l=>l.id===plan.origin)!.gravityMps2:r.mode==='landing'?locations.find(l=>l.id===plan.destination)!.gravityMps2:0;
    const supportedMass=r.mode==='ascent'?items[craft.id].kgPerUnit+payload+totalFuel:items[craft.id].kgPerUnit+payload+returnFuel+fuelFor(items[craft.id].kgPerUnit+payload+returnFuel,500,craft.ispSeconds);
    if(g&&craft.thrustN/supportedMass<g*1.15)throw new Error('Landing/liftoff thrust-to-weight below 1.15');
    arrival=r.days*86400;duration+=arrival;phases=[r.note,...(timing.extraDv>0?[`Off-window fixed-duration transfer: +${Math.round(timing.extraDv)} m/s; payload limited by fixed tanks`]:[]),...(plan.returnToOrigin?['Return fuel carried from origin; no assumed destination supplier']:[])];
  }
  const propellant:Ledger={};const full=exact(Math.ceil(totalFuel*1e6)/1e6);
  // Last species receives the exact remainder so no rounding mass is lost.
  let assigned=0;const ratios:Record<string,number>=craft.id==='frostfire'?{'liquid-hydrogen':1,'liquid-oxygen':6}:{methane:5,'liquid-oxygen':18};const mix=Object.entries(ratios),denominator=Object.values(ratios).reduce((a,b)=>a+b,0);
  mix.forEach(([id,f],i)=>{const q=i===mix.length-1?full-assigned:full*f/denominator;propellant[id]=q;assigned+=q;});
  // Propulsion capacity belongs to the fixed empty spacecraft design. Cargo
  // tanks and local power providers never change that design's limits.
  const capacity={...craft.propellantCapacityKg};
  if(launch)for(const t of spacecraftTankSpecs)if(spacecraftBills.booster[t.id])for(const [id,kg] of Object.entries(t.capacity))capacity[id]=(capacity[id]??0)+kg*spacecraftBills.booster[t.id];
  for(const [id,q] of Object.entries(propellant))if(capacity[id]!==undefined&&q>exact(capacity[id]))throw new Error(`Fixed ${id} tank capacity exceeded`);
  const returnPropellant:Ledger={};const back=exact(Math.ceil(returnTotal*1e6)/1e6);let backAssigned=0;mix.forEach(([id,f],i)=>{const q=i===mix.length-1?back-backAssigned:back*f/denominator;returnPropellant[id]=q;backAssigned+=q;});
  return {propellant,returnPropellant,arrivalSeconds:Number(Math.ceil(arrival)),duration:Number(Math.ceil(duration)),phases,launch};
}
export const journeyPropellant=(plan:JourneyPlan,payload=0,time=0)=>physics(plan,payload,time).propellant;
export function cargoAllowance(plan:JourneyPlan,time=0):number {
  const c=spacecraft.find(c=>c.id===plan.craft);if(!c)return 0;
  let lo=0,hi=exact(c.payloadKg);
  try{physics(plan,0,time);}catch{return 0;}
  // Try the exact rated limit, then bound the physical limit without quantity rounding.
  try{physics(plan,hi,time);return hi;}catch{/* physical transfer limit below the rated payload */}
  for(let n=0;n<60;n++){const mid=(lo+hi)/2;try{physics(plan,mid,time);lo=mid;}catch{hi=mid;}}
  return lo;
}
function departureReady(w:World,plan:JourneyPlan){
 const free=available(w,plan.origin);
 if((free[plan.craft]??0)<Q)throw new Error(`No available ${definition(plan.craft).name} here`);
 if(plan.origin==='earth'){
  if((free.booster??0)<Q||(free[onlineId('launch-pad')]??0)<Q)throw new Error('A booster and available launch pad are required');
  if((w.padReady[plan.origin]??0)>w.time)throw new Error(`Launch pad busy for ${Number(w.padReady[plan.origin]-w.time)/86400} days`);
 }
}
export function compileJourney(w:World,plan:JourneyPlan):JourneyPreview {
  if(plan.origin===plan.destination)throw new Error('Choose a different destination');
  const free=available(w,plan.origin);if((free[plan.craft]??0)<Q)throw new Error(`No available ${definition(plan.craft).name} here`);
  if((free[`worn-${plan.craft}`]??0)>0&&!free[plan.craft])throw new Error('Refurbish the whole craft first');
  assertAreaRoom(w,plan.destination,areaDomain(plan.origin)===areaDomain(plan.destination)?plan.cargo:{},plan.cargo,plan.origin);
  const cargoMass=ledgerMass(plan.cargo);const p=physics(plan,cargoMass,w.time);
  if(plan.mode==='MassDriver'&&plan.craft==='cargo-canister'){const d=quoteCatcher(w,plan);return {plan:clone(plan),cargoMass,cargoLimit:cargoAllowance(plan,w.time),...p,arrivalSeconds:d.duration,duration:d.duration,quote:{purchases:{},cost:0}};}
  if(plan.mode==='MassDriver'){const d=quoteDriver(w,plan.origin,plan.cargo,plan.launcher);return {plan:clone(plan),cargoMass,cargoLimit:cargoAllowance(plan,w.time),...p,arrivalSeconds:d.duration,duration:d.duration,quote:d.quote};}
  validateAwakeCargo(w,plan.destination,plan.cargo,p.arrivalSeconds);
  if(Object.keys(plan.cargo).some(id=>id.startsWith('transit-'))&&!['earth','leo','heo','mars-orbit','mars','llo','moon-equator','moon-pole'].includes(plan.destination))throw new Error('Transit berths are qualified only inside the Mars solar envelope');
  // A quote checks inventory and services, not equipment ages. Its disposable
  // reservation ledger needs no age cohorts; the actual launch transfers them.
  const check:World={...w,inventories:{...w.inventories,[plan.origin]:{...w.inventories[plan.origin]}},wear:[],humanSupport:clone(w.humanSupport),source:{...w.source},offerUsed:{...w.offerUsed}};
  protectCargo(check,plan.origin,plan.cargo,true);debit(check,plan.origin,plan.craft,Q);
  if(p.launch) {
    if((free.booster??0)<Q||(free[onlineId('launch-pad')]??0)<Q)throw new Error('A booster and available launch pad are required');
    if((w.padReady[plan.origin]??0)>w.time)throw new Error(`Launch pad busy for ${Number(w.padReady[plan.origin]-w.time)/86400} days`);
  }
  const quote=quoteInputs(check,plan.origin,p.propellant,plan.buyInputs);
  const nonFuel=p.launch&&w.cash!==null?exact(economy.earthLaunch.nonFuelCostUsd):0;
  if(nonFuel&&(w.cash===null||w.cash<quote.cost+nonFuel))throw new Error('Earth launch service cost requires $8M plus propellant');
  if(Object.keys(w.humanSupport).length){
    if(p.launch)debit(check,plan.origin,'booster',Q);
    acquire(check,plan.origin,quote);takeMaterials(check,plan.origin,p.propellant);
    // Preserve promised passengers while quoting their removal from origin.
    check.flights=[...w.flights,{id:'preview',plan,cargo:plan.cargo,craft:{[plan.craft]:Q},propellant:p.propellant,departure:w.time,arrival:w.time+p.arrivalSeconds,finish:w.time+p.duration,arrived:false,phases:p.phases}];
    checkPopulationChange(w,check);
  }
  return {plan:clone(plan),cargoMass,cargoLimit:cargoAllowance(plan,w.time),...p,quote:{...quote,cost:quote.cost+nonFuel}};
}
export function launch(w:World,plan:JourneyPlan,scheduleId?:string) {
  if(awakeCount(plan.cargo)||Object.keys(w.humanSupport).length)return atomic(w,d=>launchUnchecked(d,plan,scheduleId));
  return launchUnchecked(w,plan,scheduleId);
}
function launchUnchecked(w:World,plan:JourneyPlan,scheduleId?:string) {
  const p=compileJourney(w,plan);
  if(plan.mode==='MassDriver'&&plan.craft==='cargo-canister')return launchCatcher(w,plan,scheduleId);
  if(plan.mode==='MassDriver')return launchDriver(w,plan.origin,plan.cargo,scheduleId,plan.launcher);
  if(awakeCount(plan.cargo))activateSupport(w,plan.destination).provisional=true;
  const ages=[...Object.entries(plan.cargo),[plan.craft,Q] as const,...(p.launch?[['booster',Q] as const]:[])].flatMap(([id,q])=>detachWear(w,plan.origin,id,q));
  // Match the compiler's ownership order: cargo leaves free inventory before
  // an input purchase fills receiving vessels. Otherwise buying propellant
  // can change the immutable fill type of an exact cargo-manifest tank.
  protectCargo(w,plan.origin,plan.cargo,true);debit(w,plan.origin,plan.craft,Q);
  const craft:Ledger={[plan.craft]:Q};
  if(p.launch){debit(w,plan.origin,'booster',Q);craft.booster=Q;w.padReady[plan.origin]=w.time+7*DAY/(w.inventories[plan.origin][onlineId('launch-pad')]/Q);}
  acquire(w,plan.origin,p.quote);
  takeMaterials(w,plan.origin,p.propellant);
  const f:Flight={id:nextId(w,'flight'),scheduleId,plan:clone(plan),cargo:clone(plan.cargo),craft,propellant:p.propellant,returnPropellant:p.returnPropellant,departure:w.time,arrival:w.time+p.arrivalSeconds,finish:w.time+p.duration,arrived:false,phases:p.phases,ages};
  w.flights.push(f);log(w,`${definition(plan.craft).name} departed for ${locations.find(l=>l.id===plan.destination)?.label}.`);return f.id;
}
function preserveArrivalAge(w:World,f:Flight,location:string,from:string,to:string,q:number) {
  const ages=(f.ages??[]).filter(a=>a.item===from);if(!ages.length)return;if(!definition(to).endOfLife){f.ages=f.ages?.filter(a=>a.item!==from);return;}
  // credit() just added a new-life cohort. Remove that specific credit, never
  // the oldest equipment already at the destination: repeated deliveries must
  // not rejuvenate the resident fleet or erase its impending failures.
  const freshDue=w.time+Number(Math.ceil((definition(to).lifetimeDays??0)*86400));
  const fresh=w.wear.find(c=>c.location===location&&c.item===to&&c.due===freshDue&&!Object.keys(c.maintenanceCredits??{}).length);
  if(fresh){fresh.quantity-=q;if(fresh.quantity<0)throw new Error(`Arrival wear credit mismatch: ${to}, arrived ${q}, selected cohort ${fresh.quantity+q}, maintenance ${JSON.stringify(fresh.maintenanceCredits)}`);}
  w.wear=w.wear.filter(c=>c.quantity>0);
  for(const a of ages)w.wear.push({...a,item:to,location,due:a.due>w.time?a.due:w.time+1});
  f.ages=f.ages?.filter(a=>a.item!==from);
}
function settleCargo(w:World,flight:Flight) {
  const dest=flight.plan.destination;
  if(awakeCount(flight.cargo)){const support=activateSupport(w,dest);support.provisional=true;}
  for(const [id,q] of Object.entries(flight.cargo)) {
    if(id.startsWith('customer|')&&dest==='leo') {
      credit(w,dest,'delivered-commercial',q);if(w.cash!==null)w.cash+=q*60_000_000;
      log(w,`${q/Q} customer satellites delivered. The invoices have achieved orbit.`);
    } else {credit(w,dest,id,q);if(!isRobot(id))preserveArrivalAge(w,flight,dest,id,id,q);}
    if(id.startsWith('nasa|')){
      const contract=explorationContracts.find(c=>c.id===id.slice(5));
      if(contract?.destination===dest&&q===exact(contract.payloadUnits)&&!w.paidContracts.includes(contract.id)){
        w.paidContracts.push(contract.id);if(w.cash!==null)w.cash+=exact(contract.rewardUsd);log(w,`NASA delivery accepted: ${contract.label}.`);
      }
    }
  }
  const robots=Object.entries(flight.cargo).reduce((n,[id,q])=>n+(isRobot(id)?q:0),0);
  if(robots)preserveArrivalAge(w,flight,dest,'robot','robot',robots);
}
export function completeFlights(w:World) {
  for(const f of w.flights) {
    advanceAwakeFlight(w,f);
    if(!f.arrived&&f.arrival<=w.time){settleCargo(w,f);creditRouteTarget(w,f);f.arrived=true;for(const [id,q] of Object.entries(f.propellant)){const remaining=f.returnPropellant?.[id]??0;add(w.exhaust,id,q-remaining);f.propellant[id]=remaining;}}
    if(f.finish<=w.time) {
      const dest=f.plan.returnToOrigin?f.plan.origin:f.plan.destination;
      for(const [id,q] of Object.entries(f.craft)){
        const target=id==='booster'?'earth':dest;
        // Whole duty flag is an Item with exactly the same composition.
        const worn=id==='cinderburn'?'broken-cinderburn':id==='starbarge'&&target==='earth'?`worn-${id}`:id;
        if(!items[worn])items[worn]={...items[id],id:worn,name:`${items[id].name} · needs refurbishment`,provides:[],endOfLife:items[id].endOfLife};
        credit(w,target,worn,q);preserveArrivalAge(w,f,target,id,worn,q);
      }
      for(const [id,q] of Object.entries(f.propellant))add(w.exhaust,id,q);
      log(w,`Journey complete at ${locations.find(l=>l.id===dest)?.label}.`);
    }
  }
  w.flights=w.flights.filter(f=>f.finish>w.time);
}
export function targetShortfall(w:World,s:Schedule,item:string,target:number){
 const places=s.rules.find(r=>r.item===item)?.targetLocations??[s.plan.destination];
 const stock=places.reduce((n,l)=>n+contents(w.inventories[l],item)+(items[item]?.onlineId?w.inventories[l][items[item].onlineId!]??0:0),0);
 const inbound=w.flights.filter(f=>!f.arrived&&places.includes(f.plan.destination)).reduce((n,f)=>n+contents(f.cargo,item)+(!f.plan.returnToOrigin?(f.craft[item]??0):0),0);
 return Math.max(0,target-stock-inbound);
}
export function loadSchedule(w:World,s:Schedule) {return withTargetAccess(w,s.target?.id,()=>loadScheduleUnchecked(w,s));}
function loadScheduleUnchecked(w:World,s:Schedule) {
  routeTargetRules(w,s);if(s.target&&awakeCount(s.target.composition))return loadAwakeTarget(w,s,cargoAllowance(s.plan,w.time));const floors=maintainedInventory(w,s.plan.origin);s={...s,rules:s.rules.map(r=>({...r,keep:Math.max(r.keep??0,floors[r.item]??0)}))};
  s={...s,rules:s.rules.map(r=>r.target===undefined?r:{...r,cap:Math.min(r.cap??Infinity,targetShortfall(w,s,r.item,r.target))}).filter(r=>r.cap===undefined||r.cap>1e-9)};
  if(s.remaining)s={...s,rules:s.rules.map(r=>({...r,cap:Math.min(r.cap??Infinity,s.remaining![r.item]??0)})).filter(r=>(r.cap??0)>1e-9)};
  let room=cargoAllowance(s.plan,w.time);const capacity=room,cargo:Ledger={},purchases:Ledger={};let purchaseBudget=w.cash??0;const free=available(w,s.plan.origin),holds=queuedCargoHolds(w,s.plan.origin,free);
  type Rule=Schedule['rules'][number];
  const composition=s.target?targetAmounts(s.target):undefined,flow=s.target?.mode.kind==='Grow';
  const loadedQuantity=(item:string)=>item==='commercial-satellite'?Object.entries(cargo).filter(([id])=>id.startsWith('customer|')).reduce((n,[,q])=>n+q,0):contents(cargo,item);
  const keysFor=(rule:Rule)=>rule.item===s.plan.craft&&rule.target!==undefined?[]:isFluid(rule.item)?Object.keys(free).filter(k=>tankInfo(k)?.material===rule.item).sort((a,b)=>tankInfo(a)!.fill-tankInfo(b)!.fill):rule.item==='commercial-satellite'?Object.keys(free).filter(k=>k.startsWith('customer|')).sort():[rule.item];
  // Quote and apply share the same whole-item, vessel, reserve and purchase
  // arithmetic. A quote never mutates inventory or spends the shared budget.
  function pack(rule:Rule,limit:number,apply:boolean,limitCash=true){
    const fluid=isFluid(rule.item);let loaded=loadedQuantity(rule.item),keep=Math.max(rule.keep??0,holds[rule.item]??0),budget=limitCash?purchaseBudget:Infinity,mass=0;
    for(const key of keysFor(rule)) {
      const perItem=fluid?tankInfo(key)!.fill:1;
      let fit=Math.max(0,limit-mass)/unitMass(key);if(definition(key).discrete)fit=Math.floor(fit);
      const left=Math.max(0,(rule.cap??Infinity)-loaded);
      // A material target may overshoot by one whole vessel. Never split a tank.
      const cap=fluid?(rule.target!==undefined||s.target?Math.ceil(left/perItem):Math.floor(left/perItem)):left;
      const retained=fluid?Math.min(free[key]??0,Math.max(holds[key]??0,Math.ceil(keep/perItem))):Math.max(retainedEmptyShells(free,cargo,key,rule.keep??0),holds[key]??0);
      if(fluid)keep=Math.max(0,keep-retained*perItem);
      const owned=Math.max(0,(free[key]??0)-retained),offer=s.buyCargo&&s.plan.origin==='earth'&&w.cash!==null&&!fluid?runtimeOffers[key]:undefined;
      let buyable=offer?Math.max(0,Math.min(budget/offer.price,offer.yearly-(w.offerYear===Math.floor(w.time/YEAR)?w.offerUsed[key]??0:0)-(purchases[key]??0))):0;
      if(definition(key).discrete)buyable=Math.floor(buyable);
      const take=min(owned+buyable,min(fit,cap));if(take<=0)continue;
      const bought=Math.max(0,take-owned);if(bought&&offer)budget-=bought*offer.price;
      const kg=massOf(key,take);mass+=kg;loaded+=take*perItem;
      if(apply){
        if(bought&&offer){purchases[key]=(purchases[key]??0)+bought;purchaseBudget-=bought*offer.price;}
        cargo[key]=(cargo[key]??0)+take;room=Math.max(0,room-kg);free[key]=(free[key]??0)-(take-bought);
      }
    }
    return mass;
  }
  const ordered=[...s.rules].sort((a,b)=>b.priority-a.priority);
  for(let start=0;start<ordered.length;){
    let end=start+1;while(end<ordered.length&&ordered[end].priority===ordered[start].priority)end++;
    const group=ordered.slice(start,end);start=end;
    const mixed=flow||group.every(r=>Number.isFinite(r.cap));
    if(!flow&&mixed&&group.length>1){
      // A large vessel must not be permanently excluded by a fractional share.
      // Give the least-satisfied destination stock one whole item first; small
      // items still use proportional allocation below. In-flight stock counts.
      const lagging=[...group].filter(r=>r.target!==undefined).sort((a,b)=>
        targetShortfall(w,s,b.item,b.target!)/b.target!-targetShortfall(w,s,a.item,a.target!)/a.target!);
      const weights=group.map(r=>pack(r,Infinity,false,false)),total=weights.reduce((n,q)=>n+q,0);
      for(const rule of lagging){
        const key=keysFor(rule).find(k=>(free[k]??0)>0&&unitMass(k)<=room);
        if(!key||!definition(key).discrete)continue;
        const one=unitMass(key),share=total?room*weights[group.indexOf(rule)]/total:0;
        if(one>share&&pack(rule,one,true)>0)break;
      }
    }
    if(flow&&group.length>1){
      // A whole vessel may exceed its share of one manifest. Service ratios
      // therefore include delivered and in-flight cargo across departures.
      // Admit one lagging indivisible item before dividing the remaining room.
      const progress=(rule:Rule)=>((s.target?.progress.completed[rule.item]??0)+w.flights.filter(f=>f.scheduleId===s.id&&!f.arrived).reduce((n,f)=>n+contents(f.plan.cargo,rule.item),0))/Math.max(1e-12,composition?.[rule.item]??0);
      const high=Math.max(...group.map(progress));
      const lagging=group.filter(r=>high-progress(r)>1e-8).sort((a,b)=>progress(a)-progress(b));
      for(const rule of lagging){const key=keysFor(rule).find(k=>(free[k]??0)>0&&unitMass(k)<=room);if(!key||!definition(key).discrete)continue;
        const weight=(r:Rule)=>{const k=keysFor(r).find(k=>(free[k]??0)>0&&unitMass(k)<=capacity)??keysFor(r)[0];return k?(composition?.[r.item]??0)*unitMass(k)/(isFluid(r.item)?tankInfo(k)!.fill:1):0;};
        const total=group.reduce((n,r)=>n+weight(r),0),share=total?capacity*weight(rule)/total:0;
        const one=unitMass(key);if(one<=share)continue;
        if(pack(rule,one,true)>0)break;
      }
    }
    if(mixed&&group.length>1){
      // Allocate a common fraction of the requested composition. Reallocate
      // spare room when an input is unavailable, capped, or cannot fit whole.
      // Work scales with item types, never with the number of individual items.
      for(let pass=0;pass<=group.length&&room>1e-7;pass++){
        const weights=group.map(rule=>{
          if(pack(rule,room,false)<=1e-8)return 0;
          if(!flow)return pack(rule,Infinity,false,false);
          const key=keysFor(rule).find(k=>(free[k]??0)>0)??keysFor(rule)[0];
          return key?(composition?.[rule.item]??0)*unitMass(key)/(isFluid(rule.item)?tankInfo(key)!.fill:1):0;
        });
        const total=weights.reduce((n,q)=>n+q,0);if(!(total>0&&Number.isFinite(total)))break;
        const before=room;for(let i=0;i<group.length;i++)if(weights[i]>0)pack(group[i],Math.min(room,before*weights[i]/total),true);
        if(before-room<1e-7)break;
      }
    }
    // Whole-item rounding can leave room smaller than an allocated share.
    // Use it for a feasible item; never create a fractional robot or vessel.
    for(const rule of group)if(room>1e-7)pack(rule,room,true);
  }
  const allCaps=s.rules.every(rule=>rule.cap!==undefined&&loadedQuantity(rule.item)+1e-8>=rule.cap);
  const canAddMissing=s.rules.some(rule=>{
    const loaded=rule.item==='commercial-satellite'?Object.entries(cargo).filter(([id])=>id.startsWith('customer|')).reduce((n,[,q])=>n+q,0):contents(cargo,rule.item);
    const candidates=isFluid(rule.item)?Object.keys(available(w,s.plan.origin)).filter(k=>tankInfo(k)?.material===rule.item):[rule.item];
    return (rule.cap===undefined||loaded+1e-8<rule.cap)&&candidates.some(k=>massOf(k,definition(k).discrete?Q:1)<=room);
  });
  return {cargo,purchases,full:Object.keys(cargo).length>0&&(allCaps||!canAddMissing),reason:allCaps?'manifest complete':'capacity reached',mass:capacity-room};
}
/** A recurring departure admits the available fleet, not just one ship. */
export function dispatchSchedule(w:World,s:Schedule,manual=false){
 if(!manual&&(!s.enabled||s.target&&!s.target.enabled))return;
 if(manual)return dispatchOne(w,s,true);
 for(let n=0;n<256;n++){
  s=w.schedules.find(current=>current.id===s.id)??s;
  const before=w.flights.length;dispatchOne(w,s,false,n>0);
  if(w.flights.length===before)return;
 }
}
function dispatchOne(w:World,s:Schedule,manual=false,burst=false) {return withTargetAccess(w,s.target?.id,()=>dispatchOneUnchecked(w,s,manual,burst));}
function dispatchOneUnchecked(w:World,s:Schedule,manual=false,burst=false) {
  try{
    routeTargetRules(w,s);
    if(s.target&&(!s.target.enabled||s.target.progress.completedAt!==undefined))throw new Error(s.target.progress.completedAt!==undefined?'Target completed':'Waiting for target activation');
    if(s.remaining&&Object.values(s.remaining).every(q=>q<1e-8)){s.blocker='Delivery total dispatched';return;}
    if(!manual&&(!s.enabled||s.trigger==='manual'))return;
    if(!manual&&!burst&&s.trigger==='interval'&&s.next>w.time)return;
    if(w.flights.filter(f=>f.scheduleId===s.id).length>=s.fleetLimit)throw new Error('Concurrent fleet limit reached');
    if(!manual&&cargoAllowance(s.plan,w.time)<(s.minimumPayloadCapacityKg??0))throw new Error('Waiting for selected minimum payload capacity');
    departureReady(w,s.plan);
    const deliverCraft=s.rules.some(r=>r.item===s.plan.craft&&r.target!==undefined&&targetShortfall(w,s,r.item,r.target)>0);
    const load=loadSchedule(w,s);if(!manual&&load.mass+1e-7<(s.minimumPayloadKg??0))throw new Error('Waiting for selected minimum loaded payload');if(!Object.keys(load.cargo).length&&!deliverCraft&&(!s.allowEmpty||s.rules.some(r=>r.item===s.plan.craft&&r.target!==undefined)))throw new Error('Waiting for selected cargo');
    if(!manual&&s.trigger==='full'&&!load.full&&!deliverCraft&&!s.allowEmpty)throw new Error('Waiting for selected cargo to fill capacity or satisfy every cap');
    if(!s.plan.buyInputs){const fuel=journeyPropellant(s.plan,ledgerMass(load.cargo),w.time),free=available(w,s.plan.origin);for(const [id,q] of Object.entries(fuel))if(!sufficient(contents(free,id)-contents(load.cargo,id),q))throw new Error(`Waiting for local ${definition(id).name} propellant`);}
    // Fuel for this flight must not drain tanks promised as later cargo in the
    // same finite delivery. Hold them out of the fuel quote/withdraw transaction.
    transferAtomic(w,d=>{
      // Cargo purchases and launch are one transaction. Failed departures spend nothing.
      for(const [id,q] of Object.entries(load.purchases))purchase(d,s.plan.origin,id,q);
      const held:Ledger={};
      const promised={...s.remaining};for(const rule of s.rules)if((tankInfo(rule.item)?.fill||isFluid(rule.item))&&rule.target!==undefined)promised[rule.item]=Math.max(promised[rule.item]??0,targetShortfall(d,s,rule.item,rule.target));
      for(const [id,left] of Object.entries(promised))if(tankInfo(id)?.fill){const q=Math.min(Math.max(0,left-(load.cargo[id]??0)),Math.max(0,(available(d,s.plan.origin)[id]??0)-(load.cargo[id]??0)));if(q){held[id]=q;add(d.inventories[s.plan.origin],id,-q);}}
      for(const [material,left] of Object.entries(promised))if(isFluid(material)){
        let remaining=Math.max(0,left-contents(load.cargo,material));
        for(const [id,q] of Object.entries(available(d,s.plan.origin))){const t=tankInfo(id);if(t?.material!==material||remaining<=0||unitMass(id)>cargoAllowance(s.plan,w.time))continue;
          const count=Math.min(Math.max(0,q-(load.cargo[id]??0)),Math.ceil(remaining/t.fill));
          if(count){held[id]=(held[id]??0)+count;add(d.inventories[s.plan.origin],id,-count);remaining-=count*t.fill;}
        }
      }
      // Already inside the guarded transfer transaction; do not clone the entire
      // world again when support exists at any location.
      launchUnchecked(d,{...s.plan,returnToOrigin:deliverCraft?false:s.plan.returnToOrigin,cargo:load.cargo},s.id);
      for(const [id,q] of Object.entries(held))add(d.inventories[s.plan.origin],id,q);
    },s.plan.origin);s=w.schedules.find(current=>current.id===s.id)??s;s.blocker='';
    if(s.remaining)for(const id of Object.keys(s.remaining))s.remaining[id]=Math.max(0,s.remaining[id]-contents(load.cargo,id));
    if(s.trigger==='interval')s.next=(Math.floor(w.time/s.interval)+1)*s.interval;
  }catch(error){s.blocker=(error as Error).message;if(manual)throw error;}
}
export function newSchedule(w:World,plan:JourneyPlan,rules:ManifestRuleLike[],trigger:Schedule['trigger']='full') {
  for(const r of rules)if(r.target!==undefined){validateQuantity(r.item,r.target);if(r.target<0)throw new Error('Invalid destination target');}
  const s:Schedule={id:nextId(w,'schedule'),name:`${itemName(plan.craft)} → ${plan.destination}`,plan:clone(plan),rules:rules.map(r=>({...r})),trigger,interval:7*DAY,next:w.time,priority:0,fleetLimit:1,enabled:true,blocker:''};
  if(!cargoAllowance(plan))throw new Error('This route is not physically feasible');
  // Standing services may wait for their craft to arrive; departure still requires it.
  w.schedules.push(s);return s.id;
}
type ManifestRuleLike={item:string;priority:number;cap?:number;target?:number;keep?:number;targetLocations?:string[]};

/** A finite standing delivery. Quotas debit only after a successful departure. */
export function deliveryOrder(w:World,plan:JourneyPlan,totals:Ledger,fleetLimit=1){
 if(!Object.keys(totals).length||!Number.isSafeInteger(fleetLimit)||fleetLimit<1)throw new Error('Choose cargo totals and a whole fleet limit');
 for(const [id,q] of Object.entries(totals)){if(q<=0||id==='commercial-satellite')throw new Error('Use concrete owned cargo for a finite delivery');validateQuantity(id,q);}
 const id=newSchedule(w,plan,Object.entries(totals).map(([item,cap],i)=>({item,cap,priority:100-i}))),s=w.schedules.find(s=>s.id===id)!;
 s.remaining={...totals};s.fleetLimit=fleetLimit;return id;
}
