import {spacecraft} from '../data/catalog';
import {configureLocationIndustry,configureHumanTarget,targetSupport,targetAmounts,createReserve,linkTargets} from './targets';
import {passengerTemplate} from './awake-transit';
import {newSchedule,cargoAllowance} from './transport';
import {setRouteTarget} from './route-targets';
import {setSupply} from './supply';
import {type World,DAY} from './state';
/** Two explicit finite routes, with supported orbital layover rather than hibernation. */
export function configurePassengerService(w:World,count:number,days=400,releaseAt=Math.ceil((w.time+30*DAY)/(780*DAY))*780*DAY){
 if(!targetSupport(w,'mars'))throw new Error('Prepare a Mars human target first');
 if(!w.locationPlans?.leo){configureLocationIndustry(w,'leo');w.locationPlans!.leo.targets=[];}
 configureHumanTarget(w,'leo',Math.max(count,targetSupport(w,'leo')?.support?.population??0));
 const ids:string[]=[];
 for(const [origin,destination] of [['earth','leo'],['leo','mars']]){
  const t=passengerTemplate(w,count,origin==='earth'?30:days),id=newSchedule(w,{origin,destination,craft:'starbarge',returnToOrigin:false,cargo:{},buyInputs:origin==='earth'},[],'interval');
  const s=w.schedules.find(s=>s.id===id)!;s.name=`Awake passengers · ${origin} → ${destination}`;s.fleetLimit=Math.max(32,count);s.interval=DAY;s.priority=500;setRouteTarget(w,id,t);ids.push(id);
 }
 // A location reserve protects the onward kit while tankers stage it. The
 // first passenger leg inherits the claim, then passes it on at actual arrival.
 const onward=w.schedules.find(s=>s.id===ids[1])!,reserved=targetAmounts(onward.target!);
 delete reserved['person-true-believer'];delete reserved['passenger-cabin'];
 const limit=cargoAllowance(onward.plan,releaseAt);
 if(limit<=0)throw new Error('No spacecraft payload is feasible at this departure date');
 // Protect one full spacecraft fuel load, allowing late departure penalties
 // without silently extending the journey or spending the passenger food margin.
 // Later flights can also use unreserved fuel from the standing tanker route.
 Object.assign(reserved,spacecraft.find(c=>c.id===onward.plan.craft)!.propellantCapacityKg);
 reserved.starbarge=1;
 const reserveId=createReserve(w,'leo','Passenger departure stock',reserved,releaseAt);
 linkTargets(w,reserveId,w.schedules.find(s=>s.id===ids[0])!.target!.id);
 linkTargets(w,w.schedules.find(s=>s.id===ids[0])!.target!.id,onward.target!.id);
 // The existing freight route replenishes onward provisions above the orbital
 // living reserve. These remain ordinary destination inventory targets.
 const freight=passengerProvisionFreight(w,count,days);if(freight)freight.schedule.rules=freight.rules;
 // Ordinary standing purchases/fills supply the embarkation location.
 const template=targetAmounts(passengerTemplate(w,count,days));
 for(const [item,target] of Object.entries(template))if(!['person-true-believer','oxygen-gas'].includes(item))setSupply(w,{kind:'purchase',item,target,cashFloor:1e8});
 const oxygen=template['oxygen-gas'];setSupply(w,{kind:'purchase',item:'gas-vessel',target:template['gas-vessel']+Math.ceil(oxygen/13.1),cashFloor:1e8});
 setSupply(w,{kind:'fill',location:'earth',design:'gas-vessel',material:'oxygen-gas',target:oxygen,batchKg:1310,lanes:10,buy:true});
 return ids;
}

/** Prefill existing freight, leaving the passenger route finite and independent. */
export function passengerProvisionFreight(w:World,count:number,days=400){
 const schedule=w.schedules.find(s=>s.enabled&&!s.target&&s.plan.origin==='earth'&&s.plan.destination==='leo');if(!schedule)return undefined;
 const support=targetSupport(w,'leo');if(!support)return undefined;
 const reserve=targetAmounts(support),provisions=Object.fromEntries(Object.entries(passengerTemplate({...w},count,days).composition).map(([id,q])=>[id,q*count])),rules=schedule.rules.map(r=>({...r}));
 for(const item of ['food','liquid-water','oxygen-gas','gas-vessel']){const target=(reserve[item]??0)+provisions[item],row=rules.find(r=>r.item===item);if(row){row.target=Math.max(row.target??0,target);row.priority=Math.max(row.priority,3001);}else rules.push({item,target,priority:3001});}
 return {schedule,rules};
}
