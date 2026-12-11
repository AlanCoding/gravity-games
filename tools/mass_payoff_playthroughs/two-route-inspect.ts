/** Read-only diagnostic; accepts any recorded save path. */
import {readFileSync} from 'node:fs';
import {deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {loadSchedule,targetShortfall,cargoAllowance} from '../../src/games/mass-payoff/runtime/transport';
import {contents} from '../../src/games/mass-payoff/runtime/materials';
import {unitMass} from '../../src/games/mass-payoff/runtime/content';
const w=deserialize(readFileSync(process.argv[2]??'planning/mass-payoff/playthroughs/mars-two-route/save.json','utf8'));
console.log(JSON.stringify({year:w.time/31557600,routes:w.schedules.filter(s=>s.name.startsWith('Mars')).map(s=>({name:s.name,blocker:s.blocker,trigger:s.trigger,load:loadSchedule(w,s),shortfalls:s.rules.filter(r=>r.target!==undefined).map(r=>({item:r.item,missing:targetShortfall(w,s,r.item,r.target!),source:contents(w.inventories[s.plan.origin],r.item),unitKg:unitMass(r.item)})).filter(r=>r.missing>1e-8)}))},null,2));
