/** Isolated timing; run after other simulation/test processes finish. */
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import '../../src/games/mass-payoff/runtime/register';
import {deserialize,serialize} from '../../src/games/mass-payoff/runtime/persistence';
import {advance} from '../../src/games/mass-payoff/runtime/engine';
import {DAY} from '../../src/games/mass-payoff/runtime/state';
import {Campaign} from './harness';
const saved=readFileSync(process.argv[2],'utf8'),days=Number(process.argv[4]??30),out:any={source:process.argv[2],simulatedDays:days,profiler:false};
const raw=deserialize(saved);let began=performance.now();let remaining=days*DAY;do{remaining=advance(raw,remaining);}while(remaining);out.engineSeconds=(performance.now()-began)/1000;
const c=new Campaign(100*365.25);c.world=deserialize(saved);began=performance.now();c.wait(days*DAY);out.commandSeconds=(performance.now()-began)/1000;
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');out.identical=hash(serialize(raw))===hash(serialize(c.world));out.finalSha256=hash(serialize(raw));out.secondsPerSimulatedYear=out.engineSeconds*365.25/days;
writeFileSync(process.argv[3],JSON.stringify(out,null,2));console.log(out);
