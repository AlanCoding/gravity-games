import { items,type Stock } from './catalog';
import { vaporElementForms,recoveredElementForms } from './forms';

function quantityOf(id:string,quantity:number) {
  const item=items[id];
  if(!item||item.populationGroup||item.kind==='living'||item.specialRule==='earth-economy'||!Number.isFinite(quantity)||quantity<=0||(item.discrete&&!Number.isSafeInteger(quantity)))throw new Error('Invalid recoverable Item quantity');
  return item;
}
/** Same composition projection for hot ablation and integrated cooled plasma recovery. */
export function elementalProducts(id:string,quantity:number,form:'vapor'|'recovered'):Stock {
  const item=quantityOf(id,quantity),forms=form==='vapor'?vaporElementForms:recoveredElementForms;
  return Object.fromEntries(Object.entries(item.composition).map(([element,fraction])=>{
    const output=forms[element];if(!items[output])throw new Error(`Missing physical form for ${element}`);
    return [output,quantity*item.kgPerUnit*fraction];
  }));
}
/** Terminal transformation AFTER a validated reentry mission; not a free deorbit action.
 * Models complete ablation into hot species. Oxidation, condensation, fallout and surviving
 * fragments need separate mass-balanced transitions. No atmospheric oxygen is invented.
 * Floating-point content helper; runtime applies through the precise ledger.
 */
export function settleCompleteAblation(source:Stock,atmosphere:Stock,id:string,quantity:number) {
  const products=elementalProducts(id,quantity,'vapor');
  if(!Number.isFinite(source[id])||source[id]<quantity)throw new Error('Unavailable reentry material');
  const remainingSource={...source,[id]:source[id]-quantity},remainingAtmosphere={...atmosphere};
  for(const [form,kg] of Object.entries(products)) {
    const previous=atmosphere[form]??0;
    if(!Number.isFinite(previous)||previous<0)throw new Error('Invalid atmosphere balance');
    remainingAtmosphere[form]=previous+kg;
  }
  return {source:remainingSource,atmosphere:remainingAtmosphere};
}
/** Failure alone changes the Item form in the same orbit; it does not deorbit anything. */
export function breakEquipment(stock:Stock,id:string,quantity:number):Stock {
  const item=quantityOf(id,quantity),broken=item.wear?.brokenItem??item.endOfLife?.brokenItem;
  if(!broken||!Number.isFinite(stock[id])||stock[id]<quantity)throw new Error('Unavailable breakable equipment');
  if(!Number.isFinite(stock[broken]??0)||(stock[broken]??0)<0||(item.discrete&&(!Number.isSafeInteger(stock[id])||!Number.isSafeInteger(stock[broken]??0))))throw new Error('Invalid equipment inventory');
  return {...stock,[id]:stock[id]-quantity,[broken]:(stock[broken]??0)+quantity};
}
