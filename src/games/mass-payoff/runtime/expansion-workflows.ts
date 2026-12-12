/** Shareable ordinary Target/Route configurations; no stock grants or scripted jobs. */
import {setSupply} from './supply';
import {configureLunarWorkflow} from './lunar-workflow';
import {makeTarget} from './targets';
import {setRouteTarget} from './route-targets';
import {newSchedule} from './transport';
import {DAY,type World} from './state';
import type {Ledger} from './exact';
function route(w:World,name:string,origin:string,destination:string,craft:string,composition:Ledger,kind:'Grow'|'Maintain'='Maintain'){
 const id=newSchedule(w,{origin,destination,craft,mode:['cargo-canister','cinderburn'].includes(craft)?'MassDriver':undefined,launcher:['cargo-canister','cinderburn'].includes(craft)?'lunar-sling':undefined,returnToOrigin:false,buyInputs:origin==='earth',cargo:{}},[],'interval');
 const s=w.schedules.find(s=>s.id===id)!;Object.assign(s,{name,interval:DAY,fleetLimit:10000,minimumPayloadKg:craft==='cargo-canister'?100:1000});setRouteTarget(w,id,makeTarget(w,name,composition,kind==='Grow'?{kind:'Grow'}:{kind:'Maintain',scale:1}));return s;
}
export function configureExpansionWorkflow(w:World,goal:'islands'|'heliocentric-42'|'mercury'){
 if(!w.locationPlans?.['moon-equator'])configureLunarWorkflow(w);
 const moon=w.locationPlans!['moon-equator'],industry=moon.targets.find(t=>t.mode.kind==='Grow')!;
 Object.assign(industry.composition,{'chip-fab':.2,'cargo-canister':30,'online-lunar-sling':.02,'lunar-sling':.02,'mass-driver':.01,electronics:100000,'native-copper':20000,graphite:20000,'red-phosphorus':100,'sling-tether':30000});
 // Stock the common depot with finished imports, not unshipppable factories.
 const upstream=w.schedules.find(s=>s.name==='Lunar · staged seed and consumables')!.target!;
 Object.assign(upstream.composition,{electronics:1000000,'native-copper':300000,'red-phosphorus':10000,graphite:300000,'aluminum-metal':600000,'scientific-compute':100000,'sol-invictus-electric-drive':4,'lunar-ion-oxygen-tank':4,'sol-invictus-airframe':4});
 setSupply(w,{kind:'fill',location:'earth',design:'cinderburn-lox-tank',material:'liquid-oxygen',target:8e7,batchKg:902400,lanes:320,buy:true});
 w.locationPlans!.earth.targets.unshift(makeTarget(w,'Expansion · imported precision seed',{'sol-invictus-electric-drive':4,'lunar-ion-oxygen-tank':4,'sol-invictus-airframe':4,'scientific-compute':100000},{kind:'Once',scale:1}));
 route(w,'Expansion · precision imports','leo','llo','starbarge',{electronics:1000000,'native-copper':300000,graphite:300000,'red-phosphorus':10000,'scientific-compute':100000,'sol-invictus-electric-drive':4,'lunar-ion-oxygen-tank':4,'sol-invictus-airframe':4,'liquid-oxygen':1000000,steel:800000,'power-electronics':30000,'repair-unit':2,'cinderburn-lox-tank':500,polymer:100000});
 Object.assign(upstream.composition,{steel:800000,'power-electronics':30000,'repair-unit':2,'cinderburn-lox-tank':500});
 setSupply(w,{kind:'fill',location:'llo',design:'cinderburn-lox-tank',material:'liquid-oxygen',target:1e6,batchKg:720,lanes:2,buy:false});
 const orbit=w.locationPlans!.llo;
 orbit.targets.push(makeTarget(w,'Orbital industry', {robot:100,factory:8,refinery:4,'robot-repair-factory':1,'repair-bot':8,'online-repair-bot':8,'online-lunar-solar-array':2e6,'online-lunar-radiator':400000,'lunar-solar-array':300000,'lunar-radiator':60000,steel:200000,'aluminum-metal':100000,electronics:50000,polymer:20000,battery:12000,'power-electronics':6000,'precision-parts':100,'gas-vessel':500,'cryo-vessel':20},{kind:'Grow'}));
 orbit.targets.unshift(makeTarget(w,'Orbital capture station',{'online-orbital-catcher':1,'orbital-catcher':1,'online-lunar-solar-array':1e6,'online-lunar-radiator':200000},{kind:'Maintain',scale:1}));
 // Cinderburn deliveries bootstrap the catcher before switching any output to it.
 const bulk={anorthite:50,steel:20,'aluminum-metal':10,silica:10,'lunar-solar-array':6,'lunar-radiator':3,'liquid-oxygen':1};
 const capture=route(w,'Lunar · caught bulk','moon-equator','llo','cargo-canister',bulk,'Grow');
 capture.target!.condition=undefined;
 // Keep conventional stage exports active while the orbital catcher is built.
 route(w,'Lunar · catcher seed materials','moon-equator','llo','cinderburn',{steel:600000,'aluminum-metal':200000,'lunar-radiator':200000},'Maintain').plan.mode='MassDriver';
 const seed=w.schedules[w.schedules.length-1];seed.plan.launcher='lunar-sling';
 if(goal==='islands'){
  const ready=makeTarget(w,'Orbital industry ready',{}, {kind:'Gate',scale:1},{kind:'Inventory',location:'llo',amounts:{robot:100000000}});orbit.targets.push(ready);
  const hull=makeTarget(w,'Two Island Three hulls',{'island-three-hull':2},{kind:'Once',scale:1});
  hull.workflow={dependsOn:[ready.id]};
  const habitat=makeTarget(w,'Convergent habitation',{'online-island-three':2},{kind:'Once',scale:1});habitat.workflow={dependsOn:[hull.id]};
  orbit.targets.push(hull,habitat);
  route(w,'Island atmosphere','leo','llo','starbarge',{'nitrogen-gas':1.8e12,'oxygen-gas':6e11},'Maintain');
  return {goal,hull:hull.id,habitat:habitat.id};
 }
 orbit.targets.push(makeTarget(w,'Lunar solar electric fleet',{'lunar-ion-tug':4,'lunar-ion-oxygen-tank':4,'sol-invictus-electric-drive':4,'sol-invictus-airframe':4},{kind:'Maintain',scale:1}));
 if(goal==='heliocentric-42'){
  orbit.targets.push(makeTarget(w,'Convergent Instrumentality · scientific production',{'question-satellite':100,'scientific-compute':100000,'solar-array':500000,radiator:200000},{kind:'Grow'}));
  route(w,'Convergent Instrumentality · heliocentric deployment','llo','heliocentric-compute','lunar-ion-tug',{'question-satellite':1},'Grow');
 }else{
  const seed:Ledger={robot:20,'solar-array':50000,radiator:30000,'repair-bot':2,electronics:30000,steel:100000,'aluminum-metal':50000,'native-copper':5000,polymer:10000,'gas-vessel':100,frostfire:1,'liquid-oxygen':100000,'liquid-hydrogen':20000};
  upstream.composition.frostfire=1;upstream.composition['liquid-hydrogen']=40000;
  setSupply(w,{kind:'purchase',item:'frostfire',target:2,cashFloor:1e9});
  setSupply(w,{kind:'purchase',item:'liquid-hydrogen',target:100000,cashFloor:1e9});
  setSupply(w,{kind:'fill',location:'earth',design:'cryo-vessel',material:'liquid-hydrogen',target:100000,batchKg:720,lanes:2,buy:true});
  const precision=w.schedules.find(s=>s.name==='Expansion · precision imports')!.target!;Object.assign(precision.composition,{frostfire:1,'liquid-hydrogen':40000});

  route(w,'Mercury · orbital seed','llo','mercury-orbit','lunar-ion-tug',seed);
  route(w,'Mercury · surface seed','mercury-orbit','mercury','frostfire',Object.fromEntries(Object.entries(seed).filter(([id])=>id!=='frostfire')));
  // Explicit future surface industry; no instantaneous ion landing or free ascent.
  w.locationPlans!.mercury={executor:{...moon.executor,imports:false},targets:[makeTarget(w,'Mercury surface industry',{robot:20,refinery:2,'online-solar-array':50000,'online-radiator':50000,'online-repair-bot':2,'aluminum-metal':10000,'silicon-solid':10000,steel:20000,'gas-vessel':200},{kind:'Grow'})]};
 }
 return {goal};
}
