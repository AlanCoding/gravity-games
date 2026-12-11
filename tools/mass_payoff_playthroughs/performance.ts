/** Synthetic scale fixtures measure runtime cost; they are not campaign evidence. */
import './harness';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {cpus} from 'node:os';
import {initialWorld,credit,DAY,type World} from '../../src/games/mass-payoff/runtime/state';
import {Q,clone,type Ledger} from '../../src/games/mass-payoff/runtime/exact';
import {tankKey} from '../../src/games/mass-payoff/runtime/content';
import {serialize,deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {startInstruction} from '../../src/games/mass-payoff/runtime/production';
import {supportBlueprint,supportDeficits,certifySupport} from '../../src/games/mass-payoff/runtime/support';
import {deposit} from '../../src/games/mass-payoff/runtime/materials';
import {execute,hash,accounting} from './harness';
const root='planning/mass-payoff/performance';mkdirSync(root,{recursive:true});
const rows:object[]=[];
const median=(a:number[])=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
function time(f:()=>void){const t=performance.now();f();return performance.now()-t;}
function bench(name:string,seed:World,days=10){
 const baseline=accounting(seed),samples:number[]=[],daily:number[]=[];
 execute(clone(seed),{kind:'advance',seconds:DAY}); // Warm caches/JIT separately.
 for(let i=0;i<3;i++){
  let w=clone(seed);samples.push(time(()=>execute(w,{kind:'advance',seconds:Number(days)*DAY})));if(accounting(w)!==baseline)throw new Error('Mass drift');
  w=clone(seed);daily.push(time(()=>{for(let d=0;d<days;d++)execute(w,{kind:'advance',seconds:DAY});}));if(accounting(w)!==baseline)throw new Error('Mass drift');
 }
 const operations:Record<string,number>={};
 for(const [label,fn] of Object.entries({clone:()=>{clone(seed);},serialize:()=>{serialize(seed);},hash:()=>{hash(seed);},accounting:()=>{accounting(seed);}}))operations[label]=median(Array.from({length:5},()=>time(fn)));
 const row={name,days,entries:Object.values(seed.inventories).reduce((n,s)=>n+Object.keys(s).length,0),wearCohorts:seed.wear.length,batches:seed.batches.length,instructions:seed.instructions.length,certificates:seed.supports.length,saveBytes:Buffer.byteLength(serialize(seed)),bulkMs:median(samples),bulkRangeMs:[Math.min(...samples),Math.max(...samples)],dailyCommandMs:median(daily),msPerDay:median(daily)/days,operations};rows.push(row);console.log(JSON.stringify(row));
 writeFileSync(`${root}/results.json`,JSON.stringify({node:process.version,cpu:cpus()[0].model,samples:3,rows},null,2));
}
function support(blocks:number,certificates:number){
 const w=initialWorld(),bp=supportBlueprint();
 for(let i=0;i<certificates;i++){
  for(const [id,q] of Object.entries(bp.stock))credit(w,'earth',id,q*blocks,true);
  // Whole-tank selection can protect surplus gas in an earlier certificate.
  // Provision that rounding deficit explicitly in this synthetic fixture.
  const extra:Ledger={};for(const [id,q] of Object.entries(supportDeficits(w,'earth',blocks).missing))deposit(extra,id,q);
  for(const [id,q] of Object.entries(extra))credit(w,'earth',id,q,true);
  certifySupport(w,'earth',blocks);
 }
 return w;
}
if(process.argv.includes('--profile')){
 const w=deserialize(readFileSync('planning/mass-payoff/playthroughs/growth-century/money-retired/save.json','utf8'));
 const t=performance.now();for(let i=0;i<100;i++){hash(w);execute(w,{kind:'advance',seconds:DAY});hash(w);accounting(w);}console.log('Profile 100 days ms',performance.now()-t);
}else{
 bench('Fresh game',initialWorld());
 for(const n of [100,1000000000,1000000000000000]){const w=initialWorld();credit(w,'earth','robot',n*Q,true);bench(`${n} additional robots, one quantity/cohort`,w);}
 for(const n of [100,1000,10000]){const w=initialWorld();for(let i=1;i<=n;i++)credit(w,'earth',tankKey('gas-vessel','oxygen-gas',Number(i)),Q,true);bench(`${n} distinct remainder Item types`,w);}
 for(const n of [10,100,1000]){const w=initialWorld();for(let i=0;i<n;i++)startInstruction(w,'earth','build-gas-vessel',1);bench(`${n} blocked processor instructions`,w);}
 bench('1,000 supported residents / 1 certificate',support(1,1));
 bench('1,000,000 supported residents / 1 certificate',support(1000,1));
 bench('100,000 supported residents / 100 certificates',support(1,100));
 bench('100,000 supported residents / 1 certificate',support(100,1));
 const w=deserialize(readFileSync('planning/mass-payoff/playthroughs/growth-century/money-retired/save.json','utf8'));
 bench('Actual century save / 7,000 residents',w,30);
 const quiet=clone(w);quiet.instructions.forEach(i=>i.enabled=false);quiet.schedules.forEach(s=>s.enabled=false);bench('Same save, instructions and schedules disabled',quiet,30);
}
