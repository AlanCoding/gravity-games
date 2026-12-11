/** Reproduce rejected configuration on a detached snapshot; never advance or save it. */
import '../../src/games/mass-payoff/runtime/register';
import {readFileSync,writeFileSync} from 'node:fs';
import {deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {configureHumanTarget} from '../../src/games/mass-payoff/runtime/targets';
import {assertHumanSafety} from '../../src/games/mass-payoff/runtime/support';
import {execute} from './harness';
import {assertSharedContainment} from '../../src/games/mass-payoff/runtime/materials';
const dir=process.argv[2],path=`${dir}/year-20-save.json`;
const attempt=(fn:()=>unknown)=>{try{fn();return {ok:true};}catch(e){return {ok:false,error:String(e),stack:(e as Error).stack};}};
const report={
 source:path,
 existingSafety:attempt(()=>assertHumanSafety(deserialize(readFileSync(path,'utf8')))),
 targetDefinition:attempt(()=>configureHumanTarget(deserialize(readFileSync(path,'utf8')),'mars',100000,true)),
 submittedTarget:attempt(()=>execute(deserialize(readFileSync(path,'utf8')),{kind:'human-target',location:'mars',population:100000,permanent:true})),
 containmentByLocation:Object.fromEntries(['earth','leo','mars'].map(loc=>[loc,attempt(()=>{const w=deserialize(readFileSync(path,'utf8'));configureHumanTarget(w,'mars',100000,true);assertSharedContainment(w,loc);})])),
};
writeFileSync(`${dir}/configuration-diagnostic.json`,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
