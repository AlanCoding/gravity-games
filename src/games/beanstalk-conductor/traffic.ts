import { getAvailableTransfers, quoteTransferCost, resolveCaughtTransfer, stepTransferToCatch, type TransferLaunch } from './gameLogic';
import { WorldForecast } from './physics/forecast';
import { type BeanstalkSystemState } from './physics/model';
import type { TransferTarget } from './physics/transferSolver';

export type TransferCompletion = {
  payloadId: string;
  arrivedAt: number;
  releaseDeltaV: number;
  releaseSpeed: number;
  catchSpeed: number;
  costVBucks: number;
};

export class CommittedInterceptError extends Error {
  constructor(payloadId: string, time: number) {
    super(`Committed intercept missed positional validation: ${payloadId} at t=${time.toFixed(6)}.`);
    this.name = 'CommittedInterceptError';
  }
}

export type Flight = { launch: TransferLaunch; costVBucks: number };
export function reservedTethers(target: TransferTarget): string[] {
  return [target.sourceBarbellId, target.targetBarbellId].filter(id => id.startsWith('stage-'));
}
export function conflictsWithFlight(target: TransferTarget, flights: Flight[]): boolean {
  const bodies = reservedTethers(target);
  return flights.some(flight => reservedTethers(flight.launch.target).some(id => bodies.includes(id)));
}
export function availableTrafficTransfers(state: BeanstalkSystemState, flights: Flight[]) {
  return getAvailableTransfers(state).filter(target => !conflictsWithFlight(target, flights));
}
export function makeFlight(launch: TransferLaunch, catchSpeed: number): Flight {
  return { launch, costVBucks: quoteTransferCost(launch.target, launch.correctionMagnitude, catchSpeed) };
}

/** Independent flights keep their committed tether trajectories, even across unrelated events. */
export function advanceTraffic(state: BeanstalkSystemState, forecast: WorldForecast, flights: Flight[], dt: number) {
  const end = state.timeSeconds + dt;
  const messages: string[] = [];
  const completions: TransferCompletion[] = [];
  let costVBucks = 0;
  let active = [...flights];
  while (state.timeSeconds < end - 1e-9) {
    const nextCatch = Math.min(...active.map(f => f.launch.releaseTimeSeconds + f.launch.catchElapsedSeconds));
    const time = Math.min(end, nextCatch);
    while (forecast.current.timeSeconds + forecast.dt <= time + 1e-9) forecast.advance();
    state = forecast.sample(time);
    state.payloads = [];
    const completed: Flight[] = [];
    active = active.map(flight => {
      const launch = flight.launch;
      const result = stepTransferToCatch(launch, time - launch.releaseTimeSeconds - launch.elapsedSeconds);
      if (result.missed) throw new CommittedInterceptError(launch.initialPayload.id, time);
      const reserved = reservedTethers(launch.target);
      state.barbells = state.barbells.map(b => reserved.includes(b.id) ? result.launch.state.barbells.find(p => p.id === b.id)! : b);
      state.payloads.push(result.launch.state.payloads[0]);
      const updated = { ...flight, launch: result.launch };
      if (result.caught) completed.push(updated);
      return updated;
    });
    for (const flight of completed) {
      const launch = flight.launch;
      const resolved = resolveCaughtTransfer(state, launch.target, launch.correctionMagnitude, launch.releaseSpeed, launch.initialPayload.id, flight.costVBucks);
      state = resolved.state;
      costVBucks += resolved.costVBucks;
      messages.push(`${resolved.message} Release Δv ${launch.correctionMagnitude.toFixed(2)} m/s (orbital speed ${launch.releaseSpeed.toFixed(2)} m/s). ${launch.target.destinationKind === 'planet-disposal' ? 'Impact' : 'Catch'} speed ${resolved.relativeCatchSpeed.toFixed(2)} m/s.`);
      completions.push({ payloadId: launch.initialPayload.id, arrivedAt: state.timeSeconds,
        releaseDeltaV: launch.correctionMagnitude, releaseSpeed: launch.releaseSpeed,
        catchSpeed: resolved.relativeCatchSpeed, costVBucks: resolved.costVBucks });
      active = active.filter(f => f.launch.initialPayload.id !== launch.initialPayload.id);
    }
    if (completed.length) forecast = new WorldForecast(state, forecast.horizon);
  }
  return { state, forecast, flights: active, costVBucks, messages, completions };
}
