import {assertAreaRoom} from './site-area';
import {targetStock} from './targets';
import {finiteExportStock} from './route-targets';
import {queuedMaterialNeeds} from './queued-plan';
import {releaseGas,ventableGas} from './gas-release';
import {normalizePools} from './pools';
import { items } from '../data/catalog';
import { Q, exact, add, min, sufficient, type Ledger } from './exact';
import { isFluid, tankInfo, tankKey, remainderKey, tankMap, runtimeOffers, definition, massOf, isRobot } from './content';
import { type World, available, debit, credit, YEAR, validateQuantity, detachWear, registerMaterialGuard, checkPopulationChange } from './state';
/** Draws contents arithmetically. At most one boundary partial per existing variant. */
export function withdraw(stock:Ledger,material:string,quantity:number):Ledger {
  const consumed:Ledger={};let remaining=quantity;
  if(!isFluid(material)){add(stock,material,-quantity);return {[material]:quantity};}
  const vessels=Object.keys(stock).map(key=>({key,t:tankInfo(key)})).filter((entry):entry is {key:string;t:NonNullable<ReturnType<typeof tankInfo>>}=>entry.t?.material===material);
  // Draw bulk storage before smaller transport designs, remainder first within
  // each design. Current-trip cargo has already been removed by its manifest.
  vessels.sort((a,b)=>(b.t.design.capacity[material]-a.t.design.capacity[material])||(a.t.fill-b.t.fill)||a.key.localeCompare(b.key));
  for(const {key,t} of vessels) {
    if(!remaining)break;
    const count=stock[key]/Q,whole=min(count,Math.floor(remaining/t.fill));
    if(whole){add(stock,key,-whole*Q);add(stock,t.design.id,whole*Q);remaining-=whole*t.fill;}
    if(remaining&&(stock[key]??0)>=Q){const take=min(remaining,t.fill);add(stock,key,-Q);add(stock,remainderKey(stock,t.design.id,material,t.fill-take),Q);remaining-=take;}
  }
  if(remaining>Math.max(1e-8,quantity*1e-12))throw new Error(`Need ${Number(remaining)} kg contained ${material}`);
  normalizePools(stock);consumed[material]=quantity;return consumed;
}
export function contents(stock:Ledger,material:string) {if(!isFluid(material))return stock[material]??0;let amount=0;for(const key of Object.keys(stock))if(key==='tank'||key.startsWith('tank|')){const t=tankInfo(key);if(t?.material===material)amount+=t.fill*stock[key]/Q;}return amount;}
/** Output material enters compatible partial/empty vessels; never creates loose gas. */
export function deposit(stock:Ledger,material:string,quantity:number) {
  if(!isFluid(material)){add(stock,material,quantity);normalizePools(stock);return;}
  let remaining=quantity;
  for(const key of Object.keys(stock).sort()) {
    const t=tankInfo(key);if(!t||t.material!==material||!remaining)continue;
    const capacity=exact(t.design.capacity[material]??0),room=capacity-t.fill;if(!room)continue;
    const count=stock[key]/Q,whole=min(count,Math.floor(remaining/room));
    if(whole){add(stock,key,-whole*Q);add(stock,tankKey(t.design.id,material,capacity),whole*Q);remaining-=whole*room;}
    if(remaining&&(stock[key]??0)>=Q){const take=min(remaining,room);add(stock,key,-Q);add(stock,remainderKey(stock,t.design.id,material,t.fill+take),Q);remaining-=take;}
  }
  for(const d of Object.values(tankMap).sort((a,b)=>b.shellKg-a.shellKg)) {
    const capacity=exact(d.capacity[material]??0),count=(stock[d.id]??0)/Q;if(!capacity||!count||!remaining)continue;
    const whole=min(count,Math.floor(remaining/capacity));
    if(whole){add(stock,d.id,-whole*Q);add(stock,tankKey(d.id,material,capacity),whole*Q);remaining-=whole*capacity;}
    if(remaining&&(stock[d.id]??0)>=Q){const take=min(remaining,capacity);add(stock,d.id,-Q);add(stock,remainderKey(stock,d.id,material,take),Q);remaining-=take;}
  }
  if(remaining>Math.max(1e-8,quantity*1e-12))throw new Error(`Need compatible empty tanks for ${material} (${Number(remaining)} kg)`);
  normalizePools(stock);
}
/** Apply a content transformation only to unassigned variants. A protected partial
 * vessel must never be filled/drained merely because it sorts before a free one. */
function applyFreeChange(w:World,location:string,operation:(stock:Ledger)=>void) {
  const before=available(w,location),after={...before};operation(after);
  for(const id of new Set([...Object.keys(before),...Object.keys(after)]))add(w.inventories[location],id,(after[id]??0)-(before[id]??0));normalizePools(w.inventories[location]);
}
export interface Quote { purchases:Ledger; cost:number }
export function quoteInputs(w:World,location:string,requirements:Ledger,buy:boolean):Quote {
  const free=available(w,location),purchases:Ledger={};let cost=0;
  for(const [id,q] of Object.entries(requirements)) {
    const have=contents(free,id),missing=sufficient(have,q)?0:q-have;if(!missing)continue;
    const offer=runtimeOffers[id];
    if(!buy||location!=='earth'||w.cash===null||!offer)throw new Error(`Missing ${Number(missing)} ${definition(id).discrete?'units':'kg'} ${definition(id).name}${location==='earth'&&offer?' · enable input purchases':''}`);
    const used=w.offerYear===Math.floor(w.time/YEAR)?(w.offerUsed[id]??0):0;
    if(used+missing>offer.yearly)throw new Error(`Earth offer exhausted for ${id} this year`);
    purchases[id]=missing;cost+=missing*offer.price/Q;
  }
  if(w.cash!==null&&cost>w.cash)throw new Error('Insufficient cash for input quote');
  // All receiving containment is checked before any money or physical changes.
  const receiving={...free};for(const [id,q] of Object.entries(purchases))deposit(receiving,id,q);
  return {purchases,cost};
}
export function acquire(w:World,location:string,quote:Quote) {
  assertAreaRoom(w,location,{},quote.purchases);
  if(w.offerYear!==Math.floor(w.time/YEAR)){w.offerUsed={};w.offerYear=Math.floor(w.time/YEAR);}
  if(quote.cost){if(w.cash===null||w.cash<quote.cost)throw new Error('Cash unavailable');w.cash-=quote.cost;}
  for(const [id,q] of Object.entries(quote.purchases)) {
    applyFreeChange(w,location,s=>deposit(s,id,q));add(w.source,id,q);add(w.offerUsed,id,q);
  }
}
export function takeMaterials(w:World,location:string,requirements:Ledger) {
  const consumed:Ledger={};
  for(const [id,q] of Object.entries(requirements)) {
    if(!sufficient(contents(available(w,location),id),q))throw new Error(`Assigned or missing ${id}`);
    applyFreeChange(w,location,s=>{withdraw(s,id,q);});detachWear(w,location,id,q);add(consumed,id,q);
  }
  return consumed;
}
export function purchase(w:World,location:string,item:string,quantity:number) {
  validateQuantity(item,quantity);if(quantity<=0)throw new Error('Enter a positive purchase quantity');
  if(location!=='earth'||w.cash===null)throw new Error('No seller at this location');
  const offer=runtimeOffers[item];if(!offer)throw new Error('No offer for this Item');
  const used=w.offerYear===Math.floor(w.time/YEAR)?(w.offerUsed[item]??0):0;
  if(used+quantity>offer.yearly)throw new Error('Annual seller throughput exhausted');
  assertAreaRoom(w,location,{}, {[item]:quantity});
  const cost=quantity*offer.price/Q;if(cost>w.cash)throw new Error('Insufficient cash');
  if(w.offerYear!==Math.floor(w.time/YEAR)){w.offerUsed={};w.offerYear=Math.floor(w.time/YEAR);}
  if(isFluid(item)){applyFreeChange(w,location,s=>deposit(s,item,quantity));add(w.source,item,quantity);}
  else credit(w,location,item,quantity,true);
  w.cash-=cost;add(w.offerUsed,item,quantity);
}
/** A purchase touches only the receiving stock, cash/source ledgers and item ages. */
export function purchaseAtomic(w:World,location:string,item:string,quantity:number){
 const draft:World={...w,inventories:{...w.inventories,[location]:{...w.inventories[location]}},source:{...w.source},offerUsed:{...w.offerUsed},wear:w.wear.map(c=>({...c}))};
 purchase(draft,location,item,quantity);assertSharedContainment(draft,location);checkPopulationChange(w,draft);Object.assign(w,draft);
}
export function protectCargo(w:World,loc:string,cargo:Ledger,allowAwake=false) {
  for(const [id,q] of Object.entries(cargo)){
    if(q<=0)throw new Error('Cargo quantities must be positive');validateQuantity(id,q);
    if(definition(id).offlineId&&!isRobot(id))throw new Error('Decommission online equipment before shipment');
    if(isFluid(id)||definition(id).specialRule==='earth-economy')throw new Error('Select a contained, transportable Item');
    if(items[id]?.populationGroup&&!id.startsWith('transit-')&&!(allowAwake&&items[id].supportRecipe?.startsWith('support-')))throw new Error('People require a certified migration journey');
    debit(w,loc,id,q);
  }
}
export const ledgerMass=(stock:Ledger)=>Object.entries(stock).reduce((n,[id,q])=>n+massOf(id,q),0);
/** Batches own material, not a private tank. Shared capacity remains at the site. */
/** Output that the policy retains needs tanks; released output never enters a tank. */
export function storedOutputQuantity(policies:Ledger|undefined,stock:Ledger,id:string,q:number){
 const keep=policies?.[id];
 return keep===undefined||!ventableGas(id)?q:Math.min(q,Math.max(0,keep-contents(stock,id)));
}
export function outputReserves(w:World,loc:string,minimum:Ledger={}):Ledger{
 const policies={...w.gasPolicies?.[loc]},needs=queuedMaterialNeeds(w,loc),floors=targetStock(w,loc),exports=finiteExportStock(w,loc);
 for(const id of Object.keys(policies))policies[id]=Math.max(policies[id],needs[id]??0,minimum[id]??0,(floors[id]??0)+(exports[id]??0));
 return policies;
}
export function depositOutput(w:World,loc:string,id:string,q:number,minimum?:Ledger){
 if(!isFluid(id)){credit(w,loc,id,q);return;}
 const retained=storedOutputQuantity(outputReserves(w,loc,minimum),available(w,loc),id,q);
 applyFreeChange(w,loc,s=>deposit(s,id,retained));
 if(q>retained)releaseGas(w,loc,id,q-retained);
}
export function planMaterialTransaction(stock:Ledger,inputs:Ledger,outputs:Ledger,retainReturn=true,policies?:Ledger){
 const work={...stock},vented:Ledger={};for(const [id,q] of Object.entries(inputs))withdraw(work,id,q);
 if(!retainReturn){for(const [id,q] of Object.entries(outputs)){
  const retained=storedOutputQuantity(policies,work,id,q);deposit(work,id,retained);if(q>retained)vented[id]=q-retained;
 }return {inputs:{...inputs},outputs:{},remaining:work,refund:{},vented};}
 return {inputs:{...inputs},outputs:{...outputs},remaining:work,refund:{...inputs},vented};
}
/** Reserve volume for either completion or cancellation of every outstanding
 * batch. Bounds aggregate by species before packing: no shell per hourly packet.
 * The check does not move material or create a second inventory. */
export function assertSharedContainment(w:World,onlyLocation?:string){
 for(const loc of onlyLocation?[onlyLocation]:Object.keys(w.inventories)){
  const future:Ledger={},refunds:Ledger={},outputs:Ledger={};
  for(const b of w.batches)if(b.location===loc&&(b.status??'running')==='running'){
   for(const id of new Set([...Object.keys(b.inputs),...Object.keys(b.outputs)]))if(isFluid(id)){
    // Source capture refunds go back to the atmosphere, not a local tank.
    const input=b.sourceInputs&&Object.values(b.sourceInputs).some(s=>s[id])?0:b.inputs[id]??0;
    add(future,id,Math.max(input,b.outputs[id]??0));add(refunds,id,input);add(outputs,id,b.outputs[id]??0);
   }
  }
  if(!Object.keys(future).length)continue;
  const projected={...available(w,loc)},policies=outputReserves(w,loc);
  for(const [id,q] of Object.entries(future)){
   const keep=policies[id];
   // Keep refunds possible even after other batches have filled the reserve.
   const amount=keep===undefined?q:(refunds[id]??0)+storedOutputQuantity(policies,projected,id,outputs[id]??0);
   deposit(projected,id,amount);
  }
 }
}
registerMaterialGuard(assertSharedContainment);

/** A shell target counts full and empty vessels. Retain only the empty-shell
 * shortfall after accounting for filled vessels left behind by this manifest. */
export function retainedEmptyShells(stock:Ledger,cargo:Ledger,id:string,floor:number){
 if(!tankMap[id])return floor;
 const filled=Object.entries(stock).reduce((n,[key,q])=>n+(key!==id&&tankInfo(key)?.design.id===id?Math.max(0,q-(cargo[key]??0)):0),0);
 return Math.max(0,floor-filled);
}
