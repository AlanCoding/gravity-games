/** Optimistic fixed-composition copper growth bound; not a campaign prediction. */
import '../../src/games/mass-payoff/runtime/register';
import {writeFileSync} from 'node:fs';
import {constructionPrefills} from '../../src/games/mass-payoff/data/construction-prefills';
import {recipes} from '../../src/games/mass-payoff/data/catalog';
import {definition} from '../../src/games/mass-payoff/runtime/content';
import {DAY,YEAR} from '../../src/games/mass-payoff/runtime/state';
const preset=constructionPrefills['mars-industry'];
const rows=preset.rows.map(r=>({id:r.item,quantityPerScale:r.perScale,copperKg:r.perScale*definition(r.item).kgPerUnit*(definition(r.item).composition.Cu??0)}));
const copperKgPerScale=rows.reduce((n,r)=>n+r.copperKg,0),recipe=recipes.find(r=>r.id==='recover-copper-bearing-basalt')!;
const refineryCount=rows.find(r=>r.id==='refinery')!.quantityPerScale;
const copperKgPerRefineryDay=recipe.outputs['native-copper']*DAY/recipe.durationSeconds;
const report={preset:'mars-industry',rows,copperKgPerScale,copperKgPerRefineryDay,copperKgPerDayPerScale:refineryCount*copperKgPerRefineryDay,optimisticLocalDoublingYears:Math.log(2)*copperKgPerScale/(refineryCount*copperKgPerRefineryDay)/(YEAR/DAY),assumptions:['Fixed composition at continuous large scale; ignore whole-item rounding and starter minima.','Every refinery runs copper extraction full-time with sufficient services.','No imports or drawdown of previously accumulated copper stocks.','Ignore construction delay, maintenance losses and every other material bottleneck.','This is a bound for the current game recipe/preset, not real Mars engineering.']};
if(process.argv[2])writeFileSync(`${process.argv[2]}/composition-throughput.json`,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
