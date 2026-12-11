/** Numeric-scale regression: identical physical operation, varying whole count. */
import '../../src/games/mass-payoff/runtime/register';
import {writeFileSync} from 'node:fs';
import {initialWorld,credit,available} from '../../src/games/mass-payoff/runtime/state';
import {constructionRobot} from '../../src/games/mass-payoff/data/catalog';
import {startProduction,cancelBatch,running} from '../../src/games/mass-payoff/runtime/production';
import {serialize,deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
const results=[];
for(const count of [1000,1000000,1000000000000000]){
 const w=initialWorld(),loc='leo';for(const [id,q] of Object.entries({...constructionRobot.components,'factory':1,'online-robot':4}))credit(w,loc,id,q*count,true);
 credit(w,loc,'online-solar-array',1e7*count,true);credit(w,loc,'online-radiator',1e7*count,true);
 const initialStock={...w.inventories[loc]},mass=ledgerMass(initialStock),started=performance.now(),id=startProduction(w,loc,'build-robot',count);
 const admitted=performance.now(),batch=w.batches.find(b=>b.id===id)!;
 const reservedRobots=batch.reserved['online-robot'];const saved=serialize(w);deserialize(saved);cancelBatch(w,id);
 const maxLocalRelativeRefundError=Math.max(...Object.entries(initialStock).map(([item,q])=>Math.abs((w.inventories[loc][item]??0)-q)/Math.max(1,q)));
 if(maxLocalRelativeRefundError>2e-12||available(w,loc)['online-robot']!==4*count)throw new Error('Large group refund/allocation mismatch');
 results.push({count,admissionMs:admitted-started,saveReloadCancelMs:performance.now()-admitted,batchRecords:1,reservedRobots,saveBytes:Buffer.byteLength(saved),maxLocalRelativeRefundError,relativeMassError:Math.abs(ledgerMass(w.inventories[loc])-mass)/mass,activeAfterCancel:w.batches.filter(running).length});
}
writeFileSync('planning/mass-payoff/online-infrastructure/scale.json',JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results,null,2));
