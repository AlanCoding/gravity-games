import {growthObservation,growthIntervals} from './growth-observations';
/** Five ordinary UI policy submissions, then observation only. */
import {mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {Campaign,RunLimit} from './harness';
import {routePrefills} from '../../src/games/mass-payoff/data/route-prefills';
import {DAY,YEAR} from '../../src/games/mass-payoff/runtime/state';
import {serialize,deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {residents} from '../../src/games/mass-payoff/runtime/human-capacity';
import {contents} from '../../src/games/mass-payoff/runtime/materials';
import {robotCount} from '../../src/games/mass-payoff/runtime/pools';
const years=Number(process.argv[2]??25),out=process.argv[3]??'planning/mass-payoff/playthroughs/mars-refueling';mkdirSync(out,{recursive:true});for(const name of ['failure','result'])rmSync(`${out}/${name}.json`,{force:true});
const began=Date.now(),resume=process.argv.includes('--resume');const c=new Campaign(years*365.25);if(resume){c.world=deserialize(readFileSync(`${out}/save.json`,'utf8'));c.trace.push(...JSON.parse(readFileSync(`${out}/commands.json`,'utf8')));}const w=c.world;const progress:unknown[]=resume?JSON.parse(readFileSync(`${out}/progress.json`,'utf8')):[];
const fiveYear:ReturnType<typeof growthObservation>[]=resume?JSON.parse(readFileSync(`${out}/five-year.json`,'utf8')):[];
const returns:any[]=resume?JSON.parse(readFileSync(`${out}/returns.json`,'utf8')):[];
function observeReturns(){for(const f of w.flights)if(f.plan.origin==='mars'&&f.plan.destination==='leo'&&!returns.some(r=>r.id===f.id))returns.push({id:f.id,departureYear:f.departure/YEAR,finish:f.finish,propellant:{...f.propellant},cargo:{...f.cargo}});for(const r of returns)if(w.time>=r.finish&&!w.flights.some(f=>f.id===r.id)){r.arrivalYear=r.finish/YEAR;delete r.arrivalObservedYear};json('returns',returns);}
const json=(file:string,v:unknown)=>writeFileSync(`${out}/${file}.json`,JSON.stringify(v,null,2)+'\n');
if(!resume){c.act({kind:'production-cadence',seconds:DAY});c.act({kind:'construction-policy',location:'earth',preset:'earth-orbital'});
c.act({kind:'mars-service',rows:routePrefills[0].rows.map(r=>({...r})),fleetLimit:32});
c.act({kind:'construction-policy',location:'mars',preset:'mars-industry'});
c.act({kind:'settlement-policy',location:'mars',target:1000000});}
if(resume&&process.argv.includes('--stop-ai-growth'))c.act({kind:'construction-amount',location:'earth',item:'ai-satellite',perScale:0});
if(resume&&process.argv.includes('--refresh-mars')){c.act({kind:'construction-policy',location:'mars',preset:'mars-industry'});c.act({kind:'settlement-policy',location:'mars',target:1000000});}
function snapshot(){const saved=serialize(w);try{deserialize(saved);}catch(e){writeFileSync(`${out}/failure-save.json`,saved);json('failure-commands',c.trace);throw e;}const row={methaneKg:contents(w.inventories.mars,'methane'),loxKg:contents(w.inventories.mars,'liquid-oxygen'),phosphorusKg:w.inventories.mars['red-phosphorus']??0,returnsDeparted:returns.length,returnsArrived:returns.filter(r=>r.arrivalYear).length,year:w.time/YEAR,cash:w.cash,robots:robotCount(w.inventories.mars),factories:w.inventories.mars.factory??0,refineries:w.inventories.mars.refinery??0,residents:residents(w,'mars'),fabs:w.inventories.mars['chip-fab']??0,solar:w.inventories.mars['online-solar-array']??0,radiators:w.inventories.mars['online-radiator']??0,policies:Object.fromEntries(Object.entries(w.locationItems).filter(([,s])=>s.construction).map(([k,s])=>[k,s.construction])),routes:w.schedules.map(s=>({name:s.name,blocker:s.blocker}))};progress.push(structuredClone(row));json('progress',progress);json('commands',c.trace);writeFileSync(`${out}/save.json`,serialize(w));console.log(JSON.stringify(row));}
try{while(w.time<c.maximumSeconds&&!w.gameOver){c.wait(Math.min(30*DAY,c.maximumSeconds-w.time,(Math.floor(w.time/(5*YEAR))+1)*5*YEAR-w.time));observeReturns();if(Math.abs(w.time/(5*YEAR)-Math.round(w.time/(5*YEAR)))<1e-9){fiveYear.push(growthObservation(w));json('five-year',fiveYear);json('doubling-times',growthIntervals(fiveYear));writeFileSync(`${out}/year-${Math.round(w.time/YEAR)}-save.json`,serialize(w));}console.error(`day ${w.time/DAY}; robots ${robotCount(w.inventories.mars)}; elapsed ${Math.round((Date.now()-began)/1000)}s`);if(Math.floor(w.time/YEAR)>Math.floor((w.time-30*DAY)/YEAR)||w.time===c.maximumSeconds)snapshot();}}catch(e){if(!(e instanceof RunLimit)){json('failure',{year:w.time/YEAR,message:(e as Error).message});try{snapshot();}catch{}throw e;}}
observeReturns();snapshot();const validation=c.verify(false);json('result',{years:w.time/YEAR,wallMs:Date.now()-began,resumed:resume,returnsDeparted:returns.length,returnsArrived:returns.filter(r=>r.arrivalYear).length,completed:!!w.endings['planet-b'],residents:residents(w,'mars'),endings:w.endings,gameOver:w.gameOver,robots:robotCount(w.inventories.mars),mars:w.inventories.mars,validation});
