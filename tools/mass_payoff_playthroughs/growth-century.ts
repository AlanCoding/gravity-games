import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {GrowingIndustry} from './growth';
import {encode,replay,RunLimit} from './harness';
import {earthLift,deliverMarsCargo,type Input} from './strategies';
import {recipes} from '../../src/games/mass-payoff/data/catalog';
import {available,DAY,YEAR} from '../../src/games/mass-payoff/runtime/state';
import {Q,exact,min,clone,type Ledger} from '../../src/games/mass-payoff/runtime/exact';
import {compileProduction,pauseJob} from '../../src/games/mass-payoff/runtime/production';
import {serialize} from '../../src/games/mass-payoff/runtime/persistence';
import {supportDeficits,residents,populationSize} from '../../src/games/mass-payoff/runtime/support';
import {ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
import {satelliteModel} from '../../src/games/mass-payoff/runtime/content';

const id=process.argv[process.argv.indexOf('--only')+1]??'money-retired';
if(!['money-retired','planet-b','42'].includes(id))throw new Error('Use --only money-retired|planet-b|42');
// Preserve the computation campaign's full-team policy. Earth support and Mars
// construction keep twenty robots free once their workshop can afford it.
const g=new GrowingIndustry(36525,id==='42'?0:20),c=g.c,w=g.w;
const blockers:{year:number;message:string}[]=[];
let stage=0,deployed=0,ai=0;
const floors:Ledger={robot:1020*Q,factory:128*Q,'solar-array':exact(2000000),radiator:exact(1000000),'repair-unit':2*Q,'robot-repair-factory':5*Q,'refurbishment-bay':1*Q,booster:2*Q,'launch-pad':Q};
function maintain(){
  // A small purchased power/cooling seed can rebuild a lapsed industrial site.
  for(const [item,q] of Object.entries({'solar-array':exact(10000),radiator:exact(5000)}))if(g.have(item)<q)c.act({kind:'purchase',item,quantity:q-g.have(item)});
  for(const [item,q] of Object.entries(floors).sort(([a],[b])=>(['solar-array','radiator'].includes(a)?0:1)-(['solar-array','radiator'].includes(b)?0:1))){
    let owned=available(w,'earth')[item]??0;
    // Occupied equipment is present capital, including the boosters in transit.
    for(const j of w.batches)if(j.location==='earth')owned+=j.reserved[item]??0;
    for(const f of w.flights)if(f.plan.origin==='earth')owned+=f.craft[item]??0;
    const expiring=w.wear.filter(a=>a.location==='earth'&&a.item===item&&a.due<=w.time+90*DAY).reduce((n,a)=>n+a.quantity,0);
    if(owned-expiring<q)g.ensure(item,g.have(item)+q-owned+expiring);
  }
  const hulls=(w.inventories.earth.starbarge??0)+(w.inventories.earth['worn-starbarge']??0)+w.flights.reduce((n,f)=>n+(f.craft.starbarge??0),0)+w.batches.reduce((n,j)=>n+(j.inputs['worn-starbarge']??0),0);
  if(hulls<3*Q)c.act({kind:'purchase',item:'starbarge',quantity:3*Q-hulls});
  const empty=available(w,'earth')['industrial-vessel']??0;if(empty<2*Q)c.act({kind:'purchase',item:'industrial-vessel',quantity:2*Q-empty});
  for(const j of w.batches.filter(j=>j.paused)){try{pauseJob(clone(w),j.id);c.act({kind:'cancel',job:j.id});}catch{/* saved blocker; keep other work moving */}}
}
function ship(cargo:Ledger){
  for(let pass=0;pass<2;pass++)for(const [item,q] of Object.entries(cargo))g.ensure(item,q+(g.siteReserve[item]??0));
  earthLift(c,cargo,true);
}
let nextOrbitMaintenance=0;
function repairSatellites(){
  if(w.time>=nextOrbitMaintenance){
    for(const [item,floor] of Object.entries({'repair-unit':10*Q,robot:20*Q,'solar-array':exact(30000),radiator:exact(20000)})){
      const used=w.batches.filter(j=>j.location==='leo').reduce((n,j)=>n+(j.reserved[item]??0),0);
      const due=w.wear.filter(a=>a.location==='leo'&&a.item===item&&a.due<=w.time+365*DAY).reduce((n,a)=>n+a.quantity,0);
      const missing=floor-(available(w,'leo')[item]??0)-used+due;
      if(missing>0)ship({[item]:missing});
    }nextOrbitMaintenance=w.time+300*DAY;
  }

  for(const type of ['ai-satellite','question-satellite']){
    if(w.batches.some(j=>j.location==='leo'&&j.recipe===`repair-${type}`))continue;
    const broken=(available(w,'leo')[`broken-${type}`]??0)/Q;if(!broken)continue;
    let count=min(broken,10);
    for(;count>0;count--){try{compileProduction(w,'leo',`repair-${type}`,count,false);break;}catch{/* smaller whole group */}}
    if(count)c.act({kind:'produce',location:'leo',recipe:`repair-${type}`,count,buy:false});
    else{
      const r=recipes.find(r=>r.id===`repair-${type}`)!,parts:Ledger={};
      for(const [item,q] of Object.entries(r.inputs))if(!item.startsWith('broken-'))parts[item]=exact(q)*500;
      ship(parts);
    }
  }
}
function record(error:unknown){const message=(error as Error).message;if(blockers.at(-1)?.message!==message){blockers.push({year:Number(w.time)/Number(YEAR),message});console.log('blocked',blockers.at(-1));}}
try{
  g.start();g.expand(200,8,200000);g.expand(400,32,500000);g.expand(1000,128,2000000);
  c.finishJobs=(location='earth')=>g.finish(location);
  if(id==='42'){
    g.ensure('launch-pad',3*Q);floors['launch-pad']=3*Q;
    ship({'repair-unit':10*Q});ship({robot:20*Q,'solar-array':exact(30000),radiator:exact(20000)});
    c.mark('Orbital maintenance station','Ten real repair units, twenty robots and separate power/cooling delivered to LEO. No replacement satellites or repair materials are granted.');
  }
  const seedInput:Input={...JSON.parse(readFileSync('planning/mass-payoff/playthroughs/inputs/planet-b.json','utf8')),maximumDays:36525};
  while(w.time<c.maximumSeconds){
    try{
      maintain();
      if(id==='money-retired'){
        const blocks=stage===0?1:2**Number(Math.min(stage,5));
        // Fund the entire construction wave before locking up capital that
        // could otherwise age out while waiting years for its last components.
        if(w.cash!==null&&w.cash<blocks*exact(1500000000)+exact(150000000)){c.wait(min(90*DAY,c.maximumSeconds-w.time));continue;}
        if(stage===1){g.expand(4000,512,4000000);floors.robot=4020*Q;floors.factory=512*Q;floors['solar-array']=exact(4000000);floors.radiator=exact(2000000);}
        g.support(stage===0?'person-true-believer':'person',blocks);stage++;
        c.act({kind:'retire'},true);
      }else if(id==='42'){
        repairSatellites();
        const type=ai<1000?'ai-satellite':'question-satellite';
        ship({[type]:10*Q});if(type==='ai-satellite')ai+=10;else deployed+=10;
        if((ai+deployed)%500===0)c.mark('Operating fleet expanded',`${ai} AI and ${deployed} Question satellites delivered; fixed 10^34 target unchanged.`);
      }else if(stage===0){
        deliverMarsCargo(c,seedInput);c.act({kind:'solution',location:'mars',item:'robot',quantity:Q});g.finish('mars');stage++;
        c.mark('Mars factory operating','Delivered the original seed and built a robot at Mars through its real local construction solution.');
      }else if(stage===1||stage===2){
        const cargo:Record<string,string>=stage===1?{steel:'25000','gas-vessel':'30'}:{'aluminum-metal':'10000',electronics:'10000',polymer:'5000'};
        deliverMarsCargo(c,{...seedInput,marsSeed:cargo});stage++;
      }else if(stage===3){
        stage++;
        c.mark('Refinery materials delivered','Two exact manifests delivered the full 50 t bill despite the 49.091 t whole-craft payload ceiling. Assembly waits for the power installation, avoiding calendar expiry before first use.');
      }else if(stage===4){
        const panelBatches=Number(Math.ceil(5e6/(200*.3/1.524**2)*1.1/1000)),target=panelBatches*exact(1000),present=w.inventories.mars['solar-array']??0;
        if(present<target){
          // Do not start the panels' service life while the rest of the site
          // is years away. Silicon uniquely measures these unassembled kits;
          // the separately delivered refinery bill contains none.
          if((available(w,'mars')['silicon-solid']??0)>=panelBatches*exact(300)){
            c.act({kind:'produce',location:'mars',recipe:'build-solar-array',count:panelBatches,buy:false,lanes:1});g.finish('mars');
            c.mark('Mars power installation assembled',`${panelBatches} tonnes of arrays assembled from accumulated component shipments; service life begins on completion, not on arrival of the first raw kit.`);
            continue;
          }
          // Transport stable raw parts, then build at Mars. Reusing Earth's
          // oldest panel cohort can otherwise expire in the transfer window.
          deliverMarsCargo(c,{...seedInput,marsSeed:{steel:'5100','aluminum-metal':'13080','silicon-solid':'5700',electronics:'3425',polymer:'3015',battery:'120','power-electronics':'60'}},2);
          for(let i=0;i<2;i++){
          // Renew the small construction seed throughout the accumulation
          // period; the other eighteen panel batches stay as stable parts.
          c.act({kind:'produce',location:'mars',recipe:'build-solar-array',count:1,buy:false});g.finish('mars');
          c.act({kind:'produce',location:'mars',recipe:'build-factory',count:1,buy:false});g.finish('mars');
          c.act({kind:'produce',location:'mars',recipe:'build-robot',count:1,buy:false});g.finish('mars');
          c.act({kind:'produce',location:'mars',recipe:'build-radiator',count:1,buy:false});g.finish('mars');
          }
        }else{
          deliverMarsCargo(c,{...seedInput,marsSeed:{'aluminum-metal':'22500',polymer:'2500',steel:'3000'}});
          c.act({kind:'produce',location:'mars',recipe:'build-radiator',count:25,buy:false,lanes:1});g.finish('mars');stage++;
        }
      }else if(stage===5){
        if((available(w,'mars').refinery??0)<Q){c.act({kind:'produce',location:'mars',recipe:'build-refinery',count:1,buy:false});g.finish('mars');}
        // The first shells arrived decades earlier. Manufacture replacements
        // from the final shipment instead of assuming they never age.
        if((available(w,'mars')['gas-vessel']??0)<30*Q){c.act({kind:'produce',location:'mars',recipe:'build-gas-vessel',count:30,buy:false,lanes:1});g.finish('mars');}
        c.act({kind:'produce',location:'mars',recipe:'refine-fayalite',count:1,buy:false});g.finish('mars');stage++;
        c.mark('Mars mineral processed','Actual local fayalite became iron, silicon, contained oxygen and slag. Refining power remained at its authored minimum; only construction was slowed.');
      }else{
        if(stage>=7){c.wait(min(YEAR,c.maximumSeconds-w.time));continue;}
        // Try the next complete local tree. The result identifies its physical
        // missing seed rather than pretending the imported factory self-replicates.
        c.act({kind:'solution',location:'mars',item:'robot',quantity:Q});g.finish('mars');
        c.act({kind:'certify',location:'mars',group:'person-true-believer',blocks:1});
      }
    }catch(e){if(e instanceof RunLimit)throw e;record(e);if(id==='planet-b'){c.act({kind:'commercial-enabled',enabled:true});if(stage===6)stage=7;}c.wait(min(90*DAY,c.maximumSeconds-w.time));}
    if(Object.keys(w.endings).includes(id))break;
  }
}catch(e){if(!(e instanceof RunLimit))record(e);}
if(w.time<c.maximumSeconds&&!Object.keys(w.endings).includes(id)){
  while(w.time<c.maximumSeconds){try{maintain();}catch(e){record(e);}c.wait(min(90*DAY,c.maximumSeconds-w.time));}
}
console.log(id,'finished clock; saving',c.trace.length,'commands before replay');
const result={objective:id,model:'shared local human capacity v1',days:Number(w.time)/86400,years:Number(w.time)/Number(YEAR),completed:id in w.endings,endings:w.endings,cashUsd:Number(w.cash??0),stage,localPopulations:Object.keys(w.humanSupport).map(location=>({location,population:residents(w,location)})),supportedResidents:Object.keys(w.humanSupport).reduce((n,loc)=>n+populationSize(residents(w,loc)),0)/Q,marsStock:w.inventories.mars,marsSupportMissing:id==='planet-b'?supportDeficits(w,'mars',1,'person-true-believer').missing:undefined,question:{deployed,aiDelivered:ai,operations:w.questionWork,target:10**34,working:satelliteModel.operatingLocations.reduce((n,l)=>n+(w.inventories[l]['question-satellite']??0),0)/Q},blockers,milestones:c.milestones,validation:c.verify(false),unassignedEarthMassKg:Number(ledgerMass(available(w,'earth')))};
const out=resolve('planning/mass-payoff/playthroughs/growth-century',id);mkdirSync(out,{recursive:true});writeFileSync(resolve(out,'result.json'),encode(result));writeFileSync(resolve(out,'commands.json'),encode(c.trace));writeFileSync(resolve(out,'save.json'),serialize(w));console.log(id,'saved',result.supportedResidents,result.question.operations,result.completed);

// Preserve the completed simulation even if a long verification is interrupted.
if(!process.argv.includes('--defer-replay')){
  replay(c.trace,result.validation.finalSha256);result.validation.replay='identical';
  writeFileSync(resolve(out,'result.json'),encode(result));console.log(id,'full replay identical');
}
