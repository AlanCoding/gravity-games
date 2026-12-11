/** Public-command continuation of the preserved century save; no fixture grants. */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {GrowingIndustry} from './growth';
import {encode,decode,execute,hash,accounting} from './harness';
import {deserialize,serialize} from '../../src/games/mass-payoff/runtime/persistence';
import {available,DAY,YEAR} from '../../src/games/mass-payoff/runtime/state';
import {Q,min,clone} from '../../src/games/mass-payoff/runtime/exact';
const input='planning/mass-payoff/playthroughs/growth-century/money-retired/save.json';
const source=readFileSync(input,'utf8'),g=new GrowingIndustry(40178),c=g.c;c.world=deserialize(source);const w=c.world;
const baseline=accounting(w),start=w.time,initialHash=hash(w),oldInputs=w.batches.map(j=>({id:j.id,inputs:clone(j.inputs)}));
// Leave the enormous old projects paused. Do not buy all their missing hosts or
// seize the crew again while rebuilding a modest independent workshop.
g.finish=(location='earth',target?:string)=>{
 for(let n=0;n<4000;n++){
  const jobs=w.batches.filter(j=>j.location===location&&(target?j.id===target:!oldInputs.some(old=>old.id===j.id)));
  if(!jobs.length)return;if(jobs.some(j=>j.paused))throw new Error(`Recovery work paused: ${jobs.map(j=>j.pauseReason).join('; ')}`);
  c.wait(min(DAY,jobs.reduce((t,j)=>j.finish<t?j.finish:t,jobs[0].finish)-w.time));
 }throw new Error('Recovery wait bound');
};
let blocker:string|undefined;
try{
 g.expand(500,32,500000);
 g.support('person-true-believer',1);
 c.wait(365*DAY);
}catch(e){blocker=(e as Error).message;}
const result={kind:'Continuation, not a new normal-start century',source:input,initialHash,elapsedYears:Number(w.time-start)/Number(YEAR),supportedResidents:w.supports.reduce((n,s)=>n+Object.values(s.population).reduce((a,b)=>a+b,0),0)/Q,freeRobots:(available(w,'earth').robot??0)/Q,freeFactories:(available(w,'earth').factory??0)/Q,cashUsd:Number(w.cash??0),endings:w.endings,blocker,milestones:c.milestones,commands:c.trace.length,massRelativeError:String(accounting(w)-baseline),oldInputsUnchanged:oldInputs.every(old=>encode(w.batches.find(j=>j.id===old.id)?.inputs)===encode(old.inputs)),replay:'pending',saveReload:hash(deserialize(serialize(w)))===hash(w),finalHash:hash(w)};
if(result.massRelativeError!=='0'||!result.oldInputsUnchanged||!result.saveReload)throw new Error('Continuation invariant failed');
const out='planning/mass-payoff/performance/recovery';mkdirSync(out,{recursive:true});writeFileSync(`${out}/result.json`,encode(result));writeFileSync(`${out}/commands.json`,encode(c.trace));writeFileSync(`${out}/save.json`,serialize(w));console.log(encode(result));
const replay=deserialize(source);for(const entry of decode(encode(c.trace))){if(hash(replay)!==entry.before)throw new Error('Before hash differs');let error;try{execute(replay,entry.command);}catch(e){error=(e as Error).message;}if(error!==entry.error||hash(replay)!==entry.after||accounting(replay)!==baseline)throw new Error('Continuation replay differs');}
result.replay='identical';writeFileSync(`${out}/result.json`,encode(result));console.log('Recovery continuation replay identical');
