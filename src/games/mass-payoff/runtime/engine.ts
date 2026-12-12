import {recordLocationHistory} from './location-history';
import {reconcileAutomaticReservations} from './automatic-reservations';
import {advanceTargetPolicies} from './targets';
import {allTargets} from './target-reservations';
import {runConstructionPolicies} from './construction-policy';
import {warnReserves} from './survival';
import {runSupply} from './supply';
import {runGasPolicies} from './venting';
import {advanceRobotEnergy,nextRobotEnergyEvent} from './robot-energy';
import {robotCount} from './pools';
import {onlineId} from './online-catalog';
import {runAutomaticProduction,productionStep} from './automation';
import { items, economy, recipes } from '../data/catalog';
import { earthBaseline } from '../data/earth-baseline';
import { explorationContracts } from '../data/contracts';
import { Q, exact, add, min, clone } from './exact';
import { satelliteModel, intelligenceModel, definition, isRobot } from './content';
import { type World, DAY, YEAR, credit, log, available, atomic } from './state';
import { completeFlights, dispatchSchedule } from './transport';
import { finishProduction, runInstructions, functionBudget, cancelBatch, running, operatingFunctions } from './production';
import { assessPopulation, advanceSupport, residents, populationSize } from './support';
/** MVP operating receipts scale with deployed stock. No shared market ceiling.
 * Hardware, deployment and replacement remain separately paid physical work. */
export function commercialIncome(w:World){
 let ai=0,internet=0,exportedTokensPerSecond=0;
 for(const loc of satelliteModel.operatingLocations){ai+=w.inventories[loc]['ai-satellite']??0;internet+=w.inventories[loc]['internet-satellite']??0;}
 for(const [loc,stock] of Object.entries(w.inventories)){
  const satellites=satelliteModel.operatingLocations.includes(loc)?stock['ai-satellite']??0:0;
  const clusters=stock['online-gpu-cluster']??0;
  if(!satellites&&!clusters)continue;
  // Existing self-contained satellites keep the cheap no-consumer path.
  // Exports are the residual service, never an additional draw on the same tokens.
  const localDemand=w.batches.some(b=>b.location===loc&&running(b)&&((b.functions.intelligence??0)>0||(b.reserved['ai-satellite']??0)>0));
  if(!clusters&&!localDemand){exportedTokensPerSecond+=satellites*1e6;continue;}
  const budget=functionBudget(w,loc),free=available(w,loc);
  const powered=(budget['electric-power']??0)>=-1e-6&&(budget['heat-rejection']??0)>=-1e-6;
  const gpuCapacity=((satelliteModel.operatingLocations.includes(loc)?free['ai-satellite']??0:0)+(powered?free['online-gpu-cluster']??0:0))*1e6;
  exportedTokensPerSecond+=Math.max(0,Math.min(gpuCapacity,budget.intelligence??0));
 }
 const aiDailyUsd=w.cash===null?0:exportedTokensPerSecond*intelligenceModel.usdPerToken*DAY,internetDailyUsd=w.cash===null?0:internet*satelliteModel.internetUsdPerDay;
 return {ai,internet,exportedTokensPerSecond,aiDailyUsd,internetDailyUsd,dailyUsd:aiDailyUsd+internetDailyUsd};
}
function continuous(w:World,seconds:number) {
  if(!seconds)return;
  advanceRobotEnergy(w,seconds);
  if(w.cash!==null) {
    const stock=w.inventories.earth;
    const local=Object.entries(stock).filter(([id])=>id.startsWith('customer|')).reduce((n,[,q])=>n+q/Q,0);
    if(local<10){const work=w.customerCarry+seconds*10,units=min(10-local,Math.floor(work/YEAR));w.customerCarry=local+units>=10?0:work%YEAR;if(units)credit(w,'earth',`customer|${++w.customerSerial}`,units*Q,true);}else w.customerCarry=0;
    // Exact rational annual legacy sources. Gross CO2, not a predicted net trend.
    const people=Object.entries(stock).filter(([id])=>items[id]?.populationGroup).reduce((n,[,q])=>n+q,0);
    const supported=populationSize(residents(w,'earth'));
    const active=people>supported?people-supported:0,den=YEAR*exact(8.2e9);
    for(const [id,annual,location] of [['landfill-trash',earthBaseline.waste.generatedKgPerYear*earthBaseline.waste.retainedLandfillFraction,'earth'],['co2',earthBaseline.carbon.grossCo2KgPerYear,'earth-atmosphere']] as const){const work=(w.legacyCarry[id]??0)+exact(annual)*seconds*active;const q=work/den;w.legacyCarry[id]=0;if(q){add(w.inventories[location],id,q);add(w.source,id,q);}}
    const work=w.revenueCarry+commercialIncome(w).dailyUsd*seconds*Q;w.cash+=work/DAY;w.revenueCarry=0;
  }
  const units=satelliteModel.operatingLocations.reduce((n,loc)=>n+(w.inventories[loc]['question-satellite']??0)/Q,0);
  w.questionWork+=units*satelliteModel.questionOpsPerSecond*seconds;
  // Active robot use: pooled identical-duty cohorts; no per-robot object loops.
  for(const j of w.batches)if(running(j))for(const [id,q] of Object.entries(j.reserved))if(items[id]?.wear){const key=`use:${j.location}:${id}`;w.legacyCarry[key]=(w.legacyCarry[key]??0)+q*seconds;}
}
function wear(w:World) {
  const pause=(j:World['batches'][number],_reason:string)=>cancelBatch(w,j.id);
  function breakEquipment(loc:string,item:string,requested:number,broken:string) {
    const physical=item==='robot'?robotCount(w.inventories[loc]):w.inventories[loc][item]??0,take=min(requested,physical>0?physical:0);
    let assigned=take-min(take,item==='robot'?robotCount(available(w,loc)):available(w,loc)[item]??0);
    for(const j of w.batches)if(running(j)&&j.location===loc&&assigned>0){const q=min(assigned,(j.reserved[item]??0)+(j.pipelineReserved?.[item]??0));if(q){pause(j,`Replace or repair ${item}`);
      // Cancellation releases the full worker team. Consume those newly free
      // robots before attributing any further wear to another active job.
      assigned=take-min(take,item==='robot'?robotCount(available(w,loc)):available(w,loc)[item]??0);
    }}
    if(take){if(item==='robot'){let left=take;for(const id of Object.keys(w.inventories[loc]).filter(isRobot)){const n=Math.min(left,w.inventories[loc][id]);add(w.inventories[loc],id,-n);left-=n;if(!left)break;}}else add(w.inventories[loc],item,-take);add(w.inventories[loc],broken,take);}return take;
  }
  for(const cohort of w.wear)if(cohort.storedRemaining===undefined&&cohort.due<=w.time) {
    const broken=definition(cohort.item).endOfLife?.brokenItem;
    if(broken)cohort.quantity-=breakEquipment(cohort.location,cohort.item,cohort.quantity,broken);
    else cohort.quantity=0;
    if(cohort.quantity)cohort.due=w.time+DAY;
  }
  w.wear=w.wear.filter(c=>c.quantity>0);
  for(const [key,work] of Object.entries(w.legacyCarry))if(key.startsWith('use:')) {
    const [,loc,id]=key.split(':');const life=Number(items[id].wear!.activeUseSeconds)*Q;
    const take=breakEquipment(loc,id,Math.floor(work/life)*Q,items[id].wear!.brokenItem);w.legacyCarry[key]-=take/Q*life;
  }
  // Loss of a power/cooling provider stops uncompleted work; it never produces a
  // free completion after an unpowered interval. Cancellation refunds inputs.
  // An unfinished habitat/service chain must not cancel unrelated industrial work.
  const budgets=new Map<string,Record<string,number>>();
  for(const j of [...w.batches].reverse())if(running(j)&&j.recipe!=='driver charge and launch'){
    const budget=budgets.get(j.location)??functionBudget(w,j.location);budgets.set(j.location,budget);
    if(Object.entries(operatingFunctions(j.functions,j.reserved)).some(([fn,demand])=>demand>0&&(budget[fn]??0)< -1e-7)){pause(j,'Operating capacity changed');budgets.delete(j.location);}
  }
}
function endings(w:World) {
  if(!('42' in w.endings)&&w.questionWork>=10**34){w.endings['42']=w.time;log(w,'The computation is complete. The Answer is 42. The question may need another meeting.');}
  const mars=populationSize(residents(w,'mars'));
  if(mars>=1_000_000*Q&&!('planet-b' in w.endings)&&assessPopulation(w,'mars',residents(w,'mars')).feasible){w.endings['planet-b']=w.time;log(w,'Planet B: a million independently supported Martians. The housewarming is quite large.');}
  const c=explorationContracts.find(c=>c.id==='nasa-lunar-industry')!;
  if(w.paidContracts.includes(c.id))return;
  const stock=available(w,c.destination),budget=functionBudget(w,c.destination);
  const hosts=new Set(w.batches.filter(j=>j.location===c.destination&&running(j)).flatMap(j=>recipes.find(r=>r.id===j.recipe)?.uses.filter(u=>u.kind==='use-item').map(u=>u.kind==='use-item'?u.item:'')??[]));
  const operating=hosts.has(onlineId('factory'))&&hosts.has(onlineId('refinery'));
  if(operating&&Object.entries(c.requiredEquipment!).every(([id,q])=>(w.inventories[c.destination][onlineId(id)]??0)>=exact(q))&&(stock[onlineId('solar-array')]??0)>0&&(budget['electric-power']??0)>=0){w.paidContracts.push(c.id);if(w.cash!==null)w.cash+=exact(c.rewardUsd);log(w,'NASA accepted the operating lunar industrial base.');}
}
/** Deterministic event clock. The UI supplies visible active-play seconds only.
 * Return unprocessed time when the event budget is exhausted; callers may continue it.
 */
export function advance(w:World,seconds:number,maxEvents=20000):number {
  if(w.gameOver)return 0;
  if(seconds<0)throw new Error('Time cannot go backwards');
  const target=w.time+seconds;let events=0;
  function settle(){completeFlights(w);finishProduction(w);advanceTargetPolicies(w);endings(w);advanceSupport(w);warnReserves(w);runGasPolicies(w);runSupply(w,'purchase');runConstructionPolicies(w);runInstructions(w);runSupply(w,'fill');runAutomaticProduction(w);if(w.gameOver)return;wear(w);for(const s of [...w.schedules].sort((a,b)=>b.priority-a.priority))dispatchSchedule(w,s);reconcileAutomaticReservations(w);endings(w);recordLocationHistory(w);}
  settle();
  while(!w.gameOver&&w.time<target&&events++<maxEvents){
    let next=target;const future=(t:number)=>{if(t>w.time&&t<next)next=t;};
    for(const {target:t} of allTargets(w))if(t.enabled){if(t.mode.kind==='Reserve')future(t.mode.releaseAt);const c=t.condition;if(c?.kind==='Window'){future(c.notBefore);const start=c.offset-c.before;future(start+(Math.floor((w.time-start)/c.period)+1)*c.period);}}
    future(nextRobotEnergyEvent(w));
    for(const f of w.flights){if(!f.arrived)future(f.arrival);future(f.finish);}
    for(const j of w.batches)if(running(j))future(j.finish);
    for(const c of w.wear)if(c.storedRemaining===undefined)future(c.due);
    for(const s of Object.values(w.humanSupport))future(s.next);
    for(const b of w.legacyBatches)future(b.due);
    for(const s of w.schedules)if(s.enabled&&s.trigger==='interval')future(s.next);
    for(const p of w.supplyPolicies??[])if(p.enabled)future(p.next);
    for(const t of Object.values(w.padReady))future(t);
    // One daily scheduling/market boundary. No work proportional to item counts.
    future((Math.floor(w.time/productionStep(w))+1)*productionStep(w));
    // Reveal computation on its actual crossing second, independent of tick chunk.
    const units=satelliteModel.operatingLocations.reduce((n,loc)=>n+(w.inventories[loc]['question-satellite']??0)/Q,0),rate=units*satelliteModel.questionOpsPerSecond;
    if(rate&&!('42' in w.endings)&&w.questionWork<10**34)future(w.time+Math.ceil((10**34-w.questionWork)/rate));
    continuous(w,next-w.time);w.time=next;settle();
  }
  return w.gameOver?0:target-w.time;
}
export function advanceAtomic(w:World,seconds:number,maxEvents=20000) {return atomic(w,draft=>advance(draft,seconds,maxEvents));}
export function previewAdvance(w:World,seconds:number) {const next=clone(w);advance(next,seconds);return next;}
export class ActiveClock {
  private last:number|null=null;private fraction=0;
  sample(nowMs:number,visible:boolean,paused:boolean,speed:number):number {
    if(!visible||paused){this.last=null;this.fraction=0;return 0;}
    if(this.last===null){this.last=nowMs;return 0;}
    const delta=Math.max(0,Math.min(1000,nowMs-this.last));this.last=nowMs;
    this.fraction+=delta/1000*speed;const seconds=Math.floor(this.fraction);this.fraction-=seconds;return Number(seconds);
  }
  rebase(){this.last=null;this.fraction=0;}
}
export const START=Date.UTC(2027,0,1);
export function dateLabel(time:number) {const ms=Number(time)*1000+START;return Number.isFinite(ms)&&ms<8.64e15?new Date(ms).toISOString().slice(0,10):`Year ${2027+time/YEAR}`;}
// Keep the reference launch profile linked to the data catalog.
export const launchReference=economy.earthLaunch;
