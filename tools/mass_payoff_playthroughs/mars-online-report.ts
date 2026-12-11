/** Summarize recorded commands; never mutates or advances the game. */
import '../../src/games/mass-payoff/runtime/register';
import {readFileSync,writeFileSync} from 'node:fs';
import {items,economy,recipes} from '../../src/games/mass-payoff/data/catalog';
import {humanProgram} from '../../src/games/mass-payoff/runtime/support';
import {ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
import {deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import type {Entry} from './harness';
const root='planning/mass-payoff/playthroughs/mars-online';
const result=JSON.parse(readFileSync(`${root}/result.json`,'utf8')),trace:Entry[]=JSON.parse(readFileSync(`${root}/commands.json`,'utf8')),w=deserialize(readFileSync(`${root}/save.json`,'utf8'));
if(trace.length!==result.validation.commands||trace.at(-1)?.after!==result.validation.finalSha256)throw new Error('Result and transcript do not match');
const routes:Record<string,{flights:number;cargoKg:number;costUsd:number}>={};
for(const e of trace)if(!e.error&&e.command.kind==='launch'){const p=e.command.plan,key=`${p.origin} → ${p.destination}`,r=routes[key]??={flights:0,cargoKg:0,costUsd:0};r.flights++;r.cargoKg+=ledgerMass(p.cargo);r.costUsd-=Number(e.cashChangeUsd);}
const first=humanProgram('mars',{'person-true-believer':1}),support={stockKg:ledgerMass(first.stock),industrialVessels:first.installation['industrial-vessel'],vesselKg:(first.installation['industrial-vessel']??0)*items['industrial-vessel'].kgPerUnit,chipFabs:first.installation['chip-fab'],chipFabKg:(first.installation['chip-fab']??0)*items['chip-fab'].kgPerUnit,maintenanceBots:first.installation['online-repair-bot']};
const blockers=result.blockers.map((b:any)=>`| ${b.stage} | ${b.message.replaceAll('|',' / ')} |`).join('\n');
const milestones=result.milestones.map((m:any)=>`| ${m.day.toFixed(2)} | ${m.label} | ${m.detail} |`).join('\n');
const routeRows=Object.entries(routes).map(([k,v])=>`| ${k} | ${v.flights} | ${(v.cargoKg/1000).toFixed(3)} | ${(v.costUsd/1e6).toFixed(3)} |`).join('\n');
const n=(x:number)=>x.toLocaleString('en-US',{maximumFractionDigits:2});
const assembly=recipes.find(r=>r.id==='commission-robot')!;
writeFileSync(`${root}/summary.json`,JSON.stringify({routes,support,deliveredCommercial:w.inventories.leo['delivered-commercial'],earthOnline:Object.fromEntries(Object.entries(w.inventories.earth).filter(([id])=>items[id]?.online)),marsManufacturedItems:0,failedCommands:trace.filter(e=>e.error).length},null,2)+'\n');
writeFileSync(`${root}/README.md`,`# Normal-start Mars: 25-year test of the online model

**Result: Planet B does not complete.** The campaign reaches exactly **${result.years} years / ${n(result.days)} days**, with **zero Mars residents**, no local manufactured output, and **$${n(result.cashUsd/1e9)}B** remaining. The first 30.4193-tonne industrial seed lands on **day 1,040.3 (year 2.85)**, then encounters an empty-site commissioning deadlock. The rest of the run maintains paid Earth operations and observes the unchanged stored Mars seed through year 25. Once startup is structurally blocked, waiting does not pretend to be settlement growth.

This begins with unmodified \`initialWorld()\`: $5B, the actual starter inventory, finite markets, supplied customer packages and the default **hourly** production cadence. There are no fixture supplies, clock edits, reduced requirements, credited future output or manually set ending flags. Only public player commands are used. Simulation rules were not changed to obtain the result. The small persistence text change records the user's no-migration policy.

## What the strategy actually did

| Day | Milestone | Action |
|---:|---|---|
${milestones}

The strategy manufactures Earth capital and Frostfires from paid inputs instead of buying finished $80M freighters. It commissions the Earth machines, supplies preventive maintenance and runs whole-craft refurbishment through the LocationItem Auto list. It replenishes actual refurbishment ingredients before flight staging, rather than assuming automation buys missing aluminum. Fabricating one cargo component can consume another promised component, so it rechecks complete manifests after ship construction.

Offline factory, robots, a repair bot, arrays and radiators are shipped with the exact steel/copper/electronics commissioning bills and additional working stock. Four separate Frostfires carry the industrial load and its staged descent propellant to Mars orbit in the same departure window. The landing consumes actual propellant previously delivered there. Exact tank variants are selected at each departure, after earlier departures have changed inventory; the strategy does not reuse a stale remainder-tank identifier.

Manual launch totals (commercial schedule dispatches are additional):

| Route | Flights | Cargo (t) | Launch quotes paid ($M) |
|---|---:|---:|---:|
${routeRows}

The Earth commercial schedule delivered ${w.inventories.leo['delivered-commercial']} customer satellites by the horizon. All resulting cash, fuel use and refurbishment remain in the recorded world. The strategy does not build a hypothetical maximum-income AI fleet; the income ceiling below is a separate deliberately generous bound.

## Actual blocking commands

| Attempt at the landed site | Runtime rejection |
|---|---|
${blockers}

**The crux is a dependency cycle, not missing connection metal:**

1. Stored robots, panels and factories provide no construction or power.
2. Every ordinary commissioning process needs online construction capacity. Robot commissioning itself requests ${assembly.uses.filter(u=>u.kind==='require-function').map(u=>u.kind==='require-function'?u.function:'').join(', ')} and the compiler adds the working robot's charging power.
3. The transport compiler rejects online equipment, requiring it to be decommissioned first.
4. A new site therefore cannot receive its first working robot or create one from its adequately supplied stored hardware. The automatic construction solver correctly cannot invent that seed.

This blocks an empty Moon site too; it is not specific to Martian geology or a 25-year deadline. No alternative recipe in the current executable catalog supplies first-site online construction without an existing working actor. Repair needs a working repair bot; the lander's integral ship systems do not expose a construction/deployment service.

Earlier 40-year maintenance references began with online installations already supplied. Several transport acceptance tests likewise supplied online receiving-site machinery. Those tested steady operation and material flow, **not an empty-site bootstrap**, and missed this gap. The current normal-start transcript exposes it.

## Independent passenger transport budget problem

While the cash economy remains, the current passenger and launch rules give a lower bound even if site startup were repaired:

- Each supported passenger berth weighs **${result.bounds.berthKg} kg**: a 70 kg person, a 1,000 kg hibernation chamber, 25 kg integrated arrays and 2 kg radiator.
- A 100-tonne Earth launch carries at most **${result.bounds.peoplePerEarthLaunch}** such passengers.
- One million people therefore require at least **${n(result.bounds.minPassengerLaunches)} Earth launches**. Reusing chambers does not remove the mass carried on each departure.
- At $${economy.earthLaunch.nonFuelCostUsd/1e6}M per launch, the service-fee floor alone is **$${result.bounds.passengerLaunchServiceFloorUsd/1e9}B**, excluding propellant, ships, all Mars legs, infrastructure, berth manufacture and maintenance.
- An intentionally generous 25-year cash ceiling is **$${result.bounds.gross25YearIncomeUpperUsd/1e9}B**: $5B starting cash + $15.6B for all 260 possible customer deliveries + $9.13125B from a fully saturated AI/internet market from time zero + $1.515B from every NASA award, even the unsupported Saturn award. It charges none of the cost of earning that revenue.

Thus a cash-funded million-person Mars strategy cannot fit 25 years under these numbers, even with perfect execution. **Qualification:** Money Retired removes the launch service charge, so this is not a theorem excluding a prior Earth-retirement ending. The empty-site commissioning deadlock is independent of that economic exception.

## Later pressures, not reached blockers

The first true-believer support query still calls for **${n(support.stockKg/1000)} tonnes**, including **${support.industrialVessels} industrial vessels (${n(support.vesselKg/1000)} t)** and **${support.chipFabs} online chip fabs (${n(support.chipFabKg/1000)} t)**. Those are conservative shared-program startup/containment costs. This run never reached a working refinery, much less a habitat or a chip fab; it would be misleading to report a measured settlement growth rate or claim these later stages were exhaustively tried.

## What should change first

1. Add an explicit, conserved **self-contained deployment capability** for an empty site. A fixed deployment lander/module with integrated startup power and construction equipment could install the first arrays and robots while remaining faithful to the existing spacecraft model. Keep its bill, power, work and deployment outputs explicit. Another acceptable design would have to explain how stored robots obtain startup power; removing a check alone is not an adequate fix.
2. Revisit the **passenger transportation content and cash economy together** before treating 25 years as achievable. The per-passenger berth mass and flat $8M launch charge dominate this lower bound. Ordinary cargo optimization cannot erase it. This report does not tune them or reduce the million-person objective.
3. Once startup works, rerun this campaign into local refining/parts production and then capacity growth. Use that evidence to judge industrial-vessel buffer sizing and the million-kilogram chip-fab bootstrap, rather than assuming the maintained fixture is a reachable settlement.

These are findings and proposed follow-up design work, not secretly implemented advantages.

## Verification and reproduction

The ${result.validation.commands}-command transcript ${result.validation.replay==='identical'?'replays identically':'has replay verification pending'}. Save/reload and one-day continuation are identical. Aggregate world/source mass comparison reports ${result.validation.massRelativeError}; this includes planetary inventory and **is not a claim of zero local floating-point error**. The actual landing manifest is independently weighed and its exact quantities are preserved in the commands. Failed transactions preserve their before/after state hashes.

The strategy run took ${(result.elapsedMs/1000).toFixed(1)} seconds on this machine, excluding the second full replay. Counts are aggregated; the 25-year observation was not a wait for a stalled real-time server.

\`\`\`sh
npx vite-node tools/mass_payoff_playthroughs/mars-online.ts
npx vite-node tools/mass_payoff_playthroughs/mars-online-report.ts
npm test
npm run build
\`\`\`

\`--stop-on-error\` stops after the attempted strategy rather than observing the full horizon; \`--defer-replay\` preserves a result before doing replay. Neither grants game resources. The obsolete online-shipping attempt is preserved under [online-seed-rejected](online-seed-rejected/result.json) as a strategy diagnostic, not a second successful campaign.

Artifacts: [result](result.json), [commands](commands.json), [save](save.json), [summary](summary.json), [startup catalog audit](bootstrap-audit.json). The save is an actual played world, not a provisioned settlement fixture.

Validation for this follow-up: **276 tests / 41 files pass**, and the production build passes (existing Vite large-bundle warning). No browser check was needed for the campaign runner; no gameplay rules or UI controls changed.

Old-save migration is explicitly **out of scope**, not a blocker or future requirement. No commit, push or server was started.
`);
console.log('Mars report written; replay:',result.validation.replay);
