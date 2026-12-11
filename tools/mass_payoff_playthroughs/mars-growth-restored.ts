import {cargoAllowance} from '../../src/games/mass-payoff/runtime/transport';
/** Fresh normal-start, growing industry plus staged linked passenger policies.
 * All strategy changes are ordinary recorded form submissions. No state grants. */
import {mkdirSync,writeFileSync,readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Campaign} from './harness';
import {routePrefills} from '../../src/games/mass-payoff/data/route-prefills';
import {DAY,YEAR,available} from '../../src/games/mass-payoff/runtime/state';
import {serialize,deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {growthObservation,growthIntervals} from './growth-observations';
import {targetAmounts,targetQuantity} from '../../src/games/mass-payoff/runtime/targets';
import {populationSize,residents,assessPopulation} from '../../src/games/mass-payoff/runtime/human-capacity';
import {contents} from '../../src/games/mass-payoff/runtime/materials';
import {robotCount} from '../../src/games/mass-payoff/runtime/pools';
const out=process.argv[2]??'planning/mass-payoff/playthroughs/mars-growth-restored',resume=process.argv.includes('--resume'),guarded=process.argv.includes('--guard'),seedFirst=true;mkdirSync(out,{recursive:true});
const years=Number(process.argv.find(a=>a.startsWith('--years='))?.split('=')[1]??25);
const c=new Campaign(years*365.25);if(resume){c.world=deserialize(readFileSync(`${out}/save.json`,'utf8'));c.trace.push(...JSON.parse(readFileSync(`${out}/commands.json`,'utf8')));}const w=c.world,began=performance.now();
const json=(name:string,data:unknown)=>writeFileSync(`${out}/${name}.json`,JSON.stringify(data,null,2)+'\n');
const stages:{year:number;population:number;wave:number;permanent:boolean;ordered?:boolean;error?:string}[]=resume?JSON.parse(readFileSync(`${out}/stages.json`,'utf8')):[];
const snapshots:ReturnType<typeof growthObservation>[]=resume?JSON.parse(readFileSync(`${out}/five-year.json`,'utf8')):[];
const history:unknown[]=resume?JSON.parse(readFileSync(`${out}/history.json`,'utf8')):[];
const audit=()=>({year:w.time/YEAR,locations:Object.fromEntries(['earth','leo','mars'].map(loc=>{
 const free=available(w,loc);return [loc,{robots:robotCount(w.inventories[loc]),freeRobots:robotCount(free),workingShips:w.inventories[loc].starbarge??0,wornShips:w.inventories[loc]['worn-starbarge']??0,people:populationSize(residents(w,loc)),materials:Object.fromEntries(['food','liquid-water','oxygen-gas','methane','liquid-oxygen','electronics','steel','native-copper','native-sulfur'].map(id=>[id,{owned:contents(w.inventories[loc],id),free:contents(free,id)}])),targets:w.locationPlans?.[loc]?.targets.map(t=>({id:t.id,name:t.name,enabled:t.enabled,mode:t.mode,deficits:Object.entries(targetAmounts(t)).map(([id,q])=>({item:id,target:q,have:targetQuantity(w,loc,id),missing:Math.max(0,q-targetQuantity(w,loc,id))})).filter(r=>r.missing>1e-6).sort((a,b)=>b.missing-a.missing).slice(0,20)})),construction:w.locationPlans?.[loc]?.executor.blockers}];})),routes:w.schedules.map(s=>({id:s.id,name:s.name,enabled:s.enabled,blocker:s.blocker,target:s.target,flights:w.flights.filter(f=>f.scheduleId===s.id).length})),supplies:w.supplyPolicies?.filter(p=>p.blocker&&!['Stock target satisfied','Filling batch underway'].includes(p.blocker)),firstMarsAdmission:assessPopulation(w,'mars',{'person-true-believer':1},false).blockers});
const save=()=>{writeFileSync(`${out}/save.json`,serialize(w));json('commands',c.trace);json('stages',stages);json('five-year',snapshots);json('doubling-times',growthIntervals(snapshots));json('history',history);};
if(!resume){
 const files=readdirSync('src/games/mass-payoff/runtime').filter(n=>n.endsWith('.ts')).sort();const hash=createHash('sha256');for(const file of files)hash.update(file).update(readFileSync(`src/games/mass-payoff/runtime/${file}`));
 json('context',{start:'initialWorld()',years:25,runtimeSourceHash:hash.digest('hex'),seedFirst,guarded,description:'Industry Grow always enabled. First 100-person stage waits until year 20 and 20,000 working robots. Further stages wait for previous arrivals and 20 robots per requested resident. Built-in route capacity guard; no manual departure toggles. Stop further Earth AI target growth at year 17, matching the earlier fast campaign.'});
 c.act({kind:'production-cadence',seconds:DAY});c.act({kind:'construction-policy',location:'earth',preset:'earth-orbital'});c.act({kind:'mars-service',rows:routePrefills[0].rows.map(r=>({...r,priority:seedFirst&&r.item==='robot'&&r.target===1000?116:r.priority})),fleetLimit:32});c.act({kind:'location-industry',location:'mars'});
 snapshots.push(growthObservation(w));save();
}
if(resume&&process.argv.includes('--reconfigure-industry'))c.act({kind:'location-industry',location:'mars',preset:process.argv.includes('--refinery-heavy')?'mars-refining':'mars-industry'});
const agenda=[100,1000,10000,100000,1000000].map(population=>({year:20,population}));
if(resume){const failed=c.trace.at(-1);if(failed?.error&&failed.command.kind==='passenger-service'&&agenda[stages.length]?.year<=w.time/YEAR){const stage=agenda[stages.length];stages.push({year:w.time/YEAR,population:stage.population,wave:failed.command.count,permanent:stage.population>=10000,ordered:false,error:failed.error});}}
try{
 while(w.time<c.maximumSeconds&&!w.gameOver){
  if(process.argv.includes('--refinery-heavy')&&w.time>=5*YEAR&&!c.trace.some(e=>e.command.kind==='location-industry'&&e.command.preset==='mars-refining'))c.act({kind:'location-industry',location:'mars',preset:'mars-refining'});
  if(guarded){const route=w.schedules.find(s=>s.name==='Mars supply · leg 2')!,enabled=cargoAllowance(route.plan,w.time)>=80000;if(route.enabled!==enabled)c.act({kind:'route-enabled',id:route.id,enabled});}
  if(w.time/YEAR>=17&&!c.trace.some(e=>!e.error&&e.command.kind==='construction-amount'&&e.command.location==='earth'&&e.command.item==='ai-satellite'&&e.command.perScale===0))c.act({kind:'construction-amount',location:'earth',item:'ai-satellite',perScale:0});
  const stage=agenda[stages.length];
  if(!process.argv.includes('--industry-only')&&stage&&w.time/YEAR>=stage.year&&robotCount(w.inventories.mars)>=Math.max(20000,stage.population*20)&&(!stages.length||populationSize(residents(w,'mars'))>=stages[stages.length-1].population)){
   const last=stages.reduce((n,s)=>n+(s.ordered===false?0:s.wave),0),permanent=stage.population>=10000;
   let failure:string|undefined;try{
   c.act({kind:'human-target',location:'mars',population:stage.population,permanent});
   if(!stages.length){
    const freight=w.schedules.find(s=>s.name==='Mars supply · leg 1')!;
    c.act({kind:'route',id:freight.id,plan:freight.plan,rules:[...freight.rules.filter(r=>r.item!==freight.plan.craft&&r.item!=='native-sulfur'),{item:'native-sulfur',target:10000,priority:4500}],fleetLimit:freight.fleetLimit,priority:freight.priority,trigger:freight.trigger,interval:freight.interval});
    for(const item of ['electrolyze-water-unit','liquefy-oxygen-unit'])c.act({kind:'auto',location:'earth',item,enabled:false});
   }
   c.act({kind:'passenger-service',count:stage.population-last,days:400});
   }catch(e){failure=String(e);}
   stages.push({year:w.time/YEAR,population:stage.population,wave:stage.population-last,permanent,ordered:!failure,...(failure?{error:failure}:{})});save();
  }
  const nextFive=(Math.floor(w.time/(5*YEAR))+1)*5*YEAR;
  c.wait(Math.min((guarded?15:30)*DAY,c.maximumSeconds-w.time,nextFive-w.time));
  const row={year:w.time/YEAR,robots:robotCount(w.inventories.mars),residents:populationSize(residents(w,'mars')),leoResidents:populationSize(residents(w,'leo')),travellers:w.flights.reduce((n,f)=>n+(f.arrived?0:f.cargo['person-true-believer']??0),0),prepared:stages.at(-1)?.population??0,seconds:(performance.now()-began)/1000};history.push(row);console.log(JSON.stringify(row));
  if(Math.abs(w.time/(5*YEAR)-Math.round(w.time/(5*YEAR)))<1e-9){snapshots.push(growthObservation(w));json(`year-${Math.round(w.time/YEAR)}-audit`,audit());writeFileSync(`${out}/year-${Math.round(w.time/YEAR)}-save.json`,serialize(w));}
  save();
 }
 save();json('final-audit',audit());json('result',{year:w.time/YEAR,wallSeconds:(performance.now()-began)/1000,resumed:resume,planetB:w.endings['planet-b']??null,gameOver:w.gameOver??null,final:growthObservation(w),validation:c.verify(false)});
}catch(e){save();json('failure',{year:w.time/YEAR,error:String(e)});throw e;}
