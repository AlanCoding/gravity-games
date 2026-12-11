import { earthAtmosphere,earthAtmosphereMassKg } from './earth-atmosphere';
export interface Atmosphere {
  planetId:string; locationId:string; label:string; solarDistanceAu:number;
  initialMassKg:number; initialInventoryKg:Record<string,number>;
  massStatus:'source-estimate'|'scenario-estimate'; source:string;
  compositionBasis:string; note:string; scoopAltitudeKm:null;
}
const facts=(id:string)=>`https://nssdc.gsfc.nasa.gov/planetary/factsheet/${id}fact.html`;
/** Molecular-weight conversion is required: source volume fractions are not inventory mass fractions. */
function atmosphere(planetId:string,label:string,solarDistanceAu:number,mass:number,moleWeights:Record<string,[number,number]>,massStatus:Atmosphere['massStatus'],note:string):Atmosphere {
  const weights=Object.entries(moleWeights).map(([id,[moles,molecularMass]])=>[id,Number(moles*molecularMass)] as const);
  const denominator=weights.reduce((n,[,weight])=>n+weight,0);
  const initialInventoryKg:Record<string,number>={};let assigned=0;
  weights.forEach(([id,weight],i)=>{const kg=i===weights.length-1?mass-assigned:mass*weight/denominator;initialInventoryKg[id]=kg;assigned+=kg;});
  return {planetId,locationId:`${planetId}-atmosphere`,label,solarDistanceAu,initialMassKg:mass,initialInventoryKg,massStatus,source:facts(planetId),
    compositionBasis:'Representative gas mixture used as the scoop-layer proxy. Bulk/cloud-top source proportions are not a solved altitude-dependent collection profile.',note,scoopAltitudeKm:null};
}
export const atmospheres:Atmosphere[]=[
  atmosphere('mercury','Mercury exosphere',0.387,1000,{'helium-gas':[420,4],'hydrogen-gas':[220,2],'oxygen-gas':[220,32],'sodium-vapor':[100,23],'magnesium-vapor':[40,24]},'scenario-estimate','1000 kg placeholder below the published approximate 10000 kg upper bound. Illustrative exosphere mixture; molecular forms are accounting approximations. Negligible practical scoop yield; no modeled surface replenishment.'),
  atmosphere('venus','Venus atmosphere',0.723,480_000_000_000_000_000_000,{co2:[9650,44],'nitrogen-gas':[350,28]},'source-estimate','Rounded ~4.8e20 kg atmosphere; minor gases folded into CO2/N2. Venus scoop hardware remains unvalidated.'),
  {planetId:'earth',locationId:earthAtmosphere.locationId,label:'Earth atmosphere',solarDistanceAu:1,initialMassKg:earthAtmosphereMassKg,initialInventoryKg:earthAtmosphere.initialInventoryKg,massStatus:'source-estimate',source:earthAtmosphere.source,compositionBasis:'Existing representative N2/O2/Ar/CO2/water mixture; not a height-resolved thermosphere model.',note:earthAtmosphere.note,scoopAltitudeKm:null},
  atmosphere('mars','Mars atmosphere',1.524,25_000_000_000_000_000,{co2:[95320,44],'nitrogen-gas':[2700,28],'argon-gas':[1600,40],'oxygen-gas':[130,32]},'source-estimate','Rounded ~2.5e16 kg atmosphere. Trace species normalized into the modeled gases.'),
  atmosphere('jupiter','Jupiter atmosphere',5.204,1_898_130_000_000_000_000_000_000_000*90/100,{'hydrogen-gas':[8980,2],'helium-gas':[1020,4],methane:[30,16],'ammonia-gas':[3,17]},'scenario-estimate','Illustrative envelope allocation: 90% of total planetary mass. This is not a measured atmosphere mass; remaining planetary mass is accounted separately.'),
  atmosphere('saturn','Saturn atmosphere',9.58,568_320_000_000_000_000_000_000_000*75/100,{'hydrogen-gas':[96300,2],'helium-gas':[3250,4],methane:[450,16]},'scenario-estimate','Illustrative envelope allocation: 75% of planetary mass. Bulk interior and atmosphere partition exactly once; layer and envelope compositions are highly uncertain.'),
  atmosphere('uranus','Uranus atmosphere',19.165,86_811_000_000_000_000_000_000_000*15/100,{'hydrogen-gas':[830,2],'helium-gas':[150,4],methane:[23,16]},'scenario-estimate','Illustrative H/He-rich envelope allocation: 15% of planetary mass. Deep ice/rock inventory is separate, not extra atmosphere.'),
  atmosphere('neptune','Neptune atmosphere',30.178,102_409_000_000_000_000_000_000_000*15/100,{'hydrogen-gas':[800,2],'helium-gas':[190,4],methane:[15,16]},'scenario-estimate','Illustrative H/He-rich envelope allocation: 15% of planetary mass. No automatic refill from the deep interior.'),
];
