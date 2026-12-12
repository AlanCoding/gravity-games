import {siteArea,areaDomain} from '../runtime/site-area';
import {locations} from '../data/catalog';
import {functionUnits} from '../data/requirements';
import {commercialIncome} from '../runtime/engine';
import {functionBudget,powerExportBudget} from '../runtime/production';
import {allocatePowerLinks,powerLinks} from '../runtime/service-links';
import type {World} from '../runtime/state';
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const number=(n:number)=>n.toLocaleString(undefined,{maximumFractionDigits:2});
const serviceLabels:Record<string,string>={'electric-power':'Power','heat-rejection':'Cooling',intelligence:'Intelligence',information:'Information',construction:'Construction',services:'Civil services','service-work':'Service work','habitat-volume':'Habitat space'};
export function servicesView(w:World,draft={path:'leo:earth',megawatts:'10'}){
 const income=commercialIncome(w),flows=allocatePowerLinks(w,loc=>powerExportBudget(w,loc)).flows;
 const label=(id:string)=>esc(locations.find(l=>l.id===id)?.label??id);
 return `<h2>Services</h2><p>Intelligence exported to Earth: ${number(income.exportedTokensPerSecond)} tokens/s · $${number(income.aiDailyUsd)}/day</p>
 <table><thead><tr><th>Location</th><th>Available services</th></tr></thead><tbody>${locations.filter(l=>l.kind!=='accounting'&&Object.keys(w.inventories[l.id]??{}).length).map(l=>{const budget=functionBudget(w,l.id);if(!Object.values(budget).some(q=>q!==0))return '';return `<tr><td>${label(l.id)}</td><td>${Object.entries(budget).filter(([key,q])=>q!==0&&!(key==='gravity-area'&&l.gravityMps2>=1)).map(([key,q])=>`${esc(serviceLabels[key]??key)}: ${number(key==='electric-power'||key==='heat-rejection'?q/1e6:q)} ${key==='electric-power'||key==='heat-rejection'?'MW':functionUnits[key as keyof typeof functionUnits]??''}`).join(' · ')||'—'}</td></tr>`;}).join('')}</tbody></table>
 <details><summary>Installed area</summary>${[...new Set(locations.filter(l=>l.kind!=='accounting').map(l=>areaDomain(l.id)))].map(domain=>{const loc=locations.find(l=>areaDomain(l.id)===domain)!;const a=siteArea(w,loc.id);return Number.isFinite(a.limits.solar)?`<p>${esc(domain)} · solar ${number(a.used.solar/1e6)} / ${number(a.limits.solar/1e6)} km² · radiators ${number(a.used.radiator/1e6)} / ${number(a.limits.radiator/1e6)} km² · ground ${number(a.used.ground/1e6)} / ${number(a.limits.ground/1e6)} km²</p>`:'';}).join('')}</details><h3>Power links</h3>${(w.serviceLinks??[]).map(l=>{const f=flows.find(f=>f.id===l.id);return `<div class="mp-live-row"><strong>${label(l.source)} → ${label(l.destination)}</strong><span>${number((f?.inputW??0)/1e6)} MW sent · ${number((f?.receivedW??0)/1e6)} MW received</span><button data-power-toggle="${l.id}">${l.enabled?'Disable':'Enable'}</button><button data-power-remove="${l.id}">Remove</button></div>`;}).join('')||'<p>No power links.</p>'}
 <details><summary>+ Power link</summary><label>Connection<select data-power-path>${powerLinks.map(([a,b])=>`<option value="${a}:${b}" ${draft.path===`${a}:${b}`?'selected':''}>${label(a)} → ${label(b)}</option>`).join('')}</select></label><label>Source power (MW)<input data-power-mw type="number" min="0" value="${esc(draft.megawatts)}"></label><p>Requires online transmitters, receivers and cooling. Receives 64% of source power.</p><button data-power-create>Create link</button></details>`;
}
