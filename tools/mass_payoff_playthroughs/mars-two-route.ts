/** Normal start: existing production + a two-leg Mars supply service. */
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {Campaign,RunLimit,hash,replay} from './harness';
import {items,recipes} from '../../src/games/mass-payoff/data/catalog';
import {routePrefills} from '../../src/games/mass-payoff/data/route-prefills';
import {defaultElementForms} from '../../src/games/mass-payoff/data/forms';
import {DAY,YEAR,available} from '../../src/games/mass-payoff/runtime/state';
import {runtimeOffers} from '../../src/games/mass-payoff/runtime/content';
import {robotCount} from '../../src/games/mass-payoff/runtime/pools';
import {contents,ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
import {constructionSolution} from '../../src/games/mass-payoff/runtime/construction';
import {running} from '../../src/games/mass-payoff/runtime/production';
import {commercialIncome} from '../../src/games/mass-payoff/runtime/engine';
import {humanProgram,assessPopulation,residents,additionalCapacity} from '../../src/games/mass-payoff/runtime/support';
import {serialize,deserialize} from '../../src/games/mass-payoff/runtime/persistence';
const c=new Campaign(25*365.25),out='planning/mass-payoff/playthroughs/mars-two-route';mkdirSync(out,{recursive:true});
const resume=process.argv.includes('--resume');
if(resume){c.world=deserialize(readFileSync(`${out}/save.json`,'utf8'));c.trace.push(...JSON.parse(readFileSync(`${out}/commands.json`,'utf8')));if(hash(c.world)!==c.trace.at(-1)?.after||c.trace[0]?.before!==c.initialHash)throw new Error('Checkpoint does not match recorded normal-start trace');}
const w=c.world;
const json=(name:string,x:unknown)=>writeFileSync(`${out}/${name}.json`,JSON.stringify(x,null,2)+'\n');
const stock=(id:string,loc='earth')=>contents(available(w,loc),id),recipe=(id:string)=>{const r=recipes.find(r=>r.id===id);if(!r)throw new Error(id);return r;};
const configured=new Set<string>();let supplyScale=0,passengersPrepared=false;
const limits:{year:number;stage:string;reason:string}[]=[],doublings:unknown[]=[],annual:unknown[]=[];let stage='Earth setup',lastLog=-1,nextDoubling=200,lastDoubling=0;
if(resume){const p=JSON.parse(readFileSync(`${out}/progress.json`,'utf8'));limits.push(...p.limits);doublings.push(...p.doublings);annual.push(...p.annual);lastLog=Math.floor(w.time/YEAR);stage='Adapt existing Mars service';lastDoubling=(p.doublings.at(-1)?.year??p.annual.find((a:any)=>a.robots>=100)?.year??w.time/YEAR)*YEAR;nextDoubling=p.doublings.length?p.doublings.at(-1).target*2:200;for(const i of w.instructions)if(i.location==='mars')configured.add(i.recipe);for(const key of Object.keys(w.locationItems))if(key.startsWith('mars|'))configured.add(key.slice(5));passengersPrepared=c.trace.some(e=>e.command.kind==='prepare-crew');json('adaptation',{year:w.time/YEAR,checkpointHash:hash(w),prefixCommands:c.trace.length,reason:process.argv.includes('--bulk-fuel')?'Maintain a purchased bulk oxygen buffer so Earth launches do not drain transfer-fuel stocks':'Replace wait-until-full with weekly Earth and daily transfer departures using existing route controls; simulation rules unchanged'});}
function departureIntervals(){for(const s of w.schedules.filter(s=>s.name.startsWith('Mars supply'))){c.act({kind:'route',id:s.id,plan:s.plan,rules:s.rules,fleetLimit:s.fleetLimit,priority:s.priority,trigger:'interval',interval:s.plan.origin==='earth'?7*DAY:DAY});}}
function snapshot(){json('commands',c.trace);writeFileSync(`${out}/save.json`,serialize(w));json('progress',{year:w.time/YEAR,stage,limits,doublings,annual});}
function wait(seconds:number){const end=Math.min(c.maximumSeconds,w.time+seconds);while(w.time<end){c.wait(Math.min(30*DAY,end-w.time));const count=robotCount(w.inventories.mars);if(count>=100&&!lastDoubling)lastDoubling=w.time;if(count>=nextDoubling){doublings.push({year:w.time/YEAR,robots:count,target:nextDoubling,seedImportTarget:100,yearsSincePrevious:(w.time-lastDoubling)/YEAR,factories:w.inventories.mars['factory']??0,fabs:w.inventories.mars['chip-fab']??0,recentLimits:limits.slice(-6),activeWork:w.batches.filter(b=>b.location==='mars'&&running(b)).map(b=>({recipe:b.recipe,count:b.count,finishYear:b.finish/YEAR}))});lastDoubling=w.time;while(nextDoubling<=count)nextDoubling*=2;}
 if(Math.floor(w.time/YEAR)>lastLog){lastLog=Math.floor(w.time/YEAR);annual.push({year:w.time/YEAR,stage,robots:count,cash:w.cash,annualIncome:commercialIncome(w).dailyUsd*365.25,factories:w.inventories.mars['factory']??0,refineries:w.inventories.mars['refinery']??0,fabs:w.inventories.mars['chip-fab']??0});console.log('year',w.time/YEAR,'stage',stage,'robots',count,'cash',w.cash,'income',commercialIncome(w).dailyUsd*365.25);snapshot();}
 if(w.gameOver)throw new Error('Game over: '+w.gameOver.cause);
 }if(w.time>=c.maximumSeconds)throw new RunLimit('25-year horizon');}
function buy(id:string,n:number){if(n<=0)return;const target=Math.ceil(stock(id)+n);c.act({kind:'supply',order:{kind:'purchase',item:id,target,cashFloor:0}});for(let k=0;stock(id)+1e-7<target;k++){if(k>3650)throw new Error('Supply unavailable '+id);wait(DAY);}}
function produce(loc:string,id:string,n:number){let lanes=n;for(const u of recipe(id).uses)if(u.kind==='use-item')lanes=Math.min(lanes,stock(u.item,loc)/u.quantity);lanes=Math.max(1,Math.floor(lanes));c.act({kind:'produce',location:loc,recipe:id,count:n,buy:loc==='earth',lanes});const job=w.batches.at(-1)!.id;while(w.batches.some(b=>b.id===job&&running(b)))wait(Math.max(1,w.batches.find(b=>b.id===job)!.finish-w.time));}
function ensure(id:string,total:number,path:string[]=[]){const need=total-stock(id);if(need<1e-6)return;if(path.includes(id))throw new Error('Seed cycle '+id);
 if(runtimeOffers[id]&&(!items[id]?.offlineId&&(!['equipment'].includes(items[id].kind)||['solar-array','radiator','battery','launch-pad','repair-unit','refurbishment-bay','cryo-vessel','frostfire'].includes(id)))){buy(id,need);return;}
 const r=recipe(items[id]?.offlineId?`commission-${items[id].offlineId}`:id==='power-electronics'||id==='precision-parts'?`make-${id}`:`build-${id}`),n=Math.ceil(need/r.outputs[id]);
 for(const [part,q] of Object.entries(r.inputs))ensure(part,n*q,[...path,id]);for(const [el,q] of Object.entries(r.elementInputs))ensure(defaultElementForms[el],q*n,[...path,id]);produce('earth',r.id,n);
}
function tryBuild(id:string,n:number){
 if(w.batches.some(b=>b.location==='mars'&&(b.status==='queued'||running(b))&&(b.solution as {steps?:{item:string}[]}|undefined)?.steps?.at(-1)?.item===id))return false;
const owned=id==='robot'?robotCount(w.inventories.mars):(w.inventories.mars[id]??0);const quantity=n-owned;if(quantity<=0)return false;
 if(w.batches.some(b=>b.location==='mars'&&b.rootId&&b.status==='queued'))return false;
 const plan=constructionSolution(w,'mars',id,quantity);if(!plan.feasible){const reason=plan.blockers.join('; ');if(limits.at(-1)?.reason!==reason)limits.push({year:w.time/YEAR,stage:id,reason});return false;}
 c.act({kind:'solution',location:'mars',item:id,quantity});const root=w.batches.at(-1)!.id;wait(1);
 for(let i=0;i<2000;i++){const jobs=w.batches.filter(b=>(b.id===root||b.rootId===root)&&(running(b)||b.status==='queued'));if(!jobs.length)return true;const live=jobs.filter(running);if(!live.length){limits.push({year:w.time/YEAR,stage:id,reason:jobs.map(b=>b.blocker??b.recipe).join('; ')});return false;}const dt=Math.max(1,Math.min(...live.map(b=>b.finish))-w.time);if(dt>30*DAY){wait(30*DAY);return true;}wait(dt);}return false;
}
let stopped='';try{
 if(!resume||process.argv.includes('--bulk-fuel'))c.act({kind:'supply',order:{kind:'purchase',item:'liquid-oxygen',target:32*171429+4600000*18/23,cashFloor:1e8}});
 if(!resume){
 for(const [id,n] of Object.entries({steel:100000,electronics:50000,polymer:50000,'native-copper':20000,'aluminum-metal':50000}))c.act({kind:'supply',order:{kind:'purchase',item:id,target:n,cashFloor:0}});wait(DAY);
 c.act({kind:'auto',location:'earth',item:'refurbishment-bay',enabled:true,recipes:['refurbish-starbarge']});c.act({kind:'commercial-schedule'});
 produce('earth','build-ai-satellite',16);
 c.act({kind:'route',plan:{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{},buyInputs:true},rules:[{item:'ai-satellite',priority:100}],fleetLimit:4,priority:50});wait(30*DAY);
 for(const [id,n] of Object.entries({'online-solar-array':1000000,'online-radiator':500000,'factory':64,robot:500,'online-repair-bot':5,'repair-unit':16,'refurbishment-bay':8,'launch-pad':4}))ensure(id,n);
 buy('starbarge',9);buy('booster',6);
 // Fixed production rate and ordinary route; never suspend it for Mars work.
 c.act({kind:'processor',location:'earth',recipe:'build-ai-satellite',count:128,buy:true,lanes:24});

 c.act({kind:'mars-service',rows:routePrefills[0].rows.map(r=>({...r})),fleetLimit:32});departureIntervals();
 c.act({kind:'gas-policy',location:'mars',material:'oxygen-gas',keepKg:1000});
 c.act({kind:'gas-policy',location:'mars',material:'hydrogen-gas',keepKg:1000});
 c.act({kind:'gas-policy',location:'mars',material:'co2',keepKg:2000});
 stage='Mars seed arrival';for(let i=0;stock('robot','mars')<10;i++){if(i>36525)throw new Error('No seed');wait(30*DAY);}
 stage='Mars industry';
 while(stock('online-solar-array','mars')<100){if(stock('solar-array','mars')>=100&&stock('steel','mars')>=2&&stock('native-copper','mars')>=.5&&stock('electronics','mars')>=.5)produce('mars','commission-solar-array',100);else wait(30*DAY);}

 // Install a growing power seed; a single huge first batch cannot power itself.
 for(const target of [1000,6000]){
  while((w.inventories.mars['online-solar-array']??0)<target){
   const q=Math.min(target-(w.inventories.mars['online-solar-array']??0),stock('solar-array','mars'));
   if(q>0&&tryBuild('online-solar-array',(w.inventories.mars['online-solar-array']??0)+q))continue;
   wait(30*DAY);
  }
 }
 // Commission cooling directly before asking the solver for powered industry.
 while((w.inventories.mars['online-radiator']??0)<1000){
  const q=Math.min(1000-(w.inventories.mars['online-radiator']??0),stock('radiator','mars'));
  if(q>0)produce('mars','commission-radiator',q);else wait(30*DAY);
 }
 // A refinery is too large for this transfer. Its early imported bill is assembled here.
 while(!(w.inventories.mars['refinery']??0)){
  tryBuild('factory',1);
  if(tryBuild('refinery',1))break;
  wait(30*DAY);
 }

 // Same saved construction actions as the browser. Import stock is a buffer;
 // installed equivalents count toward route targets, avoiding pointless resupply.
 }
 for(let round=0;round<1000;round++){
  for(const b of w.batches.filter(b=>b.location==='mars'&&b.rootId&&running(b)&&b.finish-w.time>2*YEAR)){
   limits.push({year:w.time/YEAR,stage:b.recipe,reason:`Cancelled stalled solution: ${(b.finish-w.time)/YEAR} years remaining at admitted service capacity`});
   c.act({kind:'cancel',job:b.rootId!,tree:true});
  }
  stage=`Mars expansion ${round+1}`;const workforce=robotCount(w.inventories.mars),robots=Math.max(200,2**Math.ceil(Math.log2(Math.max(100,workforce)+1)));
  const refineryGoal=Math.max(4,Math.ceil(robots/100)),processWatts=refineryGoal*5e6+2e6+robots*2000,panelGoal=Math.ceil(processWatts*1.15/(200*.3/1.524**2)),radiatorGoal=Math.ceil(processWatts*1.15/200);
  if(robots>supplyScale){
   supplyScale=robots;
   const targets:Record<string,number>={robot:100,steel:Math.max(600000,robots*300),'aluminum-metal':Math.max(250000,robots*400),electronics:Math.max(350000,robots*150),polymer:Math.max(80000,robots*100),'native-copper':Math.max(20000,robots*30),battery:Math.max(20000,robots*120),'power-electronics':Math.max(10000,robots*60),'precision-parts':10000,'solar-array':panelGoal,radiator:radiatorGoal,'gas-vessel':3000,'industrial-vessel':2,food:5000,'medical-supplies':1000,textiles:1000};
   const rows=[...routePrefills[0].rows.filter(r=>r.priority>=115).map(r=>({...r,priority:r.priority+300})),...Object.entries(targets).map(([item,target],i)=>({item,target,priority:item==='solar-array'?300:item==='radiator'?290:200-i}))];
   c.act({kind:'mars-service',rows,fleetLimit:32});departureIntervals();
  }
  // Configure ordinary processes once their actor exists. No scripted crediting
  // of materials, no per-hour commands, no general plasma fallback.
  const autos:Record<string,string[]>={'robot-repair-factory':['repair-robot','scrap-broken-robot'],refinery:['sort-maintenance-residue'],separator:['recover-phosphate-bearing-basalt'],'chemical-plant':['capture-co2']};
  for(const [item,list] of Object.entries(autos))if((w.inventories.mars[item]??0)>0&&!configured.has(item)){c.act({kind:'auto',location:'mars',item,enabled:true,recipes:list});configured.add(item);}
  const goals:Record<string,number>={'online-solar-array':panelGoal,'online-radiator':radiatorGoal,'online-repair-bot':Math.max(4,Math.ceil(robots/100)),refinery:Math.max(4,Math.ceil(robots/100)),factory:Math.max(4,Math.ceil(robots/20)),'robot-repair-factory':Math.max(1,Math.ceil(robots/500)),separator:1,'chemical-plant':1,'electrolyze-co2-unit':1,'electrolyze-water-unit':1,'make-steel-unit':1,'make-polymer-unit':1,'gas-vessel':3000,'industrial-vessel':2,robot:robots,'chip-fab':1};
  let progress=false;
  for(const [id,n] of Object.entries(goals)){
   const owned=w.inventories.mars[id]??0,base=items[id]?.offlineId;
   const target=['online-solar-array','online-radiator'].includes(id)?Math.min(n,owned+Math.floor(Math.min(stock(base!,'mars'),stock('steel','mars')/.02,stock('native-copper','mars')/.005,stock('electronics','mars')/.005))):n;
   progress=tryBuild(id,target)||progress;
  }
  // Repeating finite production groups share refinery lanes. Queued construction
  // gets admission before another group; each policy is one player action.
  if((w.inventories.mars.refinery??0)>=4)for(const id of ['recover-copper-bearing-basalt','extract-alumina','electrolyze-alumina','refine-fayalite'])if(!configured.has(id)){
   c.act({kind:'processor',location:'mars',recipe:id,count:10,buy:false,lanes:1});configured.add(id);
  }
  const settlement=assessPopulation(w,'mars',{'person-true-believer':10},false);json('settlement-plan',settlement);
  // Begin actual habitation once industry exists; a fab is not an admission gate.
  if(workforce>=200){
   const p=humanProgram('mars',{'person-true-believer':10},w.inventories.mars,false);
   for(const [id,n] of Object.entries(p.installation))tryBuild(id,n);
   tryBuild('reanimation-chamber',1);tryBuild('online-service-robot',2);
   if(!passengersPrepared&&additionalCapacity(w,'mars','person-true-believer',false).additional>=1){
    ensure('hibernation-chamber',1);ensure('online-service-robot',1);buy('medical-supplies',2);buy('solar-array',25);buy('radiator',2);
    c.act({kind:'prepare-crew',group:'person-true-believer',count:1});passengersPrepared=true;
    const rows=Object.entries({ 'transit-true-believer':1 }).map(([item,target])=>({item,target,priority:500}));
    c.act({kind:'mars-service',rows:[...rows,...w.schedules.find(s=>s.name==='Mars supply · leg 2')!.rules.map(r=>({item:r.item,target:r.target??0,priority:r.priority+1000}))],fleetLimit:32});departureIntervals();
   }
   if(stock('transit-true-believer','mars')>=1)try{c.act({kind:'wake-crew',location:'mars',berth:'transit-true-believer',count:1});}catch(e){limits.push({year:w.time/YEAR,stage:'wake passenger',reason:(e as Error).message});}
  }
  for(const b of w.batches.filter(b=>b.location==='mars'&&b.status==='queued'&&b.blocker))if(limits.at(-1)?.reason!==b.blocker)limits.push({year:w.time/YEAR,stage:b.recipe,reason:b.blocker!});

  wait(progress?30*DAY:90*DAY);
 }
}catch(e){stopped=(e as Error).message;if(!(e instanceof RunLimit))limits.push({year:w.time/YEAR,stage,reason:stopped});}
if(w.time<c.maximumSeconds&&!w.gameOver)try{stage='Observe remaining blockers';wait(c.maximumSeconds-w.time);}catch(e){stopped=(e as Error).message;}
const independent=assessPopulation(w,'mars',{'person-true-believer':1}),settlement=assessPopulation(w,'mars',{'person-true-believer':1},false);
const result={years:w.time/YEAR,completed:!!w.endings['planet-b'],residents:residents(w,'mars'),cash:w.cash,income:commercialIncome(w),mars:w.inventories.mars,doublings,annual,limits,stopped,routeBlockers:w.schedules.map(s=>({name:s.name,blocker:s.blocker})),processorBlockers:w.instructions.map(i=>({recipe:i.recipe,blocker:i.blocker})),support:{independentKg:ledgerMass(independent.program.stock),settlementKg:ledgerMass(settlement.program.stock),independentMissing:independent.missing,settlementMissing:settlement.missing},validation:c.verify(false)};
json('result',result);snapshot();console.log('RESULT',JSON.stringify({...result,mars:undefined,support:undefined}));if(process.argv.includes('--replay')){replay(c.trace,hash(w));result.validation.replay='identical';json('result',result);}
