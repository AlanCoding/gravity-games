import {it,expect} from 'vitest';
import './register';
import {initialWorld,credit,DAY,available,totalMass} from './state';
import {makeTarget,configureLocationIndustry,cancelTarget,createReduce,createReserve} from './targets';
import {runAutomaticProduction,setProductionCadence} from './automation';
import {recipes} from '../data/catalog';
import {directInputs,reserveFailedWholeOutput,equalShares,reconcileAutomaticReservations,findAutomaticReservation} from './automatic-reservations';
import {serialize,deserialize} from './persistence';
import {automaticReservationList} from '../ui/reservations';
import {advance} from './engine';
import {workflowView} from '../ui/workflow';
const fab=recipes.find(r=>r.id==='build-chip-fab')!;
function fixture(scale=1){
 const w=initialWorld();setProductionCadence(w,DAY);configureLocationIndustry(w,'mars');
 const t=makeTarget(w,'Mars capital',{'chip-fab':1},{kind:'Grow'});t.progress.scale=scale;w.locationPlans!.mars.targets=[t];
 for(const [id,q] of Object.entries({robot:1000,'online-solar-array':1e8,'online-radiator':1e8}))credit(w,'mars',id,q,true);
 for(const [id,q] of Object.entries(directInputs(fab)))if(id!=='electronics')credit(w,'mars',id,q,true);
 return {w,t};
}
it('creates one material reservation after a whole-output admission fails, but not below its threshold',()=>{
 const {w,t}=fixture(.9);runAutomaticProduction(w);expect(w.automaticReservations??[]).toHaveLength(0);
 t.progress.scale=1;w.time=DAY;runAutomaticProduction(w);expect(w.automaticReservations).toHaveLength(1);
 expect(w.automaticReservations![0]).toMatchObject({origin:'Automatic',ownerTargetId:t.id,recipeId:fab.id,batchCount:1,heldInputs:{}});
 w.time=2*DAY;runAutomaticProduction(w);expect(w.automaticReservations).toHaveLength(1);expect(w.batches.filter(b=>b.location==='mars')).toHaveLength(0);
});
it('capped equal shares redistribute unused allocations',()=>{expect(equalShares(100,[10,100,100])).toEqual([10,45,45]);});
it('funds a whole fab, starts an ordinary batch and does not reserve its queued output twice',()=>{
 const {w,t}=fixture(),mass=totalMass(w);runAutomaticProduction(w);
 credit(w,'mars','electronics',directInputs(fab).electronics,true);const paid=totalMass(w)-mass;
 w.time=DAY;runAutomaticProduction(w);expect(w.batches.find(b=>b.recipe===fab.id)?.count).toBe(1);expect(w.automaticReservations).toHaveLength(0);
 w.time=2*DAY;runAutomaticProduction(w);expect(w.automaticReservations).toHaveLength(0);expect(w.batches.filter(b=>b.recipe===fab.id)).toHaveLength(1);expect(totalMass(w)).toBeCloseTo(mass+paid,3);
 expect(t.mode.kind).toBe('Grow');
});
it('a busy actor alone never creates a material reservation',()=>{
 const {w}=fixture();credit(w,'mars','electronics',directInputs(fab).electronics,true);
 w.batches.push({id:'busy',location:'mars',recipe:'busy',count:1,status:'running',inputs:{},outputs:{},reserved:{robot:1000},functions:{},start:0,finish:10*DAY,paused:false});
 runAutomaticProduction(w);expect(w.automaticReservations??[]).toHaveLength(0);
});
it('persists visible claims outside the workflow and releases them when the owning target is canceled',()=>{
 const {w,t}=fixture();runAutomaticProduction(w);w.time=DAY;runAutomaticProduction(w);
 const a=w.automaticReservations![0];expect(a.heldInputs.steel).toBeGreaterThan(0);expect(available(w,'mars').steel??0).toBe(0);
 const loaded=deserialize(serialize(w));expect(loaded.automaticReservations).toEqual(w.automaticReservations);
 expect(automaticReservationList(loaded)).toContain('Mars capital');expect(automaticReservationList(loaded)).toContain('Shortage');expect(workflowView(loaded)).not.toContain(a.id);
 cancelTarget(w,t.id);expect(w.automaticReservations).toHaveLength(0);expect(available(w,'mars').steel).toBe(directInputs(fab).steel);
});
it('releases stale claims after an import satisfies the whole output or an owner is disabled',()=>{
 const {w,t}=fixture();reserveFailedWholeOutput(w,'mars',t,fab);credit(w,'mars','chip-fab',1,true);reconcileAutomaticReservations(w);expect(w.automaticReservations).toHaveLength(0);
 delete w.inventories.mars['chip-fab'];reserveFailedWholeOutput(w,'mars',t,fab);t.enabled=false;reconcileAutomaticReservations(w);expect(w.automaticReservations).toHaveLength(0);
});
it('repair spends saved electronics first and reduces the inspectable held amount',()=>{
 const {w,t}=fixture();credit(w,'mars','robot-repair-factory',1,true);credit(w,'mars','electronics',5,true);
 reserveFailedWholeOutput(w,'mars',t,fab);w.automaticReservations![0].heldInputs={electronics:5};credit(w,'mars','broken-robot',1,true);createReduce(w,'mars','Repair robots',{'broken-robot':0});
 runAutomaticProduction(w);expect(w.batches.some(b=>b.recipe==='repair-robot')).toBe(true);expect(findAutomaticReservation(w,'mars',t.id,fab.id)?.heldInputs.electronics??0).toBe(0);
});
it('preventive upkeep can use inputs protected by discretionary explicit or automatic claims',()=>{
 const {w,t}=fixture();credit(w,'mars','online-repair-bot',1,true);credit(w,'mars','electronics',20,true);
 reserveFailedWholeOutput(w,'mars',t,fab);w.automaticReservations![0].heldInputs={electronics:20};createReserve(w,'mars','Future stock',{electronics:20},100*DAY);
 runAutomaticProduction(w);expect(w.batches.some(b=>b.location==='mars'&&b.recipe==='maintain-infrastructure')).toBe(true);
 expect(w.inventories.mars.electronics??0).toBeLessThan(20);
});
it('two Grow targets share input stock instead of the first claiming it all',()=>{
 const {w,t}=fixture();const robot=recipes.find(r=>r.id==='build-robot')!;credit(w,'mars','factory',1,true);
 const other=makeTarget(w,'More workers',{robot:1001},{kind:'Grow'});other.progress.scale=1;w.locationPlans!.mars.targets.push(other);
 reserveFailedWholeOutput(w,'mars',t,fab);reserveFailedWholeOutput(w,'mars',other,robot);
 credit(w,'mars','electronics',20,true);runAutomaticProduction(w);
 const claims=w.automaticReservations!;expect(claims.find(a=>a.ownerTargetId===t.id)!.heldInputs.electronics).toBe(10);expect(claims.find(a=>a.ownerTargetId===other.id)!.heldInputs.electronics).toBe(10);
});
it('ongoing intermediate production receives copper while a whole fab saves its share',()=>{
 const {w,t}=fixture();t.composition['chip-fab']=2;t.composition.electronics=1000000;credit(w,'mars','chip-fab',1,true);
 const electronics=recipes.find(r=>r.id==='make-electronics')!;
 for(const [id,q] of Object.entries(directInputs(electronics,1000)))if(id!=='native-copper')credit(w,'mars',id,q,true);
 w.inventories.mars['native-copper']=100;reserveFailedWholeOutput(w,'mars',t,fab);
 runAutomaticProduction(w);
 expect(w.automaticReservations![0].heldInputs['native-copper']).toBeGreaterThan(0);
 expect(w.batches.some(b=>b.recipe==='make-electronics')).toBe(true);
});
it('does not continue claiming an actor that priority work has occupied',()=>{
 const {w,t}=fixture();const repairBot=recipes.find(r=>r.id==='build-repair-bot')!;t.composition['repair-bot']=1;
 reserveFailedWholeOutput(w,'mars',t,repairBot);const a=findAutomaticReservation(w,'mars',t.id,repairBot.id)!;a.heldInputs={robot:1};
 w.batches.push({id:'priority-work',location:'mars',recipe:'priority-work',count:1,status:'running',inputs:{},outputs:{},reserved:{robot:1000},functions:{},start:0,finish:DAY,paused:false});
 reconcileAutomaticReservations(w);expect(a.heldInputs.robot??0).toBe(0);
});

it('saves successive deliveries for a fab while completing recurring robot repairs',()=>{
 const {w}=fixture();credit(w,'mars','robot-repair-factory',1,true);createReduce(w,'mars','Repair robots',{'broken-robot':0});
 runAutomaticProduction(w);
 for(let day=0;day<12;day++){
  credit(w,'mars','electronics',30005,true);credit(w,'mars','broken-robot',1,true);
  advance(w,DAY);
 }
 expect(w.batches.some(b=>b.recipe===fab.id)||w.inventories.mars['chip-fab']>0).toBe(true);
 expect((w.inventories.mars['broken-robot']??0)).toBeLessThanOrEqual(1);
 expect(w.inventories.mars.robot).toBeGreaterThanOrEqual(1011);
});

it('held fab electronics do not satisfy the ordinary electronics buffer target',()=>{
 const {w,t}=fixture();t.composition['chip-fab']=2;t.composition.electronics=1000;credit(w,'mars','chip-fab',1,true);
 const r=recipes.find(r=>r.id==='make-electronics')!;
 for(const [id,q] of Object.entries(directInputs(r,1000)))credit(w,'mars',id,q,true);
 credit(w,'mars','electronics',10000,true);reserveFailedWholeOutput(w,'mars',t,fab);
 findAutomaticReservation(w,'mars',t.id,fab.id)!.heldInputs={electronics:10000};
 runAutomaticProduction(w);expect(w.batches.some(b=>b.recipe==='make-electronics')).toBe(true);
});

it('does not enlarge a Once order when other work holds its output as an input',()=>{
 const {w,t}=fixture();t.composition['chip-fab']=2;credit(w,'mars','chip-fab',1,true);
 const r=recipes.find(r=>r.id==='make-electronics')!;
 for(const [id,q] of Object.entries(directInputs(r,2000)))credit(w,'mars',id,q,true);
 credit(w,'mars','electronics',10000,true);reserveFailedWholeOutput(w,'mars',t,fab);findAutomaticReservation(w,'mars',t.id,fab.id)!.heldInputs={electronics:10000};
 const once=makeTarget(w,'One electronics order',{electronics:1000},{kind:'Once',scale:1});w.locationPlans!.mars.targets.unshift(once);
 runAutomaticProduction(w);const batch=w.batches.find(b=>b.recipe==='make-electronics');expect(batch).toBeDefined();expect(batch!.count*r.outputs.electronics).toBeLessThanOrEqual(1000);
});

it('Maintain saves whole-unit inputs across deliveries and still yields to repairs',()=>{
 const {w,t}=fixture();t.mode={kind:'Maintain',scale:1};
 credit(w,'mars','robot-repair-factory',1,true);createReduce(w,'mars','Repair robots',{'broken-robot':0});
 runAutomaticProduction(w);expect(w.automaticReservations).toHaveLength(1);
 expect(serialize(deserialize(serialize(w)))).toBe(serialize(w));
 for(let day=0;day<12;day++){credit(w,'mars','electronics',30005,true);credit(w,'mars','broken-robot',1,true);advance(w,DAY);}
 expect(w.batches.some(b=>b.recipe===fab.id)||w.inventories.mars['chip-fab']>0).toBe(true);
 expect(w.inventories.mars['broken-robot']??0).toBeLessThanOrEqual(1);
 expect(w.automaticReservations?.some(a=>a.recipeId===fab.id)).toBe(false);
});

it('reloads whole spacecraft reservations containing empty tank modules',async()=>{
 const {fundAutomaticReservation}=await import('./automatic-reservations');
 const {w,t}=fixture();t.mode={kind:'Maintain',scale:1};t.composition={booster:1};
 const r=recipes.find(r=>r.id==='build-booster')!;
 for(const id of ['booster-lox-tank','booster-methane-tank'])credit(w,'mars',id,1,true);
 reserveFailedWholeOutput(w,'mars',t,r);const a=findAutomaticReservation(w,'mars',t.id,r.id)!;
 fundAutomaticReservation(w,a,{'booster-lox-tank':1,'booster-methane-tank':1});
 expect(a.heldInputs['booster-lox-tank']).toBe(1);
 expect(serialize(deserialize(serialize(w)))).toBe(serialize(w));
});

it('budgets robot-led commissioning by construction work, not one batch per robot',()=>{
 const {w,t}=fixture();t.mode={kind:'Maintain',scale:1};t.composition={'online-solar-array':1e8+10000};
 credit(w,'mars','solar-array',10000,true);credit(w,'mars','electronics',50,true);
 runAutomaticProduction(w);
 const b=w.batches.find(b=>b.recipe==='commission-solar-array');
 expect(b).toBeDefined();expect(b!.outputs['online-solar-array']).toBe(10000);
 expect(b!.reserved.robot).toBe(100);expect(b!.finish-b!.start).toBe(DAY);
});
