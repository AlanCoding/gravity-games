/** Physical reference fixtures, not a normal-start campaign. */
import './harness';
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {initialWorld,credit,DAY,totalMass,sourceMass} from '../../src/games/mass-payoff/runtime/state';
import {Q,add} from '../../src/games/mass-payoff/runtime/exact';
import {humanProgram,activateSupport,supportResidents,assertHumanSafety} from '../../src/games/mass-payoff/runtime/support';
import {supportBlueprint} from '../../src/games/mass-payoff/runtime/legacy-support';
import {ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
import {advance} from '../../src/games/mass-payoff/runtime/engine';
import {serialize,deserialize} from '../../src/games/mass-payoff/runtime/persistence';
const out='planning/mass-payoff/shared-capacity';mkdirSync(out,{recursive:true});
const sizing=[];
for(const group of ['person','person-true-believer'])for(const count of [1,1000,10000,100000,1000000]){
 const p=humanProgram('mars',{[group]:count*Q});const kg=Number(ledgerMass(p.stock)),old=Number(ledgerMass(supportBlueprint('mars',group).stock))*Number((count+999)/1000);
 sizing.push({group,residents:Number(count),sharedKg:kg,oldScaledTemplateKg:old,reductionPercent:100*(1-kg/old),installation:Object.fromEntries(Object.entries(p.installation).map(([id,q])=>[id,Number(q)]))});
}
writeFileSync(`${out}/sizing.json`,JSON.stringify(sizing,null,2));console.log('Sizing written');
if(process.argv.includes('--sizing-only'))process.exit(0);
const flag=(key:string,otherwise:string)=>process.argv.includes(key)?process.argv[process.argv.indexOf(key)+1]:otherwise;
const location=flag('--location','mars'),step=Number(flag('--step','3600')),days=Number(flag('--days','7601'));
const count=Number(flag('--residents','1000'));
const population={'person-true-believer':count*Q},p=humanProgram(location,population),w=initialWorld();
for(const [id,q] of Object.entries(p.stock))credit(w,location,id,q,true);
if(location==='earth'){activateSupport(w,location,step);supportResidents(w,location,count,'person-true-believer');}
else{add(w.inventories.earth,'person-true-believer',-count*Q);add(w.inventories[location],'person-true-believer',count*Q);activateSupport(w,location,step);}
const initial=totalMass(w)-sourceMass(w),started=performance.now();
try { for(let done=0;done<days;){const n=Math.min(100,days-done);let left=Number(n)*DAY;while(left)left=advance(w,left);done+=n;if(totalMass(w)-sourceMass(w)!==initial)throw new Error('Exact mass drift');assertHumanSafety(w);console.log(location,done,'days',Math.round(performance.now()-started),'ms');} } catch(e){writeFileSync(`${out}/${location}-failure-save.json`,serialize(w));throw e;}
const loaded=deserialize(serialize(w));let left=DAY;while(left)left=advance(w,left);left=DAY;while(left)left=advance(loaded,left);if(serialize(w)!==serialize(loaded))throw new Error('Reload continuation differs');
const file=`${location}-${step}-${days}${count===1000?'':`-${count}`}`,result={location,stepSeconds:String(step),days:days+1,residents:Number(count),fullyProvisionedKg:Number(ledgerMass(p.stock)),massRelativeError:String(totalMass(w)-sourceMass(w)-initial),reloadIdentical:true,elapsedMs:Math.round(performance.now()-started),pendingGroups:w.legacyBatches.length,saveBytes:Buffer.byteLength(serialize(w))};
writeFileSync(`${out}/${file}.json`,JSON.stringify(result,null,2));writeFileSync(`${out}/${file}-save.json`,serialize(w));console.log(result);
// Assert the generated sizing artifact is readable before reporting success.
JSON.parse(readFileSync(`${out}/sizing.json`,'utf8'));
