/** Read-only post-run evidence: support mass, sampled utilization and doublings. */
import '../../src/games/mass-payoff/runtime/register';
import {readFileSync,writeFileSync} from 'node:fs';
import {deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {targetAmounts,targetQuantity} from '../../src/games/mass-payoff/runtime/targets';
import {humanProgram} from '../../src/games/mass-payoff/runtime/human-capacity';
import {definition} from '../../src/games/mass-payoff/runtime/content';
import {ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
import {growthObservation,growthIntervals} from './growth-observations';
import {actionCounts} from './action-counts';
const out=process.argv[2]??'planning/mass-payoff/playthroughs/mars-linked-normal';
const w=deserialize(readFileSync(`${out}/save.json`,'utf8'));
const history=JSON.parse(readFileSync(`${out}/history.json`,'utf8')) as {year:number;robots:number;residents:number;prepared:number;seconds:number}[];
const milestones:{robots:number;year:number;doublingYears:number|null}[]=[];let previous:number|undefined;
for(let n=10;n<=Math.max(...history.map(r=>r.robots));n*=2){const row=history.find(r=>r.robots>=n)!;milestones.push({robots:n,year:row.year,doublingYears:previous===undefined?null:row.year-previous});previous=row.year;}
const masses=[100,1000,10000,100000,1000000].map(population=>{const p=humanProgram('mars',{'person-true-believer':population},undefined,population>=10000?true:'biological');return {population,permanent:population>=10000,installationKg:ledgerMass(p.installation),startupBufferKg:ledgerMass(p.buffer),largestEquipment:Object.entries(p.installation).map(([item,q])=>({item,quantity:q,kg:q*definition(item).kgPerUnit})).sort((a,b)=>b.kg-a.kg).slice(0,8)};});
const targets=w.locationPlans!.mars.targets.filter(t=>t.enabled).map(t=>{const missing=Object.entries(targetAmounts(t)).map(([item,q])=>({item,required:q,owned:targetQuantity(w,'mars',item),missing:Math.max(0,q-targetQuantity(w,'mars',item))})).map(r=>({...r,missingKg:r.missing*definition(r.item).kgPerUnit})).filter(r=>r.missing>1e-7).sort((a,b)=>b.missingKg-a.missingKg);return {id:t.id,name:t.name,mode:t.mode,missingKg:missing.reduce((n,r)=>n+r.missingKg,0),largestMissing:missing.slice(0,20)};});
const result={note:'Whole-item support minimums are authored game rules. Missing masses exclude intermediate construction feed; target categories can overlap and should not be summed as private inventories. Crossing dates are monthly samples, not exact event dates.',milestones,supportMasses:masses,targets};
writeFileSync(`${out}/analysis.json`,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({milestones,targets},null,2));

import {cargoAllowance} from '../../src/games/mass-payoff/runtime/transport';
import {existsSync} from 'node:fs';
const departureSamples=[];
const snapshots=[];
const fillingSamples=[];
for(const year of [5,10,15,20,25]){const path=`${out}/year-${year}-save.json`;if(!existsSync(path))continue;const saved=deserialize(readFileSync(path,'utf8'));for(const f of saved.flights)if(f.plan.origin==='leo'&&f.plan.destination==='mars')departureSamples.push({snapshotYear:year,id:f.id,departureYear:f.departure/31557600,phaseDays:f.departure/86400%780,payloadKg:ledgerMass(f.plan.cargo),capacityKg:cargoAllowance(f.plan,f.departure),propellantKg:ledgerMass(f.propellant),cargo:f.plan.cargo});}
writeFileSync(`${out}/departure-samples.json`,JSON.stringify({note:'Flights present in five-year snapshots; not a census of all departures.',flights:departureSamples},null,2)+'\n');
// Reconstruct historical target metadata from immutable saves. Live observation
// objects can otherwise retain references to targets subsequently edited.
for(const year of [5,10,15,20,25]){
 const path=`${out}/year-${year}-save.json`;if(!existsSync(path))continue;
 const saved=deserialize(readFileSync(path,'utf8'));snapshots.push(growthObservation(saved));
 for(const b of saved.batches)if(b.location==='earth'&&b.recipe.startsWith('fill '))fillingSamples.push({snapshotYear:year,id:b.id,recipe:b.recipe,startYear:b.start/31557600,finishYear:b.finish/31557600,durationDays:(b.finish-b.start)/86400,functions:b.functions,reserved:b.reserved,inputs:b.inputs,outputs:b.outputs});
}
writeFileSync(`${out}/five-year.json`,JSON.stringify(snapshots,null,2)+'\n');
writeFileSync(`${out}/doubling-times.json`,JSON.stringify(growthIntervals(snapshots),null,2)+'\n');
writeFileSync(`${out}/filling-samples.json`,JSON.stringify(fillingSamples,null,2)+'\n');
writeFileSync(`${out}/action-counts.json`,JSON.stringify(actionCounts(JSON.parse(readFileSync(`${out}/commands.json`,'utf8'))),null,2)+'\n');
