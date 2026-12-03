import { describe, expect, it } from 'vitest';
import { allowedByFeedBalance } from './flow';
import { RunLedger, type TransferRecord } from './runLedger';
import { getAvailableTransfers } from './gameLogic';
import { createInitialBeanstalkSystem } from './physics/initialState';
import { planAutoplay } from './autoplay';

const record = (id: string, kind: 'upmass'|'downmass', sourceOrigin: boolean, destinationKind?: string): TransferRecord => ({id,kind,sourceOrigin,destinationKind,label:id,controller:'manual',massTons:12,releasedAt:0,releaseDeltaV:0,releaseSpeed:1});
describe('mass flow and basic feed balance',()=>{
  it('counts source admissions immediately and completed journeys once, without counting intermediate hops again',()=>{
    const ledger=new RunLedger();
    ledger.records.push(record('feed-up','upmass',true),record('feed-down','downmass',true),record('hop','upmass',false),record('delivery','upmass',false,'fleet-central'));
    expect(ledger.flow()).toEqual({admittedUpTons:12,admittedDownTons:12,completedUpTons:0,completedDownTons:0,netAdmittedTons:0,netCompletedTons:0});
    const catchEvent={payloadId:'hop',arrivedAt:10,releaseDeltaV:0,releaseSpeed:1,catchSpeed:0,costVBucks:0};
    ledger.recordCatch(catchEvent);
    expect(ledger.flow().completedUpTons).toBe(0);
    ledger.recordCatch({...catchEvent,payloadId:'delivery'});
    ledger.recordCatch({...catchEvent,payloadId:'delivery'});
    expect(ledger.flow().netCompletedTons).toBe(12);
    expect(ledger.flow().netAdmittedTons).toBe(0);
    ledger.records.push({...record('disposal','downmass',false,'planet-disposal'),arrivedAt:12});
    expect(ledger.flow().netCompletedTons).toBe(0);
    expect(new RunLedger().flow().netAdmittedTons).toBe(0);
  });
  it('repairs manual imbalances while continuing to allow existing cargo',()=>{
    const source=getAvailableTransfers(createInitialBeanstalkSystem()).find(t=>t.kind==='upmass')!;
    expect(allowedByFeedBalance(source,36)).toBe(false);
    expect(allowedByFeedBalance({...source,kind:'downmass'},36)).toBe(true);
    expect(allowedByFeedBalance(source,-36)).toBe(true);
    expect(allowedByFeedBalance({...source,mode:'transfer'},36)).toBe(true);
    expect(allowedByFeedBalance({...source,mode:'cross-tether'},36)).toBe(true);
  });
  it('makes the real automatic planner choose the under-supplied feed even when its old preference says upmass',()=>{
    const plan=planAutoplay(createInitialBeanstalkSystem(),[],'upmass',{netAdmittedTons:12});
    expect(plan?.target.sourceBarbellId).toBe('fleet-central-downmass-source');
  });
});
