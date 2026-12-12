import type {World} from '../runtime/state';
import {contents} from '../runtime/materials';
import {itemName} from '../runtime/content';
import {display} from '../runtime/exact';
const esc=(s:unknown)=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function automaticReservationList(w:World){
 const rows=w.automaticReservations??[];
 return `<section aria-label="Automatic reservations"><h3>Automatic reservations</h3>${rows.length?rows.map(a=>{const owner=w.locationPlans?.[a.location]?.targets.find(t=>t.id===a.ownerTargetId);return `<details><summary>${esc(a.recipeId)} · ${esc(a.location)} · Automatic</summary><p>Owner: ${esc(owner?.name??a.ownerTargetId)} · ${a.batchCount} batch · Machinery remains available while saving.</p><table><thead><tr><th>Input</th><th>Held</th><th>Required</th><th>Shortage</th></tr></thead><tbody>${Object.entries(a.requestedInputs).map(([id,q])=>{const held=contents(a.heldInputs,id);return `<tr><td>${esc(itemName(id))}</td><td>${display(held)}</td><td>${display(q)}</td><td>${display(Math.max(0,q-held))}</td></tr>`;}).join('')}</tbody></table><p>Repair and upkeep may use held inputs. Cancel or disable the owning Target to release this reservation.</p></details>`;}).join(''):'<p>No automatic reservations.</p>'}</section>`;
}
