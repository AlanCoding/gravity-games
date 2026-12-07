import { describe, expect, it } from 'vitest';
import { acceptableAutoplaySolution, AutoplayCache, planAutoplay, transferKey } from './autoplay';
import { createInitialBeanstalkSystem } from './physics/initialState';
import { PHYSICS_STEP, WorldForecast, transferHorizon } from './physics/forecast';
import { solveTransferCorrection } from './physics/transferSolver';
import { createTransferLaunch, getAvailableTransfers } from './gameLogic';
import { makeFlight } from './traffic';

describe('fixed-grid auto-play', () => {
  it('finds a deterministic launch on a whole physics tick within the forecast', () => {
    const state=createInitialBeanstalkSystem();
    const first=planAutoplay(state,[],'upmass')!;
    const second=planAutoplay(state,[],'upmass')!;
    expect(first).toEqual(second);
    expect(first.target.sourceBarbellId).toBe('civic-prime-space-gun');
    expect(first.solution?.converged).toBe(true);
    const tick=first.releaseTime/PHYSICS_STEP;
    expect(tick).toBeCloseTo(Math.round(tick),8);
    const horizon=transferHorizon(state,first.target);
    expect(first.releaseTime+first.solution!.catchElapsedSeconds!).toBeLessThanOrEqual(horizon+1e-8);
    const now=solveTransferCorrection(state,first.target);
    expect(first.solution!.correctionMagnitude).toBeLessThanOrEqual(now.correctionMagnitude+1e-6);
    const forecast=new WorldForecast(state,horizon);
    const atRelease=forecast.sample(first.releaseTime);
    expect(createTransferLaunch(atRelease,first.target,first.solution).initialPayload.massTons).toBe(12);
  });
  it('advances loaded cargo before feeding more and respects in-flight reservations', () => {
    const state=createInitialBeanstalkSystem();
    state.barbells[1].inner.upmassTons=12;
    const move=planAutoplay(state,[],'downmass')!;
    expect(move.target.mode).toBe('cross-tether');
    expect(move.target.sourceBarbellId).toBe('stage-2');
    const source=getAvailableTransfers(state).find(t=>t.sourceBarbellId==='civic-prime-space-gun')!;
    const launch=createTransferLaunch(state,source);
    const planned=planAutoplay(launch.state,[makeFlight(launch,0)],'upmass')!;
    expect(planned.target.sourceBarbellId).toBe('stage-2');
  });
  it('can prefer downmass without requiring an impossible passive release from a fixed circular station', () => {
    const plan=planAutoplay(createInitialBeanstalkSystem(),[],'downmass')!;
    expect(plan.target.sourceBarbellId).toBe('fleet-central-downmass-source');
    const current=solveTransferCorrection(createInitialBeanstalkSystem(),plan.target);
    expect(plan.solution!.correctionMagnitude).toBeLessThanOrEqual(current.correctionMagnitude+1e-6);
    expect(plan.solution!.correctionMagnitude).toBeGreaterThan(0);
  });
});


describe('automatic launch quality gates', () => {
  it('rejects a converged but violent launch and rechecks the release correction', () => {
    const state = createInitialBeanstalkSystem();
    const plan = planAutoplay(state, [], 'upmass')!;
    const future = new WorldForecast(state, transferHorizon(state, plan.target)).sample(plan.releaseTime);
    const solution = plan.solution!;
    expect(acceptableAutoplaySolution(future, plan.target, solution)).toBe(true);
    expect(acceptableAutoplaySolution(future, plan.target, { ...solution, relativeCatchSpeed: 12 })).toBe(false);
    expect(acceptableAutoplaySolution(future, plan.target, { ...solution, deltaVelocity: { x: 1000, y: 1000 } })).toBe(false);
    const tether = { ...plan.target, mode: 'transfer' as const };
    expect(acceptableAutoplaySolution(future, tether, { ...solution, correctionMagnitude: 0.02 })).toBe(false);
    expect(acceptableAutoplaySolution(future, tether, { ...solution, correctionMagnitude: 0.001 })).toBe(true);
  });
});

describe('reusable planning forecasts', () => {
  it('retains a forecast and solved future points between unchanged searches', () => {
    const state = createInitialBeanstalkSystem();
    const cache = new AutoplayCache();
    const first = planAutoplay(state, [], 'upmass', { cache })!;
    const horizon = transferHorizon(state, first.target);
    const key = transferKey(first.target);
    const forecast = cache.forecast(state, horizon, key);
    const saved = cache.solutions.get(key)!;
    const oldSolutions = new Set(saved.values());
    const future = forecast.sample(2);
    const next = planAutoplay(future, [], 'upmass', { cache })!;
    expect(cache.forecast(future, horizon, key)).toBe(forecast);
    expect([...saved.values()].some(value => oldSolutions.has(value))).toBe(true);
    expect(next.releaseTime).toBeGreaterThanOrEqual(future.timeSeconds);
    expect(next.releaseTime + next.solution!.catchElapsedSeconds!).toBeLessThanOrEqual(future.timeSeconds + transferHorizon(future, next.target) + 1e-7);
    const atRelease = forecast.sample(next.releaseTime);
    const checked = solveTransferCorrection(atRelease, next.target, { forecast, seed: next.solution, continuationOnly: true });
    expect(acceptableAutoplaySolution(atRelease, next.target, checked)).toBe(true);
  });
  it('does not perform a multi-start search when launch continuation has no valid seed', () => {
    const state = createInitialBeanstalkSystem();
    const target = getAvailableTransfers(state).find(t => t.mode === 'source-load')!;
    expect(solveTransferCorrection(state, target, { continuationOnly: true }).converged).toBe(false);
    expect(solveTransferCorrection(state, target).converged).toBe(true);
  });
});
