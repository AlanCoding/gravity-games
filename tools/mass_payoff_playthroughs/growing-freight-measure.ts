/** Paired checkpoint experiment; sampling/profiling does not change simulation. */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Session} from 'node:inspector';
import {createHash} from 'node:crypto';
import {Campaign} from './harness';
import {deserialize,serialize} from '../../src/games/mass-payoff/runtime/persistence';
import {DAY,YEAR,available} from '../../src/games/mass-payoff/runtime/state';
import {contents} from '../../src/games/mass-payoff/runtime/materials';
import {robotCount} from '../../src/games/mass-payoff/runtime/pools';
import {functionBudget} from '../../src/games/mass-payoff/runtime/production';
const out=process.argv[2],years=Number(process.argv[3]??3),changed=!process.argv.includes('--baseline');mkdirSync(out,{recursive:true});
const c=new Campaign(20*365.25);c.world=deserialize(readFileSync('planning/mass-payoff/playthroughs/mars-direct-targets-normal/year-10-save.json','utf8'));
const sourceSha256=createHash('sha256').update(serialize(c.world)).digest('hex');
const start=c.world.time,initialRobots=robotCount(c.world.inventories.mars),rows:any[]=[];
if(changed)c.act({kind:'growing-freight'});
const profiler=new Session();profiler.connect();const post=(method:string)=>new Promise<any>((resolve,reject)=>profiler.post(method as any,(e,r)=>e?reject(e):resolve(r)));await post('Profiler.enable');await post('Profiler.start');
let simulationSeconds=0,samplingSeconds=0;const began=performance.now();
function sample(){const w=c.world,b=functionBudget(w,'mars'),s=w.inventories.mars;rows.push({year:w.time/YEAR,robots:robotCount(s),freeRobots:robotCount(available(w,'mars')),factories:s.factory??0,refineries:s.refinery??0,fabs:s['chip-fab']??0,powerSpareMW:(b['electric-power']??0)/1e6,coolingSpareMW:(b['heat-rejection']??0)/1e6,solarKg:s['online-solar-array']??0,radiatorKg:s['online-radiator']??0,stock:Object.fromEntries(['electronics','native-copper','aluminum-metal','polymer','steel','methane','liquid-oxygen'].map(id=>[id,contents(s,id)])),earthShips:w.inventories.earth.starbarge??0,leoShips:w.inventories.leo.starbarge??0,marsShips:s.starbarge??0,earthFactories:w.inventories.earth.factory??0,cash:w.cash,activeBatches:w.batches.filter(b=>b.status==='running').length,batches:w.batches.length,flights:w.flights.length,wearCohorts:w.wear.length,inventoryEntries:Object.values(w.inventories).reduce((n,s)=>n+Object.keys(s).length,0),blockers:w.schedules.filter(s=>s.enabled).map(s=>({name:s.name,blocker:s.blocker}))});}
sample();
while(c.world.time<start+years*YEAR&&!c.world.gameOver){const t=performance.now();c.wait(Math.min(30*DAY,start+years*YEAR-c.world.time));simulationSeconds+=(performance.now()-t)/1000;const q=performance.now();sample();samplingSeconds+=(performance.now()-q)/1000;writeFileSync(`${out}/series.json`,JSON.stringify(rows,null,2));console.log(JSON.stringify({year:c.world.time/YEAR,robots:rows.at(-1).robots,seconds:(performance.now()-began)/1000,flights:c.world.flights.length}));}
const {profile}=await post('Profiler.stop');profiler.disconnect();writeFileSync(`${out}/cpu-profile.json`,JSON.stringify(profile));
writeFileSync(`${out}/save.json`,serialize(c.world));writeFileSync(`${out}/commands.json`,JSON.stringify(c.trace,null,2));
const last=rows.at(-1),elapsed=(c.world.time-start)/YEAR;writeFileSync(`${out}/result.json`,JSON.stringify({changed,initialYear:start/YEAR,finalYear:last.year,initialRobots,finalRobots:last.robots,doublingYears:last.robots>initialRobots?elapsed*Math.log(2)/Math.log(last.robots/initialRobots):null,wallSeconds:(performance.now()-began)/1000,simulationSeconds,samplingSeconds,sourceCheckpoint:'mars-direct-targets-normal/year-10-save.json',sourceSha256,configurationActions:c.trace.filter(e=>e.command.kind!=='advance').length,validation:{...c.verify(false),initialSha256:sourceSha256,replay:'not run; checkpoint continuation'}},null,2));
