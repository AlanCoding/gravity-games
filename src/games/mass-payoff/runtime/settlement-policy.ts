/** Goal automation uses the same capacity queries, passenger batches and routes
 * as manual play. No resident credit or survival exemption. */
import {type World,DAY,available,atomic} from './state';
import {robotCount} from './pools';
import {humanProgram,assessPopulation,obligations,residents,populationSize} from './human-capacity';
import {prepareCrew,wakeCrew,reservedPassengers} from './crew';
import {transitBom,tankInfo,tankMap} from './content';
/** Optional goal policy leaves a small startup buffer and idle capacity; this
 * does not reserve inventory or prevent a manual operation from using it. */
export function firstAdmissionAllowance(w:World,loc:string){
 const goal=w.locationItems[`${loc}|robot`]?.construction?.settlementTarget;
 if(loc!=='mars'||!goal||!(w.inventories.mars['chip-fab']??0)||populationSize(obligations(w,loc)))return {equipment:{},materials:{}} as {equipment:Record<string,number>;materials:Record<string,number>};
 const p=humanProgram(loc,{'person-true-believer':Math.min(1000,goal)},w.inventories[loc]);
 // Preserve admission supplies, not upstream feed needed to make those supplies.
 const materials=Object.fromEntries(Object.entries(p.buffer).filter(([id])=>['oxygen-gas','hydrogen-gas','nitrogen-gas','polymer','red-phosphorus','food','liquid-water','medical-supplies','steel','electronics','textiles','precision-parts'].includes(id)));
 return {equipment:p.installation,materials};
}
export function planSettlement(w:World,loc:string,ensure:(id:string,target:number)=>boolean){
 const p=w.locationItems['mars|robot']?.construction,goal=p?.settlementTarget;if(!p?.enabled||!goal||!(w.inventories.mars['chip-fab']??0))return;
 const wave=populationSize(obligations(w,'mars'))<1000?1000:Math.max(1000,Math.floor(robotCount(w.inventories.mars)*2));
 const target=Math.min(goal,populationSize(obligations(w,'mars'))+wave),batch=Math.min(10000,Math.max(1,Math.floor(robotCount(w.inventories.earth)/4)));
 const wakeLanes=Math.max(10,Math.ceil(Math.min(goal,wave)/365));
 if(loc==='mars'){
  const program=humanProgram('mars',{'person-true-believer':target},w.inventories.mars);
  for(const [id,n] of Object.entries(program.installation)){
   const filled=tankMap[id]?Object.entries(w.inventories[loc]).reduce((n,[k,q])=>n+(k!==id&&tankInfo(k)?.design.id===id?q:0),0):0;
   ensure(id,Math.max(0,n-filled));
  }
  for(const [id,n] of Object.entries(program.buffer)){
   if(w.gasPolicies?.mars?.[id]!==undefined)w.gasPolicies.mars[id]=Math.max(w.gasPolicies.mars[id]!,n*1.1);
   ensure(id,n);
  }
  ensure('online-service-robot',(program.installation['online-service-robot']??0)+wakeLanes);ensure('reanimation-chamber',wakeLanes);ensure('medical-supplies',wakeLanes*2);
  const awake=Math.min(wakeLanes,w.inventories.mars['transit-true-believer']??0,available(w,'mars')['online-service-robot']??0,available(w,'mars')['reanimation-chamber']??0);
  if(awake>0)try{atomic(w,d=>wakeCrew(d,'mars','transit-true-believer',Math.floor(awake)));}catch(e){p.blockers.passengers=(e as Error).message;}
 }else if(loc==='earth'){
  ensure('online-service-robot',batch);for(const [id,q] of Object.entries(transitBom))ensure(id,q*batch);ensure('medical-supplies',batch*2);
  if(Math.floor(w.time/DAY)%7)return;
  const people=populationSize(residents(w,'mars')),remaining=goal-people-reservedPassengers(w,'person-true-believer');
  if(remaining<=0)return;
  let lo=0,hi=Math.floor(Math.min(batch,remaining));const base=obligations(w,'mars');
  while(lo<hi){const n=Math.ceil((lo+hi)/2),desired={...base,'person-true-believer':(base['person-true-believer']??0)+n};if(assessPopulation(w,'mars',desired,false).feasible)lo=n;else hi=n-1;}
  const count=lo;if(!count)return;
  try{atomic(w,d=>prepareCrew(d,'person-true-believer',count));
   for(const s of w.schedules.filter(s=>s.name.startsWith('Mars supply'))){let row=s.rules.find(r=>r.item==='transit-true-believer');if(!row){row={item:'transit-true-believer',target:goal-people,priority:3000};s.rules.push(row);}row.target=goal-people;}
  }catch(e){p.blockers.passengers=(e as Error).message;}
 }
}
