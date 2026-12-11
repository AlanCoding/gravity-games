import {targetStock} from './targets';
import {finiteExportStock} from './route-targets';
import {queuedInputFloors} from './queued-inputs';
import {items,locations} from '../data/catalog';
import {releaseGas,ventableGas} from './gas-release';
export {ventableGas} from './gas-release';
import {contents,takeMaterials} from './materials';
import {available,checkPopulationChange,type World} from './state';
/** No free boiling or phase conversion. Methane is liquid in this catalog. */

export function setGasPolicy(w:World,location:string,material:string,keepKg:number|null){
  if(!locations.some(l=>l.id===location&&l.kind!=='accounting')||!items[material]||!ventableGas(material))throw new Error('Select a physical location and a gas');
  if(keepKg!==null&&(!Number.isFinite(keepKg)||keepKg<0))throw new Error('Gas reserve must be finite and nonnegative');
  const policies=(w.gasPolicies??={})[location]??={};
  if(keepKg===null)delete policies[material];else policies[material]=keepKg;
}
/** Drain only free inventory. Atmospheres receive the gas; vacuum releases remain
 * in the existing exhaust mass ledger. Empty shells stay at the origin. */
export function ventGas(w:World,location:string,material:string,kg:number){
  if(!ventableGas(material)||!Number.isFinite(kg)||kg<=0)throw new Error('Enter a positive mass of gaseous material');
  const site=locations.find(l=>l.id===location);
  if(!site||site.kind==='accounting')throw new Error('Select a physical location');
  // Gas removal only changes inventories, exhaust and detached wear records.
  // Keep rollback without copying unrelated flights and production history.
  const draft:World={...w,inventories:Object.fromEntries(Object.entries(w.inventories).map(([id,stock])=>[id,{...stock}])),exhaust:{...w.exhaust},wear:w.wear.map(c=>({...c}))};
  takeMaterials(draft,location,{[material]:kg});
  releaseGas(draft,location,material,kg);
  checkPopulationChange(w,draft);
  Object.assign(w,draft);
}
export function runGasPolicies(w:World){
  for(const [loc,policies] of Object.entries(w.gasPolicies??{}))for(const [gas,keep] of Object.entries(policies)){
    const surplus=contents(available(w,loc),gas)-Math.max(keep,queuedInputFloors(w,loc)[gas]??0,(targetStock(w,loc)[gas]??0)+(finiteExportStock(w,loc)[gas]??0));
    if(surplus>1e-8){
      // Human-support safeguards can veto a disposal. The policy remains enabled.
      try{ventGas(w,loc,gas,surplus);}catch{/* Keep stock when disposal is unsafe. */}
    }
  }
}
