/** Presentation thresholds, not changes to transfer physics or launch eligibility. */
export function handoffQuality(release: number, catchSpeed: number): 'ideal' | 'gentle' | 'costly' {
  if (!Number.isFinite(release) || !Number.isFinite(catchSpeed)) return 'costly';
  if (Math.abs(release) <= 0.05 && catchSpeed <= 0.25) return 'ideal';
  return Math.abs(release) <= 0.2 && catchSpeed <= 1 ? 'gentle' : 'costly';
}

/** Nonlinear display scale gives small corrections room without hiding large ones. */
export function velocityMarker(value: number): number {
  return Math.min(100, Math.max(0, 100 * Math.log1p(Math.abs(value)) / Math.log1p(10)));
}

export type AssistInput = {
  enabled: boolean;
  key: string;
  speed: number;
  // Only a converged manual tether handoff supplies values. Powered feeds and impacts do not.
  release?: number;
  catchSpeed?: number;
};

/** Wall-clock assistance only: never changes the physics timestep, state, or solution. */
export class LaunchWindowAssist {
  private key = '';
  private elapsed = 0;
  private exhausted = false;
  private blend = 0;
  active = false;

  reset(): void {
    this.key = ''; this.elapsed = 0; this.exhausted = false; this.blend = 0; this.active = false;
  }

  advance(dt: number, input: AssistInput): number {
    if (input.key !== this.key || !input.enabled) {
      this.reset(); this.key = input.key;
    }
    if (!input.enabled) return input.speed;
    const release = Math.abs(input.release ?? Infinity);
    const valid = Number.isFinite(release) && Number.isFinite(input.catchSpeed) && input.catchSpeed! <= 1;
    // Rearm only after leaving the window, so a long flat minimum cannot hold time down forever.
    if (Number.isFinite(release) && release >= 0.3) { this.elapsed = 0; this.exhausted = false; }
    const proximity = valid ? Math.max(0, Math.min(1, (0.15 - release) / 0.14)) : 0;
    if (proximity > 0 && !this.exhausted) {
      this.elapsed += Math.max(0, dt);
      if (this.elapsed >= 6) this.exhausted = true;
    }
    const desired = this.exhausted ? 0 : proximity * proximity * (3 - 2 * proximity);
    this.blend += (desired - this.blend) * (1 - Math.exp(-Math.max(0, dt) / 0.12));
    // Brake immediately at a verified ideal window; easing into it can consume
    // the entire window before the player sees a single highlighted frame.
    if (!this.exhausted && valid && release <= .05 && input.catchSpeed! <= .25) this.blend = 1;
    this.active = this.blend > 0.02;
    // Brief 0.01× playback makes a narrow window human-readable even from fast-forward.
    return input.speed + (0.01 - input.speed) * this.blend;
  }
}
