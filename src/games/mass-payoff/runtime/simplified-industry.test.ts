import {describe,it,expect} from 'vitest';
import './register';
import {items,recipes} from '../data/catalog';
import {validateCatalog} from '../data/analysis';
import {stationaryIds} from '../data/stationary';
import {initialWorld,credit,DAY} from './state';
import {maintenanceKgPerDay} from './online-catalog';
import {locationItem,runAutomaticProduction} from './automation';
import {cancelBatch,finishProduction,compileProduction} from './production';
import {ledgerMass,contents} from './materials';
import {humanProgram,assessPopulation} from './human-capacity';
const fixture=()=>{const w=initialWorld();w.inventories.mars={};for(const [id,q] of Object.entries({robot:100,'robot-repair-factory':1,'online-solar-array':1e6,'online-radiator':1e6,'gas-vessel':100}))credit(w,'mars',id,q,true);return w;};
describe('simple stationary industry and biological recovery',()=>{
 it('has one durable stationary Item with connection materials in its construction bill',()=>{
  for(const id of stationaryIds){expect(items[id],id).toBeDefined();expect(items[`online-${id}`],id).toBeUndefined();expect(items[id].endOfLife,id).toBeUndefined();expect(items[id].lifetimeDays,id).toBeNull();expect(maintenanceKgPerDay(id),id).toBe(0);expect(recipes.some(r=>r.id===`commission-${id}`),id).toBe(false);}
  expect(recipes.find(r=>r.id==='build-factory')!.elementInputs.Cu).toBe(50);
  expect(validateCatalog()).toEqual([]);
 });
 it('uses the same whole-worker rounding when slowing construction to the available grid',()=>{
  const w=fixture();w.inventories.mars['online-solar-array']=6000;w.inventories.mars['online-radiator']=1000;
  for(const [id,q] of Object.entries({factory:1,steel:35000,'native-copper':3000,'aluminum-metal':15000,electronics:15000,polymer:15000}))credit(w,'mars',id,q,true);
  const p=compileProduction(w,'mars','build-refinery',1);expect(p.duration).toBeLessThan(60*DAY);expect(p.reserved.robot).toBeLessThanOrEqual(16);
 });
 it('repairs first, otherwise automatically scraps a broken robot into components',()=>{
  for(const repair of [true,false]){const w=fixture();credit(w,'mars','broken-robot',1,true);if(repair)credit(w,'mars','electronics',5,true);const before=ledgerMass(w.inventories.mars);
   runAutomaticProduction(w);const b=w.batches.find(b=>b.location==='mars'&&['repair-robot','scrap-broken-robot'].includes(b.recipe))!;expect(b.recipe).toBe(repair?'repair-robot':'scrap-broken-robot');expect(b.actorItem).toBe('robot-repair-factory');w.time=b.finish;finishProduction(w);expect(ledgerMass(w.inventories.mars)).toBeCloseTo(before,6);
   if(!repair){expect(w.inventories.mars.battery).toBe(120);expect(w.inventories.mars.electronics).toBe(20);expect(w.inventories.mars['robot-repair-residue']).toBe(5);expect(w.inventories.mars['hydrogen-gas']).toBeUndefined();}
  }
 });
 it('aggregates broken-robot scrapping and cancels with full inputs and free workers',()=>{
  const w=fixture();credit(w,'mars','robot-repair-factory',1,true);credit(w,'mars','broken-robot',2,true);runAutomaticProduction(w);const b=w.batches.find(b=>b.recipe==='scrap-broken-robot')!;expect(b.count).toBe(2);expect(b.finish-b.start).toBe(recipes.find(r=>r.id==='build-robot')!.durationSeconds*10);cancelBatch(w,b.id);expect(w.inventories.mars['broken-robot']).toBe(2);expect(b.reserved).toEqual({});
 });
 it('recovers biological waste into the unchanged food feedstock and conserves mass',()=>{
  const w=fixture();credit(w,'mars','nutrient-recovery-unit',1,true);credit(w,'mars','biological-residue',55,true);const before=ledgerMass(w.inventories.mars);runAutomaticProduction(w);const b=w.batches.find(b=>b.recipe==='recover-biological-waste')!;expect(b.actorItem).toBe('nutrient-recovery-unit');w.time=b.finish;finishProduction(w);expect(contents(w.inventories.mars,'nitrogen-gas')).toBeGreaterThan(0);expect(w.inventories.mars['red-phosphorus']).toBeGreaterThan(0);expect(ledgerMass(w.inventories.mars)).toBeCloseTo(before,6);expect(recipes.find(r=>r.id==='grow-food')!.inputs['biological-residue']).toBeUndefined();
 });
 it('plans local replacement feed and nutrient recovery without requiring plasma or zero solid waste',()=>{
  const w=initialWorld(),p=humanProgram('mars',{'person-true-believer':1000});expect(p.installation['plasma-arc-plant']).toBeUndefined();expect(p.rates['recover-biological-waste']).toBeGreaterThan(0);expect(p.rates['recover-copper-bearing-basalt']).toBeGreaterThan(0);for(const [id,q] of Object.entries(p.stock))credit(w,'mars',id,q,true);
  credit(w,'mars','service-trash',1e6,true);expect(assessPopulation(w,'mars',{'person-true-believer':1000}).feasible).toBe(true);
  delete w.inventories.mars['copper-bearing-basalt'];expect(assessPopulation(w,'mars',{'person-true-believer':1000}).blockers).toContain('Local natural feed exhausted: copper-bearing-basalt');
 });
 it('allows nutrient recovery automation to be disabled independently of active batches',()=>{const w=fixture();credit(w,'mars','nutrient-recovery-unit',1,true);credit(w,'mars','biological-residue',55,true);runAutomaticProduction(w);const b=w.batches.find(b=>b.recipe==='recover-biological-waste')!;locationItem(w,'mars','nutrient-recovery-unit').autoEnabled=false;w.time=b.finish;finishProduction(w);w.time+=DAY;runAutomaticProduction(w);expect(w.batches.filter(b=>b.recipe==='recover-biological-waste'&&b.status==='running')).toHaveLength(0);});
});
