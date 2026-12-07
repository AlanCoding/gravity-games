import { cloneSystem, stepSystem, type BeanstalkSystemState } from './model';
import { orbitalPeriod } from './kepler';
import { getFleetCentralState } from './initialState';
import type { TransferTarget } from './transferSolver';
export const PHYSICS_STEP = 0.05;
export function transferHorizon(state: BeanstalkSystemState, target: TransferTarget): number {
  const periods = [target.sourceBarbellId, target.targetBarbellId].map(id => {
    const barbell = state.barbells.find(b => b.id === id);
    if (barbell)
      return orbitalPeriod({ position: barbell.center, velocity: barbell.velocity }, state.gravitationalParameter);
    if (id === 'fleet-central' || id === 'fleet-central-downmass-source')
      return orbitalPeriod(getFleetCentralState(state), state.gravitationalParameter);
    return 0; // Surface infrastructure has no orbit.
  });
  // Zero-gravity fixtures have a finite explicit observation window.
  if (state.gravitationalParameter === 0)
    return target.durationSeconds;
  return Math.max(...periods);
}
/** Fixed-step ring. Consumers never mutate saved states. The horizon stays fixed until reset. */
export class WorldForecast {
  private states: BeanstalkSystemState[];
  private head = 0;
  readonly horizon: number;
  constructor(state: BeanstalkSystemState, horizon: number, readonly dt = PHYSICS_STEP) {
    if (!Number.isFinite(horizon) || horizon <= 0)
      throw new Error('No bound orbit: forecast unavailable.');
    const count = Math.ceil(horizon / dt);
    this.horizon = horizon;
    this.states = [cloneSystem(state)];
    for (let i = 1; i <= count; i++)
      this.states.push(stepSystem(this.states[i - 1], dt));
  }
  get current(): BeanstalkSystemState { return this.states[this.head]; }
  private at(index: number): BeanstalkSystemState { return this.states[(this.head + index) % this.states.length]; }
  advance(): BeanstalkSystemState {
    const tail = this.at(this.states.length - 1);
    this.states[this.head] = stepSystem(tail, this.dt);
    this.head = (this.head + 1) % this.states.length;
    return this.current;
  }
  sample(time: number): BeanstalkSystemState {
    const offset = time - this.current.timeSeconds;
    if (offset < -1e-7 || offset > this.horizon + 1e-7)
      throw new Error('Time outside forecast.');
    const index = Math.min(this.states.length - 2, Math.floor(Math.max(0, offset) / this.dt));
    const fraction = Math.max(0, Math.min(1, (offset - index * this.dt) / this.dt));
    // A sampled state can become the origin of a newly committed flight.
    // Linear interpolation puts it inside the curved orbit; re-integrating that
    // artificial state then disagrees with the trajectory used by the solver.
    if (fraction < 1e-9) return cloneSystem(this.at(index));
    if (fraction > 1 - 1e-9) return cloneSystem(this.at(index + 1));
    return stepSystem(this.at(index), fraction * this.dt);
  }
}
export function interpolateStates(a: BeanstalkSystemState, b: BeanstalkSystemState, f: number): BeanstalkSystemState {
  const lerp = (x: number, y: number) => x + (y - x) * f;
  const vector = (x: {
    x: number;
    y: number;
  }, y: {
    x: number;
    y: number;
  }) => ({ x: lerp(x.x, y.x), y: lerp(x.y, y.y) });
  return { ...a, timeSeconds: lerp(a.timeSeconds, b.timeSeconds), barbells: a.barbells.map((x, i) => ({ ...x,
      center: vector(x.center, b.barbells[i].center), velocity: vector(x.velocity, b.barbells[i].velocity),
      angleRad: lerp(x.angleRad, b.barbells[i].angleRad), angularVelocityRadPerSecond: lerp(x.angularVelocityRadPerSecond, b.barbells[i].angularVelocityRadPerSecond),
    })), payloads: a.payloads.map((x, i) => b.payloads[i] ? { ...x, position: vector(x.position, b.payloads[i].position), velocity: vector(x.velocity, b.payloads[i].velocity) } : x) };
}
