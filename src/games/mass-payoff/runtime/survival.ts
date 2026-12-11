import {items} from '../data/catalog';
import {type World,log,available} from './state';
import {add} from './exact';
/** First actual unmet living batch is terminal; no mass disappears. */
export function recordDeath(w:World,location:string,group:string,cause:string){
 if(w.gameOver)return;
 const id=`remains-${group}`;
 add(w.inventories[location],group,-1);add(w.inventories[location],id,1);
 w.gameOver={time:w.time,location,group,cause};log(w,`Game over: a resident died at ${location}. ${cause}`);
}

import {contents} from './materials';
import {recipes} from '../data/catalog';
export function warnReserves(w:World){
 for(const [loc,s] of Object.entries(w.humanSupport))if(s.provisional){
  let days=Infinity;const usable=available(w,loc);
  for(const [group,n] of Object.entries(w.inventories[loc]))if(n>0&&items[group]?.supportRecipe&&items[group]?.populationGroup){const r=recipes.find(r=>r.id===items[group].supportRecipe)!;for(const [id,q] of Object.entries(r.inputs))if(q>0)days=Math.min(days,contents(usable,id)/(q*n));}
  const threshold=days<=7?7:days<=30?30:days<=90?90:180;
  if(threshold<180&&s.warningDays!==threshold)log(w,`${loc}: ${Math.max(0,days).toFixed(1)} days of living supplies remain. Check incoming freight and essential services.`);
  s.warningDays=threshold;
 }
}
