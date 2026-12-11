import {recipes} from '../data/catalog';
import type {World} from './state';
import {add,type Ledger} from './exact';
export function queuedInputFloors(w:World,location:string):Ledger{
 const floors:Ledger={},supply=new Map<string,Ledger>();
 for(const b of w.batches){
  if(b.location!==location||!b.rootId||!['queued','running'].includes(b.status??'running'))continue;
  const future=supply.get(b.rootId)??{};supply.set(b.rootId,future);
  if(b.status==='queued')for(const [id,q] of Object.entries(b.inputPlan??{})){
   const supplied=Math.min(q,future[id]??0);add(future,id,-supplied);add(floors,id,q-supplied);
  }
  const outputs=b.status==='queued'?Object.fromEntries(Object.entries(recipes.find(r=>r.id===b.recipe)?.outputs??{}).map(([id,q])=>[id,q*b.count])):b.outputs;
  for(const [id,q] of Object.entries(outputs))add(future,id,q);
 }
 return floors;
}
/** Needed future feed outranks a surplus-disposal policy, including coproducts. */
export function queuedMaterialNeeds(w:World,location:string):Ledger{
 const needs:Ledger={};for(const b of w.batches)if(b.location===location&&b.status==='queued')for(const [id,q] of Object.entries(b.inputPlan??{}))add(needs,id,q);return needs;
}
