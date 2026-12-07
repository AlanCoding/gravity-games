import { velocityMarker } from './launchGuidance';

type Tone = 'good' | 'warm' | 'poor' | 'neutral';
export type GuidanceMeter = { label: string; value?: number; signed?: boolean; tone: Tone; verdict: string };
export type GuidanceReading = { headline: string; detail: string; tone: Tone; release: GuidanceMeter; catch: GuidanceMeter };

/** Build once; changing readings never replace controls or resize the status area. */
export class LaunchGuidanceView {
  private readonly headline: HTMLElement;
  private readonly detail: HTMLElement;
  private readonly meters: { root: HTMLElement; label: HTMLElement; value: HTMLElement; verdict: HTMLElement; track: HTMLElement }[];
  constructor(private readonly root: HTMLElement) {
    root.innerHTML = `<div class="beanstalk-guidance-heading"><strong data-headline role="status" aria-live="polite" aria-atomic="true"></strong><span>Smaller mismatch → softer handoff</span></div>
      <div class="beanstalk-guidance-meters">${['Release push', 'Catch mismatch'].map(label => `<div class="beanstalk-guidance-meter">
        <div class="beanstalk-guidance-label"><span data-label>${label}</span><span data-value>—</span></div>
        <div class="beanstalk-guidance-track" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="10"><i></i></div>
        <div class="beanstalk-guidance-verdict"><span data-verdict>—</span><span>0 ← ··· → 10+ m/s</span></div>
      </div>`).join('')}</div><p data-detail></p>`;
    this.headline = root.querySelector('[data-headline]')!;
    this.detail = root.querySelector('[data-detail]')!;
    this.meters = [...root.querySelectorAll<HTMLElement>('.beanstalk-guidance-meter')].map(root => ({
      root, label: root.querySelector('[data-label]')!, value: root.querySelector('[data-value]')!,
      verdict: root.querySelector('[data-verdict]')!, track: root.querySelector('.beanstalk-guidance-track')!,
    }));
  }
  update(reading: GuidanceReading): void {
    const text = (element: HTMLElement, value: string) => { if (element.textContent !== value) element.textContent = value; };
    this.root.dataset.tone = reading.tone;
    text(this.headline, reading.headline); text(this.detail, reading.detail);
    [reading.release, reading.catch].forEach((meter, i) => {
      const elements = this.meters[i];
      const known = meter.value !== undefined && Number.isFinite(meter.value);
      const value = meter.value ?? 0;
      elements.root.dataset.tone = meter.tone;
      elements.root.dataset.known = String(known);
      text(elements.label, meter.label);
      text(elements.value, known ? `${meter.signed && value >= 0 ? '+' : ''}${value.toFixed(Math.abs(value) < .01 ? 4 : 2)} m/s` : '—');
      text(elements.verdict, meter.verdict);
      elements.track.style.setProperty('--marker', `${known ? velocityMarker(value) : 0}%`);
      elements.track.setAttribute('aria-label', meter.label);
      elements.track.setAttribute('aria-valuenow', String(known ? Math.min(10, Math.abs(value)) : 0));
      elements.track.setAttribute('aria-valuetext', known ? `${meter.verdict}, ${value.toFixed(4)} metres per second` : meter.verdict);
    });
  }
}
