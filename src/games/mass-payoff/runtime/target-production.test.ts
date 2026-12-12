import {it,expect} from 'vitest';
import './register';
import {initialWorld,credit,DAY} from './state';
import {configureLocationIndustry,makeTarget,targetAmounts} from './targets';
import {runConstructionPolicies} from './construction-policy';
import {runAutomaticProduction,setProductionCadence,locationItem} from './automation';
import {finishProduction} from './production';
import {items} from '../data/catalog';
function fixture(composition:Record<string,number>){const w=initialWorld();setProductionCadence(w,DAY);configureLocationIndustry(w,'mars');w.locationPlans!.mars.targets=[makeTarget(w,'Explicit stock',composition,{kind:'Maintain',scale:1})];for(const [id,q] of Object.entries({robot:1000,'gas-vessel':1000,'online-solar-array':1e8,'online-radiator':1e8}))credit(w,'mars',id,q,true);return w;}
it('never requests an absent input, actor or import',()=>{const w=fixture({electronics:1000});credit(w,'mars','chip-fab',1,true);const before=JSON.stringify(w.schedules);runConstructionPolicies(w);runAutomaticProduction(w);expect(w.batches.filter(b=>b.location==='mars')).toHaveLength(0);expect(JSON.stringify(w.schedules)).toBe(before);expect(Object.values(w.locationItems).flatMap(x=>x.processes).some(p=>p.targets)).toBe(false);});
it('ignores historical machine targets and stops when imported output satisfies the location',()=>{const w=fixture({electronics:1000});for(const [id,q] of Object.entries({'chip-fab':1,refinery:1,electronics:1000}))credit(w,'mars',id,q,true);locationItem(w,'mars','refinery').processes.push({recipe:'recover-copper-bearing-basalt',enabled:true,targets:{'native-copper':99999}});runAutomaticProduction(w);expect(w.batches.filter(b=>b.location==='mars')).toHaveLength(0);});
it('tries another demanded refinery output when the most deficient recipe lacks input',()=>{const w=fixture({'aluminum-metal':1000,'native-copper':1000});credit(w,'mars','refinery',1,true);credit(w,'mars','native-copper',100,true);runAutomaticProduction(w);expect(w.batches.some(b=>b.recipe==='recover-copper-bearing-basalt'),JSON.stringify(w.locationItems['mars|refinery'])).toBe(true);expect(w.batches.some(b=>b.recipe==='extract-alumina')).toBe(false);});
it('produces only explicitly targeted intermediates',()=>{const w=fixture({alumina:1000,'aluminum-metal':1000});credit(w,'mars','refinery',1,true);runAutomaticProduction(w);const b=w.batches.find(b=>b.recipe==='extract-alumina')!;expect(b).toBeDefined();w.time=b.finish;finishProduction(w);runAutomaticProduction(w);expect(w.batches.some(b=>b.recipe==='electrolyze-alumina')).toBe(true);});
it('respects whole-machine thresholds without rounding up a Grow request',()=>{const w=fixture({});const t=makeTarget(w,'Fractional fab',{'chip-fab':.1},{kind:'Grow'});t.progress.scale=9;w.locationPlans!.mars.targets=[t];expect(targetAmounts(t)['chip-fab']).toBe(0);runAutomaticProduction(w);expect(w.batches.filter(b=>b.location==='mars')).toHaveLength(0);t.progress.scale=10;expect(targetAmounts(t)['chip-fab']).toBe(1);});
it('builds several robots as one batch using only local ingredients',()=>{const w=fixture({robot:1010});for(const [id,q] of Object.entries({factory:10,steel:1000,electronics:250,polymer:150,battery:1200,'power-electronics':600,'aluminum-metal':1800}))credit(w,'mars',id,q,true);runAutomaticProduction(w);const b=w.batches.find(b=>b.recipe==='build-robot')!;expect(b?.count).toBe(10);expect(b.targetId).toBe(w.locationPlans!.mars.targets[0].id);expect(w.inventories.mars.electronics??0).toBe(0);});
it('repairs broken robots through the same demanded-output selection',()=>{const w=fixture({robot:1001});for(const [id,q] of Object.entries({'robot-repair-factory':1,'broken-robot':1,electronics:5}))credit(w,'mars',id,q,true);runAutomaticProduction(w);expect(w.batches.find(b=>b.recipe==='repair-robot')?.count).toBe(1);});
it('never disassembles working equipment for a component target',()=>{const w=fixture({electronics:100});credit(w,'mars','factory',1,true);runAutomaticProduction(w);expect(w.inventories.mars.factory).toBe(1);expect(w.batches.some(b=>/scrap|disassemble|decommission/.test(b.recipe))).toBe(false);});
it('authors enough stock for a whole first fab at its quantization threshold',()=>{const w=initialWorld();configureLocationIndustry(w,'mars');const t=w.locationPlans!.mars.targets[0];t.progress.scale=10;const q=targetAmounts(t);expect(q['chip-fab']).toBe(1);for(const [id,n] of Object.entries({steel:520000,electronics:255000,polymer:50000,'aluminum-metal':200000,'native-copper':5000}))expect(q[id],items[id].name).toBeGreaterThanOrEqual(n);expect(q.battery).toBeGreaterThan(0);});
it('a blocked whole fab does not prevent an affordable factory using the same robots',()=>{const w=fixture({'chip-fab':1,factory:1});for(const [id,q] of Object.entries({steel:5200,electronics:1550,polymer:1000,'aluminum-metal':2500,'native-copper':50}))credit(w,'mars',id,q,true);runAutomaticProduction(w);expect(w.batches.some(b=>b.recipe==='build-chip-fab')).toBe(false);expect(w.batches.find(b=>b.recipe==='build-factory')?.count).toBe(1);});
it('maintenance runs before discretionary Target work spends its services',()=>{const w=fixture({'solar-array':100000});for(const [id,q] of Object.entries({'online-repair-bot':1,factory:1,steel:1000,electronics:1000,polymer:1000,'native-copper':1000,'aluminum-metal':1e6,'silicon-solid':1e6,'power-electronics':1000}))credit(w,'mars',id,q,true);runAutomaticProduction(w);expect(w.batches.find(b=>b.location==='mars')?.recipe).toBe('maintain-infrastructure');});
it('Once counts the whole robot charge family when calculating additional output',()=>{const w=fixture({});w.locationPlans!.mars.targets=[makeTarget(w,'One more robot',{robot:1},{kind:'Once',scale:1})];w.inventories.mars.robot=999;credit(w,'mars','uncharged-robot',1,true);for(const [id,q] of Object.entries({factory:1,steel:100,electronics:25,polymer:15,battery:120,'power-electronics':60,'aluminum-metal':180}))credit(w,'mars',id,q,true);runAutomaticProduction(w);expect(w.batches.find(b=>b.recipe==='build-robot')?.count).toBe(1);});
import {deposit,contents} from './materials';
import {runGasPolicies} from './venting';
it('retains Grow gas targets without reserving those gases against inputs',()=>{const w=fixture({});const t=makeTarget(w,'Gas stock',{co2:100},{kind:'Grow'});t.progress.scale=1;w.locationPlans!.mars.targets=[t];w.gasPolicies!.mars.co2=0;deposit(w.inventories.mars,'co2',150);runGasPolicies(w);expect(contents(w.inventories.mars,'co2')).toBeCloseTo(100);});
it('uses configured recovery before fresh mining when both satisfy the same shortage',()=>{const w=fixture({'native-copper':100});credit(w,'mars','refinery',1,true);credit(w,'mars','maintenance-residue',1000,true);runAutomaticProduction(w);expect(w.batches.find(b=>b.actorItem==='refinery')?.recipe).toBe('sort-maintenance-residue');});
import {tankKey} from './content';
import {projectedQuantity} from './inventory-targets';
it('counts filled shells in pending batches toward shell targets',()=>{const w=fixture({'gas-vessel':1001});w.batches.push({id:'pending-fill',location:'mars',recipe:'fill',count:1,status:'running',actorItem:'repair-unit',inputs:{},outputs:{[tankKey('gas-vessel','oxygen-gas',10)]:1},reserved:{},functions:{},start:0,finish:DAY,paused:false});expect(projectedQuantity(w,'mars','gas-vessel')).toBe(1001);credit(w,'mars','factory',1,true);credit(w,'mars','steel',100,true);runAutomaticProduction(w);expect(w.batches.some(b=>b.recipe==='build-gas-vessel')).toBe(false);});
it('keeps routine maintenance ahead of the repair bots own expansion repairs',()=>{
 const w=fixture({'online-repair-bot':100});
 for(const [id,q] of Object.entries({'online-repair-bot':20,'broken-online-repair-bot':80,steel:10000,electronics:10000,polymer:10000,'native-copper':10000}))credit(w,'mars',id,q,true);
 runAutomaticProduction(w);
 const jobs=w.batches.filter(b=>b.location==='mars'&&b.actorItem==='online-repair-bot');
 expect(jobs[0]?.recipe).toBe('maintain-infrastructure');
 expect(jobs.some(b=>b.recipe==='repair-online-repair-bot')).toBe(false);
});

it('does not charge a whole-site reserve against a processor material share twice',()=>{
 const w=fixture({electronics:100,'native-copper':1000});
 for(const [id,q] of Object.entries({'chip-fab':1,'native-copper':2000,'aluminum-metal':1000,'silicon-solid':1000,graphite:1000,'red-phosphorus':1000}))credit(w,'mars',id,q,true);
 runAutomaticProduction(w);
 expect(w.batches.find(b=>b.recipe==='make-electronics')?.count,JSON.stringify(w.locationItems['mars|chip-fab'])).toBe(100);
 expect(w.inventories.mars['native-copper']).toBeGreaterThanOrEqual(1000);
});
