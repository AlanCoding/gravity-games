import { describe, expect, it } from 'vitest';
import { handoffQuality, LaunchWindowAssist, velocityMarker, type AssistInput } from './launchGuidance';

const near: AssistInput = { enabled: true, key: 'stage-1:stage-2', speed: 1, release: .001, catchSpeed: .1 };
const advance = (assist: LaunchWindowAssist, input: AssistInput, seconds: number) => {
  let rate = input.speed;
  for (let elapsed = 0; elapsed < seconds; elapsed += 1 / 60) rate = assist.advance(1 / 60, input);
  return rate;
};

describe('manual launch guidance', () => {
  it('requires both a gentle release and catch, regardless of correction direction', () => {
    expect(handoffQuality(.001, 4)).toBe('costly');
    expect(handoffQuality(-.02, .1)).toBe('ideal');
    expect(handoffQuality(.1, .8)).toBe('gentle');
    expect(handoffQuality(0, NaN)).toBe('costly');
    expect(handoffQuality(Infinity, 0)).toBe('costly');
  });
  it('uses a monotonic magnitude scale with detail near zero and a bounded large-value marker', () => {
    expect(velocityMarker(0)).toBe(0);
    expect(velocityMarker(-.2)).toBe(velocityMarker(.2));
    expect(velocityMarker(.01)).toBeLessThan(velocityMarker(.1));
    expect(velocityMarker(.1)).toBeLessThan(velocityMarker(1));
    expect(velocityMarker(80)).toBe(100);
  });
  it('smoothly slows near zero without stopping or changing the selected speed', () => {
    const assist = new LaunchWindowAssist();
    const first = assist.advance(1 / 60, near);
    expect(first).toBeGreaterThan(.2); expect(first).toBeLessThan(1);
    expect(advance(assist, near, 1)).toBeCloseTo(.2, 3);
    expect(near.speed).toBe(1);
  });
  it('never slows absent, invalid, high-release or hard-catch solutions', () => {
    for (const input of [{ ...near, release: undefined }, { ...near, release: .3 }, { ...near, catchSpeed: 2 }, { ...near, catchSpeed: NaN }]) {
      expect(advance(new LaunchWindowAssist(), input, 1)).toBe(1);
    }
  });
  it('immediately restores the selected speed when disabled (including auto-play)', () => {
    const assist = new LaunchWindowAssist();
    advance(assist, near, 1);
    expect(assist.advance(1 / 60, { ...near, enabled: false, speed: 8 })).toBe(8);
    expect(assist.active).toBe(false);
  });
  it('limits a slow window to six seconds, rearms only after leaving, and resets on selection', () => {
    const assist = new LaunchWindowAssist();
    expect(advance(assist, near, 7)).toBeCloseTo(1, 3);
    expect(advance(assist, near, 1)).toBeCloseTo(1, 5);
    advance(assist, { ...near, release: undefined }, .1);
    expect(advance(assist, near, 1)).toBeCloseTo(1, 5);
    advance(assist, { ...near, release: .4 }, .1);
    expect(advance(assist, near, 1)).toBeCloseTo(.2, 3);
    expect(assist.advance(1 / 60, { ...near, key: 'other', release: undefined })).toBe(1);
  });
  it('remains frame-rate independent and slows fast-forward to human reaction speed', () => {
    const a = new LaunchWindowAssist(), b = new LaunchWindowAssist();
    const input = { ...near, speed: 32 };
    const fine = advance(a, input, 1);
    let coarse = 32;
    for (let i = 0; i < 10; i++) coarse = b.advance(.1, input);
    expect(fine).toBeCloseTo(coarse, 8);
    expect(coarse).toBeLessThan(.21);
  });
});
