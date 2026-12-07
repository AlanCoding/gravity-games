import { createGameplaySystem } from './gameplayInitialState';
import { describe, expect, it } from 'vitest';
import { createInitialBeanstalkSystem } from './initialState';
import { getAvailableTransfers, createTransferLaunch, stepTransferToCatch, resolveCaughtTransfer } from '../gameLogic';
import { cross, dot, length, sub, stepSystem, getSystemAngularMomentumAbout } from './model';
import { orbitalPeriod, propagateKepler } from './kepler';
import { PHYSICS_STEP, WorldForecast, transferHorizon } from './forecast';
import { destinationState, firstSurfaceEncounter, solveTransferCorrection } from './transferSolver';
describe('analytical orbits and rolling forecasts', () => {
  it.each([{ time: 7.8375, kind: 'downmass' }, { time: 16.225, kind: 'upmass' }])(
    'keeps a fractional $kind release consistent with its committed catch', ({time, kind}) => {
      const state = createGameplaySystem();
      state.barbells[1].inner.downmassTons = 12;
      state.barbells[0].outer.upmassTons = 12;
      const forecast = new WorldForecast(state, 200);
      const departure = forecast.sample(time);
      const target = getAvailableTransfers(departure).find(t => t.mode === 'transfer' && !t.destinationKind && t.kind === kind)!;
      const solution = solveTransferCorrection(departure, target, { forecast, maxSeconds: 60 });
      expect(solution.converged).toBe(true);
      const rebuilt = new WorldForecast(departure, forecast.horizon);
      const arrival = departure.timeSeconds + solution.catchElapsedSeconds!;
      expect(length(sub(destinationState(rebuilt.sample(arrival), target).position,
        destinationState(forecast.sample(arrival), target).position))).toBeLessThan(1e-6);
      for (const dt of [.0125, .05, .37]) {
        let launch = createTransferLaunch(departure, target, solution);
        let caught = false;
        while (!caught && launch.elapsedSeconds < launch.catchElapsedSeconds) {
          const result = stepTransferToCatch(launch, dt);
          expect(result.missed).toBe(false);
          launch = result.launch; caught = result.caught;
        }
        expect(caught).toBe(true);
        const destination = destinationState(launch.state, target);
        expect(length(sub(launch.state.payloads[0].velocity, destination.velocity)))
          .toBeCloseTo(solution.relativeCatchSpeed!, 6);
      }
    });

  it('returns to a circular starting state and reaches its quarter-orbit position', () => {
    const initial = { position: { x: 100, y: 0 }, velocity: { x: 0, y: 10 } };
    const mu = 10000, period = orbitalPeriod(initial, mu);
    expect(length(sub(propagateKepler(initial, mu, period).position, initial.position))).toBeLessThan(1e-8);
    const quarter = propagateKepler(initial, mu, period / 4);
    expect(quarter.position.x).toBeCloseTo(0, 7);
    expect(quarter.position.y).toBeCloseTo(100, 7);
  });
  it('conserves energy and angular momentum and reverses elliptic, parabolic and hyperbolic flight', () => {
    for (const speed of [7, Math.sqrt(200), 18]) {
      const initial = { position: { x: 100, y: 0 }, velocity: { x: 0, y: speed } }, mu = 10000;
      const future = propagateKepler(initial, mu, 150);
      expect(dot(future.velocity, future.velocity) / 2 - mu / length(future.position)).toBeCloseTo(speed * speed / 2 - mu / 100, 7);
      expect(cross(future.position, future.velocity)).toBeCloseTo(100 * speed, 7);
      const past = propagateKepler(future, mu, -150);
      expect(length(sub(past.position, initial.position))).toBeLessThan(1e-6);
    }
  });
  it('uses the longer departure/destination CM period in either direction', () => {
    const state = createInitialBeanstalkSystem();
    state.barbells[0].outer.upmassTons = 12;
    const target = getAvailableTransfers(state).find(t => t.sourceBarbellId === 'stage-1' && t.targetBarbellId === 'stage-2')!;
    const expected = orbitalPeriod({ position: state.barbells[1].center, velocity: state.barbells[1].velocity }, state.gravitationalParameter);
    expect(transferHorizon(state, target)).toBeCloseTo(expected, 8);
    expect(transferHorizon(state, { ...target, sourceBarbellId: 'stage-2', targetBarbellId: 'stage-1' })).toBeCloseTo(expected, 8);
  });
  it('rolls through buffer wraparound without changing the stored trajectory or extending the horizon', () => {
    let state = createInitialBeanstalkSystem();
    const forecast = new WorldForecast(state, 0.2);
    const saved = forecast.sample(0.15);
    for (let i = 0; i < 20; i++) {
      state = stepSystem(state, PHYSICS_STEP);
      expect(forecast.advance()).toEqual(state);
      expect(forecast.horizon).toBe(0.2);
    }
    expect(saved.timeSeconds).toBeCloseTo(0.15);
    expect(() => forecast.sample(forecast.current.timeSeconds + 0.21)).toThrow('outside forecast');
  });
  it('replays the predicted exact endpoint catch independently of playback frame size', () => {
    const state = createInitialBeanstalkSystem();
    const target = getAvailableTransfers(state).find(t => t.kind === 'downmass')!;
    const forecast = new WorldForecast(state, transferHorizon(state, target));
    const solution = solveTransferCorrection(state, target, { forecast });
    expect(solution.converged).toBe(true);
    for (const dt of [0.017, 0.05, 0.37]) {
      let launch = createTransferLaunch(state, target, solution);
      let caught = false;
      for (let i = 0; i < 30000 && !caught; i++) {
        const result = stepTransferToCatch(launch, dt);
        expect(result.missed).toBe(false);
        launch = result.launch;
        caught = result.caught;
      }
      expect(caught).toBe(true);
      const destination = destinationState(launch.state, target);
      expect(length(sub(launch.state.payloads[0].position, destination.position))).toBeLessThan(0.002);
      expect(launch.state.timeSeconds).toBeCloseTo(solution.catchElapsedSeconds!, 7);
      const before = getSystemAngularMomentumAbout(launch.state);
      const resolved = resolveCaughtTransfer(launch.state, target, launch.correctionMagnitude, launch.releaseSpeed);
      expect(getSystemAngularMomentumAbout(resolved.state)).toBeCloseTo(before, 6);
    }
  });
  it('rejects a false angular catch, stale preview, and a forecast too short for flight', () => {
    const state = createInitialBeanstalkSystem(), target = getAvailableTransfers(state).find(t => t.kind === 'downmass')!;
    const solution = solveTransferCorrection(state, target);
    const launch = createTransferLaunch(state, target, solution);
    launch.initialPayload = { ...launch.initialPayload, position: { x: 1000, y: 1000 } };
    expect(stepTransferToCatch(launch, launch.catchElapsedSeconds).missed).toBe(true);
    expect(() => createTransferLaunch({ ...state, timeSeconds: 1 }, target, solution)).toThrow('Stale');
    expect(solveTransferCorrection(state, target, { maxSeconds: 0.1 }).converged).toBe(false);
  });
  it('continues the solution family forward and backward using the same saved future', () => {
    const state = createInitialBeanstalkSystem(), target = getAvailableTransfers(state).find(t => t.kind === 'downmass')!;
    const forecast = new WorldForecast(state, transferHorizon(state, target));
    const first = solveTransferCorrection(state, target, { forecast });
    const next = solveTransferCorrection(forecast.sample(0.1), target, { forecast, seed: first });
    const reverse = solveTransferCorrection(state, target, { forecast, seed: next });
    expect(next.converged).toBe(true);
    expect(reverse.converged).toBe(true);
    expect(Math.abs(next.scalarCorrection - first.scalarCorrection)).toBeLessThan(0.1);
    expect(reverse.scalarCorrection).toBeCloseTo(first.scalarCorrection, 3);
    const late = forecast.sample(forecast.horizon - 0.01);
    expect(solveTransferCorrection(late, target, { forecast, seed: first }).converged).toBe(false);
  });
  it('rejects an impact outside the remaining buffer and finds the first physical surface encounter', () => {
    const initial = { position: { x: 100, y: 0 }, velocity: { x: 0, y: 7 } };
    const period = orbitalPeriod(initial, 10000);
    const hit = firstSurfaceEncounter(initial, 10000, 48, period);
    expect(hit).not.toBeNull();
    expect(length(propagateKepler(initial, 10000, hit!).position)).toBeCloseTo(48, 6);
    expect(firstSurfaceEncounter(initial, 10000, 48, hit! / 2)).toBeNull();
    const state = createInitialBeanstalkSystem();
    state.barbells[0].inner.downmassTons = 12;
    const target = getAvailableTransfers(state).find(t => t.destinationKind === 'planet-disposal')!;
    const forecast = new WorldForecast(state, transferHorizon(state, target));
    const late = forecast.sample(forecast.horizon - 0.01);
    expect(solveTransferCorrection(late, target, { forecast, maxSeconds: 100000 }).converged).toBe(false);
  });

});
