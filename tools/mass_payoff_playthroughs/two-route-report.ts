import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {robotCount} from '../../src/games/mass-payoff/runtime/pools';
import {contents} from '../../src/games/mass-payoff/runtime/materials';
import {hash} from './harness';
const path='planning/mass-payoff/playthroughs/mars-two-route/';
const r=JSON.parse(readFileSync(path+'result.json','utf8')),w=deserialize(readFileSync(path+'save.json','utf8')),trace=JSON.parse(readFileSync(path+'commands.json','utf8'));
if(hash(w)!==r.validation.finalSha256)throw new Error('Save/result mismatch');
const n=(x:number)=>x.toLocaleString('en-US',{maximumFractionDigits:2});
// Flight records disappear after completion. Infer dispatches from the monotonic
// flight IDs newly observed by annual snapshots is not reliable; report actual
// final craft inventory instead of inventing a lifetime launch count.
const stock=w.inventories.mars,a=r.validation.actions;
const adaptations=['checkpoint-before-fuel-buffer/adaptation.json','adaptation.json'].filter(f=>existsSync(path+f)).map(f=>JSON.parse(readFileSync(path+f,'utf8')));
const report=`# Mars with two supply routes

${n(r.years)} years. **Planet B ${r.completed?'complete':'incomplete'}.** Normal-start commands; no free stock or cash. [Transport rules and accounting](../../two-route-refueling.md).

| Result | Value |
|---|---:|
| Usable Mars robots | ${n(robotCount(stock))} |
| Factories | ${n(stock.factory??0)} |
| Refineries | ${n(stock.refinery??0)} |
| Chip fabs | ${n(stock['chip-fab']??0)} |
| Residents | ${n(Object.values(r.residents as Record<string,number>).reduce((a,b)=>a+b,0))} |
| Additional Starhaulers purchased | ${n(w.source.starbarge??0)} |
| Frostfires purchased | ${n(w.source.frostfire??0)} |
| Landed Frostfires remaining | ${n(stock.frostfire??0)} |
| Cash | $${n(r.cash/1e12)} trillion |
| Orbital income | $${n(r.income.dailyUsd*365.25/1e9)} billion/year |
| Submitted actions | ${a.attempted} |
| Clock advances | ${a.simulationAdvances} |
| Commands | ${trace.length} |

## Strategy

Earth buys/builds launch capacity and runs ordinary recurring AI-satellite production and delivery. The Mars service maintains a starter-material buffer in LEO and another on Mars. Separate LEO targets maintain transfer craft and contained hydrolox. The strategy installs Mars power/cooling, attempts local factory/refinery construction, then expands industry and prepares habitation if its workforce grows sufficiently. Fixed investment ordering and large construction requests remain controller limitations.

The direct Frostfire payload is only 2.568 t under the current fully propulsive landing model. A full flight needs approximately 200 t of hydrolox delivered to LEO. This has no orbital landing-fuel stop, but it is not evidence that fewer Earth launches suffice. Oversized factory/vessel target rows cannot deliver whole Items; local construction is required.

${adaptations.map(d=>`At year ${n(d.year)}, resumed the exact saved checkpoint after ${d.prefixCommands} commands: ${d.reason}.`).join('\n\n')}

Checkpoints and command prefixes are preserved. No physical rules or inventory were changed between these phases; adaptations submit ordinary player commands. A fresh run of the final script uses the revised strategy from the start and may differ from the recorded adaptive campaign.

## Actions

These are submitted player intents, not literal browser clicks. Read-only construction previews are not actions. A small action count can reflect a stalled strategy.

| Action | Count |
|---|---:|
${Object.entries(a.byKind).map(([k,v])=>`| ${k} | ${v} |`).join('\n')}

## What stopped expansion

**Game model:** the existing direct landing envelope spends 10.1 km/s entirely on propulsion. It limits Frostfire to 2.568 t and makes Starhauler infeasible even empty. The service consequently buys many one-way transfer craft and launches large fuel quantities from Earth. This is a conservative authored assumption, not a demonstrated physical requirement for atmospheric Mars landing. Refueling and tank accounting are functioning.

**Strategy:** the early robot target is ten. The larger 100-robot target remains below the bulk solar target in the cargo priorities. Solar also outranks cooling: the final site has ${n(stock['online-solar-array']??0)} online solar units but only ${n(stock['online-radiator']??0)} online radiator units. The controller requires four refineries before configuring its ordinary ore-processing instructions, yet ends with one. It therefore does not establish a growing local mineral/chemistry chain. Later solver complaints about carbon describe missing processing paths and local feed, not an absence of carbon on Mars. The 35 cancellations come from its rule to cancel admitted construction with more than two years remaining; this churn is not required player effort.

Earlier avoidable strategy stalls were corrected through ordinary settings: full-load departures waiting for unavailable selected items, and Earth launches consuming transfer-fuel stock without a bulk oxygen purchase buffer. See the recorded adaptations above. Final route messages are transient pad/window/fleet waits, not another missing-fuel diagnosis. The campaign is not proof that an improved strategy cannot complete in 25 years.

## Growth and blockers

Stop: ${r.stopped}.

${r.doublings.length?r.doublings.map((d:any)=>`- ${d.target} robots at year ${n(d.year)}, ${n(d.yearsSincePrevious)} years since the previous crossing/seed.`).join('\n'):'No workforce doubling was reached.'}

| Year | Robots | Factories | Refineries | Fabs |
|---|---:|---:|---:|---:|
${r.annual.map((y:any)=>`| ${n(y.year)} | ${n(y.robots)} | ${n(y.factories)} | ${n(y.refineries)} | ${n(y.fabs)} |`).join('\n')}

Final route status:

${r.routeBlockers.map((s:any)=>`- ${s.name}: ${s.blocker||'Ready'}`).join('\n')}

Last observed construction limits (alternative recipe diagnostics are not proof of physical scarcity):

${r.limits.slice(-10).map((l:any)=>`- Year ${n(l.year)}, ${l.stage}: ${l.reason}`).join('\n')||'- No rejected construction preview recorded.'}

| Location | Steel kg | Electronics kg | Polymer kg | LOX kg | LH2 kg |
|---|---:|---:|---:|---:|---:|
${['earth','leo','mars'].map(l=>`| ${l} | ${['steel','electronics','polymer','liquid-oxygen','liquid-hydrogen'].map(id=>n(contents(w.inventories[l],id))).join(' | ')} |`).join('\n')}

## Validation

Save/reload: ${r.validation.saveReload}. One-day continuation: ${r.validation.oneDayContinuation}. Relative whole-world mass error: ${r.validation.massRelativeError}. Independent full replay: ${r.validation.replay==='pending'?'not run':r.validation.replay}. Whole-world mass includes enormous natural deposits; focused conservation tests provide a more sensitive transport check.

[Result](result.json), [save](save.json), [commands](commands.json), [progress and blocker history](progress.json).

Run: \`npx vite-node tools/mass_payoff_playthroughs/mars-two-route.ts\`. Report: \`npx vite-node tools/mass_payoff_playthroughs/two-route-report.ts\`.
`;
writeFileSync(path+'README.md',report);console.log({robots:robotCount(stock),factories:stock.factory??0,refineries:stock.refinery??0,actions:a,validation:r.validation});
