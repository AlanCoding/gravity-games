/** Bounded replay segments; each saved checkpoint must match both neighbouring
 * transcript hashes. Reset starts a new proof at initialWorld(), never a fixture. */
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {initialWorld,YEAR} from '../../src/games/mass-payoff/runtime/state';
import {serialize,deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {decode,encode,execute,hash,accounting,type Entry} from './harness';
const id=process.argv[process.argv.indexOf('--only')+1];if(!['money-retired','planet-b','42'].includes(id))throw new Error('Choose an objective with --only');
const root=resolve('planning/mass-payoff/playthroughs/growth-century',id),trace:Entry[]=decode(readFileSync(resolve(root,'commands.json'),'utf8'));
const checkpointArg=process.argv.indexOf('--checkpoint');
const file=checkpointArg>=0?resolve(process.argv[checkpointArg+1]):resolve(root,'replay-checkpoint.json'),prior=!process.argv.includes('--reset')&&existsSync(file)?decode(readFileSync(file,'utf8')):undefined;
const w=prior?deserialize(prior.save):initialWorld(),start=prior?.next??0,baseline=accounting(initialWorld()),limit=10000;
if(start>trace.length||hash(w)!==(start===trace.length?trace.at(-1)!.after:trace[start].before)||accounting(w)!==baseline)throw new Error('Checkpoint does not match the normal-start transcript');
let next=start;
const began=performance.now();
for(;next<trace.length&&next<start+limit&&performance.now()-began<20000;next++){
  const entry=trace[next];if(hash(w)!==entry.before)throw new Error(`Replay diverged before ${next}`);
  let error:string|undefined;try{execute(w,entry.command);}catch(e){error=(e as Error).message;}
  if(error!==entry.error||hash(w)!==entry.after||accounting(w)!==baseline)throw new Error(`Replay diverged at ${next}`);
}
writeFileSync(file,encode({next,initialHash:hash(initialWorld()),save:serialize(w)}));
if(next===trace.length){const result=decode(readFileSync(resolve(root,'result.json'),'utf8'));if(hash(w)!==result.validation.finalSha256)throw new Error('Final result hash mismatch');result.validation.replay='identical';result.validation.replayedCommands=next;writeFileSync(resolve(root,'result.json'),encode(result));}
console.log(`${id}: verified ${next}/${trace.length} commands through year ${(Number(w.time)/Number(YEAR)).toFixed(1)}; ${next===trace.length?'complete':'checkpoint saved'}`);
