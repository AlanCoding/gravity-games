import { performance } from 'node:perf_hooks';
import { acceptableAutoplaySolution, planAutoplay, transferKey, type AutoPlan } from '../src/games/beanstalk-conductor/autoplay';
import { RunLedger } from '../src/games/beanstalk-conductor/runLedger';
import { createInitialBeanstalkSystem } from '../src/games/beanstalk-conductor/physics/initialState';
import { PHYSICS_STEP, WorldForecast, transferHorizon } from '../src/games/beanstalk-conductor/physics/forecast';
import { solveTransferCorrection } from '../src/games/beanstalk-conductor/physics/transferSolver';
import { createTransferLaunch, detectInfrastructureCollision, resolveTransfer } from '../src/games/beanstalk-conductor/gameLogic';
import { advanceTraffic, availableTrafficTransfers, makeFlight, type Flight } from '../src/games/beanstalk-conductor/traffic';

const duration=Number(process.argv[2] ?? 600);
if(!Number.isFinite(duration)||duration<=0) throw new Error('Supply a positive simulation duration.');
let state=createInitialBeanstalkSystem();
let forecast=new WorldForecast(state,330);
let flights:Flight[]=[];
let plan:AutoPlan|null=null;
let retryAt=0;
let preferred:'upmass'|'downmass'='upmass';
let maxPlanningMs=0;
let endReason='time limit';
const ledger=new RunLedger();
while(state.timeSeconds<duration-1e-7) {
  const available=availableTrafficTransfers(state,flights);
  if(plan&&!available.some(t=>transferKey(t)===transferKey(plan!.target)))plan=null;
  if(!plan&&state.timeSeconds>=retryAt) {
    const started=performance.now();
    plan=planAutoplay(state,flights,preferred,{netAdmittedTons:ledger.flow().netAdmittedTons});
    maxPlanningMs=Math.max(maxPlanningMs,performance.now()-started);
    retryAt=state.timeSeconds+2;
  }
  if(plan&&state.timeSeconds+1e-7>=plan.releaseTime) {
    const target=plan.target;
    if(target.mode==='cross-tether') {
      state=resolveTransfer(state,target).state;
      forecast=new WorldForecast(state,forecast.horizon);
    } else {
      const horizon=transferHorizon(state,target);
      if(!Number.isFinite(horizon)){endReason='unbound tether';break;}
      forecast=new WorldForecast(state,horizon);
      const solution=solveTransferCorrection(state,target,{forecast,seed:plan.solution});
      if(acceptableAutoplaySolution(state,target,solution)) {
        const launch=createTransferLaunch(state,target,solution,`auto-${ledger.records.length+1}`);
        state=launch.state;forecast=launch.forecast;
        flights.push(makeFlight(launch,solution.relativeCatchSpeed ?? 0));
        ledger.recordLaunch(launch,target,solution.scalarCorrection,'auto');
        if(target.mode==='source-load')preferred=target.kind==='upmass'?'downmass':'upmass';
        console.log(JSON.stringify({event:'launch',time:state.timeSeconds,route:target.label,deltaV:solution.scalarCorrection,releaseSpeed:launch.releaseSpeed,planningSamples:plan.samples}));
      }
    }
    plan=null;retryAt=state.timeSeconds+PHYSICS_STEP;
  }
  const result=advanceTraffic(state,forecast,flights,PHYSICS_STEP);
  state=result.state;forecast=result.forecast;flights=result.flights;
  for(const completion of result.completions) {
    ledger.recordCatch(completion);
    console.log(JSON.stringify({event:'catch',...completion}));
  }
  if(result.completions.length){plan=null;retryAt=state.timeSeconds;}
  const collision=detectInfrastructureCollision(state);
  if(collision){endReason=`${collision.barbellId} hit ${collision.kind}`;break;}
}
if(ledger.records.length===0)throw new Error('Auto-play made no launches.');
console.log(JSON.stringify({event:'summary',endReason,time:state.timeSeconds,maxPlanningMs,...ledger.summary(),flow:ledger.flow()}));
