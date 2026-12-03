import type { TransferOpportunity } from './gameLogic';

/** Balance source admissions, not intermediate hops. Existing cargo is never blocked by this rule. */
export function allowedByFeedBalance(target: TransferOpportunity, netAdmittedTons: number): boolean {
  if (target.mode !== 'source-load' || Math.abs(netAdmittedTons) < 1e-9) return true;
  return netAdmittedTons > 0 ? target.kind === 'downmass' : target.kind === 'upmass';
}

export function flowLine(label: string, up: number, down: number): string {
  const net = up - down;
  return `${label}: ↑ ${up} t · ↓ ${down} t · Net ${Math.abs(net)} t${net > 0 ? ' up' : net < 0 ? ' down' : ' (balanced)'}`;
}
