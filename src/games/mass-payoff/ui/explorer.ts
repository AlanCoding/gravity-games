import {operatingUses} from '../data/construction-power';
import { items,locations,type Recipe } from '../data/catalog';
import { compositionSlices,elementalMassView,initialMassView,materialShortfalls,quantityMass,recipeLinks,type MassView } from '../data/composition-view';
import { itemAvatar,locationAvatar,catalogAvatar } from './avatars';
import {libraryConcepts,itemTier,inCatalogFilter,catalogFilterLabels,type CatalogFilter} from '../data/library';
import {itemProcesses} from '../data/process-index';
import './explorer.css';
const esc=(value:string|number)=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const mass=(q:number)=>{
  const kg=Number(q);
  return kg>=1e12?`${kg.toExponential(3)} kg`:kg>=1000?`${(kg/1000).toLocaleString('en-US',{maximumSignificantDigits:5})} t`:`${kg.toLocaleString('en-US',{maximumSignificantDigits:5})} kg`;
};
const color=(id:string)=>{let hash=0;for(const c of id)hash=(hash*31+c.charCodeAt(0))>>>0;return `hsl(${hash%360} 48% 64%)`;};
const percent=(part:number,total:number)=>{
  if(!total)return '0%';const hundredths=part*10000/total;
  return hundredths===0&&part>0?'<0.01%':`${Number(hundredths)/100}%`;
};
const itemLink=(id:string,label=items[id]?.name??id)=>`<button class="mp-text-button" data-inspect="${esc(id)}">${esc(label)}</button>`;
function stockText(stock:Record<string,number>) {
  return Object.entries(stock).map(([id,q])=>`${itemLink(id)} <span>${esc(q.toLocaleString('en-US',{maximumSignificantDigits:6}))} ${items[id].discrete?'units':'kg'}</span>`).join(' · ')||'None';
}
function recipeCard(recipe:Recipe,stock:MassView) {
  const missing=materialShortfalls(recipe,stock);
  const inputs=[stockText(recipe.inputs),...Object.entries(recipe.elementInputs).map(([el,kg])=>`${esc(kg)} kg ${esc(el)} in any pure form`)].join(' · ');
  const requirements=operatingUses(recipe).map(use=>use.kind==='use-item'?`${itemLink(use.item)} × ${use.quantity}`:`${esc(use.function)}: ${use.amount.toLocaleString('en-US',{maximumSignificantDigits:5})} ${esc(use.unit)}`).join(' · ')||'None';
  return `<article class="mp-recipe"><h4>${esc(recipe.id.replace(/-/g,' '))}</h4><dl><dt>Consumes</dt><dd>${inputs}</dd><dt>Produces</dt><dd>${stockText(recipe.outputs)}</dd><dt>Uses while running</dt><dd>${requirements}</dd><dt>Batch duration</dt><dd>${(recipe.durationSeconds/3600).toLocaleString('en-US',{maximumSignificantDigits:5})} hours · ${esc(recipe.environment)}</dd>${recipe.emits.length?`<dt>Delivers while running</dt><dd>${recipe.emits.map(x=>`${esc(x.function)}: ${x.amount.toLocaleString('en-US',{maximumSignificantDigits:5})} ${esc(x.unit)}`).join(' · ')}</dd>`:''}</dl><p class="mp-note">${missing.length?`Starting material shortfall: ${missing.map(x=>`${esc(x.label)} ${mass(x.mass)}`).join(' · ')}`:'Material inputs available for one batch. Equipment and operating capacity must also be supplied.'}</p></article>`;
}
export function pie(rows:ReturnType<typeof compositionSlices>['slices'],label:(id:string)=>string) {
  if(!rows.length)return '<div class="mp-empty-chart">No visible mass</div>';
  if(rows.length===1)return `<svg class="mp-pie" viewBox="0 0 240 240" aria-label="Composition by mass"><circle cx="120" cy="120" r="104" fill="${color(rows[0].id)}" role="button" tabindex="0" data-hide="${esc(rows[0].id)}" aria-label="Hide ${esc(label(rows[0].id))}"><title>${esc(label(rows[0].id))}</title></circle></svg>`;
  let angle=-Math.PI/2;
  const wedges=rows.map(row=>{
    const start=angle;angle+=row.fraction*Math.PI*2;if(row.fraction<1e-9)return '';
    const point=(a:number)=>`${120+104*Math.cos(a)},${120+104*Math.sin(a)}`;
    return `<path d="M120,120 L${point(start)} A104,104 0 ${row.fraction>0.5?1:0} 1 ${point(angle)} Z" fill="${color(row.id)}" stroke="#112330" stroke-width="0.7" role="button" tabindex="0" data-hide="${esc(row.id)}" aria-label="Hide ${esc(label(row.id))}"><title>${esc(label(row.id))} · ${mass(row.mass)}</title></path>`;
  }).join('');
  return `<svg class="mp-pie" viewBox="0 0 240 240" aria-label="Composition by mass. Select a slice to hide it.">${wedges}</svg>`;
}
/** Initial-world explorer: all interactions are projections; no stock or save mutation. */
export function renderInventoryExplorer(container:HTMLElement) {
  let locationId='earth',mode:'items'|'elements'='items',selected='earth-economy',showComposition=true,carrierElement:string|null=null;
  let filter:CatalogFilter='beginner';
  const ignored=new Map<string,Set<string>>();
  const stockCache=new Map(locations.map(location=>[location.id,initialMassView(location.id)]));
  container.innerHTML='<section class="mp-explorer"></section>';
  const root=container.querySelector<HTMLElement>('.mp-explorer')!;
  function render(focus?:string) {
    const location=locations.find(l=>l.id===locationId)!,stock=stockCache.get(locationId)!;
    const key=`${locationId}:${mode}`;if(!ignored.has(key))ignored.set(key,new Set());
    const hidden=ignored.get(key)!,chartStock=mode==='items'?stock:elementalMassView(stock),chart=compositionSlices(chartStock,hidden);
    const label=(id:string)=>mode==='items'?items[id].name:id;
    const item=items[selected],links=recipeLinks(selected);
    const catalogItems=Object.values(items).filter(i=>inCatalogFilter(itemTier(i.id),filter));
    const concepts=libraryConcepts.filter(c=>inCatalogFilter(c.tier,filter));
    const stockRows=Object.entries(stock).filter(([id,q])=>q>0&&(!carrierElement||items[id].composition[carrierElement])).sort((a,b)=>a[1]>b[1]?-1:a[1]<b[1]?1:0);
    const group=(title:string,entries:Recipe[],open=false)=>`<details class="mp-recipe-group" ${open?'open':''}><summary>${esc(title)} <span>${entries.length}</span></summary>${entries.map(r=>recipeCard(r,stock)).join('')||'<p class="mp-note">No processes in this category.</p>'}</details>`;
    root.innerHTML=`<header class="mp-header"><div><p class="mp-eyebrow">MASS PAYOFF · INITIAL WORLD · 2027</p><h1>Inventory atlas</h1><p>Explore the matter. Follow what it can become.</p></div><a href="#">Gravity Games</a></header>
      <div class="mp-tabs mp-catalog-filters" aria-label="Catalog scope">${Object.entries(catalogFilterLabels).map(([id,label])=>`<button data-filter="${id}" aria-pressed="${filter===id}">${esc(label)}</button>`).join('')}</div><p class="mp-note">Scope filters the catalog browser. Local inventory and composition always show all matter. ${catalogItems.length} defined Items · ${concepts.length} concepts.</p>
      <div class="mp-controls"><label>Location<select data-location>${locations.map(l=>`<option value="${esc(l.id)}" ${l.id===locationId?'selected':''}>${esc(l.label)}</option>`).join('')}</select></label><label>Browse Items<select data-item>${!catalogItems.some(i=>i.id===selected)?`<option value="${esc(selected)}" selected>${esc(item.name)} · outside filter</option>`:''}${catalogItems.sort((a,b)=>a.name.localeCompare(b.name)).map(i=>`<option value="${esc(i.id)}" ${i.id===selected?'selected':''}>${esc(i.name)}</option>`).join('')}</select></label></div>
      <section class="mp-place"><div class="mp-location-art">${locationAvatar(location.id)}</div><div><p class="mp-eyebrow">${esc(location.kind)}${location.travelAllowed===false?' · accounting location':''}</p><h2>${esc(location.label)}</h2><p>${esc(location.note||'A location for material, machines and everything they can build.')}</p><p class="mp-note">${location.solarDistanceAu} AU · ${Math.round(location.solarAvailability*100)}% averaged solar availability · ${location.gravityMps2} m/s²</p></div><button data-composition aria-expanded="${showComposition}">Composition</button></section>
      ${showComposition?`<section class="mp-panel"><div class="mp-panel-heading"><h2>Composition by mass</h2><div class="mp-tabs"><button data-mode="items" aria-pressed="${mode==='items'}">Items</button><button data-mode="elements" aria-pressed="${mode==='elements'}">Elements</button></div></div><div class="mp-chart-layout"><div>${pie(chart.slices,label)}<p class="mp-note">Select a slice or Hide to reveal smaller components.</p></div><div><p><strong>${mass(chart.visible)}</strong> shown · ${mass(chart.total)} total</p><p class="mp-note">${mass(chart.hidden)} hidden. Percentages use visible mass; inventory is unchanged.</p><div class="mp-ignored">${[...hidden].map(id=>`<button data-restore="${esc(id)}">Restore ${esc(label(id))}</button>`).join('')}${hidden.size?'<button data-clear>Restore all</button>':''}</div><div class="mp-legend">${chart.slices.map(row=>`<div class="mp-legend-row"><span class="mp-swatch" style="background:${color(row.id)}"></span>${mode==='items'?itemLink(row.id):`<button class="mp-text-button" data-element="${esc(row.id)}">${esc(row.id)} · show carriers</button>`}<span>${mass(row.mass)}</span><span title="${percent(row.mass,chart.total)} of the full inventory">${percent(row.mass,chart.visible)}</span><button data-hide="${esc(row.id)}" aria-label="Hide ${esc(label(row.id))}">Hide</button></div>`).join('')||'<p>No mass to display. Restore hidden components or choose another location.</p>'}</div></div></div></section>`:''}
      <div class="mp-main-grid"><section class="mp-panel"><div class="mp-panel-heading"><h2>Local inventory</h2><span>${stockRows.length} forms</span></div>${carrierElement?`<p>Containing ${esc(carrierElement)} <button data-unfilter>Show all</button></p>`:''}<div class="mp-item-list">${stockRows.map(([id,q])=>`<button class="mp-item-row" data-inspect="${esc(id)}" aria-pressed="${id===selected}">${itemAvatar(id)}<span><strong>${esc(items[id].name)}</strong><small>${items[id].discrete?`${(q/quantityMass(id,1)).toLocaleString('en-US')} units · `:''}${mass(q)}</small></span></button>`).join('')||'<p class="mp-note">No starting stock here. Browse any Item above to explore its processes.</p>'}</div></section>
      <section class="mp-panel mp-inspector"><header class="mp-item-heading">${itemAvatar(selected)}<div><p class="mp-eyebrow">${esc(item.kind)} · ${item.discrete?'whole units':'mass-valued'}</p><h2 tabindex="-1" data-detail-title>${esc(item.name)}</h2><p>${mass(stock[selected]??0)} at ${esc(location.label)}</p></div></header><p class="mp-note">${item.discrete?`${item.kgPerUnit.toLocaleString('en-US')} kg per unit`:'Quantities measured in kg, including fractional kg'} · ${Object.entries(item.composition).map(([el,f])=>`${esc(el)} ${(f*100).toLocaleString('en-US',{maximumSignificantDigits:4})}%`).join(' · ')}</p>
      ${item.provides.length?`<p>Provides: ${item.provides.map(p=>`${esc(p.function)} ${p.amount.toLocaleString('en-US',{maximumSignificantDigits:4})} ${esc(p.unit)} per inventory unit${p.scaling==='solar'?' at 1 AU before illumination adjustment':''}`).join(' · ')}</p>`:''}
      ${item.endOfLife||item.wear?`<p>Wear produces ${itemLink(item.wear?.brokenItem??item.endOfLife!.brokenItem)}. ${item.wear?`${item.wear.activeUseSeconds/86400} active-use days`:`${item.lifetimeDays} calendar days`}.</p>`:''}
      <div class="mp-activity"><strong>Activity at this location</strong><p>No active processors or scheduled flights in this starting inventory. Process rows show the material shortfall for one batch.</p></div>
      ${group('Processes run by this Item',itemProcesses(selected),true)}${group('Produces this Item',links.produces)}${group('Consumes this Item or its pure form',links.consumes)}${group('Uses this Item or its functions',links.uses)}${group('Supports this Item',links.supports)}
      </section></div>
      <section class="mp-panel mp-concept-shelf"><h2>Design library · ${esc(catalogFilterLabels[filter])}</h2><p class="mp-note">Concepts have a role and artwork. Their missing engineering fields are listed below; they cannot enter inventory until specified.</p><div class="mp-concept-grid">${concepts.map(c=>`<details class="mp-concept"><summary>${catalogAvatar('concept',c.id)}<span><strong>${esc(c.name)}</strong><small>${esc(c.family)} · concept</small></span></summary><p>${esc(c.purpose)}</p><p class="mp-note">Needs: ${c.missing.map(esc).join('; ')}.</p>${c.prototypeProgram?`<p>Physical prototype program: ${esc(c.prototypeProgram)}${c.prototypeProgram==='nswr'?' · four stages of four distinct test units before the mature design. Test specifications pending.':'. Test specifications pending.'}</p>`:''}</details>`).join('')}</div></section>`;
    if(focus)root.querySelector<HTMLElement>(focus)?.focus({preventScroll:true});
  }
  function action(element:Element) {
    const target=element.closest<HTMLElement>('[data-hide],[data-restore],[data-inspect],[data-mode],[data-clear],[data-composition],[data-element],[data-unfilter],[data-filter]');if(!target)return;
    const key=`${locationId}:${mode}`,hidden=ignored.get(key)!;
    if(target.dataset.filter){filter=target.dataset.filter as CatalogFilter;render(`[data-filter="${filter}"]`);}
    else if(target.dataset.hide){hidden.add(target.dataset.hide);render('[data-clear]');}
    else if(target.dataset.restore){hidden.delete(target.dataset.restore);render('[data-clear]');}
    else if('clear' in target.dataset){hidden.clear();render('[data-mode]');}
    else if(target.dataset.inspect){selected=target.dataset.inspect;render('[data-detail-title]');}
    else if(target.dataset.mode){mode=target.dataset.mode as typeof mode;render(`[data-mode="${mode}"]`);}
    else if('composition' in target.dataset){showComposition=!showComposition;render('[data-composition]');}
    else if(target.dataset.element){carrierElement=target.dataset.element;render();}
    else if('unfilter' in target.dataset){carrierElement=null;render();}
  }
  root.addEventListener('click',event=>{if(event.target instanceof Element)action(event.target);});
  root.addEventListener('keydown',event=>{
    if((event.key==='Enter'||event.key===' ')&&event.target instanceof Element&&event.target.closest('svg [data-hide]')){event.preventDefault();action(event.target);}
  });
  root.addEventListener('change',event=>{
    if(!(event.target instanceof HTMLSelectElement))return;
    if('location' in event.target.dataset){locationId=event.target.value;carrierElement=null;render('[data-location]');}
    else {selected=event.target.value;render('[data-item]');}
  });
  render();
}
