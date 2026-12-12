import {onlineId} from './online-catalog';
import { items,operations,locations } from '../data/catalog';
import { idealLloDelivery } from '../data/delivery';
import { tankMap } from './content';
import { Q,exact,add,type Ledger,clone } from './exact';
import { type World,available,debit,nextId,DAY,log,checkPopulationChange } from './state';
import { deposit,ledgerMass,takeMaterials,quoteInputs,acquire,assertSharedContainment } from './materials';
import { functionBudget } from './production';
/** Captured material moves straight from the finite atmosphere into reserved shells. */
export function captureGas(w:World,loc:string,material:string,kg:number,lanes=1) {
 // Capture changes source/local stock, a counter and one appended batch only.
 // Isolate those writes without copying unrelated flights and maintenance ages.
 const draft:World={...w,inventories:Object.fromEntries(Object.entries(w.inventories).map(([id,stock])=>[id,{...stock}])),batches:[...w.batches],wear:w.wear.map(c=>({...c})),humanSupport:clone(w.humanSupport)};
 const id=captureGasUnchecked(draft,loc,material,kg,lanes);
 assertSharedContainment(draft,loc);checkPopulationChange(w,draft);Object.assign(w,draft);return id;
}
function captureGasUnchecked(w:World,loc:string,material:string,kg:number,lanes:number) {
  if(kg<=0||!Number.isSafeInteger(lanes)||lanes<1)throw new Error('Capture amount and whole lanes must be positive');
  const scoop=['scoop-orbit','mars-orbit'].includes(loc),source=loc==='scoop-orbit'?'earth-atmosphere':['mars','mars-orbit'].includes(loc)?'mars-atmosphere':loc==='earth'?'earth-atmosphere':null;
  if(!source)throw new Error('Capture operates at Mars surface, Mars orbit or the Earth scoop ellipse');
  const host=onlineId(scoop?'scoop-diver':'chemical-plant');if((available(w,loc)[host]??0)<Q*lanes)throw new Error(`Install an available ${host} here`);
  if(!['co2','nitrogen-gas','oxygen-gas','argon-gas'].includes(material))throw new Error('No selective capture process for that species');
  if((w.inventories[source][material]??0)<kg)throw new Error('Finite atmospheric source exhausted');
  const watts=scoop?0:2e6*lanes,budget=functionBudget(w,loc);
  if((budget['electric-power']??0)<watts||(budget['heat-rejection']??0)<watts)throw new Error('Capture requires 2 MW power and cooling');
  // Selecting a trace species reduces throughput in proportion to its abundance.
  const atmosphere=w.inventories[source];const total=ledgerMass(atmosphere),fraction=Number(atmosphere[material])/Number(total);
  // Same provisional scoop hardware profile; Mars solar input is derated by distance.
  const internalPower=400000*200*.65/(loc==='mars-orbit'?locations.find(l=>l.id===loc)!.solarDistanceAu**2:1),internalCooling=235910*200;
  const derating=Math.min(internalPower,internalCooling)/operations.scoop.internalPowerBusW;
  const perDay=scoop?operations.scoop.netKgPerDay*fraction*derating:10000*fraction;
  const duration=Number(Math.ceil(Number(kg)/(perDay*lanes)*86400));
  const before=available(w,loc),after={...before};deposit(after,material,kg);
  const inputs:Ledger={[material]:kg},outputs:Ledger={};
  for(const key of new Set([...Object.keys(before),...Object.keys(after)])){const diff=(after[key]??0)-(before[key]??0);if(diff<0){debit(w,loc,key,-diff);add(inputs,key,-diff);}else if(diff>0)outputs[key]=diff;}
  add(atmosphere,material,-kg);
  const id=nextId(w,'capture');w.batches.push({id,actorItem:host,status:'running',location:loc,recipe:`capture ${material}`,count:1,sourceInputs:{[source]:{[material]:kg}},inputs,outputs,reserved:{[host]:Q*lanes},functions:{'electric-power':watts,'heat-rejection':watts},start:w.time,finish:w.time+duration,paused:false});return id;
}
/** Shared qualification for both one-off excursions and automated routes. */
export function driverPropulsion(mass:number,power=Infinity,launcher='mass-driver'){
 const r=idealLloDelivery(),deltaV=r.insertionMps+100;
 const prop=Math.ceil((1000+mass)*Math.expm1(deltaV/(280*9.80665)));
 const sling=launcher==='lunar-sling',limit=sling?3000:10000;
 if(mass+1000+prop>limit)throw new Error(`${limit/1000} t accelerated package includes stage, cargo and insertion propellant`);
 const fuel:Ledger={'aluminum-metal':prop*54/102,'liquid-oxygen':prop-prop*54/102};
 const packageMass=mass+1000+prop,energy=sling?3*29781249570.826416:.5*packageMass*r.launchMps**2/.7;
 const charge=Math.ceil(Math.max(energy/power,sling?6633.486:packageMass/1e6*86400));
 return {r,deltaV,fuel,energy,charge,duration:charge+Math.ceil(r.flightSeconds)};
}
export function quoteDriver(w:World,loc:string,cargo:Ledger,launcher='mass-driver'){
 if(loc!=='moon-equator')throw new Error('Driver reference is qualified only at the lunar equator');
 const free=available(w,loc);if((free[onlineId(launcher)]??0)<Q||(free.cinderburn??0)<Q)throw new Error('A mass driver and reinforced Cinderburn are required');
 const mass=ledgerMass(cargo);if(!mass)throw new Error('Select cargo');
 const check:World={...w,inventories:{...w.inventories,[loc]:{...w.inventories[loc]}},wear:[]};
 for(const [id,q] of Object.entries(cargo)){
  if(!items[id]||items[id].maxAccelerationMps2<(launcher==='lunar-sling'?50*9.80665:1000)||items[id].populationGroup||items[id].specialRule)throw new Error(`${id} cannot tolerate the ${launcher==='lunar-sling'?'50-g sling':'1,000 m/s² driver'}`);
  debit(check,loc,id,q);
 }
 const budget=functionBudget(w,loc),power=Math.min(budget['electric-power']??0,budget['heat-rejection']??0);
 if(power<=0)throw new Error('Driver needs available solar power and cooling');
 const p=driverPropulsion(mass,power,launcher),quote=quoteInputs(check,loc,p.fuel,false);
 return {...p,power,quote,mass};
}
export function launchDriver(w:World,loc:string,cargo:Ledger,scheduleId?:string,launcher:'mass-driver'|'lunar-sling'='mass-driver') {
 const {r,deltaV,fuel,energy,charge,duration}=quoteDriver(w,loc,cargo,launcher);
 for(const [id,q] of Object.entries(cargo))debit(w,loc,id,q);debit(w,loc,'cinderburn',Q);takeMaterials(w,loc,fuel);
 const flightId=nextId(w,'driver-flight'),finish=w.time+duration;
 w.flights.push({id:flightId,scheduleId,plan:{mode:'MassDriver',launcher,origin:loc,destination:'llo',craft:'cinderburn',returnToOrigin:false,cargo:clone(cargo),buyInputs:false},cargo:clone(cargo),craft:{cinderburn:Q},propellant:fuel,departure:w.time,launchAt:w.time+charge,arrival:finish,finish,arrived:false,phases:[`Charge ${energy.toExponential(3)} J · ${r.launchMps.toFixed(1)} m/s ramp · ${deltaV.toFixed(1)} m/s insertion including 100 m/s margin`]});
 w.batches.push({id:nextId(w,'driver-charge'),actorItem:onlineId(launcher),status:'running',location:loc,recipe:'driver charge and launch',count:1,inputs:{},outputs:{},reserved:{[onlineId(launcher)]:Q},functions:{'electric-power':energy/charge,'heat-rejection':energy/charge},start:w.time,finish:w.time+charge,paused:false});
 log(w,'Lunar driver committed: package insertion fuel and LLO capture accounted.');return flightId;
}
export const seedManifest:Ledger={robot:100*Q,factory:Q,refinery:Q,'chemical-plant':Q,'solar-array':exact(100000),radiator:exact(50000),'industrial-vessel':2*Q,battery:exact(1200),'power-electronics':exact(600),electronics:exact(3000),steel:exact(10000),polymer:exact(5000)};
export const seedLocations=locations.filter(l=>['moon-equator','moon-pole','mars'].includes(l.id));
export const driverReference=()=>({...idealLloDelivery(),marginMps:100,dutyKgPerDay:1000000});
export const daySeconds=DAY;
/** Local transfer (or operation-shortfall purchase) into explicitly chosen shells. */
export function fillVessels(w:World,loc:string,design:string,material:string,kg:number,buy=false,lanes=1) {
  if(!Number.isSafeInteger(lanes)||lanes<1)throw new Error('Transfer lanes must be whole workshops');
  if(kg<=0)throw new Error('Choose a positive fill mass');
  const tank=tankMap[design];if(!tank?.capacity[material])throw new Error('Shell is not rated for this species/phase');
  const budget=functionBudget(w,loc),power=Math.min(100000*lanes,budget['electric-power']??0,budget['heat-rejection']??0);
  if(power<=0||(available(w,loc)[onlineId('repair-unit')]??0)<lanes*Q)throw new Error('Transfer needs a repair unit with compatible fittings, power and cooling');
  const quote=quoteInputs(w,loc,{[material]:kg},buy);acquire(w,loc,quote);
  const inputs=takeMaterials(w,loc,{[material]:kg});
  // A requested fill is an exact output lot, not an instruction to top up
  // unrelated partial tanks. Their remaining contents stay in their own Items.
  const shells=Math.ceil(kg/exact(tank.capacity[material]))*Q;
  if((available(w,loc)[design]??0)<shells)throw new Error('Exact fill needs empty receiving shells');
  const before:Ledger={[design]:shells};
  const after={...before};deposit(after,material,kg);const outputs:Ledger={};
  for(const key of new Set([...Object.keys(before),...Object.keys(after)])){const diff=(after[key]??0)-(before[key]??0);if(diff<0){debit(w,loc,key,-diff);add(inputs,key,-diff);}else if(diff>0)outputs[key]=diff;}
  const refundInputs={...inputs};delete refundInputs[material];deposit(refundInputs,material,kg);
  const duration=Number(Math.max(60,Math.ceil(Number(kg)*1e6/power)));
  w.batches.push({id:nextId(w,'fill'),actorItem:onlineId('repair-unit'),status:'running',location:loc,recipe:`fill ${design} with ${material}`,count:1,refundInputs,inputs,outputs,reserved:{[onlineId('repair-unit')]:lanes*Q},functions:{'electric-power':power,'heat-rejection':power},start:w.time,finish:w.time+duration,paused:false});
  return quote;
}
