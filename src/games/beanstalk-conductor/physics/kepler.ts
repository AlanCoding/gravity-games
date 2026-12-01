import { add, dot, length, scale, type Vec2 } from './model';
export type OrbitalState = {
  position: Vec2;
  velocity: Vec2;
};
/** Universal-variable two-body propagation. Solves anomaly, never time-steps. */
export function propagateKepler(initial: OrbitalState, mu: number, seconds: number): OrbitalState {
  if (mu === 0)
    return { position: add(initial.position, scale(initial.velocity, seconds)), velocity: { ...initial.velocity } };
  if (seconds === 0)
    return { position: { ...initial.position }, velocity: { ...initial.velocity } };
  const r0 = length(initial.position);
  const sqrtMu = Math.sqrt(mu);
  const rv = dot(initial.position, initial.velocity) / sqrtMu;
  const alpha = 2 / r0 - dot(initial.velocity, initial.velocity) / mu;
  // Reducing elliptic time keeps the anomaly solve well conditioned, including negative time.
  const period = alpha > 0 ? 2 * Math.PI / Math.sqrt(mu * alpha ** 3) : Infinity;
  const dt = Number.isFinite(period) ? seconds % period : seconds;
  const evaluate = (x: number) => {
    const [c, s] = stumpff(alpha * x * x);
    return { c, s, f: rv * x * x * c + (1 - alpha * r0) * x ** 3 * s + r0 * x - sqrtMu * dt };
  };
  let low = dt < 0 ? -1 : 0;
  let high = dt < 0 ? 0 : 1;
  for (let i = 0; i < 80 && evaluate(low).f > 0; i++)
    low *= 2;
  for (let i = 0; i < 80 && evaluate(high).f < 0; i++)
    high *= 2;
  let x = (low + high) / 2;
  for (let i = 0; i < 70; i++) {
    const e = evaluate(x);
    if (Math.abs(e.f) < 1e-10)
      break;
    if (e.f > 0)
      high = x;
    else
      low = x;
    const derivative = rv * x * (1 - alpha * x * x * e.s) + (1 - alpha * r0) * x * x * e.c + r0;
    const next = x - e.f / derivative;
    x = Number.isFinite(next) && next > low && next < high ? next : (low + high) / 2;
  }
  const { c, s } = evaluate(x);
  const f = 1 - x * x * c / r0;
  const g = dt - x ** 3 * s / sqrtMu;
  const position = add(scale(initial.position, f), scale(initial.velocity, g));
  const r = length(position);
  const fdot = sqrtMu * (alpha * x ** 3 * s - x) / (r * r0);
  const gdot = 1 - x * x * c / r;
  return { position, velocity: add(scale(initial.position, fdot), scale(initial.velocity, gdot)) };
}
function stumpff(z: number): [
  number,
  number
] {
  if (Math.abs(z) < 1e-6)
    return [0.5 - z / 24 + z * z / 720, 1 / 6 - z / 120 + z * z / 5040];
  if (z > 0) {
    const x = Math.sqrt(z);
    return [(1 - Math.cos(x)) / z, (x - Math.sin(x)) / x ** 3];
  }
  const x = Math.sqrt(-z);
  return [(Math.cosh(x) - 1) / -z, (Math.sinh(x) - x) / x ** 3];
}
export function orbitalPeriod(state: OrbitalState, mu: number): number {
  const alpha = 2 / length(state.position) - dot(state.velocity, state.velocity) / mu;
  return mu > 0 && alpha > 0 ? 2 * Math.PI / Math.sqrt(mu * alpha ** 3) : Infinity;
}
