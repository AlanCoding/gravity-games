import type { TransferOpportunity } from './gameLogic';
import { PHYSICS_STEP, type WorldForecast } from './physics/forecast';
import { cross, dot, length, type BeanstalkSystemState } from './physics/model';
import { destinationState, getTransferSourceState, solveTransferCorrection, type TransferSolveResult } from './physics/transferSolver';

/** Cheap phase estimate: no new forecast or root search. Only refine near an apsidal encounter. */
export function manualHandoffHint(state: BeanstalkSystemState, target: TransferOpportunity | undefined) {
  if (!target || target.mode !== 'transfer' || target.destinationKind === 'planet-disposal' || state.gravitationalParameter <= 0) return undefined;
  const source = getTransferSourceState(state, target), destination = destinationState(state, target);
  const r = length(source.position), R = length(destination.position), a = (r + R) / 2;
  const flight = Math.PI * Math.sqrt(a ** 3 / state.gravitationalParameter);
  const omega = cross(destination.position, destination.velocity) / R ** 2;
  const phase = Math.atan2(source.position.y, source.position.x) + Math.PI
    - Math.atan2(destination.position.y, destination.position.x) - omega * flight;
  if (Math.abs(Math.atan2(Math.sin(phase), Math.cos(phase))) > .04) return undefined;
  const correction = Math.sqrt(state.gravitationalParameter * (2 / r - 1 / a)) - dot(source.velocity, source.tangentDirection);
  return { flight, correction, step: PHYSICS_STEP / 4 };
}

export function solveManualHandoff(state: BeanstalkSystemState, target: TransferOpportunity, forecast: WorldForecast, seed?: TransferSolveResult) {
  const continued = solveTransferCorrection(state, target, { forecast, seed });
  const hint = manualHandoffHint(state, target);
  if (!hint) return continued;
  // A valid continuation can stay on an expensive branch through an ideal window.
  // Try just one physical seed nearby, never an additional multi-start search.
  const passive = solveTransferCorrection(state, target, { forecast, continuationOnly: true,
    seed: { ...continued, converged: true, scalarCorrection: hint.correction, catchElapsedSeconds: hint.flight } });
  return passive.converged && (!continued.converged || Math.hypot(passive.scalarCorrection, passive.relativeCatchSpeed ?? Infinity)
    < Math.hypot(continued.scalarCorrection, continued.relativeCatchSpeed ?? Infinity)) ? passive : continued;
}
