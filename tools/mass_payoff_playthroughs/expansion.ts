import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Campaign} from './harness';
import {serialize,deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {YEAR,DAY} from '../../src/games/mass-payoff/runtime/state';
const goal=(process.argv[2]??'islands') as 'islands'|'heliocentric-42'|'mercury',years=Number(process.argv[3]??5),resume=process.argv[4],out=process.argv[5]??`planning/mass-payoff/playthroughs/expansion-${goal}`;
mkdirSync(out,{recursive:true});const c=new Campaign(years*365.25),start=performance.now();
if(resume){const checkpoint=JSON.parse(readFileSync(`${resume}/save.json`,'utf8'));for(const id of ['heliocentric-compute','mercury-orbit'])checkpoint.inventories[id]??={};c.world=deserialize(JSON.stringify(checkpoint));c.trace.push(...JSON.parse(readFileSync(`${resume}/commands.json`,'utf8')));}
const from=c.world.time/YEAR;c.act({kind:'expansion-workflow',goal});
const json=(file:string,data:unknown)=>writeFileSync(`${out}/${file}.json`,JSON.stringify(data,null,2));
json('configuration',{from,resume,targets:c.world.locationPlans,routes:c.world.schedules,supplies:c.world.supplyPolicies});
const samples:unknown[]=[];
while(c.world.time<years*YEAR&&!c.world.gameOver){c.wait(Math.min(90*DAY,years*YEAR-c.world.time));const w=c.world;const sample={year:w.time/YEAR,locations:Object.fromEntries(['moon-equator','llo','heliocentric-compute','mercury','mercury-orbit'].map(loc=>[loc,Object.fromEntries(Object.entries(w.inventories[loc]).filter(([id])=>!['anorthite','olivine','pyroxene','native-iron','native-nickel'].includes(id)))])),routes:w.schedules.map(s=>({name:s.name,blocker:s.blocker})),questionWork:w.questionWork};samples.push(sample);json('samples',samples);json('commands',c.trace);writeFileSync(`${out}/save.json`,serialize(w));console.log(JSON.stringify({goal,year:w.time/YEAR,robots:w.inventories['moon-equator'].robot,questionWork:w.questionWork}));}
json('result',{goal,from,year:c.world.time/YEAR,wallSeconds:(performance.now()-start)/1000,validation:c.verify(false),endings:c.world.endings});
