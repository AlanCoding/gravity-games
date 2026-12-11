/** Derived priority floors, not another inventory or a claim on idle workers. */
import {queuedInputFloors} from './queued-plan';
export {queuedInputFloors} from './queued-plan';
import {available,type World} from './state';
import {type Ledger} from './exact';
import {contents} from './materials';
import {tankInfo} from './content';
export function assertQueuedInputs(w:World,location:string,inputs:Ledger,purchases:Ledger={}){
 const floors=queuedInputFloors(w,location),free=available(w,location);
 for(const [id,q] of Object.entries(inputs))if((floors[id]??0)>0&&q>Math.max(0,contents(free,id)+(purchases[id]??0)-floors[id])+1e-8)throw new Error(`Queued construction has priority for ${id}`);
}
/** Shipping exact tank Items may require retaining a whole vessel for a feed floor. */
export function queuedCargoHolds(w:World,location:string,stock:Ledger):Ledger{
 const floors=queuedInputFloors(w,location),holds:Ledger={};
 for(const [id,q] of Object.entries(stock)){
  const t=tankInfo(id),material=t?.fill?t.material:id,unit=t?.fill??1;
  const need=floors[material]??0;if(need<=0)continue;
  const count=Math.min(q,t?.fill?Math.ceil(need/unit):need);holds[id]=count;floors[material]=Math.max(0,need-count*unit);
 }
 return holds;
}
