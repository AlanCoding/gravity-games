import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {Campaign} from './harness';
import {routePrefills} from '../../src/games/mass-payoff/data/route-prefills';
import {DAY,YEAR} from '../../src/games/mass-payoff/runtime/state';
import {serialize,deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {growthObservation,growthIntervals} from './growth-observations';
import {targetSupport} from '../../src/games/mass-payoff/runtime/targets';
import {passengerProvisionFreight} from '../../src/games/mass-payoff/runtime/passenger-service';
import {populationSize,residents} from '../../src/games/mass-payoff/runtime/human-capacity';
const years=Number(process.argv[2]??25),out=process.argv[3]??'planning/mass-payoff/playthroughs/mars-targets';mkdirSync(out,{recursive:true});
const resume=process.argv.includes('--resume'),c=new Campaign(years*365.25);if(resume){c.world=deserialize(readFileSync(`${out}/save.json`,'utf8'));c.trace.push(...JSON.parse(readFileSync(`${out}/commands.json`,'utf8')));}const w=c.world,began=Date.now();const snapshots:ReturnType<typeof growthObservation>[]=resume?JSON.parse(readFileSync(`${out}/five-year.json`,'utf8')):[],returns=new Set<string>();let prepared=false,sent=false,expanded=false,stoppedAI=false,requestedPopulation=0,orderedPopulation=0;
const json=(name:string,value:unknown)=>writeFileSync(`${out}/${name}.json`,JSON.stringify(value,null,2)+'\n');
const save=()=>{const s=serialize(w);deserialize(s);writeFileSync(`${out}/save.json`,s);json('commands',c.trace);};
if(!resume){c.act({kind:'production-cadence',seconds:DAY});c.act({kind:'construction-policy',location:'earth',preset:'earth-orbital'});c.act({kind:'mars-service',rows:routePrefills[0].rows.map(r=>({...r})),fleetLimit:32});c.act({kind:'location-industry',location:'mars'});}
if(resume){prepared=!!targetSupport(w,'mars');requestedPopulation=targetSupport(w,'mars')?.support?.population??0;orderedPopulation=c.trace.reduce((n,e)=>n+(e.command.kind==='passenger-service'?e.command.count:0),0);sent=orderedPopulation>0;expanded=requestedPopulation>100;stoppedAI=c.trace.some(e=>e.command.kind==='construction-amount'&&e.command.item==='ai-satellite'&&e.command.perScale===0);}
try{
 // Explicit recorded refresh of checkpoints made before circulating-feed targets.
 if(resume)for(const location of ['mars','leo']){const t=targetSupport(w,location);if(t&&!t.composition['native-sulfur'])c.act({kind:'human-target',location,population:t.support!.population,permanent:t.support!.permanent});}
 while(w.time<c.maximumSeconds&&!w.gameOver){
  const year=w.time/YEAR,robots=w.inventories.mars.robot??0;
  // Strategy decisions are ordinary submitted commands. No hidden inventory or target edits.
  if(!prepared&&year>=15&&robots>=5000){c.act({kind:'human-target',location:'mars',population:100});prepared=true;requestedPopulation=100;}
  // Configure transport with the stage; each departure checks actual capacity.
  // Do not delay orbital construction until every Mars reserve is simultaneously full.
  if(prepared&&orderedPopulation<requestedPopulation){c.act({kind:'passenger-service',count:requestedPopulation-orderedPopulation,days:300});sent=true;orderedPopulation=requestedPopulation;}
  if(sent&&!c.trace.some(e=>e.command.kind==='auto'&&e.command.location==='earth'&&e.command.item==='electrolyze-water-unit'&&!e.command.enabled))c.act({kind:'auto',location:'earth',item:'electrolyze-water-unit',enabled:false});
  // Freight already buys/fills LOX directly. Do not liquefy the separate
  // breathing-oxygen stock before an Earth departure can load it.
  if(sent&&!c.trace.some(e=>e.command.kind==='auto'&&e.command.location==='earth'&&e.command.item==='liquefy-oxygen-unit'&&!e.command.enabled))c.act({kind:'auto',location:'earth',item:'liquefy-oxygen-unit',enabled:false});
  if(sent){const freight=passengerProvisionFreight(w,requestedPopulation,300);if(freight&&JSON.stringify(freight.rules)!==JSON.stringify(freight.schedule.rules)){const s=freight.schedule;c.act({kind:'route',id:s.id,plan:s.plan,rules:freight.rules,fleetLimit:s.fleetLimit,priority:s.priority,trigger:s.trigger,interval:s.interval});}}
  if(prepared&&requestedPopulation<1000000&&populationSize(residents(w,'mars'))>=requestedPopulation&&robots>=requestedPopulation*20){requestedPopulation=Math.min(1000000,requestedPopulation*10);c.act({kind:'human-target',location:'mars',population:requestedPopulation,permanent:requestedPopulation>=10000});expanded=true;}
  if(!stoppedAI&&year>=17){c.act({kind:'construction-amount',location:'earth',item:'ai-satellite',perScale:0});stoppedAI=true;}
  c.wait(Math.min(30*DAY,c.maximumSeconds-w.time,(Math.floor(w.time/(5*YEAR))+1)*5*YEAR-w.time));
  for(const f of w.flights)if(f.plan.origin==='mars'&&f.plan.destination==='leo')returns.add(f.id);
  if(Math.abs(w.time/(5*YEAR)-Math.round(w.time/(5*YEAR)))<1e-9){snapshots.push(growthObservation(w));json('five-year',snapshots);json('doubling-times',growthIntervals(snapshots));writeFileSync(`${out}/year-${Math.round(w.time/YEAR)}-save.json`,serialize(w));}
  console.log(JSON.stringify({year:w.time/YEAR,robots:w.inventories.mars.robot??0,residents:residents(w,'mars'),prepared,sent,elapsedSeconds:(Date.now()-began)/1000}));
  save(); // Checkpoint each observation; resuming never grants or rewrites stock.
 }
 save();json('result',{year:w.time/YEAR,wallMs:Date.now()-began,resumed:resume,prepared,sent,expanded,completed:!!w.endings['planet-b'],gameOver:w.gameOver,final:growthObservation(w),routes:w.schedules.map(s=>({name:s.name,blocker:s.blocker,target:s.target})),validation:c.verify(false),observedReturnDepartures:returns.size});
}catch(e){writeFileSync(`${out}/failure-save.json`,serialize(w));json('commands',c.trace);json('failure',{year:w.time/YEAR,error:String(e)});throw e;}
