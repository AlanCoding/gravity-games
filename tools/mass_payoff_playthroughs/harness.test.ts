import {describe,it,expect} from 'vitest';
import {Campaign,replay,hash,encode,decode,execute} from './harness';
import {supportBootstrapAudit} from './audit';
import {runStrategy,validateInput} from './strategies';
import {DAY,atomic} from '../../src/games/mass-payoff/runtime/state';
import {cancelBatch} from '../../src/games/mass-payoff/runtime/production';
import {Q,clone} from '../../src/games/mass-payoff/runtime/exact';

describe('normal-start playthrough evidence',()=>{
  it('cancels concrete work without recreating it or disabling automation',()=>{
    const c=new Campaign(20);c.act({kind:'produce',location:'earth',recipe:'build-factory',count:1,buy:true});const job=c.world.batches[0].id;
    atomic(c.world,w=>cancelBatch(w,job));execute(c.world,{kind:'cancel',job});execute(c.world,{kind:'advance',seconds:DAY});expect(c.world.batches.filter(b=>b.recipe==='build-factory'&&b.status!=='cancelled')).toHaveLength(0);
  });
  it('replays paid customer service and records an atomic rejected retirement',()=>{
    const c=new Campaign(50);
    c.act({kind:'refurbishment-instruction'});c.act({kind:'commercial-schedule'});c.wait(21*DAY);
    expect(c.world.inventories.leo['delivered-commercial']).toBe(10*Q);
    expect(c.world.cash).toBeGreaterThan(5_000_000_000*Q);
    const before=hash(c.world);c.act({kind:'retire'},true);expect(hash(c.world)).toBe(before);
    expect(hash(replay(decode(encode(c.trace))))).toBe(hash(c.world));
    expect(c.verify().massRelativeError).toBeLessThan(2e-12);
  });
  it('records and replays ordered LocationItem automation without granting inventory',()=>{
    const c=new Campaign(2),inventory=JSON.stringify(c.world.inventories);
    c.act({kind:'auto',location:'earth',item:'refurbishment-bay',enabled:true,recipes:['refurbish-starbarge']});
    expect(JSON.stringify(c.world.inventories)).toBe(inventory);
    expect(c.world.instructions).toEqual([]);
    expect(c.world.locationItems['earth|refurbishment-bay'].processes).toEqual([{recipe:'refurbish-starbarge',enabled:true}]);
    c.wait(DAY);expect(c.verify().replay).toBe('identical');
  });
  it('detects altered commands instead of accepting a different ending transcript',()=>{
    const c=new Campaign(2);c.wait(DAY);
    const trace=clone(c.trace);trace[0].command={kind:'advance',seconds:2*DAY};
    expect(()=>replay(trace)).toThrow('Replay diverged');
  });
  it('does not demand startup wastes or gate their producers behind certification',()=>{
    const audit=supportBootstrapAudit();
    expect(audit.blocked).toBe(false);
    expect(audit.records.map(r=>r.item)).toEqual(['wastewater','biological-residue','service-trash']);
    for(const r of audit.records){
      expect(r.unreachableBeforeFirstCertificate).toBe(false);
      expect(Number(r.requiredKgPer1000.earth)).toBe(0);
      expect(Number(r.requiredKgPer1000.mars)).toBe(0);
      expect(r.producers.every(p=>!p.certificateOnly)).toBe(true);
    }
  });
  it('respects a short input horizon without skipping the clock or claiming completion',()=>{
    const {campaign:c,outcome}=runStrategy({id:'money-retired',title:'Short run',maximumDays:10,robotExpansion:100,factoryExpansion:8,industrialVesselsToBuild:10,supportBlocksToAttempt:1});
    expect(c.world.time).toBe(10*DAY);expect(c.world.endings).toEqual({});expect(outcome.status).toBe('horizon-reached');
    expect(c.verify().replay).toBe('identical');
  });
  it('rejects an input that exceeds the authored launch-load limit',()=>{
    expect(()=>validateInput({id:'42',title:'Invalid load',maximumDays:100,robotExpansion:100,factoryExpansion:8,satellitesToDeploy:100,satellitesPerLoad:11,maximumParallelBatches:10})).toThrow('at most ten');
  });
});
