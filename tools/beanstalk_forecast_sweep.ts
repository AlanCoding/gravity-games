import { performance } from 'node:perf_hooks';
import { createInitialBeanstalkSystem } from '../src/games/beanstalk-conductor/physics/initialState';
import { WorldForecast, transferHorizon } from '../src/games/beanstalk-conductor/physics/forecast';
import { solveTransferCorrection, type TransferSolveResult } from '../src/games/beanstalk-conductor/physics/transferSolver';
import { createTransferLaunch, getAvailableTransfers, stepTransferToCatch, resolveCaughtTransfer, detectInfrastructureCollision } from '../src/games/beanstalk-conductor/gameLogic';
// Deterministic release-time sweep, including failed windows. No browser or server needed.
for (const scenario of ['surface', 'adjacent-up', 'adjacent-down', 'fleet-in', 'fleet-out', 'disposal']) {
  const initial = createInitialBeanstalkSystem();
  if (scenario === 'adjacent-up')
    initial.barbells[0].outer.upmassTons = 12;
  if (scenario === 'adjacent-down')
    initial.barbells[1].inner.downmassTons = 12;
  if (scenario === 'fleet-out')
    initial.barbells[2].outer.upmassTons = 12;
  if (scenario === 'disposal')
    initial.barbells[0].inner.downmassTons = 12;
  const target = getAvailableTransfers(initial).find(t => {
    switch (scenario) {
      case 'surface': return t.sourceBarbellId === 'civic-prime-space-gun';
      case 'adjacent-up': return t.sourceBarbellId === 'stage-1' && t.targetBarbellId === 'stage-2';
      case 'adjacent-down': return t.sourceBarbellId === 'stage-2' && t.targetBarbellId === 'stage-1';
      case 'fleet-in': return t.sourceBarbellId === 'fleet-central-downmass-source';
      case 'fleet-out': return t.destinationKind === 'fleet-central';
      case 'disposal': return t.destinationKind === 'planet-disposal';
    }
  })!;
  const forecast = new WorldForecast(initial, transferHorizon(initial, target));
  let seed: TransferSolveResult | undefined;
  let successes = 0, maxMiss = 0, maxSolveMs = 0, maxReleaseMs = 0, survived = 0;
  const windows: number[] = [];
  for (let i = 0; i < 24; i++) {
    const desired = forecast.horizon * i / 24;
    while (forecast.current.timeSeconds < desired)
      forecast.advance();
    const state = forecast.current;
    const started = performance.now();
    const solution = solveTransferCorrection(state, target, { forecast, seed });
    maxSolveMs = Math.max(maxSolveMs, performance.now() - started);
    seed = solution;
    if (!solution.converged)
      continue;
    successes++;
    windows.push(Number(state.timeSeconds.toFixed(2)));
    maxMiss = Math.max(maxMiss, solution.missDistance);
    const released = performance.now();
    const launch = createTransferLaunch(state, target, solution);
    maxReleaseMs = Math.max(maxReleaseMs, performance.now() - released);
    const caught = stepTransferToCatch(launch, launch.catchElapsedSeconds);
    if (!caught.caught)
      throw new Error(`${scenario}: prediction/playback mismatch`);
    if (launch.catchElapsedSeconds > forecast.horizon)
      throw new Error(`${scenario}: horizon exceeded`);
    const resolved = resolveCaughtTransfer(caught.launch.state, target, launch.correctionMagnitude, launch.releaseSpeed);
    if (!detectInfrastructureCollision(resolved.state))
      survived++;
  }
  if (successes === 0)
    throw new Error(`${scenario}: no usable windows`);
  console.log(JSON.stringify({ scenario, samples: 24, successes, survivedAtCatch: survived, horizon: forecast.horizon, maxMiss, maxSolveMs, maxReleaseMs, releaseTimes: windows }));
}
// End-to-end operating schedule: launch, shift, climb all stages, and deliver.
let routeState = createInitialBeanstalkSystem();
for (const leg of ['surface', 'shift-1', 'climb-1', 'shift-2', 'climb-2', 'shift-3', 'deliver']) {
  let completed = false;
  for (let attempt = 0; attempt < 400; attempt++) {
    const target = getAvailableTransfers(routeState).find(t => t.kind === 'upmass' && (leg === 'surface' ? t.sourceBarbellId === 'civic-prime-space-gun' :
      leg === 'deliver' ? t.destinationKind === 'fleet-central' :
        leg.startsWith('shift') ? t.mode === 'cross-tether' && t.sourceBarbellId === `stage-${leg.at(-1)}` :
          t.mode === 'transfer' && t.sourceBarbellId === `stage-${leg.at(-1)}` && t.targetBarbellId !== t.sourceBarbellId));
    if (!target)
      throw new Error(`Missing route action ${leg}`);
    if (target.mode === 'cross-tether') {
      const { resolveTransfer } = await import('../src/games/beanstalk-conductor/gameLogic');
      routeState = resolveTransfer(routeState, target).state;
      completed = true;
      break;
    }
    const solution = solveTransferCorrection(routeState, target);
    if (solution.converged) {
      let launch = createTransferLaunch(routeState, target, solution);
      let caught = false;
      while (!caught) {
        const result = stepTransferToCatch(launch, 0.05);
        launch = result.launch;
        if (result.missed || detectInfrastructureCollision(launch.state))
          throw new Error(`Route ${leg}: missed or infrastructure collision`);
        caught = result.caught;
      }
      routeState = resolveCaughtTransfer(launch.state, target, launch.correctionMagnitude, launch.releaseSpeed).state;
      console.log(JSON.stringify({ route: leg, release: solution.releaseTimeSeconds, arrival: routeState.timeSeconds, correction: solution.scalarCorrection }));
      completed = true;
      break;
    }
    const waitForecast = new WorldForecast(routeState, 1);
    for (let i = 0; i < 20; i++)
      routeState = waitForecast.advance();
    if (detectInfrastructureCollision(routeState))
      throw new Error(`Route ${leg}: infrastructure collision while waiting`);
  }
  if (!completed)
    throw new Error(`Route ${leg}: no release window`);
}
