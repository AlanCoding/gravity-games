import { functionUnits } from './requirements';
import { defaultElementForms } from './forms';
import { bodies } from './bodies';
import { idealLloDelivery } from './delivery';
import { items, recipes, locations, routes, spacecraft, economy, operations, type Stock } from './catalog';
export function massKg(stock: Stock): number {
  return Object.entries(stock).reduce((sum,[id,q]) => sum+items[id].kgPerUnit*q,0);
}
export function elementsKg(stock: Stock): Stock {
  const out: Stock = {};
  for (const [id,q] of Object.entries(stock)) for (const [el,f] of Object.entries(items[id].composition)) out[el]=(out[el]??0)+f*q*items[id].kgPerUnit;
  return out;
}
export const propellantKg = (finalMassKg: number, deltaVMps: number, ispSeconds: number): number => finalMassKg*Math.expm1(deltaVMps/(9.80665*ispSeconds));
export const payoffDays = (systemKg: number, deliveredKgPerDay: number): number => deliveredKgPerDay > 0 ? systemKg/deliveredKgPerDay : Infinity;
export const solarKg = (watts: number, locationId: string): number => {
  const l=locations.find(x=>x.id===locationId)!;
  return watts/(items['solar-array'].capabilities.peakPowerWAt1Au*l.solarAvailability/l.solarDistanceAu**2);
};
/** Static content checks; does not pretend to validate complete missions or game balance. */
export function validateCatalog(): string[] {
  const errors: string[]=[];
  const assert=(ok:boolean,msg:string)=>{if(!ok)errors.push(msg);};
  for (const item of Object.values(items)) {
    assert(item.operatingEnvironment===undefined||['any','vacuum'].includes(item.operatingEnvironment),`${item.id}: operating environment`);
    assert(Math.abs(Object.values(item.composition).reduce((a,b)=>a+b,0)-1)<1e-9,`${item.id}: composition`);
    assert(item.kgPerUnit>0 && Number.isFinite(item.kgPerUnit),`${item.id}: mass`);
    for(const provider of item.provides) {
      assert(provider.unit===functionUnits[provider.function]&&Number.isFinite(provider.amount)&&provider.amount>=0,`${item.id}: function provider`);
      assert(provider.scaling!=='solar'||provider.function==='electric-power',`${item.id}: solar provider`);
    }
    if(item.wear) {
      const broken=items[item.wear.brokenItem];
      assert(item.wear.activeUseSeconds>0&&Number.isFinite(item.wear.activeUseSeconds),`${item.id}: wear lifetime`);
      assert(!!broken&&broken.kgPerUnit===item.kgPerUnit&&broken.discrete===item.discrete&&broken.provides.length===0,`${item.id}: broken form`);
      for(const el of new Set([...Object.keys(item.composition),...Object.keys(broken?.composition??{})]))assert(item.composition[el]===broken?.composition[el],`${item.id}: wear mass ${el}`);
    }
    if(item.endOfLife) {
      const broken=items[item.endOfLife.brokenItem];
      assert(!!item.lifetimeDays&&item.lifetimeDays>0,`${item.id}: calendar lifetime`);
      assert(!!broken&&broken.kgPerUnit===item.kgPerUnit&&broken.discrete===item.discrete&&broken.provides.length===0,`${item.id}: retired form`);
      for(const el of new Set([...Object.keys(item.composition),...Object.keys(broken?.composition??{})]))assert(item.composition[el]===broken?.composition[el],`${item.id}: retirement mass ${el}`);
    }
    for(const fraction of Object.values(item.composition)) assert(fraction>=0,`${item.id}: fraction`);
  }
  const checkStock=(stock:Stock,label:string)=>{
    for(const [id,q] of Object.entries(stock)) {
      assert(!!items[id],`${label}: missing ${id}`);
      assert(q>=0 && Number.isFinite(q),`${label}: invalid quantity`);
      if(items[id]?.discrete)assert(Number.isInteger(q),`${label}: fractional ${id}`);
    }
  };
  for(const r of recipes) {
    if(r.subjectItem)assert(items[r.subjectItem]?.supportRecipe===r.id,`${r.id}: support subject`);
    checkStock(r.inputs,r.id);checkStock(r.outputs,r.id);
    for(const output of r.emits)assert(output.unit===functionUnits[output.function]&&Number.isFinite(output.amount)&&output.amount>=0,`${r.id}: function output`);
    for(const use of r.uses) {
      if(use.kind==='use-item')checkStock({[use.item]:use.quantity},r.id);
      else assert(use.unit===functionUnits[use.function]&&Number.isFinite(use.amount)&&use.amount>=0,`${r.id}: function requirement`);
    }
    assert(r.durationSeconds>0&&Number.isFinite(r.durationSeconds),`${r.id}: duration`);
    if([...Object.keys(r.inputs),...Object.keys(r.outputs)].some(id=>!items[id]))continue;
    for(const group of ['ordinary','true-believer','redneck']) {
      const count=(stock:Stock)=>Object.entries(stock).reduce((n,[id,q])=>n+(items[id]?.populationGroup===group?q:0),0);
      assert(count(r.inputs)===count(r.outputs),`${r.id}: conserved population ${group}`);
    }
    const a=elementsKg(r.inputs),b=elementsKg(r.outputs);
    for(const [el,kg] of Object.entries(r.elementInputs)) {
      assert(el in defaultElementForms && Number.isFinite(kg) && kg>=0,`${r.id}: element requirement`);
      a[el]=(a[el]??0)+kg;
    }
    for(const el of new Set([...Object.keys(a),...Object.keys(b)]))assert(Math.abs((a[el]??0)-(b[el]??0))<1e-7*Math.max(1,a[el]??0),`${r.id}: unbalanced ${el}`);
  }
  const ids=new Set(locations.map(l=>l.id));
  assert(ids.size===locations.length,'duplicate location');
  assert(new Set(recipes.map(r=>r.id)).size===recipes.length,'duplicate recipe');
  for(const l of locations){
    assert(typeof l.vacuum==='boolean',`${l.id}: explicit vacuum status`);
    for(const id of l.naturalItems)assert(!!items[id],`${l.id}: natural occurrence ${id}`);
    for(const [id,kg] of Object.entries(l.initialInventoryKg))assert(!!items[id]&&kg>=0,`${l.id}: initial inventory ${id}`);
  }
  for(const body of bodies){
    const total=Object.values(body.initialInventoryByLocation).flatMap(stock=>Object.values(stock)).reduce((a,b)=>a+b,0);
    assert(Math.abs(total-body.initialMassKg)<=body.initialMassKg*2e-12,`${body.id}: full mass partition`);
    for(const [locationId,stock] of Object.entries(body.initialInventoryByLocation)) {
      const location=locations.find(l=>l.id===locationId);
      assert(!!location,`${body.id}: location`);
      for(const [id,kg] of Object.entries(stock))assert(!!items[id]&&kg>0&&location?.initialInventoryKg[id]===kg,`${body.id}: inventory ${id}`);
    }
  }
  checkStock(economy.earthLaunch.boosterPropellantKg,'booster propellant');
  checkStock(economy.earthLaunch.shipPropellantKg,'ship propellant');
  for(const r of routes)assert(ids.has(r.from)&&ids.has(r.to)&&locations.find(l=>l.id===r.from)?.travelAllowed!==false&&locations.find(l=>l.id===r.to)?.travelAllowed!==false&&r.deltaVMps>=0&&r.flightDays>0,`${r.id}: route`);
  for(const s of spacecraft){assert(!!items[s.id],`${s.id}: item`);checkStock(s.fuel,s.id);assert(Math.abs(Object.values(s.fuel).reduce((a,b)=>a+b,0)-(s.tankKg===0&&s.thrustN===0?0:1))<1e-9,`${s.id}: fuel fractions`);}
  checkStock(economy.startingInventory,'start');
  for(const offer of economy.offers)assert(!!items[offer.item]&&offer.usdPerUnit>0&&offer.unitsPerYear>0,`${offer.item}: offer`);
  return errors;
}
export function referenceCases() {
  const refineryPower=5e6;
  const solar=solarKg(refineryPower,'moon-equator');
  const driver=operations.massDriver;
  const driverPower=0.5*driver.dutyLimitKgPerDay*driver.velocityMps**2/driver.efficiency/86400;
  const cinderFuel=propellantKg(1000+5000,idealLloDelivery().insertionMps,280);
  return {
    counts:{items:Object.keys(items).length,recipes:recipes.length,locations:locations.length,routes:routes.length},
    lunarRefinery:{feedKgPerDay:10000,alKgPerDay:10000*0.9*54/278,solarKg:solar,radiatorKg:refineryPower/200,systemKg:50000+solar+refineryPower/200,note:'Anorthite feed, excludes downstream processing and imports; not an integrated refinery payoff.'},
    lunarDriver:{reference: 'Cinderburn fuel below uses ideal 100 km LLO insertion only; launcher rating is not this mission speed.', llo:idealLloDelivery(), lengthM:driver.velocityMps**2/(2*driver.accelerationMps2),averagePowerW:driverPower,hardwarePayoffDays:payoffDays(1e7,1e6),solarKg:solarKg(driverPower,'moon-equator'),cinderFuelKg:cinderFuel,deliveredCargoKgPerPackage:5000,packageKg:6000+cinderFuel},
    starbarge:{lunarOneWayFuelKg:propellantKg(120000+50000,1900,370),lunarNoRefuelRoundTripFuelKg:propellantKg(120000+50000,3800,370),heoMarsFuelKg:propellantKg(120000+50000,4200,370)},
    scoop:{dryKg:items['scoop-diver'].kgPerUnit,netKgPerDay:operations.scoop.netKgPerDay,payoffDays:payoffDays(items['scoop-diver'].kgPerUnit,operations.scoop.netKgPerDay)},
    compute:{oneYearScientificHardwareKg:1e34/(365.25*86400*1e12),aiHardwareAtMarketScaleKg:1e22/1e14,aiPowerAtMarketScaleW:1e22/1e14*200},
  };
}
