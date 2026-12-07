import { describe, expect, it } from 'vitest';
import { AutomaticCargo, CARGO_SLIDE_SECONDS, slideProgress } from './automaticCargo';
import { createInitialBeanstalkSystem } from './physics/initialState';
import { createTransferLaunch, getAvailableTransfers, resolveTransfer } from './gameLogic';
import { advanceTraffic, makeFlight } from './traffic';
import { solveTransferCorrection } from './physics/transferSolver';
import { WorldForecast } from './physics/forecast';

describe('automatic browser cargo crossings', () => {
  it('performs the old physical shift once, masks manual shifts, and reserves only the moving tether', () => {
    const state = createInitialBeanstalkSystem(); state.barbells[0].inner.upmassTons = 12;
    const oldAction = getAvailableTransfers(state).find(t => t.mode === 'cross-tether')!;
    const expected = resolveTransfer(state, oldAction).state;
    const cargo = new AutomaticCargo();
    const result = cargo.startReady(state, []);
    expect(result.state).toEqual(expected);
    expect(state.barbells[0].inner.upmassTons).toBe(12);
    expect(result.started).toHaveLength(1);
    expect(cargo.startReady(result.state, []).started).toHaveLength(0);
    expect(cargo.departures(result.state, []).every(t => t.mode !== 'cross-tether')).toBe(true);
    expect(cargo.departures(result.state, []).some(t => t.sourceBarbellId === 'stage-1' || t.targetBarbellId === 'stage-1')).toBe(false);
    expect(cargo.departures(result.state, []).some(t => t.sourceBarbellId === 'fleet-central-downmass-source')).toBe(true);
    expect(cargo.advance(CARGO_SLIDE_SECONDS / 2)).toBe(false);
    expect(slideProgress(cargo.slides[0])).toBeCloseTo(.5);
    expect(cargo.advance(CARGO_SLIDE_SECONDS / 2)).toBe(true);
    expect(cargo.departures(result.state, []).some(t => t.sourceBarbellId === 'stage-1' && t.kind === 'upmass')).toBe(true);
  });

  it('waits for an occupied exit and a committed flight before moving queued cargo', () => {
    const state = createInitialBeanstalkSystem();
    state.barbells[0].inner.upmassTons = 12; state.barbells[0].outer.upmassTons = 12;
    const cargo = new AutomaticCargo();
    expect(cargo.startReady(state, []).started).toHaveLength(0);
    state.barbells[0].outer.upmassTons = 0;
    const surface = getAvailableTransfers(createInitialBeanstalkSystem()).find(t => t.mode === 'source-load' && t.kind === 'upmass')!;
    const initial = createInitialBeanstalkSystem();
    const solution = solveTransferCorrection(initial, surface);
    const reserved = [makeFlight(createTransferLaunch(initial, surface, solution, 'reserved'), solution.relativeCatchSpeed!)];
    expect(cargo.startReady(state, reserved).started).toHaveLength(0);
    expect(cargo.startReady(state, []).started).toHaveLength(1);
  });

  it('serializes opposite cargo on one tether while allowing simultaneous crossings on other tethers', () => {
    const state = createInitialBeanstalkSystem();
    state.barbells[0].inner.upmassTons = 12; state.barbells[0].outer.downmassTons = 12;
    state.barbells[2].outer.downmassTons = 12;
    const cargo = new AutomaticCargo();
    const first = cargo.startReady(state, []);
    expect(first.started).toHaveLength(2);
    expect(first.started.filter(slide => slide.barbellId === 'stage-1')).toHaveLength(1);
    cargo.advance(CARGO_SLIDE_SECONDS);
    const second = cargo.startReady(first.state, []);
    expect(second.started).toHaveLength(1);
    expect(second.state.barbells[0].outer.upmassTons).toBe(12);
    expect(second.state.barbells[0].inner.downmassTons).toBe(12);
    expect(second.state.barbells[2].inner.downmassTons).toBe(12);
    cargo.reset(); expect(cargo.slides).toHaveLength(0);
  });

  it('moves real caught cargo without changing an unrelated committed catch or booking it twice', () => {
    let state = createInitialBeanstalkSystem();
    const surface = getAvailableTransfers(state).find(t => t.mode === 'source-load' && t.kind === 'upmass')!;
    const firstSolution = solveTransferCorrection(state, surface);
    const first = createTransferLaunch(state, surface, firstSolution, 'auto-cross-up');
    state = first.state;
    const fleet = getAvailableTransfers(state).find(t => t.mode === 'source-load' && t.kind === 'downmass')!;
    const secondSolution = solveTransferCorrection(state, fleet);
    const second = createTransferLaunch(state, fleet, secondSolution, 'auto-cross-down');
    expect(first.catchElapsedSeconds).toBeLessThan(second.catchElapsedSeconds);
    const flights = [makeFlight(first, firstSolution.relativeCatchSpeed!), makeFlight(second, secondSolution.relativeCatchSpeed!)];
    const caught = advanceTraffic(second.state, second.forecast, flights, first.catchElapsedSeconds + .01);
    const baseline = advanceTraffic(caught.state, caught.forecast, caught.flights, second.catchElapsedSeconds + .1 - caught.state.timeSeconds);
    const cargo = new AutomaticCargo();
    const shifted = cargo.startReady(caught.state, caught.flights);
    expect(shifted.started).toHaveLength(1);
    expect(shifted.state.barbells[0].outer.upmassTons).toBe(12);
    const result = advanceTraffic(shifted.state, new WorldForecast(shifted.state, caught.forecast.horizon), caught.flights, second.catchElapsedSeconds + .1 - shifted.state.timeSeconds);
    expect(result.completions).toEqual(baseline.completions);
    expect(result.completions).toHaveLength(1);
    expect(result.state.barbells[2]).toEqual(baseline.state.barbells[2]);
    cargo.advance(CARGO_SLIDE_SECONDS);
    const next = cargo.startReady(result.state, result.flights);
    expect(next.started.map(slide => slide.barbellId)).toEqual(['stage-3']);
    expect(next.state.barbells[2].inner.downmassTons).toBe(12);
    expect(next.state.barbells[0].outer.upmassTons).toBe(12);
    expect(result.costVBucks).toBe(baseline.costVBucks);
  });
});
