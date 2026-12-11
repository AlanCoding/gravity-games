/** Robot-only battery buffer. The entire persistent charge lives in Item identities. */
import {constructionRobot} from '../data/catalog';
import {isRobot,robotCapacityJ} from './content';
import {robotCount,robotEnergy,setRobotEnergy} from './pools';
import {type World,available} from './state';
import {gridFunctionBudget,running} from './production';
export function workingRobots(w:World,loc:string){
 let n=0;const pipelines=new Map<string,number>();
 for(const b of w.batches)if(b.location===loc&&running(b)){
  n+=Object.entries(b.reserved).reduce((sum,[id,q])=>sum+(isRobot(id)?q:0),0);
  if(b.pipelineKey)pipelines.set(b.pipelineKey,Math.max(pipelines.get(b.pipelineKey)??0,b.pipelineReserved?.robot??0));
 }return n+[...pipelines.values()].reduce((a,b)=>a+b,0);
}
export function robotBatteryFlow(w:World,loc:string){
 const count=robotCount(w.inventories[loc]);if(!count)return {dischargeW:0,chargeW:0};
 const budget=gridFunctionBudget(w,loc),headroom=budget['electric-power']??0,working=workingRobots(w,loc);
 const deficit=Math.min(working*constructionRobot.sitePowerW,Math.max(0,-headroom));
 return {dischargeW:deficit*constructionRobot.chargingEfficiency,chargeW:headroom>0?Math.min(headroom,count*constructionRobot.sitePowerW)*constructionRobot.chargingEfficiency:0};
}
export function advanceRobotEnergy(w:World,seconds:number){
 for(const loc of Object.keys(w.inventories)){
  const stock=w.inventories[loc],capacity=robotCount(stock)*robotCapacityJ;if(!capacity)continue;
  const energy=robotEnergy(stock);if(energy>=capacity&&!workingRobots(w,loc))continue;
  const {dischargeW,chargeW}=robotBatteryFlow(w,loc);
  const next=Math.max(0,Math.min(capacity,energy+(chargeW-dischargeW)*seconds));
  if(Math.abs(next-energy)>1e-7)setRobotEnergy(stock,next);
 }
}
/** Stop at exhaustion before admitting further powered work; never borrow future charge. */
export function nextRobotEnergyEvent(w:World){
 let next=Infinity;
 for(const loc of Object.keys(w.inventories)){const energy=robotEnergy(w.inventories[loc]);if(energy<=1e-5||!workingRobots(w,loc))continue;const {dischargeW}=robotBatteryFlow(w,loc);if(dischargeW>0)next=Math.min(next,w.time+energy/dischargeW);}
 return next;
}
/** Conservative reservation over committed finite work, derived rather than saved. */
export function committedRobotEnergy(w:World,loc:string){
 if(!workingRobots(w,loc))return 0;
 const {dischargeW}=robotBatteryFlow(w,loc);if(!dischargeW)return 0;
 const longest=Math.max(0,...w.batches.filter(b=>b.location===loc&&running(b)&&((b.reserved.robot??0)+(b.pipelineReserved?.robot??0)>0)).map(b=>b.finish-w.time));
 return dischargeW*longest;
}

export function robotAllowance(w:World,loc:string){
 const energy=robotEnergy(w.inventories[loc]);return {powerW:energy>1e-5?robotCount(available(w,loc))*constructionRobot.sitePowerW:0,energyJ:Math.max(0,energy-committedRobotEnergy(w,loc))};
}
