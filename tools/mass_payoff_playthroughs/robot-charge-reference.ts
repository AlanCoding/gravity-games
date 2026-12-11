/** Reproducible physical fixtures. No claim of a funded Earth-to-Mars campaign. */
import '../../src/games/mass-payoff/runtime/register';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {initialWorld,credit,DAY,type World} from '../../src/games/mass-payoff/runtime/state';
import {humanProgram,activateSupport,assertHumanSafety} from '../../src/games/mass-payoff/runtime/support';
import {maintenanceKgPerDay} from '../../src/games/mass-payoff/runtime/online-catalog';
import {items} from '../../src/games/mass-payoff/data/catalog';
import {add} from '../../src/games/mass-payoff/runtime/exact';
import {advance} from '../../src/games/mass-payoff/runtime/engine';
import {ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
import {serialize,deserialize} from '../../src/games/mass-payoff/runtime/persistence';
const out=new URL('../../planning/mass-payoff/robot-charge/',import.meta.url);mkdirSync(out,{recursive:true});
const write=(name:string,data:unknown)=>writeFileSync(new URL(name,out),JSON.stringify(data,null,2)+'\n');
const prior=JSON.parse(readFileSync(new URL('../../planning/mass-payoff/shared-capacity/sizing.json',import.meta.url),'utf8'));
const sizing=[];
for(const group of ['person','person-true-believer'])for(const count of [1,1000,1000000]){
 const p=humanProgram('mars',{[group]:count}),old=prior.find((r:any)=>r.group===group&&r.residents===count),kg=ledgerMass(p.stock);
 const onlineMass=Object.entries(p.installation).reduce((n,[id,q])=>n+(items[id]?.online?items[id].kgPerUnit*q:0),0);
 sizing.push({group,count,provisionedKg:kg,installationKg:ledgerMass(p.installation),previousSharedKg:old?.sharedKg,changePercent:old?(kg/old.sharedKg-1)*100:null,connectionMaterialsKg:(onlineMass-(p.installation.robot??0)*items.robot.kgPerUnit)*3/103,powerMW:p.functions['electric-power']/1e6,coolingMW:p.functions['heat-rejection']/1e6,maintenanceKgPerDay:Object.entries(p.installation).reduce((n,[id,q])=>n+q*maintenanceKgPerDay(id),0),installation:p.installation,rates:p.rates});
}
write('sizing.json',sizing);console.log('Sizing saved');
if(process.argv.includes('--sizing-only'))process.exit(0);
const mass=(w:World)=>ledgerMass(w.inventories.mars)+w.batches.filter(b=>b.location==='mars'&&(b.status??'running')==='running').reduce((n,b)=>n+ledgerMass(b.inputs),0);
const cases=[{group:'person-true-believer',count:1000,step:DAY,days:366},{group:'person',count:1000,step:DAY,days:366},{group:'person-true-believer',count:1000000,step:DAY,days:366},{group:'person-true-believer',count:1000,step:3600,days:366}];
const only=process.argv.indexOf('--case');const selected=only>=0?cases.filter((_,i)=>i===Number(process.argv[only+1])):cases;
for(const c of selected){
 const p=humanProgram('mars',{[c.group]:c.count}),w=initialWorld();w.productionStep=c.step;w.inventories.mars={}; // Isolate working stock from planetary reserves; no unrecorded feed.
 for(const [id,q] of Object.entries(p.stock))credit(w,'mars',id,q,true);
 add(w.inventories.earth,c.group,-c.count);add(w.inventories.mars,c.group,c.count);activateSupport(w,'mars',c.step);
 const base=mass(w),started=performance.now();let maxError=0,maxBatches=0,minFood=Infinity,error:string|undefined,completedDays=0;
 for(let day=0;day<c.days;day++){
  try{let left=DAY;while(left)left=advance(w,left);assertHumanSafety(w);maxError=Math.max(maxError,Math.abs(mass(w)-base));if(maxError>Math.max(1e-5,base*2e-12))throw new Error('Local mass conservation failed');maxBatches=Math.max(maxBatches,w.batches.filter(b=>b.location==='mars').length);minFood=Math.min(minFood,w.inventories.mars.food??0);completedDays++;}
  catch(e){error=(e as Error).message;break;}
  if(day%3650===0)console.log(c.group,c.count,c.step,'day',day+1);
 }
 let reload=false;try{const copy=deserialize(serialize(w));let a=DAY,b=DAY;while(a)a=advance(w,a);while(b)b=advance(copy,b);reload=serialize(w)===serialize(copy);}catch(e){error??=(e as Error).message;}
 const slug=`mars-${c.group}-${c.count}-${c.step}`,result={...c,completedDays,years:completedDays/365.25,passed:!error&&completedDays===c.days&&reload,error,localMassKg:base,maxAbsoluteMassErrorKg:maxError,maxRelativeMassError:maxError/base,minFoodKg:minFood,maxConcurrentBatches:maxBatches,inventoryTypes:Object.keys(w.inventories.mars).length,reloadContinuationIdentical:reload,elapsedMs:Math.round(performance.now()-started),endings:w.endings,onlineStock:Object.fromEntries(Object.entries(w.inventories.mars).filter(([id])=>items[id]?.online)),brokenOnlineStock:Object.fromEntries(Object.entries(w.inventories.mars).filter(([id,q])=>id.startsWith('broken-online-')&&q>0))};
 write(`${slug}.json`,result);writeFileSync(new URL(`${slug}-save.json`,out),serialize(w));console.log(JSON.stringify(result));if(!result.passed)process.exitCode=1;
}
