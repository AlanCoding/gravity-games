/** Algebraic diagnostics only: no trajectory integration or dispatch simulation.
 * Run: npx vite-node tools/beanstalk_theory.ts
 */
import { createTerminalMatchedLadder } from '../src/games/beanstalk-conductor/physics/idealLadder';
import { attachPayloadToEndpoint, detachEndpointMassAsPayload, getEndpointState, computeBarbellDerivative, moveFillAcrossBarbell, getBarbellMomentOfInertia } from '../src/games/beanstalk-conductor/physics/model';

const nominal = createTerminalMatchedLadder();
const payloadMass = 12, dryMass = 1200, count = 3 * dryMass / payloadMass;
const earthTime = Math.sqrt((6_371_000 / 48) ** 3 * 12000 / 3.986004418e14);
const flights = [nominal.surface.flightSeconds, ...nominal.links.map(l => l.flightSeconds), nominal.fleetTransfer.flightSeconds];
const service = [0, 1, 2].map(i => flights[i] + flights[i + 1]);
const minimumLatency = flights.reduce((a, b) => a + b, 0);
const bottleneck = Math.max(...service);
const near = (actual: number, expected: number, tolerance = 1e-10) => {
  if (Math.abs(actual - expected) > tolerance) throw new Error(`Identity failed: ${actual} != ${expected}`);
};
const bodies = nominal.state.barbells.map(b => {
  b.dryMassTons = dryMass / 2;
  const endpoint = getEndpointState(b, 'inner');
  const loaded = attachPayloadToEndpoint({ barbell: b, endpoint: 'inner', payload: { id: 'algebra', kind: 'upmass', massTons: payloadMass, position: endpoint.position, velocity: endpoint.velocity } });
  const shifted = moveFillAcrossBarbell({ barbell: loaded, kind: 'upmass', from: 'inner', to: 'outer', massTons: payloadMass });
  const final = detachEndpointMassAsPayload({ barbell: shifted, endpoint: 'outer', kind: 'upmass', massTons: payloadMass, payloadId: 'out' }).barbell;
  const radius = Math.hypot(b.center.x, b.center.y);
  const loadedRadius = Math.hypot(loaded.center.x, loaded.center.y);
  const finalRadius = Math.hypot(final.center.x, final.center.y);
  const derivative = computeBarbellDerivative(loaded, nominal.state.gravitationalParameter);
  const radialAcceleration = (derivative.centerAcceleration.x * loaded.center.x + derivative.centerAcceleration.y * loaded.center.y) / loadedRadius;
  near(loaded.angularVelocityRadPerSecond, b.angularVelocityRadPerSecond);
  near(shifted.angularVelocityRadPerSecond, b.angularVelocityRadPerSecond);
  near(final.angularVelocityRadPerSecond, b.angularVelocityRadPerSecond);
  near(getBarbellMomentOfInertia(shifted) / getBarbellMomentOfInertia(loaded), 1);
  const inwardShift = payloadMass / (dryMass + payloadMass) * b.length;
  near(radius - finalRadius, inwardShift);
  near(Math.hypot(final.velocity.x, final.velocity.y), b.angularVelocityRadPerSecond * finalRadius);
  return { stage: b.id, perfectCatchRadialImbalanceFraction: radialAcceleration / (loaded.angularVelocityRadPerSecond ** 2 * loadedRadius) + 1,
    instantaneousCycleInwardShift: inwardShift, inwardShiftFraction: inwardShift / radius,
    shortTetherEccentricityEstimate: 3 * inwardShift / radius,
    shortTetherSemimajorAxisFractionEstimate: -4 * inwardShift / radius };
});
console.log(JSON.stringify({ assumptions: 'Fixed nominal apsidal flights; no preloaded cargo; whole-tether reservations. Bounds relax phase windows, loading disturbances, and cargo queues.',
  payloadMass, drySystemMass: 3 * dryMass, payoffJourneys: count,
  nominalFlightSeconds: flights, serviceSecondsPerJourney: service,
  firstJourneyLatencySeconds: minimumLatency,
  capacityBoundSeconds: count * bottleneck,
  capacityBoundEarthDays: count * bottleneck * earthTime / 86400,
  upwardOnlyStartupBoundSeconds: flights[0] + flights[1] + count * bottleneck,
  upwardOnlyStartupBoundEarthDays: (flights[0] + flights[1] + count * bottleneck) * earthTime / 86400,
  balancedSteadyUpwardPayoffEarthDays: 2 * count * bottleneck * earthTime / 86400,
  bodies }, null, 2));
