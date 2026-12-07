import { createTerminalMatchedLadder } from './idealLadder';
import { DYNAMIC_MASS_TONS, FLEET_CENTRAL_ORBIT_RADIUS } from './initialState';
import type { BeanstalkSystemState } from './model';

/** Same terminal-matched geometry and 100:1 dry-barbell/payload ratio as research. */
export function createGameplaySystem(): BeanstalkSystemState {
  const { state } = createTerminalMatchedLadder(FLEET_CENTRAL_ORBIT_RADIUS);
  for (const barbell of state.barbells) barbell.dryMassTons = 100 * DYNAMIC_MASS_TONS / 2;
  return state;
}
