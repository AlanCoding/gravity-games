/** Real-checkpoint repair comparison. Configuration changes use recorded commands. */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Campaign} from './harness';
import {deserialize,serialize} from '../../src/games/mass-payoff/runtime/persistence';
import {DAY,YEAR,available} from '../../src/games/mass-payoff/runtime/state';
import {robotCount} from '../../src/games/mass-payoff/runtime/pools';
import {functionBudget} from '../../src/games/mass-payoff/runtime/production';
const source='planning/mass-payoff/playthroughs/mars-growing-freight/save.json',saved=readFileSync(source,'utf8'),out=process.argv[2]??'planning/mass-payoff/playthroughs/reduce-performance',days=Number(process.argv[3]??180);mkdirSync(out,{recursive:true});
for(const mode of ['control','reduce']){
 const c=new Campaign(100*365.25);c.world=deserialize(saved);const w=c.world,start=w.time,began=performance.now(),series:any[]=[],seen=new Set<string>();let repairsAdmitted=0;
 if(mode==='reduce')c.act({kind:'reduce-target',location:'earth',name:'Repair worn Starhaulers',composition:{'worn-starbarge':0}});
 const sample=()=>{const repairing=w.batches.filter(b=>b.location==='earth'&&b.recipe==='refurbish-starbarge'&&b.status==='running');for(const b of repairing)if(!seen.has(b.id)){seen.add(b.id);repairsAdmitted+=b.count;}series.push({day:(w.time-start)/DAY,year:w.time/YEAR,worn:w.inventories.earth['worn-starbarge']??0,working:w.inventories.earth.starbarge??0,repairing:repairing.reduce((n,b)=>n+b.count,0),repairsAdmitted,freeRobots:robotCount(available(w,'earth')),powerSpareMW:(functionBudget(w,'earth')['electric-power']??0)/1e6,marsRobots:robotCount(w.inventories.mars)});};sample();
 for(let day=0;day<days;day++){c.wait(DAY);sample();if((day+1)%30===0)console.log(mode,JSON.stringify(series.at(-1)));}
 writeFileSync(`${out}/${mode}-save.json`,serialize(w));writeFileSync(`${out}/${mode}-commands.json`,JSON.stringify(c.trace,null,2));writeFileSync(`${out}/${mode}-series.json`,JSON.stringify(series,null,2));
 const validation={...c.verify(false),initialSha256:createHash('sha256').update(saved).digest('hex'),replay:'checkpoint continuation; full replay not run'};
 writeFileSync(`${out}/${mode}-result.json`,JSON.stringify({source,mode,days,wallSeconds:(performance.now()-began)/1000,final:series.at(-1),validation},null,2));
}
