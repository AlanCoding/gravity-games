import { describe, expect, it } from 'vitest';
import { advanceTraffic, availableTrafficTransfers, conflictsWithFlight, makeFlight } from './traffic';
import { createInitialBeanstalkSystem } from './physics/initialState';
import { createTransferLaunch, getAvailableTransfers, quoteTransferCost, resolveTransfer } from './gameLogic';
import { solveTransferCorrection } from './physics/transferSolver';
import { WorldForecast } from './physics/forecast';

describe('independent traffic and promised prices', () => {
  it('keeps two payloads in flight and resolves each exactly once without reverting the other world state', () => {
    let state = createInitialBeanstalkSystem();
    const surface = getAvailableTransfers(state).find(t => t.sourceBarbellId === 'civic-prime-space-gun')!;
    const firstSolution = solveTransferCorrection(state,surface);
    const first = createTransferLaunch(state,surface,firstSolution,'cargo-1');
    state = first.state;
    const fleet = availableTrafficTransfers(state,[makeFlight(first,firstSolution.relativeCatchSpeed!)]).find(t => t.sourceBarbellId === 'fleet-central-downmass-source')!;
    expect(fleet).toBeDefined();
    const secondSolution = solveTransferCorrection(state,fleet);
    const second = createTransferLaunch(state,fleet,secondSolution,'cargo-2');
    expect(second.state.payloads.map(p=>p.id)).toEqual(['cargo-1','cargo-2']);
    const flights = [makeFlight(first,firstSolution.relativeCatchSpeed!),makeFlight(second,secondSolution.relativeCatchSpeed!)];
    const firstCatch = Math.min(first.catchElapsedSeconds,second.catchElapsedSeconds);
    const partial = advanceTraffic(second.state,second.forecast,flights,firstCatch+0.01);
    expect(partial.flights).toHaveLength(1);
    expect(partial.state.payloads).toHaveLength(1);
    expect(partial.messages).toHaveLength(1);
    const end = Math.max(first.catchElapsedSeconds,second.catchElapsedSeconds)+0.1;
    const final = advanceTraffic(partial.state,partial.forecast,partial.flights,end-partial.state.timeSeconds);
    expect(final.flights).toHaveLength(0);
    expect(final.state.payloads).toHaveLength(0);
    expect(final.state.barbells[0].inner.upmassTons).toBe(12);
    expect(final.state.barbells[2].outer.downmassTons).toBe(12);
    expect(final.costVBucks+partial.costVBucks).toBe(0);
    const later = advanceTraffic(final.state,final.forecast,final.flights,1);
    expect(later.messages).toHaveLength(0);
    expect(later.costVBucks).toBe(0);
  });

  it('reserves the vacated source and destination until catch but allows an unrelated tether shift', () => {
    const state=createInitialBeanstalkSystem();
    state.barbells[0].inner.downmassTons=12;
    state.barbells[1].inner.upmassTons=12;
    const disposal=getAvailableTransfers(state).find(t=>t.destinationKind==='planet-disposal')!;
    const solution=solveTransferCorrection(state,disposal);
    const launch=createTransferLaunch(state,disposal,solution,'trash');
    const flights=[makeFlight(launch,0)];
    expect(launch.state.barbells[0].inner.downmassTons).toBe(0);
    const actions=availableTrafficTransfers(launch.state,flights);
    expect(actions.some(t=>t.targetBarbellId==='stage-1')).toBe(false);
    const shift=actions.find(t=>t.sourceBarbellId==='stage-2'&&t.mode==='cross-tether')!;
    expect(shift).toBeDefined();
    expect(conflictsWithFlight(disposal,flights)).toBe(true);
    const shifted=resolveTransfer(launch.state,shift).state;
    const finished=advanceTraffic(shifted,new WorldForecast(shifted,launch.forecast.horizon),flights,launch.catchElapsedSeconds+0.1);
    expect(finished.state.barbells[1].outer.upmassTons).toBe(12);
    expect(conflictsWithFlight(disposal,finished.flights)).toBe(false);
  });

  it('books the displayed price unchanged at catch', () => {
    const state=createInitialBeanstalkSystem();
    state.barbells[0].inner.downmassTons=12;
    const target=getAvailableTransfers(state).find(t=>t.destinationKind==='planet-disposal')!;
    const solved=solveTransferCorrection(state,target);
    const quote=quoteTransferCost(target,solved.correctionMagnitude,solved.relativeCatchSpeed ?? 0);
    const launch=createTransferLaunch(state,target,solved,'priced-cargo');
    const result=advanceTraffic(launch.state,launch.forecast,[makeFlight(launch,solved.relativeCatchSpeed ?? 0)],launch.catchElapsedSeconds+0.1);
    expect(result.costVBucks).toBe(quote);
  });
  it('honors an adjacent transfer quote including its predicted catch cost', () => {
    let state=createInitialBeanstalkSystem();
    state.barbells[0].outer.upmassTons=12;
    const idle=new WorldForecast(state,10);
    for (let i=0;i<102;i++) state=idle.advance();
    const target=getAvailableTransfers(state).find(t=>t.sourceBarbellId==='stage-1'&&t.targetBarbellId==='stage-2')!;
    const solved=solveTransferCorrection(state,target);
    expect(solved.converged).toBe(true);
    const launch=createTransferLaunch(state,target,solved,'upmass');
    const flight=makeFlight(launch,solved.relativeCatchSpeed!);
    expect(flight.costVBucks).toBe(Math.round(solved.correctionMagnitude*12)+Math.round(solved.relativeCatchSpeed!*12));
    const result=advanceTraffic(launch.state,launch.forecast,[flight],launch.catchElapsedSeconds+0.01);
    expect(result.costVBucks).toBe(flight.costVBucks);
    expect(result.state.barbells[1].inner.upmassTons).toBe(12);
  });

});
