/** Compact read-only inspection of saved workflow demands and blockers. */
import {readFileSync} from 'node:fs';
import '../../src/games/mass-payoff/runtime/register';
import {deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {allTargets} from '../../src/games/mass-payoff/runtime/target-reservations';
import {targetAmounts,targetQuantity} from '../../src/games/mass-payoff/runtime/targets';
import {massOf} from '../../src/games/mass-payoff/runtime/content';
import {YEAR} from '../../src/games/mass-payoff/runtime/state';
const w=deserialize(readFileSync(process.argv[2],'utf8'));
console.log(JSON.stringify({year:w.time/YEAR,targets:allTargets(w).map(({target:t,location,schedule})=>({id:t.id,name:t.name,enabled:t.enabled,completed:t.progress.completedAt===undefined?undefined:t.progress.completedAt/YEAR,blocker:schedule?.blocker,largestGaps:Object.entries(targetAmounts(t)).map(([id,q])=>({item:id,quantity:Math.max(0,q-targetQuantity(w,schedule?.plan.destination??location,id)),kg:massOf(id,Math.max(0,q-targetQuantity(w,schedule?.plan.destination??location,id)))})).filter(x=>x.quantity>1e-6).sort((a,b)=>b.kg-a.kg).slice(0,5)}))},null,2));
