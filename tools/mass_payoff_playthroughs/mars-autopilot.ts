/** Five ordinary UI policy submissions, then observation only. */
import {mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {Campaign,RunLimit} from './harness';
import {routePrefills} from '../../src/games/mass-payoff/data/route-prefills';
import {DAY,YEAR} from '../../src/games/mass-payoff/runtime/state';
import {serialize,deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {residents} from '../../src/games/mass-payoff/runtime/human-capacity';
import {robotCount} from '../../src/games/mass-payoff/runtime/pools';
const years=Number(process.argv[2]??25),out=process.argv[3]??'planning/mass-payoff/playthroughs/mars-autopilot';mkdirSync(out,{recursive:true});for(const name of ['failure','result'])rmSync(`${out}/${name}.json`,{force:true});
const began=Date.now(),resume=process.argv.includes('--resume');const c=new Campaign(years*365.25);if(resume){c.world=deserialize(readFileSync(`${out}/save.json`,'utf8'));c.trace.push(...JSON.parse(readFileSync(`${out}/commands.json`,'utf8')));}const w=c.world;const progress:unknown[]=resume?JSON.parse(readFileSync(`${out}/progress.json`,'utf8')):[];
const json=(file:string,v:unknown)=>writeFileSync(`${out}/${file}.json`,JSON.stringify(v,null,2)+'\n');
if(!resume){c.act({kind:'production-cadence',seconds:DAY});c.act({kind:'construction-policy',location:'earth',preset:'earth-orbital'});
c.act({kind:'mars-service',rows:routePrefills[0].rows.map(r=>({...r})),fleetLimit:32});
c.act({kind:'construction-policy',location:'mars',preset:'mars-industry'});
c.act({kind:'settlement-policy',location:'mars',target:1000000});}
function snapshot(){const row={year:w.time/YEAR,cash:w.cash,robots:robotCount(w.inventories.mars),factories:w.inventories.mars.factory??0,refineries:w.inventories.mars.refinery??0,residents:residents(w,'mars'),fabs:w.inventories.mars['chip-fab']??0,solar:w.inventories.mars['online-solar-array']??0,radiators:w.inventories.mars['online-radiator']??0,policies:Object.fromEntries(Object.entries(w.locationItems).filter(([,s])=>s.construction).map(([k,s])=>[k,s.construction])),routes:w.schedules.map(s=>({name:s.name,blocker:s.blocker}))};progress.push(structuredClone(row));json('progress',progress);json('commands',c.trace);writeFileSync(`${out}/save.json`,serialize(w));console.log(JSON.stringify(row));}
try{while(w.time<c.maximumSeconds&&!w.gameOver){c.wait(Math.min(30*DAY,c.maximumSeconds-w.time));console.error(`day ${w.time/DAY}; robots ${robotCount(w.inventories.mars)}; elapsed ${Math.round((Date.now()-began)/1000)}s`);if(Math.floor(w.time/YEAR)>Math.floor((w.time-30*DAY)/YEAR)||w.time===c.maximumSeconds)snapshot();}}catch(e){if(!(e instanceof RunLimit)){snapshot();json('failure',{year:w.time/YEAR,message:(e as Error).message});throw e;}}
snapshot();const validation=c.verify(false);if(validation.actions.attempted>=10)throw new Error('Autopilot exceeded the fewer-than-ten action budget');json('result',{years:w.time/YEAR,wallMs:Date.now()-began,resumed:resume,completed:!!w.endings['planet-b'],residents:residents(w,'mars'),endings:w.endings,gameOver:w.gameOver,robots:robotCount(w.inventories.mars),mars:w.inventories.mars,validation});
