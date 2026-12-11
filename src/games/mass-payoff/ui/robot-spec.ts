import {robotCount,robotEnergy} from '../runtime/pools';
import type {Ledger} from '../runtime/exact';
import {isRobot} from '../runtime/content';
import {constructionRobot} from '../data/catalog';
import {robotBatterySpec,recipeRobotCount} from '../data/construction-power';
import type {Recipe} from '../data/catalog';

export function robotSpec(item:string,stock?:Ledger):string {
  if(item==='power-electronics')return '<p class="mp-note">Motor drives, small motors, wiring and control hardware are included in this material package. No separate motor-part inventory is needed.</p>';
  if(!isRobot(item))return '';
  const battery=robotBatterySpec();
  const pool=stock?`<p>Local robot batteries: <b>${(robotEnergy(stock)/3.6e6).toLocaleString(undefined,{maximumFractionDigits:1})} / ${(robotCount(stock)*battery.usableJ/3.6e6).toLocaleString(undefined,{maximumFractionDigits:1})} kWh</b> · automatic recharge from spare power.</p>`:'';
  return `${pool}<div class="mp-robot-spec"><div class="mp-stock-meter"><span>Batteries <b>${constructionRobot.batteryKg} kg · ${battery.nominalJ/3.6e6} kWh nominal</b></span><span>Usable <b>${battery.usableJ/3.6e6} kWh · ${battery.workingHours} hours</b></span><span>Drives &amp; motors <b>${constructionRobot.components['power-electronics']} kg</b></span><span>Site supply <b>${constructionRobot.sitePowerW/1000} kW per working robot</b></span><span>Idle, fully charged <b>0 W</b></span></div><details><summary>Battery and drive assumptions</summary><p>Working load ${constructionRobot.workingPowerW/1000} kW; site supply includes charging losses. Small motors and wiring are included in the power-electronics package. Robots arrive fully charged and can deploy equipment without site power. Work uses grid power first, then their pooled batteries. Spare power automatically recharges empty and partial robots at up to 2 kW each, with 90% charging efficiency. One remainder robot records the site’s fractional charge. Robot cooling is integral.</p></details></div>`;
}
export function robotWorkNote(recipe:Recipe):string {
  const count=recipeRobotCount(recipe);return count?`<p class="mp-note">At rated speed, one batch uses ${count.toLocaleString()} construction robots · ${count*constructionRobot.sitePowerW/1000} kW average robot power in addition to the process. A slower build uses the crew shown in the quote. Working demand stops when work finishes or is cancelled; spare power continues recharging batteries automatically.</p>`:'';
}
