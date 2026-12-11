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
if(resume){c.world=deserialize(readFileSync(`${out}/save.json`,'utf8'));c.trace.push(...JSON.parse(readFileSync(`${out}/commands.json`,'utf8')));}else c.act({kind:'planet-b-workflow',fabExpansion:true});
if(process.argv.includes('--fab-ladder'))c.act({kind:'fab-expansion-workflow',scope:'complete'});
if(process.argv.includes('--complete-fab-bills'))c.act({kind:'fab-input-reservations'});
const w=c.world,samples:ReturnType<typeof growthObservation>[]=resume?JSON.parse(readFileSync(`${out}/growth.json`,'utf8')):[],events:any[]=resume?JSON.parse(readFileSync(`${out}/events.json`,'utf8')):[],seen=new Set<string>(events.map(e=>e.target+e.phase));
const json=(name:string,value:unknown)=>writeFileSync(`${out}/${name}.json`,JSON.stringify(value,null,2));
const audit=()=>allTargets(w).map(({target:t,location,schedule})=>({id:t.id,name:t.name,location,destination:schedule?.plan.destination,mode:t.mode,enabled:t.enabled,workflow:t.workflow,condition:t.condition,progress:t.progress,blocker:schedule?.blocker,deficits:t.enabled?Object.entries(targetAmounts(t)).map(([id,q])=>({item:id,missing:Math.max(0,q-targetQuantity(w,schedule?.plan.destination??location,id))})).filter(d=>d.missing>1e-6).sort((a,b)=>b.missing-a.missing).slice(0,12):[]}));
if(!resume)json('configured-workflow',allTargets(w));
const save=()=>{writeFileSync(`${out}/save.json`,serialize(w));json('commands',c.trace);json('growth',samples);json('doubling-times',growthIntervals(samples));json('workflow',audit());json('events',events);json('status',{year:w.time/YEAR,wallSeconds:previousSeconds+(performance.now()-began)/1000,endings:w.endings,gameOver:w.gameOver});};
if(!resume)samples.push(growthObservation(w));save();
let lastYear=Math.floor(w.time/YEAR);
while(w.time<years*YEAR&&!w.gameOver){
 c.wait(Math.min(30*DAY,years*YEAR-w.time));
 for(const {target:t} of allTargets(w))for(const [phase,time] of [['activated',t.workflow?.activatedAt],['completed',t.progress.completedAt]] as const)if(time!==undefined&&!seen.has(t.id+phase)){seen.add(t.id+phase);events.push({target:t.id,name:t.name,phase,year:time/YEAR});}
 if(Math.floor(w.time/YEAR)>lastYear||w.time>=years*YEAR){lastYear=Math.floor(w.time/YEAR);const o=growthObservation(w);samples.push(o);save();console.log(JSON.stringify({year:w.time/YEAR,wallSeconds:previousSeconds+(performance.now()-began)/1000,observation:o,workflow:audit().filter(t=>t.progress.completedAt!==undefined).map(t=>t.name)}));}
}
save();json('result',{years:w.time/YEAR,wallSeconds:previousSeconds+(performance.now()-began)/1000,endings:w.endings,gameOver:w.gameOver,validation:{...c.verify(false),replay:'not run; normal-start lineage with recorded configuration edits and documented engine fixes'}});
