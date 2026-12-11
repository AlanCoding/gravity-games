/** Read-only audit and detached repair/departure probes. No campaign edits. */
import '../../src/games/mass-payoff/runtime/register';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {recipes,items} from '../../src/games/mass-payoff/data/catalog';
import {constructionPrefills} from '../../src/games/mass-payoff/data/construction-prefills';
import {deserialize,serialize} from '../../src/games/mass-payoff/runtime/persistence';
import {compileProduction,startProduction,functionBudget} from '../../src/games/mass-payoff/runtime/production';
import {makeTarget} from '../../src/games/mass-payoff/runtime/targets';
import {routeTargetRules} from '../../src/games/mass-payoff/runtime/route-targets';
import {loadSchedule} from '../../src/games/mass-payoff/runtime/transport';
import {DAY,YEAR} from '../../src/games/mass-payoff/runtime/state';
const source=process.argv[2]??'planning/mass-payoff/playthroughs/mars-growth-restored/save.json';
const out=process.argv[3]??'planning/mass-payoff/playthroughs/mars-target-audit';mkdirSync(out,{recursive:true});
const text=readFileSync(source,'utf8'),w=deserialize(text),before=serialize(w);
const recipe=recipes.find(r=>r.id==='recover-copper-bearing-basalt')!;
const copperComposition=constructionPrefills['mars-industry'].rows.map(row=>({item:row.item,quantity:row.perScale,copperKg:row.perScale*items[row.item].kgPerUnit*(items[row.item].composition.Cu??0)}));
const n=w.inventories.earth['worn-starbarge']??0,repairWorld=structuredClone(w),cash=repairWorld.cash!;
const quote=compileProduction(repairWorld,'earth','refurbish-starbarge',n,true);
const batchId=startProduction(repairWorld,'earth','refurbish-starbarge',n,true),batch=repairWorld.batches.find(b=>b.id===batchId)!;
const dated=structuredClone(w);dated.time=Math.ceil(w.time/(780*DAY))*780*DAY;
const route=structuredClone(w.schedules.find(s=>s.name==='Mars supply · leg 2')!);
const actualFreight=loadSchedule(dated,route);
route.target=makeTarget(dated,'Ratio diagnostic',{polymer:2*dated.inventories.mars.polymer,electronics:1e6},{kind:'Maintain',scale:1});routeTargetRules(dated,route);
const result={source,sourceSha256:createHash('sha256').update(text).digest('hex'),year:w.time/YEAR,sourceUnchanged:before===serialize(w),
 note:'Detached probes only. The favorable-date quote does not simulate intervening aging, production or arrivals. Repair is started, not completed. No actions are added to the source campaign.',
 copper:{recipe,composition:copperComposition,totalCompositionCopperKg:copperComposition.reduce((n,x)=>n+x.copperKg,0),batches:w.batches.filter(b=>b.location==='mars'&&b.outputs['native-copper'])},
 earth:{budget:functionBudget(w,'earth'),inventory:Object.fromEntries(['refurbishment-bay','repair-unit','robot','electronics','steel','aluminum-metal','polymer','booster','worn-booster','starbarge','worn-starbarge'].map(id=>[id,w.inventories.earth[id]??0])),settings:w.locationItems['earth|refurbishment-bay']},
 actualRoutes:w.schedules.map(s=>({name:s.name,hasTarget:!!s.target})),locationTargets:w.locationPlans?.mars.targets,
 repair:{count:n,inputs:batch.inputs,purchases:quote.quote,durationDays:(batch.finish-batch.start)/DAY,cashSpent:cash-repairWorld.cash!,startsSuccessfully:true},
 actualFreight,ratioProbe:{composition:route.target.composition,rules:route.rules,load:loadSchedule(dated,route)}};
writeFileSync(`${out}/current-code-audit.json`,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({sourceUnchanged:result.sourceUnchanged,repair:result.repair,actualFreight,ratioProbe:result.ratioProbe},null,2));
