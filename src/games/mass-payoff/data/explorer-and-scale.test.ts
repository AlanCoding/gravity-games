import { describe,it,expect } from 'vitest';
import { compositionSlices,elementalMassView,initialMassView,quantityMass,recipeLinks,materialShortfalls } from './composition-view';
import { checkSupportDebit,type LocationSupportCache } from './support-cache';
import { advanceAggregateRate,advanceIdenticalJobs } from './aggregate-work';
import { recipes } from './catalog';

describe('composition explorer',()=>{
  it('preserves trace stock beside enormous masses and renormalizes only the displayed view',()=>{
    const stock={'nitrogen-gas':10**36,'aluminum-slag':125};
    const all=compositionSlices(stock),filtered=compositionSlices(stock,new Set(['nitrogen-gas']));
    expect(all.total).toBe(10**36+125);
    expect(filtered.visible).toBe(125);expect(filtered.slices[0].fraction).toBe(1);
    expect(stock['nitrogen-gas']).toBe(10**36);
    expect(compositionSlices(stock,new Set(Object.keys(stock))).slices).toEqual([]);
  });
  it('partitions every kg of Earth into elements without doubling legacy capital or people',()=>{
    const stock=initialMassView('earth'),elements=elementalMassView(stock);
    expect(Math.abs(Object.values(elements).reduce((a,b)=>a+b,0)-Object.values(stock).reduce((a,b)=>a+b,0))/Object.values(stock).reduce((a,b)=>a+b,0)).toBeLessThan(1e-14);
    expect(stock['earth-economy']).toBe(quantityMass('earth-economy',1));
    expect(stock.person).toBe(quantityMass('person',8_198_000_000));
    expect(initialMassView('leo')).toEqual({});
    expect(quantityMass('nitrogen-gas',0.125)).toBe(.125);
  });
  it('links pure-form substitutions and reports material deficits without claiming active production',()=>{
    const build=recipes.find(r=>r.id==='build-robot')!;
    expect(recipeLinks('aluminum-slag').consumes).toContain(build);
    expect(recipeLinks('robot').produces.some(r=>r.id==='repair-robot')).toBe(true);
    const stock={'aluminum-slag':quantityMass('aluminum-slag',250),steel:quantityMass('steel',150),electronics:quantityMass('electronics',75),polymer:quantityMass('polymer',25),battery:quantityMass('battery',120),'power-electronics':quantityMass('power-electronics',60)};
    expect(materialShortfalls(build,stock)).toEqual([]);
    expect(materialShortfalls(build,{...stock,electronics:0})).toEqual([{label:'electronics',mass:quantityMass('electronics',25)}]);
  });
});
describe('cached support floors',()=>{
  const cache:LocationSupportCache={configurationRevision:'v1',protectedQuantities:{robot:2,'solar-array':1000},protectedRecipeIds:['repair-robot']};
  it('allows surplus exports and blocks only the requested protected quantities without rerunning the plan',()=>{
    const stock={robot:3,'broken-robot':100,'solar-array':1200};
    expect(checkSupportDebit(cache,'v1',stock,{robot:1,'solar-array':200}).allowed).toBe(true);
    expect(checkSupportDebit(cache,'v1',stock,{robot:2}).blockedItems).toEqual(['robot']);
    expect(checkSupportDebit(cache,'v1',{...stock,robot:1},{robot:1}).allowed).toBe(false);
    expect(stock.robot).toBe(3);
  });
  it('requires a fresh cache after configuration changes and preserves huge integer boundaries',()=>{
    expect(checkSupportDebit(cache,'v2',{robot:1000},{robot:1}).reason).toBe('revalidate');
    const huge={...cache,protectedQuantities:{robot:10**12}};
    expect(checkSupportDebit(huge,'v1',{robot:10**12+1},{robot:1}).allowed).toBe(true);
    expect(checkSupportDebit(huge,'v1',{robot:10**12+1},{robot:2}).allowed).toBe(false);
  });
});
describe('grouped work',()=>{
  it('completes a huge synchronized cohort as one event, retaining its actual deadline',()=>{
    const count=10**12;
    expect(advanceIdenticalJobs(count,100,99).completedUnits).toBe(0);
    expect(advanceIdenticalJobs(count,1,1).completedUnits).toBe(count);
  });
  it('carries fractional work exactly and agrees across time chunking',()=>{
    const rate=10**12+1;
    const first=advanceAggregateRate(rate,7,5),second=advanceAggregateRate(rate,7,11,first.carry),whole=advanceAggregateRate(rate,7,16);
    expect(first.completedUnits+second.completedUnits).toBe(whole.completedUnits);
    expect(second.carry).toBe(whole.carry);
    expect(advanceAggregateRate(1,3,2)).toEqual({completedUnits:0,carry:2});
  });
});
