/** Catalog-only feasibility checks; never edits a World or generates work. */
import '../../src/games/mass-payoff/runtime/register';
import {writeFileSync,mkdirSync} from 'node:fs';
import {items,recipes,constructionRobot} from '../../src/games/mass-payoff/data/catalog';
import {initialWorld} from '../../src/games/mass-payoff/runtime/state';
import {configureLocationIndustry,targetAmounts} from '../../src/games/mass-payoff/runtime/targets';
import {defaultElementForms} from '../../src/games/mass-payoff/data/forms';
import {constructionPrefills,marsIndustryStock} from '../../src/games/mass-payoff/data/construction-prefills';
const w=initialWorld();configureLocationIndustry(w,'mars');const target=w.locationPlans!.mars.targets[0];
const rows=['factory','robot-repair-factory','refinery','chip-fab'].map(item=>{
 const r=recipes.find(r=>r.id===`build-${item}`)!,bill={...r.inputs};for(const [e,q] of Object.entries(r.elementInputs))bill[defaultElementForms[e]]=(bill[defaultElementForms[e]]??0)+q;
 const threshold=1/target.composition[item];target.progress.scale=threshold;const stock=targetAmounts(target);
 return {item,actor:r.actorItem,eligibleScale:threshold,minimum:target.minimum?.[item]??0,oneUnitBill:bill,stockAtThreshold:Object.fromEntries(Object.keys(bill).map(id=>[id,stock[id]??0])),gaps:Object.fromEntries(Object.entries(bill).filter(([id,q])=>q>(stock[id]??0)).map(([id,q])=>[id,q-(stock[id]??0)]))};
});
const copperRecipe=recipes.find(r=>r.id==='recover-copper-bearing-basalt')!,copperPerDay=copperRecipe.outputs['native-copper']*86400/copperRecipe.durationSeconds;
const capital=constructionPrefills['mars-industry'].rows.reduce((n,r)=>n+r.perScale*items[r.item].kgPerUnit*(items[r.item].composition.Cu??0),0);
const alternatives=Object.entries(constructionPrefills).filter(([id])=>id.startsWith('mars-')).map(([id,p])=>{const q=Object.fromEntries(p.rows.map(r=>[r.item,r.perScale]));const copperKg=p.rows.reduce((n,r)=>n+r.perScale*items[r.item].kgPerUnit*(items[r.item].composition.Cu??0),0);return {preset:id,refineries:q.refinery,solarKg:q['online-solar-array'],radiatorKg:q['online-radiator'],copperKg,optimisticCopperReplacementYears:copperKg/(q.refinery*copperPerDay*365.25)};});
const report={alternatives,note:'Necessary conditions and bounds, not an optimizer or proof of closed-loop stability. Catalog values are game assumptions. Stock buffers do not reserve inputs against other work.',quantization:rows,repair:{robotLifetimeDays:items.robot.lifetimeDays,daysPerRepair:recipes.find(r=>r.id==='repair-robot')!.durationSeconds/86400,electronicsKgPerRobot:5,robotsPerScale:100,workshopsPerScale:target.composition['robot-repair-factory'],constructionKgPerDayPerRobot:constructionRobot.assemblyKgPerDay,warning:'Repair still needs a working construction robot. A completely same-age fleet with no newer workers can deadlock at simultaneous expiry.'},copper:{kgPerDayPerRefinery:copperPerDay,refineriesPerScale:target.composition.refinery,kgEmbeddedPerInfrastructureScale:capital,minimumYearsToReproduceCopperLocally:capital/(target.composition.refinery*copperPerDay*365.25),note:'Optimistic lower bound: all refineries extract copper continuously, no upkeep or other refining, no imports. Actual time is longer; imports can shorten it.'},explicitStock:marsIndustryStock};
const out=process.argv[2]??'planning/mass-payoff/playthroughs/mars-direct-targets-normal';mkdirSync(out,{recursive:true});writeFileSync(`${out}/feasibility.json`,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
