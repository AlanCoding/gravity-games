import { items, type Stock } from './catalog';
export const populationScenario = {
  initialPeople:8_200_000_000, // Scenario parameter for 2027, not a measured census or forecast.
  initialEarthInventory:{person:8_198_000_000,'person-true-believer':1_000_000,'person-redneck':1_000_000},
  informationBitsPerSecondPerPerson:1e9, // User's stylized access benchmark, not global average traffic.
  civonsPerPersonDay:1,
  serviceUnit:{name:'civon',symbol:'cv',definition:'One fixed reference person-day basket of non-food, non-housing, non-information civil services'},
} as const;
export const humanForms:Record<string,string>={
  person:'ordinary','person-true-believer':'true-believer','person-redneck':'redneck',
  'hibernating-person':'ordinary','hibernating-true-believer':'true-believer','hibernating-redneck':'redneck',
};
export function countPeople(stock:Stock):number {
  let total=0;
  for(const id of Object.keys(humanForms)) {
    const q=stock[id]??0;
    if(!Number.isSafeInteger(q)||q<0)throw new Error('Invalid population');
    total+=q;
  }
  if(!Number.isSafeInteger(total))throw new Error('Population overflow');
  return total;
}
export type HabitatGrade='minimal'|'standard'|'palace';
const gradeOrder:Record<HabitatGrade,number>={minimal:0,standard:1,palace:2};
export const habitats:Record<string,{volumeM3:number;grade:HabitatGrade}>={
  'orbital-habitat':{volumeM3:10000,grade:'standard'},
  'island-three':{volumeM3:1.93e9,grade:'palace'},
  'minimal-habitat':{volumeM3:1000,grade:'minimal'},
  'standard-habitat':{volumeM3:5000,grade:'standard'},
  'palace-habitat':{volumeM3:50000,grade:'palace'},
};
export const occupantNeeds:Record<string,{volumeM3PerUnit:number;minimumGrade:HabitatGrade}>={
  person:{volumeM3PerUnit:50,minimumGrade:'standard'},
  'person-true-believer':{volumeM3PerUnit:20,minimumGrade:'minimal'},
  'person-redneck':{volumeM3PerUnit:500,minimumGrade:'palace'},
  biomatter:{volumeM3PerUnit:0.1,minimumGrade:'minimal'},
};
export interface HabitatClaim { habitatItem:string; occupantItem:string; quantity:number }
/** Operating counts must come from validated local habitat operations, not mere item presence. */
export function allocateHabitat(operatingHabitats:Stock,occupants:Stock,claims:HabitatClaim[]) {
  const remainingVolume:Stock={},unassigned={...occupants};
  for(const [id,q] of Object.entries(operatingHabitats)) {
    if(!habitats[id]||!Number.isSafeInteger(q)||q<0)throw new Error('Invalid operated habitat');
    remainingVolume[id]=q*habitats[id].volumeM3;
  }
  for(const [id,q] of Object.entries(occupants))if(!occupantNeeds[id]||!Number.isFinite(q)||q<0||(items[id].discrete&&!Number.isSafeInteger(q)))throw new Error('Invalid occupant inventory');
  for(const claim of claims) {
    const hab=habitats[claim.habitatItem],need=occupantNeeds[claim.occupantItem];
    if(!hab||!need||!Number.isFinite(claim.quantity)||claim.quantity<0||(items[claim.occupantItem].discrete&&!Number.isSafeInteger(claim.quantity)))throw new Error('Invalid habitat claim');
    if(gradeOrder[hab.grade]<gradeOrder[need.minimumGrade])throw new Error('Habitat quality insufficient');
    const volume=claim.quantity*need.volumeM3PerUnit;
    if((remainingVolume[claim.habitatItem]??0)<volume||(unassigned[claim.occupantItem]??0)<claim.quantity)throw new Error('Habitat or occupants already allocated');
    remainingVolume[claim.habitatItem]-=volume;unassigned[claim.occupantItem]-=claim.quantity;
  }
  return {remainingVolume,unassigned};
}
export function residentDemand(stock:Stock) {
  const people=countPeople(stock);
  const awake=['person','person-true-believer','person-redneck'].reduce((n,id)=>n+(stock[id]??0),0);
  return {people,awake,informationBitsPerSecond:awake*populationScenario.informationBitsPerSecondPerPerson,civonsPerDay:awake,foodKgPerDay:awake*0.62,oxygenKgPerDay:awake*0.62*1.245,waterKgPerDay:awake*2.5};
}
export const moneyRetiredObjective={
  id:'money-retired',label:'Money Retired',
  completion:'All conserved residents, wherever they live, have their needs met by delivered autonomous supply and natural environmental support, with no legacy economic production or cash shortcuts in the dependency closure.',
  permitsEarthResidents:true,
  requiresRelocation:false,
  requiresGovernmentControl:false,
  qualification:'Validated operating supply graph including feed, repairs, replacement, transport and capacity reservations; stockpiled one-off deliveries or nameplate capacity alone do not qualify.',
  hibernationRule:'Dormant residents retain a fully provisioned wake-up support reservation; hibernation cannot reduce the retirement target.',
  effect:'Transform EarthEconomy into composition-preserving scrap once; remove the money counter and cash shortcuts. Continue physical production and play.',
} as const;

export const humanSpecifications = {
  awake:{
    consumePerDay:{foodKg:0.62,oxygenGasKg:0.62*1.245,liquidWaterKg:2.5},
    require:{informationBitsPerSecond:1e9,civonsPerDay:1,habitat:'Assigned shared volume meeting the preserved preference group'},
    operation:'support-person variant; person is retained, never consumed by metabolism',
    admission:'Stable-on-idle colony support; admission requires a closed production cycle and compiled startup buffers, repair capacity and downtime reserves including replacement and waste recovery, plus supported transit. No survival mechanic',
  },
  hibernating:{
    consumeInformation:false,consumeServices:false,
    require:{hibernationChambersPerPerson:1,powerWPerPerson:100,coolingWPerPerson:100},
    reanimation:'Requires a reanimation chamber at the destination; it can arrive on a different ship',
    processingSeconds:3600,
    note:'Hibernation feasibility, power and times are explicit speculative design parameters, not established medical capability',
  },
} as const;
