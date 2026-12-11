import { describe,it,expect } from 'vitest';
import { legacyEarthSupport,replaceLegacyCapacity } from './earth-support';
import { earthAtmosphere,earthAtmosphereMassKg,scoopGas } from './earth-atmosphere';
import { locations } from './catalog';
import { excursionRequest } from './services';
describe('Earth exceptions',()=>{
  it('has one Earth surface and a separate non-travel gas account',()=>{
    expect(locations.filter(l=>l.id==='earth')).toHaveLength(1);
    expect(locations.some(l=>/starbase/i.test(l.id))).toBe(false);
    expect(locations.find(l=>l.id==='earth')!.initialInventoryKg).toEqual({'landfill-trash':30_720_000_000_000});
    expect(locations.find(l=>l.id==='earth-atmosphere')!.travelAllowed).toBe(false);
    expect(()=>excursionRequest('test','starbarge','leo','earth-atmosphere')).toThrow();
  });
  it('shuts down replaced legacy capacity without changing the configured baseline',()=>{
    const before={...legacyEarthSupport.initialFlow};
    const after=replaceLegacyCapacity(before,{civonsPerDay:100});
    expect(after.civonsPerDay).toBe(before.civonsPerDay-100);
    expect(before.civonsPerDay).toBe(legacyEarthSupport.initialFlow.civonsPerDay);
    const off=replaceLegacyCapacity(before,before);
    expect(Object.values(off).every(v=>v===0)).toBe(true);
    expect(()=>replaceLegacyCapacity(off,{civonsPerDay:1})).toThrow();
  });
  it('accounts for all atmospheric mass and can remove its last kg without replenishment',()=>{
    const initial=earthAtmosphere.initialInventoryKg;
    expect(Object.values(initial).reduce((a,b)=>a+b,0)).toBe(earthAtmosphereMassKg);
    const first=scoopGas(initial,{}, {'nitrogen-gas':1},1);
    expect(first.remainingAtmosphere['nitrogen-gas']).toBe(initial['nitrogen-gas']-1);
    expect(first.inventory['liquid-nitrogen']).toBe(1);
    const last=scoopGas(first.remainingAtmosphere,first.inventory,first.remainingAtmosphere,earthAtmosphereMassKg-1);
    expect(Object.values(last.remainingAtmosphere).every(kg=>kg===0)).toBe(true);
    expect(Object.values(last.inventory).reduce((a,b)=>a+b,0)).toBe(earthAtmosphereMassKg);
    expect(()=>scoopGas(last.remainingAtmosphere,last.inventory,{'oxygen-gas':1},1)).toThrow();
    expect(()=>scoopGas(initial,{}, {'oxygen-gas':2},1)).toThrow();
    expect(initial['nitrogen-gas']).toBe(first.remainingAtmosphere['nitrogen-gas']+1);
  });
});
