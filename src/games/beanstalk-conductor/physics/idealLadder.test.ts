import { describe, expect, it } from 'vitest';
import { createIdealLadder, createTerminalMatchedLadder, sampleIdealLadder, apsisTransfer } from './idealLadder';
import { createInitialBeanstalkSystem, getFleetCentralState } from './initialState';
import { add, scale, sub, length, getEndpointState, computeBarbellDerivative, cloneSystem, stepSystem, detachEndpointMassAsPayload } from './model';
import { propagateKepler } from './kepler';
import { WorldForecast } from './forecast';
import { planAutoplay } from '../autoplay';

class IdealForecast extends WorldForecast {
  constructor(private initial: ReturnType<typeof createIdealLadder>['state'], horizon: number) { super(initial, horizon, horizon); }
  override sample(time: number) { return sampleIdealLadder(this.initial, time); }
}

describe('ideal ladder calibration', () => {
  it('balances the actual two-endpoint gravity, whereas the live initial conditions do not', () => {
    const residual = (state: ReturnType<typeof createInitialBeanstalkSystem>) => state.barbells.map(b =>
      length(add(computeBarbellDerivative(b, state.gravitationalParameter).centerAcceleration,
        scale(b.center, b.angularVelocityRadPerSecond ** 2))));
    expect(Math.max(...residual(createIdealLadder().state))).toBeLessThan(1e-14);
    expect(Math.max(...residual(createInitialBeanstalkSystem()))).toBeGreaterThan(0.01);
  });

  it('matches position AND velocity for repeated passive windows in both directions on every link', () => {
    const { state, links } = createIdealLadder();
    for (const link of links) for (const down of [false, true]) {
      const sourceIndex = down ? link.to : link.from, destinationIndex = down ? link.from : link.to;
      const sourceKey = down ? 'inner' : 'outer', destinationKey = down ? 'outer' : 'inner';
      const source = state.barbells[sourceIndex], destination = state.barbells[destinationIndex];
      const relativeOmega = destination.angularVelocityRadPerSecond - source.angularVelocityRadPerSecond;
      const synodic = 2 * Math.PI / Math.abs(relativeOmega);
      let first = (Math.PI + source.angleRad - destination.angleRad - destination.angularVelocityRadPerSecond * link.flightSeconds) / relativeOmega;
      first = ((first % synodic) + synodic) % synodic;
      for (let cycle = 0; cycle < 4; cycle++) {
        const releaseTime = first + cycle * synodic;
        const release = getEndpointState(sampleIdealLadder(state, releaseTime).barbells[sourceIndex], sourceKey);
        const arrival = propagateKepler(release, state.gravitationalParameter, link.flightSeconds);
        const target = getEndpointState(sampleIdealLadder(state, releaseTime + link.flightSeconds).barbells[destinationIndex], destinationKey);
        expect(length(sub(arrival.position, target.position))).toBeLessThan(1e-8);
        expect(length(sub(arrival.velocity, target.velocity))).toBeLessThan(1e-9);
      }
    }
  });

  it('makes the real automatic planner find zero readings on all ideal links in both directions with a tight root tolerance', () => {
    const { state, links } = createIdealLadder();
    for (const link of links) for (const down of [false, true]) {
      const from = down ? link.to : link.from, to = down ? link.from : link.to;
      const source = state.barbells[from], destination = state.barbells[to];
      const difference = destination.angularVelocityRadPerSecond - source.angularVelocityRadPerSecond;
      const synodic = 2 * Math.PI / Math.abs(difference);
      let time = (Math.PI + source.angleRad - destination.angleRad - destination.angularVelocityRadPerSecond * link.flightSeconds) / difference;
      time = (time % synodic + synodic) % synodic;
      const loaded = sampleIdealLadder(state, time);
      // Tracer/control fixture: make cargo available without changing the calibrated endpoint masses.
      const key = down ? 'downmassTons' : 'upmassTons';
      loaded.barbells[from].dryMassTons -= 12;
      loaded.barbells[from].inner[key] = 12; loaded.barbells[from].outer[key] = 12;
      const plan = planAutoplay(loaded, [], down ? 'downmass' : 'upmass', {
        forecastFactory: (s, h) => new IdealForecast(s, h), solveTolerance: 1e-10,
      })!;
      expect(plan.target.sourceBarbellId).toBe(source.id);
      expect(plan.target.targetBarbellId).toBe(destination.id);
      expect(plan.releaseTime).toBe(time);
      expect(plan.solution?.correctionMagnitude).toBeLessThan(1e-7);
      expect(plan.solution?.relativeCatchSpeed).toBeLessThan(0.0001);
    }
  });

  it('preserves calibrated encounters with RK4 and converges under timestep refinement', () => {
    const { state, links } = createIdealLadder();
    const flight = links[0].flightSeconds;
    const release = getEndpointState(state.barbells[0], 'outer');
    const arrival = propagateKepler(release, state.gravitationalParameter, flight);
    const errorAt = (dt: number) => {
      let actual = cloneSystem(state);
      while (actual.timeSeconds < flight - 1e-9) actual = stepSystem(actual, Math.min(dt, flight - actual.timeSeconds));
      const target = getEndpointState(actual.barbells[1], 'inner');
      return { position: length(sub(target.position, arrival.position)), velocity: length(sub(target.velocity, arrival.velocity)) };
    };
    const coarse = errorAt(0.05), fine = errorAt(0.0125);
    expect(coarse.position).toBeLessThan(1e-7);
    expect(coarse.velocity).toBeLessThan(1e-7);
    expect(fine.position).toBeLessThan(coarse.position / 3);
    expect(fine.velocity).toBeLessThan(coarse.velocity / 3);
  });

  it('preserves the release velocity instantaneously but develops mass-dependent disturbance later', () => {
    const errors: number[] = [];
    for (const ratio of [10, 100, 1000]) {
      const { state } = createIdealLadder({ dryMassTons: 12 * ratio / 2 });
      const b = state.barbells[0];
      // Symmetric preload leaves the reference geometry and angular speed unchanged.
      b.inner.upmassTons = 12; b.outer.upmassTons = 12;
      const before = getEndpointState(b, 'outer');
      const release = detachEndpointMassAsPayload({ barbell: b, endpoint: 'outer', kind: 'upmass', massTons: 12, payloadId: 'probe' });
      expect(length(sub(release.payload.velocity, before.velocity))).toBeLessThan(1e-12);
      expect(length(sub(getEndpointState(release.barbell, 'outer').velocity, before.velocity))).toBeLessThan(1e-10);
      let control = cloneSystem(state), disturbed = cloneSystem(state);
      disturbed.barbells[0] = release.barbell;
      for (let step = 0; step < 400; step++) { control = stepSystem(control, 0.05); disturbed = stepSystem(disturbed, 0.05); }
      errors.push(length(sub(getEndpointState(control.barbells[0], 'outer').velocity, getEndpointState(disturbed.barbells[0], 'outer').velocity)));
    }
    expect(errors[0]).toBeGreaterThan(1e-4);
    expect(errors[1]).toBeLessThan(errors[0] / 5);
    expect(errors[2]).toBeLessThan(errors[1] / 5);
  });

  it('can solve the terminal-constrained geometry without pretending Fleet circularization is free', () => {
    const ladder = createTerminalMatchedLadder();
    const { state, surface } = ladder;
    const landing = propagateKepler({ position: { x: state.planetRadius, y: 0 }, velocity: { x: 0, y: surface.departureSpeed } }, state.gravitationalParameter, surface.flightSeconds);
    const bottom = getEndpointState(sampleIdealLadder(state, surface.flightSeconds).barbells[0], 'inner');
    expect(length(sub(landing.position, bottom.position))).toBeLessThan(1e-8);
    expect(length(sub(landing.velocity, bottom.velocity))).toBeLessThan(1e-9);
    const top = getEndpointState(sampleIdealLadder(state, ladder.fleetReleaseAt).barbells[2], 'outer');
    const arriving = propagateKepler(top, state.gravitationalParameter, ladder.fleetTransfer.flightSeconds);
    expect(length(arriving.position)).toBeCloseTo(ladder.fleetRadius, 8);
    expect(length(arriving.velocity)).toBeCloseTo(ladder.fleetTransfer.arrivalSpeed, 9);
    const station = getFleetCentralState({ timeSeconds: ladder.fleetReleaseAt + ladder.fleetTransfer.flightSeconds, phaseRad: ladder.fleetPhase, orbitRadius: ladder.fleetRadius });
    expect(length(sub(arriving.position, station.position))).toBeLessThan(1e-8);
    expect(length(sub(arriving.velocity, station.velocity))).toBeCloseTo(ladder.nominalFleetCircularization, 9);
    for (const link of ladder.links) {
      const release = getEndpointState(sampleIdealLadder(state, link.releaseAt).barbells[link.from], 'outer');
      const arrival = propagateKepler(release, state.gravitationalParameter, link.flightSeconds);
      const target = getEndpointState(sampleIdealLadder(state, link.releaseAt + link.flightSeconds).barbells[link.to], 'inner');
      expect(length(sub(arrival.position, target.position))).toBeLessThan(1e-8);
      expect(length(sub(arrival.velocity, target.velocity))).toBeLessThan(1e-9);
    }
    expect(ladder.nominalFleetCircularization).toBeGreaterThan(0);
  });

  it('keeps terminal infrastructure maneuvers distinct from zero nominal-error reporting', () => {
    const { state } = createIdealLadder();
    const inner = length(getEndpointState(state.barbells[0], 'inner').position);
    const nominal = apsisTransfer(state.planetRadius, inner, state.gravitationalParameter);
    const arrival = propagateKepler({ position: { x: state.planetRadius, y: 0 }, velocity: { x: 0, y: nominal.departureSpeed } }, state.gravitationalParameter, nominal.flightSeconds);
    expect(length(sub(arrival.position, { x: -inner, y: 0 }))).toBeLessThan(1e-8);
    expect(length(sub(arrival.velocity, { x: 0, y: -nominal.arrivalSpeed }))).toBeLessThan(1e-9);
    expect(nominal.departureSpeed).toBeGreaterThan(0);
    // A nominal arrival is not automatically velocity matched to the bottom tether.
    expect(Math.abs(nominal.arrivalSpeed - length(getEndpointState(state.barbells[0], 'inner').velocity))).toBeGreaterThan(0.1);
  });
});
