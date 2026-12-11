import { describe,it,expect } from 'vitest';
import { items,economy,earthRetirementOutputs,recipes } from './catalog';
import { elementsKg,massKg } from './analysis';
import { legacyEarthSupport,retireEarthEconomy,earthEconomyOutputs } from './earth-support';
import { previewBatchLoad,serviceDispatchRequest,type BatchLoading,type TransportService } from './services';
import { visibleEndings } from './ending-presentation';
import { artBindings } from '../assets/plan';

describe('inventory-led transport and retirement',()=>{
  const loading:BatchLoading={trigger:{kind:'when-full'},payloads:[{item:'internet-satellite',priority:10},{item:'commercial-satellite',priority:100}]};
  it('loads customer Items first and fills remaining mass with player satellites without moving stock',()=>{
    const stock={'commercial-satellite':3,'internet-satellite':120};
    const preview=previewBatchLoad(loading,stock,100000);
    expect(preview.cargo).toEqual({'commercial-satellite':3,'internet-satellite':40});
    expect(preview.remainingKg).toBe(0);expect(stock['internet-satellite']).toBe(120);
    expect(previewBatchLoad(loading,{'commercial-satellite':10,'internet-satellite':120},100000).cargo).toEqual({'commercial-satellite':5});
    expect(previewBatchLoad(loading,stock,19500).cargo).toEqual({'internet-satellite':19});
  });
  it('honors per-flight caps, rejects invalid rules and requires a physical budget for service requests',()=>{
    const capped:BatchLoading={trigger:{kind:'interval',seconds:86400},payloads:[{item:'commercial-satellite',priority:1,maxUnits:2},{item:'internet-satellite',priority:0}]};
    const available={'commercial-satellite':10,'internet-satellite':100};
    expect(previewBatchLoad(capped,available,100000).cargo).toEqual({'commercial-satellite':2,'internet-satellite':60});
    expect(()=>previewBatchLoad({...loading,payloads:[...loading.payloads,loading.payloads[0]]},available,100000)).toThrow();
    expect(()=>previewBatchLoad({...loading,payloads:[{item:'earth-economy',priority:1}]},{'earth-economy':1},1e16)).toThrow();
    const service:TransportService={id:'s',presetId:'customer-launch',mode:'automatic',vehicle:'starbarge',stops:['earth','leo','earth'],requestedVehicles:1,cargoTarget:{},priority:0,loading:capped};
    expect(()=>serviceDispatchRequest(service)).toThrow();
    expect(serviceDispatchRequest(service,{available,payloadKg:100000}).cargo).toEqual({'commercial-satellite':2,'internet-satellite':60});
  });
  it('retires the unique economy into its existing elemental mass once and removes cash',()=>{
    const capacity=Object.fromEntries(Object.keys(legacyEarthSupport.initialFlow).map(key=>[key,0])) as typeof legacyEarthSupport.initialFlow;
    const stock={...economy.startingInventory,'landfill-trash':123,person:100};
    const money={cashUsd:100,status:'active' as const};
    expect(()=>retireEarthEconomy(stock,money,capacity,false)).toThrow();
    expect(()=>retireEarthEconomy(stock,money,{...legacyEarthSupport.initialFlow},true)).toThrow();
    const after=retireEarthEconomy(stock,money,capacity,true);
    expect(after.inventory['earth-economy']).toBe(0);
    expect(after.inventory['landfill-trash']).toBe(123);expect(after.inventory.person).toBe(100);
    expect(after.money).toEqual({cashUsd:0,status:'retired'});
    expect(()=>retireEarthEconomy(after.inventory,after.money,capacity,true)).toThrow();
    const beforeElements=elementsKg({'earth-economy':1}),afterElements=elementsKg(earthRetirementOutputs);
    expect(massKg(earthRetirementOutputs)/items['earth-economy'].kgPerUnit).toBeCloseTo(1,12);
    for(const element of Object.keys(beforeElements))expect(afterElements[element]/beforeElements[element]).toBeCloseTo(1,12);
    expect(earthEconomyOutputs(after.inventory,86400,1).outputsByLocation['earth-atmosphere'].co2).toBe(0);
    expect(recipes.some(recipe=>'earth-economy' in recipe.inputs||'earth-economy' in recipe.outputs)).toBe(false);
    expect(economy.offers.some(offer=>offer.item==='earth-economy')).toBe(false);
  });
  it('keeps the Answer out of initial ending presentation and marks its art as completion-only',()=>{
    expect(visibleEndings([]).some(ending=>ending.id==='42')).toBe(false);
    expect(visibleEndings(['42']).some(ending=>ending.label==='42')).toBe(true);
    const binding=artBindings.find(binding=>binding.entity==='ending'&&binding.entityId==='42')!;
    expect(binding.hiddenUntilEnding).toBe('42');
    expect(binding.label).not.toContain('42');
  });
});
