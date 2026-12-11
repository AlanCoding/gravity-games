/** Quantity scaling of the shared program, using explicit physical fixtures. */
import './harness';
import {writeFileSync} from 'node:fs';
import {cpus} from 'node:os';
import {initialWorld,credit,DAY,totalMass,sourceMass} from '../../src/games/mass-payoff/runtime/state';
import {Q,add,clone} from '../../src/games/mass-payoff/runtime/exact';
import {humanProgram,activateSupport} from '../../src/games/mass-payoff/runtime/support';
import {advanceAtomic} from '../../src/games/mass-payoff/runtime/engine';
import {serialize} from '../../src/games/mass-payoff/runtime/persistence';
const rows=[];
for(const residents of [1000,100000,1000000])for(const step of [3600,DAY]){
 const seed=initialWorld(),p=humanProgram('mars',{'person-true-believer':residents*Q});
 for(const [id,q] of Object.entries(p.stock))credit(seed,'mars',id,q,true);
 add(seed.inventories.earth,'person-true-believer',-residents*Q);add(seed.inventories.mars,'person-true-believer',residents*Q);activateSupport(seed,'mars',step);
 const mass=totalMass(seed)-sourceMass(seed),times=[];let pending=0,bytes=0;
 for(let sample=0;sample<4;sample++){
  const w=clone(seed),t=performance.now();for(let d=0;d<10;d++){let left=DAY;while(left)left=advanceAtomic(w,left);}
  if(sample)times.push(performance.now()-t);if(totalMass(w)-sourceMass(w)!==mass)throw new Error('Mass drift');pending=w.legacyBatches.length;bytes=Buffer.byteLength(serialize(w));
 }
 times.sort((a,b)=>a-b);rows.push({residents:Number(residents),stepSeconds:String(step),days:10,medianMs:times[1],msPerDay:times[1]/10,rangeMs:[times[0],times[2]],pendingGroups:pending,saveBytes:bytes,massRelativeError:'0'});
}
writeFileSync('planning/mass-payoff/shared-capacity/performance.json',JSON.stringify({node:process.version,cpu:cpus()[0].model,samples:3,warmupSamples:1,rows},null,2));console.log(rows);
