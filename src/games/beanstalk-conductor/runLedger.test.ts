import { describe, expect, it } from 'vitest';
import { RunLedger, transferReadout } from './runLedger';
import { createInitialBeanstalkSystem } from './physics/initialState';
import { createTransferLaunch, getAvailableTransfers } from './gameLogic';
import { solveTransferCorrection } from './physics/transferSolver';
import { advanceTraffic, makeFlight } from './traffic';

describe('run ledger', () => {
  it('keeps release readings and records both speeds at catch, exactly once', () => {
    const state=createInitialBeanstalkSystem();
    const target=getAvailableTransfers(state).find(t=>t.kind==='downmass')!;
    const solution=solveTransferCorrection(state,target);
    const launch=createTransferLaunch(state,target,solution,'cargo-1');
    const ledger=new RunLedger();
    const record=ledger.recordLaunch(launch,target,solution.scalarCorrection,'auto');
    const sticky=transferReadout(record);
    expect(sticky).toContain(`Release Δv ${solution.scalarCorrection.toFixed(2)}`);
    expect(sticky).toContain('In flight');
    expect(ledger.summary().inFlight).toBe(1);
    expect(ledger.summary().deliveredTons).toBe(0);
    const flight=makeFlight(launch,solution.relativeCatchSpeed!);
    const result=advanceTraffic(launch.state,launch.forecast,[flight],launch.catchElapsedSeconds+0.1);
    ledger.recordCatch(result.completions[0]);
    ledger.recordCatch(result.completions[0]);
    expect(ledger.summary().completed).toBe(1);
    expect(ledger.summary().inFlight).toBe(0);
    expect(ledger.summary().netVBucks).toBeCloseTo(-result.costVBucks,8);
    expect(transferReadout(record)).toContain(`Release Δv ${solution.scalarCorrection.toFixed(2)}`);
    expect(transferReadout(record)).toContain(`Catch ${result.completions[0].catchSpeed.toFixed(2)} m/s`);
    expect(result.messages[0]).toContain('Release Δv');
    expect(result.messages[0]).toContain('Catch speed');
  });
  it('handles ending an empty run without invented averages', () => {
    const summary=new RunLedger().summary();
    expect(summary.launched).toBe(0);
    expect(summary.meanDeltaV).toBeNull();
    expect(summary.meanCatchSpeed).toBeNull();
    expect(summary.netVBucks).toBe(0);
  });
});
