import { atmospheres } from './atmospheres';
import { materialId } from './forms';
/** Full-body budgets. Measured/derived total masses; explicitly estimated mineral proportions. */
export type InitialInventory = Record<string,number>;
export interface Body {
  id:string; name:string; initialMassKg:number; massSource:string; massNote:string;
  compositionStatus:'estimated-modal-composition'; initialInventoryByLocation:Record<string,InitialInventory>;
}
const sbdb=(id:number)=>`https://ssd-api.jpl.nasa.gov/sbdb.api?phys-par=1&sstr=${id}`;
const facts=(id:string)=>`https://nssdc.gsfc.nasa.gov/planetary/factsheet/${id}fact.html`;
// G in SI. GM-derived mass rounded to three significant figures to avoid implying exact observed kilograms.
const fromGM=(gmKm3s2:number):number=>{
  const [mantissa,exponent]=(gmKm3s2*1e9/6.67430e-11).toExponential(2).split('e');
  return Number(mantissa.replace('.',''))*10**Number(Number(exponent)-2);
};
function body(id:string,name:string,mass:number,source:string,weights:Record<string,number>,locations=[id],fixed:Record<string,number>={},massNote='Published mass rounded to stated precision'):Body {
  const atmosphere=atmospheres.find(a=>a.planetId===id);
  const materialMass=mass-(atmosphere?.initialMassKg??0);
  const fixedTotal=Object.values(fixed).reduce((a,b)=>a+b,0);
  const entries=Object.entries(weights); const denominator=Number(Object.values(weights).reduce((a,b)=>a+b,0));
  if(fixedTotal>materialMass||denominator<=0)throw new Error('Invalid body budget');
  const amounts:Record<string,number>={...fixed}; let assigned=0;
  entries.forEach(([mineralId,weight],i)=>{
    if(!Number.isSafeInteger(weight)||weight<=0)throw new Error('Invalid mineral weight');
    const amount=i===entries.length-1?materialMass-fixedTotal-assigned:(materialMass-fixedTotal)*Number(weight)/denominator;
    assigned+=amount; amounts[mineralId]=(amounts[mineralId]??0)+amount;
  });
  const initialInventoryByLocation:Record<string,InitialInventory>={};
  for(const [species,amount] of Object.entries(amounts)) {
    // Two explicitly modeled lunar locations: a provisional equal split of solids, polar ice only.
    const destinations=id==='moon'&&species==='water'?['moon-pole']:locations;
    let assignedKg=0;
    destinations.forEach((locationId,i)=>{
      const quantity=i===destinations.length-1?amount-assignedKg:amount/Number(destinations.length);
      assignedKg+=quantity;
      (initialInventoryByLocation[locationId]??={})[materialId(species)]=quantity;
    });
  }
  if(atmosphere)initialInventoryByLocation[atmosphere.locationId]={...atmosphere.initialInventoryKg};
  return {id,name,initialMassKg:mass,massSource:source,massNote,compositionStatus:'estimated-modal-composition',initialInventoryByLocation};
}
const stony={olivine:2200,fayalite:1800,pyroxene:2000,ferrosilite:1000,anorthite:1000,Fe:1190,troilite:500,Ni:100,silica:200,'chondritic-copper-feed':10000};
const carbonaceous={serpentine:6000,magnetite:1500,troilite:1000,C:500,albite:500,hydroxylapatite:100,olivine:390,'chondritic-copper-feed':10000};
export const bodies:Body[] = [
  body('mercury','Mercury',330_110_000_000_000_000_000_000,facts('mercury'),{Fe:6500,Ni:500,olivine:1500,pyroxene:1500}),
  body('jupiter','Jupiter',1_898_130_000_000_000_000_000_000_000,facts('jupiter'),{water:5000,olivine:3000,Fe:2000},['jupiter-interior'],{},'Published total; interior species are a coarse mass-accounting placeholder'),
  body('uranus','Uranus',86_811_000_000_000_000_000_000_000,facts('uranus'),{water:6500,ammonia:1000,olivine:1500,Fe:1000},['uranus-interior'],{},'Published total; interior species are a coarse mass-accounting placeholder'),
  body('neptune','Neptune',102_409_000_000_000_000_000_000_000,facts('neptune'),{water:6500,ammonia:1000,olivine:1500,Fe:1000},['neptune-interior'],{},'Published total; interior species are a coarse mass-accounting placeholder'),
  body('moon','Moon',73460000000000000000000,facts('moon'),{anorthite:3450,'lunar-trace-regolith':1000,pyroxene:35296,olivine:56542,ilmenite:2012,Fe:1445,Ni:170,S:85},['moon-equator','moon-pole'],{water:50000000000}),
  body('bennu','Bennu',73290000000,'https://arcnav.psi.edu/urn%3Anasa%3Apds%3Acontext%3Atarget%3Aasteroid.101955_bennu',carbonaceous),
  body('ryugu','Ryugu',fromGM(3e-8),sbdb(162173),carbonaceous,['ryugu'],{},'GM 3.00e-8 km³/s² divided by G; rounded to 3 significant figures'),
  body('eros','Eros',6687000000000000,'https://arcnav.psi.edu/urn%3Anasa%3Apds%3Acontext%3Atarget%3Aasteroid.433_eros',stony),
  body('mars','Mars',641690000000000000000000,facts('mars'),{olivine:2500,fayalite:2000,pyroxene:1800,'copper-bearing-basalt':100,'phosphate-bearing-basalt':100,ferrosilite:1000,anorthite:500,'iron-oxide':1,Fe:1500,troilite:400,Ni:99},['mars'],{water:1_000_000_000_000_000_000}),
  body('phobos','Phobos',10600000000000000,facts('mars'),stony),
  body('ceres','Ceres',fromGM(62.6284),sbdb(1),{water:2500,serpentine:3500,magnetite:1500,anorthite:1000,troilite:500,C:300,ammonia:200,hydroxylapatite:100,albite:390,'chondritic-copper-feed':10000},['ceres'],{},'GM 62.6284 km³/s² divided by G; rounded to 3 significant figures'),
  body('vesta','Vesta',fromGM(17.2882844),sbdb(4),stony,['vesta'],{},'GM 17.2882844 km³/s² divided by G; rounded to 3 significant figures'),
  body('psyche','Psyche',fromGM(1.601),sbdb(16),{Fe:5500,Ni:1000,pyroxene:2000,olivine:1000,troilite:490,'chondritic-copper-feed':10000},['psyche'],{},'GM 1.601 km³/s² divided by G; rounded to 3 significant figures'),
  body('venus','Venus',4867300000000000000000000,facts('venus'),{olivine:3000,pyroxene:3000,anorthite:1000,Fe:2700,Ni:200,troilite:100},['venus']),
  body('saturn','Saturn',568320000000000000000000000,facts('saturn'),{H:7400,He:2400,water:100,olivine:100},['saturn-interior']),
];
