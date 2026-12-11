import {recipes} from '../../src/games/mass-payoff/data/catalog';
import {available, DAY, type JourneyPlan} from '../../src/games/mass-payoff/runtime/state';
import {Q, exact, min, ceilDiv, type Ledger} from '../../src/games/mass-payoff/runtime/exact';
import {compileProduction} from '../../src/games/mass-payoff/runtime/production';
import {compileJourney} from '../../src/games/mass-payoff/runtime/transport';
import {contents,ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
import {tankInfo, tankMap} from '../../src/games/mass-payoff/runtime/content';
import {supportDeficits} from '../../src/games/mass-payoff/runtime/support';
import {Campaign,RunLimit} from './harness';
import {supportBootstrapAudit} from './audit';

export interface Input {
  id:'planet-b'|'money-retired'|'42'; title:string; maximumDays:number;
  robotExpansion:number;factoryExpansion:number;
  industrialVesselsToBuild?:number;supportBlocksToAttempt?:number;
  satellitesToDeploy?:number;satellitesPerLoad?:number;maximumParallelBatches?:number;
  marsSeed?:Record<string,string>;
}
export interface Outcome {status:'completed'|'blocked'|'horizon-reached';reason:string;blockers:{operation:string;error:string}[];deployed?:number;supportMissing?:Ledger}
const quantity=(stock:Ledger,id:string)=>stock[id]??0;
function buy(c:Campaign,item:string,q:number){if(q>0)c.act({kind:'purchase',item,quantity:q});}

/** Greedy batching: use the largest executable parallel group, then wait for its
 * real completion. Inputs are local-first operation purchases. Fixed explicit
 * make-list below expands valuable intermediates instead of buying satellites.
 */
export function manufacture(c:Campaign,item:string,amount:number,maxParallel=10,recipeId=`build-${item}`){
  const recipe=recipes.find(r=>r.id===recipeId);if(!recipe?.outputs[item])throw new Error(`No authored manufacturing policy for ${item}`);
  let remaining=ceilDiv(amount,exact(recipe.outputs[item]));
  while(remaining){
    let count=min(remaining,Number(maxParallel)),reason='';
    for(;count>0;count--){
      try{compileProduction(c.world,'earth',recipe.id,count,true);break;}catch(e){reason=(e as Error).message;}
    }
    if(!count)throw new Error(`${recipe.id} cannot run even one batch: ${reason}`);
    c.act({kind:'produce',location:'earth',recipe:recipe.id,count,buy:true});
    c.finishJobs();
    c.built[item]=(c.built[item]??0)+exact(recipe.outputs[item])*count;
    remaining-=count;
  }
}

export function bootstrap(c:Campaign,input:Input){
  c.mark('Normal start','Unmodified initialWorld(): $5B, starter fleet and industry, actual customer and NASA cargo.');
  c.act({kind:'refurbishment-instruction'});
  c.act({kind:'commercial-schedule'});
  c.wait(21*DAY);
  c.mark('First invoices paid','A full-load schedule delivered the ten real customer satellites; returning ships enter the standing refurbishment process.');
  manufacture(c,'factory',Number(input.factoryExpansion)*Q,input.factoryExpansion);
  // Real paid intermediates. The automatic local tree builds motor drives from
  // metals/electronics, then assembles every new battery-equipped robot.
  const n=Number(input.robotExpansion);
  for(const [id,q] of Object.entries({'aluminum-metal':189,steel:127,electronics:43,polymer:18,'native-copper':3,battery:120}))buy(c,id,exact(q)*n);
  c.act({kind:'solution',location:'earth',item:'robot',quantity:n*Q});
  c.finishJobs();
  c.built.robot=(c.built.robot??0)+n*Q;
  c.built['power-electronics']=(c.built['power-electronics']??0)+exact(60)*n;
  c.mark('Automatic industrial expansion',`${input.factoryExpansion} factories and ${input.robotExpansion} robots built. The robot tree manufactured its power electronics; batteries were purchased as explicit intermediates.`);
}

function supportFailures(c:Campaign,location:string,blocks:number){
  const audit=supportBootstrapAudit();
  if(!audit.blocked)throw new Error('First-support deadlock was resolved; update the support strategy to proceed beyond this checkpoint.');
  const blockers:{operation:string;error:string}[]=[];
  for(const recipe of ['support-person','support-biomatter','provide-civil-services']){
    const error=c.act({kind:'produce',location,recipe,count:1,buy:false},true)!;
    if(error!=='Operate this through a certified support installation')throw new Error(`Unexpected gate for ${recipe}: ${error}`);
    blockers.push({operation:recipe,error});
  }
  blockers.push({operation:`certify ${blocks} support blocks at ${location}`,error:c.act({kind:'certify',location,group:'person',blocks},true)!});
  return blockers;
}

function earthStrategy(c:Campaign,input:Input):Outcome {
  manufacture(c,'industrial-vessel',Number(input.industrialVesselsToBuild!)*Q,10);
  c.mark('Reservoir production works',`${input.industrialVesselsToBuild} ordinary 100 t industrial vessels were manufactured from purchased steel, with actual factory occupancy, working robots and power.`);
  const blocks=Number(input.supportBlocksToAttempt!);
  const blockers=supportFailures(c,'earth',blocks);
  blockers.push({operation:'retire legacy economy',error:c.act({kind:'retire'},true)!});
  c.mark('First support block blocked','The certificate requires spent service materials whose only producers are themselves certificate-only operations. Buying more factories or waiting cannot create the first inputs.');
  return {status:'blocked',reason:'Unreachable first-certificate startup inputs; no residents independently supported.',blockers,supportMissing:supportDeficits(c.world,'earth',blocks).missing};
}

export function earthLift(c:Campaign,cargo:Ledger,buyCargoShortfalls=false){
  const plan:JourneyPlan={origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo,buyInputs:true};
  for(let retry=0;retry<100;retry++){
    if(buyCargoShortfalls)for(const [id,q] of Object.entries(cargo)){
      const missing=q-(available(c.world,'earth')[id]??0);
      if(missing>0)buy(c,id,missing);
    }
    try{compileJourney(c.world,plan);c.act({kind:'launch',plan});c.wait(8640);return;}catch(e){
      if(e instanceof RunLimit)throw e;
      const message=(e as Error).message;
      if(!/Launch pad busy|No available Starhauler|booster and available launch pad/.test(message))throw e;
      const events=[...c.world.flights.map(f=>f.finish),...c.world.batches.filter(j=>!j.paused).map(j=>j.finish),...Object.values(c.world.padReady)].filter(t=>t>c.world.time);
      if(!events.length)throw e;
      c.wait(events.reduce((a,b)=>a<b?a:b)-c.world.time);
    }
  }
  throw new Error('Launch readiness retry bound exceeded');
}

/** Buy actual fuel into receiving storage, transfer it to purchased cargo shells,
 * and ship those shells. Every transfer occupies the repair unit and consumes
 * time/power; every lift pays the normal propellant and launch-service quote.
 */
function fuelToLEO(c:Campaign,material:string,amount:number,chunkLimit?:number){
  const cap=exact(tankMap['cryo-vessel'].capacity[material]);
  const maxChunk=chunkLimit??(material==='liquid-hydrogen'?cap*12:exact(99000));
  let remaining=amount;
  while(remaining){
    const q=min(remaining,maxChunk),shells=ceilDiv(q,cap);
    buy(c,'cryo-vessel',shells*Q);
    for(let tries=0;quantity(available(c.world,'earth'),'repair-unit')<Q;tries++){
      if(tries>100)throw new Error('Repair unit never became free for tank transfer');
      const jobs=c.world.batches.filter(j=>!j.paused);
      if(!jobs.length)throw new Error('No functioning tank transfer unit');
      c.wait(jobs.reduce((n,j)=>j.finish<n?j.finish:n,jobs[0].finish)-c.world.time);
    }
    c.act({kind:'fill',design:'cryo-vessel',material,quantity:q});
    c.finishJobs();
    const cargo:Ledger={};
    for(const [id,n] of Object.entries(available(c.world,'earth'))){const t=tankInfo(id);if(t?.design.id==='cryo-vessel'&&t.material===material&&n)cargo[id]=n;}
    if(contents(cargo,material)!==q)throw new Error('Fuel shipment differs from requested exact contents');
    earthLift(c,cargo);
    remaining-=q;
  }
}

function selectFuel(c:Campaign,material:string,amount:number):Ledger {
  const stock=available(c.world,'leo'),result:Ledger={};let left=amount;
  for(const [id,q] of Object.entries(stock).sort(([a],[b])=>Number((tankInfo(b)?.fill??0)-(tankInfo(a)?.fill??0)))){
    const t=tankInfo(id);if(!t||t.material!==material||t.design.id!=='cryo-vessel')continue;
    const take=min(q/Q,left/t.fill);
    if(take){result[id]=take*Q;left-=take*t.fill;}
  }
  if(left)throw new Error(`Exact ${material} cargo vessels missing; transfer different fills before shipping`);
  return result;
}

export function deliverMarsCargo(c:Campaign,input:Input,trips=1){
  // Future cargo is not reserved. Pause unrelated fuel-consuming launches while
  // preparing ground tanks, otherwise their real dispatch can consume the load.
  c.act({kind:'commercial-enabled',enabled:false});
  const seed=Object.fromEntries(Object.entries(input.marsSeed!).map(([id,q])=>[id,exact(q)]));
  // Keep the operational Earth seed. Export paid/buildable hardware, never
  // fabricate a remote fixture. Power electronics have no market offer.
  for(const [id,q] of Object.entries(seed)){
    if(id==='power-electronics')manufacture(c,id,q*Number(trips),10,'make-power-electronics');
    else buy(c,id,q*Number(trips));
  }
  buy(c,'frostfire',4*Q*Number(trips));
  for(let i=0;i<trips;i++){earthLift(c,{frostfire:4*Q});earthLift(c,seed,true);}
  // Cargo fuel is sent first with exact fills, then separate departure propellant.
  // Cargo manifests below reserve these vessels before the compiler draws fuel.
  for(let i=0;i<trips;i++){fuelToLEO(c,'liquid-oxygen',exact(43000));fuelToLEO(c,'liquid-oxygen',exact(43000));fuelToLEO(c,'liquid-hydrogen',exact(14200));}
  fuelToLEO(c,'liquid-hydrogen',exact(114286)*Number(trips));
  // Consumption drains smaller remainders first. 42 t departure vessels keep
  // the 43 t descent-cargo vessels intact until their explicit flights launch.
  fuelToLEO(c,'liquid-oxygen',exact(685715)*Number(trips),exact(42000));
  c.act({kind:'commercial-enabled',enabled:true});
  c.mark('Mars fleet staged in LEO',`${trips*4} purchased dry Frostfires, ${trips} exact ${Number(ledgerMass(seed))} kg cargo loads, descent tanks and departure propellant reached LEO on paid Earth launches.`);
  const cycle=780*DAY,phase=c.world.time%cycle;
  if(phase>30*DAY)c.wait(cycle-phase);
  // Launch cargo-fuel flights before seed, leaving its landing fuel in actual
  // Mars-orbit inventory. One Freighter cannot carry all the descent propellant.
  for(let i=0;i<2*trips;i++)c.act({kind:'launch',plan:{origin:'leo',destination:'mars-orbit',craft:'frostfire',returnToOrigin:false,cargo:selectFuel(c,'liquid-oxygen',exact(43000)),buyInputs:false}});
  for(let i=0;i<trips;i++)c.act({kind:'launch',plan:{origin:'leo',destination:'mars-orbit',craft:'frostfire',returnToOrigin:false,cargo:selectFuel(c,'liquid-hydrogen',exact(14200)),buyInputs:false}});
  for(let i=0;i<trips;i++)c.act({kind:'launch',plan:{origin:'leo',destination:'mars-orbit',craft:'frostfire',returnToOrigin:false,cargo:seed,buyInputs:false}});
  c.wait(260*DAY);
  c.mark('Mars orbit reached',`${trips*4} real transfer/capture journeys completed; descent tanks came as cargo on preceding freighters. No assumed Mars supplier.`);
  for(let i=0;i<trips;i++)c.act({kind:'launch',plan:{origin:'mars-orbit',destination:'mars',craft:'frostfire',returnToOrigin:false,cargo:seed,buyInputs:false}});
  c.wait(25920);
}

function marsStrategy(c:Campaign,input:Input):Outcome {
  deliverMarsCargo(c,input);
  c.act({kind:'solution',location:'mars',item:'robot',quantity:Q});
  c.finishJobs('mars');
  c.built.robot=(c.built.robot??0)+Q;
  c.mark('Mars builds a robot','The landed factory and ten robots assembled an eleventh robot from delivered components, using only local solar power/cooling. This seed still depends on imports.');
  const blockers=supportFailures(c,'mars',1);
  blockers.push({operation:'prepare first Mars passenger',error:c.act({kind:'prepare-crew',group:'person',count:1},true)!});
  c.mark('Settlement gate reached','Mars industry works, but the same first-certificate deadlock prevents admission; no people were teleported or sent without supported capacity.');
  return {status:'blocked',reason:'Mars seed delivered and operated; first support certificate is unreachable, so resident admission and Planet B remain blocked.',blockers,supportMissing:supportDeficits(c.world,'mars',1).missing};
}

function questionStrategy(c:Campaign,input:Input):Outcome {
  let deployed=0;
  const target=input.satellitesToDeploy!,perLoad=input.satellitesPerLoad!,parallel=input.maximumParallelBatches!;
  try{
    while(deployed<target){
      const n=Math.min(perLoad,target-deployed),q=Number(n);
      // Manufacture these as additional output, preserving site power instead
      // of stripping the plant's own arrays into the flight hardware.
      manufacture(c,'scientific-compute',exact(1000)*q,parallel);
      manufacture(c,'solar-array',exact(5000)*q,parallel);
      manufacture(c,'radiator',exact(2000)*q,parallel);
      manufacture(c,'question-satellite',q*Q,parallel);
      earthLift(c,{'question-satellite':q*Q});
      deployed+=n;
      if(deployed===n||deployed%100===0||deployed===target)c.mark(`${deployed} Question satellites delivered`,'Whole fixed-purpose satellites built from purchased feedstock and manufactured intermediates, then launched on the ordinary reusable fleet.');
    }
    if(c.world.time<c.maximumSeconds)c.wait(c.maximumSeconds-c.world.time);
  }catch(e){if(!(e instanceof RunLimit))throw e;}
  if(c.world.source['question-satellite'])throw new Error('The manufacturing policy unexpectedly purchased whole Question satellites');
  c.mark('Observation horizon','The clock ran normally, including satellite expiry and commercial/refurbishment automation. Broken satellites remain physical orbital stock; this policy does not replace or repair them.');
  const complete='42' in c.world.endings;
  return {status:complete?'completed':'horizon-reached',reason:complete?'Runtime recorded the computation ending.':'The configured fleet/observation budget ended with real computation progress, far below the current target. This is not proof that all possible strategies fail.',deployed,blockers:[]};
}

export function runStrategy(input:Input){
  validateInput(input);
  const c=new Campaign(input.maximumDays);
  let outcome:Outcome;
  try{
    bootstrap(c,input);
    outcome=input.id==='planet-b'?marsStrategy(c,input):input.id==='money-retired'?earthStrategy(c,input):questionStrategy(c,input);
  }catch(e){
    if(!(e instanceof RunLimit))throw e;
    outcome={status:'horizon-reached',reason:e.message,blockers:[]};
    c.mark('Configured time limit',e.message+'; committed work remains in the saved game.');
  }
  return {campaign:c,outcome};
}
export function validateInput(input:Input){
  for(const [id,n] of Object.entries({maximumDays:input.maximumDays,robotExpansion:input.robotExpansion,factoryExpansion:input.factoryExpansion}))if(!Number.isSafeInteger(n)||n<=0)throw new Error(`Positive integer required: ${id}`);
  if(input.id==='42')for(const key of ['satellitesToDeploy','satellitesPerLoad','maximumParallelBatches'] as const)if(!Number.isSafeInteger(input[key])||input[key]!<=0)throw new Error(`Positive integer required: ${key}`);
  if(input.id==='42'&&input.satellitesPerLoad!>10)throw new Error('Question satellites are 10 t; a Starhauler carries at most ten.');
  if(input.id==='money-retired')for(const key of ['industrialVesselsToBuild','supportBlocksToAttempt'] as const)if(!Number.isSafeInteger(input[key])||input[key]!<=0)throw new Error(`Positive integer required: ${key}`);
  if(input.id==='planet-b'){
    if(!input.marsSeed)throw new Error('Mars seed manifest missing');
    const seed=Object.fromEntries(Object.entries(input.marsSeed).map(([id,q])=>[id,exact(q)]));
    if(ledgerMass(seed)>exact(30500))throw new Error('This staged descent-fuel policy is sized for at most 30.5 t; redesign the manifest and fuel plan together.');
  }
  if(!['42','planet-b','money-retired'].includes(input.id))throw new Error('Only implemented endings have executable strategies.');
}
