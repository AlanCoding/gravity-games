/** Read-only checkpoint probes and a bounded one-day benchmark. Never changes
 * campaign saves or grants inventory. Use this before another long campaign. */
import '../../src/games/mass-payoff/runtime/register';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {deserialize,serialize} from '../../src/games/mass-payoff/runtime/persistence';
import {advance} from '../../src/games/mass-payoff/runtime/engine';
import {compileProduction,running} from '../../src/games/mass-payoff/runtime/production';
import {available,DAY,YEAR} from '../../src/games/mass-payoff/runtime/state';
import {contents} from '../../src/games/mass-payoff/runtime/materials';
import {residents} from '../../src/games/mass-payoff/runtime/human-capacity';
import {runtimeOffers} from '../../src/games/mass-payoff/runtime/content';
const dir='planning/mass-payoff/playthroughs/mars-logistics-lab';mkdirSync(dir,{recursive:true});
const fixtures=[['before-passengers',`${dir}/industry-before-passengers.save.json`],['late-logistics','planning/mass-payoff/playthroughs/mars-targets-normal/save.json']];
for(const [name,path] of fixtures){
 const raw=readFileSync(path,'utf8'),w=deserialize(raw),free=available(w,'earth');
 const probes=[];
 for(const count of [1,Math.min(w.inventories.earth['worn-starbarge']??0,Math.floor(free['refurbishment-bay']??0),Math.floor(free['repair-unit']??0))].filter((n,i,a)=>n>0&&a.indexOf(n)===i))for(const buy of [false,true]){
  try{const p=compileProduction(w,'earth','refurbish-starbarge',count,buy,{lanes:count});probes.push({count,buy,feasible:true,cost:p.quote.cost,purchases:p.quote.purchases,days:p.duration/DAY,reserved:p.reserved});}
  catch(e){probes.push({count,buy,feasible:false,error:String(e)});}
 }
 const before=serialize(w),t=performance.now(),remaining=advance(w,DAY,2000),seconds=(performance.now()-t)/1000;
 const saved=deserialize(before);
 const result={fixture:path,fixtureSha256:createHash('sha256').update(raw).digest('hex'),year:saved.time/YEAR,productionCadenceHours:(saved.productionStep??3600)/3600,
  offEarthResidents:Object.fromEntries(['leo','mars'].map(l=>[l,residents(saved,l)])),marsRobots:saved.inventories.mars.robot,
  counts:{batches:saved.batches.length,flights:saved.flights.length,wearCohorts:saved.wear.length,locationItems:Object.keys(saved.locationItems).length},
  routes:saved.schedules.map(s=>({name:s.name,origin:s.plan.origin,destination:s.plan.destination,returnToOrigin:s.plan.returnToOrigin,fleetLimit:s.fleetLimit,shipTargets:s.rules.filter(r=>r.item===s.plan.craft)})),
  earth:{cash:saved.cash,workingShips:saved.inventories.earth.starbarge??0,wornShips:saved.inventories.earth['worn-starbarge']??0,freeBays:free['refurbishment-bay']??0,freeWorkshops:free['repair-unit']??0,repairPolicy:saved.locationItems['earth|refurbishment-bay'],repairInstructions:saved.instructions.filter(i=>i.recipe==='refurbish-starbarge'),supplies:saved.supplyPolicies?.filter(p=>p.kind==='purchase'&&['electronics','native-copper','starbarge'].includes(p.item)),stock:Object.fromEntries(['electronics','native-copper'].map(id=>[id,contents(saved.inventories.earth,id)])),sellerRemaining:Object.fromEntries(['electronics','native-copper','starbarge'].map(id=>[id,runtimeOffers[id].yearly-(saved.offerYear===Math.floor(saved.time/YEAR)?saved.offerUsed[id]??0:0)]))},
  refurbishmentProbes:probes,
  benchmark:{requestedDays:1,advancedDays:(w.time-saved.time)/DAY,remainingSeconds:remaining,wallSeconds:seconds,eventBudget:2000,gameOver:w.gameOver??null,activeRepairCount:w.batches.filter(b=>b.location==='earth'&&b.recipe==='refurbish-starbarge'&&running(b)).reduce((n,b)=>n+b.count,0),note:'Single sequential headless sample; includes startup/JIT effects. A limited event budget is reported, never treated as a completed day.'}};
 writeFileSync(`${dir}/${name}.json`,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
 if(readFileSync(path,'utf8')!==raw)throw new Error('Source fixture changed during probe');
}
