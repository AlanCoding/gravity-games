import { describe,it,expect } from 'vitest';
import { items,recipes,type Recipe } from './catalog';
import { planRecipeStart,providedFunctions,advanceCohortUse } from './function-allocation';
import { elementsKg } from './analysis';
const context={solarAvailability:1,solarDistanceAu:1};
const repair=recipes.find(r=>r.id==='repair-robot')!;
const inUse={robot:1,'robot-repair-factory':1,'solar-array':1010,radiator:1010};
const stock={...inUse,'broken-robot':1,electronics:5};
describe('functional recipe dependencies',()=>{
  it('reserves working providers separately from consumed materials',()=>{
    const plan=planRecipeStart(repair,stock,inUse,context);
    expect(plan.consumed).toEqual({'broken-robot':1,electronics:5});
    expect(plan.inUse).toEqual(inUse);
    expect(plan.provided['electric-power']).toBe(202000);
    expect(plan.remainingAvailable.robot).toBe(0);
    expect(stock.robot).toBe(1);
    const incoming=elementsKg(plan.consumed),outgoing=elementsKg(repair.outputs);
    for(const el of Object.keys(incoming))expect(incoming[el]).toBeCloseTo(outgoing[el],10);
  });
  it('rejects missing plants, broken helpers, and double booking',()=>{
    expect(()=>planRecipeStart(repair,stock,{...inUse,'robot-repair-factory':0},context)).toThrow('in-use robot-repair-factory');
    expect(()=>planRecipeStart(repair,stock,{...inUse,robot:0},context)).toThrow('construction');
    const first=planRecipeStart(repair,stock,inUse,context);
    expect(()=>planRecipeStart(repair,first.remainingAvailable,inUse,context)).toThrow();
    expect(providedFunctions({'broken-robot':5},context).construction).toBe(0);
    expect(()=>planRecipeStart(repair,stock,{...inUse,robot:0.5},context)).toThrow();
  });
  it('adds interchangeable function providers and applies local sunlight',()=>{
    // Alternative content fixture: a provider is recognized through its function, not its item ID.
    const alternative={...items['solar-array'],id:'other-panel',provides:[{function:'electric-power' as const,amount:400,unit:'W' as const,scaling:'solar' as const}]};
    const definitions={...items,'other-panel':alternative};
    expect(providedFunctions({'solar-array':500,'other-panel':250},context,definitions)['electric-power']).toBe(200000);
    expect(providedFunctions({'solar-array':1000},{solarAvailability:0.5,solarDistanceAu:2})['electric-power']).toBe(25000);
    expect(()=>planRecipeStart(repair,stock,inUse,{solarAvailability:0.5,solarDistanceAu:2})).toThrow('electric-power');
    expect(providedFunctions({battery:1000},context)['electric-power']).toBe(0);
  });
  it('allows function-free recipes and prevents consuming an in-use unit',()=>{
    const noFunctions:Recipe={...repair,uses:[]};
    expect(planRecipeStart(noFunctions,{'broken-robot':1,electronics:5},{},context).inUse).toEqual({});
    const conflict:Recipe={...repair,inputs:{robot:1},elementInputs:{}};
    expect(()=>planRecipeStart(conflict,stock,inUse,context)).toThrow('robot');
  });
  it('counts repeated requirements and reserves multifunction equipment only once',()=>{
    const duplicate:Recipe={...repair,uses:[...repair.uses,{kind:'require-function',function:'electric-power',amount:1,unit:'W'}]};
    expect(()=>planRecipeStart(duplicate,stock,inUse,context)).toThrow('electric-power');
    const exactAndFunction:Recipe={...repair,uses:[...repair.uses,{kind:'use-item',item:'robot',quantity:1}]};
    expect(planRecipeStart(exactAndFunction,stock,inUse,context).inUse.robot).toBe(1);
  });
  it('wears active cohorts into mass-identical broken forms at an event boundary',()=>{
    const cohort={item:'robot',quantity:20,remainingUseSeconds:10};
    expect(advanceCohortUse(cohort,0)).toEqual(cohort);
    expect(advanceCohortUse(cohort,4).remainingUseSeconds).toBe(6);
    expect(()=>advanceCohortUse(cohort,11)).toThrow();
    const broken=advanceCohortUse(cohort,10);
    expect(broken).toEqual({item:'broken-robot',quantity:20,remainingUseSeconds:0});
    expect(items[broken.item].kgPerUnit).toBe(items.robot.kgPerUnit);
    expect(items[broken.item].composition).toEqual(items.robot.composition);
    expect(items[broken.item].provides).toEqual([]);
  });
});
