/** A paid late-campaign capacity preset. Ordinary inventory Targets, purchase
 * policies and route fleet settings; no special dispatch or production rules. */
import {makeTarget} from './targets';
import {setSupply} from './supply';
import type {World} from './state';
export function configureEarthLogistics(w:World){
 const plan=w.locationPlans?.earth,upstream=w.schedules.find(s=>s.name==='Growth · LEO freight and propellant'),ferry=w.schedules.find(s=>s.name==='Growth · ship delivery');
 if(!plan||!upstream||!ferry?.target)throw new Error('Configure Earth shipping and Mars freight first');
 const stock={'online-solar-array':50000000,'online-radiator':20000000,'solar-array':1000000,radiator:1000000,'refurbishment-bay':250,'repair-unit':400,robot:20000,'launch-pad':100};
 const name='Earth freight capacity',old=plan.targets.find(t=>t.name===name);
 if(old){old.composition={...stock};old.mode={kind:'Maintain',scale:1};old.enabled=true;}
 else plan.targets.unshift(makeTarget(w,name,stock,{kind:'Maintain',scale:1}));
 for(const [item,target] of Object.entries({'solar-array':1000000,radiator:1000000,'refurbishment-bay':250,'repair-unit':400,robot:20000,'launch-pad':100}))setSupply(w,{kind:'purchase',item,target,cashFloor:1e9});
 for(const p of w.supplyPolicies??[])if(p.kind==='fill'&&p.location==='earth'&&['liquid-oxygen','methane'].includes(p.material))p.lanes=400;
 upstream.fleetLimit=128;
 ferry.target.mode={kind:'Maintain',scale:1};ferry.target.composition={starbarge:256};
 plan.executor.next=w.time;
}
