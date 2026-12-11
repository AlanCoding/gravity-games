/** Independent audit of the saved normal-start policy campaign. */
import {readFileSync,writeFileSync} from 'node:fs';
import {Campaign,hash,replay} from './harness';
import {deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {YEAR} from '../../src/games/mass-payoff/runtime/state';
import {assessPopulation,residents} from '../../src/games/mass-payoff/runtime/support';
import {commercialIncome} from '../../src/games/mass-payoff/runtime/engine';
import {ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
import {massOf} from '../../src/games/mass-payoff/runtime/content';
const dir=process.argv[2]??'planning/mass-payoff/playthroughs/mars-automated-growth';
const c=new Campaign(25*365.25),w=c.world;
Object.assign(w,deserialize(readFileSync(`${dir}/save.json`,'utf8')));c.trace.push(...JSON.parse(readFileSync(`${dir}/commands.json`,'utf8')));
const progress=JSON.parse(readFileSync(`${dir}/progress.json`,'utf8'));c.milestones.push(...progress.milestones);
if(c.trace.at(-1)!.after!==hash(w))throw new Error('Saved state differs from command history');
const assessment=assessPopulation(w,'mars',{'person-true-believer':1});
const validation=c.verify(false);
const result={model:'normal-start-standing-policies-v4',years:w.time/YEAR,completed:'planet-b' in w.endings,endings:w.endings,residents:residents(w,'mars'),cashUsd:w.cash,orbitalIncome:commercialIncome(w),marsStock:w.inventories.mars,growth:JSON.parse(readFileSync(`${dir}/growth.json`,'utf8')),milestones:c.milestones,blockers:progress.blockers,stopStage:progress.stage,firstResident:{feasible:assessment.feasible,blockers:assessment.blockers,missingKg:ledgerMass(assessment.missing),largestMissing:Object.entries(assessment.missing).map(([item,quantity])=>({item,quantity,kg:massOf(item,quantity)})).sort((a,b)=>b.kg-a.kg).slice(0,12)},automaticSupply:(w.supplyPolicies??[]).map(p=>({id:p.id,executions:p.executions,quantity:p.quantity,blocker:p.blocker})),deliveryOrders:w.schedules.filter(s=>s.remaining).length,validation};
writeFileSync(`${dir}/result.json`,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({...result,marsStock:undefined,automaticSupply:undefined,milestones:undefined,blockers:undefined}));
if(!process.argv.includes('--no-replay')){const started=performance.now();replay(c.trace,hash(w));result.validation.replay='identical';writeFileSync(`${dir}/result.json`,JSON.stringify(result,null,2)+'\n');console.log('Full normal-start replay identical in',Math.round(performance.now()-started),'ms');}
