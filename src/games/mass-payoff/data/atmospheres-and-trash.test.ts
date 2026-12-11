import { describe,it,expect } from 'vitest';
import { atmospheres } from './atmospheres';
import { bodies } from './bodies';
import { items,locations,recipes } from './catalog';
import { scoopGas } from './earth-atmosphere';
import { earthEconomyOutputs } from './earth-support';
import { earthBaseline } from './earth-baseline';
import { elementsKg,massKg } from './analysis';
import { excursionRequest } from './services';
describe('planetary atmosphere inventories',()=>{
  it('gives every planet a finite non-travel gas account and partitions body mass once',()=>{
    expect(atmospheres.map(a=>a.planetId).sort()).toEqual(['earth','jupiter','mars','mercury','neptune','saturn','uranus','venus']);
    for(const a of atmospheres) {
      expect(Object.values(a.initialInventoryKg).reduce((n,kg)=>n+kg,0)).toBe(a.initialMassKg);
      expect(a.initialMassKg).toBeGreaterThan(0);
      const location=locations.find(l=>l.id===a.locationId)!;
      expect(location.travelAllowed).toBe(false);
      expect(location.initialInventoryKg).toEqual(a.initialInventoryKg);
      expect(()=>excursionRequest('x','starbarge','leo',a.locationId)).toThrow();
      if(a.planetId!=='earth') {
        const body=bodies.find(b=>b.id===a.planetId)!;
        const other=Object.entries(body.initialInventoryByLocation).filter(([id])=>id!==a.locationId).flatMap(([,stock])=>Object.values(stock)).reduce((n,kg)=>n+kg,0);
        expect(other+a.initialMassKg).toBe(body.initialMassKg);
      }
    }
    expect(locations.find(l=>l.id==='mars')!.initialInventoryKg.co2).toBeUndefined();
    expect(locations.find(l=>l.id==='venus')!.initialInventoryKg['nitrogen-gas']).toBeUndefined();
  });
  it('can debit the last kg of every representative gas without creating or losing mass',()=>{
    for(const a of atmospheres) {
      const result=scoopGas(a.initialInventoryKg,{},a.initialInventoryKg,a.initialMassKg);
      expect(Object.values(result.remainingAtmosphere).every(kg=>kg===0)).toBe(true);
      expect(Object.values(result.inventory).reduce((n,kg)=>n+kg,0)).toBe(a.initialMassKg);
      for(const id of Object.keys(result.inventory))expect(items[id]).toBeDefined();
      expect(()=>scoopGas(result.remainingAtmosphere,result.inventory,{[Object.keys(a.initialInventoryKg)[0]]:1},1)).toThrow();
    }
  });
});
describe('service trash and plasma decomposition',()=>{
  it('turns all consumed service material into composition-defined local trash',()=>{
    const service=recipes.find(r=>r.id==='provide-civil-services')!;
    expect(service.outputs).toEqual({'service-trash':1100});
    const input=elementsKg(service.inputs),output=elementsKg(service.outputs);
    expect(massKg(service.inputs)).toBe(massKg(service.outputs));
    for(const el of Object.keys(input))expect(output[el]).toBeCloseTo(input[el],10);
    expect(items['service-trash'].kind).toBe('mixture');
  });
  it('attributes legacy landfill and gross CO2 to the unique Item and stops when it is absent',()=>{
    const output=earthEconomyOutputs({'earth-economy':1},365.25*86400,1);
    expect(output.outputsByLocation.earth['landfill-trash']).toBe(earthBaseline.waste.generatedKgPerYear*0.30);
    expect(output.outputsByLocation['earth-atmosphere'].co2).toBe(43.3e12);
    expect(output.outputsByLocation.earth).not.toHaveProperty('service-trash');
    const absent=earthEconomyOutputs({},365.25*86400,1);
    expect(absent.outputsByLocation.earth['landfill-trash']).toBe(0);
    expect(absent.outputsByLocation['earth-atmosphere'].co2).toBe(0);
    expect(()=>earthEconomyOutputs({'earth-economy':2},1,1)).toThrow();
    expect(()=>earthEconomyOutputs({'earth-economy':1},1,1.1)).toThrow();
  });
  it('recovers elemental forms through powered plasma recipes without touching people',()=>{
    const arc=recipes.find(r=>r.id==='plasma-arc-service-trash')!;
    expect(arc.inputs).toEqual({'service-trash':1000});
    expect(arc.uses).toContainEqual({kind:'use-item',item:'plasma-arc-plant',quantity:1});
    expect(arc.uses.some(u=>u.kind==='require-function'&&u.function==='electric-power'&&u.amount>0)).toBe(true);
    for(const id of Object.keys(arc.outputs)) {
      expect(items[id].kind).toBe('material-form');
      expect(Object.values(items[id].composition)).toEqual([1]);
    }
    expect(arc.outputs['aluminum-slag']).toBeGreaterThan(0);
    expect(arc.outputs['amorphous-carbon']).toBeGreaterThan(0);
    expect(recipes.filter(r=>r.id.startsWith('plasma-arc-')).every(r=>Object.keys(r.inputs).every(id=>!items[id].populationGroup))).toBe(true);
    expect(massKg(arc.outputs)).toBeCloseTo(1000,10);
  });
});
