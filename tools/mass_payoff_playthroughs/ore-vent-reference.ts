/** Engineering fixture, NOT a normal-start settlement playthrough. */
import {mkdirSync,writeFileSync} from 'node:fs';
import {initialWorld,credit,DAY} from '../../src/games/mass-payoff/runtime/state';
import {serialize,deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {execute,actionCounts,type Command} from './harness';
const w=initialWorld();w.inventories.mars={};
for(const [id,q] of Object.entries({'refinery':1,'separator':1,'plasma-arc-plant':1,'online-solar-array':1e6,'online-radiator':1e5,'gas-vessel':500,'copper-bearing-basalt':10000,'phosphate-bearing-basalt':10000,wastewater:10000}))credit(w,'mars',id,q,true);
const commands:Command[]=[
 {kind:'auto',location:'mars',item:'refinery',enabled:true,recipes:['recover-copper-bearing-basalt']},
 {kind:'auto',location:'mars',item:'separator',enabled:true,recipes:['recover-phosphate-bearing-basalt']},
 {kind:'auto',location:'mars',item:'plasma-arc-plant',enabled:true,recipes:['plasma-arc-wastewater']},
 {kind:'gas-policy',location:'mars',material:'oxygen-gas',keepKg:0},
 {kind:'gas-policy',location:'mars',material:'hydrogen-gas',keepKg:0},
 {kind:'advance',seconds:11*DAY},
];
for(const command of commands)execute(w,command);
const loaded=deserialize(serialize(w));execute(loaded,{kind:'advance',seconds:DAY});execute(w,{kind:'advance',seconds:DAY});
if(serialize(w)!==serialize(loaded))throw new Error('Continuation differs');
for(const [id,expected] of Object.entries({'native-copper':1.8,'copper-bearing-basalt-tailings':9998.2,hydroxylapatite:90,'phosphate-bearing-basalt-tailings':9910,'gas-vessel':500,wastewater:0})){
 if(Math.abs((w.inventories.mars[id]??0)-expected)>1e-7)throw new Error(`Reference output differs: ${id}`);
}
const result={kind:'Seeded engineering fixture; not normal-start completion evidence',days:12,actions:actionCounts(commands.map(command=>({command}))),inventory:w.inventories.mars,gasPolicies:w.gasPolicies,reloadContinuation:'identical'};
const out='planning/mass-payoff/playthroughs/ore-vent-reference';mkdirSync(out,{recursive:true});writeFileSync(`${out}/result.json`,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
