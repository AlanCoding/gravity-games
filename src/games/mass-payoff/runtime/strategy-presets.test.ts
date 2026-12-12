import {it,expect} from 'vitest';
import {initialWorld} from './state';
import {configurePlanetBWorkflow} from './planet-b-workflow';
import {configureImportLedFreight} from './freight-strategy';
import {configureQuestionWorkflow} from './question-workflow';
import {validateTargetLinks} from './targets';
import {serialize,deserialize} from './persistence';
it('changes import strategy without changing physical stock or workflow links',()=>{
 const w=initialWorld();configurePlanetBWorkflow(w);const before=JSON.stringify(w.inventories),cash=w.cash;
 const old=w.schedules.find(s=>s.name==='Growth · ship delivery')!.target!;
 const links=JSON.stringify(old.workflow),id=old.id;configureImportLedFreight(w);
 const ferry=w.schedules.find(s=>s.name==='Growth · ship delivery')!.target!;
 expect(ferry.mode.kind).toBe('Maintain');expect(ferry.composition.starbarge).toBe(64);expect(ferry.id).toBe(id);expect(JSON.stringify(ferry.workflow)).toBe(links);
 expect(w.schedules.find(s=>s.name==='Growth · LEO freight and propellant')!.priority).toBeGreaterThan(w.schedules.find(s=>s.name==='Growth · ship delivery')!.priority);
 expect(JSON.stringify(w.inventories)).toBe(before);expect(w.cash).toBe(cash);validateTargetLinks(w);
});
it('sets up a distinct scientific workflow with mixed deployment and no free stock',()=>{
 const w=initialWorld(),before=JSON.stringify(w.inventories),cash=w.cash;const ids=configureQuestionWorkflow(w);
 expect(w.locationPlans?.mars).toBeUndefined();expect(w.schedules.find(s=>s.id===ids.route)!.target!.composition).toEqual({'ai-satellite':2,'question-satellite':1});
 expect(w.locationPlans!.earth.targets.some(t=>t.mode.kind==='Reduce')).toBe(true);expect(JSON.stringify(w.inventories)).toBe(before);expect(w.cash).toBe(cash);
 validateTargetLinks(w);expect(serialize(deserialize(serialize(w)))).toBe(serialize(w));expect(()=>configureQuestionWorkflow(w)).toThrow();
});

it('human preparation requests stored commissioning components and a paid two-leg biological seed',async()=>{
 const {configureLaterSettlement}=await import('./planet-b-workflow');
 const {targetAmounts}=await import('./targets');
 const w=initialWorld();configurePlanetBWorkflow(w);const stock=JSON.stringify(w.inventories),cash=w.cash;
 const support=w.locationPlans!.mars.targets.find(t=>t.support)!;
 expect(targetAmounts(support)['minimal-habitat']).toBeGreaterThan(0);
 expect(targetAmounts(support)['service-robot']).toBeGreaterThan(0);
 const freight=w.schedules.find(s=>s.name==='Planet B · stage orbital habitat and provisions')!;
 expect(w.supplyPolicies!.some(p=>p.kind==='fill'&&p.material==='nitrogen-gas'&&p.targetId===freight.target!.id&&p.remaining!>0)).toBe(true);
 const seeds=w.schedules.filter(s=>s.name.startsWith('Biological seed'));
 expect(seeds).toHaveLength(2);expect(seeds[0].buyCargo).toBe(true);expect(seeds[1].target!.workflow!.dependsOn).toEqual([seeds[0].target!.id]);
 const gate=configureLaterSettlement(w);expect(w.locationPlans!.mars.targets.find(t=>t.support)!.workflow!.dependsOn).toEqual([gate]);
 expect(w.locationPlans!.mars.targets.find(t=>t.mode.kind==='Grow')!.enabled).toBe(true);
 expect(JSON.stringify(w.inventories)).toBe(stock);expect(w.cash).toBe(cash);validateTargetLinks(w);
});

it('expands paid Earth freight capacity using existing targets, policies and routes',async()=>{
 const {configureEarthLogistics}=await import('./earth-logistics');
 const w=initialWorld();configurePlanetBWorkflow(w);configureImportLedFreight(w);const before=JSON.stringify(w.inventories),cash=w.cash;
 const ferry=w.schedules.find(s=>s.name==='Growth · ship delivery')!,id=ferry.target!.id,workflow=JSON.stringify(ferry.target!.workflow);
 configureEarthLogistics(w);configureEarthLogistics(w);
 expect(w.locationPlans!.earth.targets.filter(t=>t.name==='Earth freight capacity')).toHaveLength(1);
 expect(w.supplyPolicies!.find(p=>p.kind==='purchase'&&p.item==='refurbishment-bay')?.target).toBe(250);
 expect(w.supplyPolicies!.filter(p=>p.kind==='fill'&&['liquid-oxygen','methane'].includes(p.material)).every(p=>p.kind==='fill'&&p.lanes===400)).toBe(true);
 expect(ferry.target!.composition.starbarge).toBe(256);expect(ferry.target!.id).toBe(id);expect(JSON.stringify(ferry.target!.workflow)).toBe(workflow);
 expect(w.schedules.find(s=>s.name==='Growth · LEO freight and propellant')!.fleetLimit).toBe(128);
 expect(JSON.stringify(w.inventories)).toBe(before);expect(w.cash).toBe(cash);validateTargetLinks(w);
});
