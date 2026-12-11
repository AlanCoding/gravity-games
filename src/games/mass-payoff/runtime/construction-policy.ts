import {withTargetAccess} from './target-reservations';
import {targetAmounts,updateGrowth,maintainedFloors} from './targets';
import {projectedQuantity,proportionalShortfall,setProcessTarget,processTargets} from './inventory-targets';
import {ventableGas} from './gas-release';
import {planSettlement,firstAdmissionAllowance} from './settlement-policy';
import {items,recipes,locations,type Recipe} from '../data/catalog';
import {defaultElementForms} from '../data/forms';
import {constructionPrefills} from '../data/construction-prefills';
import {locationItem} from './automation';
import {type World,type ConstructionPolicy,DAY,available} from './state';
import {contents} from './materials';
import {isFluid,runtimeOffers,definition,tankInfo,tankMap} from './content';
import {robotCount} from './pools';
import {startProduction,compileProduction,functionBudget} from './production';
import {setSupply} from './supply';
import {newSchedule,journeyPropellant} from './transport';
import {captureGas} from './industry';
import type {Ledger} from './exact';

export function configureConstruction(w:World,loc:string,preset:string){
 const p=constructionPrefills[preset];if(!p||!w.inventories[loc])throw new Error('Unknown construction prefill/location');
 const config=locationItem(w,loc,'robot');config.autoEnabled=true;config.construction={enabled:true,preset,rows:p.rows.map(r=>({...r})),next:w.time,scale:preset==='earth-orbital'?1:.1,blockers:{},started:0,imports:true,growth:1.25};
 if(loc==='earth'){
  for(const [item,target] of Object.entries({'ai-satellite':16,starbarge:8,booster:8,'repair-unit':24,'steel':200000,'electronics':250000,'polymer':150000,'native-copper':50000,'aluminum-metal':200000,battery:50000,'power-electronics':30000,'precision-parts':10000}))if(runtimeOffers[item])setSupply(w,{kind:'purchase',item,target,cashFloor:1e8});
  const s=locationItem(w,'earth','refurbishment-bay');s.autoEnabled=true;s.processes=[{recipe:'refurbish-starbarge',enabled:true}];
  if(!w.schedules.some(s=>s.name==='Orbital industry')){const id=newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{},buyInputs:true},[{item:'ai-satellite',priority:1}],'interval');Object.assign(w.schedules.find(s=>s.id===id)!,{name:'Orbital industry',interval:DAY,fleetLimit:8,priority:1000});}
 }
 if(loc==='mars'){w.gasPolicies??={};w.gasPolicies.mars??={};Object.assign(w.gasPolicies.mars,{'oxygen-gas':1000,'hydrogen-gas':50,co2:1000});}
}
export function configureSettlement(w:World,loc:string,target=1000000){const p=w.locationItems[`${loc}|robot`]?.construction;if(!p||loc!=='mars'||!Number.isSafeInteger(target)||target<0)throw new Error('Configure Mars construction first');p.settlementTarget=target;p.next=w.time;}
export function constructionScale(w:World,_loc:string,p:ConstructionPolicy){
 if(p.preset==='earth-orbital')return Math.max(1,robotCount(w.inventories.mars)/100);
 return Math.max(.1,p.scale);
}
export function constructionTargets(w:World,loc:string,p:ConstructionPolicy):Ledger{
 for(const row of p.rows)if(!isConstructionOutput(row.item))throw new Error('Robot composition requires construction outputs');
 const scale=constructionScale(w,loc,p);
 const targets:Ledger=Object.fromEntries(p.rows.map(r=>{const n=Math.max(r.minimum??0,r.perScale*scale);return[r.item,definition(r.item).discrete?Math.floor(n+1e-9):n];}));
 // Shared gas buffers need real shells, rounded once per retained species.
 if(targets['gas-vessel']!==undefined)targets['gas-vessel']=Math.max(targets['gas-vessel'],Object.entries(w.gasPolicies?.[loc]??{}).reduce((n,[id,q])=>n+(q&&tankMap['gas-vessel'].capacity[id]?2*Math.ceil(q/tankMap['gas-vessel'].capacity[id])+1:0),0));
 return targets;
}

const localFeed:Record<string,string>={'liquid-oxygen':'liquefy-oxygen',methane:'make-methane','red-phosphorus':'refine-hydroxylapatite',hydroxylapatite:'recover-phosphate-bearing-basalt','native-sulfur':'refine-troilite','aluminum-metal':'electrolyze-alumina',alumina:'extract-alumina','native-iron':'refine-fayalite','silicon-solid':'refine-fayalite','native-copper':'recover-copper-bearing-basalt',graphite:'electrolyze-co2',co2:'capture-co2','nitrogen-gas':'capture-nitrogen-gas','oxygen-gas':'electrolyze-water','hydrogen-gas':'electrolyze-water'};
const recipeFor=(id:string)=>recipes.find(r=>r.id===`commission-${items[id]?.offlineId}`&&r.outputs[id])??recipes.find(r=>r.id===`build-${id}`||r.id===`make-${id}`);
export function isConstructionOutput(id:string){const r=recipeFor(id);return !!r?.uses.some(u=>u.kind==='require-function'&&u.function==='construction');}

function inputs(r:Recipe,count:number):Ledger{
 const bill:Ledger={};for(const [id,q] of Object.entries(r.inputs))bill[id]=(bill[id]??0)+q*count;
 for(const [el,q] of Object.entries(r.elementInputs)){const id=defaultElementForms[el];bill[id]=(bill[id]??0)+q*count;}return bill;
}
/** Ordinary route targets and purchases are the only remote supply mechanism. */
function requestImport(w:World,loc:string,id:string,n:number,priority=2000){
 if(!runtimeOffers[id]||isFluid(id)&&(loc==='earth'||(locations.find(l=>l.id===loc)?.initialInventoryKg.water??0)>0))return false;
 const target=Math.max(1,(contents(w.inventories[loc],id)+n)*(definition(id).discrete?1:2));
 if(loc==='earth'){const old=w.supplyPolicies?.find(p=>p.kind==='purchase'&&p.item===id);if(!old||old.target<target)setSupply(w,{kind:'purchase',item:id,target,cashFloor:1e8});return true;}
 const final=w.schedules.find(s=>s.plan.destination===loc&&s.enabled);if(!final)return false;
 for(const s of [final,...w.schedules.filter(s=>s.plan.origin==='earth'&&s.plan.destination===final.plan.origin&&s.enabled)]){
  let row=s.rules.find(r=>r.item===id&&r.priority>=2000);if(!row){row={item:id,target:0,priority};s.rules.push(row);}row.priority=Math.max(row.priority,priority);row.target=Math.max(row.target??0,target);
 }
 if(isFluid(id)){
  const design=tankMap['gas-vessel'].capacity[id]?tankMap['gas-vessel']:Object.values(tankMap).find(t=>t.capacity[id]&&runtimeOffers[t.id]);if(!design)return false;
  const old=w.supplyPolicies?.find(p=>p.kind==='fill'&&p.location==='earth'&&p.design===design.id&&p.material===id);
  if(!old||old.target<target)setSupply(w,{kind:'fill',location:'earth',design:design.id,material:id,target,batchKg:design.capacity[id]*10,lanes:10,buy:true});
  const shells=Math.ceil(target/design.capacity[id]),purchase=w.supplyPolicies?.find(p=>p.kind==='purchase'&&p.item===design.id);
  if(!purchase||purchase.target<shells)setSupply(w,{kind:'purchase',item:design.id,target:shells,cashFloor:1e8});
 }else{const old=w.supplyPolicies?.find(p=>p.kind==='purchase'&&p.item===id);if(!old||old.target<target)setSupply(w,{kind:'purchase',item:id,target,cashFloor:1e8});}return true;
}
/** One bounded daily planning pass per LocationItem; work remains ordinary
 * ProcessBatches. No per-robot loop, reserved future inventory, or scripted grants. */
export function runConstructionPolicies(w:World){
 // Location Targets publish demand; ordinary actors admit their own batches.
 // The legacy item-policy executor below is only for sites without a LocationPlan.
 for(const [loc,plan] of Object.entries(w.locationPlans??{})){
  if(plan.executor.next>w.time)continue;
  plan.executor.next=(Math.floor(w.time/DAY)+1)*DAY;
  for(const t of plan.targets)if(t.enabled)updateGrowth(w,loc,t);
  plan.executor.scale=Math.max(.1,...plan.targets.filter(t=>t.mode.kind==='Grow').map(t=>t.progress.scale));
  plan.executor.blockers={};
  if(loc==='mars'&&plan.executor.imports)scaleMarsFreight(w,Math.max(32,Math.ceil(robotCount(w.inventories.mars)/5)));
 }
 const entries=Object.entries(w.locationItems).filter(([key])=>!w.locationPlans?.[key.split('|')[0]]);
 for(const [key,settings] of entries){
  if(!settings.autoEnabled||!settings.construction?.enabled||settings.construction.next>w.time)continue;const p=settings.construction;p.next=(Math.floor(w.time/DAY)+1)*DAY;
  const [loc,actor]=key.split('|');if(actor!=='robot'||robotCount(w.inventories[loc])<1)continue;
  const locationPlan=w.locationPlans?.[loc];
  p.scale=constructionScale(w,loc,p);let targets=locationPlan?{}:constructionTargets(w,loc,p);
  const owned=(id:string)=>id==='robot'?robotCount(w.inventories[loc]):tankMap[id]?Object.entries(w.inventories[loc]).reduce((n,[k,q])=>n+(k===id||tankInfo(k)?.design.id===id?q:0),0):contents(w.inventories[loc],id);
  if(loc==='mars'&&!locationPlan){
   // Replicate the composition from built capital, not a synchronized tier.
   // Tank contents do not count as capital; only their shell Item mass does.
   const unitMass=p.rows.reduce((n,r)=>n+r.perScale*definition(r.item).kgPerUnit,0);
   const builtMass=p.rows.reduce((n,r)=>n+owned(r.item)*definition(r.item).kgPerUnit,0);
   if(unitMass>0)p.scale=Math.max(p.scale,p.growth*builtMass/unitMass);
   targets=constructionTargets(w,loc,p);
  }
  if(locationPlan){for(const t of locationPlan.targets)if(t.enabled)updateGrowth(w,loc,t);p.scale=Math.max(.1,...locationPlan.targets.filter(t=>t.mode.kind==='Grow').map(t=>t.progress.scale));}
  if(loc==='mars'){w.gasPolicies??={};w.gasPolicies.mars??={};for(const [id,n] of Object.entries({'oxygen-gas':1000,'hydrogen-gas':50,co2:1000}))w.gasPolicies.mars[id]=Math.max(w.gasPolicies.mars[id]??0,n*p.scale);}
  if(p.imports&&loc==='mars')scaleMarsFreight(w,Math.max(32,Math.ceil(robotCount(w.inventories.mars)/5)));p.blockers={};let admissions=0,calls=0;const attempted=new Map<string,number>(),admission=firstAdmissionAllowance(w,loc),priorityFeed:Ledger={...admission.materials,...maintainedFloors(w,loc)};
  const pending=(id:string)=>projectedQuantity(w,loc,id)-contents(w.inventories[loc],id);
  const stock=(id:string)=>id==='robot'?robotCount(w.inventories[loc]):contents(w.inventories[loc],id);
  const requests:Ledger={},materialRequests:Ledger={},requestPriority:Record<string,number>={},requestTarget:Record<string,string>={};let materialPlanning=false,currentPriority=Infinity,currentTarget:string|undefined;
  const ensure=(id:string,target:number)=>{const destination=isConstructionOutput(id)?requests:materialRequests;destination[id]=Math.max(destination[id]??0,target);if(currentPriority<(requestPriority[id]??Infinity)){requestPriority[id]=currentPriority;if(currentTarget)requestTarget[id]=currentTarget;}return false;};
  function fulfill(id:string,target:number,path=new Set<string>()):boolean{
   if(materialPlanning&&isConstructionOutput(id)){ensure(id,target);return false;}
   if(ventableGas(id)){w.gasPolicies??={};w.gasPolicies[loc]??={};w.gasPolicies[loc][id]=Math.max(w.gasPolicies[loc][id]??0,target);}
   const feedRecipe=recipes.find(r=>r.id===localFeed[id])??recipeFor(id);
   if(feedRecipe?.actorItem&&(w.inventories[loc][feedRecipe.actorItem]??0)>0){const config=locationItem(w,loc,feedRecipe.actorItem);let row=config.processes.find(r=>r.recipe===feedRecipe.id);if(!row){row={recipe:feedRecipe.id,enabled:true};config.processes.push(row);}setProcessTarget(row,id,Math.max(processTargets(row)[id]??0,target));}
   const shortage=target-stock(id)-pending(id);if(shortage<1e-7)return true;if(path.has(id)||path.size>16||admissions>=12||++calls>160||(attempted.get(id)??0)>=target)return false;attempted.set(id,target);
   const chain=new Set(path).add(id),r=recipeFor(id),feed=recipes.find(r=>r.id===localFeed[id]);
   // Sites without natural water may import contained makeup gases using the
   // same routes and Earth filling policies. Mars still builds local propellant.
   if(p.imports&&loc!=='earth'&&isFluid(id)&&!(locations.find(l=>l.id===loc)?.initialInventoryKg.water??0)&&requestImport(w,loc,id,shortage,locationPlan&&locationPlan.targets.length>1?Math.max(2000,3000-currentPriority):2000))return false;
   const localProcess=r??feed;const localActor=localProcess?.actorItem;const canProcess=loc!=='earth'&&localActor&&(w.inventories[loc][localActor]??0)>0;
   // Local production supplements the configured import service. The presence
   // of a processor must not silently disable replenishment of its feed.
   if(p.imports&&loc==='mars'&&canProcess&&runtimeOffers[id]&&items[id]?.kind!=='equipment')requestImport(w,loc,id,shortage,locationPlan&&locationPlan.targets.length>1?Math.max(2000,3000-currentPriority):2000);
   // Earth can buy offered hardware; Mars builds hardware and imports feed.
   if(p.imports&&runtimeOffers[id]&&!isFluid(id)&&(loc==='earth'&&id!=='ai-satellite'||loc!=='earth'&&items[id]?.kind!=='equipment'&&!canProcess||!r&&!canProcess)){requestImport(w,loc,id,shortage,locationPlan&&locationPlan.targets.length>1?Math.max(2000,3000-currentPriority):2000);return false;}
   const process=r??feed??recipes.find(r=>r.sourceAtmosphere&&r.outputs[id])??recipes.find(r=>r.outputs[id]&&!r.subjectItem&&!/^(scrap|recycle|plasma|recover)/.test(r.id)&&!r.inputs[id]);
   if(!process){p.blockers[id]='No available production path';return false;}
   let count=shortage/process.outputs[id];if(Object.keys({...process.inputs,...process.outputs}).some(i=>items[i]?.discrete))count=Math.ceil(count);
   const batchMass=Object.entries(process.outputs).reduce((n,[i,q])=>n+definition(i).kgPerUnit*q,0);
   count=Math.min(count,Math.max(1,Math.floor(robotCount(w.inventories[loc])*500*14/Math.max(1,batchMass))));
   const continuous=!process.uses.some(u=>u.kind==='require-function'&&u.function==='construction')&&!Object.keys({...process.inputs,...process.outputs}).some(i=>items[i]?.discrete);
   if(continuous&&process.actorItem){
    if(!(w.inventories[loc][process.actorItem]??0))fulfill(process.actorItem,1,chain);
    const config=locationItem(w,loc,process.actorItem);let row=config.processes.find(r=>r.recipe===process.id);if(!row){row={recipe:process.id,enabled:true};config.processes.push(row);}row.enabled=true;setProcessTarget(row,id,Math.max(processTargets(row)[id]??0,target));
    if(!process.sourceAtmosphere)for(const [part,q] of Object.entries(inputs(process,Math.min(count,Math.max(1,(w.inventories[loc][process.actorItem]??1)*86400/process.durationSeconds)))))if(stock(part)+pending(part)<q+(admission.materials[part]??0))fulfill(part,q+(admission.materials[part]??0),chain);
    p.blockers[id]='Automatic processor maintaining stock';return false;
   }
   const unitInputs=inputs(process,1),freeInputs=available(w,loc);
   let affordable=count;for(const [part,q] of Object.entries(unitInputs))if(q>0)affordable=Math.min(affordable,Math.max(0,contents(freeInputs,part)-(priorityFeed[part]??0))/q);
   const whole=Object.keys({...process.inputs,...process.outputs}).some(i=>items[i]?.discrete);
   if(whole)affordable=Math.floor(affordable+1e-9);
   if(whole&&affordable<1&&Object.keys(unitInputs).some(isFluid))count=1;
   if(affordable>1e-9&&!process.sourceAtmosphere)count=Math.min(count,affordable);
   // Bound commitments by work rather than interrupting them after admission.
   let ready=true;const waiting:string[]=[];
   for(const u of process.uses)if(u.kind==='use-item'&&(available(w,loc)[u.item]??0)<u.quantity){if(stock(u.item)<u.quantity)fulfill(u.item,u.quantity,chain);waiting.push(`free ${definition(u.item).name}`);ready=false;}
   for(const [part,q] of Object.entries(process.sourceAtmosphere?{}:inputs(process,count)))if(contents(available(w,loc),part)+pending(part)<q+(priorityFeed[part]??0)-1e-7){const gap=q+(priorityFeed[part]??0)-contents(available(w,loc),part)-pending(part);fulfill(part,stock(part)+pending(part)+gap,chain);waiting.push(`${gap.toLocaleString('en-US',{maximumFractionDigits:1})} ${definition(part).discrete?'×':'kg'} ${definition(part).name}`);ready=false;}
   if(!ready){p.blockers[id]=`Waiting for ${waiting.join(', ')}`;return false;}
   if(!process.sourceAtmosphere&&Object.entries(inputs(process,count)).some(([part,q])=>contents(available(w,loc),part)+1e-8<q+(priorityFeed[part]??0))){p.blockers[id]='Waiting for inputs above higher-priority reserves';return false;}
   if(process.sourceAtmosphere){try{captureGas(w,loc,id,count*process.outputs[id]);admissions++;p.started++;return false;}catch(e){p.blockers[id]=(e as Error).message;return false;}}
   let lanes=Math.max(1,count);
   for(const u of process.uses)if(u.kind==='use-item')lanes=Math.min(lanes,Math.floor(Math.max(0,(available(w,loc)[u.item]??0)-(admission.equipment[u.item]??0))/u.quantity));
   if(lanes<1)return false;
   for(let attempt=0;attempt<24;attempt++)try{
    const preview=compileProduction(w,loc,process.id,count,false,{lanes,automatic:true});
    if(preview.duration>30*DAY&&count>1){count=Math.max(1,Math.floor(count/2));lanes=Math.min(lanes,count);continue;}
    if(preview.duration>180*DAY){p.blockers[id]='Waiting for more working capacity';break;}
    const before=w.batches.length;startProduction(w,loc,process.id,count,false,undefined,{lanes,automatic:true});for(const batch of w.batches.slice(before))batch.targetId=currentTarget;admissions++;p.started++;break;
   }catch(e){p.blockers[id]=(e as Error).message;if(count<=1)break;count=Math.max(1,Math.floor(count/2));lanes=Math.min(lanes,count);}

   return false;
  }
  if(loc==='mars'&&(w.inventories.mars['online-solar-array']??0)>10000){
   // A small nutrient stock is a higher priority than bulk structural refining.
   ensure('red-phosphorus',Math.max(100,p.scale*100));
   const back=w.schedules.find(s=>s.name==='Mars return · LEO');
   if(back){
    back.fleetLimit=Math.max(32,Math.ceil(robotCount(w.inventories.mars)/5));
    const fuel=journeyPropellant(back.plan),ships=Math.max(1,Math.min((w.inventories.mars.starbarge??0)+w.flights.filter(f=>f.plan.destination==='mars').reduce((n,f)=>n+(f.craft.starbarge??0),0),Math.floor(Math.max(1,w.inventories.mars['make-methane-unit']??0)*1600*500/fuel.methane)));
    // One day of feed buffer; completed propellant can accumulate for a window.
    for(const [id,n] of Object.entries({'chemical-plant':1,'electrolyze-water-unit':1,'make-methane-unit':1,'liquefy-oxygen-unit':1}))ensure(id,n);
    const gasShells=Object.entries(w.gasPolicies?.mars??{}).reduce((n,[id,q])=>n+(tankMap['gas-vessel'].capacity[id]?2*Math.ceil(q/tankMap['gas-vessel'].capacity[id])+1:0),0);
    ensure('gas-vessel',Math.max(0,gasShells-owned('gas-vessel')+stock('gas-vessel')));
    ensure('cryo-vessel',Math.max(0,Math.ceil(fuel.methane*ships/42000)+Math.ceil(fuel['liquid-oxygen']*ships/114000)+2-owned('cryo-vessel')+stock('cryo-vessel')));
    const shellCount=Math.ceil(fuel.methane/42000)+Math.ceil(fuel['liquid-oxygen']/114000);
    const storedShips=Math.max(0,Math.min(ships,Math.floor(owned('cryo-vessel')/shellCount)));
    ensure('methane',fuel.methane*storedShips);ensure('liquid-oxygen',fuel['liquid-oxygen']*storedShips);
    // Stock targets share the existing cryogenic shells. Oxygen cannot fill
    // every shell before methane production has started.
    for(const [actor,recipe,material] of [['make-methane-unit','make-methane','methane'],['liquefy-oxygen-unit','liquefy-oxygen','liquid-oxygen']]){
     const config=locationItem(w,loc,actor);let row=config.processes.find(r=>r.recipe===recipe);if(!row){row={recipe,enabled:true};config.processes.push(row);}row.enabled=true;setProcessTarget(row,material,fuel[material]*storedShips);
    }
    // Either coproduct can demand electrolysis; the fixed recipe still makes both.
    const electrolysis=locationItem(w,loc,'electrolyze-water-unit').processes.find(r=>r.recipe==='electrolyze-water');
    if(electrolysis){const target=Math.max(800,(w.inventories.mars['make-methane-unit']??1)*800);setProcessTarget(electrolysis,'hydrogen-gas',target);setProcessTarget(electrolysis,'oxygen-gas',Math.max(processTargets(electrolysis)['oxygen-gas']??0,w.gasPolicies!.mars['oxygen-gas']??0));w.gasPolicies!.mars['hydrogen-gas']=Math.max(w.gasPolicies!.mars['hydrogen-gas']??0,target);}

   }
  }
  const settlementFirst=loc==='earth'||loc==='mars'&&!(w.inventories.mars['person-true-believer']??0);
  if(!locationPlan&&settlementFirst)try{planSettlement(w,loc,ensure);}catch(e){p.blockers.settlement=(e as Error).message;}
  if(locationPlan){const totals:Ledger={};for(const [priority,t] of locationPlan.targets.entries()){if(!t.enabled||t.progress.completedAt!==undefined||t.mode.kind==='Reserve')continue;currentPriority=priority;currentTarget=t.id;for(const [id,q] of Object.entries(targetAmounts(t))){const desired=t.mode.kind==='Once'?stock(id)+Math.max(0,q-(t.progress.completed[id]??0)):q;totals[id]=(totals[id]??0)+desired;const filled=tankMap[id]?owned(id)-stock(id):0;ensure(id,Math.max(0,totals[id]-filled));}}currentPriority=Infinity;currentTarget=undefined;}
  const ordered=locationPlan?[]:p.rows.map(row=>({row}));
  for(const {row} of ordered)if(targets[row.item]>0){if(!(w.inventories[loc]['online-solar-array']??0)&&(functionBudget(w,loc)['electric-power']??0)<=0&&row.item!=='online-solar-array')continue;const filled=tankMap[row.item]?Object.entries(w.inventories[loc]).reduce((n,[id,q])=>n+(id!==row.item&&tankInfo(id)?.design.id===row.item?q:0),0):0;ensure(row.item,Math.max(0,targets[row.item]-filled));

  }
  if(!locationPlan&&!settlementFirst)try{planSettlement(w,loc,ensure);}catch(e){p.blockers.settlement=(e as Error).message;}
  // Collect all desired outputs first: no special subsystem spends the robots
  // before the location's relative shortages can be compared.
  const deficit=(id:string)=>{const filled=tankMap[id]?owned(id)-stock(id):0;return proportionalShortfall(requests[id]+filled,projectedQuantity(w,loc,id)+filled);};
  // Material requests configure their producers; they never compete as robot outputs.
  if(locationPlan&&locationPlan.targets.length>1){
   const cumulative:Ledger={},assigned=new Set<string>();
   for(const [priority,t] of locationPlan.targets.entries())if(t.enabled&&t.progress.completedAt===undefined&&t.mode.kind!=='Reserve')for(const [id,q] of Object.entries(targetAmounts(t))){
    cumulative[id]=(cumulative[id]??0)+(t.mode.kind==='Once'?owned(id)+Math.max(0,q-(t.progress.completed[id]??0)):q);
    if(!assigned.has(id)&&cumulative[id]>owned(id)+pending(id)+1e-8){requestPriority[id]=priority;requestTarget[id]=t.id;assigned.add(id);}
   }
  }
  materialPlanning=true;
  for(const [id,target] of Object.entries(materialRequests).sort(([a],[b])=>(requestPriority[a]??Infinity)-(requestPriority[b]??Infinity))) {currentPriority=requestPriority[id]??Infinity;currentTarget=requestTarget[id];calls=0;withTargetAccess(w,currentTarget,()=>fulfill(id,target));}
  materialPlanning=false;
  const remaining=Object.keys(requests);
  while(remaining.length){remaining.sort((a,b)=>((requestPriority[a]??1e9)-(requestPriority[b]??1e9))||deficit(b)-deficit(a));const id=remaining.shift()!;currentPriority=requestPriority[id]??Infinity;currentTarget=requestTarget[id];Object.keys(priorityFeed).forEach(id=>delete priorityFeed[id]);Object.assign(priorityFeed,locationPlan?maintainedFloors(w,loc,currentPriority):admission.materials);calls=0;withTargetAccess(w,currentTarget,()=>fulfill(id,requests[id]));}

 }
}

function scaleMarsFreight(w:World,fleet:number){
 const routes=w.schedules.filter(s=>s.name.startsWith('Mars supply'));
 for(const s of w.schedules)if(s.plan.origin==='earth'&&(routes.includes(s)||s.name==='Orbital industry'))s.interval=Math.min(DAY,7*DAY/Math.max(1,w.inventories.earth['launch-pad']??1));
 for(const s of routes){s.fleetLimit=fleet;if(s.plan.origin==='earth')for(const r of s.rules){if(r.item==='starbarge')r.target=fleet;if(r.item==='liquid-oxygen')r.target=fleet*470000;if(r.item==='methane')r.target=fleet*131000;}}
 const earthScale=Math.max(1,robotCount(w.inventories.mars)/100);
 const targets:Ledger={starbarge:fleet+Math.ceil(8*earthScale),booster:Math.ceil(8*earthScale),'cinderburn-lox-tank':Math.ceil(fleet*470000/3760),'cryo-vessel':Math.ceil(fleet*131000/42000),'liquid-oxygen':fleet*470000+3600000,methane:fleet*131000+1000000};
 for(const [item,target] of Object.entries(targets)){const policy=w.supplyPolicies?.find(p=>p.kind==='purchase'&&p.item===item);if(policy)policy.target=target;}
 for(const s of w.schedules)if(s.name==='Orbital industry')s.fleetLimit=Math.ceil(8*earthScale);
 for(const fill of w.supplyPolicies??[])if(fill.kind==='fill'&&fill.location==='earth'){if(fill.material==='liquid-oxygen')fill.target=fleet*470000;if(fill.material==='methane')fill.target=fleet*131000;fill.lanes=Math.max(1,Math.floor((w.inventories.earth['repair-unit']??1)/2));}
}
