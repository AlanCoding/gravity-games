import {stationaryIndustry} from './stationary';
import { earthBaseline } from './earth-baseline';
import { initialContractStock } from './contracts';
import { atmospheres } from './atmospheres';
import { type FunctionProvider, type RecipeUse, type WearRule } from './requirements';
import { defaultElementForms, vaporElementForms, recoveredElementForms, materialId, physicalStock } from './forms';
import { minerals } from './minerals';
import { bodies } from './bodies';
/** First-pass engineering scenario, not a flight-design database. See planning/mass-payoff/database.md. */
export type Evidence = { status: 'assumption' | 'derived' | 'source-model'; source: string; uncertaintyFactor: number };
const estimate: Evidence = { status: 'assumption', source: 'design-v0.1', uncertaintyFactor: 3 };
export type Stock = Record<string, number>;
export interface Item {
  maintainedMassKg?:number; minimumGravityMps2?:number; maximumGravityMps2?:number; online?:boolean; onlineId?:string; offlineId?:string; componentBill?:Stock; baselineServices?:Record<string,number>; defaultProcesses?:string[];
  id: string; name: string; form: string; kind: 'material-form' | 'compound' | 'mixture' | 'equipment' | 'material' | 'living' | 'special';
  discrete: boolean; kgPerUnit: number; composition: Stock; maxAccelerationMps2: number;
  /** Restricts operation as equipment, never storage, transport or consumption as an ingredient. */
  operatingEnvironment?: 'any' | 'vacuum';
  operatingLocations?:string[];
  endOfLife?:{brokenItem:string};
  specialRule?:'earth-economy'|'commercial-payload';
  supportRecipe?:string; populationGroup?:'ordinary'|'true-believer'|'redneck'; capabilities: Stock; provides:FunctionProvider[]; wear?:WearRule; lifetimeDays: number | null; evidence: Evidence;
}
export interface Recipe {
  minimumGravityMps2?:number; maximumGravityMps2?:number; actorItem?:string;
  sourceAtmosphere?:boolean;
  id: string; inputs: Stock; elementInputs: Stock; outputs: Stock; uses:RecipeUse[];
  durationSeconds: number; occupantItem?:string; subjectItem?:string; emits:import('./requirements').FunctionQuantity[];
  /** Continuous throughput uses durationSeconds; optional residence delay is
   * independent. Whole-Item assembly still uses its complete construction time. */
  processingDelaySeconds?:number;
  environment: 'any' | 'vacuum'; evidence: Evidence;
}
export const items: Record<string, Item> = {};
export const recipes: Recipe[] = [];
const add = (id: string, composition: Stock, kind: Item['kind'] = 'material', kgPerUnit = 1, discrete = false, capabilities: Stock = {}, lifetimeDays: number | null = null): Item => {
  const provides:FunctionProvider[]=[];
  if(capabilities.peakPowerWAt1Au)provides.push({function:'electric-power',amount:capabilities.peakPowerWAt1Au,unit:'W',scaling:'solar'});
  if(capabilities.heatRejectionW)provides.push({function:'heat-rejection',amount:capabilities.heatRejectionW,unit:'W',scaling:'constant'});
  if(capabilities.assemblyKgPerDay)provides.push({function:'construction',amount:capabilities.assemblyKgPerDay/86400,unit:'kg/s',scaling:'constant'});
  if(capabilities.serviceWork)provides.push({function:'service-work',amount:capabilities.serviceWork,unit:'worker-equivalent',scaling:'constant'});
  return items[materialId(id)] = { id:materialId(id), name:materialId(id).replace(/-/g,' '), form:materialId(id), kind, composition, kgPerUnit, discrete, capabilities, provides, lifetimeDays, maxAccelerationMps2: discrete ? 100 : 10000, evidence: estimate };
};
for (const id of ['Ar','H','He','Na','C','N','O','Si','Al','Fe','Mg','Ca','Ti','Ni','Cu','P','S']) add(id, { [id]: 1 }, 'material-form');
for (const mineral of minerals) {
  const item=add(mineral.id, mineral.composition, Object.keys(mineral.composition).length===1?'material-form':'compound');
  item.name=mineral.name;
}
add('diamond',{C:1},'material-form');
add('amorphous-carbon',{C:1},'material-form');
add('aluminum-slag',{Al:1},'material-form'); // Simplified pure recovered form; distinct from mixed mineral slag.
add('liquid-oxygen',{O:1},'material-form');
add('liquid-hydrogen',{H:1},'material-form');
add('liquid-nitrogen',{N:1},'material-form');
add('sodium-vapor',{Na:1},'material-form');
add('magnesium-vapor',{Mg:1},'material-form');
for(const [element,id] of Object.entries(vaporElementForms))if(!items[id])add(id,{[element]:1},'material-form');
add('ammonia-gas',{N:14/17,H:3/17},'compound');
add('methane', { C: 0.75, H: 0.25 }, 'compound');
const blend = (parts: Stock): Stock => {
  const out: Stock = {}; const total = Object.values(parts).reduce((a,b) => a+b, 0);
  for (const [id, mass] of Object.entries(physicalStock(parts))) for (const [el, fraction] of Object.entries(items[id].composition)) out[el] = (out[el] ?? 0) + mass / total * fraction;
  return out;
};
add('air', { N: 0.755, O: 0.245 }, 'mixture'); // Deliberately omits argon in v0.1.
add('steel', { Fe: 0.98, C: 0.02 });
add('electronics', { Si: 0.4, Al: 0.2499, Cu: 0.2, C: 0.15, P: 0.0001 });
add('polymer', { C: 0.85, H: 0.15 });
const recipe = (id: string, inputs: Stock, outputs: Stock, equipment: string | null, seconds: number, watts: number, environment: Recipe['environment'] = 'any'):Recipe => {
  const elementInputs=Object.fromEntries(Object.entries(inputs).filter(([key])=>key in defaultElementForms));
  const exactInputs=Object.fromEntries(Object.entries(inputs).filter(([key])=>!(key in defaultElementForms)));
  const uses:RecipeUse[]=[];
  if(equipment)uses.push({kind:'use-item',item:equipment,quantity:1});
  if(watts>0)uses.push({kind:'require-function',function:'electric-power',amount:watts,unit:'W'},
    {kind:'require-function',function:'heat-rejection',amount:watts,unit:'W'});
  const result:Recipe={id,inputs:exactInputs,elementInputs,outputs:physicalStock(outputs),uses,durationSeconds:seconds,emits:[],environment,evidence:estimate};
  recipes.push(result);return result;
};
const equipment = (id: string, bom: Stock, discrete: boolean, capabilities: Stock, days: number, builder = 'factory', duration = 86400) => {
  if(stationaryIndustry(id)){
    const originalMass=Object.entries(physicalStock(bom)).reduce((n,[key,q])=>n+items[key].kgPerUnit*q,0);
    bom={...bom,steel:(bom.steel??0)+originalMass*.02,Cu:(bom.Cu??0)+originalMass*.005,electronics:(bom.electronics??0)+originalMass*.005};
    days=0;
  }
  const requirements=bom;
  bom=physicalStock(bom);
  const mass = Object.entries(bom).reduce((sum, [key,q]) => sum + items[key].kgPerUnit*q, 0);
  const parts = Object.fromEntries(Object.entries(bom).map(([key,q]) => [key,q*items[key].kgPerUnit]));
  add(id, blend(parts), 'equipment', discrete ? mass : 1, discrete, capabilities, days||null);
  // Mass-valued equipment uses a tonne-scale batch, consistent with the factory's
  // provisional 1,000 kg/day rating; one kg must not occupy a whole plant-day.
  const batchScale=discrete?1:1000/mass,batchMass=mass*batchScale;
  const batchInputs=Object.fromEntries(Object.entries(requirements).map(([item,q])=>[item,q*batchScale]));
  const construction=recipe(`build-${id}`, batchInputs, { [id]: discrete ? 1 : batchMass }, builder==='robot'?null:builder, duration, 2000*batchMass/duration*3600);
  if(!discrete)construction.processingDelaySeconds=0;
  construction.uses.push({kind:'require-function',function:'construction',amount:batchMass/duration,unit:'kg/s'});
};
// Mixed feedstocks: grades and recoveries are gameplay assumptions, not mapped deposits.
// Existing mineral endmembers provide the gangue; selective recovery leaves every
// other element (and unrecovered target) in an ordinary, transportable tailings Item.
export const marsOres: {id:string;parts:Stock;target:string;recovery:number}[] = [
  {id:'copper-bearing-basalt', parts:{pyroxene:499.8,fayalite:300,anorthite:200,Cu:.2}, target:'Cu', recovery:.9},
  {id:'phosphate-bearing-basalt', parts:{pyroxene:490,fayalite:300,anorthite:200,hydroxylapatite:10}, target:'hydroxylapatite', recovery:.9},
];
export const asteroidOres: typeof marsOres=[{id:'chondritic-copper-feed',parts:{pyroxene:499.9,troilite:300,magnetite:200,Cu:.1},target:'Cu',recovery:.9}];
for(const ore of [...marsOres,...asteroidOres]){
  const composition=blend(ore.parts), recovered=ore.parts[ore.target] * ore.recovery;
  const tailings=`${ore.id}-tailings`, remaining=1000-recovered;
  add(ore.id,composition,'mixture');
  const targetComposition=items[materialId(ore.target)].composition;
  add(tailings,Object.fromEntries(Object.entries(composition).map(([el,fraction])=>
    [el,(1000*fraction-recovered*(targetComposition[el]??0))/remaining])),'mixture');
  recipe(`recover-${ore.id}`,{[ore.id]:1000},{[ore.target]:recovered,[tailings]:remaining},
    ore.target==='Cu'?'refinery':'separator',ore.target==='Cu'?8640:864,ore.target==='Cu'?5e6:5e5);
}
// Lunar trace feed: 5 ppm copper, explicitly dilute rather than free native metal.
// Modal mixture is authored; Apollo measurements support trace occurrence, not a mine.
const lunarTrace={anorthite:599.895,pyroxene:400,Cu:.005,hydroxylapatite:.1};
add('lunar-trace-regolith',blend(lunarTrace),'mixture');
const traceRecovered={'native-copper':.0045,hydroxylapatite:.09},traceLeft=999.9055;
add('lunar-trace-tailings',Object.fromEntries(Object.entries(items['lunar-trace-regolith'].composition).map(([el,f])=>[el,(1000*f-Object.entries(traceRecovered).reduce((n,[id,q])=>n+q*(items[id].composition[el]??0),0))/traceLeft])),'mixture');
recipe('recover-lunar-traces',{'lunar-trace-regolith':1000},{...traceRecovered,'lunar-trace-tailings':traceLeft},'refinery',8640,5e6);
// Material-level package: includes drives, small motors, wiring and housings.
// Its internal motor/semiconductor parts deliberately stop at this resolution.
add('power-electronics',blend({steel:.45,Al:.15,electronics:.3,Cu:.05,polymer:.05}),'material');
items['power-electronics'].name='Power electronics and motor drives';
recipe('make-power-electronics',{steel:.45,Al:.15,electronics:.3,Cu:.05,polymer:.05},{'power-electronics':1},'factory',86.4,50000);
equipment('battery', { Fe: 0.3, C: 0.3, Al: 0.2, electronics: 0.1, polymer: 0.1 }, false, { storageJ: 540000, dischargeW: 200 }, 3650);
const robotInputs={Al:180,steel:100,electronics:25,polymer:15,battery:120,'power-electronics':60};
export const constructionRobot = {
  components:physicalStock(robotInputs),
  batteryKg:120,usableFraction:.8,workingPowerW:1800,chargingEfficiency:.9,
  sitePowerW:2000,heatRejectionW:2000,assemblyKgPerDay:100,
};
equipment('robot', robotInputs, true, { assemblyKgPerDay: constructionRobot.assemblyKgPerDay }, 3650, 'factory');
items.robot.name='Construction robot';
equipment('service-robot', {Al:250,steel:150,electronics:75,polymer:25},true,{serviceWork:1},3650);
equipment('factory', { steel: 5000, Al: 2500, electronics: 1500, polymer: 1000 }, true, { manufacturingKgPerDay: 1000 }, 7300, 'robot', 864000);
equipment('excavator', { steel: 3000, Al: 1000, electronics: 500, polymer: 500 }, true, { materialHandlingKgPerDay: 100000 }, 3650);
equipment('separator', { steel: 6000, Al: 2000, electronics: 1000, polymer: 1000 }, true, { separationKgPerDay: 100000 }, 7300);
equipment('refinery', { steel: 25000, Al: 10000, electronics: 10000, polymer: 5000 }, true, { refiningKgPerDay: 10000 }, 7300);
equipment('chemical-plant', { steel: 12000, Al: 4000, electronics: 3000, polymer: 1000 }, true, { chemistryKgPerDay: 10000 }, 7300);
equipment('chip-fab', { steel: 500000, Al: 200000, electronics: 250000, polymer: 50000 }, true, { electronicsKgPerDay: 1000 }, 7300, 'robot', 8640000);
equipment('solar-array', { Si: 0.3, Al: 0.59, 'power-electronics': 0.01, polymer: 0.1 }, false, { peakPowerWAt1Au: 200 }, 7300);
// Provisional chamberless process: the environment substitutes for an enclosure,
// not for any material input. Ordinary factory fabrication remains available.
equipment('vacuum-pv-fabricator', { steel: 4000, Al: 2000, electronics: 1500, polymer: 500 }, true, {}, 7300, 'robot', 691200);
items['vacuum-pv-fabricator'].name='Chamberless photovoltaic fabricator';
items['vacuum-pv-fabricator'].operatingEnvironment='vacuum';
const photovoltaicRecipe=recipes.find(r=>r.id==='build-solar-array')!;
recipes.push({...photovoltaicRecipe,id:'build-solar-array-vacuum',
  inputs:{...photovoltaicRecipe.inputs},elementInputs:{...photovoltaicRecipe.elementInputs},outputs:{...photovoltaicRecipe.outputs},
  uses:photovoltaicRecipe.uses.map(u=>u.kind==='use-item'?{...u,item:'vacuum-pv-fabricator'}:{...u})});
equipment('radiator', { Al: 0.9, polymer: 0.1 }, false, { heatRejectionW: 200 }, 7300);
// Aluminum-contact glass-backed PV: deliberately a distinct composition/performance Item.
// 50 W/kg is a provisional manufactured design, not a demonstrated lunar product.
equipment('lunar-solar-array',{silica:.7,Si:.05,Al:.24999,P:.00001},false,{peakPowerWAt1Au:50},7300,'vacuum-pv-fabricator');
items['lunar-solar-array'].name='Lunar glass solar array';
items['lunar-solar-array'].maxAccelerationMps2=600; // reinforced sheets, qualification assumption
recipes.find(r=>r.id==='build-lunar-solar-array')!.environment='vacuum';
equipment('lunar-radiator',{Al:.9,silica:.1},false,{heatRejectionW:150},7300);
items['lunar-radiator'].maxAccelerationMps2=600;
recipe('make-silica',{Si:28,O:32},{silica:60},'refinery',8640,1e6);
equipment('robot-repair-factory', {steel:5000,Al:3000,electronics:1500,polymer:500},true,{},7300);
equipment('repair-unit', { steel: 5000, Al: 3000, electronics: 1500, polymer: 500 }, true, { repairKgPerDay: 1000 }, 7300);
equipment('depot', { Al: 70000, steel: 10000, electronics: 10000, polymer: 10000 }, true, { propellantStorageKg: 1e7, operatingPowerW: 2e5 }, 7300);
equipment('exploration-probe', { Al:400,electronics:400,'solar-array':100,radiator:100 }, true, {}, 7300);
equipment('internet-satellite', { Al: 500, electronics: 300, 'solar-array': 100, 'radiator': 100 }, true, { internetCapacity: 1 }, 1825);
equipment('ai-compute', { electronics: 0.6, Al: 0.3, polymer: 0.1 }, false, { aiOpsPerSecond: 1e14, operatingPowerW: 200 }, 1825);
equipment('scientific-compute', { electronics: 0.7, Al: 0.2, polymer: 0.1 }, false, { scientificOpsPerSecond: 1e12, operatingPowerW: 200 }, 3650);
equipment('information-hub',{electronics:10000,Al:5000,polymer:1000},true,{},7300);
equipment('mass-driver', { Al: 3e6, steel: 5e6, electronics: 1e6, polymer: 1e6 }, true, { launchKgPerDay: 1e6 }, 10950, 'robot', 8640000);
// Three-times payload scale of the 50-g go-kart source candidate; power/cooling
// are supplied separately. Mechanical material splits are an authored mapping.
equipment('orbital-catcher',{steel:500000,Al:150000,electronics:30000,'power-electronics':20000},true,{},10950,'robot',8640000);
items['orbital-catcher'].maximumGravityMps2=.01;
equipment('cargo-canister',{Al:100},true,{},0);
items['cargo-canister'].maxAccelerationMps2=1200;
items['cargo-canister'].componentBill={'aluminum-metal':100};

equipment('sling-tether',{polymer:1},false,{},0);
items['sling-tether'].kind='material';
items['sling-tether'].name='High-strength sling tether';
equipment('lunar-sling',{'sling-tether':43396.31124210855*3,steel:500000*3,'power-electronics':120000*3,electronics:51997.59046515594*3,anorthite:1193412.952006583*3},true,{},10950,'robot',8640000);
items['lunar-sling'].maintainedMassKg=678153.7698032524*3;
items['lunar-sling'].operatingLocations=['moon-equator'];
items['lunar-sling'].evidence={status:'source-model',source:'Lunar-Catcher-Launcher split_tie 50-g reference; 3x payload scaling; mechanical BOM mapping provisional. Source excludes central pivot and has unresolved release/terrain qualification.',uncertaintyFactor:5};
// Island Three pair: 32 km length, 3.2 km radius per cylinder. Separate hull
// and habitable installation so an empty megastructure is never a population grant.
// Rounded above a 6.37e12 kg lateral-shell check: half-bar, 1 g, 500 MPa allowable steel; nonrotating mineral shielding.
equipment('island-three-hull',{steel:7e12,Al:1e10,silica:1e10,anorthite:7e12,electronics:1e8,polymer:1e9},true,{},0,'robot',315576000);
items['island-three-hull'].name='Island Three cylinder pair · hull';
items['island-three-hull'].operatingEnvironment='vacuum';
Object.assign(recipes.find(r=>r.id==='build-island-three-hull')!,{environment:'vacuum',maximumGravityMps2:.01});
equipment('launch-pad', { steel: 8e6, Al: 1e6, electronics: 5e5, polymer: 5e5 }, true, { launchesPerDay: 1/7 }, 10950, 'robot', 8640000);
// Fixed spacecraft designs: all constituent tanks are EMPTY discrete Items.
// Component material totals preserve the original dry masses and composition.
export const spacecraftBills:Record<string,Stock>={};
export const spacecraftTankSpecs:{id:string;shellKg:number;volumeM3:number;capacity:Stock;note:string}[]=[];
const craftTank=(id:string,bom:Stock,material:string,capacityKg:number,density:number)=>{
  equipment(id,bom,true,{},7300);
  spacecraftTankSpecs.push({id,shellKg:items[id].kgPerUnit,volumeM3:capacityKg/density,capacity:{[material]:capacityKg},note:'Fixed spacecraft tank module. Empty during assembly; rated species and capacity are part of this design.'});
};
const craft=(id:string,bom:Stock,days=7300,duration=864000)=>{
  spacecraftBills[id]=bom;equipment(id,bom,true,{},days,'factory',duration);
};
equipment('flight-computer',{Al:100,electronics:200,polymer:50},true,{},7300);
craftTank('starhauler-lox-tank',{steel:20000},'liquid-oxygen',939131,1140);
craftTank('starhauler-methane-tank',{steel:12000},'methane',260870,420);
equipment('starhauler-engine-cluster',{steel:15000,Al:3000,electronics:3000,polymer:500},true,{},7300);
equipment('starhauler-airframe',{steel:43000,Al:11000,electronics:5000,polymer:4000},true,{},7300);
craft('starbarge',{'starhauler-lox-tank':1,'starhauler-methane-tank':1,'flight-computer':10,'starhauler-engine-cluster':1,'starhauler-airframe':1});
craftTank('booster-lox-tank',{steel:35000},'liquid-oxygen',2660870,1140);
craftTank('booster-methane-tank',{steel:20000},'methane',739131,420);
equipment('booster-engine-cluster',{steel:40000,Al:5000,electronics:3000,polymer:1000},true,{},7300);
equipment('booster-airframe',{steel:75000,Al:9000,electronics:5000,polymer:3500},true,{},7300);
craft('booster',{'booster-lox-tank':1,'booster-methane-tank':1,'flight-computer':10,'booster-engine-cluster':1,'booster-airframe':1});
craftTank('cinderburn-lox-tank',{Al:300},'liquid-oxygen',3760,1140);
equipment('cinderburn-metal-hopper',{Al:200},true,{},3650);
equipment('cinderburn-thruster',{Al:100,electronics:50,polymer:50},true,{},3650);
equipment('cinderburn-guidance',{Al:100,electronics:150,polymer:50},true,{},3650);
craft('cinderburn',{'cinderburn-lox-tank':1,'cinderburn-metal-hopper':1,'cinderburn-thruster':1,'cinderburn-guidance':1},3650,86400);
craftTank('frostfire-lox-tank',{Al:2000},'liquid-oxygen',171429,1140);
craftTank('frostfire-hydrogen-tank',{Al:4000},'liquid-hydrogen',28572,71);
equipment('frostfire-engine',{steel:2000,Al:2000,electronics:1000,polymer:500},true,{},7300);
equipment('frostfire-airframe',{Al:3500,steel:1000,electronics:1000,polymer:1250},true,{},7300);
craft('frostfire',{'frostfire-lox-tank':1,'frostfire-hydrogen-tank':1,'frostfire-engine':1,'flight-computer':5,'frostfire-airframe':1},7300,86400);
craftTank('sol-invictus-lox-tank',{Al:5000},'liquid-oxygen',100000,1140);
equipment('sol-invictus-electric-drive',{Al:5000,electronics:5000},true,{},7300);
equipment('sol-invictus-airframe',{Al:5000},true,{},7300);
craft('sol-invictus',{'sol-invictus-lox-tank':1,'sol-invictus-electric-drive':1,'sol-invictus-airframe':1,'solar-array':15000,radiator:10000});
for(const [id,bom] of Object.entries(spacecraftBills))recipe(`disassemble-${id}`,{[id]:1},bom,'factory',86400,1e5);
craftTank('lunar-ion-oxygen-tank',{Al:15000},'liquid-oxygen',300000,1140);
craft('lunar-ion-tug',{'lunar-ion-oxygen-tank':1,'sol-invictus-electric-drive':1,'sol-invictus-airframe':1,'lunar-solar-array':60000,'lunar-radiator':14000,Al:5000});
equipment('scoop-diver', { Al: 1e6, steel: 5e5, electronics: 3e5, 'solar-array': 4e5, radiator: 235910 }, true, {}, 7300, 'robot', 8640000);
items.cinderburn.maxAccelerationMps2 = 1500; // Reinforced package assumed; included in dry-mass estimate.
// Explicit recovery: discarded material remains a physical item with the original composition.
for (const id of minerals.filter(m=>m.phase==='mineral' && m.id!=='anorthite' && Object.keys(m.composition).length>1).map(m=>m.id)) {
  add(`${id}-slag`, items[id].composition, 'mixture');
  recipe(`refine-${id}`, { [id]: 1000 }, { ...Object.fromEntries(Object.entries(items[id].composition).map(([k,v]) => [k,v*900])), [`${id}-slag`]: 100 }, 'refinery', 8640, 5e6);
}
add('alumina', { Al: 54/102, O: 48/102 }, 'compound');
add('anorthite-residue', { Ca: 40/176, Si: 56/176, O: 80/176 }, 'mixture');
add('anorthite-slag', items.anorthite.composition, 'mixture');
recipe('extract-alumina', { anorthite: 1000 }, { alumina: 900*102/278, 'anorthite-residue':900*176/278, 'anorthite-slag':100 }, 'refinery',8640,5e6);
recipe('electrolyze-alumina',{alumina:102},{Al:54,O:48},'refinery',8640,1e6);
recipe('process-anorthite-residue',{'anorthite-residue':176},{Ca:40,Si:56,O:80},'refinery',8640,1e6);
recipe('split-ammonia', { ammonia: 170 }, { N: 140, H: 30 }, 'chemical-plant', 8640, 1e6);
recipe('electrolyze-co2', { co2: 440 }, { C: 120, O: 320 }, 'chemical-plant', 8640, 2e6);
recipe('electrolyze-water', { water: 900 }, { H: 100, O: 800 }, 'chemical-plant', 8640, 2.5e6);
recipe('make-water', { H: 100, O: 800 }, { water: 900 }, 'chemical-plant', 8640, 1e5);
recipe('make-methane', { co2: 440, H: 80 }, { methane: 160, water: 360 }, 'chemical-plant', 8640, 1e6);
recipe('carbon-oxidation', { C: 120, O: 320 }, { co2: 440 }, 'chemical-plant', 8640, 1e5);
for (const id of ['steel','polymer','electronics']) recipe(`make-${id}`, items[id].composition, { [id]: 1 }, id === 'electronics' ? 'chip-fab' : 'chemical-plant', id === 'electronics' ? 86.4 : 8.64, id === 'electronics' ? 5e5 : 5e4);
for(const el of ['oxygen','hydrogen','nitrogen']) {
  recipe(`liquefy-${el}`,{[`${el}-gas`]:1000},{[`liquid-${el}`]:1000},'chemical-plant',8640,1e6);
}
// Surface capture uses the existing finite-atmosphere operation, not a material grant.
for(const [gas,rate] of [['co2',9500],['nitrogen-gas',170]] as const){
 const r=recipe(`capture-${gas}`,{[gas]:1000},{[gas]:1000},'chemical-plant',86400*1000/rate,2e6);
 r.sourceAtmosphere=true;
}
// Life, food and services use the same physical item and recipe definitions.
const humanComposition={O:0.65,C:0.185,H:0.095,N:0.03,Ca:0.025,P:0.01,S:0.005};
for(const id of ['person','person-true-believer','person-redneck','hibernating-person','hibernating-true-believer','hibernating-redneck'])add(id,humanComposition,'living',70,true);
for(const id of ['person','hibernating-person'])items[id].populationGroup='ordinary';
for(const id of ['person-true-believer','hibernating-true-believer'])items[id].populationGroup='true-believer';
for(const id of ['person-redneck','hibernating-redneck'])items[id].populationGroup='redneck';
for(const id of ['person','person-true-believer','person-redneck'])add(`remains-${id}`,humanComposition,'material',70,true);
const foodComposition={C:0.45,H:0.06,O:0.435,N:0.05,P:0.004,S:0.001};
add('food',foodComposition,'compound');
add('biomatter',foodComposition,'living');
add('liquid-water',{H:1/9,O:8/9},'compound');
add('water-vapor',{H:1/9,O:8/9},'compound');
add('wastewater',{H:1/9,O:8/9},'compound');
add('biological-residue',{N:50/55,P:4/55,S:1/55},'mixture');
recipe('melt-water',{water:1000},{'liquid-water':1000},'chemical-plant',86400,1e5);
recipe('recover-water',{wastewater:1000},{'liquid-water':1000},'chemical-plant',86400,1e5);
for(const [id,parts] of Object.entries({
  'medical-supplies':{polymer:0.5,'liquid-water':0.3,electronics:0.2},
  textiles:{polymer:1},
  'precision-parts':{steel:0.7,electronics:0.3},
} as Record<string,Stock>)) {
  add(id,blend(parts));recipe(`make-${id}`,parts,{[id]:1},'factory',864,5e4);
}
equipment('nutrient-recovery-unit',{steel:12000,Al:4000,electronics:3000,polymer:1000},true,{},0);
recipe('recover-biological-waste',{'biological-residue':55},{N:50,P:4,S:1},'nutrient-recovery-unit',4752,1e5);
items['biological-residue'].name='Biological waste';
equipment('food-bioreactor',{steel:20000,Al:10000,electronics:5000,polymer:5000},true,{},7300);
equipment('hibernation-chamber',{steel:300,Al:300,electronics:300,polymer:100},true,{},7300);
equipment('reanimation-chamber',{steel:500,Al:500,electronics:800,polymer:200},true,{},7300);
equipment('plasma-arc-plant',{steel:30000,Al:10000,electronics:8000,polymer:2000},true,{},7300);
equipment('civil-services-complex',{steel:500000,Al:200000,electronics:250000,polymer:50000},true,{},7300);
for(const [id,scale] of [['minimal-habitat',1],['standard-habitat',5],['palace-habitat',50]] as const) {
  equipment(id,{steel:50000*scale,Al:30000*scale,electronics:10000*scale,polymer:10000*scale,'nitrogen-gas':9000*scale,'oxygen-gas':2500*scale},true,{},7300);
}
for(const id of ['minimal-habitat','standard-habitat','palace-habitat'])items[id].minimumGravityMps2=1;
equipment('orbital-habitat',{steel:300000,Al:150000,electronics:20000,polymer:30000,'nitrogen-gas':9000,'oxygen-gas':2500},true,{},7300,'robot',8640000);
items['orbital-habitat'].name='Rotating orbital habitat';items['orbital-habitat'].maximumGravityMps2=.01;items['orbital-habitat'].maintainedMassKg=50000;
equipment('island-three',{'island-three-hull':1,steel:1e10,Al:1e9,electronics:1e8,polymer:1e9,'nitrogen-gas':9e11,'oxygen-gas':3e11},true,{},7300,'robot',315576000);
items['island-three'].name='Island Three';items['island-three'].maximumGravityMps2=.01;items['island-three'].maintainedMassKg=5e7;
Object.assign(recipes.find(r=>r.id==='build-island-three')!,{environment:'vacuum',maximumGravityMps2:.01});
for(const [id,volume,power,floor] of [['orbital-habitat',10000,1e6,10000/3],['island-three',1.93e9,8e9,1.93e9/3]] as const){
 const r=recipe(`operate-${id}`,{}, {},id,86400,power);
 r.emits.push({function:'habitat-volume',amount:volume,unit:'m3'},{function:'floor-area',amount:floor,unit:'m2'},{function:'gravity-area',amount:floor,unit:'m2'});
}
// Nitrogen fixation/fertilizer synthesis is inside this provisional integrated process.
recipe('grow-food',{co2:1650,'liquid-water':540,'nitrogen-gas':50,'red-phosphorus':4,'native-sulfur':1},{food:1000,'oxygen-gas':1245},'food-bioreactor',86400,2e7);
recipe('grow-biomatter',{co2:1650,'liquid-water':540,'nitrogen-gas':50,'red-phosphorus':4,'native-sulfur':1},{biomatter:1000,'oxygen-gas':1245},'food-bioreactor',86400,2e7);
for(const id of ['grow-food','grow-biomatter']) {
  const r=recipes.find(r=>r.id===id)!;
  r.uses.push({kind:'use-item',item:'biomatter',quantity:1},{kind:'require-function',function:'habitat-volume',amount:100,unit:'m3'});
}
// Occupants persist. These repeated operating recipes consume supplies, never people.
for(const person of ['person','person-true-believer','person-redneck']) {
  const r=recipe(`support-${person}`,{food:0.62,'oxygen-gas':0.62*1.245,'liquid-water':2.5},
    {co2:0.62*1.65,wastewater:2.5+0.62*0.54,'biological-residue':0.62*0.055},null,86400,100);
  r.occupantItem=person;r.subjectItem=person;items[person].supportRecipe=r.id;
  r.uses.push(
    {kind:'require-function',function:'habitat-volume',amount:person==='person-true-believer'?20:person==='person-redneck'?500:50,unit:'m3'},
    {kind:'require-function',function:'information',amount:1e9,unit:'bit/s'},
    {kind:'require-function',function:'services',amount:1/86400,unit:'civon/s'});
}
for(const [habitat,volume,power] of [['minimal-habitat',1000,1e5],['standard-habitat',5000,5e5],['palace-habitat',50000,5e6]] as const) {
  const r=recipe(`operate-${habitat}`,{}, {},habitat,86400,power);
  r.emits.push({function:'habitat-volume',amount:volume,unit:'m3'});
}
const serviceSupplies={electronics:20,'medical-supplies':20,textiles:20,'precision-parts':20,'liquid-water':1000,polymer:10,steel:10};
add('service-trash',blend(serviceSupplies),'mixture');
const serviceOperation=recipe('provide-civil-services',serviceSupplies,{'service-trash':1100},'civil-services-complex',86400,5e6);
serviceOperation.uses.push({kind:'require-function',function:'information',amount:1e10,unit:'bit/s'},
  {kind:'require-function',function:'service-work',amount:10,unit:'worker-equivalent'},
  {kind:'require-function',function:'habitat-volume',amount:1000,unit:'m3'});
serviceOperation.emits.push({function:'services',amount:1000/86400,unit:'civon/s'});
add('medical-residue',items['medical-supplies'].composition,'mixture');
for(const [awake,asleep] of [['person','hibernating-person'],['person-true-believer','hibernating-true-believer'],['person-redneck','hibernating-redneck']]) {
  for(const [id,from,to,machine] of [[`hibernate-${awake}`,awake,asleep,'hibernation-chamber'],[`reanimate-${awake}`,asleep,awake,'reanimation-chamber']]) {
    const r=recipe(id,{[from]:1,'medical-supplies':2},{[to]:1,'medical-residue':2},machine,3600,2000);
    r.uses.push({kind:'require-function',function:'service-work',amount:1,unit:'worker-equivalent'});
  }
  const preservation=recipe(`preserve-${asleep}`,{}, {},'hibernation-chamber',86400,100);
  preservation.subjectItem=asleep;items[asleep].supportRecipe=preservation.id;
}
const biomatterSupport=recipe('support-biomatter',{food:0.001,'oxygen-gas':0.001245,'liquid-water':0.01},{co2:0.00165,wastewater:0.01054,'biological-residue':0.000055},null,86400,5);
biomatterSupport.subjectItem='biomatter';biomatterSupport.occupantItem='biomatter';items.biomatter.supportRecipe=biomatterSupport.id;
biomatterSupport.uses.push({kind:'require-function',function:'habitat-volume',amount:0.1,unit:'m3'});
for(const r of recipes)for(const u of [...r.uses])if(u.kind==='require-function'&&u.function==='habitat-volume'){
 r.uses.push({kind:'require-function',function:'floor-area',amount:u.amount/3,unit:'m2'},{kind:'require-function',function:'gravity-area',amount:u.amount/3,unit:'m2'});
}
for(const id of ['minimal-habitat','standard-habitat','palace-habitat']){
 const r=recipes.find(r=>r.id===`operate-${id}`)!;
 r.emits.push({function:'floor-area',amount:r.emits[0].amount/3,unit:'m2'});
}
const informationOperation=recipe('provide-satellite-information',{}, {},'internet-satellite',86400,0);
informationOperation.emits.push({function:'information',amount:1e11,unit:'bit/s'}); // Provisional delivered-link upper bound; transport/network allocation still required.

// Local information service permits the same closed-support installation on Earth or Mars.
const localInformation=recipe('provide-local-information',{}, {},'information-hub',86400,1e5);
localInformation.emits.push({function:'information',amount:1e11,unit:'bit/s'});
// Wastewater can be decomposed when closing all material loops through common forms.
recipe('plasma-arc-wastewater',{wastewater:1000},{H:1000/9,O:8000/9},'plasma-arc-plant',86400,2e6);

// Recycling consumes whole discrete units or one kg; no magic loss of unrecovered mass.
for (const item of Object.values(items).filter(i => i.kind === 'equipment' || i.kind === 'material')) {
  add(`${item.id}-residue`, item.composition, 'mixture');
  recipe(`recycle-${item.id}`, { [item.id]: 1 }, { ...Object.fromEntries(Object.entries(item.composition).map(([k,v]) => [k,v*item.kgPerUnit*0.9])), [`${item.id}-residue`]: item.kgPerUnit*0.1 }, 'refinery', item.kgPerUnit*8.64, 5e6);
}


// Calendar-life equipment becomes a physical broken Item, never disappears.
// Whole satellites retain their internal materials; disposal is a subsequent action.
for(const item of Object.values(items).filter(i=>i.kind==='equipment'&&i.lifetimeDays!==null&&!['robot','service-robot'].includes(i.id))) {
  const brokenId=`broken-${item.id}`;
  add(brokenId,item.composition,'equipment',item.kgPerUnit,item.discrete);
  item.endOfLife={brokenItem:brokenId};
  const recovery=recipes.find(r=>r.id===`recycle-${item.id}`)!;
  recipe(`recover-${brokenId}`,{[brokenId]:1},recovery.outputs,'refinery',recovery.durationSeconds,5e6);
}

// Broken robots retain all mass, but provide no construction capacity.
add('broken-robot',items.robot.composition,'equipment',items.robot.kgPerUnit,true);
items.robot.lifetimeDays=null;
items.robot.wear={activeUseSeconds:3650*86400,brokenItem:'broken-robot'};
add('robot-repair-residue',items.electronics.composition,'mixture');
const robotRepair=recipe('repair-robot',{'broken-robot':1,electronics:5},{robot:1,'robot-repair-residue':5},'robot-repair-factory',86400,2e5);
robotRepair.uses.push({kind:'require-function',function:'construction',amount:100/86400,unit:'kg/s'});


add('broken-service-robot',items['service-robot'].composition,'equipment',items['service-robot'].kgPerUnit,true);
items['service-robot'].lifetimeDays=null;
items['service-robot'].wear={activeUseSeconds:3650*86400,brokenItem:'broken-service-robot'};
const serviceRobotRepair=recipe('repair-service-robot',{'broken-service-robot':1,electronics:5},{'service-robot':1,'robot-repair-residue':5},'robot-repair-factory',86400,2e5);
serviceRobotRepair.uses.push({kind:'require-function',function:'construction',amount:100/86400,unit:'kg/s'});

// Earth's unique legacy Item owns the only unmodeled terrestrial material source.
// These mixture fractions are engineering placeholders, not measured global compositions.
add('landfill-trash',{C:0.30,H:0.05,O:0.50,N:0.02,Si:0.07,Ca:0.03,Fe:0.02,Al:0.01},'mixture');
add('civilization-rubble',{O:0.50,Si:0.30,Ca:0.15,Al:0.05},'mixture');
add('civilization-metal-slag',{Fe:0.90,Al:0.08,Cu:0.02},'mixture');
add('civilization-residue',{C:0.50,H:0.07,O:0.30,N:0.03,Si:0.10},'mixture');
// Exclude the separately seeded company/customer capital from the aggregate Item.
const earthSeparateCapital:Stock={starbarge:3,booster:2,'launch-pad':1,...initialContractStock};
const commercialInitialMassKg=10*20000;
const earthEconomyMassKg=earthBaseline.capital.initialMassKg-commercialInitialMassKg-Object.entries(earthSeparateCapital).reduce((kg,[id,q])=>kg+items[id].kgPerUnit*q,0);
export const earthRetirementOutputs:Stock={
  'civilization-rubble':earthEconomyMassKg*0.90,
  'civilization-metal-slag':earthEconomyMassKg*0.05,
  'civilization-residue':earthEconomyMassKg*0.05,
};
const earthEconomyItem=add('earth-economy',blend(earthRetirementOutputs),'special',earthEconomyMassKg,true);
earthEconomyItem.name='EarthEconomy';earthEconomyItem.specialRule='earth-economy';
earthEconomyItem.evidence={status:'derived',source:earthBaseline.capital.source,uncertaintyFactor:2};
// Not an ordinary build/recycling recipe: replacement qualification permits retirement once.
const commercialPayload=add('commercial-satellite',items['internet-satellite'].composition,'special',20000,true);
commercialPayload.specialRule='commercial-payload';
commercialPayload.name='Commercial customer satellite';

// Plasma decomposition plus separation: recover actual material forms, never abstract element stock.
const plasmaForms=recoveredElementForms;
for(const waste of Object.values(items).filter(i=>i.kind==='mixture'&&/(trash|slag|residue|rubble|tailings)$/.test(i.id))) {
  const outputs=Object.fromEntries(Object.entries(waste.composition).map(([element,fraction])=>[plasmaForms[element],fraction*1000]));
  recipe(`plasma-arc-${waste.id}`,{[waste.id]:1000},outputs,'plasma-arc-plant',86400,2e6);
}

export interface Location {
  id: string; label: string; kind: 'surface' | 'orbit' | 'small-body' | 'atmosphere' | 'accounting';
  vacuum: boolean;
  /** Occurrence annotation only. All quantities still use the same ordinary inventory. */
  naturalItems: string[];
  solarDistanceAu: number; solarAvailability: number; gravityMps2: number;
  initialInventoryKg: Record<string,number>; evidence: Evidence; note: string; routeReadiness?: 'pending'; travelAllowed?:boolean; bodyId?: string;
}
const location = (id: string, label: string, kind: Location['kind'], au: number, solar: number, gravity: number, initialInventoryKg: Record<string,number>, note = '', vacuum = kind==='orbit'||kind==='small-body'): Location =>
  ({ id, label, kind, vacuum, naturalItems:[], solarDistanceAu: au, solarAvailability: solar, gravityMps2: gravity, initialInventoryKg, evidence: estimate, note });
export const locations: Location[] = [
  location('earth','Earth surface','surface',1,0.2,9.81,{'landfill-trash':earthBaseline.waste.initialLandfillKg},'One Earth surface location for residents, industry and launch operations. No mineable minerals. EarthEconomy and landfill trash share this inventory; the separate finite atmosphere is accounting-only.'),
  location('leo','Commercial LEO','orbit',1,0.6,0,{}),
  location('industrial-orbit','Industrial Earth orbit','orbit',1,0.8,0,{}),
  location('heliocentric-compute','Heliocentric compute swarm · 1 AU','orbit',1,1,0,{},'Circular 1 AU heliocentric operating band; qualified transfer envelope, not precision ephemerides.'),
  location('mercury-orbit','Low Mercury orbit','orbit',.387,.8,0,{}),
  location('heo','High Earth orbit','orbit',1,0.95,0,{}),
  location('scoop-orbit','Scoop operating ellipse','orbit',1,0.65,0,{},'Dedicated pickup route; not equivalent to circular LEO.'),
  location('llo','Low lunar orbit','orbit',1,0.6,0,{}),
  location('moon-equator','Lunar equatorial highlands','surface',1,0.45,1.62,{},'Finite lunar equatorial inventory.',true),
  location('moon-pole','Lunar south pole','surface',1,0.65,1.62,{},'Finite lunar polar inventory including water ice.',true),
  location('bennu','Bennu — carbonaceous NEA','small-body',1.126,0.7,0.0001,{}),
  location('ryugu','Ryugu — carbonaceous NEA','small-body',1.19,0.7,0.00015,{}),
  location('eros','Eros — stony NEA','small-body',1.458,0.7,0.006,{}),
  location('mars-orbit','Mars orbit','orbit',1.524,0.8,0,{}),
  location('mars','Mars midlatitude industry','surface',1.524,0.3,3.71,{}),
  location('phobos','Phobos','small-body',1.524,0.65,0.006,{}),
  location('ceres','Ceres','small-body',2.77,0.5,0.27,{}),
  location('vesta','Vesta','small-body',2.36,0.5,0.25,{}),
  location('psyche','Psyche','small-body',2.92,0.5,0.12,{}),
  location('venus-orbit','Venus orbit','orbit',0.723,0.8,0,{}),
  location('venus','Venus surface — placeholder','surface',0.723,0.02,8.87,{}),
];
for (const point of ['l1','l4','l5']) locations.push({
  ...location(`earth-moon-${point}`, `Earth–Moon ${point.toUpperCase()}`, 'orbit', 1, 0.95, 0, {}, 'Uncapped stored inventory; delivery requires validated insertion/capture, not just crossing this region.'),
  routeReadiness: 'pending',
});
locations.push({...location('saturn-orbit','Saturn capture orbit','orbit',9.58,0.8,0,{}),routeReadiness:'pending'});
for(const a of atmospheres)locations.push({...location(a.locationId,a.label,'accounting',a.solarDistanceAu,0,0,{...a.initialInventoryKg},a.compositionBasis),naturalItems:Object.keys(a.initialInventoryKg),travelAllowed:false});
locations.push({...location('mercury','Mercury surface','surface',0.387,0.3,3.7,{},'',true),routeReadiness:'pending'});
for(const [id,au] of [['jupiter',5.204],['saturn',9.58],['uranus',19.165],['neptune',30.178]] as const) {
  locations.push({...location(`${id}-interior`,`${id} deep bulk inventory`,'accounting',au,0,0,{},'Coarse remaining planetary mass; no deep-access mission modeled.'),travelAllowed:false});
  if(id!=='saturn')locations.push({...location(`${id}-orbit`,`${id} orbit`,'orbit',au,0.8,0,{}),routeReadiness:'pending'});
}
locations.find(l=>l.id==='earth')!.naturalItems.push('landfill-trash');
for (const body of bodies) for (const [locationId,stock] of Object.entries(body.initialInventoryByLocation)) {
  const location=locations.find(l=>l.id===locationId)!;
  location.bodyId=body.id;
  location.initialInventoryKg={...stock};
  location.naturalItems=Object.keys(stock);
  if(location.kind!=='accounting')location.note='Initial minerals are ordinary location inventory, consumed directly by processors or transport.';
}

export interface Route { id: string; from: string; to: string; deltaVMps: number; flightDays: number; windowDays: number; mode: 'vacuum' | 'earth-launch' | 'entry' | 'landing' | 'ascent' | 'surface-haul'; evidence: Evidence }
export const routes: Route[] = [];
const edge = (from: string,to: string,dv: number,days: number,window = 0, mode: Route['mode'] = 'vacuum') => routes.push({id:`${from}:${to}`,from,to,deltaVMps:dv,flightDays:days,windowDays:window,mode,evidence:estimate});
const pair = (a: string,b: string,dv: number,days: number,window = 0) => { edge(a,b,dv,days,window); edge(b,a,dv,days,window); };
edge('earth','leo',9400,0.1,0,'earth-launch'); edge('leo','earth',150,0.1,0,'entry');
pair('leo','industrial-orbit',500,1); pair('leo','heo',3900,2); pair('heo','llo',900,3);
pair('industrial-orbit','scoop-orbit',1500,1);
pair('llo','heliocentric-compute',3500,40);pair('llo','mercury-orbit',18000,150);
edge('mercury-orbit','mercury',3500,.3,0,'landing');edge('mercury','mercury-orbit',4000,.3,0,'ascent');
for (const surface of ['moon-equator','moon-pole']) { edge('llo',surface,1900,0.2,0,'landing'); edge(surface,'llo',1900,0.2,0,'ascent'); }
edge('moon-equator','moon-pole',0,20,0,'surface-haul'); edge('moon-pole','moon-equator',0,20,0,'surface-haul');
for (const [id,dv,days,window] of [['bennu',4500,220,400],['ryugu',5000,250,450],['eros',6500,300,500],['mars-orbit',4200,240,780],['ceres',7500,550,470],['vesta',7000,480,500],['psyche',8500,650,460],['venus-orbit',4000,150,584]] as const) pair('heo',id,dv,days,window);
edge('mars-orbit','mars',800,0.3,0,'landing'); edge('mars','mars-orbit',4100,0.2,0,'ascent'); pair('mars-orbit','phobos',1000,1);
edge('venus-orbit','venus',200,0.3,0,'entry'); edge('venus','venus-orbit',10000,0.2,0,'ascent');

interface CraftDesign {
  id: string; payloadKg: number; tankKg: number; ispSeconds: number; thrustN: number;
  powerW: number; fuel: Stock; modes: string[]; reusable: boolean;
  turnaroundDays: number; repairFractionPerTrip: number;
}
const craftDesigns: CraftDesign[] = [
  { id:'starbarge', payloadKg:100000, tankKg:1200000, ispSeconds:370, thrustN:14.4e6, powerW:0, fuel:{methane:1/4.6,'liquid-oxygen':3.6/4.6}, modes:['vacuum','landing','ascent','entry','earth-launch'], reusable:true, turnaroundDays:14, repairFractionPerTrip:0.001 },
  { id:'cinderburn', payloadKg:10000, tankKg:8000, ispSeconds:280, thrustN:200000, powerW:0, fuel:{Al:0.53,'liquid-oxygen':0.47}, modes:['vacuum'], reusable:false, turnaroundDays:0, repairFractionPerTrip:0 },
  { id:'frostfire', payloadKg:50000, tankKg:200000, ispSeconds:450, thrustN:500000, powerW:0, fuel:{'liquid-hydrogen':1/7,'liquid-oxygen':6/7}, modes:['vacuum','landing','ascent'], reusable:true, turnaroundDays:7, repairFractionPerTrip:0.001 },
  {id:'cargo-canister',payloadKg:9900,tankKg:0,ispSeconds:1,thrustN:0,powerW:0,fuel:{},modes:['vacuum'],reusable:true,turnaroundDays:0,repairFractionPerTrip:0},
  {id:'lunar-ion-tug',payloadKg:200000,tankKg:300000,ispSeconds:2500,thrustN:100,powerW:3e6,fuel:{'liquid-oxygen':1},modes:['vacuum'],reusable:true,turnaroundDays:2,repairFractionPerTrip:0.0002},
  { id:'sol-invictus', payloadKg:200000, tankKg:100000, ispSeconds:2500, thrustN:100, powerW:3e6, fuel:{'liquid-oxygen':1}, modes:['vacuum'], reusable:true, turnaroundDays:2, repairFractionPerTrip:0.0002 },
];
export const spacecraft = craftDesigns.map(c => ({ ...c, fuel:physicalStock(c.fuel), fixedComponents:spacecraftBills[c.id], onboardPowerW:c.powerW,
  propellantCapacityKg:Object.fromEntries(spacecraftTankSpecs.filter(t=>spacecraftBills[c.id]?.[t.id]).flatMap(t=>Object.entries(t.capacity).map(([material,kg])=>[material,kg*spacecraftBills[c.id][t.id]]))),
  evidence: estimate, maxAccelerationMps2:c.id === 'cinderburn' ? 1500 : 100 }));
export const economy = {
  evidence: estimate, startDate:'2027-01-01', startingCashUsd:5e9,
  startingInventory:{...earthSeparateCapital,'earth-economy':1,'commercial-satellite':10} as Stock,
  commercialPayloadSupply:{item:'commercial-satellite',sourceItem:'earth-economy',cap:10,replenishPerDay:10/365.25,revenueUsdPerDeliveredUnit:60e6},
  demandModel:'resident-needs',
  marketQuotes:{informationUsdPerGbpsYear:120,servicesUsdPerCivon:100,status:'provisional bootstrap prices; revenue requires delivered unmet resident demand'},
  earthLaunch:{boosterPropellantKg:{methane:3400000/4.6,'liquid-oxygen':3400000*3.6/4.6},shipPropellantKg:{methane:1200000/4.6,'liquid-oxygen':1200000*3.6/4.6},nonFuelCostUsd:8e6,turnaroundDays:7,boosterRequired:1},
  offers: Object.entries({'exploration-probe':[5e6,1000],biomatter:[10,1e8],food:[2,1e12],Al:[3,1e11],steel:[1,1e12],Si:[10,1e10],Cu:[10,1e10],C:[1,1e11],H:[5,1e9],O:[0.1,1e11],N:[0.1,1e11],P:[5,1e9],water:[0.01,1e12],methane:[0.5,1e11],polymer:[3,1e10],electronics:[200,1e8],robot:[2e6,1e5],factory:[50e6,1e4],excavator:[5e6,1e4],separator:[10e6,1e4],refinery:[100e6,1e3],'chemical-plant':[40e6,1e3],'chip-fab':[5e9,100],'solar-array':[200,1e9],radiator:[50,1e9],battery:[100,1e9],depot:[200e6,1e3],'repair-unit':[20e6,1e4],'robot-repair-factory':[20e6,1e4],starbarge:[100e6,1000],booster:[150e6,500],'internet-satellite':[1e6,1e5],'ai-compute':[1000,1e8],'scientific-compute':[2000,1e8] }).map(([item,[usdPerUnit,unitsPerYear]]) => ({item:materialId(item),usdPerUnit,unitsPerYear})),
};
export const operations = {
  evidence: estimate,
  massDriver:{equipment:'mass-driver',location:'moon-equator',velocityMps:2400,accelerationMps2:1000,efficiency:0.7,payloadPackageKg:10000,dutyLimitKgPerDay:1e6,rule:'No universal insertion delta-v: use a destination-specific validated delivery model. Dedicated launch mode; package includes reinforced Cinderburn and fuel; all cargo must tolerate 1000 m/s². Electronics and ordinary spacecraft are not compatible.'},
  scoop:{equipment:'scoop-diver',location:'scoop-orbit',netKgPerDay:2435910/415.4,sourceLocation:'earth-atmosphere',finiteSource:true,sourceModelDryKg:2435910,operatingOrbitPayoffDays:415.4,internalPowerBusW:104.68e6,rule:'Self-contained model; internal arrays/thermal plant cannot also supply local capacity. Debit every harvested species from the finite earth-atmosphere inventory; credit captured mass at scoop-orbit. Nitrogen is the strategic output. Throughput is an upper bound and becomes feed-limited as gas is depleted; species selection and density-dependent performance require mission engineering. Pickup costs extra.',evidence:{status:'source-model',source:'scoop-v1.0.2',uncertaintyFactor:3} as Evidence},
  scientificWork:{endingId:'42',purpose:'Answer to the Ultimate Question of Life, the Universe, and Everything',transferable:false,thresholdOps:1e34,precision:'FP64-equivalent useful operations',aggregation:'sum-across-locations',communicationsWattsPerKg:1,rule:'Accumulate only the dedicated Answer computation from eligible hardware at any location after physical operating limits. No AI hardware credit, research points or prototype qualifications; purpose cannot be switched. Threshold is a fictional workload assumption.'},
  repair:{equipment:'repair-unit',replacementMassFraction:0.01,secondsPerKg:86.4,powerW:2e5,rule:'Repair damaged item with equal-composition replacement materials; displaced mass becomes residue. Damage flags retain original composition.'},
  lunarHaul:{vehicle:'excavator',payloadKg:10000,durationDays:20,powerW:1e5,rule:'Dedicated haul assignment occupies the excavator; pole/equator only.'},
};
export const environmentRestrictions = { venus: { enabled: false, reason: 'High-temperature surface equipment and terraforming systems not modeled.' } };

export const endingSeeds = [
  ['planet-b','Planet B','Mars sustained inhabitants',1e6,'people'],
  ['venus-project','The Venus Project','Terraformed Venus surface inhabitants',1e6,'people'],
  ['beltalowda','Beltalowda','Jupiter and beyond sustained inhabitants',1e6,'people'],
  ['rewilding','Rewilding','Earth inhabitants and terrestrial industrial operations',0,'remaining'],
  ['silent-running','Silent Running','Orbital living biomass',1000,'Earth biomass equivalents'],
  ['simulation-argument','The Simulation Argument','Manufactured biological minds',100,'original populations'],
  ['just-in-case','Just in Case We Need Them','Sustainably hibernating original humans',1,'original population'],
  ['orphans','Orphans of the Sky','Active generation-ship destinations',12,'distinct stars'],
  ['wake-me','Wake Me When We Get There','Hibernating colony destinations',1000,'distinct stars'],
  ['legion','We Are Legion','Autonomous seeds with sky coverage',10000,'distinct stars'],
  ['money-retired','Money Retired','Resident needs served by industry independent of the legacy Earth economy',1,'complete replacement'],
  ['42','42','Scientific useful work',1e34,'operations'],
].map(([id,label,metric,target,unit]) => ({id,label,metric,target,unit,status:'draft',hiddenUntilComplete:id==='42',evidence:estimate}));

/** Internal BOM describes construction/recovery only: never expand installed satellites into loose stock. */
export const integratedEquipment = {
  'internet-satellite': { internalPowerW: 5000, inventoryMode: 'whole-units', localPowerDrawW: 0, localHeatBudgetDrawW: 0, operatingRegion: 'commercial LEO', capacityPerUnit: 1 },
} as const;

/** Bootstrap metadata; runtime/materials.ts executes atomic operation-level purchases. */
export const earthBootstrap = {
  location: 'earth', launchSiteLabel: 'Earth launch site',
  supply: { status: 'operation-input-purchases', separateStocks: ['methane','liquid-oxygen'],
    sourceItem: 'earth-economy', freeRefill:false, recurringPayment:false,
    rule: 'Use local contents first. An explicitly enabled input may buy its shortfall from an actual local offer at dispatch. Validate cash, offer availability and receiving containment; buy nothing for an infeasible or idle flight. No supplier is implied in space.',
    tankModel:'counted shells with species-specific full/partial variants; see runtime/content.ts' },
  refurbishment: { unit: 'one whole StarBarge', initialLocation: 'earth',
    rule: 'One aggregate refurbishment operation; cash shortcut initially, local equipment later. Retain craft mass and account for displaced replacement material as residue. No tile-level controls.' },
};

/** Hardware categories are distinct. Whole satellite recipes/UI are still to be added. */
export const computingPurposes = [
  { id:'commercial-ai', componentItem:'ai-compute', result:'Earth-market revenue', description:'Commercial workloads such as meme generation', purposeSwitchAllowed:false },
  { id:'answer-42', componentItem:'scientific-compute', result:'42 completion', description:'Answer to the Ultimate Question of Life, the Universe, and Everything', purposeSwitchAllowed:false },
] as const;

/** Catalog process formula; concrete scheduled work is a ProcessBatch. */
export type ProcessDefinition = Recipe;
