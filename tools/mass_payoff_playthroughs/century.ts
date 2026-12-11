/** Historical transcripts require their original revision; current continuations use current rules. */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {Campaign,RunLimit,replay,decode,encode,hash,type Entry} from './harness';
import {manufacture,earthLift} from './strategies';
import {available,DAY,YEAR,type World} from '../../src/games/mass-payoff/runtime/state';
import {Q,exact,min,clone,decimal,type Ledger} from '../../src/games/mass-payoff/runtime/exact';
import {definition,tankInfo,satelliteModel} from '../../src/games/mass-payoff/runtime/content';
import {compileProduction,pauseJob} from '../../src/games/mass-payoff/runtime/production';
import {ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
import {serialize} from '../../src/games/mass-payoff/runtime/persistence';
import {residents,populationSize} from '../../src/games/mass-payoff/runtime/support';
import {supportBootstrapAudit,objectiveReferences} from './audit';

const root=resolve('planning/mass-payoff/playthroughs'),out=resolve(root,'century');
const config=JSON.parse(readFileSync(resolve(out,'input.json'),'utf8')) as {
  years:number;reportEveryYears:number;questionLoad:number;parallelBatches:number;
  earthStock:Record<string,string>;orbitalStation:Record<string,string>;
  repairSupplyBatches:number;repairGroupDays:number;
};
for(const [id,n] of Object.entries(config).filter(([,v])=>typeof v==='number'))if(!Number.isSafeInteger(n)||Number(n)<=0)throw new Error(`Positive integer required: ${id}`);
if(config.questionLoad>10)throw new Error('At most ten Question satellites fit a launch');
const selected=process.argv[process.argv.indexOf('--only')+1];
const ids=process.argv.includes('--only')?[selected]:['money-retired','planet-b','42'];
if(ids.some(id=>!['money-retired','planet-b','42'].includes(id)))throw new Error('Unknown ending');

function amounts(s:Record<string,string>):Ledger{return Object.fromEntries(Object.entries(s).map(([id,q])=>[id,exact(q)]));}
const earthFloor=amounts(config.earthStock),station=amounts(config.orbitalStation);
const reserve=exact(config.repairSupplyBatches);
const supplies:Ledger={'scientific-compute':10*reserve,'solar-array':50*reserve,radiator:20*reserve,'aluminum-metal':20*reserve};
const q=(s:Ledger,id:string)=>s[id]??0;

function earthAssets(w:World,id:string){
  if(id==='industrial-vessel')return Object.entries(w.inventories.earth).reduce((n,[key,v])=>n+(tankInfo(key)?.design.id===id?v:0),0);
  let have=q(w.inventories.earth,id);
  if(id==='starbarge'){
    have+=q(w.inventories.earth,'worn-starbarge');
    for(const j of w.batches)if(j.location==='earth')have+=q(j.inputs,'worn-starbarge');
  }
  if(['starbarge','booster'].includes(id))for(const f of w.flights)if(f.plan.origin==='earth')have+=q(f.craft,id);
  return have;
}
function maintainEarth(c:Campaign){
  for(const [id,floor] of Object.entries(earthFloor)){
    const expiring=c.world.wear.filter(a=>a.location==='earth'&&a.item===id&&a.due<=c.world.time+60*DAY).reduce((n,a)=>n+a.quantity,0);
    const missing=floor-earthAssets(c.world,id)+expiring;
    if(missing>0)c.act({kind:'purchase',item:id,quantity:missing});
  }
  // A count of occupied vessels does not imply receiving capacity for either
  // launch species. Keep two actual unassigned empty shells as turnaround spares.
  const empty=available(c.world,'earth')['industrial-vessel']??0;
  if(empty<2*Q)c.act({kind:'purchase',item:'industrial-vessel',quantity:2*Q-empty});
  // Resuming is an explicit player command, never a mutation of job deadlines.
  for(const j of c.world.batches.filter(j=>j.location==='earth'&&j.paused)){
    try{pauseJob(clone(c.world),j.id);}catch{continue;}
    c.act({kind:'cancel',job:j.id});
  }
}
function orbitSupply(c:Campaign){
  const free=available(c.world,'leo'),target={...supplies};
  for(const [id,n] of Object.entries(station))target[id]=(target[id]??0)+n;
  const missing:Ledger={};
  for(const [id,n] of Object.entries(target)){
    // Count committed repair hosts/robots as station equipment. Supplies inside
    // committed jobs have already been consumed and do need replenishing.
    const have=id==='repair-unit'||id==='robot'?q(c.world.inventories.leo,id):q(free,id);
    const expiring=c.world.wear.filter(a=>a.location==='leo'&&a.item===id&&a.due<=c.world.time+90*DAY).reduce((n,a)=>n+a.quantity,0);
    if(have-expiring<n)missing[id]=n-have+expiring;
  }
  const urgent=Object.entries(station).some(([id,n])=>q(c.world.inventories.leo,id)<n||c.world.wear.some(a=>a.location==='leo'&&a.item===id&&a.due<=c.world.time+90*DAY));
  // Batch low-mass routine replacement cargo into efficient loads. No flights
  // are sent solely because one recipe consumed a few kilograms of stock.
  if(!urgent&&ledgerMass(missing)<exact(70000))return;
  while(Object.values(missing).some(n=>n>0)){
    let room=exact(100000);const load:Ledger={};
    for(const [id,n] of Object.entries(missing)){
      const step=definition(id).discrete?Q:1;
      const fit=room*Q/exact(definition(id).kgPerUnit)/step*step,take=min(n,fit);
      if(take>0){load[id]=take;missing[id]-=take;room-=exact(definition(id).kgPerUnit)*take/Q;}
    }
    if(!Object.keys(load).length)throw new Error('Station cargo cannot fit a normal launch');
    for(const [id,n] of Object.entries(load)){
      // Keep the plant's own equipment. Manufacture satellite spare components;
      // purchase station machinery and aluminum through ordinary Earth offers.
      if(['scientific-compute','solar-array','radiator'].includes(id))manufacture(c,id,n,config.parallelBatches);
      else c.act({kind:'purchase',item:id,quantity:n});
    }
    maintainEarth(c);
    earthLift(c,load,true);
  }
}
function startOrbitalRepairs(c:Campaign){
  for(let slots=0;slots<Number(station['repair-unit']/Q);slots++){
    const free=available(c.world,'leo');
    let count=min(q(free,'broken-question-satellite')/Q,Number(config.repairGroupDays));
    count=min(count,q(free,'scientific-compute')/exact(10));
    count=min(count,(q(free,'solar-array')-station['solar-array'])/exact(50));
    count=min(count,(q(free,'radiator')-station.radiator)/exact(20));
    count=min(count,q(free,'aluminum-metal')/exact(20));
    if(count<=0)return;
    try{compileProduction(c.world,'leo','repair-question-satellite',count,false,{sequential:true});}catch{return;}
    c.act({kind:'produce',location:'leo',recipe:'repair-question-satellite',count,buy:false,sequential:true});
  }
}
function snapshot(c:Campaign){
  const w=c.world;
  const working=satelliteModel.operatingLocations.reduce((n,l)=>n+q(w.inventories[l],'question-satellite'),0)/Q;
  const broken=satelliteModel.operatingLocations.reduce((n,l)=>n+q(w.inventories[l],'broken-question-satellite'),0)/Q;
  const repairing=w.batches.filter(j=>j.recipe==='repair-question-satellite').reduce((n,j)=>n+j.count,0);
  return {year:Number(w.time)/Number(YEAR),day:Number(w.time)/Number(DAY),cashUsd:w.cash===null?null:decimal(w.cash),workingSatellites:working.toString(),brokenSatellites:broken.toString(),satellitesBeingRepaired:repairing.toString(),questionOperations:w.questionWork.toString(),questionPercent:Number(w.questionWork)/1e32,supportedResidents:(Object.keys(w.humanSupport).reduce((n,loc)=>n+populationSize(residents(w,loc)),0)/Q).toString(),endings:w.endings,marsFactory:decimal(q(w.inventories.mars,'factory')),marsBrokenFactory:decimal(q(w.inventories.mars,'broken-factory'))};
}
const results=[];
for(const id of ids){
  console.log(`${id}: replaying the original normal-start transcript…`);
  const prefix=decode(readFileSync(resolve(root,id,'commands.json'),'utf8')) as Entry[];
  const original=decode(readFileSync(resolve(root,id,'result.json'),'utf8'));
  const c=new Campaign(config.years*365.25);
  c.world=replay(prefix,original.validation.finalSha256);c.trace.push(...prefix);
  Object.assign(c.built,original.manufactured);Object.assign(c.purchased,original.purchasedExplicitly);Object.assign(c.shipped,original.manualShipments);
  const continuedAt=hash(c.world),start=c.world.time,checkpoints=[snapshot(c)];
  const difficulties:{day:number;message:string}[]=[];
  let deployed=original.outcome.deployed??0,nextReport=(c.world.time/YEAR/Number(config.reportEveryYears)+1)*Number(config.reportEveryYears)*YEAR;
  let nextSupply=0;
  c.mark('Continuation begins','Exact replay of the earlier normal-start example, under unchanged game-world rules.');
  try{
    while(c.world.time<c.maximumSeconds){
      maintainEarth(c);
      if(id==='42'){
        if(c.world.time>=nextSupply){orbitSupply(c);nextSupply=c.world.time+60*DAY;}
        for(const j of c.world.batches.filter(j=>j.location==='leo'&&j.paused)){
          try{pauseJob(clone(c.world),j.id);}catch{continue;}
          c.act({kind:'cancel',job:j.id});
        }
        startOrbitalRepairs(c);
        const count=Number(config.questionLoad);
        manufacture(c,'scientific-compute',exact(1000)*count,config.parallelBatches);
        manufacture(c,'solar-array',exact(5000)*count,config.parallelBatches);
        manufacture(c,'radiator',exact(2000)*count,config.parallelBatches);
        manufacture(c,'question-satellite',Q*count,config.parallelBatches);
        maintainEarth(c);
        earthLift(c,{'question-satellite':Q*count});deployed+=Number(count);
      }else{
        // The population objectives have a global first-certificate deadlock;
        // keep the business operating and recheck it, rather than pretending
        // another pile of machines can synthesize the inaccessible wastes.
        c.wait(min(30*DAY,c.maximumSeconds-c.world.time));
      }
      if(c.world.time>=nextReport){
        const snap=snapshot(c);checkpoints.push(snap);
        console.log(`${id}: year ${snap.year.toFixed(2)}, cash $${Number(snap.cashUsd).toFixed(0)}, working computers ${snap.workingSatellites}`);
        if(id!=='42'){
          c.act({kind:'certify',location:id==='planet-b'?'mars':'earth',group:'person',blocks:1},true);
          if(id==='money-retired')c.act({kind:'retire'},true);
        }
        nextReport+=Number(config.reportEveryYears)*YEAR;
      }
    }
  }catch(e){
    if(!(e instanceof RunLimit)){
      difficulties.push({day:Number(c.world.time)/86400,message:(e as Error).message});
      console.log(`${id}: policy stopped: ${(e as Error).message}`);
      // Still observe through the requested century, retaining committed WIP
      // and broken hardware. This is reported as a policy stop, never a win.
      while(c.world.time<c.maximumSeconds){
        try{maintainEarth(c);}catch{ /* a recorded failed purchase retains all state */ }
        c.wait(min(30*DAY,c.maximumSeconds-c.world.time));
      }
    }
  }
  if(c.world.time!==c.maximumSeconds)throw new Error('Run did not reach the requested century');
  if(id!=='42')c.act({kind:'certify',location:id==='planet-b'?'mars':'earth',group:'person',blocks:1},true);
  checkpoints.push(snapshot(c));
  c.mark('Century reached','100 Julian years elapsed from the game start; all game rules, wear, input prices and ending conditions were retained.');
  console.log(`${id}: century reached; verifying full normal-start replay…`);
  const validation=c.verify();
  const report={id,config,initialContinuationHash:continuedAt,continuedFromDay:Number(start)/86400,originalCommands:prefix.length,newCommands:c.trace.length-prefix.length,deployedQuestionSatellites:deployed,difficulties,final:snapshot(c),checkpoints,validation};
  const dir=resolve(out,id);mkdirSync(dir,{recursive:true});
  writeFileSync(resolve(dir,'result.json'),encode(report));
  writeFileSync(resolve(dir,'commands.json'),encode(c.trace));
  writeFileSync(resolve(dir,'save.json'),serialize(c.world));
  results.push(report);
  console.log(`${id}: verified ${validation.commands} commands; zero mass error.`);
}
if(ids.length===3)writeFileSync(resolve(out,'summary.json'),encode(results.map(r=>({id:r.id,final:r.final,difficulties:r.difficulties,validation:r.validation}))));
writeFileSync(resolve(out,'objective-reference.json'),encode({references:objectiveReferences(),supportStartup:supportBootstrapAudit()}));
