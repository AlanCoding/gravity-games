import { cloneSystem, getEndpointState, length, sub, add, scale, detachEndpointMassAsPayload, attachPayloadToEndpoint, moveFillAcrossBarbell, type PayloadState } from '../physics/model';
import { createTerminalMatchedLadder } from '../physics/idealLadder';
import { getTransferSourceState, solveTransferCorrection, destinationState } from '../physics/transferSolver';
import { propagateKepler } from '../physics/kepler';
import { detectInfrastructureCollision } from '../gameLogic';
import { reservedTethers } from '../traffic';
import { rk4, frozenState, ResearchForecast } from './dynamics';
import { planResearch, allowedTransfers, catchResidual, nominalThrow, type ResearchFlight, type ResearchPlan } from './policy';

export type ResearchConfig = { ratio: number; orbits: number; dt: number; control: 'live'|'frozen'|'unloaded'; wallSeconds: number; binOrbits?: number; feedPolicy?: 'fallback'|'balanced'; releaseCap?: number };
export type ResearchEvent = { time: number; event: 'launch'|'catch'|'shift'; id?: number; route: string; kind: string; releaseResidual?: number; rawRelease?: number; catchResidual?: number; rawCatch?: number; miss?: number; flightSeconds?: number; deadline?: number; destination?: string; samples?: number; sourceOrigin?: boolean; massTons?: number };
export type ResearchSnapshot = { time: number; outerOrbits: number; completed: number; launches: number; deliveredTons: number; disposedTons: number; inFlight: number; queuedTons: number; maxRadiusDrift: number; maxEndpointVelocityDrift: number; maxTiltRad: number; periodRms: number|null; periodReleaseRms: number|null; periodCatchRms: number|null; periodCompleted: number; maxCatchMiss: number; massBalanceError: number; admittedUpTons: number; admittedDownTons: number; netAdmittedTons: number; upmassBalanceError: number; downmassBalanceError: number; semiMajorAxes: { id: string; value: number|null }[] };
/** Audit restart at an action boundary with no committed flights. Keep original time and flow totals. */
export type ResearchRestart = { state: ReturnType<typeof createTerminalMatchedLadder>['state']; admittedUpTons: number; admittedDownTons: number; deliveredTons: number; disposedTons: number; launches: number; preferredSource: 'upmass'|'downmass' };
export type ResearchResult = { config: ResearchConfig; outerPeriod: number; endReason: string; elapsedWallSeconds: number; events: ResearchEvent[]; snapshots: ResearchSnapshot[]; attempts: number; emptySearches: number; maximumPlanningSeconds: number; lastCompletionTime: number|null; finalTime: number; reservationsChecked: number };
const rms=(values:number[])=>values.length?Math.sqrt(values.reduce((s,x)=>s+x*x,0)/values.length):null;
const key=(t:ResearchPlan['target'])=>[t.mode,t.sourceBarbellId,t.sourceEndpoint,t.targetBarbellId,t.targetEndpoint,t.kind].join(':');

export function runResearch(config: ResearchConfig, progress?: (time:number,completed:number)=>void, beforeAction?: (state: ReturnType<typeof createTerminalMatchedLadder>['state'], plan: ResearchPlan, flights: ResearchFlight[])=>boolean, restart?: ResearchRestart): ResearchResult {
  if(!(config.ratio>0 && config.orbits>0 && config.dt>0 && config.wallSeconds>0))throw new Error('Positive ratio, orbits, dt, and wallSeconds required.');
  if(config.releaseCap!==undefined && (!Number.isFinite(config.releaseCap) || config.releaseCap<0))throw new Error('Finite nonnegative release cap required.');
  const nominal=createTerminalMatchedLadder();
  for(const b of nominal.state.barbells)b.dryMassTons=config.ratio*12/2;
  let state=cloneSystem(restart?.state??nominal.state), flights:ResearchFlight[]=[],plan:ResearchPlan|null=null;
  const outerPeriod=2*Math.PI/nominal.state.barbells[2].angularVelocityRadPerSecond, end=config.orbits*outerPeriod;
  const binSize=(config.binOrbits??1)*outerPeriod;
  let nextSnapshot=(Math.floor(state.timeSeconds/binSize)+1)*binSize,nextSearch=state.timeSeconds,preferred:'upmass'|'downmass'=restart?.preferredSource??'upmass',id=restart?.launches??0,attempts=0,emptySearches=0,maximumPlanningSeconds=0,reservationsChecked=0;
  let admittedUpTons=restart?.admittedUpTons??0,admittedDownTons=restart?.admittedDownTons??0;
  let delivered=restart?.deliveredTons??0,disposed=restart?.disposedTons??0,fed=admittedUpTons+admittedDownTons,lastBinEvent=0,lastCompletionTime:number|null=null;
  let endReason='time limit';
  const events:ResearchEvent[]=[],snapshots:ResearchSnapshot[]=[];
  const started=performance.now();
  const snapshot=()=>{
    const reference=sampleReference(state.timeSeconds);
    const completed=events.filter(e=>e.event==='catch');
    const period=completed.slice(lastBinEvent);lastBinEvent=completed.length;
    const queued=state.barbells.reduce((sum,b)=>sum+b.inner.upmassTons+b.inner.downmassTons+b.outer.upmassTons+b.outer.downmassTons,0);
    const balance=fed-delivered-disposed-queued-flights.reduce((sum,f)=>sum+f.payload.massTons,0);
    const outstanding=(kind:'upmass'|'downmass')=>state.barbells.reduce((sum,b)=>sum+b.inner[`${kind}Tons`]+b.outer[`${kind}Tons`],0)+flights.filter(f=>f.payload.kind===kind).reduce((sum,f)=>sum+f.payload.massTons,0);
    const upmassBalanceError=admittedUpTons-delivered-outstanding('upmass');
    const downmassBalanceError=admittedDownTons-disposed-outstanding('downmass');
    if([balance,upmassBalanceError,downmassBalanceError].some(x=>Math.abs(x)>1e-7))throw new Error('Cargo mass accounting failed.');
    snapshots.push({time:state.timeSeconds,outerOrbits:state.timeSeconds/outerPeriod,completed:completed.length,launches:id,deliveredTons:delivered,disposedTons:disposed,inFlight:flights.length,queuedTons:queued,
      maxRadiusDrift:Math.max(...state.barbells.map((b,i)=>Math.abs(length(scale(add(getEndpointState(b,'inner').position,getEndpointState(b,'outer').position),0.5))-length(reference.barbells[i].center)))),
      maxEndpointVelocityDrift:Math.max(...state.barbells.flatMap((b,i)=>(['inner','outer'] as const).map(endpoint=>length(sub(getEndpointState(b,endpoint).velocity,getEndpointState(reference.barbells[i],endpoint).velocity))))),
      maxTiltRad:Math.max(...state.barbells.map(b=>Math.abs(Math.atan2(Math.sin(b.angleRad-Math.atan2(b.center.y,b.center.x)),Math.cos(b.angleRad-Math.atan2(b.center.y,b.center.x)))))),
      periodRms:rms(period.map(e=>Math.hypot(e.releaseResidual!,e.catchResidual!))),periodReleaseRms:rms(period.map(e=>e.releaseResidual!)),periodCatchRms:rms(period.map(e=>e.catchResidual!)),periodCompleted:period.length,
      maxCatchMiss:Math.max(0,...period.map(e=>e.miss!)),massBalanceError:balance,admittedUpTons,admittedDownTons,netAdmittedTons:admittedUpTons-admittedDownTons,upmassBalanceError,downmassBalanceError,
      // Instantaneous point-mass equivalent for the actual loaded center of mass.
      // The extended tether is not Keplerian: this diagnostic can vary even without cargo.
      semiMajorAxes:state.barbells.map(b=>{const inverseA=2/length(b.center)-(b.velocity.x*b.velocity.x+b.velocity.y*b.velocity.y)/state.gravitationalParameter;return {id:b.id,value:Math.abs(inverseA)<1e-15?null:1/inverseA};}) });
    progress?.(state.timeSeconds,completed.length);
  };
  function sampleReference(time:number) { return frozenState(nominal.state,nominal.state,time); }
  function applyFrozen() { if(config.control==='frozen')state=frozenState(nominal.state,state,state.timeSeconds); }
  snapshot();
  while(state.timeSeconds<end-1e-8) {
    if((performance.now()-started)/1000>config.wallSeconds){endReason='wall-clock budget';break;}
    if(!plan && state.timeSeconds>=nextSearch-1e-8 && config.control!=='unloaded') {
      const before=performance.now();attempts++;
      plan=planResearch(state,flights,nominal,preferred,config.dt,config.control==='frozen',config.feedPolicy==='balanced'?admittedUpTons-admittedDownTons:undefined,config.releaseCap);
      maximumPlanningSeconds=Math.max(maximumPlanningSeconds,(performance.now()-before)/1000);
      if(!plan)emptySearches++;
      nextSearch=state.timeSeconds+Math.min(5,outerPeriod/20);
    }
    if(plan && plan.time<=state.timeSeconds+1e-7) {
      if(beforeAction && !beforeAction(state,plan,flights)){endReason='audit checkpoint';break;}
      const target=plan.target;
      if(!allowedTransfers(state,flights).some(t=>key(t)===key(target)))throw new Error('Reservation changed before committed release.');
      const sourceIndex=state.barbells.findIndex(b=>b.id===target.sourceBarbellId);
      if(target.mode==='cross-tether') {
        state.barbells[sourceIndex]=moveFillAcrossBarbell({barbell:state.barbells[sourceIndex],kind:target.kind,from:target.sourceEndpoint,to:target.targetEndpoint,massTons:target.massTons});
        events.push({time:state.timeSeconds,event:'shift',route:target.label,kind:target.kind});
        applyFrozen();
      } else {
        const remaining=plan.deadline-state.timeSeconds;
        if(remaining<=0)throw new Error('Expired release deadline.');
        const prediction=new ResearchForecast(state,remaining,config.dt,config.control==='frozen'?nominal.state:undefined);
        const solved=solveTransferCorrection(state,target,{forecast:prediction,seed:plan.solution,tolerance:1e-8,maxIterations:40,maxSeconds:remaining,searchLimit:config.releaseCap===undefined?undefined:Math.abs(nominalThrow(target,nominal))+config.releaseCap});
        if(solved.converged && solved.catchElapsedSeconds!==undefined && Math.abs(solved.scalarCorrection-nominalThrow(target,nominal))<=(config.releaseCap??Infinity)+1e-9) {
          const payloadId=`research-${++id}`;
          let payload:PayloadState;
          if(sourceIndex>=0) {
            const detached=detachEndpointMassAsPayload({barbell:state.barbells[sourceIndex],endpoint:target.sourceEndpoint,kind:target.kind,massTons:target.massTons,payloadId,deltaVelocity:solved.deltaVelocity});
            payload=detached.payload;state.barbells[sourceIndex]=detached.barbell;
          } else {
            const source=getTransferSourceState(state,target);
            payload={id:payloadId,kind:target.kind,massTons:target.massTons,position:source.position,velocity:{x:source.velocity.x+solved.deltaVelocity.x,y:source.velocity.y+solved.deltaVelocity.y}};
            fed+=target.massTons;
            if(target.kind==='upmass')admittedUpTons+=target.massTons;else admittedDownTons+=target.massTons;
            if(config.feedPolicy==='balanced' && Math.abs(admittedUpTons-admittedDownTons)>12+1e-7)throw new Error('Balanced source admissions exceeded one payload.');
            preferred=target.kind==='upmass'?'downmass':'upmass';
          }
          applyFrozen();
          const releaseResidual=Math.abs(solved.scalarCorrection-nominalThrow(target,nominal));
          const forecast=new ResearchForecast(state,remaining,config.dt,config.control==='frozen'?nominal.state:undefined);
          const arrivalTime=state.timeSeconds+solved.catchElapsedSeconds;
          const landing={...payload,...propagateKepler(payload,state.gravitationalParameter,solved.catchElapsedSeconds)};
          flights.push({id,target,payload,forecast,releaseTime:state.timeSeconds,arrivalTime,deadline:plan.deadline,releaseResidual,rawRelease:solved.scalarCorrection,predictedCatch:catchResidual(forecast.sample(arrivalTime),target,landing,nominal).residual});
          events.push({time:state.timeSeconds,event:'launch',id,route:target.label,kind:target.kind,releaseResidual,rawRelease:solved.scalarCorrection,flightSeconds:solved.catchElapsedSeconds,deadline:plan.deadline,samples:plan.samples,sourceOrigin:sourceIndex<0,massTons:payload.massTons});
        } else {emptySearches++;nextSearch=state.timeSeconds+1;}
      }
      plan=null;
      // A successful action allows another independent tether to act at the same time.
      if(nextSearch>state.timeSeconds+1)nextSearch=state.timeSeconds;
      continue;
    }
    const nextCatch=Math.min(Infinity,...flights.map(f=>f.arrivalTime));
    const next=Math.min(end,nextSnapshot,nextCatch,plan?.time??(config.control==='unloaded'?end:nextSearch));
    if(next<=state.timeSeconds+1e-9)throw new Error('Research clock did not advance.');
    while(state.timeSeconds<next-1e-9) {
      const time=Math.min(next,state.timeSeconds+config.dt);
      state=config.control==='frozen'?frozenState(nominal.state,state,time):rk4(state,time-state.timeSeconds);
      const reserved=new Set<string>();
      for(const flight of flights) {
        const committed=flight.forecast.sample(time);
        for(const body of reservedTethers(flight.target)) {
          if(reserved.has(body))throw new Error('Two committed flights share a tether.');
          reserved.add(body);reservationsChecked++;
          const index=state.barbells.findIndex(b=>b.id===body);
          state.barbells[index]=committed.barbells[index];
        }
      }
      const collision=detectInfrastructureCollision(state);
      if(collision){endReason=`${collision.barbellId} hit ${collision.kind}`;break;}
      if(state.barbells.some(b=>!Number.isFinite(length(b.center)+length(b.velocity)))){endReason='nonfinite state';break;}
    }
    if(endReason!=='time limit')break;
    const due=flights.filter(f=>f.arrivalTime<=state.timeSeconds+1e-7);
    for(const flight of due) {
      const payload={...flight.payload,...propagateKepler(flight.payload,state.gravitationalParameter,flight.arrivalTime-flight.releaseTime)};
      const miss=flight.target.destinationKind==='planet-disposal'?Math.abs(length(payload.position)-state.planetRadius):length(sub(payload.position,destinationState(state,flight.target).position));
      if(miss>0.001){endReason=`committed catch missed (${miss})`;break;}
      if(flight.arrivalTime>flight.deadline+1e-7)throw new Error('Flight exceeded one-orbit deadline.');
      const speeds=catchResidual(state,flight.target,payload,nominal);
      if(Math.abs(speeds.residual-flight.predictedCatch)>1e-6)throw new Error('Committed catch velocity changed.');
      events.push({time:state.timeSeconds,event:'catch',id:flight.id,route:flight.target.label,kind:flight.target.kind,releaseResidual:flight.releaseResidual,rawRelease:flight.rawRelease,catchResidual:speeds.residual,rawCatch:speeds.raw,miss,destination:flight.target.destinationKind,massTons:payload.massTons});
      if(flight.target.destinationKind==='fleet-central')delivered+=payload.massTons;
      else if(flight.target.destinationKind==='planet-disposal')disposed+=payload.massTons;
      else {
        const index=state.barbells.findIndex(b=>b.id===flight.target.targetBarbellId);
        state.barbells[index]=attachPayloadToEndpoint({barbell:state.barbells[index],endpoint:flight.target.targetEndpoint,payload});
      }
      flights=flights.filter(f=>f.id!==flight.id);lastCompletionTime=state.timeSeconds;
      applyFrozen();
    }
    if(endReason!=='time limit')break;
    if(due.length){plan=null;nextSearch=state.timeSeconds;}
    if(state.timeSeconds>=nextSnapshot-1e-7){snapshot();nextSnapshot+=binSize;}
  }
  if(Math.abs(snapshots[snapshots.length-1].time-state.timeSeconds)>1e-8)snapshot();
  return {config,outerPeriod,endReason,elapsedWallSeconds:(performance.now()-started)/1000,events,snapshots,attempts,emptySearches,maximumPlanningSeconds,lastCompletionTime,finalTime:state.timeSeconds,reservationsChecked};
}
