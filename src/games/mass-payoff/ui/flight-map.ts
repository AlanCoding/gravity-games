import {systemFor,siteItems} from './navigation';
import { available, type World,type Flight } from '../runtime/state';
import { baseId,itemName } from '../runtime/content';
import { mapRoutes } from './logistics';
import { itemAvatar, locationAvatar } from './avatars';
import { amount, esc, placeName } from './format';
import {mapNodes as allNodes,flightProgress,flightPosition,routeShape} from './flight-motion';
import {naturalBadge} from './natural';

const allLinks=[
  {a:'earth',b:'leo',x:192,y:393}, {a:'leo',b:'heo',x:50,y:183},
  {a:'leo',b:'industrial-orbit',x:245,y:254}, {a:'industrial-orbit',b:'scoop-orbit',x:419,y:123},
  {a:'leo',b:'llo',x:410,y:312}, {a:'llo',b:'moon-equator',x:525,y:375},
  {a:'llo',b:'moon-pole',x:785,y:375}, {a:'leo',b:'mars-orbit',x:723,y:72,curve:true},
  {a:'mars-orbit',b:'mars',x:1102,y:388},
];
const dv=(v:number|null)=>v===null?'Staged launch':`${(v/1000).toLocaleString('en-US',{maximumFractionDigits:2})} km/s`;
export function flightMap(w:World,selected:string,inspected?:Flight,scope=systemFor(selected)):string {
  if(scope!=='solar'&&systemFor(selected)!==scope)selected=scope==='earth'?'earth':'mars';
  const nodes=allNodes.filter(n=>scope==='solar'?['leo','mars-orbit'].includes(n.id):systemFor(n.id)===scope);
  const links=allLinks.filter(l=>nodes.some(n=>n.id===l.a)&&nodes.some(n=>n.id===l.b));
  const flights=w.flights.filter(f=>scope==='solar'?systemFor(f.plan.origin)!==systemFor(f.plan.destination):systemFor(f.plan.origin)===scope&&systemFor(f.plan.destination)===scope);
  const routes=mapRoutes.filter(r=>r.from===selected),free=available(w,selected);
  const visible=new Set(siteItems(w,selected));
  const local=Object.entries(free).filter(([id,q])=>q>0&&visible.has(id)).sort(([a],[b])=>a.localeCompare(b)).slice(0,5);
  const focus=inspected?(w.flights.find(f=>f.id===inspected.id)??inspected):undefined;
  return `<section class="mp-panel mp-map-panel"><div class="mp-panel-heading"><div><h2>${scope==='solar'?'Solar system':scope==='earth'?'Cislunar system':placeName(scope)} delta-v map</h2></div><span class="mp-map-key"><i></i> Selected location <em>↔</em> Both directions</span></div>
    ${focus?flightInspector(w,focus):''}<div class="mp-map-scroll" data-view-scroll="flight" tabindex="0" aria-label="Delta-v navigation chart. Scroll horizontally on small screens."><div class="mp-flight-chart">
    <svg class="mp-route-lines" viewBox="0 0 1200 565" aria-hidden="true"><defs><marker id="mp-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="m0 0 10 5-10 5Z" fill="#67999f"/></marker></defs>${links.map(l=>{const a=nodes.find(n=>n.id===l.a)!,b=nodes.find(n=>n.id===l.b)!;return `<path class="${selected===l.a||selected===l.b?'mp-route-active':''}" d="${l.curve?`M${a.x} ${a.y} C280 -28 980 -28 ${b.x} ${b.y}`:`M${a.x} ${a.y} L${b.x} ${b.y}`}" marker-start="url(#mp-arrow)" marker-end="url(#mp-arrow)"/>`;}).join('')}${flights.map(f=>`<path class="mp-active-flight-path" d="${routeShape(f.plan.origin,f.plan.destination)?.path??''}"/>`).join('')}</svg>
    ${links.map(l=>{const route=mapRoutes.find(r=>r.from===l.a&&r.to===l.b)!,back=mapRoutes.find(r=>r.from===l.b&&r.to===l.a);const label=route.dv===null?'Staged ↑ · 0.25 ↓':back&&route.dv!==back.dv?`${route.dv!/1000} ↓ · ${back.dv!/1000} ↑`:`${route.dv!/1000} ↔`;return `<span class="mp-route-label" style="left:${l.x}px;top:${l.y}px" title="${esc(route.note)}">${label}${l.curve?'<small>260 d · Mars windows</small>':''}</span>`;}).join('')}
    ${nodes.map(n=>{const stock=available(w,n.id),count=Object.values(stock).filter(q=>q>0).length,active=n.id===selected;return `<button class="mp-map-node ${active?'is-current':''}" ${scope==='solar'?`data-system="delta-v:${systemFor(n.id)}"`:`data-location="${n.id}"`} style="left:${n.x}px;top:${n.y}px" aria-pressed="${active}" aria-label="Work at ${esc(placeName(n.id))}">${locationAvatar(n.id)}<strong>${scope==='solar'?(n.id==='leo'?'Earth system':'Mars system'):n.label}</strong><small>${active?'● Working here':count?`${count} inventory types`:'No inventory'}</small></button>`;}).join('')}
    ${flights.map(f=>{const p=flightPosition(f,w.time);return p?`<button class="mp-flight-marker ${focus?.id===f.id?'is-selected':''}" data-map-flight="${f.id}" style="left:${p.x}px;top:${p.y}px" aria-label="Inspect ${esc(itemName(f.plan.craft))} ${f.id} to ${esc(placeName(flightProgress(f,w.time).to))}" title="${esc(f.id)} · ${esc(itemName(f.plan.craft))}">${itemAvatar(f.plan.craft)}<small>${f.id.replace('flight-','#')}</small></button>`:'';}).join('')}
    </div></div><div class="mp-flight-roster">${flights.map(f=>`<button data-inspect-flight="${f.id}">${itemAvatar(f.plan.craft)}<span>${esc(f.id)} · ${esc(placeName(flightProgress(f,w.time).to))}<small>${flightProgress(f,w.time).phase} · ${Math.round(flightProgress(f,w.time).total*100)}%</small></span></button>`).join('')||'<span>No ships in flight.</span>'}</div>
  </section>${scope==='solar'?'':`<div class="mp-map-desk"><section class="mp-panel"><p class="mp-eyebrow">DEPARTURES FROM ${esc(placeName(selected).toUpperCase())}</p><h2>Departures</h2><div class="mp-departures">${routes.map(r=>`<button data-route-to="${r.to}" class="mp-route-card">${locationAvatar(r.to)}<span><strong>${esc(placeName(r.to))}</strong><small>${r.days} days${r.window?' · departure windows':''}</small></span><b>${dv(r.dv)} <span>→</span></b></button>`).join('')||'<p>No transport route is modeled here yet. You can inspect inventory, but cannot send a flight.</p>'}</div></section><section class="mp-panel"><p class="mp-eyebrow"></p><h2>Local inventory</h2>${local.map(([id,q])=>`<button class="mp-locker-item" data-inspect="${esc(id)}">${itemAvatar(baseId(id))}<span>${esc(amount(id,q))}${naturalBadge(selected,id)}<small>${esc(id.startsWith('tank|')?'Contained cargo':baseId(id).replace(/-/g,' '))}</small></span></button>`).join('')||'<p>No inventory here.</p>'}<button data-tab="inventory">Open full inventory →</button></section></div>
  `}`;
}

function flightInspector(w:World,f:Flight){
  const completed=!w.flights.some(v=>v.id===f.id),p=flightProgress({...f,arrived:completed||f.arrived},w.time),delivered=f.arrived||completed;
  return `<section class="mp-flight-inspector" data-flight-details><div class="mp-panel-heading"><div class="mp-item-heading">${itemAvatar(f.plan.craft)}<div><p class="mp-eyebrow">${esc(f.id)} · ${completed?'COMPLETE':p.phase.toUpperCase()}</p><h3>${esc(itemName(f.plan.craft))}</h3></div></div><button data-close-flight aria-label="Close flight inspector">×</button></div><div class="mp-flight-details-grid"><div><p><strong>${esc(placeName(p.from))} → ${esc(placeName(p.to))}</strong></p><p>${completed?'Journey complete':`${Math.round(p.total*100)}% of journey · ${(Number(p.remaining)/86400).toLocaleString('en-US',{maximumFractionDigits:2})} days remaining`}</p><progress max="1" value="${p.total}"></progress><p class="mp-note">${f.plan.returnToOrigin?'Returns to origin after delivery.':'One-way; the craft stays at its destination.'}</p></div><div><h4>${delivered?'Delivered cargo (receipt)':'Cargo aboard'}</h4><div class="mp-flight-cargo">${Object.entries(f.cargo).map(([id,q])=>`<div>${itemAvatar(baseId(id))}<span>${esc(itemName(delivered&&f.plan.destination==='leo'&&id.startsWith('customer|')?'delivered-commercial':id))}<small>${esc(amount(id,q))}</small></span></div>`).join('')||'<p>Empty ferry</p>'}</div>${delivered?`<small>Delivered to ${esc(placeName(f.plan.destination))}. Receipt records the original manifest.</small>`:''}</div></div></section>`;
}
