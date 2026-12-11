/** Normal-start, player-command Mars campaign. No fixtures, income grants or edited clocks. */
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {Campaign,RunLimit,replay,hash} from './harness';
import {items,recipes,economy,type Recipe} from '../../src/games/mass-payoff/data/catalog';
import {defaultElementForms} from '../../src/games/mass-payoff/data/forms';
import {available,DAY,YEAR,type JourneyPlan} from '../../src/games/mass-payoff/runtime/state';
import {type Ledger} from '../../src/games/mass-payoff/runtime/exact';
import {compileProduction,running} from '../../src/games/mass-payoff/runtime/production';
import {compileJourney} from '../../src/games/mass-payoff/runtime/transport';
import {contents,ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
import {runtimeOffers,isFluid,tankInfo,tankMap} from '../../src/games/mass-payoff/runtime/content';
import {maintenanceKgPerDay,maintenanceParts} from '../../src/games/mass-payoff/runtime/online-catalog';
import {humanProgram,assessPopulation,residents} from '../../src/games/mass-payoff/runtime/support';
import {serialize,deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {constructionSolution} from '../../src/games/mass-payoff/runtime/construction';
import {commercialIncome} from '../../src/games/mass-payoff/runtime/engine';
const mode='critical-imports';
const growthLog:unknown[]=[];let importedCriticalKg=0;
const out='planning/mass-payoff/playthroughs/mars-long-run';mkdirSync(out,{recursive:true});
const json=(name:string,value:unknown)=>writeFileSync(`${out}/${name}.json`,JSON.stringify(value,null,2)+'\n');
const c=new Campaign(100*365.25),w=c.world,blocked:{day:number;stage:string;message:string}[]=[],started=performance.now();
const arrivals:{due:number;loads:Ledger[]}[]=[];
let maxActiveFills=0,maxActiveBuilds=0,maxTransitGroups=0;
let stage='startup',nextUpkeep=0,nextProgress=0,deliveredLoads=0,refined=0;
const have=(id:string,loc='earth')=>contents(available(w,loc),id);
const stock=(id:string,loc='earth')=>contents(w.inventories[loc],id);
function mark(label:string,detail:string){c.mark(label,detail);console.log((w.time/DAY).toFixed(2),label,detail);checkpoint();}
function checkpoint(){json('commands',c.trace);writeFileSync(`${out}/save.json`,serialize(w));json('progress',{stage,day:w.time/DAY,cash:w.cash,deliveredLoads,refined,blockers:blocked,milestones:c.milestones,elapsedMs:performance.now()-started});}
function buy(item:string,q:number){if(q<1e-8)return;if(!runtimeOffers[item])throw new Error(`No seller for ${item}`);c.act({kind:'purchase',item,quantity:q});}
function upkeep(){
 const daily=Object.entries(w.inventories.earth).reduce((n,[id,q])=>n+q*maintenanceKgPerDay(id),0);
 for(const [id,fraction] of Object.entries(maintenanceParts))buy(id,Math.max(0,daily*120*fraction+10000-stock(id)));
 // Refurbishment uses slightly different parts; these are ordinary paid inputs.
 buy('aluminum-metal',Math.max(0,10000-stock('aluminum-metal')));
 nextUpkeep=w.time+60*DAY;
}
function wait(seconds:number){
 const end=Math.min(c.maximumSeconds,w.time+seconds);
 do{
  if(w.time>=nextUpkeep)upkeep();
  landArrivals();
  const nextArrival=Math.min(Infinity,...arrivals.map(a=>a.due));
  const n=Math.min(end-w.time,30*DAY,nextUpkeep-w.time,nextArrival-w.time);if(n<0)throw new Error('Negative strategy interval');c.wait(n);
  if(w.time>=nextProgress){console.log('progress',stage,'year',(w.time/YEAR).toFixed(2),'cash',Math.round(w.cash??0),'batches',w.batches.length);nextProgress=w.time+YEAR;checkpoint();}
 landArrivals();
 }while(w.time<end);
 if(w.time>=c.maximumSeconds)throw new RunLimit('100-year observation horizon reached');
}
function landArrivals(){
 for(const a of [...arrivals])if(a.due<=w.time){
  for(const cargo of a.loads)c.act({kind:'launch',plan:{origin:'mars-orbit',destination:'mars',craft:'frostfire',returnToOrigin:false,cargo,buyInputs:false}});
  arrivals.splice(arrivals.indexOf(a),1);deliveredLoads+=a.loads.length;
 }
}
function awaitMars(){while(arrivals.length)wait(Math.max(0,Math.min(...arrivals.map(a=>a.due))-w.time));wait(.3*DAY);}
/** Independent batches share free crews; quantities are aggregated within each recipe. */
function produceMany(loc:string,jobs:{r:Recipe;count:number}[]){
 const pending=[...jobs],active:string[]=[];
 while(pending.length||active.some(id=>w.batches.some(b=>b.id===id&&running(b)))){
  let last='';
  for(const job of [...pending]){
   const robotLimit=Math.max(1,Math.floor(have('robot',loc)/Math.max(1,pending.length)));
   let lanes=job.count;for(const u of job.r.uses)if(u.kind==='use-item')lanes=Math.min(lanes,have(u.item,loc)/u.quantity);
   if(lanes<=0)continue;
   try{compileProduction(w,loc,job.r.id,job.count,false,{lanes,robotLimit});
    c.act({kind:'produce',location:loc,recipe:job.r.id,count:job.count,lanes,robotLimit});active.push(w.batches.at(-1)!.id);pending.splice(pending.indexOf(job),1);
   }catch(e){last=(e as Error).message;}
  }
  const live=w.batches.filter(b=>active.includes(b.id)&&running(b));maxActiveBuilds=Math.max(maxActiveBuilds,live.length);
  if(!live.length){if(pending.length)throw new Error(`Parallel construction blocked: ${last}`);break;}
  wait(Math.max(0,Math.min(...live.map(b=>b.finish))-w.time));
 }
}
function finish(id:string){for(let n=0;n<10000;n++){const b=w.batches.find(b=>b.id===id);if(!b||b.status==='completed')return;if(b.status==='cancelled')throw new Error(`${b.recipe} was cancelled by loss of operating capacity`);if(!running(b))throw new Error(`Unexpected queued work ${id}`);wait(Math.max(0,b.finish-w.time));}throw new Error('Finite work did not finish');}
function produce(loc:string,r:Recipe,count:number,buyInputs=false){
 if(loc==='mars'&&r.actorItem&&(items[r.actorItem]?.defaultProcesses?.length??0)>0)c.act({kind:'auto',location:loc,item:r.actorItem,enabled:false});
 let lanes=count;for(const u of r.uses)if(u.kind==='use-item')lanes=Math.min(lanes,have(u.item,loc)/u.quantity);
 if(lanes<=0){const hosts=r.uses.filter(u=>u.kind==='use-item').map(u=>u.item);const due=w.batches.filter(b=>b.location===loc&&running(b)&&hosts.some(id=>((b.reserved[id]??0)+(b.pipelineReserved?.[id]??0))>0)).map(b=>b.finish).filter(t=>t>w.time);if(due.length){wait(Math.min(...due)-w.time);return produce(loc,r,count,buyInputs);}throw new Error(`No available host for ${r.id} at ${loc}`);}
 let last='';for(let attempt=0;attempt<50;attempt++){
  try{compileProduction(w,loc,r.id,count,buyInputs,{lanes});break;}catch(e){last=(e as Error).message;if(!/power|heat|construction|robot|available/.test(last))throw e;lanes/=2;if(attempt===49)throw new Error(last);}
 }
 c.act({kind:'produce',location:loc,recipe:r.id,count,buy:buyInputs,lanes});const id=w.batches.at(-1)!.id;finish(id);
}
const recipe=(id:string)=>{const r=recipes.find(r=>r.id===id);if(!r)throw new Error(`Missing recipe ${id}`);return r;};
/** Earth procurement: paid commodities and ordinary manufacturing, including commissioning. */
function ensure(id:string,total:number,path:string[]=[]){
 const missing=total-have(id);if(missing<=Math.max(1e-7,total*1e-12))return;
 if(path.includes(id))throw new Error(`Procurement seed cycle: ${[...path,id].join(' -> ')}`);
 const i=items[id];if(!i)throw new Error(`Unknown procurement Item ${id}`);
 if(runtimeOffers[id]&&(i.kind!=='equipment'||['battery','ai-compute','scientific-compute','cryo-vessel','industrial-vessel','launch-pad'].includes(id))){
  if(isFluid(id)){const room=Object.entries(available(w,'earth')).reduce((n,[key,q])=>{const t=tankInfo(key);return n+(t&&(!t.fill||t.material===id)?Math.max(0,(t.design.capacity[id]??0)-t.fill)*q:0);},0);if(room<missing)buy('industrial-vessel',Math.ceil((missing-room)/tankMap['industrial-vessel'].capacity[id]));}
  buy(id,missing);return;
 }
 const r=recipe(i.online&&i.offlineId?`commission-${i.offlineId}`:id==='power-electronics'?'make-power-electronics':id==='precision-parts'?'make-precision-parts':`build-${id}`);
 let count=missing/r.outputs[id];if(i.discrete)count=Math.ceil(count);const chain=[...path,id];
 for(const u of r.uses)if(u.kind==='use-item'&&have(u.item)<u.quantity)throw new Error(`Install working ${u.item} before procuring ${id}`);
 for(const [part,q] of Object.entries(r.inputs))ensure(part,q*count,chain);
 for(const [el,q] of Object.entries(r.elementInputs))ensure(defaultElementForms[el],q*count,chain);
 produce('earth',r,count,true);c.built[id]=(c.built[id]??0)+r.outputs[id]*count;
}
function maintainBots(){const daily=Object.entries(w.inventories.earth).reduce((n,[id,q])=>n+q*maintenanceKgPerDay(id),0);ensure('online-repair-bot',Math.ceil(daily/100)+1);upkeep();}
function lift(cargo:Ledger){
 upkeep();
 const plan:JourneyPlan={origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo,buyInputs:true};
 for(let retry=0;retry<1000;retry++){
  try{for(const [id,q] of Object.entries(cargo))if(runtimeOffers[id]&&items[id]?.kind!=='equipment'&&!items[id]?.discrete)buy(id,Math.max(0,q+10000-have(id)));compileJourney(w,plan);c.act({kind:'launch',plan});wait(.1*DAY);return;}catch(e){
   if(e instanceof RunLimit)throw e;const msg=(e as Error).message;
   if(!/Launch pad busy|No available Starhauler|booster and available launch pad/.test(msg))throw e;
   const due=(msg.includes('pad busy')?Object.values(w.padReady):[...w.flights.map(f=>f.finish),...w.batches.filter(b=>running(b)&&b.recipe==='refurbish-starbarge').map(b=>b.finish)]).filter(t=>t>w.time);wait(due.length?Math.min(...due)-w.time:3600);
  }
 }throw new Error('Earth lift readiness exhausted');
}
function fillAndLift(material:string,amount:number,chunk:number,design='cryo-vessel'){
 if(material==='liquid-oxygen'&&design==='cryo-vessel'){design='cinderburn-lox-tank';chunk=90240;}
 const capacity=tankMap[design].capacity[material],shellTotal=Math.ceil(amount/capacity)+Math.ceil(amount/chunk);
 if(design==='cryo-vessel')buy(design,shellTotal);else ensure(design,shellTotal);
 for(let left=amount;left>1e-7;){
  while(have('repair-unit')<1){const due=w.batches.filter(running).map(b=>b.finish).filter(t=>t>w.time);if(!due.length)throw new Error('No transfer workshop');wait(Math.min(...due)-w.time);}
  const q=Math.min(left,chunk),lanes=Math.min(Math.floor(have('repair-unit')),Math.max(1,Math.floor(q/capacity))),portion=Math.floor(q/capacity/lanes)*capacity;
  const ids:string[]=[];let remaining=q;
  for(let lane=0;lane<lanes;lane++){const quantity=lane===lanes-1?remaining:portion;if(quantity<=0)continue;c.act({kind:'fill',design,material,quantity});ids.push(w.batches.at(-1)!.id);remaining-=quantity;}
  maxActiveFills=Math.max(maxActiveFills,ids.length);
  for(const id of ids)finish(id);
  const cargo=Object.fromEntries(Object.entries(available(w,'earth')).filter(([id,n])=>{const t=tankInfo(id);return n&&t?.design.id===design&&t.material===material;}));
  if(Math.abs(contents(cargo,material)-q)>1e-4)throw new Error('Concurrent fill cargo differs from requested amount');
  lift(cargo);left-=q;
 }
}
function fuelCargo(material:string,fill:number,count=1){const cargo:Ledger={};let left=count;for(const [id,q] of Object.entries(available(w,'leo'))){const t=tankInfo(id);if(t?.design.id===(material==='liquid-oxygen'?'cinderburn-lox-tank':'cryo-vessel')&&t.material===material&&Math.abs(t.fill-fill)<1e-6){const n=Math.min(left,q);if(n)cargo[id]=n;left-=n;}}if(left)throw new Error(`Missing exact ${material} ${fill} kg descent vessels`);return cargo;}
/** Four separately fueled transfer craft per <=30.5 t landing load. All departures in one window. */
function deliver(loads:Ledger[]){
 if(growthWave<portfolio.length)growBusiness();
 c.act({kind:'commercial-enabled',enabled:false});
 for(const cargo of loads)if(ledgerMass(cargo)>30500.01)throw new Error('Staged landing manifest exceeds 30.5 t policy');
 for(const [id,q] of Object.entries(loads.reduce((all,cargo)=>{for(const [id,q] of Object.entries(cargo))all[id]=(all[id]??0)+q;return all;},{} as Ledger)))ensure(id,have(id)+q);
 // Manufacture the transfer ships instead of buying $80M hulls.
 ensure('frostfire',4*loads.length);
 const manifestTotals=loads.reduce((all,cargo)=>{for(const [id,q] of Object.entries(cargo))all[id]=(all[id]??0)+q;return all;},{} as Ledger);
 for(let pass=0;pass<3;pass++)for(const [id,q] of Object.entries(manifestTotals))ensure(id,q);
 for(const [id,q] of Object.entries(manifestTotals))if(have(id)+1e-7<q)throw new Error(`Cargo procurement consumed ${id}`);
 for(const cargo of loads){lift({frostfire:4});lift(cargo);}
 for(let i=0;i<loads.length;i++){fillAndLift('liquid-oxygen',45120,45120,'cinderburn-lox-tank');fillAndLift('liquid-oxygen',45120,45120,'cinderburn-lox-tank');fillAndLift('liquid-hydrogen',14200,14200);}
 fillAndLift('liquid-hydrogen',114286*loads.length,85200);fillAndLift('liquid-oxygen',685715*loads.length,99000);
 c.act({kind:'commercial-enabled',enabled:true});const phase=w.time%(780*DAY);if(phase>30*DAY)wait(780*DAY-phase);
 for(let i=0;i<loads.length;i++)for(let leg=0;leg<4;leg++){const cargo=leg<2?fuelCargo('liquid-oxygen',3760,12):leg===2?fuelCargo('liquid-hydrogen',7100,2):loads[i];c.act({kind:'launch',plan:{origin:'leo',destination:'mars-orbit',craft:'frostfire',returnToOrigin:false,cargo,buyInputs:false}});}
 arrivals.push({due:w.time+260*DAY,loads});maxTransitGroups=Math.max(maxTransitGroups,arrivals.length);
 mark('Mars freight dispatched',`${loads.length} exact load(s), ${loads.reduce((n,s)=>n+ledgerMass(s),0).toFixed(1)} kg; cumulative ${deliveredLoads}.`);
}
function attempt(label:string,fn:()=>void){try{fn();return true;}catch(e){if(e instanceof RunLimit)throw e;const message=(e as Error).message;blocked.push({day:w.time/DAY,stage:label,message});console.log('BLOCKED',label,message);checkpoint();return false;}}
let growthWave=0;
const portfolio=[{ai:100,net:500,pads:2,ships:3,boosters:2,robots:500,factories:32},{ai:400,net:2000,pads:4,ships:6,boosters:4,robots:1000,factories:64},{ai:1600,net:8000,pads:8,ships:12,boosters:8,robots:2000,factories:128},{ai:6400,net:16000,pads:16,ships:24,boosters:16,robots:4000,factories:256}];
function fund(cost:number){
 for(let i=0;(w.cash??0)<cost+1e9;i++){
  if(!commercialIncome(w).dailyUsd||i>1000)throw new Error('Investment has no operating revenue to fund it');
  wait(30*DAY);
 }
}
function totalCraft(id:string){return stock(id)+stock(`worn-${id}`)+w.flights.reduce((n,f)=>n+(f.craft[id]??0),0)+w.batches.filter(running).reduce((n,b)=>n+(b.inputs[id]??0)+(b.inputs[`worn-${id}`]??0),0);}
function growBusiness(replaceOnly=false){
 const target=portfolio[Math.min(replaceOnly?Math.max(0,growthWave-1):growthWave,portfolio.length-1)],previous=stage;stage='Revenue reinvestment';
 c.act({kind:'commercial-enabled',enabled:false});
 if(!replaceOnly){
  fund((target.pads-stock('launch-pad'))*200e6+(target.ships-totalCraft('starbarge'))*100e6+(target.boosters-totalCraft('booster'))*150e6+500e6);
  for(const [id,n] of [['starbarge',target.ships],['booster',target.boosters]] as const)buy(id,Math.max(0,n-totalCraft(id)));
  ensure('launch-pad',target.pads);ensure('online-solar-array',target.robots*1000);ensure('online-radiator',target.robots*500);ensure('factory',target.factories);ensure('robot',target.robots);
  ensure('refurbishment-bay',Math.ceil(target.ships*2/3));ensure('repair-unit',Math.ceil(target.ships*2/3)+2);maintainBots();
 }
 for(const [id,targetCount] of [['ai-satellite',target.ai],['internet-satellite',target.net]] as const){
  const perLaunch=Math.floor(100000/items[id].kgPerUnit);
  for(let tries=0;stock(id,'leo')<targetCount&&tries<100000;tries++){
   const n=Math.min(perLaunch,targetCount-stock(id,'leo'));fund(n*runtimeOffers[id].price+10e6);buy(id,n);lift({[id]:n});
  }
 }
 c.act({kind:'commercial-enabled',enabled:true});
 const income=commercialIncome(w);
 mark(replaceOnly?'Business fleet renewed':'Capital reinvested',`${income.ai} AI / ${income.internet} internet satellites; $${(income.dailyUsd*365.25/1e9).toFixed(3)}B annual operating receipts; ${totalCraft('starbarge')} Starhaulers, ${totalCraft('booster')} boosters, ${stock('launch-pad')} pads, ${stock('robot')} robots, ${stock('factory')} factories.`);
 if(!replaceOnly)growthWave++;stage=previous;
}
function finalBounds(){return {previousGrossIncomeCeilingInvalid:true,reason:'The old shared $1M/day market cap was removed. Income depends on deployed assets and reinvestment.',paidPassengerLaunchServiceFloorUsd:Math.ceil(1e6/Math.floor(100000/items['transit-true-believer'].kgPerUnit))*economy.earthLaunch.nonFuelCostUsd};}

function run(){
 const resumed=true;
 if(resumed){
 const base='planning/mass-payoff/playthroughs/mars-strategies/critical-imports/';
 Object.assign(w,deserialize(readFileSync(base+'save.json','utf8')));c.trace.push(...JSON.parse(readFileSync(base+'commands.json','utf8')));
 const prior=JSON.parse(readFileSync(base+'result.json','utf8'));c.milestones.push(...prior.milestones);growthLog.push(...prior.growthLog);importedCriticalKg=prior.importedCriticalKg;growthWave=4;deliveredLoads=prior.deliveredLoads;refined=1;
 mark('Century continuation','Continued actual year-25 state; full normal-start command prefix retained.');
 }

 if(!resumed){
 mark('Normal start','Unmodified initialWorld; hourly admission; $5B and authored starter inventory.');upkeep();
 c.act({kind:'auto',location:'earth',item:'refurbishment-bay',enabled:true,recipes:['refurbish-starbarge']});c.act({kind:'commercial-schedule'});wait(21*DAY);
 stage='Earth industrial growth';
 for(const [robots,factories,solar] of [[200,8,200000],[500,32,500000]] as const){ensure('online-solar-array',solar);ensure('online-radiator',solar/2);ensure('factory',factories);ensure('robot',robots);maintainBots();mark('Earth industry expanded',`${robots} online robots, ${factories} online factories, ${solar} units of online arrays.`);}
 ensure('repair-unit',2);ensure('launch-pad',2);maintainBots();mark('Earth launch cadence doubled','A second paid launch pad halves pad turnaround; fees and fuel still apply to every launch.');
 stage='First Mars seed';
 // Online cargo is disallowed. Ship stored equipment and every commissioning
 // ingredient, then test the real startup operations after a physical landing.
 const seed:Ledger={factory:1,robot:10,'repair-bot':1,'solar-array':6000,radiator:3000,steel:500,electronics:200,polymer:100,'native-copper':100,battery:120,'power-electronics':60,'aluminum-metal':180,graphite:300};
 for(const [id,q] of Object.entries({factory:1,'repair-bot':1,'solar-array':6000,radiator:3000}))for(const [part,n] of Object.entries(recipe(`commission-${id}`).inputs))if(part!==id)seed[part]=(seed[part]??0)+q*n;
 for(const [id,fraction] of Object.entries(maintenanceParts))seed[id]=(seed[id]??0)+3500*fraction;
 deliver([seed]);awaitMars();
 for(const amount of [100,400,2000,3500]){
  produce('mars',recipe('commission-solar-array'),amount);
  mark('Mars solar deployed',`${stock('online-solar-array','mars')} online arrays; robots recharge automatically from spare power.`);
 }
 produceMany('mars',[{r:recipe('commission-radiator'),count:3000},{r:recipe('commission-factory'),count:1},{r:recipe('commission-repair-bot'),count:1}]);
 produce('mars',recipe('build-robot'),1);mark('Mars manufactured a robot','Battery bootstrap succeeded through real batches. Delivered robots required no commissioning.');
 attempt('First passenger admission',()=>c.act({kind:'prepare-crew',group:'person-true-believer',count:1}));
 stage='Mars mineral-processing seed';
 // Ship enough independently stored component kits for a 5 MW refinery, then assemble locally.
 // Electronics/polymer remain explicit imported bottlenecks.
 const panels=200000,loads:Ledger[]=[];
 const payload:Ledger={...Object.fromEntries(Object.entries(recipe('build-refinery').inputs)), 'aluminum-metal':10000+panels*.5+25000*.9,'silicon-solid':panels*.3,steel:25000+6000, electronics:10000+panels*.1+1500,polymer:5000+panels*.1+25000*.1,'native-copper':1500,'gas-vessel':100};
 // add refinery/panel/radiator commissioning material separately
 payload.steel+=55000*.02+panels*.02+25000*.02;payload.electronics+=55000*.005+panels*.005+25000*.005;payload['native-copper']+=55000*.005+panels*.005+25000*.005;
 // Land a complete upkeep kit before bulk factory components; a late copper
 // delivery must not strand maintenance behind abundant steel.
 const upkeepCargo=Object.fromEntries(Object.entries(maintenanceParts).map(([id,f])=>[id,10000*f]));loads.push(upkeepCargo);
 let cargo:Ledger={},mass=0;for(const [id,total] of Object.entries(payload)){let left=total;while(left>1e-7){const unit=items[id].kgPerUnit,room=(30000-mass)/unit,n=items[id].discrete?Math.min(left,Math.floor(room)):Math.min(left,room);if(n>1e-7){cargo[id]=(cargo[id]??0)+n;mass+=n*unit;left-=n;}if(left>1e-7||mass>29999.99){loads.push(cargo);cargo={};mass=0;}}}if(Object.keys(cargo).length)loads.push(cargo);
 // Stage groups across windows rather than paying a separate window per manifest.
 deliver(loads);awaitMars();
 for(const [id,n] of [['solar-array',panels/1000],['radiator',25],['refinery',1]] as const){produce('mars',recipe(`build-${id}`),n);produce('mars',recipe(`commission-${id}`),n*(id==='refinery'?1:1000));}
 produce('mars',recipe('refine-fayalite'),1);refined++;mark('Mars mineral processed','Real fayalite becomes iron, silicon, contained oxygen and slag at authored power.');
 if(attempt('First local robot from mineral intermediates',()=>c.act({kind:'solution',location:'mars',item:'robot',quantity:1}))){
  const root=[...w.batches].reverse().find(b=>b.location==='mars'&&b.solution)?.id;
  for(let n=0;n<1000&&w.batches.some(b=>b.rootId===root&&(running(b)||b.status==='queued'));n++)wait(DAY);
  mark('Mars mineral construction tree completed',`${stock('robot','mars')} robots; local anorthite became aluminum, then batteries and drive electronics, then a robot. Graphite/electronics/polymer were explicit imports.`);
 }
 attempt('First passenger after mineral processing',()=>c.act({kind:'prepare-crew',group:'person-true-believer',count:1}));
 }
 stage=mode;
 function localBuild(id:string,total:number){
  for(const actor of Object.keys(w.inventories.mars))if(actor!=='online-repair-bot'&&(items[actor]?.defaultProcesses?.length??0)>0)c.act({kind:'auto',location:'mars',item:actor,enabled:false});
  const occupied=w.batches.filter(b=>b.location==='mars'&&running(b)&&b.automatic&&b.actorItem!=='online-repair-bot');
  if(occupied.length)wait(Math.max(...occupied.map(b=>b.finish))-w.time);

  const quantity=Math.max(0,total-stock(id,'mars'));if(quantity<=1e-7)return true;
  if(stock('make-steel-unit','mars')&&id!=='make-steel-unit'){
   const steelTarget=id==='industrial-vessel'?quantity*100000+20000:id==='chip-fab'?quantity*520000+20000:20000;
   const amount=Math.min(Math.max(0,steelTarget-stock('steel','mars')),Math.max(0,stock('graphite','mars')-1000)/.02);
   if(amount>1)produce('mars',recipe('make-steel'),amount);
  }
  const plan=constructionSolution(w,'mars',id,quantity);json(`last-plan-${id}`,plan);
  if(!plan.feasible){blocked.push({day:w.time/DAY,stage:`${mode}: ${id}`,message:plan.blockers.join(' · ')});return false;}
  for(const step of plan.steps){try{const need=(recipe(step.recipe).inputs.steel??0)*step.batches;const short=need-stock('steel','mars');if(short>0&&stock('make-steel-unit','mars')){const feed=Math.max(0,stock('graphite','mars')-100)/.02;const topup=Math.min(short+5000,feed);if(topup>0)produce('mars',recipe('make-steel'),topup);}produce('mars',recipe(step.recipe),step.batches);}catch(e){if(e instanceof RunLimit)throw e;blocked.push({day:w.time/DAY,stage:`${mode}: ${id}/${step.recipe}`,message:(e as Error).message});return false;}
   for(const output of Object.keys(recipe(step.recipe).outputs))if(items[output]?.online&&output.endsWith('-unit'))c.act({kind:'auto',location:'mars',item:output,enabled:false});
  }
  return true;
 }
 function importKit(kit:Ledger){
  const loads:Ledger[]=[];let cargo:Ledger={},kg=0;
  for(const [id,total] of Object.entries(kit)){let left=total;while(left>1e-7){const unit=items[id].kgPerUnit,room=(30000-kg)/unit,n=items[id].discrete?Math.min(left,Math.floor(room)):Math.min(left,room);if(n>0){cargo[id]=(cargo[id]??0)+n;kg+=n*unit;left-=n;}if(left>1e-7||kg>29999.99){loads.push(cargo);cargo={};kg=0;}}}
  if(Object.keys(cargo).length)loads.push(cargo);deliver(loads);awaitMars();importedCriticalKg+=ledgerMass(kit);
 }
 // A bounded specialist supply stream versus a larger one-time fab seed.
 if(!resumed)importKit(mode==='critical-imports'?{electronics:20000,polymer:10000,graphite:10000,'native-copper':5000,steel:20000,'aluminum-metal':5000,'gas-vessel':100}:{electronics:285000,polymer:70000,graphite:80000,'native-copper':10000,steel:20000,'aluminum-metal':5000,'gas-vessel':100});
 const stages=100;
 for(let cycle=growthLog.length;cycle<stages;cycle++){
  stage=`${mode} expansion ${cycle+1}`;
  // Reinvestment includes replenishing aging Earth transport hardware.
  for(const [id,n] of [['starbarge',24],['booster',16]] as const)buy(id,Math.max(0,n-totalCraft(id)));
  const scale=Math.max(1,stock('robot','mars')/368);
  const kit={electronics:Math.ceil(40000*scale),polymer:Math.ceil(30000*scale),graphite:Math.ceil(30000*scale),'native-copper':Math.ceil(10000*scale)};
  importKit(kit);
  localBuild('make-steel-unit',1);
  localBuild('industrial-vessel',2+cycle*2);
  const targetRobots=Math.max(24,Math.ceil(stock('robot','mars')*2));
  localBuild('robot',targetRobots);
  localBuild('factory',Math.max(2,Math.ceil(stock('robot','mars')/20)));
  localBuild('online-solar-array',Math.max(206000,stock('robot','mars')*1000));
  localBuild('online-radiator',Math.max(28000,stock('robot','mars')*500));
  localBuild('refinery',Math.max(1,Math.ceil(stock('robot','mars')/100)));
  const upkeep=Object.entries(w.inventories.mars).reduce((sum,[id,q])=>sum+q*maintenanceKgPerDay(id),0);
  localBuild('online-repair-bot',Math.ceil(upkeep/100)+1);
  if(mode==='local-growth'){
   if(stock('robot','mars')>=128){localBuild('industrial-vessel',18);localBuild('electrolyze-water-unit',1);localBuild('make-polymer-unit',1);localBuild('chip-fab',1);}
  }
  const support=assessPopulation(w,'mars',{'person-true-believer':1});
  growthLog.push({cycle,year:w.time/YEAR,robots:stock('robot','mars'),factories:stock('factory','mars'),arrays:stock('online-solar-array','mars'),refineries:stock('refinery','mars'),fabs:stock('chip-fab','mars'),firstResidentFeasible:support.feasible,importedCriticalKg});json('growth',growthLog);
  mark('Mars expansion checkpoint',JSON.stringify(growthLog.at(-1)));
  // Attempt the real support build once the industrial base exists.
  if(stock('chip-fab','mars')>=1||stock('robot','mars')>=512){const program=humanProgram('mars',{'person-true-believer':1},w.inventories.mars);for(const [id,q] of Object.entries(program.installation))if(items[id]?.online)localBuild(id,q);}
  if(cycle+1<stages){
   if(mode==='critical-imports'){if((w.time/YEAR)%4<1)growBusiness(true);}
   else if(cycle>0&&growthLog.length>1&&(growthLog.at(-1) as any).robots===(growthLog.at(-2) as any).robots){mark('Local growth bootstrap stalled','No robot growth in successive expansion rounds; inspect missing input plans.');break;}
  }
 }
 json('growth',growthLog);

}
let failure='';try{run();}catch(e){failure=(e as Error).message;if(!(e instanceof RunLimit))blocked.push({day:w.time/DAY,stage,message:failure});console.log('STOP',stage,failure);checkpoint();}
// Observe the physical state through the full target, maintaining paid Earth operations.
if(w.time<c.maximumSeconds&&!process.argv.includes('--stop-on-error')){c.act({kind:'commercial-enabled',enabled:true});stage='Observation to year 25';try{while(w.time<c.maximumSeconds){growBusiness(true);wait(Math.min(YEAR,c.maximumSeconds-w.time));}}catch(e){if(!(e instanceof RunLimit)){failure=(e as Error).message;blocked.push({day:w.time/DAY,stage,message:failure});}}}
const assessment=assessPopulation(w,'mars',{'person-true-believer':1});
const result={model:'century-hybrid-continuation-v4',growthLog,importedCriticalKg,years:w.time/YEAR,days:w.time/DAY,completed:'planet-b' in w.endings,endings:w.endings,residents:residents(w,'mars'),cashUsd:w.cash,orbitalIncome:commercialIncome(w),earthIndustry:{robots:stock('robot'),factories:stock('factory'),pads:stock('launch-pad'),starhaulers:totalCraft('starbarge'),boosters:totalCraft('booster')},deliveredLoads,refined,concurrency:{maxActiveFills,maxActiveBuilds,maxTransitGroups},stoppedOperation:failure,blockers:blocked,milestones:c.milestones,marsStock:w.inventories.mars,firstResident:{feasible:assessment.feasible,blockers:assessment.blockers,missing:assessment.missing},bounds:finalBounds(),elapsedMs:performance.now()-started,validation:c.verify(false)};
json('result',result);checkpoint();console.log('RESULT',JSON.stringify({...result,marsStock:undefined,firstResident:undefined,milestones:undefined}));
if(!process.argv.includes('--defer-replay')){replay(c.trace,hash(w));result.validation.replay='identical';json('result',result);console.log('REPLAY identical');}
