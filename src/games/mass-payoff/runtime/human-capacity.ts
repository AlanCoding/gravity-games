import {canOperate} from '../data/environment';
import {robotCount} from './pools';
import {installOnlineCatalog,onlineId,maintenanceKgPerDay} from './online-catalog';
/** Location-wide support calculation. Programs describe work, never own stock. */
import {items,recipes,locations,constructionRobot,type Stock,type Recipe} from '../data/catalog';
import {defaultElementForms} from '../data/forms';
import {habitats,occupantNeeds} from '../data/population';
import {Q,exact,add,type Ledger} from './exact';
import {type World,available} from './state';
import {tankMap,tankInfo,isFluid,transitGroups} from './content';
import {contents,deposit} from './materials';
import {supportProcess,supportCadence,startupBounds} from './support-startup';
import './legacy-support';

export const residentTypes=['person','person-true-believer','person-redneck'] as const;
export const HOUR=3600;
const manufacturing:Record<string,string>={food:'grow-food',electronics:'make-electronics',steel:'make-steel',polymer:'make-polymer',textiles:'make-textiles','medical-supplies':'make-medical-supplies','precision-parts':'make-precision-parts','liquid-water':'melt-water',water:'make-water'};
const plus=(s:Stock,id:string,q:number)=>{s[id]=(s[id]??0)+q;};
export interface HumanProgram {population:Ledger; installation:Ledger; minimum:Ledger; rates:Stock; buffer:Ledger; stock:Ledger; functions:Stock; flowFunctions:Stock; flowHosts:Stock; duty:Stock; processes:Record<string,Recipe>; pipelineDays:number}
export interface SupportAssessment {feasible:boolean; missing:Ledger; blockers:string[]; program:HumanProgram}
export const populationSize=(p:Ledger)=>Object.values(p).reduce((n,q)=>n+q,0);
export function residents(w:World,loc:string):Ledger {
 if(loc==='earth'&&w.cash!==null)return {...w.humanSupport?.earth?.target};
 return Object.fromEntries(residentTypes.map(id=>[id,w.inventories[loc][id]??0]).filter(([,q])=>q!==0)) as Ledger;
}
export function incoming(w:World,loc:string):Ledger {
 const p:Ledger={};for(const f of w.flights)if(!f.arrived&&f.plan.destination===loc)for(const id of residentTypes)if(f.cargo[id])add(p,id,f.cargo[id]);if(loc!=='mars')return p;
 const count=(s:Ledger)=>{for(const [berth,group] of Object.entries(transitGroups))if(s[berth])add(p,group,s[berth]);};
 for(const s of Object.values(w.inventories))count(s);
 for(const f of w.flights)if(!f.arrived)count(f.cargo);
 for(const j of w.batches.filter(b=>(b.status??'running')==='running')){if(j.recipe.startsWith('prepare:'))count(j.outputs);else if(j.recipe.startsWith('wake:'))count(j.inputs);}
 return p;
}
export function obligations(w:World,loc:string){const p=residents(w,loc);for(const [id,q] of Object.entries(incoming(w,loc)))add(p,id,q);return p;}
function housing(population:Ledger,loc:string,stock?:Ledger):Stock {
 const active:Stock={},remaining:Stock={};
 const order=Object.keys(habitats).filter(id=>canOperate(items[id],locations.find(l=>l.id===loc)!)).sort((a,b)=>habitats[b].volumeM3-habitats[a].volumeM3);
 for(const id of order)remaining[id]=0;
 for(const group of ['person-redneck','person','person-true-believer']){
  let volume=Number(population[group]??0)*occupantNeeds[group].volumeM3PerUnit;
  const grades=['minimal','standard','palace'],needed=grades.indexOf(occupantNeeds[group].minimumGrade);
  const allowed=order.filter(id=>grades.indexOf(habitats[id].grade)>=needed);
  if(!allowed.length)throw new Error('No qualified habitat for this population at '+loc);
  for(const id of [...allowed].reverse()){
   const free=remaining[id],used=Math.min(volume,free);volume-=used;remaining[id]-=used;
   const count=Math.min(Math.ceil(volume/habitats[id].volumeM3),stock?Math.max(0,Number(stock[id]??0)-(active[id]??0)):Infinity);
   if(count){plus(active,id,count);const take=Math.min(volume,count*habitats[id].volumeM3);volume-=take;remaining[id]+=count*habitats[id].volumeM3-take;}
  }
  // Deficit explanation uses the group's smallest compatible design.
  if(volume>0){const id=allowed[allowed.length-1],n=Math.ceil(volume/habitats[id].volumeM3);plus(active,id,n);remaining[id]+=n*habitats[id].volumeM3-volume;}
 }
 // Biology and the shared civil service floor need room once at this location.
 let extra=1100;for(const id of [...order].reverse()){const used=Math.min(extra,remaining[id]);extra-=used;remaining[id]-=used;}
 if(stock)for(const id of [...order].reverse())if(extra>0){const count=Math.min(Math.ceil(extra/habitats[id].volumeM3),Math.max(0,Number(stock[id]??0)-(active[id]??0)));if(count){plus(active,id,count);extra=Math.max(0,extra-count*habitats[id].volumeM3);}}
 if(extra>0){const id=Object.keys(active).sort((a,b)=>habitats[a].volumeM3-habitats[b].volumeM3)[0]??order[order.length-1];plus(active,id,Math.ceil(extra/habitats[id].volumeM3));}
 return active;
}
export const wholeProcess=(r:Recipe)=>Object.keys({...r.inputs,...r.outputs}).some(id=>items[id]?.discrete);
function ratesFor(location:string,population:Ledger,installation:Stock,homes:Stock,_duty:Stock,independent:boolean|'biological'=true):Stock {
 const people=Number(populationSize(population));
 const rates:Stock={'support-biomatter':installation.biomatter??10,'provide-local-information':Math.ceil((people+10)/1000),'provide-civil-services':people/1000};
 installOnlineCatalog();
 for(const [id,q] of Object.entries(population))if(q)rates[`support-${id}`]=Number(q);
 for(const [id,q] of Object.entries(homes))rates[`operate-${id}`]=q;
 rates['maintain-infrastructure']=Object.entries(installation).reduce((n,[id,q])=>n+q*maintenanceKgPerDay(id),0);
 if(!independent)return rates;
 const natural=locations.find(l=>l.id===location)!.initialInventoryKg;
 const feedRecipes:Record<string,string>={...manufacturing,
  'aluminum-metal':'electrolyze-alumina',alumina:'extract-alumina',
  'native-iron':'refine-fayalite','silicon-solid':'refine-fayalite','native-copper':'recover-copper-bearing-basalt',
  'red-phosphorus':'refine-hydroxylapatite',hydroxylapatite:'recover-phosphate-bearing-basalt',
  'native-sulfur':'refine-troilite',graphite:'electrolyze-co2',
  'hydrogen-gas':'electrolyze-water','oxygen-gas':'electrolyze-water',co2:'capture-co2','nitrogen-gas':'capture-nitrogen-gas'};
 // Recovery is useful because it supplies recurring demand, not because all
 // positive outputs must disappear. Tailings and manufactured trash may remain.
 for(let pass=0;pass<120;pass++){
  const net:Stock={};for(const [id,n] of Object.entries(rates)){const r=recipes.find(r=>r.id===id)!;if(!r.sourceAtmosphere)for(const [i,q] of Object.entries(r.inputs))plus(net,i,-q*n);for(const [el,q] of Object.entries(r.elementInputs))plus(net,defaultElementForms[el],-q*n);for(const [i,q] of Object.entries(r.outputs))plus(net,i,q*n);}
  const tolerance=Math.max(1e-8,...Object.values(rates).map(q=>Math.abs(q)*1e-12));let changed=false;
  for(const [waste,recovery] of [['wastewater','recover-water'],['biological-residue','recover-biological-waste'],['maintenance-residue','sort-maintenance-residue']])if((net[waste]??0)>tolerance){const r=recipes.find(r=>r.id===recovery)!;plus(rates,r.id,net[waste]/r.inputs[waste]);changed=true;}
  if(location==='earth')for(const [waste,q] of Object.entries(net))if(q>tolerance&&['service-trash','robot-repair-residue'].includes(waste)){
   const r=recipes.find(r=>r.id===`plasma-arc-${waste}`)!;plus(rates,r.id,q/r.inputs[waste]);changed=true;
  }
  if(changed)continue;
  // Pure forms are interchangeable only after an actual recovery process.
  for(const [id,q] of Object.entries(net))if(q>tolerance&&Object.keys(items[id].composition).length===1){const el=Object.keys(items[id].composition)[0],canonical=defaultElementForms[el];if(canonical&&canonical!==id){plus(net,canonical,q);net[id]=0;}}
  for(const [id,q] of Object.entries(net))if(q< -tolerance&&!(natural[id]>0)){
   if(independent==='biological'&&!['food','liquid-water','water','co2','oxygen-gas','hydrogen-gas','nitrogen-gas','red-phosphorus','native-sulfur'].includes(id))continue;
   // An import-supported biosphere may receive makeup water. Do not demand
   // synthesis from hydrogen that itself must be electrolyzed from water.
   if(independent==='biological'&&['water','liquid-water'].includes(id)&&!(natural.water>0))continue;
   const r=recipes.find(r=>r.id===feedRecipes[id]);
   if(!r)throw new Error(`No local support production for ${id} at ${location}`);
   if(r.sourceAtmosphere&&!locations.some(l=>l.id===`${location}-atmosphere`)){if(independent==='biological')continue;throw new Error(`No local atmosphere for ${id} at ${location}`);}
   plus(rates,r.id,-q/r.outputs[id]);changed=true;
  }
  if(!changed)return rates;
 }
 throw new Error('Shared support material closure did not converge');
}
const programs=new Map<string,HumanProgram>();
/** A deterministic recipe policy, not a population template. Whole capacity is
 * rounded once after summing all local demand. Extra idle assets add no demand. */
export function humanProgram(loc:string,population:Ledger,stock?:Ledger,independent:boolean|'biological'=true):HumanProgram {
 for(const [id,q] of Object.entries(population))if(!residentTypes.includes(id as typeof residentTypes[number])||q<0||q%Q)throw new Error('Choose whole residents of a known type');
 const l=locations.find(l=>l.id===loc);if(!l||!['earth','mars','leo','llo','moon-equator','moon-pole'].includes(loc))throw new Error('No qualified human habitat at this location');
 if(!populationSize(population))return {population:{},installation:{},minimum:{},rates:{},buffer:{},stock:{},functions:{},flowFunctions:{},flowHosts:{},duty:{},processes:{},pipelineDays:0};
 const homes=housing(population,loc,stock?Object.fromEntries(Object.entries(stock).map(([id,q])=>[items[id]?.offlineId??id,q])):undefined),key=JSON.stringify([independent,loc,residentTypes.map(id=>String(population[id]??0)),homes,stock?Object.keys(habitats).map(id=>String(stock[onlineId(id)]??0)):null]);
 const cached=programs.get(key);if(cached)return cached;
 const installation:Stock={biomatter:10,...Object.fromEntries(Object.entries(homes).map(([id,q])=>[onlineId(id),q]))};const minimum:Ledger={};let duty:Stock={},rates:Stock={},functions:Stock={},flowFunctions:Stock={},flowHosts:Stock={},processes:Record<string,Recipe>={};
 let bounds:ReturnType<typeof startupBounds>|undefined,converged=false;
 for(let pass=0;pass<160;pass++){
  rates=ratesFor(loc,population,installation,homes,duty,independent);
  const cadence=supportCadence(rates),process=(r:Recipe)=>wholeProcess(r)?supportProcess(r,cadence):r;
  bounds=startupBounds(rates,loc,process,independent===true?undefined:independent==='biological'?30:180);
  const host:Stock={},f:Stock={},peak:Stock={},wholePeak:Stock={};flowFunctions={};flowHosts={};let robotDuty=0,gas=0;
  processes={};
  for(const [id,n] of Object.entries(rates)){
   const r=processes[id]=process(recipes.find(r=>r.id===id)!);
   const concurrent=n*r.durationSeconds/86400;
   for(const u of r.uses.filter(u=>u.kind!=='require-function'||!items[r.actorItem??'']?.baselineServices?.[u.function]))if(u.kind==='use-item')plus(host,u.item,u.quantity*concurrent);else{plus(f,u.function,u.amount*concurrent);peak[u.function]=Math.max(peak[u.function]??0,u.amount);if(u.function==='construction')robotDuty+=u.amount*concurrent*86400/100;}
   if(wholeProcess(r)){for(const u of r.uses)if(u.kind==='require-function')wholePeak[u.function]=Math.max(wholePeak[u.function]??0,u.amount);}
   else for(const u of r.uses)if(u.kind==='require-function')plus(flowFunctions,u.function,u.amount*concurrent);else plus(flowHosts,u.item,u.quantity*concurrent);
   for(const [i,q] of Object.entries(r.outputs))if(isFluid(i))gas+=q*n;
  }
  for(const [id,q] of Object.entries(installation))for(const [fn,n] of Object.entries(items[id]?.baselineServices??{}))plus(f,fn,n*q);
  duty={...host,robot:robotDuty,'service-robot':f['service-work']??0};
  const transfer=2e6+gas*1e6/86400;
  for(const fn of ['electric-power','heat-rejection']){
   const charging=fn==='electric-power'?robotDuty*constructionRobot.sitePowerW:0;
   f[fn]=Math.max((f[fn]??0)+(wholePeak[fn]??0),peak[fn]??0)+transfer+charging;
   flowFunctions[fn]=(flowFunctions[fn]??0)+transfer+((flowFunctions.construction??0)*86400/100)*constructionRobot.sitePowerW;
  }
  functions=f;
  let changed=false;const grow=(id:string,q:number)=>{id=onlineId(id);if(q>(installation[id]??0)+1e-7){installation[id]=q;changed=true;}};
  // Shared downtime cover scales with the actual replacement pipeline. At
  // small scale this is one standby; at city scale it covers simultaneous work.
  for(const [id,q] of Object.entries(host))if(items[id].kind==='equipment'){
   const item=items[id],life=item.wear?item.wear.activeUseSeconds/86400:item.lifetimeDays;
   const replacement=processes[item.wear?`repair-${id}`:`build-${id}`];
   const downtime=life&&replacement?(installation[id]??q)/life*replacement.durationSeconds/86400:0;
   minimum[id]=exact(item.discrete?Math.ceil(q-1e-10):Math.ceil(q));
   grow(id,item.discrete?Math.ceil(q-1e-10)+(item.endOfLife?Math.max(1,Math.ceil(downtime)):0):Math.ceil(q));
  }
  grow('biomatter',Math.max(10,Math.ceil(host.biomatter??0)));
  grow('robot',Math.ceil((robotDuty+(peak.construction??0)*86400/100)*1.1)+1);
  const serviceDuty=f['service-work']??0,serviceRepair=processes['repair-service-robot'];
  const serviceStandby=serviceRepair&&items['service-robot'].wear?Math.ceil(serviceDuty/(items['service-robot'].wear!.activeUseSeconds/86400)*(serviceRepair.durationSeconds/86400+1)):0;
  grow('service-robot',Math.ceil(serviceDuty)+Math.max(1,serviceStandby));
  minimum[onlineId('service-robot')]=exact(Math.ceil(serviceDuty));minimum[onlineId('robot')]=exact(Math.ceil(robotDuty+(peak.construction??0)*86400/100));
  grow('solar-array',Math.ceil(f['electric-power']/(200*l.solarAvailability/l.solarDistanceAu**2)*(independent?1.1:1.5)));grow('radiator',Math.ceil(f['heat-rejection']/200*(independent?1.1:1.5)));
  const volume=Object.entries(homes).reduce((n,[id,q])=>n+q*habitats[id].volumeM3,0),space=f['habitat-volume']??0;
  let extraSpace=space-volume;
  if(stock)for(const id of Object.keys(habitats).filter(id=>canOperate(items[id],l!)).sort((a,b)=>habitats[a].volumeM3-habitats[b].volumeM3))if(extraSpace>1e-7){const count=Math.min(Math.ceil(extraSpace/habitats[id].volumeM3),Math.max(0,Number(stock[onlineId(id)]??0)-(homes[id]??0)));if(count){homes[id]=(homes[id]??0)+count;grow(id,homes[id]);extraSpace-=count*habitats[id].volumeM3;}}
  if(extraSpace>1e-7){const id=Object.keys(homes).sort((a,b)=>habitats[a].volumeM3-habitats[b].volumeM3)[0],extra=Math.ceil(extraSpace/habitats[id].volumeM3);homes[id]+=extra;grow(id,homes[id]);}
  for(const fn of ['information','services']){const provider=Object.values(items).find(i=>i.online&&i.provides.some(p=>p.function===fn));const output=provider?.provides.find(p=>p.function===fn)?.amount;if(provider&&output)grow(provider.id,Math.ceil((f[fn]??0)/output));}
  for(const [id,q] of Object.entries(bounds.containment))grow(id,q);
  if(!changed){converged=true;break;}
 }
 if(!converged||!bounds)throw new Error('Shared capacity calculation incomplete: '+JSON.stringify(installation));
 const equipment=Object.fromEntries(Object.entries(installation).map(([id,n])=>[id,exact(n)])),physical={...equipment};
 for(const [id,q] of Object.entries(bounds.buffer))deposit(physical,id,q);
 const result={population:{...population},installation:equipment,minimum,rates,buffer:bounds.buffer,stock:physical,functions,flowFunctions,flowHosts,duty,processes,pipelineDays:bounds.pipelineDays};
 if(programs.size>256)programs.delete(programs.keys().next().value!);programs.set(key,result);return result;
}
export function assessPopulation(w:World,loc:string,population:Ledger,independent:boolean|'biological'=true):SupportAssessment {
 if(independent===false&&w.locationPlans?.[loc]?.targets.some(t=>t.enabled&&t.support))independent='biological';
 const free=available(w,loc);
 // The ongoing support program's own working machines still contribute to its
 // capacity. Discretionary jobs remain excluded from this view.
 const ownPipelines=new Map<string,Ledger>();
 for(const b of w.batches.filter(b=>b.support&&(b.status??'running')==='running'))if(b.location===loc){for(const [id,q] of Object.entries(b.reserved??{}))add(free,id,q);if(b.pipelineKey){const held=ownPipelines.get(b.pipelineKey)??{};for(const [id,q] of Object.entries(b.pipelineReserved??{}))held[id]=Math.max(held[id]??0,q);ownPipelines.set(b.pipelineKey,held);}}
 const pooled:Ledger={};for(const held of ownPipelines.values())for(const [id,q] of Object.entries(held))add(pooled,id,q);for(const [id,q] of Object.entries(pooled))add(free,id,items[id]?.discrete?Math.ceil(q-1e-10):q);
 const program=humanProgram(loc,population,free,independent),missing:Ledger={},blockers:string[]=[];
 if(independent){
  const natural=locations.find(l=>l.id===loc)!.initialInventoryKg;
  for(const r of Object.values(program.processes)){
   const rate=program.rates[r.id];
   if(r.sourceAtmosphere){const gas=Object.keys(r.inputs)[0],source=w.inventories[`${loc}-atmosphere`];if(!source||source[gas]<r.inputs[gas]*rate)blockers.push(`Local atmospheric feed exhausted: ${gas}`);}
   else for(const [id,q] of Object.entries(r.inputs))if(natural[id]>0&&contents(free,id)<q*rate)blockers.push(`Local natural feed exhausted: ${id}`);
  }
 }
 // Count shell capacity regardless of immutable fill type; matter stays where it is.
 for(const [id,q] of Object.entries(program.installation)){
  const have=tankMap[id]?Object.entries(free).reduce((n,[key,count])=>n+(tankInfo(key)?.design.id===id?count:0),0)+w.batches.filter(b=>b.location===loc&&b.support&&(b.status??'running')==='running').reduce((sum,b)=>sum+Object.entries(b.inputs).reduce((n,[key,count])=>n+(tankInfo(key)?.design.id===id?count:0),0),0):id==='robot'?robotCount(free):free[id]??0;
  if(have<q)missing[id]=q-have;
 }
 const previous=w.humanSupport?.[loc]&&populationSize(obligations(w,loc))?humanProgram(loc,obligations(w,loc),free,independent):undefined;
 for(const [id,q] of Object.entries(program.buffer)){
  // Existing circulating work is not required to turn back into startup feed.
  const need=q-(previous?.buffer[id]??0),have=contents(free,id)+w.batches.filter(b=>b.location===loc&&b.support&&(b.status??'running')==='running'&&!b.sourceInputs).reduce((n,b)=>n+contents(b.inputs,id),0);if(need>have+1e-8)add(missing,id,need-have);
 }
 if(previous&&independent){
  for(const [id,rate] of Object.entries(program.rates)){const r=program.processes[id];if(!r.subjectItem)continue;for(const [input,q] of Object.entries(r.inputs)){const need=rate*q*(w.productionStep??3600)/86400;if(contents(free,input)+1e-8<need)blockers.push(`Next living batch needs local ${input}`);}}
  // An open local production network may accumulate waste and vent surplus.
  // Its admission buffer is not an eternally conserved closed-loop envelope.
  // Actual next-batch feed, local source availability and capacity are checked above.

 }
 const l=locations.find(l=>l.id===loc)!;
 const supplied:Stock={'electric-power':Number(free[onlineId('solar-array')]??0)*200*l.solarAvailability/l.solarDistanceAu**2,'heat-rejection':Number(free[onlineId('radiator')]??0)*200,construction:robotCount(free)*100/86400,'service-work':Number(free[onlineId('service-robot')]??0)};
 for(const j of w.batches)if(j.location===loc&&(j.status??'running')==='running'&&!j.support)for(const [fn,q] of Object.entries(j.functions))supplied[fn]=(supplied[fn]??0)-q;
 for(const fn of Object.keys(supplied))if((program.functions[fn]??0)>supplied[fn]+1e-7)blockers.push(`${fn} capacity is occupied or insufficient`);
 for(const id of Object.keys(missing))blockers.push(`${id}: ${Number(missing[id])} more required for this population`);
 return {feasible:!blockers.length,missing,blockers,program};
}
export function additionalCapacity(w:World,loc:string,group:string,independent:boolean|'biological'=true){
 if(!residentTypes.includes(group as typeof residentTypes[number]))throw new Error('Unknown resident type');
 const base=obligations(w,loc),free=available(w,loc);
 const totalVolume=Object.entries(habitats).filter(([id])=>canOperate(items[id],locations.find(l=>l.id===loc)!)).reduce((v,[id,h])=>v+Number(free[onlineId(id)]??0)*h.volumeM3,0);
 let low=0,high=Number(Math.max(0,Math.floor(totalVolume/occupantNeeds[group].volumeM3PerUnit)));
 const initial=assessPopulation(w,loc,base,independent);if(!initial.feasible)return {additional:0,blocker:initial.blockers[0],assessment:initial};
 while(low<high){const mid=Math.floor((low+high+1)/2),p={...base};add(p,group,mid*Q);if(assessPopulation(w,loc,p,independent).feasible)low=mid;else high=mid-1;}
 const next={...base};add(next,group,(low+1)*Q);const assessment=assessPopulation(w,loc,next,independent);
 return {additional:low,blocker:assessment.blockers[0]??'Habitat capacity',assessment};
}

export const operatingProgram=(w:World,loc:string,population=obligations(w,loc))=>humanProgram(loc,population,w.inventories[loc],w.locationPlans?.[loc]?.targets.some(t=>t.enabled&&t.support&&!t.support.permanent)?'biological':!w.humanSupport[loc]?.provisional);
