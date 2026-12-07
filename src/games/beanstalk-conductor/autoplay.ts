import { allowedByFeedBalance } from './flow';
import { availableTrafficTransfers, type Flight } from './traffic';
import { type TransferOpportunity } from './gameLogic';
import { PHYSICS_STEP, WorldForecast, transferHorizon } from './physics/forecast';
import { add, type BeanstalkSystemState } from './physics/model';
import { computeOrbitApsides, getTransferSourceState, solveTransferCorrection, type TransferSolveResult } from './physics/transferSolver';

export type AutoPlan = {
  target: TransferOpportunity;
  releaseTime: number;
  solution?: TransferSolveResult;
  samples: number;
};

export function transferKey(target: TransferOpportunity): string {
  return [target.mode, target.sourceBarbellId, target.sourceEndpoint, target.targetBarbellId, target.targetEndpoint, target.kind].join(':');
}

export const MAX_AUTOPLAY_TETHER_DELTA_V = 0.01;
export const MAX_AUTOPLAY_CATCH_SPEED = 5;

/** Quality gates apply both to the search and to the actual launch-time revalidation. */
export function acceptableAutoplaySolution(state: BeanstalkSystemState, target: TransferOpportunity, solution: TransferSolveResult, enforceDeltaV = true): boolean {
  if (!solution.converged) return false;
  if (enforceDeltaV && target.mode !== 'source-load' && solution.correctionMagnitude > MAX_AUTOPLAY_TETHER_DELTA_V) return false;
  if (target.destinationKind === 'planet-disposal') return true;
  if (!Number.isFinite(solution.relativeCatchSpeed) || solution.relativeCatchSpeed! > MAX_AUTOPLAY_CATCH_SPEED) return false;
  const source = getTransferSourceState(state, target);
  return computeOrbitApsides(source.position, add(source.velocity, solution.deltaVelocity), state.gravitationalParameter).specificEnergy < 0;
}

/** Reused only while the caller's physics revision is unchanged. */
export class AutoplayCache {
  private forecasts = new Map<string, WorldForecast>();
  readonly solutions = new Map<string, Map<number, TransferSolveResult>>();
  forecast(state: BeanstalkSystemState, horizon: number, key: string): WorldForecast {
    let forecast = this.forecasts.get(key);
    if (!forecast || forecast.horizon < horizon || forecast.current.timeSeconds > state.timeSeconds + 1e-7) {
      forecast = new WorldForecast(state, horizon + PHYSICS_STEP);
      this.forecasts.set(key, forecast);
    } else {
      while (forecast.current.timeSeconds + forecast.dt <= state.timeSeconds + 1e-7) forecast.advance();
    }
    return forecast;
  }
}

/** Search distinct windows and sign crossings, retaining the existing release-time grid. */
export function planAutoplay(state: BeanstalkSystemState, flights: Flight[], preferredSource: 'upmass' | 'downmass', options: { forecastFactory?: (state: BeanstalkSystemState, horizon: number) => WorldForecast; solveTolerance?: number; netAdmittedTons?: number; available?: TransferOpportunity[]; cache?: AutoplayCache } = {}): AutoPlan | null {
  const available = (options.available ?? availableTrafficTransfers(state, flights)).filter(t => allowedByFeedBalance(t, options.netAdmittedTons ?? 0));
  const shift = available.find(t => t.mode === 'cross-tether');
  if (shift) return { target: shift, releaseTime: state.timeSeconds, samples: 0 };
  // Advance existing cargo first. Alternate feeds when the ladder needs fresh cargo.
  const candidates = [...available].sort((a, b) => {
    const rank = (t: TransferOpportunity) => t.mode !== 'source-load' ? 0 : t.kind === preferredSource ? 1 : 2;
    return rank(a) - rank(b);
  });
  for (const target of candidates) {
    const horizon = transferHorizon(state, target);
    if (!Number.isFinite(horizon) || horizon <= 0) continue;
    const forecast = options.forecastFactory ? options.forecastFactory(state, horizon) : options.cache?.forecast(state, horizon, transferKey(target)) ?? new WorldForecast(state, horizon);
    const lastTick = Math.floor((horizon - PHYSICS_STEP) / PHYSICS_STEP);
    const coarseStep = Math.max(1, Math.floor(lastTick / 64));
    const evaluated = new Map<number, TransferSolveResult>();
    const saved = options.cache?.solutions.get(transferKey(target)) ?? new Map<number, TransferSolveResult>();
    options.cache?.solutions.set(transferKey(target), saved);
    for (const [key, value] of saved) if (value.releaseTimeSeconds! < state.timeSeconds - 1e-7) saved.delete(key);
    let bestTick = -1;
    let best: TransferSolveResult | undefined;

    const evaluate = (tick: number, seed?: TransferSolveResult) => {
      tick = Math.max(0, Math.min(lastTick, tick));
      if (evaluated.has(tick)) return evaluated.get(tick)!;
      const future = forecast.sample(state.timeSeconds + tick * PHYSICS_STEP);
      const absoluteTick = Math.round(future.timeSeconds / PHYSICS_STEP);
      const cached = saved.get(absoluteTick);
      const remaining = horizon - tick * PHYSICS_STEP;
      const solution = cached?.converged && Math.abs(cached.releaseTimeSeconds! - future.timeSeconds) < 1e-7
        && cached.catchElapsedSeconds! <= remaining
        ? cached : solveTransferCorrection(future, target, { forecast, seed, tolerance: options.solveTolerance, maxSeconds: remaining });
      if (solution.converged) saved.set(absoluteTick, solution);
      evaluated.set(tick, solution);
      if (acceptableAutoplaySolution(future, target, solution, false)) {
        if (!best || solution.correctionMagnitude < best.correctionMagnitude - 1e-7
          || (Math.abs(solution.correctionMagnitude - best.correctionMagnitude) <= 1e-7 && tick < bestTick)) {
          best = solution;
          bestTick = tick;
        }
      }
      return solution;
    };
    let continuation: TransferSolveResult | undefined;
    evaluate(0);
    // Anchor coarse samples to the simulation clock so overlapping searches reuse them.
    const firstCoarse = (coarseStep - Math.round(state.timeSeconds / PHYSICS_STEP) % coarseStep) % coarseStep;
    for (let tick = firstCoarse, sample = 0; tick <= lastTick; tick += coarseStep, sample++) {
      // Periodically restart the multi-start solver so continuation cannot lock the entire search to one branch.
      const value = evaluate(tick, sample % 4 === 0 ? undefined : continuation);
      continuation = value.converged ? value : undefined;
    }
    evaluate(lastTick);
    if (!best) continue;
    // Refine every coarse local minimum, not only the best of the initial samples.
    const coarse = [...evaluated.entries()].sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < coarse.length; i++) {
      const [tick, value] = coarse[i];
      if (!value.converged) continue;
      const previous = coarse[i - 1]?.[1];
      const next = coarse[i + 1]?.[1];
      if ((!previous?.converged || value.correctionMagnitude <= previous.correctionMagnitude)
        && (!next?.converged || value.correctionMagnitude <= next.correctionMagnitude)) {
        let center = tick;
        let centerValue = value;
        for (let stride = Math.max(1, Math.floor(coarseStep / 2)); stride >= 1; stride = Math.floor(stride / 2)) {
          for (const candidate of [center - stride, center + stride]) {
            const result = evaluate(candidate, centerValue);
            if (result.converged && result.correctionMagnitude < centerValue.correctionMagnitude) {
              center = Math.max(0, Math.min(lastTick, candidate)); centerValue = result;
            }
          }
        }
      }
      // A signed correction crossing brackets a possible passive release.
      if (next?.converged && value.scalarCorrection * next.scalarCorrection < 0) {
        let left = tick, right = coarse[i + 1][0], leftValue = value;
        while (right - left > 1) {
          const mid = Math.floor((left + right) / 2);
          const result = evaluate(mid, leftValue);
          if (!result.converged) break;
          if (leftValue.scalarCorrection * result.scalarCorrection <= 0) right = mid;
          else { left = mid; leftValue = result; }
        }
      }
    }
    if (!acceptableAutoplaySolution(forecast.sample(state.timeSeconds + bestTick * PHYSICS_STEP), target, best)) continue;
    return { target, releaseTime: state.timeSeconds + bestTick * PHYSICS_STEP, solution: best, samples: evaluated.size };
  }
  return null;
}
