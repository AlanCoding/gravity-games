import {items,constructionRobot,type Recipe} from './catalog';
import type {RecipeUse} from './requirements';

export const constructionRobotsFor=(rate:number)=>rate>0?Math.ceil(rate/(constructionRobot.assemblyKgPerDay/86400)-1e-9):0;
/** Per-batch planning demand. Installed spare robots never enter this calculation.
 * Runtime parallel groups charge their actual reserved whole robot count instead. */
export function recipeRobotCount(recipe:Recipe):number {
  const rate=recipe.uses.reduce((n,u)=>n+(u.kind==='require-function'&&u.function==='construction'?u.amount:0),0);
  const exact=recipe.uses.reduce((n,u)=>n+(u.kind==='use-item'&&u.item==='robot'?u.quantity:0),0);
  return Math.max(exact,constructionRobotsFor(rate));
}
export function operatingUses(recipe:Recipe,includeRobotPower=true):RecipeUse[] {
  const robots=includeRobotPower?recipeRobotCount(recipe):0;
  return robots?[...recipe.uses,
    {kind:'require-function',function:'electric-power',amount:robots*constructionRobot.sitePowerW,unit:'W'}]:recipe.uses;
}
export function robotBatterySpec(){
  const nominalJ=constructionRobot.batteryKg*items.battery.capabilities.storageJ;
  return {nominalJ,usableJ:nominalJ*constructionRobot.usableFraction,
    workingHours:nominalJ*constructionRobot.usableFraction/constructionRobot.workingPowerW/3600};
}
