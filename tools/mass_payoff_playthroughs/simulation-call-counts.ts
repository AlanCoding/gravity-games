/** Instrumented call counts, NOT a wall-time benchmark. */
import {readFileSync,writeFileSync} from 'node:fs';
import {Session} from 'node:inspector';
import '../../src/games/mass-payoff/runtime/register';
import {deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {advance} from '../../src/games/mass-payoff/runtime/engine';
import {DAY} from '../../src/games/mass-payoff/runtime/state';
const w=deserialize(readFileSync(process.argv[2],'utf8')),s=new Session();s.connect();
const post=(method:string,params={})=>new Promise<any>((resolve,reject)=>s.post(method as any,params,(e,r)=>e?reject(e):resolve(r)));
await post('Profiler.enable');await post('Profiler.startPreciseCoverage',{callCount:true,detailed:false});
let left=DAY;do{left=advance(w,left);}while(left);
const {result}=await post('Profiler.takePreciseCoverage');await post('Profiler.stopPreciseCoverage');s.disconnect();
const counts=result.filter((r:any)=>r.url.includes('/mass-payoff/runtime/')).flatMap((r:any)=>r.functions.map((f:any)=>({file:r.url.split('/').at(-1),function:f.functionName,calls:f.ranges[0].count}))).filter((f:any)=>f.calls).sort((a:any,b:any)=>b.calls-a.calls);
writeFileSync(process.argv[3],JSON.stringify({secondsSimulated:DAY,note:'V8 precise coverage changes execution speed. Use only for call counts.',counts},null,2));console.log(counts.filter((f:any)=>['settle','tankInfo','contents','available','functionBudget','recipeTarget','targetAmounts','runAutomaticProduction','loadSchedule','dispatchSchedule'].includes(f.function)));
