/** Authored lunar export experiment, entirely ordinary Targets, Routes and paid supplies. */
import {constructionPrefills} from '../data/construction-prefills';
import {items,spacecraftBills} from '../data/catalog';
import {configureEarthShipping} from './growing-freight';
import {configureLocationIndustry,createReduce,makeTarget} from './targets';
import {newSchedule} from './transport';
import {setRouteTarget} from './route-targets';
import {setSupply} from './supply';
import {setPowerLink} from './service-links';
import {setProductionCadence} from './automation';
import {runtimeOffers} from './content';
import {DAY,type World,type JourneyPlan} from './state';
import type {Ledger} from './exact';
export const lunarIndustry:Ledger={robot:100,factory:8,refinery:6,'vacuum-pv-fabricator':4,'robot-repair-factory':1,
 'online-lunar-solar-array':1600000,'online-lunar-radiator':260000,'online-repair-bot':8,'repair-bot':8,
 'lunar-solar-array':200000,'lunar-radiator':30000,'aluminum-metal':60000,'silicon-solid':30000,silica:160000,
 alumina:100000,'anorthite-residue':100000,steel:60000,'make-steel-unit':1,graphite:10000,
 electronics:30000,polymer:20000,'native-copper':3000,'red-phosphorus':100,
 battery:12000,'power-electronics':6000,'precision-parts':100,'gas-vessel':200,'cryo-vessel':20,
 'oxygen-gas':1000,'liquid-oxygen':10000,'liquefy-oxygen-unit':1,
 'online-lunar-sling':.02,'lunar-sling':.02,'sling-tether':3000,cinderburn:10,
 ...Object.fromEntries(Object.entries(spacecraftBills.cinderburn).map(([id,q])=>[id,q*10]))};
constructionPrefills['lunar-industry']={name:'Lunar glassworks',rows:Object.entries(lunarIndustry).map(([item,perScale])=>({item,perScale,minimum:['refinery','factory','vacuum-pv-fabricator','robot-repair-factory','online-repair-bot'].includes(item)?1:undefined}))};
export function configureLunarWorkflow(w:World){
 if(w.locationPlans?.['moon-equator'])throw new Error('Lunar industry already configured');
 setProductionCadence(w,DAY);configureEarthShipping(w);configureLocationIndustry(w,'moon-equator','lunar-industry');
 w.locationPlans!['moon-equator'].executor.imports=false;
 w.locationPlans!['moon-equator'].targets.unshift(makeTarget(w,'Lunar · seed commissioning',{'online-solar-array':400000,'online-radiator':150000},{kind:'Maintain',scale:1}));
 createReduce(w,'moon-equator','Lunar equipment recovery',Object.fromEntries(Object.keys(items).filter(id=>id.startsWith('broken-')).map(id=>[id,0])));
 w.gasPolicies??={};w.gasPolicies['moon-equator']={'oxygen-gas':10000,'hydrogen-gas':1000};
 const seed:Ledger={robot:100,factory:2,refinery:2,'vacuum-pv-fabricator':1,'robot-repair-factory':1,'repair-bot':4,
  'solar-array':400000,radiator:150000,steel:200000,electronics:150000,polymer:100000,'native-copper':20000,
  graphite:50000,'red-phosphorus':1000,battery:12000,'power-electronics':6000,'precision-parts':1000,
  'aluminum-metal':50000,'gas-vessel':1000,'cryo-vessel':100};
 const inputs:Ledger={electronics:150000,polymer:100000,graphite:50000,'native-copper':20000,'red-phosphorus':1000};
 const route=(name:string,origin:string,destination:string,composition:Ledger,mode:'Maintain'|'Grow',priority:number,extra:Partial<JourneyPlan>={})=>{
  const id=newSchedule(w,{origin,destination,craft:'starbarge',returnToOrigin:origin==='earth',buyInputs:origin==='earth',cargo:{},...extra},[],'interval');
  const s=w.schedules.find(s=>s.id===id)!;Object.assign(s,{name,priority,minimumPayloadKg:composition.starbarge?0:1000,interval:DAY,fleetLimit:64,buyCargo:origin==='earth'});
  setRouteTarget(w,id,makeTarget(w,name,composition,mode==='Grow'?{kind:'Grow'}:{kind:'Maintain',scale:1}));return s;
 };
 route('Lunar · LEO ships','earth','leo',{starbarge:24},'Maintain',105,{returnToOrigin:false}).allowEmpty=true;
 const upstream:Ledger={...seed,'liquid-oxygen':20000000,methane:6000000};
 route('Lunar · staged seed and consumables','earth','leo',upstream,'Maintain',100).minimumPayloadKg=50000;
 route('Lunar · seed','leo','moon-equator',seed,'Maintain',95).minimumPayloadKg=10000;
 route('Lunar · critical feed','leo','moon-equator',inputs,'Grow',80).minimumPayloadKg=50000;
 // Repair and raw-material purchases remain explicit, paid and finite-rate.
 setSupply(w,{kind:'purchase',item:'starbarge',target:32,cashFloor:1e9});
 setSupply(w,{kind:'purchase',item:'launch-pad',target:8,cashFloor:1e9});
 setSupply(w,{kind:'purchase',item:'robot',target:1000,cashFloor:1e9});
 setSupply(w,{kind:'purchase',item:'refurbishment-bay',target:12,cashFloor:1e9});
 setSupply(w,{kind:'purchase',item:'repair-unit',target:32,cashFloor:1e9});
 const hardware=Object.fromEntries(Object.entries(seed).filter(([id])=>!runtimeOffers[id]));
 w.locationPlans!.earth.targets.unshift(makeTarget(w,'Lunar · seed hardware',hardware,{kind:'Once',scale:1}));
 const income=route('Lunar · finance','earth','leo',{'ai-satellite':100},'Maintain',110);income.fleetLimit=8;
 const orbital:Ledger={robot:10,factory:1,'solar-array':10000,radiator:20000,'power-transmitter':1,'repair-bot':1,steel:10000,'native-copper':1000,electronics:80000,'aluminum-metal':300000,polymer:5000};
 route('Lunar · orbital power kit','leo','llo',orbital,'Maintain',70);
 // The same upstream manifest includes the orbital kit; no direct Earth→LLO shortcut.
 Object.assign(w.schedules.find(s=>s.name==='Lunar · staged seed and consumables')!.target!.composition,Object.fromEntries(Object.entries(orbital).map(([id,q])=>[id,Math.max(q,upstream[id]??0)])));
 Object.assign(hardware,{'power-transmitter':1,'power-receiver':1});
 w.locationPlans!.earth.targets[0].composition={...hardware};
 w.schedules.find(s=>s.name==='Lunar · staged seed and consumables')!.target!.composition['power-receiver']=1;
 w.schedules.find(s=>s.name==='Lunar · seed')!.target!.composition['power-receiver']=1;
 configureLocationIndustry(w,'llo','lunar-industry');w.locationPlans!.llo.targets=[makeTarget(w,'LLO · solar receiving station',{'online-solar-array':10000,'online-lunar-solar-array':10000000,'online-radiator':20000,'online-power-transmitter':1,'online-repair-bot':1},{kind:'Maintain',scale:1})];
 w.locationPlans!['moon-equator'].targets.unshift(makeTarget(w,'Lunar · power receiver',{'online-power-receiver':1},{kind:'Maintain',scale:1}));
 setPowerLink(w,'llo','moon-equator',10e6);
 const sling=route('Lunar · sling solar exports','moon-equator','llo',{'lunar-solar-array':1},'Grow',10,{mode:'MassDriver',launcher:'lunar-sling',craft:'cinderburn',returnToOrigin:false});
 sling.minimumPayloadKg=1000;sling.interval=7200;
 return {industry:w.locationPlans!['moon-equator'].targets.find(t=>t.mode.kind==='Grow')!.id,sling:sling.id};
}
