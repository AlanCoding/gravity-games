import { allowedByFeedBalance } from '../flow';
import { type BeanstalkSystemState, type PayloadState, length, sub, cross, normalize, rotate90, scale } from '../physics/model';
import { createTerminalMatchedLadder } from '../physics/idealLadder';
import { getFleetCentralState } from '../physics/initialState';
import { getTransferSourceState, destinationState, solveTransferCorrection, computeOrbitApsides, type TransferSolveResult } from '../physics/transferSolver';
import { propagateKepler } from '../physics/kepler';
import { transferHorizon } from '../physics/forecast';
import { type TransferOpportunity, getAvailableTransfers } from '../gameLogic';
import { reservedTethers } from '../traffic';
import { ResearchForecast } from './dynamics';

export type Nominal = ReturnType<typeof createTerminalMatchedLadder>;
export type ResearchFlight = { id: number; target: TransferOpportunity; payload: PayloadState; forecast: ResearchForecast; releaseTime: number; arrivalTime: number; deadline: number; releaseResidual: number; rawRelease: number; predictedCatch: number };
export type ResearchPlan = { target: TransferOpportunity; time: number; solution?: TransferSolveResult; deadline: number; objective: number; samples: number };

export function allowedTransfers(state: BeanstalkSystemState, flights: ResearchFlight[]) {
  const reserved = new Set(flights.flatMap(f=>reservedTethers(f.target)));
  return getAvailableTransfers(state).filter(t=>reservedTethers(t).every(id=>!reserved.has(id)));
}

export function nominalThrow(target: TransferOpportunity, nominal: Nominal) {
  if(target.sourceBarbellId === 'civic-prime-space-gun') return nominal.surface.departureSpeed;
  if(target.sourceBarbellId === 'fleet-central-downmass-source') return -nominal.nominalFleetCircularization;
  return 0;
}

export function nominalDuration(target: TransferOpportunity, nominal: Nominal) {
  if(target.sourceBarbellId === 'civic-prime-space-gun' || target.destinationKind === 'planet-disposal') return nominal.surface.flightSeconds;
  if(target.sourceBarbellId === 'fleet-central-downmass-source' || target.destinationKind === 'fleet-central') return nominal.fleetTransfer.flightSeconds;
  const from=Number(target.sourceBarbellId.slice(-1))-1, to=Number(target.targetBarbellId.slice(-1))-1;
  return nominal.links[Math.min(from,to)].flightSeconds;
}

/** Vector departure from the fixed nominal terminal encounter, with raw physical speeds retained separately. */
export function catchResidual(state: BeanstalkSystemState, target: TransferOpportunity, payload: PayloadState, nominal: Nominal) {
  const tangent=rotate90(normalize(payload.position));
  if(target.destinationKind==='planet-disposal') {
    return { residual: length(sub(payload.velocity,scale(tangent,nominal.surface.departureSpeed))), raw: length(payload.velocity) };
  }
  if(target.destinationKind==='fleet-central') {
    const relative=sub(payload.velocity,getFleetCentralState(state).velocity);
    return { residual:length(sub(relative,scale(tangent,-nominal.nominalFleetCircularization))),raw:length(relative) };
  }
  const relative=sub(payload.velocity,destinationState(state,target).velocity);
  return {residual:length(relative),raw:length(relative)};
}

/** Next local alignment estimate, without multi-orbit wobble scheduling. */
export function nextWindow(state: BeanstalkSystemState, target: TransferOpportunity, nominal: Nominal) {
  if(target.destinationKind==='planet-disposal') return 0;
  const source=getTransferSourceState(state,target), destination=destinationState(state,target);
  const ns=cross(source.position,source.velocity)/length(source.position)**2;
  const nt=cross(destination.position,destination.velocity)/length(destination.position)**2;
  const difference=nt-ns;
  if(Math.abs(difference)<1e-10) return Infinity;
  const thetaS=Math.atan2(source.position.y,source.position.x), thetaT=Math.atan2(destination.position.y,destination.position.x);
  const period=2*Math.PI/Math.abs(difference);
  let delay=(Math.PI+thetaS-thetaT-nt*nominalDuration(target,nominal))/difference;
  delay=(delay%period+period)%period;
  if(period-delay<1e-6 || delay<1e-6) delay=0;
  return delay;
}

export function planResearch(state: BeanstalkSystemState, flights: ResearchFlight[], nominal: Nominal, preferred: 'upmass'|'downmass', dt: number, frozen: boolean, netAdmittedTons?: number, releaseCap = Infinity): ResearchPlan | null {
  const available=allowedTransfers(state,flights).filter(t=>netAdmittedTons === undefined || allowedByFeedBalance(t,netAdmittedTons));
  const shift=available.find(t=>t.mode==='cross-tether');
  if(shift) return {target:shift,time:state.timeSeconds,deadline:state.timeSeconds,objective:0,samples:0};
  const rank=(t:TransferOpportunity)=>t.mode!=='source-load'?0:t.kind===preferred?1:2;
  available.sort((a,b)=>rank(a)-rank(b));
  for(const target of available) {
    const horizon=transferHorizon(state,target), nominalFlight=nominalDuration(target,nominal);
    if(!Number.isFinite(horizon) || horizon<=0 || horizon>10000) continue;
    const window=nextWindow(state,target,nominal);
    // Wait until the next nominal encounter fits the current one-orbit forecast; do not extend committed flights.
    if(!Number.isFinite(window) || window+nominalFlight>horizon) continue;
    const forecast=new ResearchForecast(state,horizon,dt,frozen?nominal.state:undefined);
    const width=Math.min(nominalFlight/3,horizon/8);
    const lo=Math.max(0,window-width),hi=Math.min(horizon-nominalFlight*0.5,window+width);
    let best:ResearchPlan|null=null, continuation:TransferSolveResult|undefined;
    const evaluated=new Map<number,{score:number;solution:TransferSolveResult}>();
    const evaluate=(delay:number)=>{
      delay=Math.max(lo,Math.min(hi,delay));
      const cached=evaluated.get(delay); if(cached)return cached.score;
      const future=forecast.sample(state.timeSeconds+delay);
      const u=nominalThrow(target,nominal);
      const seed:TransferSolveResult={converged:true,scalarCorrection:u,correctionMagnitude:Math.abs(u),deltaVelocity:{x:0,y:0},iterations:0,missDistance:0,catchElapsedSeconds:nominalFlight};
      let chosen:TransferSolveResult|undefined,score=Infinity;
      for(const guess of continuation?[seed,continuation]:[seed]) {
        const solved=solveTransferCorrection(future,target,{forecast,seed:guess,tolerance:1e-8,maxIterations:40,maxSeconds:horizon-delay,searchLimit:Number.isFinite(releaseCap)?Math.abs(u)+releaseCap:undefined});
        if(!solved.converged || !Number.isFinite(solved.catchElapsedSeconds)) continue;
        const source=getTransferSourceState(future,target);
        const payload:PayloadState={id:'candidate',kind:target.kind,massTons:target.massTons,position:source.position,velocity:{x:source.velocity.x+solved.deltaVelocity.x,y:source.velocity.y+solved.deltaVelocity.y}};
        const orbit=computeOrbitApsides(payload.position,payload.velocity,state.gravitationalParameter);
        if(!Number.isFinite(orbit.apogeeRadius))continue;
        const arrival=delay+solved.catchElapsedSeconds!;
        const caught={...payload,...propagateKepler(payload,state.gravitationalParameter,solved.catchElapsedSeconds!)};
        const release=Math.abs(solved.scalarCorrection-u),catchValue=catchResidual(forecast.sample(state.timeSeconds+arrival),target,caught,nominal).residual;
        if(release>releaseCap+1e-9)continue;
        const objective=Math.hypot(release,catchValue);
        if(objective<score) {score=objective;chosen=solved;}
      }
      if(chosen) {
        continuation=chosen;
        evaluated.set(delay,{score,solution:chosen});
        if(!best || score<best.objective-1e-8 || (Math.abs(score-best.objective)<=1e-8 && delay<best.time-state.timeSeconds)) {
          best={target,time:state.timeSeconds+delay,solution:chosen,deadline:state.timeSeconds+horizon,objective:score,samples:evaluated.size};
        }
      } else evaluated.set(delay,{score,solution:seed});
      return score;
    };
    // Check the exact nominal window first; avoid replacing a perfect encounter with numerical noise.
    if(evaluate(window)>1e-4) {
      const grid=Array.from({length:13},(_,i)=>lo+(hi-lo)*i/12);
      grid.forEach(evaluate);
      const minima=grid.map((t,i)=>({t,i,score:evaluated.get(t)?.score??Infinity})).filter(({i,score})=>Number.isFinite(score) && score<=(evaluated.get(grid[Math.max(0,i-1)])?.score??Infinity) && score<=(evaluated.get(grid[Math.min(12,i+1)])?.score??Infinity)).sort((a,b)=>a.score-b.score).slice(0,3);
      for(const minimum of minima) {
        let left=grid[Math.max(0,minimum.i-1)],right=grid[Math.min(12,minimum.i+1)];
        for(let i=0;i<18 && right-left>1e-4;i++) {
          const a=left+(right-left)/3,b=right-(right-left)/3;
          if(evaluate(a)<evaluate(b))right=b;else left=a;
        }
        evaluate((left+right)/2);
      }
    }
    if(best) { (best as ResearchPlan).samples=evaluated.size; return best; }
  }
  return null;
}
