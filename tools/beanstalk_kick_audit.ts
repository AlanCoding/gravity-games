/** Examine alternatives from an exactly verified pre-kick checkpoint. Numerical output is ignored. */
import { readFileSync, writeFileSync } from 'node:fs';
import { createTerminalMatchedLadder } from '../src/games/beanstalk-conductor/physics/idealLadder';
import { cloneSystem, add, scale, length, sub, type PayloadState } from '../src/games/beanstalk-conductor/physics/model';
import { getTransferSourceState, destinationState, solveTransferCorrection, computeOrbitApsides, type TransferSolveResult } from '../src/games/beanstalk-conductor/physics/transferSolver';
import { propagateKepler, orbitalPeriod } from '../src/games/beanstalk-conductor/physics/kepler';
import { transferHorizon } from '../src/games/beanstalk-conductor/physics/forecast';
import { ResearchForecast, rk4 } from '../src/games/beanstalk-conductor/research/dynamics';
import { nominalDuration, nominalThrow, catchResidual, nextWindow } from '../src/games/beanstalk-conductor/research/policy';
import type { ResearchEvent, ResearchResult } from '../src/games/beanstalk-conductor/research/experiment';
const dir='planning/beanstalk-conductor/sustainability/output/';
const run=JSON.parse(readFileSync(dir+'long-run.json','utf8')) as ResearchResult;
const nominal=createTerminalMatchedLadder();
for(const b of nominal.state.barbells)b.dryMassTons=run.config.ratio*6;
const captured=JSON.parse(readFileSync(dir+'kick-checkpoint.json','utf8'));
const checkpoint=cloneSystem(captured.checkpoint.state);
const state=checkpoint;
const first=captured.checkpoint.first as ResearchEvent;
const target=captured.checkpoint.plan.target;
const result:any={first,verifiedEvents:captured.verifiedEvents,state:checkpoint,target,alternatives:[]};
function describe(future:typeof state, solution:TransferSolveResult, forecast:ResearchForecast){
 const source=getTransferSourceState(future,target);
 const p:PayloadState={id:'audit',kind:target.kind,massTons:12,position:source.position,velocity:add(source.velocity,solution.deltaVelocity)};
 const duration=solution.catchElapsedSeconds!;
 const caught={...p,...propagateKepler(p,state.gravitationalParameter,duration)};
 const release=Math.abs(solution.scalarCorrection-nominalThrow(target,nominal));
 const capture=catchResidual(forecast.sample(future.timeSeconds+duration),target,caught,nominal).residual;
 let angle=0,prior=Math.atan2(p.position.y,p.position.x);
 for(let i=1;i<=128;i++){const q=propagateKepler(p,state.gravitationalParameter,duration*i/128);const a=Math.atan2(q.position.y,q.position.x);angle+=Math.atan2(Math.sin(a-prior),Math.cos(a-prior));prior=a;}
 return {releaseOrbit:future.timeSeconds/run.outerPeriod,waitSeconds:future.timeSeconds-checkpoint.timeSeconds,release,catch:capture,objective:Math.hypot(release,capture),flightSeconds:duration,projectilePeriod:orbitalPeriod(p,state.gravitationalParameter),revolutions:angle/(2*Math.PI),apsides:computeOrbitApsides(p.position,p.velocity,state.gravitationalParameter),miss:length(sub(caught.position,destinationState(forecast.sample(future.timeSeconds+duration),target).position)),scalar:solution.scalarCorrection};
}
// No mass events or outstanding flights occur between this plan's creation and release.
// Reverse RK4 only over that short coast to inspect the original heuristic window.
const planningHorizon=captured.checkpoint.plan.solution.horizonSeconds as number;
const planningTime=first.deadline!-planningHorizon;
let planningState=cloneSystem(checkpoint);
while(planningState.timeSeconds>planningTime+1e-9)planningState=rk4(planningState,-Math.min(run.config.dt,planningState.timeSeconds-planningTime));
let roundTrip=cloneSystem(planningState);
while(roundTrip.timeSeconds<checkpoint.timeSeconds-1e-9)roundTrip=rk4(roundTrip,Math.min(run.config.dt,checkpoint.timeSeconds-roundTrip.timeSeconds));
const roundTripPositionError=Math.max(...roundTrip.barbells.map((b,i)=>length(sub(b.center,checkpoint.barbells[i].center))));
if(roundTripPositionError>1e-5)throw new Error('Short reverse coast reconstruction inaccurate');
const window=nextWindow(planningState,target,nominal), width=Math.min(nominalDuration(target,nominal)/3,planningHorizon/8);
result.searchWindow={planningTime,planningHorizon,window,width,roundTripPositionError,relativeLow:planningTime+Math.max(0,window-width)-first.time,relativeHigh:planningTime+Math.min(planningHorizon-nominalDuration(target,nominal)*.5,window+width)-first.time};
console.log(JSON.stringify({searchWindow:result.searchWindow}));
const originalForecast=new ResearchForecast(checkpoint,first.deadline!-first.time,run.config.dt);
const originalSource=getTransferSourceState(checkpoint,target);
result.original=describe(checkpoint,{converged:true,scalarCorrection:first.rawRelease!,deltaVelocity:scale(originalSource.tangentDirection,first.rawRelease!),correctionMagnitude:first.releaseResidual!,catchElapsedSeconds:first.flightSeconds,iterations:0,missDistance:0},originalForecast);
if(result.original.miss>1e-6)throw new Error('Original kick does not reproduce from checkpoint');
console.log(JSON.stringify({verifiedEvents:result.verifiedEvents,original:result.original}));
// Keep both tethers loaded while waiting. Each future decision gets its own one-orbit
// forecast; no projectile is permitted to fly for several forecast horizons.
for(let pass=0;pass<=3;pass++){
 let at=cloneSystem(checkpoint);
 const until=checkpoint.timeSeconds+pass*run.outerPeriod;
 while(at.timeSeconds<until-1e-9)at=rk4(at,Math.min(run.config.dt,until-at.timeSeconds));
 const horizon=pass===0?first.deadline!-first.time:transferHorizon(at,target);
 const forecast=new ResearchForecast(at,horizon,run.config.dt);
 let best:any=null,bestAtExactTime:any=null,cappedBest:any=null,cappedAtExactTime:any=null;
 const nominalFlight=nominalDuration(target,nominal);
 for(let tick=0;tick<=80;tick++){
  const delay=(horizon-0.1)*tick/80;
  const future=forecast.sample(at.timeSeconds+delay);
  for(const flight of [nominalFlight,0.1*horizon,0.3*horizon,0.6*horizon,0.9*horizon]){
   const seed:TransferSolveResult={converged:true,scalarCorrection:0,deltaVelocity:{x:0,y:0},correctionMagnitude:0,catchElapsedSeconds:flight,iterations:0,missDistance:0};
   const solution=solveTransferCorrection(future,target,{forecast,seed,tolerance:1e-8,maxIterations:40,maxSeconds:horizon-delay});
   if(!solution.converged)continue;
   const candidate=describe(future,solution,forecast);
   if(!Number.isFinite(candidate.apsides.apogeeRadius))continue;
   if(!best || candidate.objective<best.objective)best=candidate;
   if(tick===0 && (!bestAtExactTime || candidate.objective<bestAtExactTime.objective))bestAtExactTime=candidate;
  }
 }
 // Explicit 1 m/s bound: rejected roots cannot silently fall back to expensive ones.
 for(let tick=0;tick<=160;tick++){
  const delay=(horizon-0.1)*tick/160;
  const future=forecast.sample(at.timeSeconds+delay);
  const solution=solveTransferCorrection(future,target,{forecast,tolerance:1e-8,maxIterations:40,maxSeconds:horizon-delay,searchLimit:1});
  if(solution.converged){const candidate=describe(future,solution,forecast);if(tick===0 && Number.isFinite(candidate.apsides.apogeeRadius))cappedAtExactTime=candidate; if(Number.isFinite(candidate.apsides.apogeeRadius) && (!cappedBest || candidate.objective<cappedBest.objective))cappedBest=candidate;}
 }
 const row={pass,horizon,cappedBest,cappedAtExactTime,nextWindow:nextWindow(at,target,nominal),best,bestAtExactTime};result.alternatives.push(row);console.log(JSON.stringify(row));
}
writeFileSync(dir+'kick-audit.json',JSON.stringify(result,null,2)+'\n');
