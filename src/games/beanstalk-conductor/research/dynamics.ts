import { cloneSystem, computeBarbellDerivative, getEndpointMass, getEndpointState, add, scale, type BeanstalkSystemState } from '../physics/model';
import { sampleIdealLadder } from '../physics/idealLadder';
import { WorldForecast } from '../physics/forecast';

/** Research-only RK4 of the existing force/torque equations. Cargo orbits are propagated analytically elsewhere. */
export function rk4(state: BeanstalkSystemState, dt: number): BeanstalkSystemState {
  const derivatives = (s: BeanstalkSystemState) => s.barbells.map(b => ({ ...computeBarbellDerivative(b, s.gravitationalParameter), velocity: b.velocity, omega: b.angularVelocityRadPerSecond }));
  const offset = (k: ReturnType<typeof derivatives>, factor: number) => {
    const s = cloneSystem(state); s.timeSeconds += factor;
    s.barbells.forEach((b,i) => {
      b.center = add(b.center, scale(k[i].velocity, factor));
      b.velocity = add(b.velocity, scale(k[i].centerAcceleration, factor));
      b.angleRad += k[i].omega * factor;
      b.angularVelocityRadPerSecond += k[i].angularAcceleration * factor;
    });
    return s;
  };
  const k1 = derivatives(state), k2 = derivatives(offset(k1,dt/2)), k3 = derivatives(offset(k2,dt/2)), k4 = derivatives(offset(k3,dt));
  const result = cloneSystem(state); result.timeSeconds += dt;
  result.barbells.forEach((b,i) => {
    for (const axis of ['x','y'] as const) {
      b.center[axis] += dt/6 * (k1[i].velocity[axis]+2*k2[i].velocity[axis]+2*k3[i].velocity[axis]+k4[i].velocity[axis]);
      b.velocity[axis] += dt/6 * (k1[i].centerAcceleration[axis]+2*k2[i].centerAcceleration[axis]+2*k3[i].centerAcceleration[axis]+k4[i].centerAcceleration[axis]);
    }
    b.angleRad += dt/6 * (k1[i].omega+2*k2[i].omega+2*k3[i].omega+k4[i].omega);
    b.angularVelocityRadPerSecond += dt/6 * (k1[i].angularAcceleration+2*k2[i].angularAcceleration+2*k3[i].angularAcceleration+k4[i].angularAcceleration);
  });
  return result;
}

/** Explicit externally held control. Preserve cargo bookkeeping, suppress all infrastructure disturbance. */
export function frozenState(reference: BeanstalkSystemState, cargo: BeanstalkSystemState, time: number): BeanstalkSystemState {
  const ideal = sampleIdealLadder(reference,time);
  const result = cloneSystem(cargo); result.timeSeconds = time;
  result.barbells.forEach((b,i) => {
    const a = getEndpointState(ideal.barbells[i],'inner'), z = getEndpointState(ideal.barbells[i],'outer');
    const ma = getEndpointMass(b,'inner'), mz = getEndpointMass(b,'outer');
    b.center = scale(add(scale(a.position,ma),scale(z.position,mz)),1/(ma+mz));
    b.velocity = scale(add(scale(a.velocity,ma),scale(z.velocity,mz)),1/(ma+mz));
    b.angleRad = ideal.barbells[i].angleRad;
    b.angularVelocityRadPerSecond = ideal.barbells[i].angularVelocityRadPerSecond;
  });
  return result;
}

/** Immutable, per-decision forecast; generate only requested steps and reuse fractional RK4 samples. */
export class ResearchForecast extends WorldForecast {
  private saved: BeanstalkSystemState[];
  private samples = new Map<number, BeanstalkSystemState>();
  constructor(state: BeanstalkSystemState, horizon: number, private step: number, private frozenReference?: BeanstalkSystemState) {
    // The base ring is unused; this single dummy step maintains the solver's existing type contract.
    super(state,horizon,horizon);
    this.saved = [cloneSystem(state)];
  }
  override get current() { return this.saved[0]; }
  override advance(): BeanstalkSystemState { throw new Error('Research forecasts are immutable.'); }
  override sample(time: number): BeanstalkSystemState {
    const elapsed=time-this.current.timeSeconds;
    if(elapsed < -1e-7 || elapsed > this.horizon+1e-7) throw new Error('Outside committed research forecast.');
    const cached = this.samples.get(time);
    if (cached) return cloneSystem(cached);
    let result: BeanstalkSystemState;
    if (this.frozenReference) result = frozenState(this.frozenReference,this.current,time);
    else {
      const index = Math.floor(Math.max(0,elapsed)/this.step);
      while (this.saved.length <= index) this.saved.push(rk4(this.saved[this.saved.length-1],this.step));
      const start=this.saved[index], remainder=Math.max(0,time-start.timeSeconds);
      result = remainder < 1e-10 ? cloneSystem(start) : rk4(start,remainder);
    }
    // Solver trials revisit exact arrival times. Bound memory during long searches;
    // clone on return so consumers cannot alter a committed forecast or its cache.
    if (this.samples.size >= 1024) this.samples.delete(this.samples.keys().next().value!);
    this.samples.set(time,result);
    return cloneSystem(result);
  }
}
