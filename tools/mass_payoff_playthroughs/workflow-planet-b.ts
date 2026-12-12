import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {Campaign} from './harness';
import {serialize,deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {DAY,YEAR} from '../../src/games/mass-payoff/runtime/state';
import {allTargets} from '../../src/games/mass-payoff/runtime/target-reservations';
import {targetAmounts,targetQuantity} from '../../src/games/mass-payoff/runtime/targets';
import {growthObservation,growthIntervals} from './growth-observations';
const out=process.argv[2]??'planning/mass-payoff/playthroughs/workflow-planet-b',years=Number(process.argv[3]??50);mkdirSync(out,{recursive:true});
const c=new Campaign(years*365.25),began=performance.now(),resume=process.argv.includes('--resume');
const previousSeconds=resume?JSON.parse(readFileSync(`${out}/status.json`,'utf8')).wallSeconds:0;
if(resume){c.world=deserialize(readFileSync(`${out}/save.json`,'utf8'));c.trace.push(...JSON.parse(readFileSync(`${out}/commands.json`,'utf8')));}else c.act({kind:'planet-b-workflow'});
if(process.argv.includes('--earth-logistics'))c.act({kind:'earth-logistics'});
if(process.argv.includes('--orbital-gas-supply'))c.act({kind:'orbital-gas-supply'});
if(process.argv.includes('--earth-robots'))c.act({kind:'supply',order:{kind:'purchase',item:'robot',target:10000,cashFloor:1e8}});
if(process.argv.includes('--later-settlement'))c.act({kind:'later-settlement'});
if(process.argv.includes('--import-led'))c.act({kind:'import-led-freight'});
const w=c.world,samples:ReturnType<typeof growthObservation>[]=resume?JSON.parse(readFileSync(`${out}/growth.json`,'utf8')):[],events:any[]=resume?JSON.parse(readFileSync(`${out}/events.json`,'utf8')):[],seen=new Set<string>(events.map(e=>e.target+e.phase+e.year));
const json=(name:string,value:unknown)=>writeFileSync(`${out}/${name}.json`,JSON.stringify(value,null,2));
const audit=()=>allTargets(w).map(({target:t,location,schedule})=>({id:t.id,name:t.name,location,destination:schedule?.plan.destination,mode:t.mode,enabled:t.enabled,workflow:t.workflow,condition:t.condition,progress:t.progress,blocker:schedule?.blocker,deficits:t.enabled?Object.entries(targetAmounts(t)).map(([id,q])=>({item:id,missing:Math.max(0,q-targetQuantity(w,schedule?.plan.destination??location,id))})).filter(d=>d.missing>1e-6).sort((a,b)=>b.missing-a.missing).slice(0,12):[]}));
if(!resume)json('configured-workflow',allTargets(w));
const save=()=>{writeFileSync(`${out}/save.json`,serialize(w));json('commands',c.trace);json('growth',samples);json('doubling-times',growthIntervals(samples));json('workflow',audit());json('events',events);json('status',{year:w.time/YEAR,wallSeconds:previousSeconds+(performance.now()-began)/1000,endings:w.endings,gameOver:w.gameOver});};
if(!resume)samples.push(growthObservation(w));save();
let lastYear=Math.floor(w.time/YEAR);
while(w.time<years*YEAR&&!w.gameOver&&w.endings['planet-b']===undefined){
 c.wait(Math.min(30*DAY,years*YEAR-w.time));
 for(const {target:t} of allTargets(w))for(const [phase,time] of [['activated',t.workflow?.activatedAt],['completed',t.progress.completedAt]] as const)if(time!==undefined&&!seen.has(t.id+phase+time/YEAR)){seen.add(t.id+phase+time/YEAR);events.push({target:t.id,name:t.name,phase,year:time/YEAR});}
 save(); // Recoverable monthly checkpoints; observation graphs remain annual.
 if(Math.floor(w.time/YEAR)>lastYear||w.time>=years*YEAR){lastYear=Math.floor(w.time/YEAR);const o=growthObservation(w);samples.push(o);save();console.log(JSON.stringify({year:w.time/YEAR,wallSeconds:previousSeconds+(performance.now()-began)/1000,observation:o,workflow:audit().filter(t=>t.progress.completedAt!==undefined).map(t=>t.name)}));}
}
save();json('result',{years:w.time/YEAR,wallSeconds:previousSeconds+(performance.now()-began)/1000,endings:w.endings,gameOver:w.gameOver,validation:{...c.verify(false),replay:'not run; see command trace and campaign report for lineage'}});
