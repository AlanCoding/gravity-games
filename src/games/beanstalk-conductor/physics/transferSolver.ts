import { type BeanstalkSystemState, type EndpointKey, type PayloadState, type Vec2, add, cloneSystem, cross, dot, getBarbellMomentOfInertia, getEndpointState, getTotalBarbellMass, length, normalize, scale, stepSystem, sub, vec, } from './model';
import { createSurfaceLauncherState, getFleetCentralState } from './initialState';
export type TransferTarget = {
  sourceBarbellId: string;
  sourceEndpoint: EndpointKey;
  targetBarbellId: string;
  targetEndpoint: EndpointKey;
  destinationKind?: 'barbell-end' | 'fleet-central' | 'planet-disposal';
  kind: 'upmass' | 'downmass';
  massTons: number;
  durationSeconds: number;
};
export type TransferSolveResult = {
  deltaVelocity: Vec2;
  scalarCorrection: number;
  correctionMagnitude: number;
  missDistance: number;
  iterations: number;
  converged: boolean;
  catchElapsedSeconds?: number;
  releaseTimeSeconds?: number;
  relativeCatchSpeed?: number;
  horizonSeconds?: number;
  scalarBounds?: {
    low: number;
    high: number;
    reason?: string;
  };
  trace?: TransferSolveTraceEvent[];
  failureReason?: 'no-angular-crossing' | 'no-scalar-root' | 'retrograde-root';
};
export type TransferSolveTraceEvent = {
  phase: 'newton';
  iteration: number;
  scalarCorrection: number;
  missDistance: number;
  catchElapsedSeconds: number;
  converged: boolean;
};
const CIVIC_PRIME_SOURCE_ID = 'civic-prime-space-gun';
const FLEET_CENTRAL_SOURCE_ID = 'fleet-central-downmass-source';
export function simulateTransferError(state: BeanstalkSystemState, target: TransferTarget, deltaVelocity: Vec2, dt = 0.1): Vec2 {
  const endState = simulateTransfer(state, target, deltaVelocity, dt);
  const payload = endState.payloads.find(candidate => candidate.id === 'solver-payload');
  const targetBarbell = endState.barbells.find(barbell => barbell.id === target.targetBarbellId);
  if (!payload || !targetBarbell) {
    throw new Error('Transfer simulation lost payload or target barbell.');
  }
  const targetEndpoint = getEndpointState(targetBarbell, target.targetEndpoint);
  return sub(payload.position, targetEndpoint.position);
}
export function simulateTransfer(state: BeanstalkSystemState, target: TransferTarget, deltaVelocity: Vec2, dt = 0.1): BeanstalkSystemState {
  let simulated = cloneSystem(state);
  const source = getTransferSourceState(simulated, target);
  simulated.payloads.push(createPayloadFromSourceState('solver-payload', target, source, deltaVelocity));
  let remaining = target.durationSeconds;
  while (remaining > 0) {
    const step = Math.min(dt, remaining);
    simulated = stepSystem(simulated, step);
    remaining -= step;
  }
  return simulated;
}
export function vBuckCostFromCorrection(deltaVelocity: Vec2, massTons: number, rate = 1): number {
  return Math.round(length(deltaVelocity) * massTons * rate);
}
export function applyCorrectionMomentumToEndpoint(options: {
  state: BeanstalkSystemState;
  barbellId: string;
  endpoint: EndpointKey;
  deltaVelocity: Vec2;
  payloadMassTons: number;
}): BeanstalkSystemState {
  const next = cloneSystem(options.state);
  const barbell = next.barbells.find(candidate => candidate.id === options.barbellId);
  if (!barbell) {
    throw new Error(`Unknown barbell ${options.barbellId}.`);
  }
  const endpoint = getEndpointState(barbell, options.endpoint);
  const impulse = scale(options.deltaVelocity, -options.payloadMassTons);
  const totalMass = getTotalBarbellMass(barbell);
  const endpointOffset = sub(endpoint.position, barbell.center);
  const angularImpulse = cross(endpointOffset, impulse);
  const momentOfInertia = getBarbellMomentOfInertia(barbell);
  barbell.velocity = add(barbell.velocity, scale(impulse, 1 / Math.max(totalMass, 0.001)));
  if (momentOfInertia > 0) {
    barbell.angularVelocityRadPerSecond += angularImpulse / momentOfInertia;
  }
  return next;
}
export type TransferSourceState = {
  kind: 'barbell-end' | 'civic-prime-launcher' | 'fleet-central-source';
  position: Vec2;
  velocity: Vec2;
  tangentDirection: Vec2;
  progradeScalarOnly: boolean;
  requireProgradeResult: boolean;
  correctionBounds?: {
    low: number;
    high: number;
  };
};
export function getTransferSourceState(state: BeanstalkSystemState, target: TransferTarget): TransferSourceState {
  if (target.sourceBarbellId === CIVIC_PRIME_SOURCE_ID) {
    const launcher = createSurfaceLauncherState();
    const radial = normalize(launcher.position);
    return {
      kind: 'civic-prime-launcher',
      position: { ...launcher.position },
      velocity: { ...launcher.velocity },
      tangentDirection: normalize(vec(-radial.y, radial.x)),
      progradeScalarOnly: true,
      requireProgradeResult: true,
    };
  }
  if (target.sourceBarbellId === FLEET_CENTRAL_SOURCE_ID) {
    const station = getFleetCentralState({
      timeSeconds: state.timeSeconds,
      gravitationalParameter: state.gravitationalParameter,
    });
    return {
      kind: 'fleet-central-source',
      position: { ...station.position },
      velocity: { ...station.velocity },
      tangentDirection: normalize(station.velocity),
      progradeScalarOnly: false,
      requireProgradeResult: true,
      correctionBounds: {
        low: -length(station.velocity) + 0.000001,
        high: length(station.velocity),
      },
    };
  }
  const sourceBarbell = state.barbells.find(barbell => barbell.id === target.sourceBarbellId);
  if (!sourceBarbell) {
    throw new Error(`Unknown source barbell ${target.sourceBarbellId}.`);
  }
  const sourceEndpoint = getEndpointState(sourceBarbell, target.sourceEndpoint);
  return {
    kind: 'barbell-end',
    position: { ...sourceEndpoint.position },
    velocity: { ...sourceEndpoint.velocity },
    tangentDirection: getReleaseTangentDirection(sourceEndpoint.position),
    progradeScalarOnly: false,
    requireProgradeResult: true,
  };
}
export function createPayloadFromSourceState(id: string, target: TransferTarget, source: TransferSourceState, deltaVelocity: Vec2 = vec(0, 0)): PayloadState {
  return {
    id,
    kind: target.kind,
    massTons: target.massTons,
    position: { ...source.position },
    velocity: add(source.velocity, deltaVelocity),
  };
}
function getReleaseTangentDirection(position: Vec2): Vec2 {
  const radial = normalize(position);
  return vec(-radial.y, radial.x);
}
export function computePerigeeRadius(position: Vec2, velocity: Vec2, gravitationalParameter: number): number {
  return computeOrbitApsides(position, velocity, gravitationalParameter).perigeeRadius;
}
export function computeOrbitApsides(position: Vec2, velocity: Vec2, gravitationalParameter: number): {
  perigeeRadius: number;
  apogeeRadius: number;
  semiMajorAxis: number;
  eccentricity: number;
  specificAngularMomentum: number;
  specificEnergy: number;
} {
  const radius = length(position);
  const speedSq = dot(velocity, velocity);
  const h = cross(position, velocity);
  if (gravitationalParameter <= 0) {
    return {
      perigeeRadius: radius,
      apogeeRadius: radius,
      semiMajorAxis: radius,
      eccentricity: 0,
      specificAngularMomentum: h,
      specificEnergy: speedSq / 2,
    };
  }
  if (Math.abs(h) < 1e-9) {
    return {
      perigeeRadius: 0,
      apogeeRadius: Number.POSITIVE_INFINITY,
      semiMajorAxis: Number.POSITIVE_INFINITY,
      eccentricity: 1,
      specificAngularMomentum: h,
      specificEnergy: Number.POSITIVE_INFINITY,
    };
  }
  const energy = speedSq / 2 - gravitationalParameter / radius;
  const eccentricity = Math.sqrt(Math.max(0, 1 + (2 * energy * h * h) / (gravitationalParameter * gravitationalParameter)));
  const perigeeRadius = (h * h / gravitationalParameter) / (1 + eccentricity);
  const semiMajorAxis = energy < 0 ? -gravitationalParameter / (2 * energy) : Number.POSITIVE_INFINITY;
  const apogeeRadius = energy < 0
    ? semiMajorAxis * (1 + eccentricity)
    : Number.POSITIVE_INFINITY;
  return {
    perigeeRadius,
    apogeeRadius,
    semiMajorAxis,
    eccentricity,
    specificAngularMomentum: h,
    specificEnergy: energy,
  };
}
import { orbitalPeriod, propagateKepler, type OrbitalState } from './kepler';
import { WorldForecast, transferHorizon } from './forecast';
export type SolveOptions = {
  continuationOnly?: boolean;
  dt?: number;
  tolerance?: number;
  maxIterations?: number;
  maxSeconds?: number;
  searchLimit?: number;
  collectTrace?: boolean;
  forecast?: WorldForecast;
  seed?: TransferSolveResult;
};
export function destinationState(state: BeanstalkSystemState, target: TransferTarget): OrbitalState {
  if (target.destinationKind === 'fleet-central')
    return getFleetCentralState(state);
  const barbell = state.barbells.find(b => b.id === target.targetBarbellId);
  if (!barbell)
    throw new Error('Missing destination barbell.');
  return getEndpointState(barbell, target.targetEndpoint);
}
/** Position intercept in (tangential correction, flight time), using one shared target forecast. */
export function solveTransferCorrection(state: BeanstalkSystemState, target: TransferTarget, options: SolveOptions = {}): TransferSolveResult {
  if (target.destinationKind === 'planet-disposal')
    return solvePlanetDisposalCorrection(state, target, options);
  const source = getTransferSourceState(state, target);
  const horizon = options.forecast?.horizon ?? transferHorizon(state, target);
  const available = options.forecast ? options.forecast.current.timeSeconds + horizon - state.timeSeconds : horizon;
  const maxTime = Math.min(horizon, available, options.maxSeconds ?? Infinity);
  const limit = options.searchLimit ?? 80;
  const tangentMomentum = cross(source.position, source.tangentDirection);
  const progradeBound = tangentMomentum > 0 ? -cross(source.position, source.velocity) / tangentMomentum + 1e-7 : -limit;
  const low = Math.max(-limit, source.progradeScalarOnly ? 0 : -limit, progradeBound, source.correctionBounds?.low ?? -limit);
  const high = Math.min(limit, source.correctionBounds?.high ?? limit);
  const tolerance = options.tolerance ?? 0.001;
  const base: TransferSolveResult = { deltaVelocity: vec(0, 0), scalarCorrection: 0, correctionMagnitude: 0,
    missDistance: Infinity, iterations: 0, converged: false,
    releaseTimeSeconds: state.timeSeconds, horizonSeconds: horizon,
    scalarBounds: { low, high }, failureReason: 'no-scalar-root', trace: options.collectTrace ? [] : undefined };
  if (!Number.isFinite(horizon) || maxTime <= 0.05 || low > high)
    return base;
  const forecast = options.forecast ?? new WorldForecast(state, horizon, options.dt);
  const initial = (u: number): OrbitalState => ({ position: source.position, velocity: add(source.velocity, scale(source.tangentDirection, u)) });
  const error = (u: number, t: number) => {
    const p = propagateKepler(initial(u), state.gravitationalParameter, t);
    const destination = destinationState(forecast.sample(state.timeSeconds + t), target);
    return { difference: sub(p.position, destination.position), p, destination };
  };
  let best = base;
  const attempt = (seedU: number, seedT: number): TransferSolveResult | null => {
    let u = Math.max(low, Math.min(high, seedU));
    let t = Math.max(0.05, Math.min(maxTime, seedT));
    for (let i = 0; i < (options.maxIterations ?? 24); i++) {
      const e = error(u, t);
      const miss = length(e.difference);
      if (base.trace && base.trace.length < 2048)
        base.trace.push({ phase: 'newton', iteration: i, scalarCorrection: u, missDistance: miss, catchElapsedSeconds: t, converged: miss <= tolerance });
      if (!Number.isFinite(miss))
        return null;
      if (miss < best.missDistance)
        best = { ...base, scalarCorrection: u, deltaVelocity: scale(source.tangentDirection, u), correctionMagnitude: Math.abs(u), missDistance: miss, iterations: i + 1 };
      if (miss <= tolerance) {
        const launch = initial(u);
        const period = orbitalPeriod(launch, state.gravitationalParameter);
        // Never rescue a transfer on a later projectile revolution or through the planet.
        if (t >= period - 1e-6 || firstSurfaceEncounter(launch, state.gravitationalParameter, state.planetRadius, t) !== null)
          return null;
        return { ...base, converged: true, failureReason: undefined, scalarCorrection: u, deltaVelocity: scale(source.tangentDirection, u),
          correctionMagnitude: Math.abs(u), missDistance: miss, iterations: i + 1, catchElapsedSeconds: t,
          relativeCatchSpeed: length(sub(e.p.velocity, e.destination.velocity)) };
      }
      const du = 0.0001;
      const eu = error(u + du, t).difference;
      const ju = scale(sub(eu, e.difference), 1 / du);
      const jt = sub(e.p.velocity, e.destination.velocity);
      const det = cross(ju, jt);
      if (Math.abs(det) < 1e-10)
        return null;
      const changeU = -cross(e.difference, jt) / det;
      const changeT = -cross(ju, e.difference) / det;
      let accepted = false;
      for (let fraction = 1; fraction >= 1 / 128; fraction /= 2) {
        const nextU = u + changeU * fraction, nextT = t + changeT * fraction;
        if (nextU < low || nextU > high || nextT < 0.05 || nextT > maxTime)
          continue;
        if (length(error(nextU, nextT).difference) < miss) {
          u = nextU;
          t = nextT;
          accepted = true;
          break;
        }
      }
      if (!accepted)
        return null;
    }
    return null;
  };
  if (options.seed?.converged && options.seed.catchElapsedSeconds !== undefined) {
    const continued = attempt(options.seed.scalarCorrection, options.seed.catchElapsedSeconds);
    if (continued)
      return continued;
  }
  if (options.continuationOnly) return best;
  const sourceRadius = length(source.position), targetRadius = length(destinationState(state, target).position);
  const transferSpeed = state.gravitationalParameter > 0 ? Math.sqrt(state.gravitationalParameter * (2 / sourceRadius - 2 / (sourceRadius + targetRadius))) : length(source.velocity);
  const preferred = transferSpeed - dot(source.velocity, source.tangentDirection);
  const correctionSeeds = [0, preferred, preferred - 1, preferred + 1, low + (high - low) * 0.1, low + (high - low) * 0.3, low + (high - low) * 0.6];
  // Deterministic multi-start fallback. These are guesses, never permission to extend the horizon.
  let chosen: TransferSolveResult | null = null;
  for (const u of correctionSeeds) {
    for (let i = 1; i <= 12; i++) {
      const result = attempt(u, maxTime * i / 12);
      if (result && (!chosen || result.correctionMagnitude < chosen.correctionMagnitude))
        chosen = result;
    }
  }
  return chosen ?? best;
}
/** First surface encounter along this arc; an orbit's perigee alone is not a disposal. */
export function firstSurfaceEncounter(initial: OrbitalState, mu: number, radius: number, maxTime: number): number | null {
  if (mu <= 0)
    return null;
  const orbit = computeOrbitApsides(initial.position, initial.velocity, mu);
  if (orbit.perigeeRadius > radius + 1e-7)
    return null;
  const period = orbitalPeriod(initial, mu);
  let end = maxTime;
  if (Number.isFinite(period) && orbit.eccentricity > 1e-9) {
    const a = orbit.semiMajorAxis;
    const cosE = (1 - length(initial.position) / a) / orbit.eccentricity;
    const sinE = dot(initial.position, initial.velocity) / (Math.sqrt(mu * a) * orbit.eccentricity);
    const E = Math.atan2(sinE, cosE);
    let M = E - orbit.eccentricity * Math.sin(E);
    if (M < 0)
      M += 2 * Math.PI;
    let toPerigee = (2 * Math.PI - M) * period / (2 * Math.PI);
    if (toPerigee < 1e-7)
      toPerigee = period;
    end = Math.min(maxTime, toPerigee);
  }
  const altitude = (t: number) => length(propagateKepler(initial, mu, t).position) - radius;
  let left = 0;
  // Also handles unbound trajectories, for which there is no orbital period.
  for (let i = 1; i <= 64; i++) {
    const right = end * i / 64;
    if (altitude(right) <= 1e-7) {
      let lo = left, hi = right;
      for (let j = 0; j < 45; j++) {
        const mid = (lo + hi) / 2;
        if (altitude(mid) > 0)
          lo = mid;
        else
          hi = mid;
      }
      return hi;
    }
    left = right;
  }
  return null;
}
export function solvePlanetDisposalCorrection(state: BeanstalkSystemState, target: TransferTarget, options: SolveOptions = {}): TransferSolveResult {
  const source = getTransferSourceState(state, target);
  const horizon = options.forecast?.horizon ?? transferHorizon(state, target);
  const available = options.forecast ? options.forecast.current.timeSeconds + horizon - state.timeSeconds : horizon;
  const maxTime = Math.min(horizon, available, options.maxSeconds ?? Infinity);
  const base: TransferSolveResult = { deltaVelocity: vec(0, 0), scalarCorrection: 0, correctionMagnitude: 0, missDistance: Infinity, iterations: 0, converged: false, releaseTimeSeconds: state.timeSeconds, horizonSeconds: horizon, failureReason: 'no-scalar-root' };
  if (!Number.isFinite(horizon) || maxTime <= 0)
    return base;
  const initial = (u: number) => ({ position: source.position, velocity: add(source.velocity, scale(source.tangentDirection, u)) });
  const perigee = (u: number) => computePerigeeRadius(source.position, initial(u).velocity, state.gravitationalParameter);
  let u = 0;
  if (perigee(0) > state.planetRadius) {
    let low = -Math.min(options.searchLimit ?? 80, Math.max(0, dot(source.velocity, source.tangentDirection) - 1e-6)), high = 0;
    if (perigee(low) > state.planetRadius)
      return base;
    for (let i = 0; i < 60; i++) {
      const mid = (low + high) / 2;
      if (perigee(mid) > state.planetRadius)
        high = mid;
      else
        low = mid;
    }
    u = low;
  }
  const time = firstSurfaceEncounter(initial(u), state.gravitationalParameter, state.planetRadius, maxTime);
  if (time === null)
    return base;
  return { ...base, converged: true, failureReason: undefined, deltaVelocity: scale(source.tangentDirection, u), scalarCorrection: u, correctionMagnitude: Math.abs(u), missDistance: 0, catchElapsedSeconds: time };
}
