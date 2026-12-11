/** Controlled five-year strategy comparison. Ordinary route toggles are counted;
 * this is a diagnostic for a missing automatic policy, not a free controller. */
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {Campaign} from './harness';
import {routePrefills} from '../../src/games/mass-payoff/data/route-prefills';
import {cargoAllowance} from '../../src/games/mass-payoff/runtime/transport';
import {DAY,YEAR} from '../../src/games/mass-payoff/runtime/state';
import {serialize} from '../../src/games/mass-payoff/runtime/persistence';
import {ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
import {growthObservation} from './growth-observations';
const seedFirst=process.argv.includes('--seed-first'),out=seedFirst?'planning/mass-payoff/playthroughs/mars-linked-seed-probe':'planning/mass-payoff/playthroughs/mars-linked-departure-probe';mkdirSync(out,{recursive:true});const c=new Campaign(5*365.25),w=c.world,started=performance.now(),flights=new Map<string,unknown>();
c.act({kind:'production-cadence',seconds:DAY});c.act({kind:'construction-policy',location:'earth',preset:'earth-orbital'});c.act({kind:'mars-service',rows:routePrefills[0].rows.map(r=>({...r,priority:seedFirst&&r.item==='robot'&&r.target===1000?116:r.priority})),fleetLimit:32});c.act({kind:'location-industry',location:'mars'});
while(w.time<c.maximumSeconds&&!w.gameOver){const s=w.schedules.find(s=>s.name==='Mars supply · leg 2')!,enabled=cargoAllowance(s.plan,w.time)>=80000;if(s.enabled!==enabled)c.act({kind:'route-enabled',id:s.id,enabled});c.wait(Math.min(15*DAY,c.maximumSeconds-w.time));for(const f of w.flights)if(f.plan.origin==='leo'&&f.plan.destination==='mars')flights.set(f.id,{departureYear:f.departure/YEAR,phaseDays:f.departure/DAY%780,payloadKg:ledgerMass(f.plan.cargo),propellantKg:ledgerMass(f.propellant),cargo:f.plan.cargo});}
writeFileSync(`${out}/save.json`,serialize(w));writeFileSync(`${out}/commands.json`,JSON.stringify(c.trace,null,2)+'\n');writeFileSync(`${out}/result.json`,JSON.stringify({seedFirst,purpose:'Allow ordinary freight only when nominal available payload is at least 80 tonnes; manual configuration toggles counted, no game-rule changes.',year:w.time/YEAR,wallSeconds:(performance.now()-started)/1000,baseline:JSON.parse(readFileSync('planning/mass-payoff/playthroughs/mars-linked-normal/five-year.json','utf8')).find((r:{year:number})=>r.year===5),guarded:growthObservation(w),flights:[...flights.values()],validation:c.verify(false)},null,2)+'\n');console.log(JSON.stringify({year:w.time/YEAR,robots:w.inventories.mars.robot,seconds:(performance.now()-started)/1000}));
