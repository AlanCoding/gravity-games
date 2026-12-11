import {describe,it,expect} from 'vitest';
import './register';
import {recipes,items} from '../data/catalog';
import {routePrefills} from '../data/route-prefills';
import {initialWorld,credit,available,DAY,atomic} from './state';
import {contents,deposit,withdraw,ledgerMass,assertSharedContainment} from './materials';
import {setGasPolicy} from './venting';
import {startProduction,finishProduction,cancelBatch,queueSolution} from './production';
import {constructionSolution} from './construction';
import {advance} from './engine';
import {locationItem} from './automation';
import {queuedInputFloors} from './queued-inputs';
import {captureGas} from './industry';
import {cargoAllowance} from './transport';
import {serialize,deserialize} from './persistence';
const fixture=()=>{const w=initialWorld();w.inventories.mars={};w.inventories['mars-atmosphere']={co2:1000};for(const [id,q] of Object.entries({'refinery':1,'online-solar-array':1e6,'online-radiator':1e5}))credit(w,'mars',id,q,true);return w;};
const localMass=(w:ReturnType<typeof initialWorld>)=>ledgerMass(w.inventories.mars)+ledgerMass(w.inventories['mars-atmosphere'])+ledgerMass(w.exhaust)+w.batches.filter(b=>b.location==='mars'&&(b.status??'running')==='running').reduce((n,b)=>n+ledgerMass(b.inputs),0);
describe('direct gas output disposal',()=>{
 it('constructs and runs a refining tree without tanks for vented oxygen',()=>{
  const w=fixture();credit(w,'mars','alumina',102,true);setGasPolicy(w,'mars','oxygen-gas',0);
  const p=constructionSolution(w,'mars','aluminum-metal',54,'electrolyze-alumina');expect(p.feasible,p.blockers.join('; ')).toBe(true);expect(p.nodes.some(n=>n.role==='container')).toBe(false);
  const before=localMass(w);queueSolution(w,'mars','aluminum-metal',54,'electrolyze-alumina');advance(w,DAY);
  expect(w.inventories.mars['aluminum-metal']).toBeCloseTo(54);expect(w.inventories['mars-atmosphere']['oxygen-gas']).toBeCloseTo(48);expect(contents(w.inventories.mars,'oxygen-gas')).toBe(0);expect(localMass(w)).toBeCloseTo(before,6);
 });
 it('applies the same disposal to automatic production',()=>{
  const w=fixture();credit(w,'mars','alumina',102,true);setGasPolicy(w,'mars','oxygen-gas',0);locationItem(w,'mars','refinery').processes=[{recipe:'electrolyze-alumina',enabled:true}];
  const before=localMass(w);advance(w,2*DAY);expect(w.inventories['mars-atmosphere']['oxygen-gas']).toBeCloseTo(48);expect(localMass(w)).toBeCloseTo(before,6);
 });
 it('shares the retained reserve across pending outputs and releases only the surplus',()=>{
  const w=fixture();credit(w,'mars','alumina',204,true);credit(w,'mars','refinery',1,true);credit(w,'mars','gas-vessel',1,true);setGasPolicy(w,'mars','oxygen-gas',10);
  startProduction(w,'mars','electrolyze-alumina',1);startProduction(w,'mars','electrolyze-alumina',1);expect(()=>assertSharedContainment(w)).not.toThrow();expect(()=>deserialize(serialize(w))).not.toThrow();
  w.time=DAY;finishProduction(w);expect(contents(w.inventories.mars,'oxygen-gas')).toBeCloseTo(10);expect(w.inventories['mars-atmosphere']['oxygen-gas']).toBeCloseTo(86);
 });
 it('still reserves cancellation space and does not vent refunded inputs',()=>{
  const w=fixture();w.inventories.mars={'gas-vessel':1};deposit(w.inventories.mars,'oxygen-gas',10);withdraw(w.inventories.mars,'oxygen-gas',10);setGasPolicy(w,'mars','oxygen-gas',0);
  w.batches.push({id:'refund',location:'mars',recipe:'fixture',count:1,inputs:{'oxygen-gas':10},outputs:{'oxygen-gas':10},reserved:{},functions:{},start:0,finish:DAY,paused:false});
  expect(()=>atomic(w,d=>{delete d.inventories.mars['gas-vessel'];})).toThrow('tanks');cancelBatch(w,'refund');expect(contents(w.inventories.mars,'oxygen-gas')).toBe(10);expect(w.inventories['mars-atmosphere']['oxygen-gas']??0).toBe(0);
 });
 it('keeps a queued intermediate feed even when the surplus reserve is zero',()=>{
  const w=fixture();credit(w,'mars','make-water-unit',1,true);credit(w,'mars','alumina',1734,true);credit(w,'mars','gas-vessel',200,true);deposit(w.inventories.mars,'hydrogen-gas',100);setGasPolicy(w,'mars','oxygen-gas',0);
  const before=localMass(w),p=queueSolution(w,'mars','water',900,'make-water');expect(p.steps.some(s=>s.recipe==='electrolyze-alumina')).toBe(true);
  advance(w,4*DAY);expect(w.inventories.mars.water).toBeCloseTo(900);expect(w.inventories['mars-atmosphere']['oxygen-gas']).toBeCloseTo(16);expect(localMass(w)).toBeCloseTo(before,6);
 });
 it('captures finite Mars atmospheric gas from orbit and returns it on cancellation',()=>{
  const w=fixture();w.inventories['mars-orbit']={};credit(w,'mars-orbit','online-scoop-diver',1,true);credit(w,'mars-orbit','gas-vessel',1,true);
  const id=captureGas(w,'mars-orbit','co2',10);expect(w.inventories['mars-atmosphere'].co2).toBe(990);cancelBatch(w,id);expect(w.inventories['mars-atmosphere'].co2).toBe(1000);
  captureGas(w,'mars-orbit','co2',10);w.time=Math.max(...w.batches.map(b=>b.finish));finishProduction(w);expect(contents(w.inventories['mars-orbit'],'co2')).toBe(10);expect(w.inventories['mars-atmosphere'].co2).toBe(990);
 });
});
function queuedRecovery(){
 const w=fixture();credit(w,'mars','plasma-arc-plant',1,true);credit(w,'mars','industrial-vessel',20,true);credit(w,'mars','maintenance-residue',1000,true);
 const r=recipes.find(r=>r.id==='plasma-arc-maintenance-residue')!;
 locationItem(w,'mars','plasma-arc-plant').processes=[{recipe:r.id,enabled:true}];
 queueSolution(w,'mars','native-iron',r.outputs['native-iron'],r.id);
 // Another explicit action took some feed after commitment; arrivals must be allowed to accumulate.
 w.inventories.mars['maintenance-residue']=200;
 return w;
}
describe('queued construction priority',()=>{
 it('lets a waiting queue accumulate inputs instead of losing each arrival to automation',()=>{
  const w=queuedRecovery(),root=w.batches[w.batches.length-1]!.id;
  expect(queuedInputFloors(w,'mars')['maintenance-residue']).toBe(1000);expect(available(w,'mars')['plasma-arc-plant']).toBe(1);
  advance(w,3*3600);expect(w.inventories.mars['maintenance-residue']).toBe(200);
  credit(w,'mars','maintenance-residue',800,true);advance(w,2*DAY);expect(w.batches.find(b=>b.id===root)?.status).toBe('completed');expect(queuedInputFloors(w,'mars')['maintenance-residue']??0).toBe(0);
 });
 it('releases the derived priority floor immediately when the batch is cancelled',()=>{
  const w=queuedRecovery();cancelBatch(w,w.batches[w.batches.length-1]!.id,true);expect(queuedInputFloors(w,'mars')).toEqual({});advance(w,3600);expect(w.inventories.mars['maintenance-residue']).toBeLessThan(200);
 });
 it('does not hold intermediate inputs that earlier steps already supply',()=>{
  const w=queuedRecovery(),root=w.batches[w.batches.length-1]!;w.batches.push({...root,id:'later',dependencies:[root.id],inputPlan:{'native-iron':100},recipe:'make-steel',count:1});
  expect(queuedInputFloors(w,'mars')['native-iron']??0).toBe(0);
 });
});
it('ships a local refinery bill instead of an oversized whole refinery',()=>{
 const rows=routePrefills[0].rows;expect(rows.some(r=>(r.item as string)==='refinery')).toBe(false);
 const limit=cargoAllowance({origin:'leo',destination:'mars-orbit',craft:'frostfire',returnToOrigin:false,cargo:{},buyInputs:false});
 for(const row of rows)if(items[row.item].discrete)expect(items[row.item].kgPerUnit).toBeLessThanOrEqual(limit);
 const recipe=recipes.find(r=>r.id==='build-refinery')!,early=Object.fromEntries(rows.filter(r=>r.priority>100).map(r=>[r.item,r.target]));
 for(const [id,q] of Object.entries(recipe.inputs))expect(early[id]??0).toBeGreaterThanOrEqual(q);
 expect(early['aluminum-metal']).toBeGreaterThanOrEqual(recipe.elementInputs.Al??0);
});
