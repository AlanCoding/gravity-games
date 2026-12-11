/** Controlled fixtures for Target semantics; not a campaign or free-stock strategy. */
import '../../src/games/mass-payoff/runtime/register';
import {mkdirSync,writeFileSync} from 'node:fs';
import {initialWorld,credit,DAY} from '../../src/games/mass-payoff/runtime/state';
import {configureLocationIndustry,makeTarget,targetAmounts} from '../../src/games/mass-payoff/runtime/targets';
import {runConstructionPolicies} from '../../src/games/mass-payoff/runtime/construction-policy';
import {runAutomaticProduction,locationItem,setProductionCadence} from '../../src/games/mass-payoff/runtime/automation';
function fixture(){
 const w=initialWorld();setProductionCadence(w,DAY);configureLocationIndustry(w,'mars');w.locationPlans!.mars.executor.imports=false;
 for(const [id,q] of Object.entries({robot:1000,factory:1,refinery:1,'chip-fab':1,'online-solar-array':1e8,'online-radiator':1e8,'silicon-solid':10000,'aluminum-metal':10000,graphite:10000,'red-phosphorus':10000}))credit(w,'mars',id,q,true);
 return w;
}
const w=fixture(),t=makeTarget(w,'Isolated electronics demand',{electronics:1000},{kind:'Grow'});t.progress.scale=1;w.locationPlans!.mars.targets=[t];
runConstructionPolicies(w);
const before={target:targetAmounts(t),refineryRequests:structuredClone(locationItem(w,'mars','refinery').processes)};
credit(w,'mars','electronics',1000,true);w.time=DAY;runConstructionPolicies(w);runAutomaticProduction(w);
const after={target:targetAmounts(t),refineryRequests:structuredClone(locationItem(w,'mars','refinery').processes),batches:w.batches.filter(b=>b.location==='mars').map(b=>({recipe:b.recipe,outputs:b.outputs}))};
const hardware=fixture();
for(const [id,q] of Object.entries({steel:1e7,'aluminum-metal':1e7,electronics:1e7,polymer:1e7,'native-copper':1e7,factory:9}))credit(hardware,'mars',id,q,true);
const composition=makeTarget(hardware,'Construction proportions',{factory:10,refinery:10},{kind:'Grow'});composition.progress.scale=1;hardware.locationPlans!.mars.targets=[composition];runConstructionPolicies(hardware);
const output={note:'Unit-scale fixtures with explicit test inventory. The material branch holds scale at one to isolate demand propagation; this is not a growth-rate proof. No real campaign state is edited.',importResponse:{before,after,directProductionStops:!after.batches.some(b=>b.recipe==='make-electronics'),upstreamRequestClears:!after.refineryRequests.some(r=>r.recipe==='recover-copper-bearing-basalt'&&(r.targets?.['native-copper']??0)>0)},construction:{target:targetAmounts(composition),batches:hardware.batches.filter(b=>b.location==='mars').map(b=>({recipe:b.recipe,outputs:b.outputs,targetId:b.targetId}))}};
const out=process.argv[2]??'planning/mass-payoff/playthroughs/mars-target-audit';mkdirSync(out,{recursive:true});writeFileSync(`${out}/grow-check.json`,JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify(output,null,2));
