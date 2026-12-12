import { items, recipes, economy, spacecraftTankSpecs, constructionRobot, type Item, type Stock, type Recipe } from '../data/catalog';
import { Q, exact, type Ledger } from './exact';
import { recoveredElementForms } from '../data/forms';
export interface TankDesign { id: string; shellKg: number; volumeM3: number; capacity: Stock; note: string; rating?:{pressurePa:number;temperatureK:[number,number]} }
const gasDensity: Stock = { 'oxygen-gas': 13.1, 'nitrogen-gas': 11.5, 'hydrogen-gas': .82, 'helium-gas': 1.64, 'argon-gas': 16.4, co2: 18, 'ammonia-gas': 5 };
const cryoDensity: Stock = { methane: 420, 'liquid-oxygen': 1140, 'liquid-hydrogen': 71, 'liquid-nitrogen': 808 };
export const tanks: TankDesign[] = [
  ...spacecraftTankSpecs,
  { id: 'gas-vessel', shellKg: 100, volumeM3: 1, capacity: gasDensity, note: '1 MPa, nominal 293 K; CO₂/NH₃ derated. 100 kg steel shell; first-pass engineering.' },
  { id: 'cryo-vessel', shellKg: 1000, volumeM3: 100, capacity: Object.fromEntries(Object.entries(cryoDensity).map(([id,q])=>[id,q*100])), note: '100 m³ vacuum jacket, rated 20–120 K. Active cooling included in transfer plant; no unmodeled boil-off.' },
  { id: 'industrial-vessel', shellKg: 100000, volumeM3: 10000, capacity: {...Object.fromEntries(Object.entries(gasDensity).map(([id,q])=>[id,q*1000])),...Object.fromEntries(Object.entries(cryoDensity).map(([id,q])=>[id,q*10000]))}, note: '10,000 m³ low-pressure (0.1 MPa) supported reservoir; 100 t steel shell including liner/insulation. Gas fill is derated from the 1 MPa vessel; cryogenic density uses its separate temperature rating.' },
  { id: 'reservoir', shellKg: 5e10, volumeM3: 523598775, capacity: Object.fromEntries(Object.entries(gasDensity).map(([id,q])=>[id,q/10*523598775])), note: '1 km diameter, low-pressure 0.1 MPa reservoir; 50 Mt supported steel shell. Not a scaled high-pressure bottle.' },
];
for(const tank of tanks)tank.rating={pressurePa:tank.id==='gas-vessel'?1000000:100000,temperatureK:tank.id==='cryo-vessel'||spacecraftTankSpecs.some(t=>t.id===tank.id)?[20,120]:tank.id==='industrial-vessel'?[20,300]:[273,320]};
export const tankMap = Object.fromEntries(tanks.map(t=>[t.id,t]));
export function isFluid(id: string) { return id.endsWith('-gas') || id.endsWith('-vapor') || ['co2','methane','liquid-oxygen','liquid-hydrogen','liquid-nitrogen','air'].includes(id); }
function hardware(id: string, name: string, bom: Stock, days: number, host='factory', life=7300) {
  const kg = Object.entries(bom).reduce((s,[id,q])=>s+items[id].kgPerUnit*q,0), composition: Stock = {};
  for(const [id,q] of Object.entries(bom)) for(const [el,f] of Object.entries(items[id].composition)) composition[el]=(composition[el]??0)+q*items[id].kgPerUnit*f/kg;
  const item: Item = { ...items.factory, id, name, form:id, kgPerUnit:kg, composition, capabilities:{}, provides:[], lifetimeDays:life, endOfLife:{brokenItem:`broken-${id}`} };
  items[id]=item; items[`broken-${id}`]={...item,id:`broken-${id}`,name:`Broken ${name}`,provides:[],lifetimeDays:null,endOfLife:undefined};
  recipes.push({id:`build-${id}`,inputs:bom,elementInputs:{},outputs:{[id]:1},durationSeconds:days*86400,uses:[{kind:'use-item',item:host,quantity:1},{kind:'require-function',function:'construction',amount:kg/(days*86400),unit:'kg/s'},{kind:'require-function',function:'electric-power',amount:kg*7200000/(days*86400),unit:'W'},{kind:'require-function',function:'heat-rejection',amount:kg*7200000/(days*86400),unit:'W'}],emits:[],environment:'any',evidence:item.evidence});
  // Reassemble with like-for-like replacement; old parts remain a composed residue.
  items[`${id}-maintenance-residue`]={...items.steel,id:`${id}-maintenance-residue`,name:`${name} maintenance residue`,composition};
  const residue=`${id}-residue`;
  items[residue]={...items.steel,id:residue,name:`${name} recovery residue`,composition};
  const recovered=Object.fromEntries(Object.entries(composition).map(([el,f])=>[recoveredElementForms[el],kg*f*.9]));
  for(const source of [id,`broken-${id}`])recipes.push({id:source===id?`recycle-${id}`:`recover-${source}`,inputs:{[source]:1},elementInputs:{},outputs:{...recovered,[residue]:kg*.1},uses:[{kind:'use-item',item:'refinery',quantity:1},{kind:'require-function',function:'electric-power',amount:5e6,unit:'W'},{kind:'require-function',function:'heat-rejection',amount:5e6,unit:'W'}],durationSeconds:kg*8.64,emits:[],environment:'any',evidence:item.evidence});
  for(const waste of [residue,`${id}-maintenance-residue`])recipes.push({id:`plasma-arc-${waste}`,inputs:{[waste]:1000},elementInputs:{},outputs:Object.fromEntries(Object.entries(composition).map(([el,f])=>[recoveredElementForms[el],f*1000])),uses:[{kind:'use-item',item:'plasma-arc-plant',quantity:1},{kind:'require-function',function:'electric-power',amount:2e6,unit:'W'},{kind:'require-function',function:'heat-rejection',amount:2e6,unit:'W'}],durationSeconds:86400,emits:[],environment:'any',evidence:item.evidence});
  const inputs=Object.fromEntries(Object.entries(bom).map(([id,q])=>[id,q*.01]));
  recipes.push({id:`repair-${id}`,inputs:{[`broken-${id}`]:1,...inputs},elementInputs:{},outputs:{[id]:1,[`${id}-maintenance-residue`]:kg*.01},uses:[{kind:'use-item',item:'repair-unit',quantity:1},{kind:'require-function',function:'construction',amount:kg*.01/86400,unit:'kg/s'}],durationSeconds:86400,emits:[],environment:'any',evidence:item.evidence});
}
for(const t of tanks) if(!items[t.id])hardware(t.id, t.id.replace(/-/g,' '), {steel:t.shellKg}, Math.max(1,t.shellKg/1000));
// A megastructure is a parallel civil project, not 137,000 years on one factory.
const reservoirBuild=recipes.find(r=>r.id==='build-reservoir')!;
reservoirBuild.durationSeconds=1000*86400;
reservoirBuild.uses=[{kind:'use-item',item:'factory',quantity:50000},{kind:'require-function',function:'construction',amount:5e10/reservoirBuild.durationSeconds,unit:'kg/s'},{kind:'require-function',function:'electric-power',amount:5e10*7200000/reservoirBuild.durationSeconds,unit:'W'},{kind:'require-function',function:'heat-rejection',amount:5e10*7200000/reservoirBuild.durationSeconds,unit:'W'}];
// Provisional one-person transport cabin: fixed integrated power/thermal hardware.
// Accommodation is qualified for transit only; not a ground habitat service.
hardware('passenger-cabin','Awake passenger cabin',{steel:500,'aluminum-metal':500,polymer:200,electronics:100,'solar-array':100,battery:100,radiator:100},16,'factory',0);
items['passenger-cabin'].endOfLife=undefined;items['passenger-cabin'].lifetimeDays=null;
hardware('refurbishment-bay','Whole-craft refurbishment bay',{steel:80000,'aluminum-metal':10000,electronics:10000},100);
hardware('ai-satellite','Commercial AI satellite',{'ai-compute':1000,'solar-array':5000,radiator:2000,'aluminum-metal':2000},10,'factory',1825);
// GPU capacity is generic tokens/second, not a catalog of AI models.
hardware('gpu-cluster','GPU cluster',{'ai-compute':1000,'aluminum-metal':200,electronics:20},10);
items['gpu-cluster'].provides=[{function:'intelligence',amount:1e6,unit:'tokens/s',scaling:'constant'}];
hardware('power-transmitter','Orbital power transmitter',{electronics:2000,'native-copper':2000,'aluminum-metal':6000},30);
hardware('power-receiver','Power receiver',{electronics:1000,'native-copper':2000,steel:17000},30);
hardware('question-satellite','Question computer satellite',{'scientific-compute':1000,'solar-array':5000,radiator:2000,'aluminum-metal':2000},10,'factory',3650);
// Transit berths contain conserved people plus whole chambers and integrated power.
// Hibernation is an explicit fictional scenario technology; no food/air is credited.
export const transitGroups:Record<string,string>={'transit-person':'person','transit-true-believer':'person-true-believer','transit-redneck':'person-redneck'};
export const transitBom:Stock={'hibernation-chamber':1,'solar-array':25,radiator:2};
for(const [id,person] of Object.entries(transitGroups)) {
  const bom={...transitBom,[person]:1},kg=Object.entries(bom).reduce((n,[i,q])=>n+items[i].kgPerUnit*q,0),composition:Stock={};
  for(const [i,q] of Object.entries(bom))for(const [el,f] of Object.entries(items[i].composition))composition[el]=(composition[el]??0)+items[i].kgPerUnit*q*f/kg;
  items[id]={...items[person],id,name:`Supported transit berth · ${items[person].name}`,kgPerUnit:kg,composition,supportRecipe:undefined};
}
items['tested-steel-residue']={...items.steel,id:'tested-steel-residue',name:'Tested steel coupons'};
items.starbarge.name='Starhauler';
items['sol-invictus'].name='Sol Invictus · solar-electric tug';
items['worn-starbarge']={...items.starbarge,id:'worn-starbarge',name:'Starhauler · needs refurbishment',provides:[]};
items['starbarge-refurbishment-residue']={...items.steel,id:'starbarge-refurbishment-residue',name:'Starhauler refurbishment residue',composition:items.starbarge.composition};
// Provisional MVP operating receipts per deployed unit, not company valuations.
// Scale through paid physical expansion; market saturation is not modeled.
export const satelliteModel = { operatingLocations:['heliocentric-compute','leo','industrial-orbit','heo','llo','earth-moon-l1','earth-moon-l4','earth-moon-l5'], powerW:201000, heatW:201000, questionOpsPerSecond:1_000_000_000_000_000, aiUsdPerDay:500_000, internetUsdPerDay:2_000 };
/** Authored MVP exchange rate preserves existing satellite receipts at full export. */
export const intelligenceModel={tokensPerKgGpuSecond:1000,usdPerToken:satelliteModel.aiUsdPerDay/(86400*1e6)};
items['ai-satellite'].provides=[{function:'intelligence',amount:1e6,unit:'tokens/s',scaling:'constant'}];
items['ai-satellite'].operatingLocations=[...satelliteModel.operatingLocations];
for(const id of ['person','person-true-believer','person-redneck'])items[id].provides=[...items[id].provides,{function:'intelligence',amount:1,unit:'tokens/s',scaling:'constant'}];
export const runtimeOffers: Record<string,{price:number;yearly:number}> = Object.fromEntries(economy.offers.map(o=>[o.item,{price:exact(o.usdPerUnit),yearly:exact(o.unitsPerYear)}]));
for(const [id,usd,annual] of [['passenger-cabin',2e6,1e6],['liquid-water',.05,1e12],['water',.05,1e12],['co2',.1,1e11],['cinderburn-lox-tank',30000,1e6],['liquid-oxygen',.15,1e11],['liquid-hydrogen',6,1e9],['liquid-nitrogen',.2,1e11],['gas-vessel',1000,1e8],['cryo-vessel',100000,1e5],['industrial-vessel',1e7,1e4],['refurbishment-bay',20e6,1000],['frostfire',80e6,1000],['launch-pad',200e6,100],['question-satellite',10e6,1e5],['ai-satellite',8e6,1e5]] as const) runtimeOffers[id]={price:exact(usd),yearly:exact(annual)};
export function tankKey(design: string, material='', fill=0) { return fill===0 ? design : `tank|${design}|${material}|${fill}`; }
export function tankInfo(key: string) {
  if(tankMap[key])return {design:tankMap[key],material:'',fill:0};
  // Ordinary inventory keys cannot contain fluid; avoid allocating split arrays.
  if(key!=='tank'&&!key.startsWith('tank|'))return null;
  const [prefix,design,material,fill,instance,...extra]=key.split('|');
  if(prefix!=='tank')return null;
  if(extra.length||instance!==undefined&&!/^r\d+$/.test(instance)||!tankMap[design]||!items[material]||!/^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/.test(fill??''))throw new Error('Invalid tank variant');
  const mass=Number(fill);
  if(mass<=0||mass>exact(tankMap[design].capacity[material]??0))throw new Error('Tank capacity exceeded');
  return {design:tankMap[design],material,fill:mass};
}
export const robotCapacityJ=constructionRobot.batteryKg*540000*constructionRobot.usableFraction;
export const isRobot=(id:string)=>id==='robot'||id==='uncharged-robot'||id.startsWith('robot-charge|');
export function robotCharge(id:string):number {if(id==='robot')return robotCapacityJ;if(id==='uncharged-robot')return 0;const q=Number(id.slice(13));if(!id.startsWith('robot-charge|')||!Number.isFinite(q)||q<=0||q>=robotCapacityJ)throw new Error('Invalid robot charge variant');return q;}
export const robotKey=(joules:number)=>joules<=0?'uncharged-robot':joules>=robotCapacityJ?'robot':`robot-charge|${joules}`;
export function baseId(key: string) { if(isRobot(key))return 'robot'; if(key.startsWith('tank|'))return key.split('|')[1]; if(key.startsWith('nasa|'))return 'exploration-probe'; if(key.startsWith('customer|')||key==='delivered-commercial')return 'commercial-satellite';return key; }
/** Derived immutable item definitions. A fill is part of the type, never mutable
 * state on an individual tank. Keys carry their complete definition for saves. */
export const dynamicItemTypes=new Map<string,Item>();
export function definition(key:string):Item {
  const base=items[baseId(key)];if(!base)throw new Error(`Unknown item ${key}`);
  if(isRobot(key)&&key!=='robot'){const energy=robotCharge(key),cached=dynamicItemTypes.get(key);if(cached)return cached;const item:Item={...base,id:key,form:key,name:energy?`Robot · ${(energy/robotCapacityJ*100).toFixed(2)}% charge`:'Uncharged robot'};Object.freeze(item);dynamicItemTypes.set(key,item);return item;}
  const tank=tankInfo(key);if(!tank?.fill)return base;
  const cached=dynamicItemTypes.get(key);if(cached)return cached;
  const shell=exact(tank.design.shellKg),total=shell+tank.fill,composition:Stock={};
  for(const [el,f] of Object.entries(base.composition))composition[el]=Number(shell)/Number(total)*f;
  for(const [el,f] of Object.entries(items[tank.material].composition))composition[el]=(composition[el]??0)+Number(tank.fill)/Number(total)*f;
  const remainder=tank.fill<exact(tank.design.capacity[tank.material]);
  const item:Item={...base,id:key,form:key,name:`${remainder?'Remainder':'Full'} ${tank.material.replace(/-/g,' ')} tank · ${tank.design.id.replace(/-/g,' ')}${remainder?` · ${(Number(tank.fill)/Number(exact(tank.design.capacity[tank.material]))*100).toFixed(2)}%`:''}`,discrete:true,kgPerUnit:Number(total),composition,provides:[],endOfLife:undefined,lifetimeDays:null};
  Object.freeze(item.composition);Object.freeze(item);dynamicItemTypes.set(key,item);return item;
}
export function remainderKey(_stock:Ledger,design:string,material:string,fill:number):string {return tankKey(design,material,fill);}
/** Drop unused definitions, retaining references in cargo, orders and WIP too.
 * An old save needs no registry migration: the immutable key reconstructs it. */
export function pruneItemTypes(value:unknown):void {
  const references=new Set<string>();
  const visit=(v:unknown)=>{if(typeof v==='string'&&(v.startsWith('tank|')||v.startsWith('robot-charge|')||v==='uncharged-robot'))references.add(v);else if(v&&typeof v==='object')for(const [key,child] of Object.entries(v)){if((key.startsWith('tank|')||key.startsWith('robot-charge|')||key==='uncharged-robot')&&child!==0)references.add(key);visit(child);}};
  visit(value);for(const key of dynamicItemTypes.keys())if(!references.has(key))dynamicItemTypes.delete(key);
}
export function unitMass(key:string):number {const tank=tankInfo(key);return tank?exact(tank.design.shellKg)+tank.fill:exact(definition(key).kgPerUnit);}
export const massOf=(key:string,q:number)=>unitMass(key)*q/Q;
export function itemName(key:string) {const t=tankInfo(key);return t? t.fill?`${definition(key).name} · ${Number(t.fill)} kg contents`:`${t.design.id.replace(/-/g,' ')} · empty`:key.startsWith('nasa|')?`${key.slice(5).replace('nasa-','').replace(/-/g,' ')} package`:key.startsWith('customer|')?'Customer satellite (unpaid)':key==='delivered-commercial'?'Customer satellite (delivered)':definition(key).name;}
export function runtimeRecipe(id:string): Recipe {const r=recipes.find(r=>r.id===id);if(!r)throw new Error('Unknown process');return r;}
