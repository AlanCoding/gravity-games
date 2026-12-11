/** Read-only campaign telemetry; sample occupancy is not integrated utilization. */
import {type World,available,YEAR} from '../../src/games/mass-payoff/runtime/state';
import {robotCount} from '../../src/games/mass-payoff/runtime/pools';
import {contents} from '../../src/games/mass-payoff/runtime/materials';
import {functionBudget,running} from '../../src/games/mass-payoff/runtime/production';
import {assessPopulation,residents,populationSize} from '../../src/games/mass-payoff/runtime/human-capacity';
export function growthObservation(w:World){
 const free=available(w,'mars'),owned=w.inventories.mars;
 return {year:w.time/YEAR,robots:robotCount(owned),freeRobots:robotCount(free),factories:owned.factory??0,refineries:owned.refinery??0,solar:owned['online-solar-array']??0,fabs:owned['chip-fab']??0,residents:populationSize(residents(w,'mars')),services:functionBudget(w,'mars'),materials:Object.fromEntries(['steel','graphite','aluminum-metal','polymer','electronics','native-copper','co2','methane','liquid-oxygen'].map(id=>[id,contents(owned,id)])),locationTargets:w.locationPlans?.mars?.targets,constructionBlockers:{...(w.locationPlans?.mars?.executor??w.locationItems['mars|robot']?.construction)?.blockers},processBlockers:Object.fromEntries(Object.entries(w.locationItems).filter(([id])=>id.startsWith('mars|')).map(([id,c])=>[id,{...c.blockers}])),active:w.batches.filter(b=>b.location==='mars'&&running(b)).map(b=>({recipe:b.recipe,count:b.count,finishYear:b.finish/YEAR,workers:b.reserved?.robot??b.pipelineReserved?.robot??0})),firstAdmission:assessPopulation(w,'mars',{'person-true-believer':1},false).missing};
}
export function growthIntervals(rows:ReturnType<typeof growthObservation>[]){
 return rows.slice(1).map((b,i)=>{const a=rows[i],years=b.year-a.year;return {from:a.year,to:b.year,doublingYears:Object.fromEntries((['robots','factories','refineries','solar'] as const).map(k=>[k,b[k]>a[k]&&a[k]>0?years*Math.log(2)/Math.log(b[k]/a[k]):null]))};});
}
