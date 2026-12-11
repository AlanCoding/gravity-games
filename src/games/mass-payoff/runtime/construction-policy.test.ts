import {it,expect} from 'vitest';
import './register';
import {initialWorld,credit,DAY} from './state';
import {configureConstruction,constructionTargets,runConstructionPolicies} from './construction-policy';
import {serialize,deserialize} from './persistence';
import {compileJourney,cargoAllowance,newSchedule,dispatchSchedule,completeFlights,targetShortfall} from './transport';
import {tankKey} from './content';
import {contents,ledgerMass} from './materials';
it('gives Starhauler a full cargo load through its explicit Mars entry envelope',()=>{
 const w=initialWorld();credit(w,'leo','starbarge',1,true);credit(w,'leo','steel',100000,true);
 credit(w,'leo',tankKey('cinderburn-lox-tank','liquid-oxygen',3760),200,true);credit(w,'leo',tankKey('cryo-vessel','methane',42000),8,true);
 const p={origin:'leo',destination:'mars',craft:'starbarge',cargo:{steel:100000},returnToOrigin:false,buyInputs:false};
 const q=compileJourney(w,p);expect(cargoAllowance(p)).toBe(100000);expect(ledgerMass(q.propellant)).toBeLessThan(600000);expect(q.phases[0]).toContain('atmospheric entry');
});
it('delivers the launch craft itself to LEO without making it cargo or duplicating it',()=>{
 const w=initialWorld(),id=newSchedule(w,{origin:'earth',destination:'leo',craft:'starbarge',cargo:{},returnToOrigin:true,buyInputs:true},[{item:'starbarge',target:1,priority:10}]);const s=w.schedules.find(s=>s.id===id)!;const before=w.inventories.earth.starbarge;
 dispatchSchedule(w,s,true);expect(w.flights[0].plan.returnToOrigin).toBe(false);expect(w.flights[0].cargo.starbarge).toBeUndefined();expect(targetShortfall(w,s,'starbarge',1)).toBe(0);
 w.time=w.flights[0].finish;completeFlights(w);expect(w.inventories.leo.starbarge).toBe(1);expect(w.inventories.earth.starbarge??0).toBe(before-1);
});
it('stores an editable composition on robot LocationItem and defers fractional fabs',()=>{
 const w=initialWorld();configureConstruction(w,'mars','mars-industry');credit(w,'mars','robot',100,true);const p=w.locationItems['mars|robot'].construction!;
 expect(constructionTargets(w,'mars',p)['chip-fab']).toBe(0);credit(w,'mars','robot',900,true);expect(constructionTargets(w,'mars',p)['chip-fab']).toBe(0);p.scale=10;expect(constructionTargets(w,'mars',p)['chip-fab']).toBe(1);
 p.rows[0].perScale=200000;expect(deserialize(serialize(w)).locationItems['mars|robot'].construction!.rows[0].perScale).toBe(200000);
 p.rows[0].perScale=-1;expect(()=>deserialize(serialize(w))).toThrow('composition');
});
it('starts counted construction batches without a per-item action and stops new work independently',()=>{
 const w=initialWorld();configureConstruction(w,'earth','earth-orbital');const p=w.locationItems['earth|robot'].construction!;p.rows=[{item:'online-solar-array',perScale:(w.inventories.earth['online-solar-array']??0)+100}];
 credit(w,'earth','solar-array',100,true);credit(w,'earth','steel',2,true);credit(w,'earth','native-copper',.5,true);credit(w,'earth','electronics',.5,true);
 const before=w.batches.length;runConstructionPolicies(w);expect(w.batches.length).toBeGreaterThan(before);expect(w.batches[w.batches.length-1].count).toBeGreaterThan(1);const admitted=w.batches.length;
 p.enabled=false;w.time=DAY;runConstructionPolicies(w);expect(w.batches).toHaveLength(admitted);expect(w.batches[w.batches.length-1].status).toBe('running');
 expect(contents(w.inventories.earth,'steel')).toBeGreaterThanOrEqual(0);
});
import {locationItem,runAutomaticProduction} from './automation';
import {finishProduction,startProduction} from './production';
import {available} from './state';
it('automated processing maintains a requested stock level without admitting duplicate output',()=>{
 const w=initialWorld(),before=w.inventories.earth['power-electronics']??0;
 for(const [id,q] of Object.entries({steel:100,'aluminum-metal':100,electronics:100,'native-copper':100,polymer:100}))credit(w,'earth',id,q,true);
 const c=locationItem(w,'earth','factory');c.processes=[{recipe:'make-power-electronics',enabled:true,targetItem:'power-electronics',target:before+10}];
 runAutomaticProduction(w);const made=w.batches.filter(b=>b.recipe==='make-power-electronics');expect(made).toHaveLength(1);expect(made[0].outputs['power-electronics']).toBeCloseTo(10);
 w.time=DAY;finishProduction(w);runAutomaticProduction(w);expect(w.inventories.earth['power-electronics']).toBeCloseTo(before+10);expect(w.batches.filter(b=>b.recipe==='make-power-electronics')).toHaveLength(0);
});
import {captureGas} from './industry';
it('atmospheric capture cannot take shells promised to another process batch',()=>{
 const w=initialWorld();for(const [id,q] of Object.entries({'chemical-plant':1,'online-solar-array':300000,'online-radiator':20000,'gas-vessel':1}))credit(w,'mars',id,q,true);
 w.batches.push({id:'hydrogen-work',location:'mars',recipe:'test',count:1,inputs:{'hydrogen-gas':.1},outputs:{'hydrogen-gas':.1},reserved:{},functions:{},start:0,finish:DAY,paused:false});
 const before=serialize(w);expect(()=>captureGas(w,'mars','co2',1)).toThrow('tanks');expect(serialize(w)).toBe(before);
});

it('keeps fractional finite production and automatic pipelines within whole factory capacity',()=>{
 const w=initialWorld();w.inventories.earth.factory=1;
 for(const [id,q] of Object.entries({steel:100,'aluminum-metal':100,electronics:100,'native-copper':100,polymer:100}))credit(w,'earth',id,q,true);
 startProduction(w,'earth','make-power-electronics',.25);
 expect(w.batches[w.batches.length-1].reserved.factory).toBe(1);
 const c=locationItem(w,'earth','factory');c.processes=[{recipe:'make-power-electronics',enabled:true}];
 runAutomaticProduction(w);expect(()=>available(w,'earth')).not.toThrow();expect(available(w,'earth').factory).toBe(0);
});

import {configureSettlement} from './construction-policy';
import {planSettlement} from './settlement-policy';
import {humanProgram} from './human-capacity';
import {definition} from './content';
it('plans settlement with ordinary installations and material buffers, never synthetic filled-tank builds',()=>{
 const w=initialWorld();configureConstruction(w,'mars','mars-industry');configureSettlement(w,'mars',1000);
 credit(w,'mars','robot',100,true);credit(w,'mars','chip-fab',1,true);
 const requested:Record<string,number>={};planSettlement(w,'mars',(id,n)=>{requested[id]=Math.max(requested[id]??0,n);return false;});
 const program=humanProgram('mars',{'person-true-believer':1000},w.inventories.mars);
 expect(program.buffer['maintenance-residue']??0).toBe(0);
 for(const [id,n] of Object.entries(program.buffer))expect(requested[id]).toBeGreaterThanOrEqual(n);
 for(const [id,n] of Object.entries(requested)){expect(definition(id)).toBeTruthy();expect(id).not.toContain('|');expect(n).toBeGreaterThanOrEqual(0);}
 expect(w.inventories.mars['person-true-believer']??0).toBe(0);expect(w.flights).toHaveLength(0);
});

import {setProductionCadence} from './automation';
import {activateSupport} from './support';
it('dispatches a recurring fleet together instead of serializing it to one ship per interval',()=>{
 const w=initialWorld();credit(w,'leo','starbarge',3,true);credit(w,'leo','steel',300000,true);
 credit(w,'leo',tankKey('cinderburn-lox-tank','liquid-oxygen',3760),600,true);credit(w,'leo',tankKey('cryo-vessel','methane',42000),24,true);
 const id=newSchedule(w,{origin:'leo',destination:'mars',craft:'starbarge',cargo:{},returnToOrigin:false,buyInputs:false},[{item:'steel',target:300000,priority:1}],'interval');const s=w.schedules.find(s=>s.id===id)!;s.fleetLimit=3;
 dispatchSchedule(w,s);expect(w.flights).toHaveLength(3);expect(w.flights.reduce((n,f)=>n+f.cargo.steel,0)).toBe(300000);expect(targetShortfall(w,w.schedules.find(s=>s.id===id)!,'steel',300000)).toBe(0);
});
it('changes future production cadence while retaining committed completion dates',()=>{
 const w=initialWorld();w.batches.push({id:'held',location:'earth',recipe:'test',count:1,inputs:{},outputs:{},reserved:{},functions:{},start:0,finish:7200,paused:false});
 setProductionCadence(w,DAY);expect(w.batches[0].finish).toBe(7200);expect(activateSupport(w,'mars').step).toBe(DAY);
 expect(()=>setProductionCadence(w,5000)).toThrow('cadence');expect(w.productionStep).toBe(DAY);
});
it('accepts floating-point noise at a full cargo limit, but rejects a real overweight load',()=>{
 const w=initialWorld();credit(w,'leo','starbarge',1,true);credit(w,'leo','steel',100001,true);
 credit(w,'leo',tankKey('cinderburn-lox-tank','liquid-oxygen',3760),200,true);credit(w,'leo',tankKey('cryo-vessel','methane',42000),8,true);
 const p={origin:'leo',destination:'mars',craft:'starbarge',cargo:{steel:100000+1e-11},returnToOrigin:false,buyInputs:false};
 expect(()=>compileJourney(w,p)).not.toThrow();expect(()=>compileJourney(w,{...p,cargo:{steel:100000.01}})).toThrow('Cargo exceeds');
});
it('admits a smaller continuous batch when elemental feed cannot sustain the full machine rate',()=>{
 const w=initialWorld();setProductionCadence(w,DAY);credit(w,'mars','make-polymer-unit',1,true);credit(w,'mars','online-solar-array',1000000,true);credit(w,'mars','online-radiator',1000000,true);
 credit(w,'mars','graphite',12,true);credit(w,'mars',tankKey('gas-vessel','hydrogen-gas',.82),3,true);
 const config=locationItem(w,'mars','make-polymer-unit');config.processes=[{recipe:'make-polymer',enabled:true}];runAutomaticProduction(w);
 const b=w.batches.find(b=>b.recipe==='make-polymer');expect(b).toBeDefined();expect(b!.count).toBeGreaterThan(0);expect(b!.outputs.polymer).toBeCloseTo(12/.85);expect(contents(w.inventories.mars,'graphite')).toBeCloseTo(0);
});
it('sizes shared gas shells for requested retained feed as well as the construction mix',()=>{
 const w=initialWorld();configureConstruction(w,'mars','mars-industry');credit(w,'mars','robot',100,true);w.gasPolicies!.mars['hydrogen-gas']=1500;
 const targets=constructionTargets(w,'mars',w.locationItems['mars|robot'].construction!);
 expect(targets['gas-vessel']).toBeGreaterThanOrEqual(Math.ceil(1500/.82)+Math.ceil(1000/13.1)+Math.ceil(1000/18)+3);
});
import {compileProduction} from './production';
it('lets an eligible large building accumulate feed instead of spending it on lower construction targets',()=>{
 const w=initialWorld();configureConstruction(w,'mars','mars-industry');const p=w.locationItems['mars|robot'].construction!;p.imports=false;p.scale=10;p.rows=[{item:'chip-fab',perScale:.1},{item:'robot',perScale:100}];
 for(const [id,n] of Object.entries({robot:1000,factory:10,'online-solar-array':10000000,'online-radiator':1000000,steel:600000,'aluminum-metal':200000,electronics:249999,polymer:50000,'native-copper':10000,battery:50000,'power-electronics':50000}))credit(w,'mars',id,n,true);
 expect(()=>compileProduction(w,'mars','build-robot',1)).not.toThrow();runConstructionPolicies(w);
 expect(w.batches.some(b=>b.recipe==='build-robot')).toBe(false);expect(available(w,'mars')['aluminum-metal']).toBe(w.inventories.mars['aluminum-metal']);expect(p.blockers['chip-fab']).toContain('electronics');
});
import {configureMarsService} from './mars-service';
import {routePrefills} from '../data/route-prefills';
it('keeps electronics imports as a backstop after the first local fab exists',()=>{
 const w=initialWorld();configureMarsService(w,routePrefills[0].rows.map(r=>({...r})),16);configureConstruction(w,'mars','mars-industry');const p=w.locationItems['mars|robot'].construction!;p.scale=10;p.rows=[{item:'chip-fab',perScale:.2}];
 for(const [id,n] of Object.entries({robot:1000,'chip-fab':1,factory:10,'online-solar-array':10000000,'online-radiator':1000000,steel:600000,'aluminum-metal':200000,polymer:50000,'native-copper':10000}))credit(w,'mars',id,n,true);
 runConstructionPolicies(w);expect(w.schedules.filter(s=>s.name.startsWith('Mars supply')).every(s=>s.rules.some(r=>r.item==='electronics'&&r.priority===2000&&(r.target??0)>0))).toBe(true);
});
it('raises construction targets from built capital even when one output is still deficient',()=>{
 const w=initialWorld();configureConstruction(w,'mars','mars-industry');const p=w.locationItems['mars|robot'].construction!;p.imports=false;p.rows=[{item:'robot',perScale:100},{item:'online-solar-array',perScale:1000}];p.scale=1;
 credit(w,'mars','robot',100,true);credit(w,'mars','online-solar-array',1000,true);runConstructionPolicies(w);expect(p.scale).toBe(1.25);
 credit(w,'mars','robot',25,true);w.time=DAY;runConstructionPolicies(w);expect(p.scale).toBeGreaterThan(1.25);expect(constructionTargets(w,'mars',p).robot).toBeGreaterThan(125);expect(constructionTargets(w,'mars',p)['online-solar-array']).toBeGreaterThan(1250);
});
it('completes a fractional material target instead of waiting forever below one recipe batch',()=>{
 const w=initialWorld();configureConstruction(w,'earth','earth-orbital');const p=w.locationItems['earth|robot'].construction!;p.rows=[{item:'online-solar-array',perScale:(w.inventories.earth['online-solar-array']??0)+.5}];
 for(const [id,n] of Object.entries({'solar-array':.5,steel:.01,'native-copper':.0025,electronics:.0025}))credit(w,'earth',id,n,true);
 runConstructionPolicies(w);const batch=w.batches.find(b=>b.recipe==='commission-solar-array');expect(batch).toBeDefined();expect(batch!.count).toBeCloseTo(.5);expect(()=>deserialize(serialize(w))).not.toThrow();
});

import {advance} from './engine';
import {functionBudget} from './production';
it('does not cancel industrial work for an unrelated unfinished habitat service deficit',()=>{
 const w=initialWorld();
 for(const [id,q] of Object.entries({robot:10,factory:1,'civil-services-complex':1,'online-solar-array':1000000,'online-radiator':1000000,steel:100,'aluminum-metal':100,electronics:100,'native-copper':100,polymer:100}))credit(w,'mars',id,q,true);
 expect(functionBudget(w,'mars')['habitat-volume']).toBeLessThan(0);
 startProduction(w,'mars','make-power-electronics',10,false,undefined,{lanes:1});
 const job=w.batches.find(b=>b.location==='mars')!,finish=job.finish;
 advance(w,finish-w.time);
 expect(w.inventories.mars['power-electronics']).toBeGreaterThanOrEqual(10);
 expect(job.status).not.toBe('cancelled');
});

it('rejects material inventories as robot composition outputs',()=>{const w=initialWorld();configureConstruction(w,'mars','mars-industry');const p=w.locationItems['mars|robot'].construction!;p.rows=[{item:'steel',perScale:1000}];expect(()=>constructionTargets(w,'mars',p)).toThrow('construction outputs');});
it('runs a smaller refinery batch when full capacity exceeds available power',()=>{
 const w=initialWorld();setProductionCadence(w,DAY);
 for(const [id,q] of Object.entries({refinery:41,'online-solar-array':7000000,'online-radiator':1000000}))credit(w,'mars',id,q,true);
 w.gasPolicies={mars:{'oxygen-gas':0}};
 const c=locationItem(w,'mars','refinery');c.processes=[{recipe:'refine-fayalite',enabled:true}];
 const power=functionBudget(w,'mars')['electric-power'];expect(power).toBeLessThan(205e6);
 runAutomaticProduction(w);const b=w.batches.find(b=>b.recipe==='refine-fayalite');expect(b).toBeDefined();expect(b!.pipelineReserved!.refinery).toBeGreaterThan(1);expect(b!.pipelineReserved!.refinery).toBeLessThan(41);expect(b!.functions['electric-power']).toBeLessThanOrEqual(power+1e-6);
});
