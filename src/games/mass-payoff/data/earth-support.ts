import { earthRetirementOutputs, type Stock } from './catalog';
import { earthBaseline } from './earth-baseline';
import { populationScenario,residentDemand } from './population';
/** Resident-support capabilities of the unique EarthEconomy Item at Earth. */
const demand=residentDemand(populationScenario.initialEarthInventory);
export const legacyEarthSupport={
  location:'earth',item:'earth-economy',mineableMinerals:false,
  initialFlow:{
    foodKgPerDay:demand.foodKgPerDay,waterKgPerDay:demand.waterKgPerDay,oxygenKgPerDay:demand.oxygenKgPerDay,
    informationBitsPerSecond:demand.informationBitsPerSecond,civonsPerDay:demand.civonsPerDay,
    minimalHabitatM3:1_000_000*20,standardHabitatM3:8_198_000_000*50,palaceHabitatM3:1_000_000*500,
  },
  rule:'Fixed initial resident-support capacities. Replacement shuts displaced capacity down; unused support is not credited to inventory, exported, or available for player manufacturing.',
} as const;
export type EarthSupportChannel=keyof typeof legacyEarthSupport.initialFlow;
export type LegacyCapacity=Record<EarthSupportChannel,number>;
/** replacement is an audited newly replaced quantity, not a recurring per-tick claim or a payment. */
export function replaceLegacyCapacity(current:LegacyCapacity,replacement:Partial<LegacyCapacity>):LegacyCapacity {
  const next={...current};
  for(const key of Object.keys(legacyEarthSupport.initialFlow) as EarthSupportChannel[]) {
    if(!Number.isFinite(current[key])||current[key]<0||current[key]>legacyEarthSupport.initialFlow[key])throw new Error('Invalid legacy support');
  }
  for(const [key,value] of Object.entries(replacement)) {
    if(!(key in legacyEarthSupport.initialFlow)||!Number.isFinite(value)||value<0)throw new Error('Invalid replacement');
    const channel=key as EarthSupportChannel;
    if(value>next[channel])throw new Error('Replacement exceeds remaining legacy capacity');
    next[channel]-=value;
  }
  return next;
}
export interface GlobalMoney { cashUsd:number; status:'active'|'retired' }

/** Pure preview of exceptional legacy outputs. Runtime must book source entries once.
 * activityFraction is a scenario input pending sector calibration, NOT a player control.
 * Gross emissions exclude sinks; this is not a net atmospheric-growth simulation.
 */
export function earthEconomyOutputs(earthInventory:Stock,seconds:number,activityFraction:number) {
  if(!Number.isFinite(seconds)||seconds<0||!Number.isFinite(activityFraction)||activityFraction<0||activityFraction>1)throw new Error('Invalid legacy interval');
  const count=earthInventory['earth-economy']??0;
  if(count!==0&&count!==1)throw new Error('EarthEconomy must be unique');
  const years=count*activityFraction*seconds/(365.25*86400);
  const earth={'landfill-trash':earthBaseline.waste.generatedKgPerYear*earthBaseline.waste.retainedLandfillFraction*years};
  const atmosphere={co2:earthBaseline.carbon.grossCo2KgPerYear*years};
  return {sourceItem:'earth-economy',exception:'unmodeled-terrestrial-input',outputsByLocation:{earth,'earth-atmosphere':atmosphere}} as const;
}

/** Applies an already certified replacement. Does NOT implement the supply-cycle proof. */
export function retireEarthEconomy(earthInventory:Stock,money:GlobalMoney,capacity:LegacyCapacity,replacementCertified:boolean) {
  replaceLegacyCapacity(capacity,{}); // Validate the full remaining support budget.
  if(!replacementCertified||Object.values(capacity).some(q=>q!==0))throw new Error('Replacement must be complete and certified');
  if(earthInventory['earth-economy']!==1||money.status!=='active')throw new Error('EarthEconomy already absent or money retired');
  const inventory:Stock={...earthInventory,'earth-economy':0};
  for(const [id,kg] of Object.entries(earthRetirementOutputs))inventory[id]=(inventory[id]??0)+kg;
  return {inventory,money:{cashUsd:0,status:'retired'} as GlobalMoney};
}
