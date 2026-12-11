/** Revised-rule campaigns. Only public player commands; no stock or progress grants. */
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {Campaign,encode} from './harness';
import {recipes,items} from '../../src/games/mass-payoff/data/catalog';
import {defaultElementForms} from '../../src/games/mass-payoff/data/forms';
import {Q,exact,ceilDiv,min,clone,type Ledger} from '../../src/games/mass-payoff/runtime/exact';
import {available,DAY} from '../../src/games/mass-payoff/runtime/state';
import {runtimeOffers,isFluid,tankMap,tankInfo} from '../../src/games/mass-payoff/runtime/content';
import {contents,ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
import {compileProduction,pauseJob} from '../../src/games/mass-payoff/runtime/production';
import {humanProgram,assessPopulation,obligations,residents,populationSize} from '../../src/games/mass-payoff/runtime/support';
import {serialize} from '../../src/games/mass-payoff/runtime/persistence';

export class GrowingIndustry {
  readonly c:Campaign;
  siteReserve:Ledger={'solar-array':exact(100000),radiator:exact(50000)};
  workshop:Ledger={factory:2*Q,robot:100*Q,'solar-array':exact(100000),radiator:exact(50000)};
  constructor(days=36525,readonly spareRobots=20){this.c=new Campaign(days);}
  get w(){return this.c.world;}
  have(id:string){return contents(available(this.w,'earth'),id);}
  start(){this.c.act({kind:'refurbishment-instruction'});this.c.act({kind:'commercial-schedule'});this.c.wait(21*DAY);this.c.mark('Normal start','Only the real starter stock and customer invoices; no fixture grants.');}
  /** Materials recurse; purchased feed remains an explicit operation choice.
   * The site's working capital is separate from output promised to support. */
  ensure(id:string,total:number,path:string[]=[]){
    if(path.length)total+=this.siteReserve[id]??0;
    let missing=total-this.have(id);if(missing<=0)return;
    if(path.includes(id))throw new Error(`Missing seed: ${[...path,id].join(' -> ')}`);
    const chain=[...path,id];
    const buy=runtimeOffers[id]&&items[id]?.kind!=='equipment'&&!['power-electronics','scientific-compute'].includes(id);
    if(buy){this.room(id,missing);if(this.w.cash!==null&&this.w.cash-missing*runtimeOffers[id].price/Q<exact(150000000))throw new Error(`Preserve operating cash before buying ${id}`);this.c.act({kind:'purchase',item:id,quantity:missing});return;}
    const preferred:Record<string,string>={'native-iron':'recycle-steel','liquid-water':'melt-water',co2:'carbon-oxidation'};
    const r=recipes.find(r=>r.id===(preferred[id]??`build-${id}`))??recipes.find(r=>r.id===`make-${id}`);
    if(!r)throw new Error(`No procurement path for ${id}`);
    for(const u of r.uses)if(u.kind==='use-item')this.ensure(u.item,exact(u.quantity),chain);
    const count=ceilDiv(missing,exact(r.outputs[id]));
    for(const [input,q] of Object.entries(r.inputs))this.ensure(input,exact(q)*count,chain);
    for(const [el,q] of Object.entries(r.elementInputs))this.ensure(defaultElementForms[el],exact(q)*count,chain);
    for(const [output,q] of Object.entries(r.outputs))this.room(output,exact(q)*count);
    const freeRobots=this.have('robot')/Q,robotLimit=this.spareRobots?(freeRobots>Number(this.spareRobots*2)?freeRobots-Number(this.spareRobots):freeRobots||1):undefined;
    let lanes=count;
    for(const u of r.uses)if(u.kind==='use-item')lanes=min(lanes,this.have(u.item)/exact(u.quantity));
    let reason='';
    while(lanes>0){try{const p=compileProduction(this.w,'earth',r.id,count,true,{lanes,robotLimit});if(this.w.cash!==null&&this.w.cash-p.quote.cost<exact(150000000))throw new Error('Preserve operating cash before the production input purchase');break;}catch(e){reason=(e as Error).message;lanes/=2;}}
    if(!lanes)throw new Error(`Cannot produce ${id}: ${reason}`);
    this.c.act({kind:'produce',location:'earth',recipe:r.id,count,buy:true,lanes,robotLimit});
    this.finish('earth',this.w.batches[this.w.batches.length-1].id);
    this.c.built[id]=(this.c.built[id]??0)+exact(r.outputs[id])*count;
    // Age and standing work can change availability while a long wave is built.
    missing=total-this.have(id);if(missing>0)this.ensure(id,total-(path.length?(this.siteReserve[id]??0):0),path);
  }
  finish(location='earth',target?:string){
    for(let attempt=0;attempt<100000;attempt++){
      for(const j of this.w.batches.filter(j=>j.paused)){
        for(const [id,q] of Object.entries(j.waitingReserved??{}))if(j.location==='earth'&&runtimeOffers[id]){
          // Released crews can be working elsewhere, not lost. Wait for those
          // assignments instead of purchasing replacements for healthy robots.
          const assigned=['robot','service-robot'].includes(id)?this.w.batches.filter(other=>other.location==='earth').reduce((n,other)=>n+(other.reserved[id]??0),0):0;
          const missing=q-this.have(id)-assigned;if(missing>0)this.c.act({kind:'purchase',item:id,quantity:missing});
        }
        try{pauseJob(clone(this.w),j.id);this.c.act({kind:'cancel',job:j.id});}catch{/* Restore infrastructure first; other jobs can continue. */}
      }
      if(this.w.instructions.some(i=>i.enabled&&i.remaining!==undefined))this.c.wait(0);
      const owned=this.w.batches.filter(j=>j.location===location&&(target?j.id===target:!j.instructionId||this.w.instructions.some(i=>i.id===j.instructionId&&i.remaining!==undefined)));if(!owned.length)return;
      const active=this.w.batches.filter(j=>!j.paused);if(!active.length)throw new Error('No active work remains');
      const next=active.reduce((n,j)=>j.finish<n?j.finish:n,active[0].finish);
      this.c.wait(min(DAY,next-this.w.time));
    }throw new Error('Maintenance retry limit');
  }
  room(id:string,q:number){
    if(!isFluid(id))return;
    const stock=available(this.w,'earth');let room=0;
    for(const [key,n] of Object.entries(stock)){const t=tankInfo(key);if(t&&(!t.fill||t.material===id))room+=(exact(t.design.capacity[id]??0)-t.fill)*n/Q;}
    if(room>=q)return;
    // Ordinary paid vessels. They remain physical inventory after transfers.
    const need=ceilDiv(q-room,exact(tankMap['industrial-vessel'].capacity[id]));
    this.ensure('industrial-vessel',this.have('industrial-vessel')+need*Q);
  }
  expand(robots:number,factories:number,solarKg:number){
    console.log('expanding',robots,factories,solarKg,'day',Number(this.w.time)/86400);
    this.ensure('factory',exact(factories));
    this.ensure('solar-array',exact(solarKg));this.ensure('radiator',exact(solarKg/2));
    this.ensure('robot',exact(robots));
    this.siteReserve={'solar-array':exact(solarKg),radiator:exact(solarKg/2)};
    if(robots>=1000&&!this.w.instructions.some(i=>i.recipe==='repair-robot')){
      this.ensure('robot-repair-factory',5*Q);this.ensure('robot',exact(robots+20));
      for(let i=0;i<5;i++)this.c.act({kind:'processor',location:'earth',recipe:'repair-robot',count:1,buy:true});
    }
    this.workshop={factory:exact(factories),robot:exact(robots+20),...this.siteReserve};
    this.c.mark('Industry expanded',`${this.have('factory')/Q} free factories, ${this.have('robot')/Q} free robots, ${this.have('solar-array')/Q} kg site arrays. Individual jobs retain rated speed limits.`);
  }
  support(group='person-true-believer',blocks=1){
    const population=obligations(this.w,'earth');population[group]=(population[group]??0)+1000*blocks*Q;
    const bp=humanProgram('earth',population,this.w.inventories.earth);
    const reserve=this.workshop;
    // Build useful process hosts before habitat/buffer preparation.
    const order=['factory','robot','solar-array','radiator','industrial-vessel','refinery','chemical-plant','chip-fab','plasma-arc-plant','robot-repair-factory'];
    const installation=Object.entries(bp.installation).sort(([a],[b])=>(order.indexOf(a)<0?99:order.indexOf(a))-(order.indexOf(b)<0?99:order.indexOf(b)));
    for(const [id,q] of installation){console.log('prepare',id,Number(q),'day',Number(this.w.time)/86400);this.ensure(id,q+(reserve[id]??0));}
    for(const [id,q] of Object.entries(bp.buffer))if(!isFluid(id))this.ensure(id,q);
    // Complete all manufacturing before the final exact gas allocations; for
    // example, carbon oxidation consumes oxygen that may otherwise look ready.
    for(const [id,q] of Object.entries(bp.buffer))if(isFluid(id))this.ensure(id,q);
    for(let pass=0;pass<3;pass++)for(const [id,q] of Object.entries(assessPopulation(this.w,'earth',population).missing))if(!id.startsWith('tank|'))this.ensure(id,this.have(id)+q+(reserve[id]??0));
    for(const [id,q] of Object.entries(bp.buffer))if(isFluid(id))this.ensure(id,q);
    for(const [id,q] of Object.entries(assessPopulation(this.w,'earth',population).missing))this.ensure(id,this.have(id)+q);
    const missing=assessPopulation(this.w,'earth',population).missing;
    if(Object.keys(missing).length)throw new Error(`Final support allocation missing ${Object.keys(missing).join(', ')}`);
    this.c.act({kind:'support-residents',location:'earth',group,count:blocks*1000});
    this.c.mark('Independent residents admitted',`${1000*blocks} ${group}; ${Number(ledgerMass(bp.stock))} kg shared local program acquired through real operations. No startup wastewater, biological residue or service trash purchased or granted.`);
  }
}

export function runGrowth(){
  const g=new GrowingIndustry(),c=g.c;let failure='';
  try{g.start();g.expand(200,8,200000);g.expand(400,32,500000);g.expand(1000,128,2000000);g.support();c.wait(365*DAY);}
  catch(e){failure=(e as Error).message;console.log(e,Number(c.world.time)/86400,c.world.batches);}
  const out=resolve('planning/mass-payoff/playthroughs/growth/money-retired');mkdirSync(out,{recursive:true});
  const result={status:'money-retired' in c.world.endings?'completed':failure?'blocked':'partial',failure,days:Number(c.world.time)/86400,cashUsd:Number(c.world.cash??0),endings:c.world.endings,supportedResidents:Object.keys(c.world.humanSupport).reduce((n,loc)=>n+populationSize(residents(c.world,loc)),0)/Q,milestones:c.milestones,validation:c.verify()};
  writeFileSync(resolve(out,'result.json'),encode(result));writeFileSync(resolve(out,'commands.json'),encode(c.trace));writeFileSync(resolve(out,'save.json'),serialize(c.world));console.log(result);
}
