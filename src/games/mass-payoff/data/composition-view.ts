import { items,locations,economy,recipes,type Recipe } from './catalog';
import { populationScenario } from './population';

/** Read-only chart projection. Mass is expressed in kg, just as in the runtime. */
export type MassView=Record<string,number>;
export const massUnitsPerKg=1;
function decimalRatio(value:number):[number,number] {
  if(!Number.isFinite(value)||value<0)throw new Error('Invalid nonnegative decimal');
  const [mantissa,exp='0']=String(value).split('e'),[whole,fraction='']=mantissa.split('.');
  const digits=Number(whole+fraction),places=fraction.length-Number(exp);
  return places>=0?[digits,10**Number(places)]:[digits*10**Number(-places),1];
}
export function quantityMass(id:string,quantity:number):number {
  const item=items[id];if(!item)throw new Error('Unknown Item');
  const [q,qd]=decimalRatio(quantity),[mass,md]=decimalRatio(item.kgPerUnit);
  return q*mass*massUnitsPerKg/(qd*md);
}
export function initialMassView(locationId:string):MassView {
  const location=locations.find(l=>l.id===locationId);if(!location)throw new Error('Unknown location');
  const result:MassView=Object.fromEntries(Object.entries(location.initialInventoryKg).map(([id,kg])=>[id,kg*massUnitsPerKg]));
  if(locationId==='earth')for(const stock of [economy.startingInventory,populationScenario.initialEarthInventory])for(const [id,q] of Object.entries(stock))result[id]=(result[id]??0)+quantityMass(id,q);
  return result;
}
export function elementalMassView(stock:MassView):MassView {
  const result:MassView={};
  for(const [id,mass] of Object.entries(stock)) {
    if(!items[id]||mass<0)throw new Error('Invalid mass view');
    // Normalize catalog fractions; assign display rounding to the largest component.
    const weights=Object.entries(items[id].composition).map(([element,f])=>{
      const [n,d]=decimalRatio(f);return {element,weight:n*10**18/d};
    }).sort((a,b)=>a.weight>b.weight?-1:a.weight<b.weight?1:0);
    const total=weights.reduce((sum,x)=>sum+x.weight,0);if(total===0)throw new Error('Empty composition');
    let assigned=0;
    for(const {element,weight} of weights) {
      const part=mass*weight/total;result[element]=(result[element]??0)+part;assigned+=part;
    }
    result[weights[0].element]=(result[weights[0].element]??0)+mass-assigned;
  }
  return result;
}
export function compositionSlices(stock:MassView,ignored:ReadonlySet<string>=new Set()) {
  const entries=Object.entries(stock).filter(([,mass])=>mass>0);
  const total=entries.reduce((sum,[,mass])=>sum+mass,0);
  const shown=entries.filter(([id])=>!ignored.has(id));
  const visible=shown.reduce((sum,[,mass])=>sum+mass,0);
  return {total,visible,hidden:total-visible,slices:shown.sort((a,b)=>a[1]>b[1]?-1:a[1]<b[1]?1:a[0].localeCompare(b[0])).map(([id,mass])=>({id,mass,fraction:visible?Number(mass*1_000_000_000/visible)/1e9:0}))};
}
export function recipeLinks(id:string) {
  const item=items[id];if(!item)throw new Error('Unknown Item');
  const pure=Object.entries(item.composition).find(([,fraction])=>fraction===1)?.[0];
  return {
    produces:recipes.filter(r=>id in r.outputs),
    consumes:recipes.filter(r=>id in r.inputs||(item.kind==='material-form'&&pure&&pure in r.elementInputs)),
    uses:recipes.filter(r=>r.uses.some(u=>u.kind==='use-item'?u.item===id:item.provides.some(p=>p.function===u.function))),
    supports:recipes.filter(r=>r.subjectItem===id),
  };
}
/** Material-only preview for one batch. It deliberately makes no claim about operating capacity. */
export function materialShortfalls(recipe:Recipe,stock:MassView) {
  const available={...stock},missing:{label:string;mass:number}[]=[];
  for(const [id,q] of Object.entries(recipe.inputs)) {
    const needed=quantityMass(id,q),have=available[id]??0;
    if(needed>have)missing.push({label:items[id].name,mass:needed-have});
    available[id]=have>needed?have-needed:0;
  }
  for(const [element,kg] of Object.entries(recipe.elementInputs)) {
    const [n,d]=decimalRatio(kg);let needed=n*massUnitsPerKg/d;
    for(const id of Object.keys(available))if(items[id].kind==='material-form'&&items[id].composition[element]===1) {
      const take=available[id]<needed?available[id]:needed;available[id]-=take;needed-=take;
    }
    if(needed)missing.push({label:`${element} in pure forms`,mass:needed});
  }
  return missing;
}
