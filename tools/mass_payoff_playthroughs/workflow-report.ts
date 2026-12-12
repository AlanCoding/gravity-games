/** Human-readable expansion of the configuration behind a preset submission. */
import {readFileSync,writeFileSync} from 'node:fs';
import '../../src/games/mass-payoff/runtime/register';
import {deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {allTargets} from '../../src/games/mass-payoff/runtime/target-reservations';
const root=process.argv[2],w=deserialize(readFileSync(`${root}/save.json`,'utf8')),rows=allTargets(w),names=new Map(rows.map(r=>[r.target.id,r.target.name]));
const id=(s:string)=>s.replace(/[^a-zA-Z0-9]/g,'_');
const lines=['# Expanded workflow configuration','',`${rows.length} Targets (${rows.filter(r=>r.schedule).length} route-owned), plus ${w.supplyPolicies.length} standing purchasing/filling policies. A preset submission is not a count of the decisions needed to author it.`, '', '## Dependency graph','','```mermaid','flowchart LR'];
for(const {target:t,location,schedule} of rows)lines.push(`  ${id(t.id)}["${t.name.replaceAll('"',"'")} · ${t.mode.kind} · ${location}${schedule?' → '+schedule.plan.destination:''}"]`);
for(const {target:t} of rows)for(const parent of new Set([...(t.workflow?.dependsOn??[]),...rows.filter(r=>r.target.nextTargetId===t.id).map(r=>r.target.id)]))lines.push(`  ${id(parent)} --> ${id(t.id)}`);
lines.push('```','','## Target definitions','');
for(const {target:t,location,schedule} of rows){
 lines.push(`### ${t.name}`,'',`- Owner: ${location}${schedule?' → '+schedule.plan.destination:''}`,`- Mode: \`${JSON.stringify(t.mode)}\``,`- State: ${t.progress.completedAt!==undefined?'completed':t.enabled?'enabled':'waiting / disabled'}`,`- Depends on: ${(t.workflow?.dependsOn??[]).map(i=>names.get(i)??i).join(', ')||'None; parallel root'}`);
 if(t.condition)lines.push(`- Completion condition: \`${JSON.stringify(t.condition)}\``);
 lines.push('','Composition: item counts; continuous materials in kg.','','| Item | Quantity per scale |','|---|---:|',...Object.entries(t.composition).map(([i,q])=>`| ${i} | ${q} |`),'');
}
lines.push('## Automatic material reservations','','These are runtime claims, not workflow nodes. Requested inputs and held physical inventory are shown separately.','','```json',JSON.stringify(w.automaticReservations??[],null,2),'```','');
lines.push('## Standing purchasing and filling','','```json',JSON.stringify(w.supplyPolicies,null,2),'```','');
writeFileSync(`${root}/CONFIGURATION.md`,lines.join('\n'));
