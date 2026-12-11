import { items, type Recipe, type Stock } from './catalog';
/** Composition equivalence does not make compounds or equipment eligible as pure feed. */
export function isPureForm(itemId:string,element:string):boolean {
  const item=items[itemId];
  return !!item && item.kind==='material-form' && !item.discrete &&
    Object.keys(item.composition).length===1 && item.composition[element]===1;
}
/** Resolve selectors into concrete debits; exact-form requirements are allocated first. */
export function resolveRecipeInputs(recipe:Pick<Recipe,'inputs'|'elementInputs'>,available:Stock):Stock {
  const remaining={...available}, debits:Stock={};
  for(const [id,q] of Object.entries(available))if(!items[id]||!Number.isFinite(q)||q<0)throw new Error('Invalid inventory');
  const take=(id:string,q:number)=>{
    if(!items[id]||!Number.isFinite(q)||q<0||(remaining[id]??0)<q)throw new Error(`Insufficient material: ${id}`);
    remaining[id]=(remaining[id]??0)-q;debits[id]=(debits[id]??0)+q;
  };
  for(const [id,q] of Object.entries(recipe.inputs))take(id,q);
  for(const [element,kg] of Object.entries(recipe.elementInputs)) {
    if(!Number.isFinite(kg)||kg<0)throw new Error('Invalid element requirement');
    let missing=kg;
    for(const id of Object.keys(remaining).sort())if(isPureForm(id,element)&&missing>0) {
      const amount=Math.min(missing,remaining[id]*items[id].kgPerUnit);
      take(id,amount/items[id].kgPerUnit);missing-=amount;
    }
    if(missing>0)throw new Error(`Insufficient pure ${element}`);
  }
  return debits;
}
