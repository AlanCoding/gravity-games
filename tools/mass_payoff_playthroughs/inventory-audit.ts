import {projectedQuantity} from '../../src/games/mass-payoff/runtime/inventory-targets';
import '../../src/games/mass-payoff/runtime/register';
import {readFileSync,writeFileSync} from 'node:fs';
import {deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {contents} from '../../src/games/mass-payoff/runtime/materials';
import {tankInfo} from '../../src/games/mass-payoff/runtime/content';
import {admissionCapacity} from '../../src/games/mass-payoff/runtime/support';
const dir=process.argv[2],w=deserialize(readFileSync(dir+'/save.json','utf8'));const r={year:w.time/(86400*365.25),oxygenProjectedKg:projectedQuantity(w,'mars','oxygen-gas'),hydrogenProjectedKg:projectedQuantity(w,'mars','hydrogen-gas'),oxygenKg:contents(w.inventories.mars,'oxygen-gas'),hydrogenKg:contents(w.inventories.mars,'hydrogen-gas'),gasShells:Object.entries(w.inventories.mars).reduce((n,[k,q])=>n+(k==='gas-vessel'||tankInfo(k)?.design.id==='gas-vessel'?q:0),0),additionalTrueBelievers:admissionCapacity(w,'mars','person-true-believer'),preparedPassengers:Object.fromEntries(Object.entries(w.inventories).filter(([,s])=>s['transit-true-believer']).map(([loc,s])=>[loc,s['transit-true-believer']])),gasPolicies:w.gasPolicies?.mars};writeFileSync(dir+'/capacity-audit.json',JSON.stringify(r,null,2)+'\n');console.log(r);
