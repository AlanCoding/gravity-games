import type {ConstructionSolution} from '../runtime/construction';
import {targetProcess} from '../runtime/target-production';
import {recipeTarget} from '../runtime/targets';
import {processDemand} from '../runtime/inventory-targets';
import {items,recipes,locations} from '../data/catalog';
import {explorationContracts} from '../data/contracts';
import type {World} from '../runtime/state';
import {running} from '../runtime/production';
import {itemName,baseId} from '../runtime/content';
import {display} from '../runtime/exact';
import {itemAvatar} from './avatars';
import {esc,placeName} from './format';
const processName=(id:string)=>id.replace(/-/g,' ');
const site=(id:string)=>`<button class="mp-text-button" data-open-site="${esc(id)}">${esc(placeName(id))}</button>`;
const table=(key:string,heads:string[],rows:string,empty:string)=>`<div class="mp-list-scroll" data-view-scroll="${key}" tabindex="0" aria-label="${key} list"><table class="mp-status-table"><thead><tr>${heads.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows||`<tr><td colspan="${heads.length}">${empty}</td></tr>`}</tbody></table></div>`;
export function processList(w:World){
 const jobs=w.batches.filter(b=>running(b)||b.status==='queued');
 const rows=jobs.map(b=>`<tr data-process-batch="${b.id}"><td>${esc(processName(b.recipe))}<details><summary>Materials${b.solution?' & solution':''}</summary>${Object.entries(b.inputs).map(([id,q])=>`<p><button class="mp-list-item" data-library-item="${esc(baseId(id))}">${itemAvatar(id)}${esc(itemName(id))}</button> · ${display(q)}</p>`).join('')}${b.solution?`<ol>${(b.solution as ConstructionSolution).steps.map(step=>`<li>${itemAvatar(step.item)}${esc(itemName(step.item))} · ${esc(processName(step.recipe))} × ${display(step.batches)}</li>`).join('')}</ol>`:''}</details></td><td>${site(b.location)}</td><td>${display(b.count)}</td><td>${running(b)?'In progress':b.blocker?'Waiting':'Queued'}${b.blocker&&!running(b)?`<small>${esc(b.blocker)}</small>`:''}</td><td>${running(b)?`${display(Math.max(0,b.finish-w.time)/86400)} d<progress max="1" value="${b.finish>b.start?Math.max(0,(w.time-b.start)/(b.finish-b.start)):1}"></progress>`:'—'}</td><td>${b.recipe==='driver charge and launch'?'':`<button data-cancel-batch="${b.id}">Cancel batch</button>${b.rootId?`<button data-cancel-tree="${b.rootId}">Cancel solution</button>`:''}`}</td></tr>`).join('');
 return `<section class="mp-panel"><h2>Processes</h2>${table('processes',['Process','Location','Batches','Status','Remaining',''],rows,'No processes in progress or queued.')}${jobs.length?`<details><summary>Cancel batches by location</summary>${[...new Set(jobs.map(b=>b.location))].map(loc=>`<button data-cancel-site="${esc(loc)}">Cancel all at ${esc(placeName(loc))}</button>`).join('')}</details>`:''}</section>`;
}
/** Lists configured/default automatic work only for actors that actually exist. */
export function automaticProcessList(w:World){
 const rows:string[]=[];
 for(const i of w.instructions){
  const active=w.batches.some(b=>running(b)&&b.instructionId===i.id),status=active?'In progress':!i.enabled?'Disabled':i.blocker?'Waiting':'Ready',actor=recipes.find(r=>r.id===i.recipe)?.actorItem;
  rows.push(`<tr data-standing-process="${i.id}"><td>${esc(processName(i.recipe))}<small>${display(i.count)} per group${i.remaining===undefined?'':` · ${display(i.remaining)} remaining`}</small></td><td>${site(i.location)}</td><td>${actor?esc(itemName(actor)):'Standing instruction'}</td><td>${status}${active&&!i.enabled?'<small>Future batches disabled</small>':i.blocker&&i.enabled?`<small>${esc(i.blocker)}</small>`:''}</td><td><button data-processor-toggle="${i.id}">${i.enabled?'Stop future batches':'Enable'}</button><label>Priority<input type="number" data-processor-priority="${i.id}" value="${i.priority}"></label></td></tr>`);
 }
 for(const l of locations)for(const [actor,q] of Object.entries(w.inventories[l.id]??{})){
  if(q<=0||l.id==='earth'&&w.cash!==null&&items[actor]?.populationGroup&&!(w.humanSupport.earth?.target[actor]??0))continue;
  const config=w.locationItems?.[`${l.id}|${actor}`],defaults=items[actor]?.defaultProcesses??(items[actor]?.supportRecipe?[items[actor].supportRecipe!]:[]);
  const configured=config?.processes??defaults.map(recipe=>({recipe,enabled:true}));
  const choices=w.locationPlans?.[l.id]?recipes.filter(r=>r.actorItem===actor&&targetProcess(r)&&(recipeTarget(w,l.id,r)||r.subjectItem||r.id==='maintain-infrastructure')).map(r=>configured.find(row=>row.recipe===r.id)??{recipe:r.id,enabled:true}):configured;
  for(const row of choices){
   if(recipes.find(r=>r.id===row.recipe)?.actorItem!==actor)continue;
   const enabled=(config?.autoEnabled??true)&&row.enabled,active=w.batches.some(b=>b.location===l.id&&b.recipe===row.recipe&&b.automatic&&running(b));
   const recipe=recipes.find(r=>r.id===row.recipe)!,objective=w.locationPlans?.[l.id]?recipeTarget(w,l.id,recipe):undefined;
   const satisfied=objective&&Object.keys(objective.outputs).length>0&&processDemand(w,l.id,{recipe:recipe.id,enabled:true,targets:objective.outputs},recipe).count<=1e-8;
   const blocker=satisfied?undefined:config?.blockers[row.recipe],status=active?'In progress':!enabled?'Disabled':satisfied?'At target':blocker?'Waiting':'Ready';
   rows.push(`<tr data-automatic-process="${esc(l.id+'|'+actor+'|'+row.recipe)}"><td>${esc(processName(row.recipe))}</td><td>${site(l.id)}</td><td><button class="mp-list-item" data-actor-item="${esc(actor)}" data-actor-location="${l.id}">${itemAvatar(actor)}${esc(itemName(actor))}</button></td><td>${status}${!enabled&&active?'<small>Future batches disabled</small>':blocker&&enabled?`<small>${esc(blocker)}</small>`:''}</td><td><button data-actor-item="${esc(actor)}" data-actor-location="${l.id}">Configure</button></td></tr>`);
  }
 }
 return `<section class="mp-panel"><h2>Automatic processes</h2>${table('automatic-processes',['Process','Location','Actor','Status',''],rows.join(''),'No automatic processes configured.')}</section>`;
}
export function routeList(w:World){
 const rows=w.schedules.map(s=>{
  const flying=w.flights.filter(f=>f.scheduleId===s.id).length;
  return `<tr data-route-row="${s.id}"><td>${esc(s.name)}<small>${s.plan.mode==='MassDriver'?(s.plan.launcher==='lunar-sling'?'Lunar sling · ':'Mass driver · '):''}<button class="mp-list-item" data-library-item="${esc(s.plan.craft)}">${itemAvatar(s.plan.craft)}${esc(itemName(s.plan.craft))}</button>${s.target?' · '+s.target.mode.kind:''}${s.buyCargo?' · buys cargo':''}${s.allowEmpty?' · empty ferry':s.plan.returnToOrigin?' · carries return fuel':''}</small></td><td>${site(s.plan.origin)}</td><td>${site(s.plan.destination)}</td><td>${s.target?.progress.completedAt!==undefined?'Completed':!s.enabled?'Disabled':s.blocker?'Waiting':'Ready'}${flying?` · ${flying} in flight`:''}${s.enabled&&s.blocker?`<small>${esc(s.blocker)}</small>`:''}</td><td><button data-edit-schedule="${s.id}">Edit</button><button data-fly="${s.id}">Dispatch once</button><button data-schedule-toggle="${s.id}">${s.enabled?'Disable':'Enable'}</button><details><summary>Settings</summary><label>Priority<input type="number" data-schedule-priority="${s.id}" value="${s.priority}"></label><label>Concurrent fleet limit<input type="number" min="1" data-fleet="${s.id}" value="${s.fleetLimit}"></label><label>Minimum available payload (kg)<input type="number" min="0" data-minimum-payload="${s.id}" value="${s.minimumPayloadCapacityKg??0}"></label>${s.plan.mode==='MassDriver'?'':`<label><input type="checkbox" data-empty-ferry="${s.id}" ${s.allowEmpty?'checked':''}>Allow empty spacecraft departures</label>`}<p>${s.rules.map(r=>`${esc(itemName(r.item))} · priority ${r.priority}${r.target!==undefined?` · target ${display(r.target)}`:r.cap!==undefined?` · cap ${display(r.cap)}`:''}`).join('<br>')}</p><button data-delete-schedule="${s.id}">Delete route</button></details></td></tr>`;
 }).join('');
 return `<section class="mp-panel"><h2>Routes</h2>${table('routes',['Route','Origin','Destination','Status',''],rows,'No routes configured.')}</section>`;
}
export function localMissions(w:World,loc:string){
 return explorationContracts.filter(c=>c.destination===loc||(w.inventories[loc]?.[`nasa|${c.id}`]??0)>0||w.flights.some(f=>(f.cargo[`nasa|${c.id}`]??0)>0&&[f.plan.origin,f.plan.destination].includes(loc)));
}
export function missionPanel(w:World,loc:string){
 const missions=localMissions(w,loc);
 return `<aside class="mp-panel"><h2>Payoff missions</h2>${missions.map(c=>{
  const paid=w.paidContracts.includes(c.id),here=(w.inventories[loc]?.[`nasa|${c.id}`]??0)>0;
  return `<article class="mp-contract"><strong>${esc(c.label)}</strong><p>${paid?`Paid $${display(c.rewardUsd)}`:`Reward: $${display(c.rewardUsd)}`}</p><p>${c.condition==='operational-base'?`Operate a factory and refinery at ${esc(placeName(c.destination))}.`:`Deliver the supplied package to ${esc(placeName(c.destination))}.`}</p>${!paid&&here?`<button data-contract="${c.id}">Plan package delivery</button>`:''}${!paid&&c.id==='nasa-saturn-orbiter'?'<small>Saturn transfer not yet available.</small>':''}</article>`;
 }).join('')||'<p>No missions at this location.</p>'}</aside>`;
}
