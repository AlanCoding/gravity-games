/** Read-only target deficits, not a strategy controller. */
import '../../src/games/mass-payoff/runtime/register';
import {readFileSync,writeFileSync} from 'node:fs';
import {deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {targetAmounts,targetQuantity} from '../../src/games/mass-payoff/runtime/targets';
import {definition} from '../../src/games/mass-payoff/runtime/content';
import {YEAR} from '../../src/games/mass-payoff/runtime/state';
const dir=process.argv[2];if(!dir)throw new Error('Supply campaign directory');const w=deserialize(readFileSync(`${dir}/save.json`,'utf8'));
const audit={year:w.time/YEAR,locations:Object.fromEntries(Object.entries(w.locationPlans??{}).map(([loc,p])=>{const cumulative:Record<string,number>={};return [loc,{targets:p.targets.map(t=>{const amounts=targetAmounts(t);const deficits=Object.entries(amounts).flatMap(([id,q])=>{cumulative[id]=(cumulative[id]??0)+q;const wanted=t.mode.kind==='Once'?q:cumulative[id],have=t.mode.kind==='Once'?t.progress.completed[id]??0:targetQuantity(w,loc,id),missing=Math.max(0,wanted-have);return missing>1e-7?[{item:id,required:wanted,owned:have,missing,missingKg:missing*definition(id).kgPerUnit}]:[];});return {id:t.id,name:t.name,mode:t.mode,progress:t.progress,deficits:deficits.sort((a,b)=>b.missingKg-a.missingKg)};}),constructionBlockers:p.executor.blockers}];})),routes:w.schedules.map(s=>({name:s.name,origin:s.plan.origin,destination:s.plan.destination,target:s.target,blocker:s.blocker,flights:w.flights.filter(f=>f.scheduleId===s.id).length}))};
writeFileSync(`${dir}/target-audit.json`,JSON.stringify(audit,null,2)+'\n');console.log(JSON.stringify({year:audit.year,targets:Object.fromEntries(Object.entries(audit.locations).map(([loc,p])=>[loc,p.targets.map(t=>({name:t.name,largestMissing:t.deficits.slice(0,5)}))]))},null,2));
