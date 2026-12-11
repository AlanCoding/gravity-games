import { items,recipes,locations,type Stock } from './catalog';
import { auditSupportRates,type SupportPlan } from './closed-support';

const manufacturing:Record<string,string>={'power-electronics':'make-power-electronics',food:'grow-food',electronics:'make-electronics',steel:'make-steel',polymer:'make-polymer',textiles:'make-textiles','medical-supplies':'make-medical-supplies','precision-parts':'make-precision-parts','liquid-water':'melt-water',water:'make-water'};
/** Constructs one deliberately overprovisioned local 1,000-person rate example.
 * This is engineering tooling, not a player optimizer or a batch execution certificate.
 */
export function referenceSupportPlan(locationId='earth',includeRobotPower=true):SupportPlan {
  const location=locations.find(l=>l.id===locationId);
  if(!location||location.solarAvailability<=0)throw new Error('Reference requires solar availability');
  const installation:Stock={person:1000,biomatter:10,'standard-habitat':12,'information-hub':12,'service-robot':12,
    'civil-services-complex':2,'food-bioreactor':2,'chemical-plant':2,factory:2,'chip-fab':2,refinery:2,'plasma-arc-plant':2,
    robot:10,'solar-array':1e6,radiator:2e5};
  let plan:SupportPlan={location:locationId,installation,batchesPerDay:{},habitatClaims:[
    {habitatItem:'standard-habitat',occupantItem:'person',quantity:1000},
    {habitatItem:'standard-habitat',occupantItem:'biomatter',quantity:10},
  ]};
  const add=(stock:Stock,id:string,q:number)=>{stock[id]=(stock[id]??0)+q;};
  for(let pass=0;pass<100;pass++) {
    const rates:Stock={'support-person':1000,'support-biomatter':10,'operate-standard-habitat':11,'provide-local-information':11,'provide-civil-services':1};
    const worn:Stock={};
    for(const [id,q] of Object.entries(installation)) {
      const item=items[id];
      if(item.wear) {
        const rate=q/(item.wear.activeUseSeconds/86400);
        add(worn,id,-rate);add(worn,item.wear.brokenItem,rate);add(rates,`repair-${id}`,rate);
      } else if(item.endOfLife&&item.lifetimeDays) {
        const rate=q/item.lifetimeDays,build=recipes.find(r=>r.id===`build-${id}`)!;
        add(worn,id,-rate);add(worn,item.endOfLife.brokenItem,rate);
        add(rates,build.id,rate/build.outputs[id]);add(rates,`recover-${item.endOfLife.brokenItem}`,rate);
      }
    }
    // Expand only manufactured intermediates and waste treatment, leaving pure forms
    // for the audit's real-form matching. The chosen manufacturing graph is acyclic.
    for(let layer=0;layer<30;layer++) {
      const net={...worn};
      for(const [id,rate] of Object.entries(rates)) {
        const recipe=recipes.find(r=>r.id===id)!;
        for(const [item,q] of Object.entries(recipe.inputs))add(net,item,-q*rate);
        for(const [item,q] of Object.entries(recipe.outputs))add(net,item,q*rate);
      }
      let changed=false;
      for(const [id,q] of Object.entries(net)) {
        if(q<-1e-9&&manufacturing[id]) {
          const recipe=recipes.find(r=>r.id===manufacturing[id])!;
          add(rates,recipe.id,-q/recipe.outputs[id]);changed=true;
        } else if(q>1e-9) {
          const arc=recipes.find(r=>r.id===`plasma-arc-${id}`);
          if(arc){add(rates,arc.id,q/arc.inputs[id]);changed=true;}
        }
      }
      if(!changed)break;
    }
    plan={...plan,batchesPerDay:rates};
    const audit=auditSupportRates(plan,includeRobotPower);
    let changed=false;
    const grow=(id:string,needed:number)=>{
      if(needed>(installation[id]??0)*(1+1e-10)){installation[id]=needed;changed=true;}
    };
    for(const [id,use] of Object.entries(audit.equipmentUse))if(items[id].kind==='equipment')grow(id,items[id].discrete?Math.ceil(use*1.25)+1:use*1.25);
    grow('robot',Math.ceil((audit.requiredFunctions.construction??0)*86400/100*1.25)+1);
    grow('solar-array',Math.ceil((audit.requiredFunctions['electric-power']??0)/(200*location.solarAvailability/location.solarDistanceAu**2)*1.25));
    grow('radiator',Math.ceil((audit.requiredFunctions['heat-rejection']??0)/200*1.25));
    if(!changed)return plan;
  }
  throw new Error('Reference capacity iteration did not converge');
}
