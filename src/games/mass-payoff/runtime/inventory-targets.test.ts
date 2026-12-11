import {it,expect} from 'vitest';
import './register';
import {initialWorld,credit,DAY} from './state';
import {locationItem,runAutomaticProduction,setProductionCadence} from './automation';
import {processDemand,projectedQuantity} from './inventory-targets';
import {recipes} from '../data/catalog';
import {tankKey,tankMap} from './content';
import {serialize,deserialize} from './persistence';
it('satisfies either electrolysis output while keeping fixed coproduct proportions and counting tanked work',()=>{
 const w=initialWorld();setProductionCadence(w,DAY);configureConstruction(w,'mars','mars-industry');w.locationItems['mars|robot'].construction!.settlementTarget=1000;
 for(const [id,n] of Object.entries({'chip-fab':1,'electrolyze-water-unit':1,'online-solar-array':3000000,'online-radiator':1000000,'gas-vessel':10000}))credit(w,'mars',id,n,true);
 credit(w,'mars',tankKey('gas-vessel','hydrogen-gas',tankMap['gas-vessel'].capacity['hydrogen-gas']),1000,true);
 const row={recipe:'electrolyze-water',enabled:true,targets:{'oxygen-gas':100,'hydrogen-gas':100}};
 locationItem(w,'mars','electrolyze-water-unit').processes=[row];
 runAutomaticProduction(w);
 const r=recipes.find(r=>r.id===row.recipe)!,b=w.batches.find(b=>b.recipe===r.id)!;
 expect(b).toBeDefined();expect(projectedQuantity(w,'mars','oxygen-gas')).toBeCloseTo(100);
 expect(projectedQuantity(w,'mars','hydrogen-gas')-1000*tankMap['gas-vessel'].capacity['hydrogen-gas']).toBeCloseTo(100*r.outputs['hydrogen-gas']/r.outputs['oxygen-gas']);
 expect(processDemand(w,'mars',row,r).count).toBeCloseTo(0);
 expect(deserialize(serialize(w)).locationItems['mars|electrolyze-water-unit'].processes[0].targets).toEqual(row.targets);
});
it('chooses the greatest proportional shortfall rather than the first listed refinery output',()=>{
 const w=initialWorld();setProductionCadence(w,DAY);
 for(const [id,n] of Object.entries({refinery:1,hydroxylapatite:10000,'red-phosphorus':90,'online-solar-array':3000000,'online-radiator':1000000,'gas-vessel':10000}))credit(w,'mars',id,n,true);
 locationItem(w,'mars','refinery').processes=[{recipe:'refine-hydroxylapatite',enabled:true,targets:{'red-phosphorus':100}},{recipe:'recover-copper-bearing-basalt',enabled:true,targets:{'native-copper':1000}}];
 runAutomaticProduction(w);expect(w.batches.find(b=>b.location==='mars'&&b.actorItem==='refinery')?.recipe).toBe('recover-copper-bearing-basalt');
});
it('rejects invalid saved output targets',()=>{
 const w=initialWorld();const before=w.inventories.earth['power-electronics']??0;
 locationItem(w,'earth','factory').processes=[{recipe:'make-power-electronics',enabled:true,targets:{'power-electronics':before+.5}}];
 const row=locationItem(w,'earth','factory').processes[0];row.targets!['power-electronics']=-1;
 expect(()=>deserialize(serialize(w))).toThrow('stock targets');
});

import {configureConstruction,runConstructionPolicies} from './construction-policy';
it('commits construction for the largest relative deficit even when listed last',()=>{
 const w=initialWorld();configureConstruction(w,'earth','earth-orbital');
 const solar=w.inventories.earth['online-solar-array']??0,radiator=w.inventories.earth['online-radiator']??0;
 w.locationItems['earth|robot'].construction!.rows=[{item:'online-solar-array',perScale:solar+1},{item:'online-radiator',perScale:radiator+10000}];
 for(const [id,n] of Object.entries({'solar-array':1,radiator:10000,steel:10000,'native-copper':10000,electronics:10000}))credit(w,'earth',id,n,true);
 runConstructionPolicies(w);expect(w.batches[0].recipe).toBe('commission-radiator');
});
import {configureMarsService} from './mars-service';
it('bootstraps a missing continuous processor with working feed rather than its entire output stockpile',()=>{
 const w=initialWorld();configureMarsService(w,[{item:'robot',target:10,priority:1}],32);configureConstruction(w,'mars','mars-industry');w.locationItems['mars|robot'].construction!.rows=[];
 for(const [id,n] of Object.entries({robot:1000,starbarge:1000,'online-solar-array':250000,'online-radiator':100000,'gas-vessel':10000,'cryo-vessel':100}))credit(w,'mars',id,n,true);
 runConstructionPolicies(w);
 expect(w.gasPolicies!.mars['hydrogen-gas']).toBeLessThanOrEqual(1000);
 expect(w.gasPolicies!.mars.co2).toBeLessThanOrEqual(5000);
 expect(locationItem(w,'mars','make-methane-unit').processes.find(r=>r.recipe==='make-methane')!.targets!.methane).toBeGreaterThan(100000);
});
it('does not cap industrial oxygen output to the small human support flow',()=>{
 const w=initialWorld();setProductionCadence(w,DAY);
 for(const [id,n] of Object.entries({'transit-true-believer':1,'electrolyze-water-unit':1,'online-solar-array':3000000,'online-radiator':1000000,'gas-vessel':10000}))credit(w,'mars',id,n,true);
 locationItem(w,'mars','electrolyze-water-unit').processes=[{recipe:'electrolyze-water',enabled:true,targets:{'oxygen-gas':1000,'hydrogen-gas':100}}];
 runAutomaticProduction(w);
 const made=w.batches.filter(b=>b.location==='mars'&&b.recipe==='electrolyze-water').reduce((n,b)=>n+(b.outputs['oxygen-gas']??0),0);
 expect(made).toBeGreaterThanOrEqual(1000-1e-8);
});
it('feeds targeted carbon production before discretionary methane regardless of actor insertion order',()=>{
 for(const order of [['make-methane-unit','electrolyze-co2-unit'],['electrolyze-co2-unit','make-methane-unit']]){
  const w=initialWorld();setProductionCadence(w,DAY);
  for(const id of order)credit(w,'mars',id,1,true);
  for(const [id,n] of Object.entries({'online-solar-array':3000000,'online-radiator':1000000,'gas-vessel':10000,'cryo-vessel':10}))credit(w,'mars',id,n,true);
  credit(w,'mars',tankKey('gas-vessel','co2',18),25,true);
  credit(w,'mars',tankKey('gas-vessel','hydrogen-gas',.82),100,true);
  locationItem(w,'mars','make-methane-unit').processes=[{recipe:'make-methane',enabled:true,targets:{methane:100000}}];
  locationItem(w,'mars','electrolyze-co2-unit').processes=[{recipe:'electrolyze-co2',enabled:true,targets:{graphite:120}}];
  runAutomaticProduction(w);
  expect(w.batches.find(b=>b.recipe==='electrolyze-co2')?.outputs.graphite).toBeCloseTo(120);
 }
});
