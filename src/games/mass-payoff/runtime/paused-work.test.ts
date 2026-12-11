import {describe,it,expect} from 'vitest';
import './register';
import {initialWorld,available,credit,DAY,atomic} from './state';
import {startProduction,cancelBatch,cancelLocation,queueSolution,runInstructions,running} from './production';
import {advance} from './engine';
import {serialize,deserialize} from './persistence';
import {ledgerMass,contents,deposit} from './materials';
import {locationItem,runAutomaticProduction} from './automation';
import {constructionRobot} from '../data/catalog';
function site(){const w=initialWorld();for(const [id,q] of Object.entries(constructionRobot.components))credit(w,'earth',id,q*2,true);return w;}
const localMass=(w:ReturnType<typeof site>)=>ledgerMass(w.inventories.earth)+w.batches.filter(running).filter(b=>b.location==='earth').reduce((n,b)=>n+ledgerMass(b.inputs),0);
describe('whole batch cancellation replaces process pause',()=>{
 it('refunds inputs, releases every worker and is idempotent',()=>{const w=site(),stock={...w.inventories.earth},mass=localMass(w),free=available(w,'earth')['robot'];const id=startProduction(w,'earth','build-robot',2);expect(available(w,'earth')['robot']).toBeLessThan(free);w.time+=100;cancelBatch(w,id);expect(available(w,'earth')['robot']).toBe(free);expect(w.inventories.earth.steel).toBe(stock.steel);expect(localMass(w)).toBeCloseTo(mass,5);cancelBatch(w,id);expect(localMass(w)).toBeCloseTo(mass,5);expect(w.batches.find(b=>b.id===id)?.status).toBe('cancelled');});
 it('creates linked concrete batches immediately and cancels the whole solution',()=>{const w=site();queueSolution(w,'earth','robot',1);const root=w.batches.find(b=>b.solution)!;expect(root.status).toBe('queued');expect(root.rootId).toBe(root.id);runInstructions(w);expect(w.batches.find(b=>b.id===root.id)?.status).toBe('running');cancelBatch(w,root.id,true);expect(w.batches.every(b=>b.status==='cancelled')).toBe(true);expect(()=>deserialize(serialize(w))).not.toThrow();});
 it('cancels all local batches without changing future automation',()=>{const w=site();startProduction(w,'earth','build-robot');startProduction(w,'earth','build-robot');const c=locationItem(w,'earth','online-repair-bot'),before=structuredClone(c);cancelLocation(w,'earth');expect(w.batches.every(b=>b.status==='cancelled')).toBe(true);expect(c).toEqual(before);});
 it('does not queue a solution with missing local materials',()=>{const w=initialWorld(),before=serialize(w);expect(()=>atomic(w,d=>queueSolution(d,'moon-equator','robot',1))).toThrow('No executable');expect(serialize(w)).toBe(before);});
 it('refunds gas into batch-owned return containment after other work uses the source',()=>{const w=initialWorld();for(const [id,q] of Object.entries({'make-water-unit':1,'online-solar-array':1e6,'online-radiator':1e6,'industrial-vessel':10}))credit(w,'leo',id,q,true);deposit(w.inventories.leo,'hydrogen-gas',200);deposit(w.inventories.leo,'oxygen-gas',1600);const before=ledgerMass(w.inventories.leo),id=startProduction(w,'leo','make-water');const b=w.batches.find(b=>b.id===id)!;expect(b.refundInputs).toBeDefined();cancelBatch(w,id);expect(contents(w.inventories.leo,'hydrogen-gas')).toBeCloseTo(200,8);expect(ledgerMass(w.inventories.leo)).toBeCloseTo(before,5);expect(Object.keys(w.inventories.leo)).not.toContain('hydrogen-gas');});
 it('one factory admits a whole robot even though assembly exceeds the hourly tick',()=>{
  const w=initialWorld();for(const [id,q] of Object.entries({'factory':1,'robot':20,'online-solar-array':1e6,'online-radiator':1e6,...constructionRobot.components}))credit(w,'leo',id,q,true);
  const config=locationItem(w,'leo','factory');config.processes=[{recipe:'build-robot',enabled:true}];runAutomaticProduction(w);
  const batch=w.batches.find(b=>b.location==='leo'&&b.recipe==='build-robot')!;expect(batch.count).toBe(1);expect(batch.reserved['robot']).toBeGreaterThan(0);expect(batch.finish-batch.start).toBeGreaterThan(3600);expect(w.inventories.leo.battery??0).toBe(0);
  cancelBatch(w,batch.id);expect(w.inventories.leo.battery).toBe(120);expect(locationItem(w,'leo','factory').autoEnabled).toBe(true);
 });
 it('auto off permits an admitted delayed batch to complete',()=>{const w=initialWorld();for(const [id,q] of Object.entries({'recover-water-unit':1000,'online-solar-array':1e8,'online-radiator':1e8,wastewater:1e7}))credit(w,'leo',id,q,true);runAutomaticProduction(w);const active=w.batches.filter(b=>b.location==='leo');expect(active).toHaveLength(1);expect(active[0].count).toBeGreaterThan(1);locationItem(w,'leo','recover-water-unit').autoEnabled=false;advance(w,DAY);expect(w.batches.filter(b=>b.location==='leo')).toHaveLength(0);expect(w.inventories.leo['liquid-water']).toBeGreaterThan(0);});
});
