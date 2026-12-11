/** Count scaling of the battery/remainder primitives; no per-robot records. */
import '../../src/games/mass-payoff/runtime/register';
import {writeFileSync,mkdirSync} from 'node:fs';
import {type Ledger} from '../../src/games/mass-payoff/runtime/exact';
import {normalizePools,validatePools,setRobotEnergy,robotEnergy,robotCount} from '../../src/games/mass-payoff/runtime/pools';
import {robotCapacityJ,tankKey} from '../../src/games/mass-payoff/runtime/content';
const results=[];
for(const count of [10,1e6,1e15]){
 const samples:number[]=[];let types=0;
 for(let trial=0;trial<5;trial++){
  const start=performance.now();
  for(let i=0;i<10000;i++){
   const stock:Ledger={robot:count,[tankKey('cryo-vessel','methane',21000)]:count};
   normalizePools(stock);setRobotEnergy(stock,count*robotCapacityJ*.625);validatePools(stock);
   if(robotCount(stock)!==count||Math.abs(robotEnergy(stock)/(count*robotCapacityJ)-.625)>1e-12)throw new Error('Pool accounting changed with count');types=Object.keys(stock).length;
  }
  samples.push(performance.now()-start);
 }
 samples.sort((a,b)=>a-b);results.push({count,iterations:10000,medianMs:samples[2],inventoryTypes:types,samplesMs:samples});
}
mkdirSync('planning/mass-payoff/robot-charge',{recursive:true});writeFileSync('planning/mass-payoff/robot-charge/pool-scale.json',JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results));
