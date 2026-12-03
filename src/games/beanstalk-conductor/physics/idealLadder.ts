/** Calibration model only: live gameplay still uses initialState.ts. */
import { CIVIC_PRIME_MU, CIVIC_PRIME_RADIUS, BARBELL_ENDPOINT_DRY_MASS_TONS } from './initialState';
import { type BeanstalkSystemState, type BarbellState, fromAngle, scale, rotate90, cloneSystem } from './model';

export type IdealLink = { from: number; to: number; periapsis: number; apoapsis: number; flightSeconds: number; releaseAt: number };

/** Net endpoint gravity supplies the CM centripetal acceleration; the tether supplies the difference at each end. */
export function equilibriumAngularSpeed(innerRadius: number, outerRadius: number, mu: number): number {
  return Math.sqrt(mu * (1 / innerRadius ** 2 + 1 / outerRadius ** 2) / (innerRadius + outerRadius));
}

export function apsisTransfer(periapsis: number, apoapsis: number, mu: number) {
  const h = Math.sqrt(2 * mu * periapsis * apoapsis / (periapsis + apoapsis));
  return {
    departureSpeed: h / periapsis,
    arrivalSpeed: h / apoapsis,
    flightSeconds: Math.PI * Math.sqrt(((periapsis + apoapsis) / 2) ** 3 / mu),
  };
}

/** Derive successive endpoints from the same ellipse's energy and angular momentum, not visually chosen altitudes. */
export function createIdealLadder(options: { firstCenterRadius?: number; firstLength?: number; stages?: number; dryMassTons?: number } = {}) {
  const mu = CIVIC_PRIME_MU;
  const center = options.firstCenterRadius ?? 88;
  const firstLength = options.firstLength ?? 8;
  let inner = center - firstLength / 2, outer = center + firstLength / 2;
  let phase = 0, releaseAt = 0;
  const barbells: BarbellState[] = [];
  const links: IdealLink[] = [];
  const count = options.stages ?? 3;
  if (inner <= CIVIC_PRIME_RADIUS || outer <= inner || count < 1) throw new Error('Invalid calibration geometry.');
  for (let i = 0; i < count; i++) {
    const omega = equilibriumAngularSpeed(inner, outer, mu);
    const radius = (inner + outer) / 2;
    barbells.push({ id: `stage-${i + 1}`, center: scale(fromAngle(phase), radius), velocity: scale(rotate90(fromAngle(phase)), omega * radius),
      angleRad: phase, angularVelocityRadPerSecond: omega, length: outer - inner,
      dryMassTons: options.dryMassTons ?? BARBELL_ENDPOINT_DRY_MASS_TONS,
      inner: { upmassTons: 0, downmassTons: 0 }, outer: { upmassTons: 0, downmassTons: 0 } });
    if (i === count - 1) break;
    const q = omega ** 2 * outer ** 3 / mu;
    if (q <= 1 || q >= 2) throw new Error('Outer endpoint does not release onto a bound outward transfer.');
    const nextInner = outer * q / (2 - q);
    const transfer = apsisTransfer(outer, nextInner, mu);
    const nextOmega = omega * outer ** 2 / nextInner ** 2;
    // For equal endpoint masses equilibrium omega decreases monotonically with outer radius.
    let low = nextInner, high = nextInner * 2;
    while (equilibriumAngularSpeed(nextInner, high, mu) > nextOmega) high *= 2;
    for (let j = 0; j < 80; j++) {
      const middle = (low + high) / 2;
      if (equilibriumAngularSpeed(nextInner, middle, mu) > nextOmega) low = middle;
      else high = middle;
    }
    links.push({ from: i, to: i + 1, periapsis: outer, apoapsis: nextInner, flightSeconds: transfer.flightSeconds, releaseAt });
    // Phase the first upward chain, including the dwell-free across-tether move in the reference only.
    phase = phase + omega * releaseAt + Math.PI - nextOmega * (releaseAt + transfer.flightSeconds);
    releaseAt += transfer.flightSeconds;
    inner = nextInner; outer = (low + high) / 2;
  }
  const state: BeanstalkSystemState = { timeSeconds: 0, planetRadius: CIVIC_PRIME_RADIUS, gravitationalParameter: mu, barbells, payloads: [] };
  return { state, links };
}

/** An undisturbed reference, explicitly not a replacement for the game's dynamics. */
export function sampleIdealLadder(initial: BeanstalkSystemState, time: number): BeanstalkSystemState {
  const state = cloneSystem(initial);
  const dt = time - initial.timeSeconds;
  state.timeSeconds = time;
  for (const barbell of state.barbells) {
    const angle = barbell.angularVelocityRadPerSecond * dt;
    const rotate = (v: { x: number; y: number }) => ({ x: v.x * Math.cos(angle) - v.y * Math.sin(angle), y: v.x * Math.sin(angle) + v.y * Math.cos(angle) });
    barbell.center = rotate(barbell.center); barbell.velocity = rotate(barbell.velocity); barbell.angleRad += angle;
  }
  return state;
}


/** Solve the bottom geometry so three matched stages connect the surface ellipse to the specified Fleet radius. */
export function createTerminalMatchedLadder(fleetRadius = 316.25) {
  const mu = CIVIC_PRIME_MU;
  const geometryAt = (inner: number) => {
    const arrivalSpeed = apsisTransfer(CIVIC_PRIME_RADIUS, inner, mu).arrivalSpeed;
    const omega = arrivalSpeed / inner;
    let lo = inner, hi = inner * 2;
    while (equilibriumAngularSpeed(inner, hi, mu) > omega) hi *= 2;
    for (let i = 0; i < 80; i++) {
      const middle = (lo + hi) / 2;
      if (equilibriumAngularSpeed(inner, middle, mu) > omega) lo = middle; else hi = middle;
    }
    const outer = (lo + hi) / 2;
    try {
      const ladder = createIdealLadder({ firstCenterRadius: (inner + outer) / 2, firstLength: outer - inner });
      const top = ladder.state.barbells[2];
      const topOuter = Math.hypot(top.center.x, top.center.y) + top.length / 2;
      const q = top.angularVelocityRadPerSecond ** 2 * topOuter ** 3 / mu;
      return { ladder, topApogee: q < 2 ? topOuter * q / (2 - q) : Infinity };
    } catch { return { ladder: undefined, topApogee: Infinity }; }
  };
  if (fleetRadius <= CIVIC_PRIME_RADIUS) throw new Error('Fleet must be above the surface.');
  let lo = CIVIC_PRIME_RADIUS * (1 + 1e-6), hi = fleetRadius;
  for (let i = 0; i < 80; i++) {
    const middle = (lo + hi) / 2;
    if (geometryAt(middle).topApogee < fleetRadius) lo = middle; else hi = middle;
  }
  const result = geometryAt((lo + hi) / 2);
  if (!result.ladder || !Number.isFinite(result.topApogee)) throw new Error('No terminal-matched ladder.');
  const { state, links } = result.ladder;
  const bottom = state.barbells[0];
  const surface = apsisTransfer(CIVIC_PRIME_RADIUS, Math.hypot(bottom.center.x, bottom.center.y) - bottom.length / 2, mu);
  // First surface launch is t=0; each intermediate release follows its arrival.
  for (const barbell of state.barbells) {
    const radius = Math.hypot(barbell.center.x, barbell.center.y);
    barbell.angleRad += Math.PI - barbell.angularVelocityRadPerSecond * surface.flightSeconds;
    barbell.center = scale(fromAngle(barbell.angleRad), radius);
    barbell.velocity = scale(rotate90(fromAngle(barbell.angleRad)), barbell.angularVelocityRadPerSecond * radius);
  }
  for (const link of links) link.releaseAt += surface.flightSeconds;
  const top = state.barbells[2];
  const topOuter = Math.hypot(top.center.x, top.center.y) + top.length / 2;
  const fleetTransfer = apsisTransfer(topOuter, fleetRadius, mu);
  const fleetReleaseAt = links[1].releaseAt + links[1].flightSeconds;
  const fleetOmega = Math.sqrt(mu / fleetRadius ** 3);
  const fleetPhase = top.angleRad + top.angularVelocityRadPerSecond * fleetReleaseAt + Math.PI - fleetOmega * (fleetReleaseAt + fleetTransfer.flightSeconds);
  return { state, links, surface, fleetTransfer, fleetReleaseAt, fleetRadius, fleetPhase,
    nominalFleetCircularization: fleetOmega * fleetRadius - fleetTransfer.arrivalSpeed };
}
