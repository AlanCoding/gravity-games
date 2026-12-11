/** Normal start: existing production + a single three-leg Mars supply service. */
import {mkdirSync,writeFileSync} from 'node:fs';
import {Campaign,RunLimit,hash,replay} from './harness';
import {items,recipes} from '../../src/games/mass-payoff/data/catalog';
import {routePrefills} from '../../src/games/mass-payoff/data/route-prefills';
import {defaultElementForms} from '../../src/games/mass-payoff/data/forms';
import {DAY,YEAR,available} from '../../src/games/mass-payoff/runtime/state';
import {runtimeOffers} from '../../src/games/mass-payoff/runtime/content';
import {robotCount} from '../../src/games/mass-payoff/runtime/pools';
import {contents,ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
import {constructionSolution} from '../../src/games/mass-payoff/runtime/construction';
import {running,compileProduction} from '../../src/games/mass-payoff/runtime/production';
import {commercialIncome} from '../../src/games/mass-payoff/runtime/engine';
import {humanProgram,assessPopulation,residents} from '../../src/games/mass-payoff/runtime/support';
import {serialize} from '../../src/games/mass-payoff/runtime/persistence';
const c=new Campaign(25*365.25),w=c.world,out='planning/mass-payoff/playthroughs/mars-blockers-fixed';mkdirSync(out,{recursive:true});
const json=(name:string,x:unknown)=>writeFileSync(`${out}/${name}.json`,JSON.stringify(x,null,2)+'\n');
const stock=(id:string,loc='earth')=>contents(available(w,loc),id),recipe=(id:string)=>{const r=recipes.find(r=>r.id===id);if(!r)throw new Error(id);return r;};
const limits:{year:number;stage:string;reason:string}[]=[],doublings:unknown[]=[],annual:unknown[]=[];let stage='Earth setup',lastLog=-1,nextDoubling=200,lastDoubling=0;
function snapshot(){json('commands',c.trace);writeFileSync(`${out}/save.json`,serialize(w));json('progress',{year:w.time/YEAR,stage,limits,doublings,annual});}
function wait(seconds:number){const end=Math.min(c.maximumSeconds,w.time+seconds);while(w.time<end){c.wait(Math.min(30*DAY,end-w.time));const count=robotCount(w.inventories.mars);if(count>=100&&!lastDoubling)lastDoubling=w.time;if(count>=nextDoubling){doublings.push({year:w.time/YEAR,robots:count,target:nextDoubling,seedImportTarget:100,yearsSincePrevious:(w.time-lastDoubling)/YEAR,factories:w.inventories.mars['factory']??0,fabs:w.inventories.mars['chip-fab']??0,recentLimits:limits.slice(-6),activeWork:w.batches.filter(b=>b.location==='mars'&&running(b)).map(b=>({recipe:b.recipe,count:b.count,finishYear:b.finish/YEAR}))});lastDoubling=w.time;while(nextDoubling<=count)nextDoubling*=2;}
 if(Math.floor(w.time/YEAR)>lastLog){lastLog=Math.floor(w.time/YEAR);annual.push({year:w.time/YEAR,stage,robots:count,cash:w.cash,annualIncome:commercialIncome(w).dailyUsd*365.25,factories:w.inventories.mars['factory']??0,refineries:w.inventories.mars['refinery']??0,fabs:w.inventories.mars['chip-fab']??0});console.log('year',w.time/YEAR,'stage',stage,'robots',count,'cash',w.cash,'income',commercialIncome(w).dailyUsd*365.25);snapshot();}
 if(w.gameOver)throw new Error('Game over: '+w.gameOver.cause);
 }if(w.time>=c.maximumSeconds)throw new RunLimit('25-year horizon');}
function buy(id:string,n:number){if(n<=0)return;const target=Math.ceil(stock(id)+n);c.act({kind:'supply',order:{kind:'purchase',item:id,target,cashFloor:0}});for(let k=0;stock(id)+1e-7<target;k++){if(k>3650)throw new Error('Supply unavailable '+id);wait(DAY);}}
function produce(loc:string,id:string,n:number){let lanes=n;for(const u of recipe(id).uses)if(u.kind==='use-item')lanes=Math.min(lanes,stock(u.item,loc)/u.quantity);lanes=Math.max(1,Math.floor(lanes));c.act({kind:'produce',location:loc,recipe:id,count:n,buy:loc==='earth',lanes});const job=w.batches.at(-1)!.id;while(w.batches.some(b=>b.id===job&&running(b)))wait(Math.max(1,w.batches.find(b=>b.id===job)!.finish-w.time));}
function ensure(id:string,total:number,path:string[]=[]){const need=total-stock(id);if(need<1e-6)return;if(path.includes(id))throw new Error('Seed cycle '+id);
 if(runtimeOffers[id]&&(!items[id]?.online&&(!['equipment'].includes(items[id].kind)||['solar-array','radiator','battery','launch-pad','repair-unit','refurbishment-bay','cryo-vessel','frostfire'].includes(id)))){buy(id,need);return;}
 const r=recipe(items[id]?.offlineId?`commission-${items[id].offlineId}`:id==='power-electronics'||id==='precision-parts'?`make-${id}`:`build-${id}`),n=Math.ceil(need/r.outputs[id]);
 for(const [part,q] of Object.entries(r.inputs))ensure(part,n*q,[...path,id]);for(const [el,q] of Object.entries(r.elementInputs))ensure(defaultElementForms[el],q*n,[...path,id]);produce('earth',r.id,n);
}
function tryBuild(id:string,n:number){const owned=id==='robot'?robotCount(w.inventories.mars):(w.inventories.mars[id]??0);const quantity=n-owned;if(quantity<=0)return false;
 const plan=constructionSolution(w,'mars',id,quantity);if(!plan.feasible){const reason=plan.blockers.join('; ');if(limits.at(-1)?.reason!==reason)limits.push({year:w.time/YEAR,stage:id,reason});return false;}
 c.act({kind:'solution',location:'mars',item:id,quantity});const root=w.batches.at(-1)!.id;wait(1);
 for(let i=0;i<2000;i++){const jobs=w.batches.filter(b=>(b.id===root||b.rootId===root)&&(running(b)||b.status==='queued'));if(!jobs.length)return true;const live=jobs.filter(running);if(!live.length){limits.push({year:w.time/YEAR,stage:id,reason:jobs.map(b=>b.blocker??b.recipe).join('; ')});return false;}wait(Math.max(1,Math.min(...live.map(b=>b.finish))-w.time));}return false;
}
let stopped='';try{
 for(const [id,n] of Object.entries({steel:100000,electronics:50000,polymer:50000,'native-copper':20000,'aluminum-metal':50000}))c.act({kind:'supply',order:{kind:'purchase',item:id,target:n,cashFloor:0}});wait(DAY);
 c.act({kind:'auto',location:'earth',item:'refurbishment-bay',enabled:true,recipes:['refurbish-starbarge']});c.act({kind:'commercial-schedule'});
 produce('earth','build-ai-satellite',16);
 c.act({kind:'route',plan:{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{},buyInputs:true},rules:[{item:'ai-satellite',priority:100}],fleetLimit:4,priority:50});wait(30*DAY);
 for(const [id,n] of Object.entries({'online-solar-array':1000000,'online-radiator':500000,'factory':64,robot:500,'online-repair-bot':5,'repair-unit':16,'refurbishment-bay':8,'launch-pad':4}))ensure(id,n);
 buy('starbarge',9);buy('booster',6);
 // Fixed production rate and ordinary route; never suspend it for Mars work.
 c.act({kind:'processor',location:'earth',recipe:'build-ai-satellite',count:128,buy:true,lanes:24});

 c.act({kind:'mars-service',rows:routePrefills[0].rows.map(r=>({...r})),fleetLimit:32});
 c.act({kind:'gas-policy',location:'mars',material:'oxygen-gas',keepKg:1000});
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
 // A refinery is too large for this transfer. Its early imported bill is assembled here.
 while(!(w.inventories.mars['refinery']??0)){
  tryBuild('factory',1);
  if(tryBuild('refinery',1))break;
  wait(30*DAY);
 }

 // Same saved construction actions as the browser. Import stock is a buffer;
 // installed equivalents count toward route targets, avoiding pointless resupply.
 for(let round=0;round<1000;round++){
  stage=`Mars doubling ${round+1}`;const robots=Math.max(20,robotCount(w.inventories.mars)*2);
  const goals:{[id:string]:number}={'online-solar-array':Math.max(250000,robots*1000),'online-radiator':Math.max(100000,robots*500),'refinery':Math.max(1,Math.ceil(robots/100)),'factory':Math.max(4,Math.ceil(robots/20)),'online-repair-bot':Math.max(4,Math.ceil(robots/100)),robot:robots,'chip-fab':Math.max(1,Math.ceil(robots/2000))};
  let progress=false;for(const [id,n] of Object.entries(goals)){const target=id==='online-solar-array'&&stock(id,'mars')<206000?Math.min(n,stock(id,'mars')+stock('solar-array','mars')):n;progress=tryBuild(id,target)||progress;}
  const settlement=assessPopulation(w,'mars',{'person-true-believer':10},false);json('settlement-plan',settlement);
  if(stock('chip-fab','mars')){const p=humanProgram('mars',{'person-true-believer':10},w.inventories.mars,false);for(const [id,n] of Object.entries(p.installation))if(items[id]?.online)tryBuild(id,n);}
  const candidates=['recover-copper-bearing-basalt','recover-phosphate-bearing-basalt'];for(const id of candidates){const r=recipes.find(r=>r.id===id);if(r)try{compileProduction(w,'mars',id,1);c.act({kind:'produce',location:'mars',recipe:id,count:1,buy:false});}catch(e){limits.push({year:w.time/YEAR,stage:id,reason:(e as Error).message});}}
  wait(progress?30*DAY:90*DAY);
 }
}catch(e){stopped=(e as Error).message;if(!(e instanceof RunLimit))limits.push({year:w.time/YEAR,stage,reason:stopped});}
if(w.time<c.maximumSeconds&&!w.gameOver)try{stage='Observe remaining blockers';wait(c.maximumSeconds-w.time);}catch(e){stopped=(e as Error).message;}
const independent=assessPopulation(w,'mars',{'person-true-believer':1}),settlement=assessPopulation(w,'mars',{'person-true-believer':1},false);
const result={years:w.time/YEAR,completed:!!w.endings['planet-b'],residents:residents(w,'mars'),cash:w.cash,income:commercialIncome(w),mars:w.inventories.mars,doublings,annual,limits,stopped,routeBlockers:w.schedules.map(s=>({name:s.name,blocker:s.blocker})),processorBlockers:w.instructions.map(i=>({recipe:i.recipe,blocker:i.blocker})),support:{independentKg:ledgerMass(independent.program.stock),settlementKg:ledgerMass(settlement.program.stock),independentMissing:independent.missing,settlementMissing:settlement.missing},validation:c.verify(false)};
json('result',result);snapshot();console.log('RESULT',JSON.stringify({...result,mars:undefined,support:undefined}));if(process.argv.includes('--replay')){replay(c.trace,hash(w));result.validation.replay='identical';json('result',result);}
