/** Read-only whole-build affordability for the direct Target scheduler. */
import '../../src/games/mass-payoff/runtime/register';
import {readFileSync,writeFileSync} from 'node:fs';
import {deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {available,YEAR} from '../../src/games/mass-payoff/runtime/state';
import {items,recipes} from '../../src/games/mass-payoff/data/catalog';
import {defaultElementForms} from '../../src/games/mass-payoff/data/forms';
import {targetAmounts,targetQuantity} from '../../src/games/mass-payoff/runtime/targets';
import {contents} from '../../src/games/mass-payoff/runtime/materials';
import {functionBudget} from '../../src/games/mass-payoff/runtime/production';
import {robotCount} from '../../src/games/mass-payoff/runtime/pools';
const out=process.argv[2],w=deserialize(readFileSync(`${out}/save.json`,'utf8')),free=available(w,'mars');
const builds=['robot','factory','refinery','chip-fab','robot-repair-factory'].map(item=>{
 const r=recipes.find(r=>r.id===`build-${item}`)!,bill={...r.inputs};for(const [el,q] of Object.entries(r.elementInputs)){const id=defaultElementForms[el];bill[id]=(bill[id]??0)+q;}
 return {item,actor:r.actorItem,owned:targetQuantity(w,'mars',item),target:(w.locationPlans?.mars.targets??[]).filter(t=>t.enabled).reduce((n,t)=>n+(targetAmounts(t)[item]??0),0),oneUnitMissing:Object.fromEntries(Object.entries(bill).filter(([id,q])=>contents(free,id)<q).map(([id,q])=>[id,{required:q,free:contents(free,id),missing:q-contents(free,id)}])),blocker:w.locationItems[`mars|${r.actorItem}`]?.blockers[r.id]};
});
const result={year:w.time/YEAR,freeRobots:robotCount(free),brokenRobots:w.inventories.mars['broken-robot']??0,services:functionBudget(w,'mars'),builds,storedMaterials:Object.fromEntries(['steel','electronics','native-copper','aluminum-metal','battery','power-electronics','polymer'].map(id=>[id,contents(w.inventories.mars,id)])),refineryProcesses:w.batches.filter(b=>b.location==='mars'&&b.actorItem==='refinery').map(b=>({recipe:b.recipe,count:b.count,outputs:b.outputs})),earth:{workingShips:w.inventories.earth.starbarge??0,wornShips:w.inventories.earth['worn-starbarge']??0,electronics:contents(w.inventories.earth,'electronics')},leoMaterials:Object.fromEntries(['electronics','native-copper','aluminum-metal','polymer'].map(id=>[id,contents(w.inventories.leo,id)]))};
writeFileSync(`${out}/direct-audit.json`,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({year:result.year,freeRobots:result.freeRobots,builds},null,2));
