import { describe,it,expect } from 'vitest';
import { items,recipes,type Recipe } from './catalog';
import { populationScenario,countPeople,residentDemand,allocateHabitat,moneyRetiredObjective,humanForms } from './population';
import { planRecipeStart } from './function-allocation';
const context={solarAvailability:1,solarDistanceAu:1};
describe('people, habitats and civil services',()=>{
  it('initializes conserved people and fixed preference groups without production recipes',()=>{
    expect(countPeople(populationScenario.initialEarthInventory)).toBe(8_200_000_000);
    expect(populationScenario.initialEarthInventory['person-true-believer']).toBe(1_000_000);
    expect(populationScenario.initialEarthInventory['person-redneck']).toBe(1_000_000);
    for(const id of Object.keys(humanForms))expect(items[id].kind).toBe('living');
    for(const r of recipes)for(const group of ['ordinary','true-believer','redneck']) {
      const count=(stock:Record<string,number>)=>Object.entries(stock).reduce((n,[id,q])=>n+(humanForms[id]===group?q:0),0);
      expect(count(r.inputs)).toBe(count(r.outputs));
    }
    expect(countPeople({'hibernating-redneck':1,person:2})).toBe(3);
    expect(()=>countPeople({person:0.5})).toThrow();
  });
  it('shares habitat volume between humans and biomatter without multiplying space',()=>{
    const result=allocateHabitat({'minimal-habitat':1},{'person-true-believer':20,biomatter:6000},[
      {habitatItem:'minimal-habitat',occupantItem:'person-true-believer',quantity:20},
      {habitatItem:'minimal-habitat',occupantItem:'biomatter',quantity:6000},
    ]);
    expect(result.remainingVolume['minimal-habitat']).toBe(0);
    expect(Object.values(result.unassigned).every(q=>q===0)).toBe(true);
    expect(()=>allocateHabitat({'minimal-habitat':1},{'person-true-believer':51},[{habitatItem:'minimal-habitat',occupantItem:'person-true-believer',quantity:51}])).toThrow();
  });
  it('rejects low-quality habitat regardless of surplus volume and permits a palace forest',()=>{
    expect(()=>allocateHabitat({'minimal-habitat':1000000},{person:1},[{habitatItem:'minimal-habitat',occupantItem:'person',quantity:1}])).toThrow('quality');
    expect(()=>allocateHabitat({'standard-habitat':1000000},{'person-redneck':1},[{habitatItem:'standard-habitat',occupantItem:'person-redneck',quantity:1}])).toThrow('quality');
    const result=allocateHabitat({'palace-habitat':1},{'person-redneck':1,biomatter:495000},[
      {habitatItem:'palace-habitat',occupantItem:'person-redneck',quantity:1},
      {habitatItem:'palace-habitat',occupantItem:'biomatter',quantity:495000},
    ]);
    expect(result.remainingVolume['palace-habitat']).toBe(0);
  });
  it('expresses services and information as ongoing demand, not inventory items',()=>{
    const demand=residentDemand({person:10});
    expect(demand.informationBitsPerSecond).toBe(10e9);
    expect(demand.civonsPerDay).toBe(10);
    expect(items.civon).toBeUndefined();expect(items.information).toBeUndefined();
    const services=recipes.find(r=>r.id==='provide-civil-services')!;
    expect(Object.keys(services.inputs).length).toBeGreaterThan(5);
    expect(services.emits).toEqual([{function:'services',amount:1000/86400,unit:'civon/s'}]);
    expect(moneyRetiredObjective.requiresRelocation).toBe(false);
    expect(moneyRetiredObjective.requiresGovernmentControl).toBe(false);
  });
  it('requires nitrogen and carbon dioxide in food production and leaves people intact',()=>{
    const food=recipes.find(r=>r.id==='grow-food')!;
    expect(food.inputs['nitrogen-gas']).toBeGreaterThan(0);expect(food.inputs.co2).toBeGreaterThan(0);
    const support=recipes.find(r=>r.id==='support-person')!;
    expect(support.inputs.person).toBeUndefined();expect(support.outputs.person).toBeUndefined();
    expect(support.subjectItem).toBe('person');expect(items.person.supportRecipe).toBe(support.id);
  });
  it('spends published function budgets once, including more than one function type',()=>{
    const recipe:Recipe={...recipes[0],inputs:{},elementInputs:{},uses:[{kind:'require-function',function:'information',amount:1e9,unit:'bit/s'},{kind:'require-function',function:'services',amount:1/86400,unit:'civon/s'}]};
    const first=planRecipeStart(recipe,{}, {},{...context,functionSupply:{information:1e9,services:1/86400}});
    expect(first.remainingFunctionSupply).toEqual({information:0,services:0});
    expect(()=>planRecipeStart(recipe,{}, {},{...context,functionSupply:first.remainingFunctionSupply})).toThrow();
  });
});
