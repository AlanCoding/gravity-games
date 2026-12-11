import {onlineId} from './online-catalog';
import {describe,it,expect} from 'vitest';
import {items,recipes,spacecraftBills,spacecraft,type Recipe} from '../data/catalog';
import {initialWorld,credit,DAY,atomic,totalMass,sourceMass,type World} from './state';
import {Q,exact,add,clone} from './exact';
import {constructionSolution,queueSolution} from './production';
import {advance} from './engine';
import {serialize,deserialize} from './persistence';
import {definition,dynamicItemTypes,pruneItemTypes,tankKey,tankInfo,massOf} from './content';
import {deposit,withdraw} from './materials';
import {compileJourney} from './transport';
const supply=(w:World,loc:string,stock:Record<string,number>)=>{for(const [id,q] of Object.entries(stock))credit(w,loc,onlineId(id),exact(q),true);};
const conserved=(w:World)=>totalMass(w)-sourceMass(w);
describe('automatic local construction',()=>{
  it('assembles a fixed dry spacecraft from named empty tank and component types',()=>{
    const w=initialWorld();supply(w,'earth',{robot:100,steel:3000,'aluminum-metal':12000,electronics:3000,polymer:2000});
    const before=serialize(w),mass=conserved(w),s=constructionSolution(w,'earth','frostfire',Q,'build-frostfire');
    expect(s.feasible,s.blockers.join('; ')).toBe(true);expect(serialize(w)).toBe(before);
    expect(s.steps.some(s=>s.recipe==='build-frostfire-lox-tank')).toBe(true);
    expect(s.steps.some(s=>s.recipe==='build-frostfire-hydrogen-tank')).toBe(true);
    expect(spacecraftBills.frostfire['liquid-oxygen']).toBeUndefined();
    atomic(w,d=>queueSolution(d,'earth','frostfire',Q));advance(w,30*DAY);
    expect(w.inventories.earth.frostfire).toBe(Q);expect(w.inventories.earth['frostfire-lox-tank']).toBeUndefined();
    expect(w.instructions.every(i=>i.remaining===0)).toBe(true);expect(Math.abs(conserved(w)-mass)/Math.max(1,mass)).toBeLessThan(2e-12);
    expect(massOf('frostfire',Q)).toBe(exact(20000));expect(()=>deserialize(serialize(w))).not.toThrow();
  });
  it('automatically builds missing assisting machinery from a working seed',()=>{
    const w=initialWorld(),loc='moon-equator';supply(w,loc,{robot:20,'solar-array':250000,radiator:100000,steel:5350,'native-copper':50,'aluminum-metal':2750,electronics:1625,polymer:1025,battery:120,'power-electronics':60});
    const mass=conserved(w),s=queueSolution(w,loc,'robot',Q);expect(s.feasible).toBe(true);
    expect(s.steps.map(s=>s.recipe)).toEqual(['build-factory','build-robot']);
    expect(s.nodes.some(n=>n.item==='factory'&&n.role==='equipment')).toBe(true);
    const loaded=deserialize(serialize(w));advance(loaded,13*DAY);
    expect(loaded.inventories[loc]['factory']).toBe(Q);expect(loaded.inventories[loc].robot).toBe(21*Q);expect(Math.abs(conserved(loaded)-mass)/Math.max(1,mass)).toBeLessThan(2e-12);
  });
  it('selects the mineral extraction tree and uses retained coproducts exactly',()=>{
    const w=initialWorld(),loc='moon-equator';supply(w,loc,{factory:1,refinery:1,'chemical-plant':1,robot:10,'solar-array':250000,radiator:100000,'gas-vessel':100,electronics:75,steel:150,polymer:25,battery:120,'power-electronics':60});
    const before=w.inventories[loc].anorthite,mass=conserved(w),s=queueSolution(w,loc,'robot',Q);
    expect(s.steps.map(s=>s.recipe)).toEqual(['extract-alumina','electrolyze-alumina','build-robot']);
    advance(w,3*DAY);expect(w.inventories[loc].robot).toBe(11*Q);expect(w.inventories[loc].anorthite).toBe(before-exact(2000));
    expect(w.inventories[loc]['anorthite-residue']).toBeGreaterThan(0);expect(Math.abs(conserved(w)-mass)/Math.max(1,mass)).toBeLessThan(2e-12);
  });
  it('constructs output containers as part of the same executable solution',()=>{
    const w=initialWorld(),loc='moon-equator';supply(w,loc,{factory:1,'electrolyze-water-unit':1,robot:100,'solar-array':250000,radiator:100000,water:900,steel:30000});
    const mass=conserved(w),s=queueSolution(w,loc,'hydrogen-gas',exact(100),'electrolyze-water');
    expect(s.nodes.some(n=>n.role==='container'&&n.recipe==='build-gas-vessel')).toBe(true);
    advance(w,200*DAY);expect(w.inventories[loc]['hydrogen-gas']).toBeUndefined();expect(w.inventories[loc]['oxygen-gas']).toBeUndefined();
    expect(Object.keys(w.inventories[loc]).some(id=>tankInfo(id)?.material==='hydrogen-gas')).toBe(true);expect(Math.abs(conserved(w)-mass)/Math.max(1,mass)).toBeLessThan(2e-12);
  });
  it('rejects a circular bootstrap without mutating the world',()=>{
    const w=initialWorld(),before=serialize(w),s=constructionSolution(w,'moon-equator','robot',Q);
    expect(s.feasible).toBe(false);expect(s.blockers.length).toBeGreaterThan(0);expect(s.nodes.some(n=>n.item==='anorthite'&&n.used===n.required)).toBe(true);
    expect(()=>atomic(w,d=>queueSolution(d,'moon-equator','robot',Q))).toThrow('No executable');expect(serialize(w)).toBe(before);
  });
  it('validates saved dependency chains and exact planned material equations',()=>{
    const w=initialWorld();supply(w,'earth',{steel:150,'aluminum-metal':250,electronics:75,polymer:25,battery:120,'power-electronics':60});queueSolution(w,'earth','robot',Q);
    const base=clone(w);w.batches[0].dependencies=['batch-9999'];expect(()=>deserialize(serialize(w))).toThrow('dependency');
    const bad=clone(base);bad.batches[0].inputPlan!.steel-=Q;expect(()=>deserialize(serialize(bad))).toThrow('omits');
    expect(()=>deserialize(serialize(base))).not.toThrow();
  });
  it('uses multiple available factories for a grouped construction solution',()=>{
    const w=initialWorld();supply(w,'earth',{steel:400,'aluminum-metal':720,electronics:100,polymer:60,battery:480,'power-electronics':240});
    queueSolution(w,'earth','robot',4);advance(w,0);
    const b=w.batches.find(b=>b.recipe==='build-robot')!;expect(b.lanes).toBe(2);expect(b.reserved['factory']).toBe(2);expect(b.finish-b.start).toBe(2*DAY);
    expect(()=>deserialize(serialize(w))).not.toThrow();advance(w,2*DAY);expect(w.inventories.earth.robot).toBe(104);
  });
  it('loads a valid dependency graph regardless of record order but rejects cycles',()=>{
    const w=initialWorld(),loc='moon-equator';supply(w,loc,{factory:1,refinery:1,'chemical-plant':1,robot:10,'solar-array':250000,radiator:100000,'gas-vessel':100,electronics:75,steel:150,polymer:25,battery:120,'power-electronics':60});
    queueSolution(w,loc,'robot',Q);expect(w.batches.length).toBeGreaterThan(1);
    w.batches.reverse();expect(()=>deserialize(serialize(w))).not.toThrow();
    const first=w.batches.find(b=>!b.dependencies?.length)!,last=w.batches.find(b=>b.solution)!;
    first.dependencies=[last.id];expect(()=>deserialize(serialize(w))).toThrow('dependency cycle');
  });
  it('backtracks an earlier material choice when a later ingredient would be stolen',()=>{
    const ids=['test-part','test-assembly'],base=items['aluminum-metal'];
    items[ids[0]]={...base,id:ids[0]};items[ids[1]]={...base,id:ids[1],kgPerUnit:2,discrete:true};
    const recipe=(id:string,inputs:Record<string,number>,outputs:Record<string,number>):Recipe=>({id,inputs,outputs,elementInputs:{},uses:[],emits:[],durationSeconds:1,environment:'any',evidence:base.evidence});
    const additions=[recipe('build-test-assembly',{'test-part':1,'aluminum-slag':1},{'test-assembly':1}),recipe('test-bad-first',{'aluminum-slag':1},{'test-part':1}),recipe('test-alternative',{'aluminum-metal':1},{'test-part':1})];recipes.push(...additions);
    try{const w=initialWorld();supply(w,'earth',{'aluminum-slag':1,'aluminum-metal':1});const mass=conserved(w),s=queueSolution(w,'earth','test-assembly',Q);expect(s.steps.map(s=>s.recipe)).toEqual(['test-alternative','build-test-assembly']);advance(w,3);expect(w.inventories.earth['test-assembly']).toBe(Q);expect(Math.abs(conserved(w)-mass)/Math.max(1,mass)).toBeLessThan(2e-12);}
    finally{for(const r of additions)recipes.splice(recipes.indexOf(r),1);for(const id of ids)delete items[id];}
  });
  it('does not replace a spacecraft power package with local MW or use filled tanks as components',()=>{
    const design=spacecraft.find(c=>c.id==='sol-invictus')!;expect(design.fixedComponents['solar-array']).toBe(15000);expect(design.onboardPowerW).toBe(3e6);
    const w=initialWorld();supply(w,'leo',{frostfire:1,'solar-array':1e9,radiator:1e9});const plan={origin:'leo',destination:'llo',craft:'frostfire',returnToOrigin:false,cargo:{},buyInputs:false};
    expect(()=>compileJourney(w,plan)).toThrow('Missing');
    const s=constructionSolution(w,'earth','frostfire',Q);expect(s.nodes.filter(n=>n.item==='frostfire-lox-tank').every(n=>n.item.indexOf('|')<0)).toBe(true);
  });
});
describe('immutable remainder Item types',()=>{
  it('changes type instead of mutating a tank and cleans up unreferenced definitions',()=>{
    const s={'cryo-vessel':2*Q};deposit(s,'methane',exact(50000));const old=tankKey('cryo-vessel','methane',exact(8000)),before=definition(old);
    expect(before.id).toBe(old);expect(before.discrete).toBe(true);expect(before.composition.C).toBeGreaterThan(0);expect(before.kgPerUnit).toBe(9000);
    const mass=Object.entries(s).reduce((n,[id,q])=>n+massOf(id,q),0);withdraw(s,'methane',exact(3000));
    expect(s[old as keyof typeof s]).toBeUndefined();expect(before.kgPerUnit).toBe(9000);expect(Object.isFrozen(before)).toBe(true);
    const current=tankKey('cryo-vessel','methane',exact(5000));expect(s[current as keyof typeof s]).toBe(Q);expect(definition(current).id).toBe(current);
    expect(Object.entries(s).reduce((n,[id,q])=>n+massOf(id,q),0)+exact(3000)).toBe(mass);
    pruneItemTypes({inventories:{earth:s}});expect(dynamicItemTypes.has(old)).toBe(false);expect(dynamicItemTypes.has(current)).toBe(true);
  });
  it('retains definitions referenced by plans and loads legacy immutable fill keys',()=>{
    const w=initialWorld(),key=tankKey('cryo-vessel','methane',exact(123));credit(w,'earth',key,Q,true);definition(key);
    const next=deserialize(serialize(w));expect(next.inventories.earth[key]).toBe(Q);expect(massOf(key,Q)).toBe(exact(1123));
    const held=clone(next);add(held.inventories.earth,key,-Q);pruneItemTypes({plan:{cargo:{[key]:Q}}});expect(dynamicItemTypes.has(key)).toBe(true);
  });
});
