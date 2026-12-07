import { resolveTransfer, type TransferOpportunity } from './gameLogic';
import type { BeanstalkSystemState, EndpointKey } from './physics/model';
import { availableTrafficTransfers, reservedTethers, type Flight } from './traffic';

export const CARGO_SLIDE_SECONDS = 0.85;
export type CargoSlide = {
  barbellId: string;
  kind: 'upmass' | 'downmass';
  from: EndpointKey;
  to: EndpointKey;
  massTons: number;
  elapsed: number;
};

/** Browser presentation of the existing atomic cargo-shift model, not a new winch simulation. */
export class AutomaticCargo {
  readonly slides: CargoSlide[] = [];

  reset(): void { this.slides.length = 0; }

  isMoving(id: string): boolean { return this.slides.some(slide => slide.barbellId === id); }

  /** Wall-clock animation stays readable at any simulation playback speed. */
  advance(seconds: number): boolean {
    for (const slide of this.slides) slide.elapsed += Math.max(0, seconds);
    const before = this.slides.length;
    for (let i = this.slides.length - 1; i >= 0; i--) {
      if (this.slides[i].elapsed >= CARGO_SLIDE_SECONDS) this.slides.splice(i, 1);
    }
    return this.slides.length !== before;
  }

  /** Only legal free-flight departures are offered to the player and browser auto-player. */
  departures(state: BeanstalkSystemState, flights: Flight[]): TransferOpportunity[] {
    return availableTrafficTransfers(state, flights).filter(target => target.mode !== 'cross-tether'
      && !reservedTethers(target).some(id => this.isMoving(id)));
  }

  /** Queued cargo waits if its exit is occupied or its tether belongs to a committed flight. */
  startReady(state: BeanstalkSystemState, flights: Flight[]): { state: BeanstalkSystemState; started: CargoSlide[] } {
    const started: CargoSlide[] = [];
    for (const target of availableTrafficTransfers(state, flights)) {
      if (target.mode !== 'cross-tether' || this.isMoving(target.sourceBarbellId)) continue;
      // Commit the same mass/spin change used by the old manual action. The slide
      // visually replays it; reservations prevent departure before the replay ends.
      state = resolveTransfer(state, target).state;
      const slide: CargoSlide = { barbellId: target.sourceBarbellId, kind: target.kind,
        from: target.sourceEndpoint, to: target.targetEndpoint, massTons: target.massTons, elapsed: 0 };
      this.slides.push(slide); started.push(slide);
    }
    return { state, started };
  }
}

export function slideProgress(slide: CargoSlide): number {
  const t = Math.min(1, Math.max(0, slide.elapsed / CARGO_SLIDE_SECONDS));
  return t * t * (3 - 2 * t);
}
