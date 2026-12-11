/** Verify an already-recorded campaign without rerunning its strategy. */
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {replay,hash,type Entry} from './harness';
import {deserialize} from '../../src/games/mass-payoff/runtime/persistence';
const directory=resolve(process.argv[2]??'planning/mass-payoff/playthroughs/mars-growth');
const trace=JSON.parse(readFileSync(resolve(directory,'commands.json'),'utf8')) as Entry[];
const result=JSON.parse(readFileSync(resolve(directory,'result.json'),'utf8'));
const expected=hash(deserialize(readFileSync(resolve(directory,'save.json'),'utf8')));
if(expected!==result.validation.finalSha256)throw new Error('Report and saved state differ');
const started=performance.now();replay(trace,expected);
result.validation.replay='identical';result.validation.replayMs=Math.round(performance.now()-started);
writeFileSync(resolve(directory,'result.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({commands:trace.length,sha256:expected,replay:'identical',elapsedMs:result.validation.replayMs}));
