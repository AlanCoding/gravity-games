/** Direct admissions only: no dependency traversal, purchases or route edits. */
import {items,type Recipe} from '../data/catalog';
import {defaultElementForms} from '../data/forms';
import {available,DAY,type World} from './state';
import {contents} from './materials';
import {robotCount} from './pools';
import {compileProduction,startProduction} from './production';
import type {Ledger} from './exact';
export const constructionProcess=(r:Recipe)=>r.uses.some(u=>u.kind==='require-function'&&u.function==='construction');
/** Do not dismantle working capital to satisfy its own component buffers. */
export const targetProcess=(r:Recipe)=>! /^(decommission|disassemble|scrap|recycle|plasma-arc)-/.test(r.id)||r.id==='scrap-broken-robot'||(items[r.actorItem??'']?.defaultProcesses??[]).includes(r.id);
export function startTargetConstruction(w:World,loc:string,r:Recipe,requested:number,floors:Ledger,targetId:string){
 const free=available(w,loc),bill={...r.inputs};
 for(const [el,q] of Object.entries(r.elementInputs)){const id=defaultElementForms[el];bill[id]=(bill[id]??0)+q;}
 let count=requested;
 for(const [id,q] of Object.entries(bill))if(q>0)count=Math.min(count,Math.max(0,contents(free,id)-(floors[id]??0))/q);
 const whole=Object.keys({...r.inputs,...r.outputs}).some(id=>items[id]?.discrete);
 if(whole)count=Math.floor(count+1e-9);
 if(!(count>1e-8))throw new Error('Waiting for local inputs for a whole admissible batch');
 // Bound work commitments, not total requested output. Small crews can build
 // one large machine slowly; admission never exceeds its physical rated speed.
 const mass=Object.entries(r.outputs).reduce((n,[id,q])=>n+items[id].kgPerUnit*q,0);
 count=Math.min(count,Math.max(1,robotCount(free)*100*30/Math.max(1,mass)));
 if(whole)count=Math.floor(count);
 for(let attempt=0;attempt<24;attempt++){
  let lanes=Math.max(1,count);
  for(const u of r.uses)if(u.kind==='use-item')lanes=Math.min(lanes,Math.floor((free[u.item]??0)/u.quantity));
  if(lanes<1)throw new Error('No free primary actor');
  try{
   const preview=compileProduction(w,loc,r.id,count,false,{lanes,automatic:true});
   if(preview.duration>30*DAY&&count>1){count=whole?Math.max(1,Math.floor(count/2)):count/2;continue;}
   const id=startProduction(w,loc,r.id,count,false,undefined,{lanes,automatic:true});w.batches.find(b=>b.id===id)!.targetId=targetId;return;
  }catch(e){if(count<=1||attempt===23)throw e;count=whole?Math.max(1,Math.floor(count/2)):count/2;}
 }
 throw new Error('Waiting for working capacity');
}
