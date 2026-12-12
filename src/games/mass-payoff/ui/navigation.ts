import {robotSpec} from './robot-spec';
import {items,locations,recipes,type Recipe} from '../data/catalog';
import {defaultElementForms} from '../data/forms';
import {libraryConcepts} from '../data/library';
import {robotCount} from '../runtime/pools';
import {type World} from '../runtime/state';
import {running} from '../runtime/production';
import {baseId,itemName,definition,isFluid,isRobot} from '../runtime/content';
import {display} from '../runtime/exact';
import {itemAvatar,locationAvatar} from './avatars';
import {esc,amount,placeName} from './format';
import {isNatural} from './natural';
export const presentItems=(w:World,loc:string)=>Object.keys(w.inventories[loc]??{}).filter(id=>w.inventories[loc][id]>0);
export const localRecipes=(w:World,loc:string)=>recipes.filter(r=>{
 if(r.subjectItem||r.emits.length)return false;
 const has=(id:string)=>id==='robot'?robotCount(w.inventories[loc])>0:(w.inventories[loc][id]??0)>0;
 return r.actorItem?has(r.actorItem):r.uses.some(u=>u.kind==='use-item'&&has(u.item));
});
export const cargoItems=(w:World,loc:string)=>presentItems(w,loc).filter(id=>{const d=definition(id);return !isFluid(id)&&(!d.offlineId||isRobot(id))&&id!=='earth-economy'&&(!d.populationGroup||id.startsWith('transit-'));});
export function siteItems(w:World,loc:string,natural=false){return presentItems(w,loc).filter(id=>natural||!isNatural(loc,id));}
export function systemFor(id:string):string{
 if(['earth','leo','heo','industrial-orbit','scoop-orbit','llo','moon-equator','moon-pole'].includes(id)||id.startsWith('earth-moon-'))return 'earth';
 if(id==='phobos'||id.startsWith('mars'))return 'mars';
 return id.replace(/-(orbit|atmosphere|interior)$/,'');
}
export function routeOverview(w:World,loc:string){
 const incoming=w.flights.filter(f=>!f.arrived&&f.plan.destination===loc),outgoing=w.flights.filter(f=>f.plan.origin===loc);
 const policies=w.schedules.filter(s=>s.enabled&&(s.plan.origin===loc||s.plan.destination===loc));
 return `<div class="mp-site-traffic"><span>↓ ${incoming.length} incoming</span><span>↑ ${outgoing.length} departing / returning</span><button data-route-location="${esc(loc)}">${policies.length} route policies →</button></div>`;
}
export function surfaceInventory(w:World,loc:string,natural:boolean,paused:boolean){
 const active=new Set(w.batches.filter(b=>b.location===loc&&running(b)).flatMap(b=>[b.actorItem??'',...Object.keys(b.reserved)]));
 const list=siteItems(w,loc,natural);
 return `<section class="mp-surface mp-surface-${systemFor(loc)} ${paused?'mp-motion-paused':''}" aria-label="Local objects"><div class="mp-panel-heading"><div><h2>Inventory</h2><p>${natural?'All present inventory':'Natural inventory hidden.'}</p></div><button data-action="show-natural" aria-pressed="${natural}">${natural?'Hide':'Show'} natural materials</button></div>${routeOverview(w,loc)}<div class="mp-surface-ground">${list.map((id,i)=>`<button class="mp-site-item" data-site-item="${esc(id)}" aria-busy="${active.has(id)||active.has(baseId(id))}" style="--scatter:${i%3*7}px;--tilt:${(i%5-2)*.45}deg"><span class="mp-smoke" aria-hidden="true"><i></i><i></i><i></i></span>${itemAvatar(baseId(id))}<strong>${esc(itemName(id))}</strong><span>${esc(amount(id,w.inventories[loc][id]))}</span><small>${active.has(id)||active.has(baseId(id))?'Working':'In inventory'}${isNatural(loc,id)?' · natural here':''}</small></button>`).join('')||'<p class="mp-empty-site">No items here.</p>'}</div></section>`;
}
export function layeredMap(w:World,layer:string){
 const places=locations.filter(l=>l.travelAllowed!==false),systems=[...new Set(places.map(l=>systemFor(l.id)))];
 const systemTitle=layer==='earth'?'Cislunar space':placeName(layer);
 const focus=places.filter(l=>systemFor(l.id)===layer);
 const traffic=(id:string)=>w.flights.filter(f=>systemFor(f.plan.origin)===id||systemFor(f.plan.destination)===id).length;
 return `<section class="mp-panel mp-navigation-map"><div class="mp-panel-heading"><div><h2>${layer==='solar'?'Solar system overview':esc(systemTitle)}</h2></div><div>${layer!=='solar'?'<button data-system="solar">← Solar system</button>':''}<button data-system="delta-v:${layer}">Delta-v map</button></div></div><div class="${layer==='solar'?'mp-solar-grid':'mp-system-grid'}">${layer==='solar'?systems.map((id,i)=>`<button data-system="${esc(id)}" class="mp-world-button" style="--orbit:${i%3*24}px">${locationAvatar(places.find(l=>l.id===id)?.id??places.find(l=>systemFor(l.id)===id)!.id)}<strong>${id==='earth'?'Earth & Moon':esc(placeName(id))}</strong><small>${places.filter(l=>systemFor(l.id)===id).length} locations · ${traffic(id)} ships underway</small></button>`).join(''):focus.map(l=>`<button data-open-site="${l.id}" class="mp-world-button">${locationAvatar(l.id)}<strong>${esc(l.label)}</strong><small>${siteItems(w,l.id).length} non-natural item types · ${w.batches.filter(b=>b.location===l.id&&running(b)).length} active processes</small></button>`).join('')}</div></section>`;
}
const ingredientLink=(id:string,q:number)=>`<button class="mp-library-ingredient" data-library-item="${esc(id)}">${itemAvatar(id)}${esc(itemName(id))} · ${esc(amount(id,q))}</button>`;
function recipeDetails(r:Recipe,depth=0,path:string[]=[]):string{
 const inputs={...r.inputs,...Object.fromEntries(Object.entries(r.elementInputs).map(([el,q])=>[defaultElementForms[el],q]))};
 return `<details class="mp-library-recipe"><summary>${esc(r.id.replace(/-/g,' '))}</summary><p>One batch: ${Object.entries(r.outputs).map(([id,q])=>`${esc(amount(id,q))} ${esc(itemName(id))}`).join(' + ')} · ${(r.durationSeconds/3600).toLocaleString(undefined,{maximumFractionDigits:3})} hours</p><ul>${Object.entries(inputs).map(([id,q])=>{const next=recipes.find(r=>r.id===`build-${id}`||r.id===`make-${id}`||r.id===`commission-${items[id]?.offlineId}`);return `<li>${ingredientLink(id,q)}${next&&depth<3&&!path.includes(next.id)?recipeDetails(next,depth+1,[...path,r.id]):''}</li>`;}).join('')}</ul><p>Equipment / services: ${r.uses.map(u=>u.kind==='use-item'?`${display(u.quantity)} ${esc(itemName(u.item))}`:`${display(u.amount)} ${esc(u.unit)} ${esc(u.function)}`).join(' · ')||'None'}${r.environment==='vacuum'?' · vacuum only':''}${r.minimumGravityMps2!==undefined?` · gravity ≥ ${r.minimumGravityMps2} m/s²`:''}${r.maximumGravityMps2!==undefined?` · gravity ≤ ${r.maximumGravityMps2} m/s²`:''}</p></details>`;
}
export function referenceLibrary(kind:string,query:string,selection:string){
 const matches=(s:string)=>s.toLowerCase().includes(query.toLowerCase());
 let body='';
 if(kind==='locations')body=locations.filter(l=>matches(l.label)).map(l=>`<details class="mp-library-card"><summary>${locationAvatar(l.id)}${esc(l.label)}</summary><p>${esc(l.note)} · ${l.vacuum?'Vacuum':'Non-vacuum'} · ${l.solarDistanceAu} AU</p><h3>Natural inventory at the start</h3>${l.naturalItems.map(id=>ingredientLink(id,l.initialInventoryKg[id]??0)).join('')||'<p>No authored natural deposits here.</p>'}${l.travelAllowed!==false?`<button data-open-site="${l.id}">Open this location in Play</button>`:''}</details>`).join('');
 else if(kind==='processes')body=recipes.filter(r=>matches(r.id)).map(r=>recipeDetails(r)).join('');
 else if(kind==='concepts')body=libraryConcepts.filter(c=>matches(c.name)).map(c=>`<details class="mp-library-card"><summary>${esc(c.name)} · concept</summary><p>${esc(c.purpose)}</p><p>Not playable yet. Still needs: ${c.missing.map(esc).join(', ')}.</p></details>`).join('');
 else{
  const chosen=items[selection]??items.robot;
  body=`<div class="mp-reference-layout"><div class="mp-reference-index">${Object.values(items).filter(i=>matches(i.name)).map(i=>`<button data-library-item="${i.id}" aria-pressed="${i.id===chosen.id}">${itemAvatar(i.id)}${esc(i.name)}</button>`).join('')}</div><article class="mp-reference-detail"><div class="mp-item-heading">${itemAvatar(chosen.id)}<div><h2>${esc(chosen.name)}</h2><p>${chosen.discrete?`${display(chosen.kgPerUnit)} kg per item`:'Measured in kilograms'} · ${esc(chosen.kind)}</p></div></div>${robotSpec(chosen.id)}${chosen.minimumGravityMps2!==undefined?`<p>Operating gravity ≥ ${chosen.minimumGravityMps2} m/s².</p>`:''}${chosen.maximumGravityMps2!==undefined?`<p>Operating gravity ≤ ${chosen.maximumGravityMps2} m/s².</p>`:''}${chosen.operatingEnvironment==='vacuum'?'<p>Operates only in vacuum.</p>':''}<p>${Object.entries(chosen.composition).map(([el,q])=>`${el} ${display(q*100)}%`).join(' · ')}</p>${chosen.provides.length?`<p>Provides: ${chosen.provides.map(p=>`${display(p.amount)} ${esc(p.unit)} ${esc(p.function)}`).join(' · ')}</p>`:''}<h3>Build dependencies and other production routes</h3>${recipes.filter(r=>(r.outputs[chosen.id]??0)>0).map(r=>recipeDetails(r)).join('')||'<p>No production recipe. See natural occurrence or Earth offers.</p>'}${recipes.some(r=>r.actorItem===chosen.id)?`<h3>Processes performed</h3>${recipes.filter(r=>r.actorItem===chosen.id).map(r=>recipeDetails(r)).join('')}`:''}<h3>Natural occurrence</h3><p>${locations.filter(l=>l.naturalItems.includes(chosen.id)).map(l=>esc(l.label)).join(' · ')||'Not listed as a natural deposit.'}</p><button data-library-build="${chosen.id}">Inspect a build at your current location</button></article></div>`;
 }
 return `<section class="mp-panel"><h2>Library</h2><p>Item types, locations and recipes.</p><nav class="mp-live-nav">${[['items','Items'],['locations','Locations'],['processes','Processes'],['concepts','Future concepts']].map(([id,label])=>`<button data-library-kind="${id}" aria-current="${kind===id?'page':'false'}">${label}</button>`).join('')}</nav><label>Find in the catalog<input data-field="librarySearch" value="${esc(query)}" placeholder="Name or process"></label>${body}</section>`;
}
