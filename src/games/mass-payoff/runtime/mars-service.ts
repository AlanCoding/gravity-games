import {recipes} from '../data/catalog';
import {startInstruction} from './production';
/** One form submission compiles into the existing schedules and supply policies.
 * No independent scheduler, cargo teleportation or special free inventory. */
import {newSchedule} from './transport';
import {setSupply} from './supply';
import {runtimeOffers} from './content';
import {type World,type ManifestRule,DAY,validateQuantity} from './state';
export function configureMarsService(w:World,rows:ManifestRule[],fleetLimit=32){
 for(const row of rows){if(row.target===undefined||!Number.isFinite(row.priority))throw new Error('Invalid destination stock row');validateQuantity(row.item,row.target);}
 if(!rows.length||!rows.some(r=>(r.target??0)>0))throw new Error('Choose at least one destination stock target');
 if(!Number.isSafeInteger(fleetLimit)||fleetLimit<1)throw new Error('Choose a positive whole fleet limit');
 const reserve=Math.max(4,fleetLimit);
 const ascentAux:ManifestRule[]=[{item:'starbarge',target:reserve,priority:1001},{item:'liquid-oxygen',target:reserve*470000,priority:999},{item:'methane',target:reserve*131000,priority:1000}];
 const plans=[{origin:'earth',destination:'leo',craft:'starbarge',returnToOrigin:true,cargo:{},buyInputs:true},{origin:'leo',destination:'mars',craft:'starbarge',returnToOrigin:false,cargo:{},buyInputs:false}];
 for(const [item,target] of [['liquid-oxygen',reserve*470000+3600000],['methane',reserve*131000+1000000]] as const)setSupply(w,{kind:'purchase',item,target,cashFloor:1e8});
 const ids:string[]=[];
 for(let i=0;i<plans.length;i++){
  const rules=[...(i===0?ascentAux:[]),...rows.map(r=>({...r,priority:r.priority-1000,keep:i===0&&['steel','electronics','polymer','native-copper','aluminum-metal'].includes(r.item)?10000:0,targetLocations:[plans[i].destination]}))];
  let s=w.schedules.find(s=>s.name===`Mars supply · leg ${i+1}`);
  if(!s){const id=newSchedule(w,plans[i],rules);s=w.schedules.find(s=>s.id===id)!;}
  Object.assign(s,{name:`Mars supply · leg ${i+1}`,rules,minimumPayloadCapacityKg:i===1?80000:0,buyCargo:i===0,fleetLimit,priority:60,enabled:true,trigger:'interval',interval:i===0?DAY:DAY});ids.push(s.id);
 }
 for(const r of rows)if(r.target!==undefined&&runtimeOffers[r.item])setSupply(w,{kind:'purchase',item:r.item,target:Math.max(...rows.filter(row=>row.item===r.item).map(row=>row.target??0))+(['steel','electronics','polymer','native-copper','aluminum-metal'].includes(r.item)?10000:0),cashFloor:1e8});
 for(const [item,target] of [['starbarge',reserve+8],['cinderburn-lox-tank',Math.ceil(reserve*470000/3760)],['cryo-vessel',Math.ceil(reserve*131000/42000)]] as const)if(runtimeOffers[item])setSupply(w,{kind:'purchase',item,target,cashFloor:1e8});
 for(const [design,material,target] of [['cinderburn-lox-tank','liquid-oxygen',Math.ceil(reserve*470000/3760)*3760],['cryo-vessel','methane',Math.ceil(reserve*131000/42000)*42000]] as const)setSupply(w,{kind:'fill',location:'earth',design,material,target,batchKg:design==='cryo-vessel'?71000:90240,lanes:Math.max(1,Math.floor(((w.inventories.earth['repair-unit']??1)-(w.inventories.earth['refurbishment-bay']??0))/2)),buy:true});
 for(const item of ['cinderburn-lox-tank','power-electronics','precision-parts','repair-bot'])if(!runtimeOffers[item]){const r=recipes.find(r=>(r.id===`build-${item}`||r.id===`make-${item}`));if(r&&!w.instructions.some(i=>i.recipe===r.id))startInstruction(w,'earth',r.id,item==='cinderburn-lox-tank'?24:item==='repair-bot'?1:1000,item==='repair-bot'?Math.max(1,...rows.filter(r=>r.item===item).map(r=>r.target??0)):undefined,true,{lanes:item==='cinderburn-lox-tank'?Math.min(8,w.inventories.earth['factory']??1):1});}
 // The return is a separate departure: it consumes Mars inventory after landing,
 // never fuel secretly carried from LEO. Empty ferrying is explicit.
 let back=w.schedules.find(s=>s.name==='Mars return · LEO');
 if(!back){const id=newSchedule(w,{origin:'mars',destination:'leo',craft:'starbarge',returnToOrigin:false,cargo:{},buyInputs:false},[],'interval');back=w.schedules.find(s=>s.id===id)!;}
 Object.assign(back,{name:'Mars return · LEO',allowEmpty:true,fleetLimit,priority:80,enabled:true,interval:DAY});ids.push(back.id);
 return ids;
}
