/** Normal-start regression of shared support; no inventory or progress grants. */
import {mkdirSync,writeFileSync} from 'node:fs';
import {GrowingIndustry} from './growth';
import {encode} from './harness';
import {DAY} from '../../src/games/mass-payoff/runtime/state';
import {populationSize,residents} from '../../src/games/mass-payoff/runtime/support';
import {serialize} from '../../src/games/mass-payoff/runtime/persistence';
const g=new GrowingIndustry(),c=g.c;let failure='';
try{g.start();g.expand(200,8,200000);g.expand(400,32,500000);g.expand(1000,128,2000000);g.support();c.wait(365*DAY);}catch(e){failure=(e as Error).message;console.error(failure);}
const out='planning/mass-payoff/shared-capacity/normal-start';mkdirSync(out,{recursive:true});
const result={status:failure?'blocked':'supported-one-year',failure,days:Number(c.world.time)/86400,residents:Number(populationSize(residents(c.world,'earth'))),endings:c.world.endings,milestones:c.milestones,validation:c.verify()};
writeFileSync(`${out}/result.json`,encode(result));writeFileSync(`${out}/commands.json`,encode(c.trace));writeFileSync(`${out}/save.json`,serialize(c.world));console.log(result);
if(failure)process.exitCode=1;
