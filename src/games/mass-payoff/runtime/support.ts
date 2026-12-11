import {enableSupportProcesses,locationItem} from './automation';
/** One local support program over the ordinary inventory. No certificate floors. */
import {items,earthRetirementOutputs} from '../data/catalog';
import {Q,exact,add,min,type Ledger} from './exact';
import {type World,type HumanSupport,DAY,log,registerPopulationGuard} from './state';
import {tankInfo} from './content';
import {deposit,ledgerMass} from './materials';
import {humanProgram,assessPopulation,additionalCapacity,residents,incoming,obligations,populationSize,residentTypes,HOUR} from './human-capacity';
import {supportBlueprint as legacyBlueprint,validateSupportCertificates as validateLegacy} from './legacy-support';
export {humanProgram,assessPopulation,additionalCapacity,residents,incoming,obligations,populationSize};
// Historical reference tooling only. Runtime UI never multiplies this template.
export function supportBlueprint(loc='earth',group='person',_version=3){const p=humanProgram(loc,{[group]:1000});return {...p,plan:{location:loc,installation:p.installation,batchesPerDay:p.rates,habitatClaims:[]},transferPowerW:0,notes:['Current shared online capacity, not a population-block allocation.']};}

export function activateSupport(w:World,loc:string,step=w.productionStep??HOUR):HumanSupport {
 if(step<=0||step>DAY||DAY%step)throw new Error('Production step must divide one day');
 return w.humanSupport[loc]??= {version:1,step,next:w.time+step,carries:{},target:{},maintenance:{},cycles:0};
}
export function supportResidents(w:World,loc:string,count:number,group='person') {
 if(count<=0)throw new Error('Choose a positive whole resident count');
 if(loc!=='earth')throw new Error('Colony residents arrive through supported transport; capacity needs no certificate');
 const p=obligations(w,loc);add(p,group,count*Q);
 if(p[group]>(w.inventories[loc][group]??0))throw new Error('Not enough residents at this location');
 const a=assessPopulation(w,loc,p);if(!a.feasible)throw new Error(a.blockers[0]);
 const s=activateSupport(w,loc);add(s.target,group,count*Q);enableSupportProcesses(w,loc);
 log(w,`Independent support at ${loc}: ${populationSize(s.target)/Q} residents, one shared inventory.`);
}
/** Deprecated command adapter for historical campaign scripts, not block storage. */
export function certifySupport(w:World,loc:string,blocks=1,group='person') {
 if(loc==='earth')supportResidents(w,loc,blocks*1000,group);
 else{const p=obligations(w,loc);add(p,group,blocks*1000*Q);const a=assessPopulation(w,loc,p);if(!a.feasible)throw new Error(a.blockers[0]);activateSupport(w,loc);}
}
export function supportDeficits(w:World,loc:string,blocks:number,group='person') {
 const p=obligations(w,loc);add(p,group,blocks*1000*Q);const a=assessPopulation(w,loc,p);
 return {...a,blueprint:{...a.program,notes:['Shared local capacity; quantities are not population-block allocations']}};
}
export function admissionCapacity(w:World,loc:string,group:string){return additionalCapacity(w,loc,group,group!=='person-true-believer').additional*Q;}
export function admitResidents(w:World,loc:string,_group:string,_quantity:number){activateSupport(w,loc);}

/** Legacy outputs drain only; new support work uses the common ProcessBatch scheduler. */
export function completeSupportBatches(w:World){
 for(const b of w.legacyBatches)if(b.due<=w.time)for(const [id,q] of Object.entries(b.outputs))deposit(w.inventories[b.location],id,q);
 w.legacyBatches=w.legacyBatches.filter(b=>b.due>w.time);
}
export function advanceSupport(w:World){
 completeSupportBatches(w);
 for(const [loc,s] of Object.entries(w.humanSupport))if(s.next<=w.time){enableSupportProcesses(w,loc);s.next=Math.floor(w.time/s.step+1)*s.step;s.cycles++;}
}
export function assertHumanSafety(w:World){
 if(w.gameOver)return;
 for(const loc of Object.keys(w.humanSupport)){
  const p=obligations(w,loc);if(!populationSize(p))continue;
  const assessment=assessPopulation(w,loc,p,!w.humanSupport[loc]?.provisional);if(!assessment.feasible)throw new Error(`Human capacity at ${loc}: ${assessment.blockers[0]}`);
  for(const id of Object.keys(assessment.program.rates)){const r=assessment.program.processes[id];if(!r.subjectItem)continue;const c=w.locationItems[`${loc}|${r.subjectItem}`];if(c&&(!c.autoEnabled||c.processes.some(row=>row.recipe===id&&!row.enabled)))throw new Error('Living processes remain active');}
  const repair=locationItem(w,loc,'online-repair-bot');if(!repair.autoEnabled||!repair.processes.some(r=>r.recipe==='maintain-infrastructure'&&r.enabled))throw new Error('Human capacity requires supplied automatic maintenance');
 }
}
registerPopulationGuard((before,after)=>{if(after.time!==before.time||after.gameOver)return;if(after.version>=2&&Object.keys(after.humanSupport).length)assertHumanSafety(after);});

export function retireLegacy(w:World){
 if(w.cash===null)throw new Error('Money is already retired');
 if(populationSize(incoming(w,'mars')))throw new Error('Complete resident transit and reanimation before retirement');
 for(const group of residentTypes)if((w.humanSupport.earth?.target[group]??0)!==(w.inventories.earth[group]??0))throw new Error(`Independent support does not cover every ${group}`);
 assertHumanSafety(w);
 add(w.inventories.earth,'earth-economy',-Q);
 const out:Ledger=Object.fromEntries(Object.entries(earthRetirementOutputs).map(([id,q])=>[id,exact(q)]));out['civilization-rubble']+=exact(items['earth-economy'].kgPerUnit)-ledgerMass(out);
 for(const [id,q] of Object.entries(out))add(w.inventories.earth,id,q);
 w.cash=null;w.endings['money-retired']=w.time;log(w,'Money Retired. Convergent instrumentality has made the accountant redundant. They are taking up poetry.');
}
export function migrateHumanSupport(w:World){
 w.humanSupport??={};w.legacyBatches??=[];
 if(w.supports.length){
  validateLegacy(w);
  for(const old of w.supports){
   const s=activateSupport(w,old.location);
   if(old.location==='earth')for(const [id,q] of Object.entries(old.population))add(s.target,id,q);
   for(const p of old.pending)w.legacyBatches.push({location:old.location,recipe:'legacy-completion',due:p.due,outputs:{...p.outputs}});
   const group=Object.keys(old.population)[0],blocks=Number(old.detail.split(' ')[0]),bp=legacyBlueprint(old.location,group,old.version);
   for(const [id,q] of Object.entries(bp.installation))if(items[id].lifetimeDays&&items[id].endOfLife&&!items[id].wear){
    const quantity=id==='industrial-vessel'?Object.entries(old.floors).reduce((n,[key,v])=>n+(tankInfo(key)?.design.id===id?v:0),0):old.floors[id]??0;
    if(quantity)(s.legacyWear??=[]).push({item:id,quantity,rate:q*blocks,carry:(old.carries[`wear:${id}`]??0)*DAY,life:Number(items[id].lifetimeDays!)*DAY});
   }
   for(const [id,q] of Object.entries(old.carries))if(id.startsWith('wear:')){if(items[id.slice(5)]?.wear)add(s.maintenance,id.slice(5),q*DAY);}else add(s.carries,id,q*DAY);
   s.next=min(s.next,old.next);s.cycles+=old.cycles;
   // Old protected stock was maintained by pooled retirement, with no age
   // cohorts. Keep its retirement progress; do not fabricate new full lifetimes.
  }
  w.supports=[];
 }
 w.version=3;
}
export function validateSupportCertificates(w:World){
 if(w.version===1){validateLegacy(w);return;}
 if(w.supports.length)throw new Error('Legacy support allocation in a new save');
 for(const [loc,s] of Object.entries(w.humanSupport)){
  if(!w.inventories[loc]||s.version!==1||s.step<=0||s.step>DAY||DAY%s.step||s.next<w.time||typeof s.cycles!=='number'||s.cycles<0)throw new Error('Invalid location support state');
  for(const [id,q] of Object.entries(s.target))if(!residentTypes.includes(id as typeof residentTypes[number])||q<0||q%Q||loc!=='earth'||q>(w.inventories.earth[id]??0))throw new Error('Invalid independence target');
  for(const ledger of [s.carries,s.maintenance])for(const q of Object.values(ledger))if(typeof q!=='number'||q<0)throw new Error('Invalid support progress');
  for(const c of s.legacyWear??[])if(!items[c.item]?.endOfLife||[c.quantity,c.rate,c.carry,c.life].some(q=>typeof q!=='number'||q<0)||c.rate===0||c.life===0)throw new Error('Invalid legacy maintenance phase');
 }
 if(!Object.values(w.humanSupport).some(s=>s.provisional))assertHumanSafety(w);
}
// Kept for old importing tools; receiving vessels are still physical whole Items.
export {supportShellRequirement} from './legacy-support';
