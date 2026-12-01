import { WorldForecast, transferHorizon } from './physics/forecast';
import { propagateKepler } from './physics/kepler';
import {
  type BeanstalkSystemState,
  type EndpointKey,
  type Vec2,
  type PayloadState,
  attachPayloadToEndpoint,
  cloneSystem,
  dot,
  detachEndpointMassAsPayload,
  getEndpointState,
  length,
  moveFillAcrossBarbell,
  sub,
} from './physics/model';
import {
  createPayloadFromSourceState,
  getTransferSourceState,
  solveTransferCorrection,
  type TransferTarget,
  type TransferSolveResult,
} from './physics/transferSolver';
import {
  estimateCircularTransferTiming,
  type TransferTimingResult,
} from './physics/transferTiming';
import { DYNAMIC_MASS_TONS, getFleetCentralState } from './physics/initialState';

export type TransferOpportunity = TransferTarget & {
  label: string;
  mode: 'cross-tether' | 'source-load' | 'transfer';
};

export type TransferResolution = {
  state: BeanstalkSystemState;
  costVBucks: number;
  correctionMagnitude: number;
  releaseSpeed: number;
  deliveredTons: number;
  relativeCatchSpeed: number;
  altitudeError: number;
  message: string;
};

export type TransferLaunch = {
  state: BeanstalkSystemState;
  target: TransferTarget;
  correctionMagnitude: number;
  releaseSpeed: number;
  elapsedSeconds: number;
  forecast: WorldForecast;
  initialPayload: PayloadState;
  releaseTimeSeconds: number;
  catchElapsedSeconds: number;
};

export type TransferAvailabilityIssue = {
  reason: 'surface-launch-obstructed';
  message: string;
};

const DEFAULT_TRANSFER_SECONDS = 10;
const CIVIC_PRIME_SOURCE_ID = 'civic-prime-space-gun';
const FLEET_CENTRAL_SOURCE_ID = 'fleet-central-downmass-source';
const FLEET_CENTRAL_TARGET_ID = 'fleet-central';
const PLANET_DISPOSAL_TARGET_ID = 'civic-prime-disposal';
const UPMASS_REVENUE_PER_TON = 500;
const FLEET_CENTRAL_COLLISION_RADIUS = 10;

export type InfrastructureCollision = {
  kind: 'planet' | 'fleet-central';
  barbellId: string;
};

export class TransferSolveFailure extends Error {
  constructor(
    readonly reason: 'no-angular-crossing' | 'no-scalar-root' | 'retrograde-root' | 'unknown',
    readonly solveResult?: TransferSolveResult,
  ) {
    super('No valid release window is available.');
    this.name = 'TransferSolveFailure';
  }
}

export function getAvailableTransfers(state: BeanstalkSystemState): TransferOpportunity[] {
  const transfers: TransferOpportunity[] = [];
  const ordered = [...state.barbells].sort((a, b) => length(a.center) - length(b.center));
  const first = ordered[0];
  const last = ordered[ordered.length - 1];

  const civicPrimeUpmassTarget = first ? getEndpointsByRadius(first)[0] : null;
  if (first && civicPrimeUpmassTarget && first[civicPrimeUpmassTarget].upmassTons <= 0) {
    transfers.push({
      mode: 'source-load',
      sourceBarbellId: CIVIC_PRIME_SOURCE_ID,
      sourceEndpoint: 'outer',
      targetBarbellId: first.id,
      targetEndpoint: civicPrimeUpmassTarget,
      kind: 'upmass',
      massTons: DYNAMIC_MASS_TONS,
      durationSeconds: DEFAULT_TRANSFER_SECONDS,
      label: `launch ${DYNAMIC_MASS_TONS}-ton upmass from Civic Prime`,
    });
  }

  const fleetCentralDownmassTarget = last ? getEndpointsByRadius(last)[1] : null;
  if (last && fleetCentralDownmassTarget && last[fleetCentralDownmassTarget].downmassTons <= 0) {
    transfers.push({
      mode: 'source-load',
      sourceBarbellId: FLEET_CENTRAL_SOURCE_ID,
      sourceEndpoint: 'inner',
      targetBarbellId: last.id,
      targetEndpoint: fleetCentralDownmassTarget,
      kind: 'downmass',
      massTons: DYNAMIC_MASS_TONS,
      durationSeconds: DEFAULT_TRANSFER_SECONDS,
      label: `launch ${DYNAMIC_MASS_TONS}-ton downmass from Fleet Central`,
    });
  }

  for (let index = 0; index < ordered.length; index += 1) {
    const current = ordered[index];
    const nextOuter = ordered[index + 1];
    const nextInner = ordered[index - 1];
    const [lowerEndpoint, higherEndpoint] = getEndpointsByRadius(current);

    if (nextOuter && current[higherEndpoint].upmassTons > 0) {
      const targetEndpoint = getEndpointsByRadius(nextOuter)[0];
      if (nextOuter[targetEndpoint].upmassTons <= 0) {
        transfers.push({
          mode: 'transfer',
          sourceBarbellId: current.id,
          sourceEndpoint: higherEndpoint,
          targetBarbellId: nextOuter.id,
          targetEndpoint,
          kind: 'upmass',
          massTons: current[higherEndpoint].upmassTons,
          durationSeconds: DEFAULT_TRANSFER_SECONDS,
          label: `${current.id} upmass to ${nextOuter.id}`,
        });
      }
    }

    if (!nextOuter && current[higherEndpoint].upmassTons > 0) {
      transfers.push({
        mode: 'transfer',
        sourceBarbellId: current.id,
        sourceEndpoint: higherEndpoint,
        targetBarbellId: FLEET_CENTRAL_TARGET_ID,
        targetEndpoint: 'inner',
        destinationKind: 'fleet-central',
        kind: 'upmass',
        massTons: current[higherEndpoint].upmassTons,
        durationSeconds: DEFAULT_TRANSFER_SECONDS,
        label: `${current.id} upmass to Fleet Central`,
      });
    }

    if (current[lowerEndpoint].upmassTons > 0 && current[higherEndpoint].upmassTons <= 0) {
      transfers.push({
        mode: 'cross-tether',
        sourceBarbellId: current.id,
        sourceEndpoint: lowerEndpoint,
        targetBarbellId: current.id,
        targetEndpoint: higherEndpoint,
        kind: 'upmass',
        massTons: current[lowerEndpoint].upmassTons,
        durationSeconds: 0,
        label: `${current.id} upmass across tether`,
      });
    }

    if (nextInner && current[lowerEndpoint].downmassTons > 0) {
      const targetEndpoint = getEndpointsByRadius(nextInner)[1];
      if (nextInner[targetEndpoint].downmassTons <= 0) {
        transfers.push({
          mode: 'transfer',
          sourceBarbellId: current.id,
          sourceEndpoint: lowerEndpoint,
          targetBarbellId: nextInner.id,
          targetEndpoint,
          kind: 'downmass',
          massTons: current[lowerEndpoint].downmassTons,
          durationSeconds: DEFAULT_TRANSFER_SECONDS,
          label: `${current.id} downmass to ${nextInner.id}`,
        });
      }
    }

    if (!nextInner && current[lowerEndpoint].downmassTons > 0) {
      transfers.push({
        mode: 'transfer',
        sourceBarbellId: current.id,
        sourceEndpoint: lowerEndpoint,
        targetBarbellId: PLANET_DISPOSAL_TARGET_ID,
        targetEndpoint: 'outer',
        destinationKind: 'planet-disposal',
        kind: 'downmass',
        massTons: current[lowerEndpoint].downmassTons,
        durationSeconds: DEFAULT_TRANSFER_SECONDS,
        label: `${current.id} downmass disposal to Civic Prime`,
      });
    }

    if (current[higherEndpoint].downmassTons > 0 && current[lowerEndpoint].downmassTons <= 0) {
      transfers.push({
        mode: 'cross-tether',
        sourceBarbellId: current.id,
        sourceEndpoint: higherEndpoint,
        targetBarbellId: current.id,
        targetEndpoint: lowerEndpoint,
        kind: 'downmass',
        massTons: current[higherEndpoint].downmassTons,
        durationSeconds: 0,
        label: `${current.id} downmass across tether`,
      });
    }
  }

  return transfers.sort((a, b) => getTransferSourceRadius(state, a) - getTransferSourceRadius(state, b));
}

export function resolveTransfer(
  state: BeanstalkSystemState,
  target: TransferTarget,
): TransferResolution {
  if (target.sourceBarbellId === target.targetBarbellId) {
    const resolvedState = cloneSystem(state);
    replaceBarbell(resolvedState, moveEndpointFill({
      state: resolvedState,
      barbellId: target.sourceBarbellId,
      endpoint: target.sourceEndpoint,
      direction: -1,
      kind: target.kind,
      massTons: target.massTons,
    }));
    replaceBarbell(resolvedState, moveEndpointFill({
      state: resolvedState,
      barbellId: target.targetBarbellId,
      endpoint: target.targetEndpoint,
      direction: 1,
      kind: target.kind,
      massTons: target.massTons,
    }));
    return {
      state: resolvedState,
      costVBucks: 0,
      correctionMagnitude: 0,
      releaseSpeed: 0,
      deliveredTons: target.massTons,
      relativeCatchSpeed: 0,
      altitudeError: 0,
      message: `Tether shift complete: ${target.massTons.toFixed(0)} tons repositioned.`,
    };
  }

  const launch = createTransferLaunch(state, target);
  const caught = simulateToCatch(launch);
  return resolveCaughtTransfer(caught.state, target, launch.correctionMagnitude, launch.releaseSpeed);
}

export function getTransferAvailabilityIssue(
  _state: BeanstalkSystemState,
  _target: TransferTarget,
): TransferAvailabilityIssue | null {
  return null;
}

export function estimateTransferTiming(
  state: BeanstalkSystemState,
  transfer: TransferOpportunity,
): TransferTimingResult | null {
  if (transfer.mode !== 'transfer' || transfer.destinationKind) {
    return null;
  }
  const sourceBarbell = state.barbells.find(barbell => barbell.id === transfer.sourceBarbellId);
  const targetBarbell = state.barbells.find(barbell => barbell.id === transfer.targetBarbellId);
  if (!sourceBarbell || !targetBarbell) {
    return null;
  }
  return estimateCircularTransferTiming({
    gravitationalParameter: state.gravitationalParameter,
    sourcePosition: getEndpointState(sourceBarbell, transfer.sourceEndpoint).position,
    targetPosition: getEndpointState(targetBarbell, transfer.targetEndpoint).position,
  });
}

function isSourceLoad(target: TransferTarget): boolean {
  return target.sourceBarbellId === CIVIC_PRIME_SOURCE_ID || target.sourceBarbellId === FLEET_CENTRAL_SOURCE_ID;
}

export function createTransferLaunch(
  state: BeanstalkSystemState,
  target: TransferTarget,
  prediction?: TransferSolveResult,
  payloadId = 'active-payload',
): TransferLaunch {
  const launchState = cloneSystem(state);
  const solved = prediction ?? solveTransferCorrection(state, target);
  if (solved.releaseTimeSeconds !== state.timeSeconds) throw new Error('Stale firing solution.');
  if (!solved.converged) {
    throw new TransferSolveFailure(solved.failureReason ?? 'unknown', solved);
  }
  const source = getTransferSourceState(launchState, target);
  if (source.kind === 'barbell-end') {
    const sourceBarbell = launchState.barbells.find(barbell => barbell.id === target.sourceBarbellId);
    if (!sourceBarbell) {
      throw new Error('Transfer launch needs a source barbell.');
    }
    const detached = detachEndpointMassAsPayload({
      barbell: sourceBarbell,
      endpoint: target.sourceEndpoint,
      kind: target.kind,
      massTons: target.massTons,
      payloadId,
      deltaVelocity: solved.deltaVelocity,
    });
    replaceBarbell(launchState, detached.barbell);
    launchState.payloads.push(detached.payload);
  } else {
    launchState.payloads.push(createPayloadFromSourceState(payloadId, target, source, solved.deltaVelocity));
  }

  const payload = launchState.payloads.find(p => p.id === payloadId)!;
  return {
    state: launchState,
    target,
    correctionMagnitude: solved.correctionMagnitude,
    releaseSpeed: length(payload.velocity),
    elapsedSeconds: 0,
    forecast: new WorldForecast(launchState, solved.horizonSeconds ?? transferHorizon(state, target)),
    initialPayload: payload,
    releaseTimeSeconds: state.timeSeconds,
    catchElapsedSeconds: solved.catchElapsedSeconds!,
  };
}

export function stepTransferToCatch(
  launch: TransferLaunch,
  dt: number,
): { launch: TransferLaunch; caught: boolean; missed: boolean } {
  const elapsed = Math.min(launch.catchElapsedSeconds, launch.elapsedSeconds + dt);
  const time = launch.releaseTimeSeconds + elapsed;
  while (launch.forecast.current.timeSeconds + launch.forecast.dt <= time + 1e-9) launch.forecast.advance();
  const nextState = launch.forecast.sample(time);
  nextState.payloads = [{ ...launch.initialPayload, ...propagateKepler(launch.initialPayload, nextState.gravitationalParameter, elapsed) }];
  const due = elapsed >= launch.catchElapsedSeconds - 1e-8;
  const distance = launch.target.destinationKind === 'planet-disposal'
    ? Math.abs(length(nextState.payloads[0].position) - nextState.planetRadius)
    : length(sub(nextState.payloads[0].position, getTargetPosition(nextState, launch.target)));
  return { launch: { ...launch, state: nextState, elapsedSeconds: elapsed },
    caught: due && distance <= 0.01, missed: due && distance > 0.01 };
}

export function simulateToCatch(launch: TransferLaunch, options?: { dt?: number; maxSeconds?: number }): TransferLaunch {
  const maxSeconds = Math.min(options?.maxSeconds ?? launch.catchElapsedSeconds, launch.forecast.horizon);
  let current = launch;
  while (current.elapsedSeconds < maxSeconds - 1e-9) {
    const result = stepTransferToCatch(current, Math.min(options?.dt ?? 0.05, maxSeconds-current.elapsedSeconds));
    current=result.launch;
    if(result.caught)return current;
    if(result.missed)break;
  }
  throw new TransferSolveFailure('no-angular-crossing');
}

export function resolveCaughtTransfer(
  state: BeanstalkSystemState,
  target: TransferTarget,
  correctionMagnitude: number,
  releaseSpeed: number,
  payloadId = 'active-payload',
  promisedCost?: number,
): TransferResolution {
  const payload = state.payloads.find(candidate => candidate.id === payloadId);
  if (!payload) {
    throw new Error('Caught transfer needs active payload.');
  }

  if (target.destinationKind === 'fleet-central') {
    const station = getFleetCentralState({
      timeSeconds: state.timeSeconds,
      gravitationalParameter: state.gravitationalParameter,
    });
    const relativeCatchSpeed = length(sub(payload.velocity, station.velocity));
    const altitudeError = length(payload.position) - length(station.position);
    const resolvedState = cloneSystem(state);
    resolvedState.payloads = resolvedState.payloads.filter(candidate => candidate.id !== payloadId);
    const correctionCost = promisedCost === undefined ? Math.round(correctionMagnitude * target.massTons) : promisedCost + (target.destinationKind === 'fleet-central' ? target.massTons * UPMASS_REVENUE_PER_TON : 0);
    const revenue = target.massTons * UPMASS_REVENUE_PER_TON;
    return {
      state: resolvedState,
      costVBucks: correctionCost - revenue,
      correctionMagnitude,
      releaseSpeed,
      deliveredTons: target.massTons,
      relativeCatchSpeed,
      altitudeError,
      message: `Fleet Central accepted ${target.massTons.toFixed(0)} tons, +${revenue - correctionCost} vBucks.`,
    };
  }

  if (target.destinationKind === 'planet-disposal') {
    const resolvedState = cloneSystem(state);
    resolvedState.payloads = resolvedState.payloads.filter(candidate => candidate.id !== payloadId);
    const correctionCost = promisedCost ?? Math.round(correctionMagnitude * target.massTons);
    return {
      state: resolvedState,
      costVBucks: correctionCost,
      correctionMagnitude,
      releaseSpeed,
      deliveredTons: target.massTons,
      relativeCatchSpeed: length(payload.velocity),
      altitudeError: length(payload.position) - state.planetRadius,
      message: `Downmass disposed on Civic Prime: ${target.massTons.toFixed(0)} tons, -${correctionCost} vBucks.`,
    };
  }

  const targetBarbell = state.barbells.find(barbell => barbell.id === target.targetBarbellId);
  if (!targetBarbell) {
    throw new Error('Caught transfer needs target barbell.');
  }

  const targetEndpoint = getEndpointState(targetBarbell, target.targetEndpoint);
  const relativeCatchSpeed = length(sub(payload.velocity, targetEndpoint.velocity));
  const targetPosition = targetEndpoint.position;
  const altitudeError = length(payload.position) - length(targetPosition);
  const resolvedState = cloneSystem(state);
  resolvedState.payloads = resolvedState.payloads.filter(candidate => candidate.id !== payloadId);
  if (isSourceLoad(target)) {
    replaceBarbell(resolvedState, attachPayloadToEndpoint({ barbell: targetBarbell, endpoint: target.targetEndpoint, payload }));
    return {
      state: resolvedState,
      costVBucks: 0,
      correctionMagnitude,
      releaseSpeed,
      deliveredTons: target.massTons,
      relativeCatchSpeed,
      altitudeError,
      message: `Source transfer complete: ${target.massTons.toFixed(0)} tons received.`,
    };
  }
  replaceBarbell(resolvedState, attachPayloadToEndpoint({
    barbell: targetBarbell,
    endpoint: target.targetEndpoint,
    payload,
  }));

  const correctionCost = Math.round(correctionMagnitude * target.massTons);
  const catchCost = Math.round(relativeCatchSpeed * target.massTons);
  const costVBucks = promisedCost ?? correctionCost + catchCost;
  return {
    state: resolvedState,
    costVBucks,
    correctionMagnitude,
    releaseSpeed,
    deliveredTons: target.massTons,
    relativeCatchSpeed,
    altitudeError,
    message: `Transfer complete: ${target.massTons.toFixed(0)} tons moved, -${costVBucks} vBucks.`,
  };
}

function getTargetPosition(state: BeanstalkSystemState, target: TransferTarget): Vec2 {
  if (target.destinationKind === 'fleet-central') {
    return getFleetCentralState({
      timeSeconds: state.timeSeconds,
      gravitationalParameter: state.gravitationalParameter,
    }).position;
  }
  const targetBarbell = state.barbells.find(barbell => barbell.id === target.targetBarbellId);
  if (!targetBarbell) {
    throw new Error('Catch check needs target barbell.');
  }
  return getEndpointState(targetBarbell, target.targetEndpoint).position;
}

export function detectInfrastructureCollision(state: BeanstalkSystemState): InfrastructureCollision | null {
  const fleetCentral = getFleetCentralState({
    timeSeconds: state.timeSeconds,
    gravitationalParameter: state.gravitationalParameter,
  });

  for (const barbell of state.barbells) {
    const inner = getEndpointState(barbell, 'inner');
    const outer = getEndpointState(barbell, 'outer');
    if (distancePointToSegment({ x: 0, y: 0 }, inner.position, outer.position) <= state.planetRadius) {
      return { kind: 'planet', barbellId: barbell.id };
    }
    if (
      distancePointToSegment(fleetCentral.position, inner.position, outer.position)
      <= FLEET_CENTRAL_COLLISION_RADIUS
    ) {
      return { kind: 'fleet-central', barbellId: barbell.id };
    }
  }

  return null;
}

function getEndpointsByRadius(barbell: BeanstalkSystemState['barbells'][number]): [EndpointKey, EndpointKey] {
  const innerRadius = length(getEndpointState(barbell, 'inner').position);
  const outerRadius = length(getEndpointState(barbell, 'outer').position);
  return innerRadius <= outerRadius ? ['inner', 'outer'] : ['outer', 'inner'];
}

function getTransferSourceRadius(state: BeanstalkSystemState, transfer: TransferOpportunity): number {
  if (transfer.sourceBarbellId === CIVIC_PRIME_SOURCE_ID) {
    return state.planetRadius;
  }
  if (transfer.sourceBarbellId === FLEET_CENTRAL_SOURCE_ID) {
    return getFleetCentralState({
      timeSeconds: state.timeSeconds,
      gravitationalParameter: state.gravitationalParameter,
    }).orbitRadius;
  }
  const sourceBarbell = state.barbells.find(barbell => barbell.id === transfer.sourceBarbellId);
  return sourceBarbell
    ? length(getEndpointState(sourceBarbell, transfer.sourceEndpoint).position)
    : Number.POSITIVE_INFINITY;
}

function distancePointToSegment(point: Vec2, start: Vec2, end: Vec2): number {
  const segment = sub(end, start);
  const segmentLengthSq = dot(segment, segment);
  if (segmentLengthSq <= 0) {
    return length(sub(point, start));
  }
  const t = Math.max(0, Math.min(1, dot(sub(point, start), segment) / segmentLengthSq));
  const closest = {
    x: start.x + segment.x * t,
    y: start.y + segment.y * t,
  };
  return length(sub(point, closest));
}

function replaceBarbell(state: BeanstalkSystemState, replacement: BeanstalkSystemState['barbells'][number]): void {
  const index = state.barbells.findIndex(barbell => barbell.id === replacement.id);
  if (index < 0) {
    throw new Error(`Unknown barbell ${replacement.id}.`);
  }
  state.barbells[index] = replacement;
}

function moveEndpointFill(options: {
  state: BeanstalkSystemState;
  barbellId: string;
  endpoint: EndpointKey;
  direction: -1 | 1;
  kind: 'upmass' | 'downmass';
  massTons: number;
}): BeanstalkSystemState['barbells'][number] {
  const barbell = options.state.barbells.find(candidate => candidate.id === options.barbellId);
  if (!barbell) {
    throw new Error(`Unknown barbell ${options.barbellId}.`);
  }
  const parkingEndpoint: EndpointKey = options.endpoint === 'inner' ? 'outer' : 'inner';
  const parked = moveFillAcrossBarbell({
    barbell,
    kind: options.kind,
    from: options.endpoint,
    to: parkingEndpoint,
    massTons: options.direction < 0 ? options.massTons : 0,
  });
  const next = {
    ...parked,
    center: { ...parked.center },
    velocity: { ...parked.velocity },
    inner: { ...parked.inner },
    outer: { ...parked.outer },
  };
  const key = options.kind === 'upmass' ? 'upmassTons' : 'downmassTons';
  if (options.direction < 0) {
    next[parkingEndpoint][key] -= Math.min(next[parkingEndpoint][key], options.massTons);
  } else {
    next[options.endpoint][key] += options.massTons;
  }
  return next;
}

/** The same price is displayed before release and booked at arrival. */
export function quoteTransferCost(target: TransferTarget, correctionMagnitude: number, catchSpeed: number): number {
  if (isSourceLoad(target)) return 0;
  const releaseCost = Math.round(correctionMagnitude * target.massTons);
  if (target.destinationKind === 'fleet-central') return releaseCost - target.massTons * UPMASS_REVENUE_PER_TON;
  if (target.destinationKind === 'planet-disposal') return releaseCost;
  return releaseCost + Math.round(catchSpeed * target.massTons);
}
