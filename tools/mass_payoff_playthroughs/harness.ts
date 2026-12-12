import {configureExpansionWorkflow} from '../../src/games/mass-payoff/runtime/expansion-workflows';
import {configureLunarWorkflow} from '../../src/games/mass-payoff/runtime/lunar-workflow';
import {configureEarthLogistics} from '../../src/games/mass-payoff/runtime/earth-logistics';
import {configureQuestionWorkflow} from '../../src/games/mass-payoff/runtime/question-workflow';
import {configureImportLedFreight} from '../../src/games/mass-payoff/runtime/freight-strategy';
import {configurePlanetBWorkflow,configureLaterSettlement,configureOrbitalGasSupply} from '../../src/games/mass-payoff/runtime/planet-b-workflow';
import {configureGrowingFreight} from '../../src/games/mass-payoff/runtime/growing-freight';
import {createReserve,createReduce,linkTargets,cancelTarget,validateTarget,type TargetMode} from '../../src/games/mass-payoff/runtime/targets';
import {configureLocationIndustry,configureHumanTarget} from '../../src/games/mass-payoff/runtime/targets';
import {configurePassengerService} from '../../src/games/mass-payoff/runtime/passenger-service';
import {setProductionCadence} from '../../src/games/mass-payoff/runtime/automation';
import {configureConstruction,configureSettlement} from '../../src/games/mass-payoff/runtime/construction-policy';
import {configureMarsService} from '../../src/games/mass-payoff/runtime/mars-service';
import {setSupply,type SupplyOrder} from '../../src/games/mass-payoff/runtime/supply';
import {deliveryOrder} from '../../src/games/mass-payoff/runtime/transport';
import {actionCounts} from './action-counts';
export {actionCounts} from './action-counts';
import {setGasPolicy} from '../../src/games/mass-payoff/runtime/venting';
/** Player-command campaigns. No inventory grants, edited clocks or fixture endings. */
import '../../src/games/mass-payoff/runtime/register';
import {createHash} from 'node:crypto';
import {initialWorld, atomic, totalMass, sourceMass, DAY, type World, type JourneyPlan} from '../../src/games/mass-payoff/runtime/state';
import {Q, exact, decimal, clone, type Ledger} from '../../src/games/mass-payoff/runtime/exact';
import {purchase} from '../../src/games/mass-payoff/runtime/materials';
import {startProduction, startInstruction, queueSolution, cancelBatch, running} from '../../src/games/mass-payoff/runtime/production';
import {launch, newSchedule} from '../../src/games/mass-payoff/runtime/transport';
import {advance, dateLabel} from '../../src/games/mass-payoff/runtime/engine';
import {fillVessels} from '../../src/games/mass-payoff/runtime/industry';
import {certifySupport, supportResidents, retireLegacy} from '../../src/games/mass-payoff/runtime/support';
import {locationItem} from '../../src/games/mass-payoff/runtime/automation';
import {prepareCrew,wakeCrew} from '../../src/games/mass-payoff/runtime/crew';
import {serialize, deserialize} from '../../src/games/mass-payoff/runtime/persistence';

export type Command =
  | {kind:'lunar-workflow'}
  | {kind:'expansion-workflow';goal:'islands'|'heliocentric-42'|'mercury'}
  | {kind:'earth-logistics'}
  | {kind:'orbital-gas-supply'}
  | {kind:'later-settlement';robots?:number}
  | {kind:'import-led-freight'}
  | {kind:'question-workflow'}
  | {kind:'planet-b-workflow'}
  | {kind:'reduce-target';location:string;name:string;composition:Ledger}
  | {kind:'growing-freight'}
  | {kind:'route-enabled';id:string;enabled:boolean}
  | {kind:'target-composition';location:string;id:string;composition:Ledger;mode?:TargetMode}
  | {kind:'target-enabled';location:string;id:string;enabled:boolean}
  | {kind:'construction-enabled';location:string;enabled:boolean}
  | {kind:'location-industry';location:string;preset?:string}
  | {kind:'human-target';location:string;population:number;permanent?:boolean}
  | {kind:'reserve';location:string;name:string;composition:Ledger;releaseAt:number}
  | {kind:'link-targets';from:string;to:string}
  | {kind:'cancel-target';id:string}
  | {kind:'passenger-service';count:number;days:number;releaseAt?:number}
  | {kind:'settlement-policy';location:string;target:number}
  | {kind:'production-cadence';seconds:number}
  | {kind:'construction-policy';location:string;preset:string}
  | {kind:'construction-amount';location:string;item:string;perScale:number}
  | {kind:'mars-service';rows:{item:string;priority:number;target:number}[];fleetLimit:number}
  | {kind:'route';plan:JourneyPlan;rules:{item:string;priority:number;target?:number;cap?:number}[];fleetLimit:number;priority?:number;minimumPayloadKg?:number;id?:string;trigger?:'full'|'interval'|'manual';interval?:number}
  | {kind:'supply';order:SupplyOrder}
  | {kind:'delivery';plan:JourneyPlan;totals:Ledger;fleetLimit:number}
  | {kind:'gas-policy'; location:string; material:string; keepKg:number|null}
  | {kind:'purchase'; item:string; quantity:number}
  | {kind:'produce'; location:string; recipe:string; count:number; buy:boolean; sequential?:boolean; lanes?:number; robotLimit?:number}
  | {kind:'solution'; location:string; item:string; quantity:number}
  | {kind:'advance'; seconds:number}
  | {kind:'launch'; plan:JourneyPlan}
  | {kind:'fill'; material:string; quantity:number; design:string}
  | {kind:'commercial-schedule'}
  | {kind:'commercial-enabled'; enabled:boolean}
  | {kind:'refurbishment-instruction'}
  | {kind:'processor'; location:string; recipe:string; count:number; buy:boolean; lanes?:number}
  | {kind:'support-residents'; location:string; group:string; count:number}
  | {kind:'certify'; location:string; group:string; blocks:number}
  | {kind:'prepare-crew'; group:string; count:number}
  | {kind:'auto'; location:string; item:string; enabled:boolean; recipes?:string[]}
  | {kind:'wake-crew'; location:string; berth:string; count:number}
  | {kind:'retire'}
  | {kind:'cancel'; job:string;tree?:boolean};

export function execute(w:World,c:Command):void {
  atomic(w,d=>{
    switch(c.kind){
      case 'expansion-workflow':configureExpansionWorkflow(d,c.goal);break;
      case 'lunar-workflow':configureLunarWorkflow(d);break;
      case 'reduce-target':createReduce(d,c.location,c.name,c.composition);break;
      case 'growing-freight':configureGrowingFreight(d);break;
      case 'route-enabled': {const s=d.schedules.find(s=>s.id===c.id);if(!s)throw new Error('Unknown route');s.enabled=c.enabled;break;}
      case 'target-composition': {const t=d.locationPlans?.[c.location]?.targets.find(t=>t.id===c.id)??d.schedules.find(s=>s.plan.origin===c.location&&s.target?.id===c.id)?.target;if(!t)throw new Error('Unknown target');t.composition=clone(c.composition);if(c.mode)t.mode=clone(c.mode);validateTarget(t);break;}
      case 'target-enabled': {const t=d.locationPlans?.[c.location]?.targets.find(t=>t.id===c.id);if(!t)throw new Error('Unknown target');t.enabled=c.enabled;break;}
      case 'construction-enabled': {const p=d.locationItems[`${c.location}|robot`]?.construction;if(!p)throw new Error('Unknown construction policy');p.enabled=c.enabled;break;}
      case 'location-industry':configureLocationIndustry(d,c.location,c.preset);break;
      case 'human-target':configureHumanTarget(d,c.location,c.population,c.permanent);break;
      case 'reserve':createReserve(d,c.location,c.name,c.composition,c.releaseAt);break;
      case 'link-targets':linkTargets(d,c.from,c.to);break;
      case 'cancel-target':cancelTarget(d,c.id);break;
      case 'question-workflow':configureQuestionWorkflow(d);break;
      case 'earth-logistics':configureEarthLogistics(d);break;
      case 'orbital-gas-supply':configureOrbitalGasSupply(d);break;
      case 'later-settlement':configureLaterSettlement(d,c.robots);break;
      case 'import-led-freight':configureImportLedFreight(d);break;
      case 'planet-b-workflow':configurePlanetBWorkflow(d);break;
      case 'passenger-service':configurePassengerService(d,c.count,c.days,c.releaseAt);break;
      case 'settlement-policy':configureSettlement(d,c.location,c.target);break;
      case 'construction-policy':configureConstruction(d,c.location,c.preset);break;
      case 'construction-amount':{const p=locationItem(d,c.location,'robot').construction;const row=p?.rows.find(r=>r.item===c.item);if(!p||!row||!Number.isFinite(c.perScale)||c.perScale<0)throw new Error('Choose a nonnegative construction composition amount');row.perScale=c.perScale;p.next=d.time;break;}
      case 'mars-service':configureMarsService(d,c.rows,c.fleetLimit);break;
      case 'route': {const id=c.id??newSchedule(d,c.plan,c.rules);const s=d.schedules.find(s=>s.id===id);if(!s)throw new Error('Unknown route');s.plan=clone(c.plan);s.rules=clone(c.rules);s.fleetLimit=c.fleetLimit;s.priority=c.priority??0;if(c.minimumPayloadKg!==undefined)s.minimumPayloadKg=c.minimumPayloadKg;if(c.trigger)s.trigger=c.trigger;if(c.interval!==undefined){if(!Number.isFinite(c.interval)||c.interval<=0)throw new Error('Invalid departure interval');s.interval=c.interval;s.next=d.time;}break;}
      case 'gas-policy': setGasPolicy(d,c.location,c.material,c.keepKg);break;
      case 'supply':setSupply(d,c.order);break;
      case 'production-cadence':setProductionCadence(d,c.seconds);break;
      case 'delivery':deliveryOrder(d,c.plan,c.totals,c.fleetLimit);break;
      case 'purchase': purchase(d,'earth',c.item,c.quantity);break;
      case 'produce': startProduction(d,c.location,c.recipe,c.count,c.buy,undefined,{sequential:c.sequential,lanes:c.lanes,robotLimit:c.robotLimit});break;
      case 'solution': queueSolution(d,c.location,c.item,c.quantity);break;
      case 'launch': launch(d,c.plan);break;
      case 'fill': fillVessels(d,'earth',c.design,c.material,c.quantity,true);break;
      case 'advance': {
        let left=c.seconds;
        do {const previous=left;left=advance(d,left);if(left&&left===previous)throw new Error('Event clock made no progress');} while(left);
        break;
      }
      case 'commercial-schedule': {
        newSchedule(d,{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{},buyInputs:true},[{item:'commercial-satellite',priority:100,cap:5*Q}]);
        d.schedules[d.schedules.length-1].priority=100;
        break;
      }
      case 'commercial-enabled': {
        for(const s of d.schedules)if(s.rules.some(r=>r.item==='commercial-satellite'))s.enabled=c.enabled;
        break;
      }
      case 'refurbishment-instruction': {
        const id=startInstruction(d,'earth','refurbish-starbarge',1,undefined,true);
        d.instructions.find(i=>i.id===id)!.priority=100;
        break;
      }
      case 'processor': startInstruction(d,c.location,c.recipe,c.count,undefined,c.buy,{lanes:c.lanes});break;
      case 'support-residents': supportResidents(d,c.location,c.count,c.group);break;
      case 'certify': certifySupport(d,c.location,c.blocks,c.group);break;
      case 'prepare-crew': prepareCrew(d,c.group,c.count);break;
      case 'auto': {const config=locationItem(d,c.location,c.item);config.autoEnabled=c.enabled;if(c.recipes)config.processes=c.recipes.map(recipe=>({recipe,enabled:true}));break;}
      case 'wake-crew': wakeCrew(d,c.location,c.berth,c.count);break;
      case 'retire': retireLegacy(d);break;
      case 'cancel': cancelBatch(d,c.job,c.tree);break;
    }
  });
}

export const hash=(w:World)=>createHash('sha256').update(serialize(w)).digest('hex');
export const accounting=(w:World)=>totalMass(w)-sourceMass(w);
export interface Entry {command:Command; before:string; after:string; error?:string; cashChangeUsd:string}
export interface Milestone {label:string; day:number; date:string; cashUsd:string|null; detail:string}
export class RunLimit extends Error {}
export class Campaign {
  world=initialWorld();
  readonly initialHash=hash(this.world);
  readonly initialMass=accounting(this.world);
  readonly trace:Entry[]=[];
  readonly milestones:Milestone[]=[];
  readonly built:Ledger={};
  readonly purchased:Ledger={};
  readonly shipped:Record<string,Ledger>={};
  readonly maximumSeconds:number;
  constructor(readonly maximumDays:number){this.maximumSeconds=exact(maximumDays)*DAY/Q;}
  act(command:Command,expectedFailure=false):string|undefined {
    const before=hash(this.world),cash=this.world.cash;
    let error:string|undefined;
    try {execute(this.world,command);} catch(e){error=(e as Error).message;}
    const after=hash(this.world);
    if(error&&after!==before)throw new Error(`Failed ${command.kind} mutated the world`);
    if(Math.abs(accounting(this.world)-this.initialMass)/this.initialMass>2e-12)throw new Error(`Mass conservation failed after ${command.kind}`);
    this.trace.push({command,before,after,error,cashChangeUsd:cash!==null&&this.world.cash!==null?signed(this.world.cash-cash):'retired'});
    if(error&&!expectedFailure)throw new Error(`${command.kind} at day ${Number(this.world.time)/86400}: ${error}`);
    if(!error&&expectedFailure)throw new Error(`Expected blocker no longer blocks: ${command.kind}. Review this campaign.`);
    if(!error&&command.kind==='purchase')this.purchased[command.item]=(this.purchased[command.item]??0)+command.quantity;
    if(!error&&command.kind==='launch'){
      const key=`${command.plan.origin} → ${command.plan.destination}`;
      const ledger=this.shipped[key]??={};
      for(const [id,q] of Object.entries(command.plan.cargo))ledger[id]=(ledger[id]??0)+q;
    }
    return error;
  }
  wait(seconds:number) {
    if(this.world.time+seconds>this.maximumSeconds){
      if(this.world.time<this.maximumSeconds)this.act({kind:'advance',seconds:this.maximumSeconds-this.world.time});
      throw new RunLimit(`Configured horizon of ${this.maximumDays} days reached`);
    }
    this.act({kind:'advance',seconds});
  }
  mark(label:string,detail:string) {
    this.milestones.push({label,day:Number(this.world.time)/86400,date:dateLabel(this.world.time),cashUsd:this.world.cash===null?null:decimal(this.world.cash),detail});
  }
  /** Wait for actual work, including intermediate instructions, without editing WIP. */
  finishJobs(location='earth',includeStanding=false) {
    for(let tries=0;tries<10000;tries++){
      const pending=this.world.instructions.filter(i=>i.location===location&&i.enabled&&i.remaining!==undefined);
      const jobs=this.world.batches.filter(j=>j.location===location&&(running(j)||j.status==='queued')&&(includeStanding||j.recipe!=='refurbish-starbarge'));
      if(!pending.length&&!jobs.length)return;
      this.wait(0);
      const active=this.world.batches.filter(running);
      if(!active.length)throw new Error(`Construction stopped: ${pending.map(i=>i.blocker).join('; ')} ${jobs.map(j=>j.pauseReason).join('; ')}`);
      const next=active.reduce((n,j)=>j.finish<n?j.finish:n,active[0].finish);
      this.wait(next-this.world.time);
    }
    throw new Error('Construction command limit reached');
  }
  verify(replayCommands=true) {
    const saved=serialize(this.world),loaded=deserialize(saved);
    if(hash(loaded)!==hash(this.world))throw new Error('Save changed on reload');
    const a=clone(this.world),b=loaded;
    execute(a,{kind:'advance',seconds:DAY});execute(b,{kind:'advance',seconds:DAY});
    if(hash(a)!==hash(b)||Math.abs(accounting(a)-this.initialMass)/this.initialMass>2e-12)throw new Error('Reload continuation diverged');
    if(replayCommands)replay(this.trace,hash(this.world));
    return {actions:actionCounts(this.trace),commands:this.trace.length,initialSha256:this.initialHash,finalSha256:hash(this.world),massRelativeError:Math.abs(accounting(this.world)-this.initialMass)/this.initialMass,replay:replayCommands?'identical':'pending',saveReload:'identical',oneDayContinuation:'identical',saveBytes:Buffer.byteLength(saved)};
  }
}
export function replay(trace:Entry[],expectedFinal?:string) {
  const w=initialWorld(),mass=accounting(w);
  for(const [index,entry] of trace.entries()){
    if(hash(w)!==entry.before)throw new Error(`Replay diverged before command ${index}`);
    let error:string|undefined;
    try{execute(w,entry.command);}catch(e){error=(e as Error).message;}
    if(error!==entry.error||hash(w)!==entry.after||Math.abs(accounting(w)-mass)/mass>2e-12)throw new Error(`Replay diverged at command ${index}`);
  }
  if(expectedFinal&&hash(w)!==expectedFinal)throw new Error('Replay final hash differs');
  return w;
}
function signed(q:number){return `${q<0?'-':''}${decimal(q<0?-q:q)}`;}
export const encode=(value:unknown)=>JSON.stringify(value,(_k,v)=>typeof v==='number'?`~${v}`:v,2)+'\n';
export const decode=(s:string)=>JSON.parse(s,(_k,v)=>typeof v==='string'&&/^~-?\d+$/.test(v)?Number(v.slice(1)):v);

