import { describe,expect,it } from 'vitest';
import { initialWorld,credit } from '../runtime/state';
import { Q,exact } from '../runtime/exact';
import { serialize } from '../runtime/persistence';
import { constructionSolution } from '../runtime/production';
import { tankKey } from '../runtime/content';
import { compileJourney,journeyRoutes } from '../runtime/transport';
import { mapRoutes,supplyOptions } from './logistics';

describe('visual production and logistics planning',()=>{
  it('charts executable maneuver budgets and labels the staged launch separately',()=>{
    for(const r of journeyRoutes)expect(mapRoutes.find(m=>m.from===r.from&&m.to===r.to)?.dv).toBe(r.from==='leo'&&r.to==='mars'?4500:r.dv);
    expect(mapRoutes.find(r=>r.from==='earth'&&r.to==='leo')?.dv).toBeNull();
    expect(mapRoutes.find(r=>r.from==='leo'&&r.to==='earth')?.dv).toBe(250);
    expect(mapRoutes.some(r=>r.to==='saturn-orbit'||r.to==='earth-moon-l1')).toBe(false);
  });
  it('traces existing intermediates without manufacturing or allocating them twice',()=>{
    const w=initialWorld();w.inventories.earth.electronics=exact(25);const before=serialize(w);
    const s=constructionSolution(w,'earth','robot',2*Q);
    const electronics=s.nodes.find(n=>n.item==='electronics')!;
    expect(electronics.used).toBe(exact(25));expect(electronics.required).toBeGreaterThan(electronics.used);
    expect(electronics.recipe).toBe('make-electronics');
    expect(s.nodes.find(n=>n.item==='robot')?.used).toBe(0);
    expect(s.nodes.every(n=>!n.parent||s.nodes.some(p=>p.key===n.parent))).toBe(true);
    expect(serialize(w)).toBe(before);
  });
  it('accepts an explicit process root and rejects mismatched output',()=>{
    const w=initialWorld();const s=constructionSolution(w,'earth','starbarge',Q,'refurbish-starbarge');
    expect(s.nodes[0].recipe).toBe('refurbish-starbarge');
    expect(s.nodes.some(n=>n.item==='worn-starbarge')).toBe(true);
    expect(()=>constructionSolution(w,'earth','robot',Q,'refurbish-starbarge')).toThrow('does not produce');
    expect(()=>constructionSolution(w,'earth','robot',0)).toThrow('positive');
  });
  it('offers an actually dispatchable direct supply load without mutating the world',()=>{
    const w=initialWorld();credit(w,'earth','steel',exact(500),true);const before=serialize(w);
    const s=supplyOptions(w,'leo','steel',exact(100)).find(s=>s.from==='earth')!;
    expect(s.status).toBe('ready');expect(s.plan!.cargo).toEqual({steel:exact(100)});
    expect(()=>compileJourney(w,s.plan!)).not.toThrow();expect(serialize(w)).toBe(before);
  });
  it('separates a modeled route from a missing craft or propellant',()=>{
    const w=initialWorld();credit(w,'leo','steel',exact(100),true);
    const s=supplyOptions(w,'llo','steel',exact(100)).find(s=>s.from==='leo')!;
    expect(s.status).toBe('setup');expect(s.reason).toMatch(/No available/);
    expect(s.legs).toHaveLength(1);
  });
  it('marks staged supply and retains later-leg requirements',()=>{
    const w=initialWorld();credit(w,'earth','steel',exact(500),true);
    const s=supplyOptions(w,'moon-equator','steel',exact(100)).find(s=>s.from==='earth')!;
    expect(s.status).toBe('staging');expect(s.legs!.length).toBeGreaterThan(1);
    expect(s.plan!.destination).toBe('leo');expect(s.legs![s.legs!.length-1].to).toBe('moon-equator');
    expect(s.reason).toContain('later legs');
  });
  it('ships a whole owned gas vessel including its shell, never loose gas',()=>{
    const w=initialWorld(),key=tankKey('gas-vessel','oxygen-gas',exact(10));credit(w,'earth',key,2*Q,true);
    const s=supplyOptions(w,'leo','oxygen-gas',exact(3)).find(s=>s.from==='earth')!;
    expect(s.cargoItem).toBe(tankKey('gas-vessel','oxygen-gas',6.9));expect(s.cargoQuantity).toBe(Q);expect(s.delivered).toBeCloseTo(6.9);
    expect(s.plan!.cargo['oxygen-gas']).toBeUndefined();expect(s.status).toBe('ready');
  });
  it('uses contained pure elements in the construction trace without changing inventory',()=>{
    const w=initialWorld();credit(w,'earth',tankKey('cryo-vessel','liquid-hydrogen',exact(100)),Q,true);
    credit(w,'earth','make-water-unit',Q,true);const before=serialize(w),s=constructionSolution(w,'earth','water',exact(900),'make-water');
    expect(s.missing).toEqual({});
    expect(s.nodes.find(n=>n.element==='H')?.used).toBe(exact(100));
    expect(s.nodes.find(n=>n.element==='O')?.used).toBe(exact(800));
    expect(serialize(w)).toBe(before);
  });
  it('sources equivalent pure-element forms without substituting compounds',()=>{
    const w=initialWorld();
    const key=tankKey('cryo-vessel','liquid-hydrogen',exact(100));credit(w,'earth',key,Q,true);
    const s=supplyOptions(w,'leo','hydrogen-gas',exact(10),'H').find(s=>s.from==='earth')!;
    expect(s.cargoItem).toBe(key);expect(s.available).toBe(exact(100));
    expect(s.plan!.cargo.methane).toBeUndefined();
  });
  it('excludes stock committed to other work',()=>{
    const w=initialWorld();w.inventories.leo.steel=exact(100);
    w.batches.push({id:'reserved',location:'leo',recipe:'test',count:1,inputs:{},outputs:{},reserved:{steel:exact(100)},functions:{},start:0,finish:10,paused:false});
    expect(supplyOptions(w,'llo','steel',exact(100)).some(s=>s.from==='leo')).toBe(false);
  });
  it('does not offer unsupported outer-system or oversized whole-item shipments',()=>{
    const w=initialWorld();credit(w,'saturn-orbit','steel',exact(100),true);credit(w,'earth','reservoir',Q,true);
    expect(supplyOptions(w,'leo','steel',exact(100)).find(s=>s.from==='saturn-orbit')?.status).toBe('unreachable');
    expect(supplyOptions(w,'leo','reservoir',Q).find(s=>s.from==='earth')?.plan).toBeUndefined();
  });
  it('caps bulk loads to the narrowest route leg and keeps the remaining stock',()=>{
    const w=initialWorld();credit(w,'earth','steel',exact(1e6),true);const before=serialize(w);
    const s=supplyOptions(w,'moon-equator','steel',exact(1e6)).find(s=>s.from==='earth')!;
    expect(s.delivered).toBeGreaterThan(0);expect(s.delivered).toBeLessThan(exact(1e6));
    for(const leg of s.legs!)expect(s.cargoQuantity!).toBeLessThanOrEqual(leg.limit);
    expect(serialize(w)).toBe(before);
  });
});
