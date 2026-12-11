import { consumeInventory } from './inventory';
import { isPureForm, resolveRecipeInputs } from './recipe-inputs';
import { bodies } from './bodies';
import { explorationContracts,settleContract,initialContractPayloads,initialContractStock } from './contracts';
import { excursionRequest,serviceDispatchRequest,dispatchPayloadKg } from './services';
import { idealLloDelivery,lunarDeliveryTargets } from './delivery';
import { addService,deleteService, type TransportService } from './services';
import { describe,it,expect } from 'vitest';
import { validateCatalog,referenceCases,propellantKg,payoffDays,elementsKg } from './analysis';
import { items,recipes,locations,routes,economy } from './catalog';
describe('Mass Payoff first-pass data',()=>{
  it('balances every recipe by element and resolves all stock references',()=>expect(validateCatalog()).toEqual([]));
  it('connects every currently modeled location from Earth',()=>{
    const visited=new Set(['earth']);
    for(let i=0;i<locations.length;i++)for(const r of routes)if(visited.has(r.from))visited.add(r.to);
    for(const l of locations.filter(l=>l.travelAllowed!==false&&!visited.has(l.id)))expect(l.routeReadiness).toBe('pending');
  });
  it('has a purchase or construction path to every equipment class',()=>{
    const reachable=new Set(economy.offers.map(o=>o.item));
    for(const body of bodies)for(const stock of Object.values(body.initialInventoryByLocation))for(const id of Object.keys(stock))reachable.add(id);
    const functions=new Set<string>();
    for(let i=0;i<recipes.length;i++) {
      for(const id of [...reachable]) {
        if(items[id].wear)reachable.add(items[id].wear!.brokenItem);
        if(items[id].endOfLife)reachable.add(items[id].endOfLife!.brokenItem);
        for(const provider of items[id].provides)functions.add(provider.function);
      }
      for(const r of recipes)if(r.uses.every(use=>use.kind==='use-item'?reachable.has(use.item):functions.has(use.function))&&Object.keys(r.inputs).every(id=>reachable.has(id))&&Object.keys(r.elementInputs).every(el=>[...reachable].some(id=>isPureForm(id,el)))) {
        for(const id of Object.keys(r.outputs))reachable.add(id);
        for(const output of r.emits)functions.add(output.function);
      }
    }
    expect(Object.values(items).filter(i=>i.kind==='equipment'&&!reachable.has(i.id)).map(i=>i.id)).toEqual([]);
  });
  it('reproduces technical payoff and a rocket-equation anchor',()=>{
    expect(payoffDays(1000,10)).toBe(100);
    expect(payoffDays(1000,0)).toBe(Infinity);
    expect(propellantKg(1000,9.80665*300*Math.log(2),300)).toBeCloseTo(1000);
    expect(referenceCases().scoop.payoffDays).toBeCloseTo(415.4);
    expect(referenceCases().lunarDriver.packageKg).toBeLessThan(10000);
  });
});

describe('December 4 design constraints',()=>{
  it('keeps fuel and oxidizer separate at both launch stages',()=>{
    const b=economy.earthLaunch.boosterPropellantKg,s=economy.earthLaunch.shipPropellantKg;
    expect(b.methane+s.methane).toBeCloseTo(1e6);
    expect(b['liquid-oxygen']+s['liquid-oxygen']).toBeCloseTo(3.6e6);
    expect(locations.find(l=>l.id==='earth')!.initialInventoryKg).toEqual({'landfill-trash':30_720_000_000_000});
    expect(items['internet-satellite'].capabilities).toEqual({internetCapacity:1});
  });
  it('starts with minerals in ordinary location inventories and can consume every kg exactly',()=>{
    for(const body of bodies){
      let total=0;
      for(const [locationId,stock] of Object.entries(body.initialInventoryByLocation)) {
        expect(locations.find(l=>l.id===locationId)!.initialInventoryKg).toEqual(stock);
        for(const [id,kg] of Object.entries(stock)) {
          expect(items[id]).toBeDefined();expect(items[id].discrete).toBe(false); total+=kg;
          const first=consumeInventory(stock,{[id]:1});
          expect(first[id]).toBe(kg-1);
          const last=consumeInventory(first,{[id]:kg-1});
          expect(last[id]).toBe(0);
          expect(()=>consumeInventory(last,{[id]:1})).toThrow();
          expect(stock[id]).toBe(kg);
        }
      }
      expect(Math.abs(total-body.initialMassKg)/body.initialMassKg).toBeLessThan(2e-12);
    }
    const eros=locations.find(l=>l.id==='eros')!;
    expect(eros.initialInventoryKg.olivine).toBeGreaterThan(1000);
    expect(eros.initialInventoryKg.factory).toBeUndefined();
  });
  it('keeps forms distinct while allowing pure-element inputs to combine forms',()=>{
    expect(items.Al).toBeUndefined(); expect(items.C).toBeUndefined();
    const stock={'aluminum-metal':100,'aluminum-slag':150,anorthite:1000};
    expect(resolveRecipeInputs({inputs:{},elementInputs:{Al:250}},stock)).toEqual({'aluminum-metal':100,'aluminum-slag':150});
    expect(()=>resolveRecipeInputs({inputs:{},elementInputs:{Al:251}},stock)).toThrow();
    expect(resolveRecipeInputs({inputs:{graphite:2},elementInputs:{C:3}},{graphite:2,diamond:1,'amorphous-carbon':2})).toEqual({graphite:2,'amorphous-carbon':2,diamond:1});
    expect(()=>resolveRecipeInputs({inputs:{graphite:2},elementInputs:{}},{diamond:2})).toThrow();
    expect(()=>resolveRecipeInputs({inputs:{graphite:2},elementInputs:{C:1}},{graphite:2})).toThrow();
    expect(isPureForm('anorthite-slag','Al')).toBe(false);
    expect(stock['aluminum-metal']).toBe(100);
    const robot=recipes.find(r=>r.id==='build-robot')!;
    const debits=resolveRecipeInputs(robot,{...stock,steel:150,electronics:75,polymer:25,battery:120,'power-electronics':60});
    const consumed=elementsKg(debits),produced=elementsKg(robot.outputs);
    expect(Object.keys(consumed).sort()).toEqual(Object.keys(produced).sort());
    for(const el of Object.keys(consumed))expect(consumed[el]).toBeCloseTo(produced[el],10);
  });
  it('checks ideal transfer energy and leaves unsolved deliveries unpriced',()=>{
    const t=idealLloDelivery();
    const arrival=Math.sqrt(t.mu/t.apoluneM)-t.insertionMps;
    expect(t.launchMps**2/2-t.mu/t.radiusM).toBeCloseTo(arrival**2/2-t.mu/t.apoluneM,6);
    expect(t.insertionMps).toBeGreaterThan(0);
    expect(t.insertionMps).toBeLessThan(100);
    expect(lunarDeliveryTargets.every(t=>t.deltaVMps===null&&t.storageLimitKg===null)).toBe(true);
  });
  it('adds and deletes control definitions without owning inventory or missions',()=>{
    const service:TransportService={id:'s1',presetId:'customer-launch',mode:'manual',vehicle:'starbarge',stops:['earth','leo','earth'],requestedVehicles:1,cargoTarget:{},priority:1};
    const state={inventory:{starbarge:3},missions:[{id:'m1',serviceId:'s1',cargo:{'aluminum-metal':1000}}],services:[] as TransportService[]};
    const after={...state,services:deleteService(addService(state.services,service),'s1')};
    expect(after.inventory).toBe(state.inventory);
    expect(after.missions).toBe(state.missions);
    expect(after.services).toEqual([]);
  });
});

describe('excursions and NASA contracts',()=>{
  it('uses a single craft with an independent one-way dispatch request',()=>{
    const excursion=excursionRequest('e1','starbarge','leo','llo',{'aluminum-metal':1000});
    expect(excursion.sourceServiceId).toBeNull();expect(excursion.vehicleCount).toBe(1);
    expect(excursion.stops).toEqual(['leo','llo']);expect(excursion.cargo).toEqual({'aluminum-metal':1000});
    const service:TransportService={id:'s',presetId:'x',mode:'manual',vehicle:'starbarge',stops:['leo','llo'],requestedVehicles:1,cargoTarget:{'aluminum-metal':1000},priority:0};
    expect(serviceDispatchRequest(service).cargo).toEqual(excursion.cargo);
  });
  it('counts private and NASA payloads together on a rideshare',()=>{
    const request=excursionRequest('e2','starbarge','earth','leo',{'aluminum-metal':2000});
    request.contractCargo=[{contractId:'nasa-saturn-orbiter',payloadItem:'exploration-probe',units:1}];
    expect(dispatchPayloadKg(request)).toBe(3000);
    request.contractCargo.push({...request.contractCargo[0]});
    expect(()=>dispatchPayloadKg(request)).toThrow();
  });
  it('pays a fixed contract once only after the specified capture',()=>{
    const receipt={contractId:'nasa-saturn-orbiter',destination:'saturn-orbit',condition:'captured-orbit' as const,payloadItem:'exploration-probe',payloadUnits:1,receiptId:'r1'};
    const ledger={paidContractIds:[],usedReceiptIds:[]};
    expect(()=>settleContract(ledger,{...receipt,destination:'leo'})).toThrow();
    expect(()=>settleContract(ledger,{...receipt,condition:'landed'})).toThrow();
    const result=settleContract(ledger,receipt);
    expect(result.rewardUsd).toBe(450e6);
    expect(()=>settleContract(result.ledger,{...receipt,receiptId:'r2'})).toThrow();
    for(const c of explorationContracts)expect(c.rewardUsd).toBeGreaterThan(c.referenceCostUsd);
    expect(explorationContracts.find(c=>c.id==='nasa-lunar-orbiter')!.referenceCostUsd).toBe(10e6);
  });
});


describe('customer-supplied NASA packages',()=>{
  it('seeds exactly one tagged payload per initial delivery contract at Earth',()=>{
    const deliveryContracts=explorationContracts.filter(c=>c.payloadUnits>0);
    expect(initialContractPayloads.length).toBe(deliveryContracts.length);
    expect(new Set(initialContractPayloads.map(p=>p.contractId)).size).toBe(deliveryContracts.length);
    for(const c of deliveryContracts)expect(initialContractPayloads.find(p=>p.contractId===c.id)).toEqual({contractId:c.id,location:'earth',payloadItem:c.payloadItem,units:c.payloadUnits});
    for(const [item,quantity] of Object.entries(initialContractStock))expect(economy.startingInventory[item]).toBe(quantity);
    expect(initialContractStock['exploration-probe']).toBe(3);
  });
});
