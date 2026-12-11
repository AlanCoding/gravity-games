/** One inspectable strategy, built entirely from ordinary Targets and Routes.
 * No runtime callbacks, inventory grants, or controller-side stage decisions. */
import {configureLocationIndustry,configureHumanTarget,createReserve,linkTargets,createGate,setTargetDependencies,targetAmounts,makeTarget,validateTargetLinks} from './targets';
import {allTargets} from './target-reservations';
import {configureGrowingFreight} from './growing-freight';
import {configureMarsService} from './mars-service';
import {routePrefills} from '../data/route-prefills';
import {newSchedule} from './transport';
import {setRouteTarget} from './route-targets';
import {passengerTemplate} from './awake-transit';
import {setSupply} from './supply';
import {runtimeOffers,massOf} from './content';
import {items} from '../data/catalog';
import {DAY,type World} from './state';
import {setProductionCadence} from './automation';
import type {Ledger} from './exact';
export function configurePlanetBWorkflow(w:World,options={fabExpansion:true}){
 if(allTargets(w).some(r=>r.target.name==='Planet B · industrial threshold'))throw new Error('Planet B workflow already configured');
 setProductionCadence(w,DAY);
 const industry=configureLocationIndustry(w,'mars');
 const seedRoutes=configureMarsService(w,routePrefills[0].rows.map(r=>({...r,priority:r.item==='robot'&&r.target===1000?116:r.priority})),32);
 configureGrowingFreight(w,true);
 const rows=()=>allTargets(w),find=(id:string)=>rows().find(r=>r.target.id===id)!.target;
 const firstKit:Ledger={robot:10,factory:1,'solar-array':6000,radiator:3000,'repair-bot':1,steel:35000,electronics:15000,polymer:15000,'native-copper':3000,'aluminum-metal':15000,battery:2400,'power-electronics':1200,graphite:5000,'gas-vessel':100};
 const seedShips=route('Planet B · seed carriers','earth','leo',{starbarge:4},[],1100);
 const ferry=w.schedules.find(s=>s.target?.id===seedShips)!;ferry.plan.returnToOrigin=false;ferry.allowEmpty=true;
 const firstLift=route('Planet B · first seed to LEO','earth','leo',firstKit,[],1000);
 const firstLanding=route('Planet B · first seed to Mars','leo','mars',firstKit,[firstLift],1000);
 w.schedules.find(s=>s.target?.id===firstLanding)!.minimumPayloadCapacityKg=80000;
 setSupply(w,{kind:'purchase',item:'starbarge',target:64,cashFloor:1e8,targetId:firstLanding});
 const ready=createGate(w,'mars','Planet B · seed established',{kind:'Inventory',location:'mars',amounts:{robot:1000,factory:1}});
 for(const id of seedRoutes.slice(0,2)){
  const s=w.schedules.find(s=>s.id===id)!;const composition:Ledger={};for(const r of s.rules)composition[r.item]=Math.max(composition[r.item]??0,r.target??0);
  const t=makeTarget(w,'Mars seed stock',composition,{kind:'Maintain',scale:1});t.condition={kind:'Inventory',location:'mars',amounts:{robot:1000,factory:1}};setRouteTarget(w,s.id,t);setTargetDependencies(w,t.id,[firstLanding]);
 }
 for(const s of w.schedules.filter(s=>s.name==='Growth · Mars freight'||s.name==='Growth · Mars return'||s.name==='Growth · ship delivery'))setTargetDependencies(w,s.target!.id,[ready]);
 // The seed service owns the early lift budget. Later critical freight must
 // not continually jump ahead of the robots and kit that establish Mars.
 w.schedules.find(s=>s.name==='Growth · LEO freight and propellant')!.priority=40;
 // Growth remains parallel with preparation; only the optional final cap stops it.
 find(industry).condition={kind:'Inventory',location:'mars',amounts:{robot:2000000}};
 const industrial=createGate(w,'mars','Planet B · industrial threshold',{kind:'Inventory',location:'mars',amounts:{robot:100000}});
 const support=configureHumanTarget(w,'mars',1000000,true);setTargetDependencies(w,support,[industrial]);
 const supportReady=createGate(w,'mars','Planet B · permanent support ready',{kind:'Inventory',location:'mars',amounts:targetAmounts(find(support))});setTargetDependencies(w,supportReady,[industrial]);
 // Orbital support uses the same finite habitat model currently used by the game.
 // Its installation/material demand is explicit here, not an invisible certificate.
 configureLocationIndustry(w,'leo');w.locationPlans!.leo.targets=[];
 const leoSupport=configureHumanTarget(w,'leo',1000000,false);setTargetDependencies(w,leoSupport,[industrial]);
 const prep=targetAmounts(find(leoSupport));
 const provisions=targetAmounts(passengerTemplate(w,1000000,400));delete provisions['person-true-believer'];delete provisions['passenger-cabin'];
 const stock:Ledger={...prep,robot:10000,factory:100,'repair-unit':100};for(const [id,q] of Object.entries(provisions))stock[id]=(stock[id]??0)+q;
 function route(name:string,origin:string,destination:string,composition:Ledger,dependsOn:string[],priority=600){
  const sid=newSchedule(w,{origin,destination,craft:'starbarge',returnToOrigin:origin==='earth'&&!composition['person-true-believer'],cargo:{},buyInputs:origin==='earth'},[],'interval'),s=w.schedules.find(s=>s.id===sid)!;
  s.name=name;s.priority=priority;s.fleetLimit=100000;s.interval=DAY;s.buyCargo=origin==='earth';setRouteTarget(w,sid,makeTarget(w,name,composition,{kind:'Once',scale:1}));setTargetDependencies(w,s.target!.id,dependsOn);return s.target!.id;
 }
 const shipped:Ledger={};
 const pack=(id:string,q:number,seen=new Set<string>())=>{const bill=items[id]?.componentBill;if(items[id]?.discrete&&massOf(id,1)>80000&&bill&&!seen.has(id)){const next=new Set(seen).add(id);for(const [part,n] of Object.entries(bill))pack(part,n*q,next);}else shipped[id]=(shipped[id]??0)+q;};
 for(const [id,q] of Object.entries(stock))pack(id,q);
 const orbitalBuild=makeTarget(w,'Planet B · orbital assembly',stock,{kind:'Maintain',scale:1});w.locationPlans!.leo.targets.push(orbitalBuild);setTargetDependencies(w,orbitalBuild.id,[supportReady]);
 const freight=route('Planet B · stage orbital habitat and provisions','earth','leo',shipped,[supportReady]);
 // Earth manufactures non-market hardware via a lower-priority explicit target.
 const earth=makeTarget(w,'Planet B · orbital hardware',Object.fromEntries(Object.entries(shipped).filter(([id])=>!runtimeOffers[id])),{kind:'Once',scale:1});w.locationPlans!.earth.targets.push(earth);setTargetDependencies(w,earth.id,[supportReady]);
 const leoReady=createGate(w,'leo','Planet B · orbital stock ready',{kind:'Inventory',location:'leo',amounts:stock});setTargetDependencies(w,leoReady,[freight]);
 const window=createGate(w,'leo','Planet B · departure window',{kind:'Window',period:780*DAY,offset:0,before:20*DAY,after:20*DAY,notBefore:0});setTargetDependencies(w,window,[leoReady]);
 const earthPassengers=targetAmounts(passengerTemplate(w,1000000,30));
 const lift=route('Planet B · passengers to LEO','earth','leo',earthPassengers,[window],800);
 const onward=route('Planet B · passengers to Mars','leo','mars',targetAmounts(passengerTemplate(w,1000000,400)),[lift],900);
 // Ordinary route auto-purchases supply finite freight. Empty gas shells and
 // gas filling remain standing operations; no passenger stock bought at time zero.
 const supply=(order:Parameters<typeof setSupply>[1])=>setSupply(w,{...order,targetId:support});
 supply({kind:'purchase',item:'gas-vessel',target:1000000,cashFloor:1e8});
 supply({kind:'fill',location:'earth',design:'gas-vessel',material:'oxygen-gas',target:Math.max(stock['oxygen-gas']??0,1000000),batchKg:1000000,lanes:10000,buy:true});
 for(const [item,target] of Object.entries(earthPassengers))if(runtimeOffers[item]&&!['oxygen-gas','gas-vessel'].includes(item))setSupply(w,{kind:'purchase',item,target,cashFloor:1e8,targetId:lift});
 if(options.fabExpansion)configureFabExpansionWorkflow(w);
 validateTargetLinks(w);return {industry,ready,industrial,support,supportReady,freight,leoReady,window,lift,onward};
}

/** Authored capital-saving branch. Small feasible consumers must not spend the
 * entire electronics stream before a whole fab can be admitted. */
export function configureFabExpansionWorkflow(w:World,scope:'electronics'|'complete'='complete'){
 if(allTargets(w).some(r=>r.target.name==='Fab expansion · workforce ready'))throw new Error('Fab expansion already configured');
 if(!w.locationPlans?.mars)throw new Error('Configure Mars industry first');
 let previous=createGate(w,'mars','Fab expansion · workforce ready',{kind:'Inventory',location:'mars',amounts:{robot:10000}});
 const ids=[previous];
 for(const count of [4,8,16,32,64]){
  const inputs=Object.fromEntries(Object.entries(scope==='electronics'?{electronics:255000}:items['chip-fab'].componentBill!).map(([id,q])=>[id,q*count]));
  const reserve=createReserve(w,'mars',`Fab expansion · save ${scope==='electronics'?'electronics':'inputs'} for ${count}`,inputs,100*365.25*DAY);
  const t=allTargets(w).find(r=>r.target.id===reserve)!.target;t.condition={kind:'Inventory',location:'mars',amounts:inputs};
  setTargetDependencies(w,reserve,[previous]);
  const build=makeTarget(w,`Fab expansion · build ${count}`,{'chip-fab':count},{kind:'Once',scale:1});
  w.locationPlans.mars.targets.unshift(build);linkTargets(w,reserve,build.id);setTargetDependencies(w,build.id,[reserve]);
  previous=build.id;ids.push(reserve,build.id);
 }
 validateTargetLinks(w);return ids;
}

/** Explicit configuration edit for the earlier electronics-only experiment. */
export function reserveFabInputs(w:World){
 for(const {target:t} of allTargets(w)){
  if(t.progress.completedAt!==undefined)continue;
  const match=t.name.match(/^Fab expansion · (?:save electronics for|save inputs for|build) (\d+)$/);if(!match)continue;
  const count=Number(match[1]),pending=w.batches.filter(b=>b.targetId===t.id&&(b.status==='running'||b.status==='queued')).reduce((n,b)=>n+(b.outputs['chip-fab']??0),0);
  const remaining=t.mode.kind==='Once'?Math.max(0,count-(t.progress.completed['chip-fab']??0)-pending):count;
  const inputs=Object.fromEntries(Object.entries(items['chip-fab'].componentBill!).map(([id,q])=>[id,q*remaining]));
  if(t.mode.kind==='Reserve'){t.composition=inputs;t.condition={kind:'Inventory',location:'mars',amounts:inputs};t.name=`Fab expansion · save inputs for ${count}`;}
  else if(t.mode.kind==='Once'&&t.enabled)t.reservations={mars:inputs};
 }
 validateTargetLinks(w);
}
