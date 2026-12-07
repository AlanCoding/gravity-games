import { BeanstalkConductorGame } from './BeanstalkConductorGame';
import { describe, expect, it } from 'vitest';
import { createGameplaySystem } from './physics/gameplayInitialState';
import { createTerminalMatchedLadder, sampleIdealLadder } from './physics/idealLadder';
import { getEndpointState, length, sub } from './physics/model';
import { createTransferLaunch, getAvailableTransfers } from './gameLogic';
import { solveTransferCorrection } from './physics/transferSolver';
import { advanceTraffic, makeFlight } from './traffic';
import { AutomaticCargo } from './automaticCargo';
import { WorldForecast, PHYSICS_STEP, transferHorizon } from './physics/forecast';
import { handoffQuality, LaunchWindowAssist } from './launchGuidance';
import { manualHandoffHint, solveManualHandoff } from './manualHandoff';

describe('calibrated gameplay windows', () => {
  it('connects the actual selected cargo key to the game-loop slowdown', () => {
    const state = createGameplaySystem(); state.barbells[0].outer.upmassTons = 12;
    const automaticCargo = new AutomaticCargo(), transfers = automaticCargo.departures(state, []);
    // Exercise the real selection and update methods without constructing a canvas.
    const game = Object.create(BeanstalkConductorGame.prototype) as {
      storeSelectedTransfer: (targets: typeof transfers) => void;
      update: (dt: number) => void;
      effectiveSpeed: number;
    };
    Object.assign(game, { state, automaticCargo, flights: [], gameOver: false, autoplay: false,
      giveUpDialog: null, slowAssistEnabled: true, speedMultiplier: 1, accumulator: 0,
      launchAssist: new LaunchWindowAssist(), refreshPrediction: () => {},
      selectedIndex: transfers.findIndex(t => t.sourceBarbellId === 'stage-1'),
      prediction: { converged: true, scalarCorrection: .01, relativeCatchSpeed: .1 } });
    game.storeSelectedTransfer(transfers);
    game.update(1 / 60);
    expect(game.effectiveSpeed).toBeCloseTo(.01, 10);
  });

  it('starts with research geometry and 100:1 dry barbell/payload mass, preserving it without cargo', () => {
    const state = createGameplaySystem(), reference = createTerminalMatchedLadder().state;
    expect(state.barbells.map(b => b.center)).toEqual(reference.barbells.map(b => b.center));
    expect(state.barbells.map(b => b.dryMassTons)).toEqual([600, 600, 600]);
    const forecast = new WorldForecast(state, 130), ideal = sampleIdealLadder(state, 125);
    const actual = forecast.sample(125);
    for (let i = 0; i < 3; i++) {
      expect(length(sub(getEndpointState(actual.barbells[i], 'outer').position,
        getEndpointState(ideal.barbells[i], 'outer').position))).toBeLessThan(1e-5);
    }
  });

  it('finds a real soft window after a surface catch and crossing, reuses preview hints, and triggers slowdown', () => {
    const initial = createGameplaySystem();
    const source = getAvailableTransfers(initial).find(t => t.mode === 'source-load' && t.kind === 'upmass')!;
    const solution = solveTransferCorrection(initial, source);
    expect(solution.converged).toBe(true);
    expect(solution.relativeCatchSpeed).toBeLessThan(.05);
    const launch = createTransferLaunch(initial, source, solution);
    const caught = advanceTraffic(launch.state, launch.forecast, [makeFlight(launch, solution.relativeCatchSpeed!)],
      Math.ceil(launch.catchElapsedSeconds / PHYSICS_STEP) * PHYSICS_STEP);
    const cargo = new AutomaticCargo();
    const state = cargo.startReady(caught.state, caught.flights).state;
    cargo.advance(.85);
    const target = cargo.departures(state, []).find(t => t.sourceBarbellId === 'stage-1' && t.kind === 'upmass')!;
    const coast = new WorldForecast(state, 70).sample(state.timeSeconds + 63.9);
    const forecast = new WorldForecast(coast, transferHorizon(coast, target));
    let seed = solveTransferCorrection(coast, target, { forecast });
    const assist = new LaunchWindowAssist();
    let idealFrames = 0, slowFrames = 0;
    let time = state.timeSeconds + 63.9, accumulator = 0;
    for (let frame = 0; frame < 600; frame++) {
      const now = forecast.sample(time);
      seed = solveManualHandoff(now, target, forecast, seed);
      const ideal = seed.converged && handoffQuality(seed.scalarCorrection, seed.relativeCatchSpeed!) === 'ideal';
      const speed = assist.advance(1 / 60, { enabled: true, key: 'stage-1', speed: 1,
        release: seed.scalarCorrection, catchSpeed: seed.relativeCatchSpeed });
      if (ideal) idealFrames++;
      if (assist.active && speed < .1) slowFrames++;
      accumulator += speed * 2 / 60;
      if (assist.active) accumulator = Math.min(accumulator, PHYSICS_STEP / 4);
      const step = manualHandoffHint(now, target)?.step ?? PHYSICS_STEP;
      while (accumulator >= step) { accumulator -= step; time += step; }
    }
    expect(idealFrames).toBeGreaterThanOrEqual(30); // At least half a second of visible opportunity.
    expect(slowFrames).toBeGreaterThanOrEqual(30);
    expect(assist.advance(1 / 60, { enabled: false, key: 'stage-1', speed: 1 })).toBe(1);
  });
});
