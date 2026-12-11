/** Bounded two-leg delivery experiment, starting from genuine year-15 inventory. */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Campaign} from './harness';
import {deserialize,serialize} from '../../src/games/mass-payoff/runtime/persistence';
import {DAY,YEAR} from '../../src/games/mass-payoff/runtime/state';
import {residents,populationSize} from '../../src/games/mass-payoff/runtime/human-capacity';
import {contents} from '../../src/games/mass-payoff/runtime/materials';
const out=process.argv[2]??'planning/mass-payoff/playthroughs/mars-passenger-linked';mkdirSync(out,{recursive:true});
const source=process.argv[3]??'planning/mass-payoff/playthroughs/mars-logistics-lab/industry-before-passengers.save.json',raw=readFileSync(source,'utf8'),c=new Campaign(19*365.25);c.world=deserialize(raw);const w=c.world,began=performance.now(),events:unknown[]=[];
const json=(name:string,value:unknown)=>writeFileSync(`${out}/${name}.json`,JSON.stringify(value,null,2)+'\n');
json('context',{source,sha256:createHash('sha256').update(raw).digest('hex'),startYear:w.time/YEAR,deadlineYear:19,description:'Linked-policy diagnostic continuation. Real inventory, paid supplies, no grants. Growth and competing auto jobs disabled using ordinary controls; existing work finishes.'});
if(!process.argv[3]){
c.act({kind:'construction-enabled',location:'earth',enabled:false});
for(const location of ['earth','mars'])c.act({kind:'auto',location,item:'factory',enabled:false});
for(const t of w.locationPlans!.mars.targets.filter(t=>t.mode.kind==='Grow'))c.act({kind:'target-enabled',location:'mars',id:t.id,enabled:false});
c.act({kind:'auto',location:'mars',item:'refinery',enabled:false});
for(const s of w.schedules.filter(s=>s.name==='Orbital industry'))c.act({kind:'route-enabled',id:s.id,enabled:false});
const freight=w.schedules.find(s=>s.name==='Mars supply · leg 1')!;
c.act({kind:'route',id:freight.id,plan:freight.plan,rules:freight.rules.filter(r=>r.item!==freight.plan.craft),fleetLimit:freight.fleetLimit,priority:freight.priority,trigger:freight.trigger,interval:freight.interval});
for(const item of ['electrolyze-water-unit','liquefy-oxygen-unit'])c.act({kind:'auto',location:'earth',item,enabled:false});
c.act({kind:'human-target',location:'mars',population:100});
c.act({kind:'passenger-service',count:100,days:400});
}else{c.trace.push(...JSON.parse(readFileSync(source.replace('save.json','commands.json'),'utf8')));}
if(process.argv[4]==='prepare')c.act({kind:'human-target',location:'mars',population:100});
c.act({kind:'auto',location:'mars',item:'factory',enabled:true,recipes:['make-medical-supplies','make-textiles']});
c.act({kind:'auto',location:'mars',item:'refinery',enabled:true,recipes:['refine-troilite']});
const feeder=w.schedules.find(s=>s.name==='Mars supply · leg 1')!;
c.act({kind:'route',id:feeder.id,plan:feeder.plan,rules:[...feeder.rules.filter(r=>r.item!=='native-sulfur'),{item:'native-sulfur',target:100,priority:4500}],fleetLimit:feeder.fleetLimit,priority:feeder.priority,trigger:feeder.trigger,interval:feeder.interval});
let arrivedAt:number|undefined,lastPeople='',checks=0;
try{
 while(w.time<c.maximumSeconds&&!w.gameOver){
  c.wait(Math.min(7*DAY,c.maximumSeconds-w.time));
  const people=JSON.stringify({leo:residents(w,'leo'),mars:residents(w,'mars'),flights:w.flights.filter(f=>f.cargo['person-true-believer']).map(f=>({route:f.scheduleId,count:f.cargo['person-true-believer'],arrival:f.arrival/YEAR}))});
  if(people!==lastPeople){events.push({year:w.time/YEAR,people:JSON.parse(people)});lastPeople=people;}
  if(populationSize(residents(w,'mars'))===100&&arrivedAt===undefined)arrivedAt=w.time;
  if(++checks%4===0||arrivedAt!==undefined){console.log(JSON.stringify({year:w.time/YEAR,leo:populationSize(residents(w,'leo')),mars:populationSize(residents(w,'mars')),wallSeconds:(performance.now()-began)/1000}));writeFileSync(`${out}/save.json`,serialize(w));json('commands',c.trace);json('events',events);}
  if(arrivedAt!==undefined&&w.time-arrivedAt>=30*DAY)break;
 }
 writeFileSync(`${out}/save.json`,serialize(w));json('commands',c.trace);json('events',events);
 json('result',{year:w.time/YEAR,arrivedYear:arrivedAt===undefined?null:arrivedAt/YEAR,wallSeconds:(performance.now()-began)/1000,gameOver:w.gameOver??null,success:populationSize(residents(w,'mars'))===100&&!w.gameOver,residents:{leo:residents(w,'leo'),mars:residents(w,'mars')},routes:w.schedules.map(s=>({id:s.id,name:s.name,target:s.target,blocker:s.blocker})),supportStocks:Object.fromEntries(['leo','mars'].map(loc=>[loc,Object.fromEntries(['food','liquid-water','oxygen-gas'].map(id=>[id,contents(w.inventories[loc],id)]))])),validation:c.verify(false)});
}catch(e){json('failure',{year:w.time/YEAR,error:String(e)});writeFileSync(`${out}/failure-save.json`,serialize(w));json('commands',c.trace);throw e;}
