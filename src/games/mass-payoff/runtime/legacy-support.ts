import {supportProcess,supportCadence,startupBounds} from './support-startup';
import {habitats,occupantNeeds} from '../data/population';
import {recipeRobotCount} from '../data/construction-power';
import { items, recipes, locations, earthRetirementOutputs, constructionRobot, type Stock, type Recipe } from '../data/catalog';
import { type SupportPlan, auditSupportRates } from '../data/closed-support';
import { referenceSupportPlan } from '../data/support-reference';
import { defaultElementForms, recoveredElementForms } from '../data/forms';
import { Q, exact, add, min, ceilDiv, type Ledger } from './exact';
import { tankMap, tankKey, tankInfo, isFluid, definition } from './content';
import { type World, type SupportCertificate, DAY, available, log } from './state';
import { contents, withdraw, deposit, ledgerMass } from './materials';
const VERSION=3;
const manufacturing:Record<string,string>={food:'grow-food',electronics:'make-electronics',steel:'make-steel',polymer:'make-polymer',textiles:'make-textiles','medical-supplies':'make-medical-supplies','precision-parts':'make-precision-parts','liquid-water':'melt-water',water:'make-water'};
// New shells are recoverable capital in the same material closure as other machinery.
for(const t of Object.values(tankMap)) {
  const id=`recover-broken-${t.id}`;
  if(!recipes.some(r=>r.id===id))recipes.push({id,inputs:{[`broken-${t.id}`]:1},elementInputs:{},outputs:{'native-iron':t.shellKg*.98,graphite:t.shellKg*.02},uses:[{kind:'use-item',item:'refinery',quantity:1},{kind:'require-function',function:'electric-power',amount:5e6,unit:'W'},{kind:'require-function',function:'heat-rejection',amount:5e6,unit:'W'}],durationSeconds:t.shellKg*8.64,emits:[],environment:'any',evidence:items.steel.evidence});
}
const plus=(s:Stock,id:string,q:number)=>{s[id]=(s[id]??0)+q;};
function supportRates(installation:Stock,group:string,people:number,version=VERSION) {
  const habitat=group==='person-redneck'?'palace-habitat':version>=3&&group==='person-true-believer'?'minimal-habitat':'standard-habitat';
  const rates:Stock={[`support-${group}`]:people,'support-biomatter':10,[`operate-${habitat}`]:version>=3?Math.ceil((1000*occupantNeeds[group].volumeM3PerUnit+1001)/habitats[habitat].volumeM3):11,'provide-local-information':11,'provide-civil-services':people/1000},wear:Stock={};
    for(const [id,q] of Object.entries(installation)){
      const i=items[id],days=i.wear?i.wear.activeUseSeconds/86400:i.lifetimeDays,broken=i.wear?.brokenItem??i.endOfLife?.brokenItem;
      if(!days||!broken)continue;
      plus(wear,id,-q/days);plus(wear,broken,q/days);
      if(i.wear)plus(rates,`repair-${id}`,q/days);
      else{const build=recipes.find(r=>r.id===`build-${id}`)!;plus(rates,build.id,q/days/build.outputs[id]);plus(rates,`recover-${broken}`,q/days);}
    }
    for(let layer=0;layer<40;layer++){
      const net={...wear};for(const [id,rate] of Object.entries(rates)){const r=recipes.find(r=>r.id===id);if(!r)throw new Error(`Missing support recipe ${id}`);for(const [i,q] of Object.entries(r.inputs))plus(net,i,-q*rate);for(const [i,q] of Object.entries(r.outputs))plus(net,i,q*rate);}
      let changed=false;
      // Recycle water as water before selecting make-up manufacturing. Otherwise
      // the iteration manufactures clean water and only later notices recovery.
      if(version>=3){
        for(const [id,q] of Object.entries(net))if(q>1e-8){
          const r=recipes.find(r=>r.id===(id==='wastewater'?'recover-water':`plasma-arc-${id}`));
          if(r){plus(rates,r.id,q/r.inputs[id]);changed=true;}
        }
        if(changed)continue;
      }
      for(const [id,q] of Object.entries(net))if(q< -1e-8&&manufacturing[id]){const r=recipes.find(r=>r.id===manufacturing[id])!;plus(rates,r.id,-q/r.outputs[id]);changed=true;}else if(version<3&&q>1e-8){const r=recipes.find(r=>r.id===`plasma-arc-${id}`);if(r){plus(rates,r.id,q/r.inputs[id]);changed=true;}}
      if(!changed)break;
    }
  return rates;
}
const cache=new Map<string,SupportBlueprint>();
// These recipes depend only on the cached blueprint, not daily inventory or
// population. Avoid recompiling every process on every simulated support day.
const operatingRecipes=new WeakMap<SupportBlueprint,Map<string,Recipe>>();
export interface SupportBlueprint { plan:SupportPlan; stock:Ledger; installation:Ledger; buffer:Ledger; transferPowerW:number; notes:string[] }
/** Compiler uses conservative interval bounds rather than assuming fractional machines.
 * For each recipe, ceil(rate × latency)+1 concurrent batches bounds any daily cadence.
 * Whole replacement units are staggered at or before rated life; the daily burst is bounded.
 */
export function supportBlueprint(location='earth',group='person',version=VERSION):SupportBlueprint {
  const key=`${location}:${group}:${version}`;if(cache.has(key))return cache.get(key)!;
  if(!['earth','mars','leo','llo','moon-equator','moon-pole'].includes(location))throw new Error('No certified support environment for this location');
  if(!['person','person-true-believer','person-redneck'].includes(group))throw new Error('Unsupported population group');
  const initial=referenceSupportPlan(location,version>=2),installation={...initial.installation};
  delete installation.person;installation[group]=1000;
  if(group==='person-redneck'){delete installation['standard-habitat'];installation['palace-habitat']=12;}
  // 2,000 tanks: nominal CO2 working capacity 360,000 t, separate species, empty spares.
  installation['industrial-vessel']=version>=3?2:2000;
  if(version>=3){
    // Recompile capacity from the actual group instead of inheriting an ordinary
    // reference's peak-sized industrial plant.
    for(const id of Object.keys(installation))if(items[id].kind==='equipment')installation[id]=items[id].discrete?2:0;
    if(group==='person-true-believer'){delete installation['standard-habitat'];installation['minimal-habitat']=2;}
  }
  const habitat=group==='person-redneck'?'palace-habitat':version>=3&&group==='person-true-believer'?'minimal-habitat':'standard-habitat';
  let plan:SupportPlan={...initial,installation,habitatClaims:[{habitatItem:habitat,occupantItem:group,quantity:1000},{habitatItem:habitat,occupantItem:'biomatter',quantity:10}]};

  let converged=false;
  for(let pass=0;pass<150;pass++) {
    const rates=supportRates(installation,group,1000,version);
    plan={...plan,batchesPerDay:rates};
    const bounds=version>=3?startupBounds(rates,location):undefined;
    const hosts:Stock={},functions:Stock={};
    for(const [id,rate] of Object.entries(rates)){
      const raw=recipes.find(r=>r.id===id)!,r=bounds?supportProcess(raw,bounds.cadence):raw;
      // Subject/support operating flows run continuously; industrial recipes are batched.
      const concurrent=r.subjectItem||r.emits.length?rate*r.durationSeconds/86400:Math.ceil(rate*r.durationSeconds/86400)+1;
      for(const u of r.uses)if(u.kind==='use-item')plus(hosts,u.item,u.quantity*concurrent);else plus(functions,u.function,u.amount*concurrent);
      // Support's industrial groups are uniformly phased. Charging follows the
      // actual average working duty, not the conservative spare-team bound.
      if(version>=2){const active=recipeRobotCount(r)*rate*r.durationSeconds/86400;plus(functions,'electric-power',active*constructionRobot.sitePowerW);plus(functions,'heat-rejection',active*constructionRobot.heatRejectionW);}
    }
    // Transfer/compression/cooling plant budget: 1 MJ per kg of gas throughput,
    // conservative 24h bound plus 2 MW standing cryogenic bus.
    let gasKg=0;for(const [id,rate] of Object.entries(rates)){const r=recipes.find(r=>r.id===id)!;for(const [i,q] of Object.entries(r.outputs))if(isFluid(i))gasKg+=q*rate;}
    const transferPower=2e6+gasKg*1e6/86400;plus(functions,'electric-power',transferPower);plus(functions,'heat-rejection',transferPower);
    let changed=false;const grow=(id:string,n:number)=>{if(n>(installation[id]??0)+1e-6){installation[id]=n;changed=true;}};
    if(bounds)grow('industrial-vessel',bounds.shells);
    for(const [id,q] of Object.entries(hosts))if(items[id].kind==='equipment')grow(id,items[id].discrete?Math.ceil(q)+2:Math.ceil(q*1.1));
    grow('robot',Math.ceil((functions.construction??0)*86400/100*1.1)+2);
    grow('service-robot',Math.ceil((functions['service-work']??0)*1.1)+2);
    const l=locations.find(l=>l.id===location)!;
    grow('solar-array',Math.ceil((functions['electric-power']??0)/(200*l.solarAvailability/l.solarDistanceAu**2)*1.1));grow('radiator',Math.ceil((functions['heat-rejection']??0)/200*1.1));
    if(!changed){converged=true;break;}
  }
  if(!converged)throw new Error('Support capacity bounds did not converge');
  // Earlier certificates retain their original physical stock. Their existing
  // headroom must still cover today's robot demand; never grant upgrade capital.
  if(version===1){
    let watts=0,heat=0,gasKg=0;
    for(const [id,rate] of Object.entries(plan.batchesPerDay)){
      const r=recipes.find(r=>r.id===id)!,concurrent=r.subjectItem||r.emits.length?rate*r.durationSeconds/86400:Math.ceil(rate*r.durationSeconds/86400)+1;
      for(const u of r.uses)if(u.kind==='require-function'){if(u.function==='electric-power')watts+=u.amount*concurrent;if(u.function==='heat-rejection')heat+=u.amount*concurrent;}
      const active=recipeRobotCount(r)*rate*r.durationSeconds/86400;watts+=active*constructionRobot.sitePowerW;heat+=active*constructionRobot.heatRejectionW;
      for(const [id,q] of Object.entries(r.outputs))if(isFluid(id))gasKg+=q*rate;
    }
    const transfer=2e6+gasKg*1e6/86400,l=locations.find(l=>l.id===location)!;
    if(watts+transfer>installation['solar-array']*200*l.solarAvailability/l.solarDistanceAu**2||heat+transfer>installation.radiator*200)throw new Error('Earlier support installation lacks robot charging headroom');
  }
  const cadence=supportCadence(plan.batchesPerDay);
  const audit=auditSupportRates(plan,true,r=>version>=3?supportProcess(r,cadence):r);if(!audit.rateFeasible)throw new Error(`Support closure failed: ${audit.issues.join(', ')}`);
  const startup=version>=3?startupBounds(plan.batchesPerDay,location):undefined;
  const buffer:Ledger=startup?startup.buffer:{};
  // 400 days covers all modeled process latency plus a full batch at every node.
  // Broken forms are produced by wear, never imported as a startup entitlement.
  for(const [id,rate] of Object.entries(startup?{}:plan.batchesPerDay)){
    const r=recipes.find(r=>r.id===id)!;
    for(const [i,q] of Object.entries(r.inputs))if(!i.startsWith('broken-'))add(buffer,i,exact(q)*Number(Math.ceil(rate*(400+r.durationSeconds/86400))+2));
    for(const [el,q] of Object.entries(r.elementInputs))add(buffer,defaultElementForms[el],exact(q)*Number(Math.ceil(rate*(400+r.durationSeconds/86400))+2));
  }
  const stock:Ledger={},physicalInstallation:Ledger={};
  for(const [id,q] of Object.entries(installation))if(id!==group){stock[id]=exact(q);physicalInstallation[id]=exact(q);}
  for(const [id,q] of Object.entries(buffer))deposit(stock,id,q);
  const result={plan,stock,installation:physicalInstallation,buffer,transferPowerW:2e6,notes:['1,000 residents per block; conserved preference group',startup?`${startup.pipelineDays}-day pipeline bound; ${startup.shells} whole vessels; recycling waits for actual outputs`:'400-day startup buffers; explicit separate contained species','Rounded batch occupancy, working spares and early staggered replacement','Perfect elemental recovery is a provisional engineering abstraction; no imported feed']};
  cache.set(key,result);return result;
}
export function supportDeficits(w:World,loc:string,blocks:number,group='person') {
  const bp=supportBlueprint(loc,group),free=available(w,loc),missing:Ledger={},allocation:Ledger={},excess:Ledger={};
  // Select whole existing tanks. A support installation may retain surplus gas
  // in its last tank; it never invents an exact partial fill or transfers gas at
  // zero time. The extra matter is explicitly protected and conserved.
  let occupied=0;
  for(const [material,q] of Object.entries(bp.buffer))if(isFluid(material)){
    let left=q*blocks;
    for(const [id,n] of Object.entries(free).sort(([a],[b])=>Number((tankInfo(b)?.fill??0)-(tankInfo(a)?.fill??0)))){
      const t=tankInfo(id);if(!t||t.design.id!=='industrial-vessel'||t.material!==material||left<=0)continue;
      const count=min(n/Q,ceilDiv(left,t.fill));if(!count)continue;
      allocation[id]=count*Q;occupied+=count*Q;left-=count*t.fill;
    }
    if(left>0)missing[material]=left;else if(left<0)excess[material]=-left;
  }
  const shellCount=bp.installation['industrial-vessel']*blocks;
  if(occupied>shellCount)throw new Error('Consolidate support gases into fewer tanks before allocating support');
  for(const [id,q] of Object.entries(bp.stock))if(!tankInfo(id)?.fill){
    const need=id==='industrial-vessel'?shellCount-occupied:q*blocks;
    if(need)allocation[id]=need;
    if((free[id]??0)<need)missing[id]=need-(free[id]??0);
  }
  return {blueprint:bp,missing,allocation,excess};
}
export function certifySupport(w:World,loc:string,blocks=1,group='person') {
  if(blocks<=0)throw new Error('Positive block count required');
  const {blueprint:bp,missing,allocation:floors,excess}=supportDeficits(w,loc,blocks,group);if(Object.keys(missing).length)throw new Error(`Support needs ${Object.keys(missing).length} inventory entries; first: ${Object.keys(missing)[0]}`);
  const residents=1000*blocks*Q;
  if(loc==='earth'&&(available(w,loc)[group]??0)<residents)throw new Error('Insufficient unallocated residents');
  // At colonies this is admission capacity, initially unoccupied; no people are created.
  const population:Ledger={[group]:loc==='earth'?residents:0};
  if(loc==='earth')floors[group]=residents;
  const rates=Object.fromEntries(Object.entries(supportRates(bp.plan.installation,group,loc==='earth'?1000:0,VERSION)).map(([id,r])=>[id,r*Number(blocks)]));
  w.supports.push({location:loc,population,floors,rates,carries:{},pending:[],startupExcess:excess,next:w.time+DAY,cycles:0,version:VERSION,detail:`${blocks} blocks · ${group} · calculated startup and replacement bounds`});
  // Protected capital uses its explicit early replacement program, not ordinary wear.
  const toProtect={...floors};
  for(const cohort of w.wear)if(cohort.location===loc&&toProtect[cohort.item]){const take=min(cohort.quantity,toProtect[cohort.item]);cohort.quantity-=take;toProtect[cohort.item]-=take;}
  w.wear=w.wear.filter(c=>c.quantity>0);
  log(w,`Closed support installed at ${loc}; admission capacity ${residents/Q}.`);
}
function scaleOutput(rid:string,count:number,inputs:Ledger):Ledger {
  const r=recipes.find(r=>r.id===rid)!,out:Ledger={};for(const [id,q] of Object.entries(r.outputs))out[id]=exact(q)*count;
  const residual=ledgerMass(inputs)-ledgerMass(out);
  if(residual){const id=Object.keys(out).filter(id=>!items[id].discrete).sort((a,b)=>out[a]>out[b]?-1:1)[0];if(!id)throw new Error(`Support mass definition: ${rid}`);out[id]+=residual;}
  return out;
}
/** Locked quantities are allocation metadata on the ONE physical inventory.
 * Every internal debit/credit updates that floor atomically with the actual stock. */
function supportTick(w:World,s:SupportCertificate) {
  const stock=w.inventories[s.location];
  const applyDeposit=(id:string,q:number)=>{
    if(!isFluid(id)){add(s.floors,id,q);add(stock,id,q);return;}
    const before={...s.floors};deposit(s.floors,id,q);for(const key of new Set([...Object.keys(before),...Object.keys(s.floors)])){const delta=(s.floors[key]??0)-(before[key]??0);if(delta)add(stock,key,delta);}
  };
  for(const p of s.pending)if(p.due<=w.time)for(const [id,q] of Object.entries(p.outputs))applyDeposit(id,q);
  s.pending=s.pending.filter(p=>p.due>w.time);
  const group=Object.keys(s.population)[0],blocks=Number(s.detail.split(' ')[0]);
  const bp=supportBlueprint(s.location,group,s.version);
  let processes=operatingRecipes.get(bp);
  if(!processes){
    const cadence=supportCadence(bp.plan.batchesPerDay);
    processes=new Map(Object.keys(bp.plan.batchesPerDay).map(id=>{const r=recipes.find(r=>r.id===id)!;return [id,s.version>=3?supportProcess(r,cadence):r];}));
    operatingRecipes.set(bp,processes);
  }
  for(const [id,installed] of Object.entries(bp.installation)){
    const item=items[id],life=item.wear?item.wear.activeUseSeconds/86400:item.lifetimeDays,broken=item.wear?.brokenItem??item.endOfLife?.brokenItem;
    if(!life||!broken)continue;
    const carryKey=`wear:${id}`,rate=installed*blocks,den=Number(Math.ceil(life));const work=(s.carries[carryKey]??0)+rate;
    const step=item.discrete?Q:1;const worn=work/(den*step)*step;s.carries[carryKey]=work-worn*den;
    if(!worn)continue;
    // Shells must be empty for replacement. Spare shells allow gas to stay contained.
    if((s.floors[id]??0)<worn)throw new Error(`Support replacement reserve exhausted: ${id}`);
    add(s.floors,id,-worn);add(stock,id,-worn);applyDeposit(broken,worn);
  }
  for(const [rid,rate] of Object.entries(s.rates)){
    const r=processes.get(rid)!;
    // Unoccupied admission capacity retains machinery but does not invent metabolism.
    const adjusted=rate;
    const work=(s.carries[rid]??0)+exact(adjusted),count=min(work/Q,Number(Math.ceil(adjusted)));s.carries[rid]=work-count*Q;
    if(!count)continue;
    const inputs:Ledger={};for(const [id,q] of Object.entries(r.inputs))inputs[id]=exact(q)*count;
    for(const [el,q] of Object.entries(r.elementInputs)){
      let left=exact(q)*count;
      for(const id of Object.keys(items).sort()){const i=items[id];if(i.kind!=='material-form'||Object.keys(i.composition).length!==1||i.composition[el]!==1)continue;const take=min(left,contents(s.floors,id)-(inputs[id]??0)>0?contents(s.floors,id)-(inputs[id]??0):0);if(take)add(inputs,id,take);left-=take;if(!left)break;}
      if(left)add(inputs,defaultElementForms[el],left);
    }
    if(Object.entries(inputs).some(([id,q])=>contents(s.floors,id)<q)){
      // Recovery may wait for the next physical worn unit; retained one pending amount.
      if(!r.subjectItem&&!r.emits.length){s.carries[rid]+=count*Q;continue;}
      throw new Error(`Support startup bound failed: ${rid}`);
    }
    for(const [id,q] of Object.entries(inputs)){
      if(!isFluid(id)){add(s.floors,id,-q);add(stock,id,-q);continue;}
      const before={...s.floors};withdraw(s.floors,id,q);for(const key of new Set([...Object.keys(before),...Object.keys(s.floors)])){const delta=(s.floors[key]??0)-(before[key]??0);if(delta)add(stock,key,delta);}
    }
    const outputs=scaleOutput(rid,count,inputs);
    if(Object.keys(outputs).length)s.pending.push({due:w.time+Number(Math.ceil(r.durationSeconds)),outputs});
  }
  s.cycles++;s.next+=DAY;
}
export function advanceSupport(w:World) {for(const s of w.supports)if(s.next<=w.time)supportTick(w,s);}
export function admissionCapacity(w:World,loc:string,group:string) {
  return w.supports.filter(s=>s.location===loc&&group in s.population).reduce((n,s)=>n+Number(s.detail.split(' ')[0])*1000*Q-(s.population[group]??0),0);
}
export function admitResidents(w:World,loc:string,group:string,quantity:number) {
  let remaining=quantity;
  for(const s of w.supports.filter(s=>s.location===loc&&group in s.population)) {
    const blocks=Number(s.detail.split(' ')[0]),take=min(remaining,blocks*1000*Q-(s.population[group]??0));if(!take)continue;
    add(s.population,group,take);add(s.floors,group,take);remaining-=take;
    const bp=supportBlueprint(loc,group,s.version),rates=supportRates(bp.plan.installation,group,Number(s.population[group])/Number(blocks),s.version);
    s.rates=Object.fromEntries(Object.entries(rates).map(([id,q])=>[id,q*Number(blocks)]));
  }
  if(remaining)throw new Error('Destination admission capacity exhausted');
}
export function retireLegacy(w:World) {
  if(w.cash===null)throw new Error('Money is already retired');
  if(Object.values(w.inventories).some(s=>Object.keys(s).some(id=>id.startsWith('transit-')||id.startsWith('hibernating-')))||w.flights.some(f=>Object.keys(f.cargo).some(id=>id.startsWith('transit-')))||w.batches.some(j=>j.recipe.startsWith('prepare:')||j.recipe.startsWith('wake:')))throw new Error('Complete resident transit and reanimation before retirement');
  for(const group of ['person','person-true-believer','person-redneck']) {
    let supported=0,actual=0;
    for(const s of w.supports){if(![1,2,VERSION].includes(s.version))throw new Error('Support certificate needs revalidation');supported+=s.population[group]??0;}
    for(const stock of Object.values(w.inventories))actual+=stock[group]??0;
    if(supported!==actual)throw new Error(`Independent support does not cover every ${group}`);
  }
  const stock=w.inventories.earth;add(stock,'earth-economy',-Q);
  const out:Ledger=Object.fromEntries(Object.entries(earthRetirementOutputs).map(([id,q])=>[id,exact(q)]));
  const delta=exact(items['earth-economy'].kgPerUnit)-ledgerMass(out);out['civilization-rubble']+=delta;
  for(const [id,q] of Object.entries(out))add(stock,id,q);
  w.cash=null;w.endings['money-retired']=w.time;log(w,'Money Retired. The accountant has become a poet. Physical play continues.');
}
export function supportShellRequirement(material:string,kg:number) {const d=tankMap['industrial-vessel'],cap=exact(d.capacity[material]??0);if(!cap)throw new Error(`No rated support container for ${material}`);return {full:tankKey(d.id,material,cap),count:ceilDiv(kg,cap)};}
// Assert every elemental closure endpoint is a real catalog form.
for(const id of Object.values(recoveredElementForms))definition(id);
export function validateSupportCertificates(w:World) {
  for(const s of w.supports) {
    const group=Object.keys(s.population)[0],blocks=Number(s.detail.split(' ')[0]);if(blocks<=0||Object.keys(s.population).length!==1)throw new Error('Invalid support population allocation');
    const bp=supportBlueprint(s.location,group,s.version),people=s.population[group];
    if(people>blocks*1000*Q)throw new Error('Support admission exceeded');
    const rates=supportRates(bp.plan.installation,group,Number(people)/Number(blocks),s.version);
    if(Object.keys(rates).length!==Object.keys(s.rates).length||Object.entries(rates).some(([id,q])=>Math.abs(q*Number(blocks)-(s.rates[id]??-1))>1e-8*Math.max(1,q*Number(blocks))))throw new Error('Support recipe version or allocation changed');
    const held=ledgerMass(s.floors)+s.pending.reduce((m,p)=>m+ledgerMass(p.outputs),0);
    for(const [id,q] of Object.entries(s.startupExcess??{}))if(s.version<3||!isFluid(id)||!bp.buffer[id]||q>=exact(tankMap['industrial-vessel'].capacity[id]??0))throw new Error('Invalid whole-tank startup surplus');
    if(held!==ledgerMass(bp.stock)*blocks+people*70+ledgerMass(s.startupExcess??{}))throw new Error('Protected support matter is missing or duplicated');
    for(const [id,q] of Object.entries(bp.installation))if(items[id].kind==='equipment'&&!tankMap[id]) {
      const minimum=q*blocks*9/10-(items[id].discrete?2*blocks*Q:0);
      if((s.floors[id]??0)<minimum)throw new Error(`Working support reserve missing: ${id}`);
    }
  }
}
