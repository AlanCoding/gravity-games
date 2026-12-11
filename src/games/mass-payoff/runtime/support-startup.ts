import {items,recipes,locations,type Recipe,type Stock} from '../data/catalog';
import {defaultElementForms} from '../data/forms';
import {runtimeOffers,tankMap,isFluid} from './content';
import {exact,add,Q,type Ledger} from './exact';

/** Give construction the same planning interval as the longest selected process.
 * All work and energy are preserved. Repair remains prompt; no recipe is sped up. */
export function supportProcess(r:Recipe,cadenceDays:number):Recipe {
  if(!r.id.startsWith('build-')||!r.uses.some(u=>u.kind==='require-function'&&u.function==='construction'))return r;
  const durationSeconds=Math.max(r.durationSeconds,cadenceDays*86400),scale=r.durationSeconds/durationSeconds;
  return {...r,durationSeconds,uses:r.uses.map(u=>u.kind==='require-function'&&['construction','electric-power','heat-rejection'].includes(u.function)?{...u,amount:u.amount*scale}:u)};
}
export const supportCadence=(rates:Stock)=>Math.ceil(Math.max(...Object.keys(rates).map(id=>recipes.find(r=>r.id===id)!.durationSeconds/86400)));
/** Reachability is a property of this startup calculation, never an Item class.
 * Working machines are separately supplied. Waste produced only by occupancy or
 * wear is not a prerequisite for starting that occupancy/maintenance cycle. */
function reachableFeeds(location:string){
  const reachable=new Set(Object.keys(runtimeOffers));
  for(const id of Object.keys(locations.find(l=>l.id===location)!.initialInventoryKg))reachable.add(id);
  for(let pass=0;pass<recipes.length;pass++){
    let changed=false;
    for(const r of recipes){
      if(r.subjectItem||r.emits.length||Object.keys(r.inputs).some(id=>items[id]?.populationGroup||id.startsWith('broken-')))continue;
      if(!Object.keys(r.inputs).every(id=>reachable.has(id))||!Object.keys(r.elementInputs).every(el=>[...reachable].some(id=>items[id]?.kind==='material-form'&&items[id].composition[el]===1)))continue;
      for(const id of Object.keys(r.outputs))if(!reachable.has(id)){reachable.add(id);changed=true;}
    }if(!changed)break;
  }
  return reachable;
}
const reachability=new Map<string,Set<string>>();
export function startupBounds(rates:Stock,location='earth',processFor?:(r:Recipe)=>Recipe,reserveDays?:number){
  if(!reachability.has(location))reachability.set(location,reachableFeeds(location));
  const reachable=reachability.get(location)!;
  const cadence=supportCadence(rates),processes=Object.keys(rates).map(id=>{const r=recipes.find(r=>r.id===id)!;return processFor?processFor(r):supportProcess(r,cadence);});
  // Replacement -> recovery -> refining -> manufacturing -> replacement. Sum
  // the longest latency in each actual process stage, plus one daily dispatch
  // boundary per stage. This is an explicit conservative pipeline envelope.
  // A declared residence delay can exceed the throughput-encoding duration.
  // Keep the latter as a conservative lower bound for buffer sizing only.
  const latency=(r:Recipe)=>Math.max(r.durationSeconds,r.processingDelaySeconds??0);
  const stages:Record<string,number>={};
  for(const r of processes){const stage=r.subjectItem?'occupancy':r.emits.length?'services':r.id.startsWith('build-')?'assembly':r.id.startsWith('recover-')?'recovery':r.id.startsWith('plasma-')?'separation':'manufacturing';stages[stage]=Math.max(stages[stage]??0,latency(r)/86400);}
  const pipelineDays=reserveDays??Math.ceil(Object.values(stages).reduce((n,d)=>n+d+1,0));
  const buffer:Ledger={},unseeded:string[]=[];
  for(const r of processes){
    const batches=Number(Math.ceil(rates[r.id]*(pipelineDays+latency(r)/86400))+2);
    for(const [id,q] of Object.entries(r.sourceAtmosphere?{}:r.inputs)){
      if(reachable.has(id)&&(!/^((plasma-arc|recover|sort)-)/.test(r.id)||(locations.find(l=>l.id===location)!.initialInventoryKg[id]??0)>0))add(buffer,id,exact(q)*batches);
      else if(!unseeded.includes(id))unseeded.push(id);
    }
    for(const [el,q] of Object.entries(r.elementInputs)){const id=defaultElementForms[el];if(reachable.has(id))add(buffer,id,exact(q)*batches);else if(!unseeded.includes(id))unseeded.push(id);}
  }
  // Bound every species separately, including in-flight process output and two
  // dispatch bursts. Round shells up, then keep one empty replacement per species.
  const peak={...buffer};
  for(const r of processes)for(const [id,q] of Object.entries(r.outputs))if(isFluid(id))
    add(peak,id,exact(q)*Number(Math.ceil(rates[r.id]*(pipelineDays+latency(r)/86400))+2));
  // Outstanding material is pooled by species; an hourly admission does not
  // require its own return/output shell. Size the aggregate capacity envelope.
  const containment:Ledger={};
  for(const [id,q] of Object.entries(peak))if(isFluid(id)&&q>0){
   const designs=Object.values(tankMap).filter(d=>d.capacity[id]>0&&!d.id.includes('tank')&&d.id!=='reservoir');
   const best=designs.sort((a,b)=>Math.ceil(q/a.capacity[id])*a.shellKg-Math.ceil(q/b.capacity[id])*b.shellKg)[0];
   if(!best)throw new Error(`No support containment for ${id}`);
   add(containment,best.id,Math.ceil(q/best.capacity[id]));
  }
  const shells=Object.values(containment).reduce((n,q)=>n+q,0);
  return {buffer,unseeded,pipelineDays,cadence,shells,shellQuantity:shells*Q,containment,stages};
}
