import type { TransferLaunch, TransferOpportunity } from './gameLogic';
import type { TransferCompletion } from './traffic';

export type TransferRecord = {
  id: string;
  label: string;
  controller: 'manual' | 'auto';
  kind: 'upmass' | 'downmass';
  sourceOrigin: boolean;
  massTons: number;
  destinationKind?: string;
  releasedAt: number;
  releaseDeltaV: number;
  releaseSpeed: number;
  arrivedAt?: number;
  catchSpeed?: number;
  costVBucks?: number;
};

export class RunLedger {
  readonly records: TransferRecord[] = [];
  recordLaunch(launch: TransferLaunch, target: TransferOpportunity, deltaV: number, controller: 'manual' | 'auto'): TransferRecord {
    const record: TransferRecord = {
      id: launch.initialPayload.id, label: target.label, controller, kind: target.kind,
      massTons: target.massTons, destinationKind: target.destinationKind, sourceOrigin: target.mode === 'source-load',
      releasedAt: launch.releaseTimeSeconds, releaseDeltaV: deltaV, releaseSpeed: launch.releaseSpeed,
    };
    this.records.push(record);
    return record;
  }
  recordCatch(completion: TransferCompletion): void {
    const record = this.records.find(r => r.id === completion.payloadId);
    if (!record || record.arrivedAt !== undefined) return;
    record.arrivedAt = completion.arrivedAt;
    record.catchSpeed = completion.catchSpeed;
    record.costVBucks = completion.costVBucks;
  }
  flow() {
    const admitted = this.records.filter(r => r.sourceOrigin);
    const admittedUpTons = admitted.filter(r => r.kind === 'upmass').reduce((sum,r) => sum+r.massTons,0);
    const admittedDownTons = admitted.filter(r => r.kind === 'downmass').reduce((sum,r) => sum+r.massTons,0);
    const completedUpTons = this.records.filter(r => r.arrivedAt !== undefined && r.destinationKind === 'fleet-central').reduce((sum,r) => sum+r.massTons,0);
    const completedDownTons = this.records.filter(r => r.arrivedAt !== undefined && r.destinationKind === 'planet-disposal').reduce((sum,r) => sum+r.massTons,0);
    return { admittedUpTons, admittedDownTons, completedUpTons, completedDownTons,
      netAdmittedTons: admittedUpTons-admittedDownTons, netCompletedTons: completedUpTons-completedDownTons };
  }
  summary() {
    const caught = this.records.filter(r => r.arrivedAt !== undefined);
    const catches = caught.filter(r => r.destinationKind !== 'planet-disposal');
    const tetherReleases = this.records.filter(r => !r.sourceOrigin);
    return {
      launched: this.records.length,
      completed: caught.length,
      inFlight: this.records.length - caught.length,
      deliveredTons: caught.filter(r => r.destinationKind === 'fleet-central').reduce((sum,r) => sum+r.massTons,0),
      disposedTons: caught.filter(r => r.destinationKind === 'planet-disposal').reduce((sum,r) => sum+r.massTons,0),
      meanDeltaV: this.records.length ? this.records.reduce((sum,r) => sum+Math.abs(r.releaseDeltaV),0)/this.records.length : null,
      bestTetherDeltaV: tetherReleases.length ? Math.min(...tetherReleases.map(r => Math.abs(r.releaseDeltaV))) : null,
      meanTetherDeltaV: tetherReleases.length ? tetherReleases.reduce((sum,r) => sum+Math.abs(r.releaseDeltaV),0)/tetherReleases.length : null,
      meanCatchSpeed: catches.length ? catches.reduce((sum,r) => sum+r.catchSpeed!,0)/catches.length : null,
      netVBucks: caught.reduce((sum,r) => sum-r.costVBucks!,0),
    };
  }
}

export function transferReadout(record: TransferRecord): string {
  const deltaV = `${record.releaseDeltaV >= 0 ? '+' : ''}${record.releaseDeltaV.toFixed(Math.abs(record.releaseDeltaV) < 0.01 ? 4 : 2)}`;
  const arrival = record.arrivedAt === undefined ? 'In flight' : `${record.destinationKind === 'planet-disposal' ? 'Impact' : 'Catch'} ${record.catchSpeed!.toFixed(2)} m/s`;
  return `${record.controller === 'auto' ? 'Auto' : 'Manual'} · ${record.label}\nRelease Δv ${deltaV} m/s · orbital speed ${record.releaseSpeed.toFixed(2)} m/s · ${arrival}`;
}
