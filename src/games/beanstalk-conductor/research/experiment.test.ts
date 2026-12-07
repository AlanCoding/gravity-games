import { describe, expect, it } from 'vitest';
import { runResearch } from './experiment';
import { createTerminalMatchedLadder } from '../physics/idealLadder';
import { getAvailableTransfers } from '../gameLogic';
import { allowedTransfers, type ResearchFlight } from './policy';
import { rk4, ResearchForecast } from './dynamics';
import { getEndpointState, length, sub } from '../physics/model';

const base={ratio:160/12,orbits:2,dt:0.2,wallSeconds:60};
describe('sustainability research controls',()=>{
  it('keeps the held ladder zero through cargo handling and reports real throughput and mass balance',()=>{
    const result=runResearch({...base,control:'frozen'});
    expect(result.endReason).toBe('time limit');
    expect(result.events.filter(e=>e.event==='catch').length).toBeGreaterThan(4);
    for(const event of result.events.filter(e=>e.event==='catch')) {
      expect(event.releaseResidual).toBeLessThan(1e-7);
      expect(event.catchResidual).toBeLessThan(1e-7);
      expect(event.miss).toBeLessThan(1e-7);
    }
    for(const row of result.snapshots){expect(row.massBalanceError).toBe(0);expect(row.maxRadiusDrift).toBeLessThan(1e-9);}
    expect(result.reservationsChecked).toBeGreaterThan(0);
  });
  it('keeps balanced admissions within one payload while still completing journeys in both directions',()=>{
    const result=runResearch({...base,control:'frozen',feedPolicy:'balanced',orbits:10});
    expect(result.endReason).toBe('time limit');
    for(const row of result.snapshots)expect(Math.abs(row.netAdmittedTons)).toBeLessThanOrEqual(12);
    const last=result.snapshots[result.snapshots.length-1];
    expect(last.deliveredTons).toBeGreaterThan(0);
    expect(last.disposedTons).toBeGreaterThan(0);
    const launches=result.events.filter(e=>e.event==='launch');
    const disposals=result.events.filter(e=>e.event==='catch' && e.destination==='planet-disposal');
    expect(last.disposedTons).toBe(disposals.reduce((sum,e)=>sum+e.massTons!,0));
    expect(last.admittedDownTons).toBe(launches.filter(e=>e.sourceOrigin && e.kind==='downmass').reduce((sum,e)=>sum+e.massTons!,0));
    for(const disposal of disposals)expect(launches.find(e=>e.id===disposal.id)?.sourceOrigin).toBe(false);
    for(const row of result.snapshots){
      expect(row.upmassBalanceError).toBe(0);
      expect(row.downmassBalanceError).toBe(0);
      expect(row.semiMajorAxes).toHaveLength(3);
      expect(row.semiMajorAxes.every(a=>a.value!==null && a.value>0)).toBe(true);
    }
    expect(result.events.filter(e=>e.event==='catch').every(e=>e.catchResidual!<1e-6)).toBe(true);
  });
  it('can checkpoint before an action and restart without losing cargo accounting',()=>{
    let checkpoint:ReturnType<typeof createTerminalMatchedLadder>['state']|undefined;
    const stopped=runResearch({...base,control:'frozen'},undefined,(state)=>{checkpoint=structuredClone(state);return false;});
    expect(stopped.endReason).toBe('audit checkpoint');
    expect(stopped.events).toHaveLength(0);
    const continued=runResearch({...base,control:'frozen',releaseCap:0.01},undefined,undefined,{state:checkpoint!,admittedUpTons:0,admittedDownTons:0,deliveredTons:0,disposedTons:0,launches:0,preferredSource:'upmass'});
    expect(continued.endReason).toBe('time limit');
    expect(continued.events.filter(e=>e.event==='launch').length).toBeGreaterThan(0);
    expect(continued.events.filter(e=>e.event==='launch').every(e=>e.releaseResidual!<=0.01+1e-9)).toBe(true);
    expect(continued.snapshots.every(s=>s.upmassBalanceError===0 && s.downmassBalanceError===0)).toBe(true);
  });
  it('keeps no-cargo numerical drift small and distinguishes no throughput from zero-cost operations',()=>{
    const result=runResearch({...base,control:'unloaded'});
    const last=result.snapshots[result.snapshots.length-1];
    expect(last.completed).toBe(0);
    expect(last.periodRms).toBeNull();
    expect(last.maxEndpointVelocityDrift).toBeLessThan(0.001);
  });
  it('reserves both ends of both tethers but allows independent routes',()=>{
    const state=createTerminalMatchedLadder().state;
    const surface=getAvailableTransfers(state).find(t=>t.sourceBarbellId==='civic-prime-space-gun')!;
    const flights=[{target:surface} as ResearchFlight];
    const available=allowedTransfers(state,flights);
    expect(available.some(t=>t.sourceBarbellId==='civic-prime-space-gun')).toBe(false);
    expect(available.some(t=>t.sourceBarbellId==='fleet-central-downmass-source')).toBe(true);
  });
  it('matches eager RK4 samples exactly when requests repeat or move backward in time',()=>{
    const state=createTerminalMatchedLadder().state;
    const step=0.2, horizon=5;
    const eager=[state];
    for(let t=step;t<horizon+step;t+=step)eager.push(rk4(eager[eager.length-1],step));
    const forecast=new ResearchForecast(state,horizon,step);
    for(const time of [0,0.13,4.91,1.27,4.91,5,0.13]) {
      const index=Math.min(eager.length-1,Math.floor(time/step));
      const start=eager[index],remainder=Math.max(0,time-start.timeSeconds);
      const expected=remainder<1e-10?start:rk4(start,remainder);
      const actual=forecast.sample(time);
      expect(actual).toEqual(expected);
      actual.barbells[0].center.x=999;
      actual.barbells[0].inner.upmassTons=999;
      expect(forecast.sample(time)).toEqual(expected);
    }
  });
  it('samples fractional times consistently without mutating the committed reference',()=>{
    const state=createTerminalMatchedLadder().state;
    const forecast=new ResearchForecast(state,5,0.2);
    const actual=forecast.sample(0.13),expected=rk4(state,0.13);
    expect(length(sub(getEndpointState(actual.barbells[0],'outer').position,getEndpointState(expected.barbells[0],'outer').position))).toBeLessThan(1e-12);
    actual.barbells[0].inner.upmassTons=999;
    expect(forecast.sample(0.13).barbells[0].inner.upmassTons).toBe(0);
    expect(()=>forecast.sample(5.1)).toThrow();
    expect(state.timeSeconds).toBe(0);
  });
});
