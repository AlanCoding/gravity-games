import { createIdealLadder, createTerminalMatchedLadder, sampleIdealLadder, apsisTransfer } from '../src/games/beanstalk-conductor/physics/idealLadder';
import { createInitialBeanstalkSystem } from '../src/games/beanstalk-conductor/physics/initialState';
import { add, scale, sub, length, getEndpointState, computeBarbellDerivative, cloneSystem, stepSystem, detachEndpointMassAsPayload } from '../src/games/beanstalk-conductor/physics/model';
import { propagateKepler } from '../src/games/beanstalk-conductor/physics/kepler';
import { WorldForecast } from '../src/games/beanstalk-conductor/physics/forecast';
import { computeOrbitApsides } from '../src/games/beanstalk-conductor/physics/transferSolver';
import { planAutoplay } from '../src/games/beanstalk-conductor/autoplay';

const calibrated = createIdealLadder();
const describe = (state: typeof calibrated.state) => state.barbells.map(b => {
  const inner = getEndpointState(b, 'inner'), outer = getEndpointState(b, 'outer');
  return { id: b.id, centerRadius: length(b.center), innerRadius: length(inner.position), outerRadius: length(outer.position),
    omega: b.angularVelocityRadPerSecond, length: b.length,
    equilibriumAccelerationError: length(add(computeBarbellDerivative(b, state.gravitationalParameter).centerAcceleration, scale(b.center, b.angularVelocityRadPerSecond ** 2))),
    passiveOuterApogee: computeOrbitApsides(outer.position, outer.velocity, state.gravitationalParameter).apogeeRadius };
});
class IdealForecast extends WorldForecast {
  constructor(private initial: typeof calibrated.state, horizon: number) { super(initial, horizon, horizon); }
  override sample(time: number) { return sampleIdealLadder(this.initial, time); }
}
const planner = [];
for (const link of calibrated.links) for (const down of [false, true]) {
  const from = down ? link.to : link.from, to = down ? link.from : link.to;
  const source = calibrated.state.barbells[from], destination = calibrated.state.barbells[to];
  const difference = destination.angularVelocityRadPerSecond - source.angularVelocityRadPerSecond;
  const synodic = 2 * Math.PI / Math.abs(difference);
  let time = (Math.PI + source.angleRad - destination.angleRad - destination.angularVelocityRadPerSecond * link.flightSeconds) / difference;
  time = (time % synodic + synodic) % synodic;
  const loaded = sampleIdealLadder(calibrated.state, time);
  const cargoKey = down ? 'downmassTons' : 'upmassTons';
  loaded.barbells[from].dryMassTons -= 12;
  loaded.barbells[from].inner[cargoKey] = 12; loaded.barbells[from].outer[cargoKey] = 12;
  for (const mode of ['analytical default tolerance', 'analytical tight tolerance', 'live integrator']) {
    const ideal = mode !== 'live integrator';
    const plan = planAutoplay(loaded, [], down ? 'downmass' : 'upmass', ideal ? { forecastFactory: (s,h) => new IdealForecast(s,h), solveTolerance: mode === 'analytical tight tolerance' ? 1e-10 : undefined } : {});
    planner.push({ route: `${source.id} -> ${destination.id}`, forecast: mode,
      releaseDelay: plan ? plan.releaseTime - time : null, chosenRoute: plan?.target.label,
      correction: plan?.solution?.scalarCorrection, catchSpeed: plan?.solution?.relativeCatchSpeed,
      missDistance: plan?.solution?.missDistance });
  }
}
const offGridState = sampleIdealLadder(calibrated.state, 2 * Math.PI / Math.abs(calibrated.state.barbells[1].angularVelocityRadPerSecond - calibrated.state.barbells[0].angularVelocityRadPerSecond) - 0.013);
offGridState.barbells[0].dryMassTons -= 12;
offGridState.barbells[0].inner.upmassTons = 12; offGridState.barbells[0].outer.upmassTons = 12;
const offGridPlan = planAutoplay(offGridState, [], 'upmass', { forecastFactory: (s,h) => new IdealForecast(s,h), solveTolerance: 1e-10 });
const offGrid = { passiveWindowInSeconds: 0.013, chosenRoute: offGridPlan?.target.label, chosenDelay: offGridPlan ? offGridPlan.releaseTime - offGridState.timeSeconds : null,
  correction: offGridPlan?.solution?.scalarCorrection, catchSpeed: offGridPlan?.solution?.relativeCatchSpeed };
const firstLink = calibrated.links[0];
const initialEndpoint = getEndpointState(calibrated.state.barbells[0], 'outer');
const arrival = propagateKepler(initialEndpoint, calibrated.state.gravitationalParameter, firstLink.flightSeconds);
const integration = [0.05,0.025,0.0125].map(dt => {
  let state = cloneSystem(calibrated.state);
  while(state.timeSeconds < firstLink.flightSeconds - 1e-9) state = stepSystem(state, Math.min(dt, firstLink.flightSeconds - state.timeSeconds));
  const target = getEndpointState(state.barbells[1], 'inner');
  return { dt, positionMiss: length(sub(arrival.position, target.position)), catchSpeed: length(sub(arrival.velocity, target.velocity)) };
});
const disturbances = [10, 160 / 12, 100, 1000].map(ratio => {
  const { state } = createIdealLadder({ dryMassTons: 12 * ratio / 2 });
  state.barbells[0].inner.upmassTons = 12; state.barbells[0].outer.upmassTons = 12;
  const released = detachEndpointMassAsPayload({ barbell: state.barbells[0], endpoint: 'outer', kind: 'upmass', massTons: 12, payloadId: 'probe' });
  let control = cloneSystem(state), disturbed = cloneSystem(state); disturbed.barbells[0] = released.barbell;
  for (let i = 0; i < 400; i++) { control = stepSystem(control, 0.05); disturbed = stepSystem(disturbed, 0.05); }
  return { dryBarbellToPayloadRatio: ratio, afterSeconds: 20,
    outerEndpointVelocityDifference: length(sub(getEndpointState(control.barbells[0], 'outer').velocity, getEndpointState(disturbed.barbells[0], 'outer').velocity)) };
});
const bottom = getEndpointState(calibrated.state.barbells[0], 'inner');
const surfaceTransfer = apsisTransfer(calibrated.state.planetRadius, length(bottom.position), calibrated.state.gravitationalParameter);
const terminalMatched = createTerminalMatchedLadder();
console.log(JSON.stringify({ liveGeometry: describe(createInitialBeanstalkSystem()), calibratedGeometry: describe(calibrated.state),
  terminalMatched: { geometry: describe(terminalMatched.state), surface: terminalMatched.surface, fleet: terminalMatched.fleetTransfer, fleetPhase: terminalMatched.fleetPhase, nominalFleetCircularization: terminalMatched.nominalFleetCircularization },
  links: calibrated.links, planner, offGrid, integration, disturbances,
  terminalExample: { nominalSurfaceLaunchSpeed: surfaceTransfer.departureSpeed, nominalArrivalSpeed: surfaceTransfer.arrivalSpeed,
    bottomEndpointSpeed: length(bottom.velocity), rawCatchMismatch: Math.abs(surfaceTransfer.arrivalSpeed - length(bottom.velocity)) } }, null, 2));
