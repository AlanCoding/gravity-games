# Normal-start Mars: 25-year test of the online model

**Result: Planet B does not complete.** The campaign reaches exactly **25 years / 9,131.25 days**, with **zero Mars residents**, no local manufactured output, and **$19.34B** remaining. The first 30.4193-tonne industrial seed lands on **day 1,040.3 (year 2.85)**, then encounters an empty-site commissioning deadlock. The rest of the run maintains paid Earth operations and observes the unchanged stored Mars seed through year 25. Once startup is structurally blocked, waiting does not pretend to be settlement growth.

This begins with unmodified `initialWorld()`: $5B, the actual starter inventory, finite markets, supplied customer packages and the default **hourly** production cadence. There are no fixture supplies, clock edits, reduced requirements, credited future output or manually set ending flags. Only public player commands are used. Simulation rules were not changed to obtain the result. The small persistence text change records the user's no-migration policy.

## What the strategy actually did

| Day | Milestone | Action |
|---:|---|---|
| 0.00 | Normal start | Unmodified initialWorld; hourly admission; $5B and authored starter inventory. |
| 139.86 | Earth industry expanded | 200 online robots, 8 online factories, 200000 units of online arrays. |
| 246.22 | Earth industry expanded | 500 online robots, 32 online factories, 500000 units of online arrays. |
| 1040.30 | Mars freight landed | 1 exact load(s), 30419.3 kg; cumulative 1. |
| 1040.30 | Empty-site commissioning deadlock | Stored hardware and connection materials are landed. Commissioning needs an online construction robot, which cannot itself be shipped. No physical startup command succeeds. |

The strategy manufactures Earth capital and Frostfires from paid inputs instead of buying finished $80M freighters. It commissions the Earth machines, supplies preventive maintenance and runs whole-craft refurbishment through the LocationItem Auto list. It replenishes actual refurbishment ingredients before flight staging, rather than assuming automation buys missing aluminum. Fabricating one cargo component can consume another promised component, so it rechecks complete manifests after ship construction.

Offline factory, robots, a repair bot, arrays and radiators are shipped with the exact steel/copper/electronics commissioning bills and additional working stock. Four separate Frostfires carry the industrial load and its staged descent propellant to Mars orbit in the same departure window. The landing consumes actual propellant previously delivered there. Exact tank variants are selected at each departure, after earlier departures have changed inventory; the strategy does not reuse a stale remainder-tank identifier.

Manual launch totals (commercial schedule dispatches are additional):

| Route | Flights | Cargo (t) | Launch quotes paid ($M) |
|---|---:|---:|---:|
| earth → leo | 24 | 1048.620 | 216.960 |
| leo → mars-orbit | 4 | 134.619 | 0.000 |
| mars-orbit → mars | 1 | 30.419 | 0.000 |

The Earth commercial schedule delivered 255 customer satellites by the horizon. All resulting cash, fuel use and refurbishment remain in the recorded world. The strategy does not build a hypothetical maximum-income AI fleet; the income ceiling below is a separate deliberately generous bound.

## Actual blocking commands

| Attempt at the landed site | Runtime rejection |
|---|---|
| Commission first Mars robot | produce at day 1040.3: Needs a working construction robot and power for its charging |
| Commission first Mars solar-array | produce at day 1040.3: Needs a working construction robot and power for its charging |
| Commission first Mars radiator | produce at day 1040.3: Needs a working construction robot and power for its charging |
| Commission first Mars factory | produce at day 1040.3: Needs a working construction robot and power for its charging |
| Commission first Mars repair-bot | produce at day 1040.3: Needs a working construction robot and power for its charging |
| Automatic online robot startup tree | solution at day 1040.3: No executable local building solution. Working seed or material required: online robot · Cannot complete online robot with local materials and working equipment |
| Online robot bypass shipment | launch at day 1040.3: Decommission online equipment before shipment |
| First passenger admission | prepare-crew at day 1040.3: Prepare sufficient closed Mars admission capacity first |

**The crux is a dependency cycle, not missing connection metal:**

1. Stored robots, panels and factories provide no construction or power.
2. Every ordinary commissioning process needs online construction capacity. Robot commissioning itself requests construction and the compiler adds the working robot's charging power.
3. The transport compiler rejects online equipment, requiring it to be decommissioned first.
4. A new site therefore cannot receive its first working robot or create one from its adequately supplied stored hardware. The automatic construction solver correctly cannot invent that seed.

This blocks an empty Moon site too; it is not specific to Martian geology or a 25-year deadline. No alternative recipe in the current executable catalog supplies first-site online construction without an existing working actor. Repair needs a working repair bot; the lander's integral ship systems do not expose a construction/deployment service.

Earlier 40-year maintenance references began with online installations already supplied. Several transport acceptance tests likewise supplied online receiving-site machinery. Those tested steady operation and material flow, **not an empty-site bootstrap**, and missed this gap. The current normal-start transcript exposes it.

## Independent passenger transport budget problem

While the cash economy remains, the current passenger and launch rules give a lower bound even if site startup were repaired:

- Each supported passenger berth weighs **1097 kg**: a 70 kg person, a 1,000 kg hibernation chamber, 25 kg integrated arrays and 2 kg radiator.
- A 100-tonne Earth launch carries at most **91** such passengers.
- One million people therefore require at least **10,990 Earth launches**. Reusing chambers does not remove the mass carried on each departure.
- At $8M per launch, the service-fee floor alone is **$87.92B**, excluding propellant, ships, all Mars legs, infrastructure, berth manufacture and maintenance.
- An intentionally generous 25-year cash ceiling is **$31.24625B**: $5B starting cash + $15.6B for all 260 possible customer deliveries + $9.13125B from a fully saturated AI/internet market from time zero + $1.515B from every NASA award, even the unsupported Saturn award. It charges none of the cost of earning that revenue.

Thus a cash-funded million-person Mars strategy cannot fit 25 years under these numbers, even with perfect execution. **Qualification:** Money Retired removes the launch service charge, so this is not a theorem excluding a prior Earth-retirement ending. The empty-site commissioning deadlock is independent of that economic exception.

## Later pressures, not reached blockers

The first true-believer support query still calls for **22,150 tonnes**, including **160 industrial vessels (16,000 t)** and **2 online chip fabs (2,060 t)**. Those are conservative shared-program startup/containment costs. This run never reached a working refinery, much less a habitat or a chip fab; it would be misleading to report a measured settlement growth rate or claim these later stages were exhaustively tried.

## What should change first

1. Add an explicit, conserved **self-contained deployment capability** for an empty site. A fixed deployment lander/module with integrated startup power and construction equipment could install the first arrays and robots while remaining faithful to the existing spacecraft model. Keep its bill, power, work and deployment outputs explicit. Another acceptable design would have to explain how stored robots obtain startup power; removing a check alone is not an adequate fix.
2. Revisit the **passenger transportation content and cash economy together** before treating 25 years as achievable. The per-passenger berth mass and flat $8M launch charge dominate this lower bound. Ordinary cargo optimization cannot erase it. This report does not tune them or reduce the million-person objective.
3. Once startup works, rerun this campaign into local refining/parts production and then capacity growth. Use that evidence to judge industrial-vessel buffer sizing and the million-kilogram chip-fab bootstrap, rather than assuming the maintained fixture is a reachable settlement.

These are findings and proposed follow-up design work, not secretly implemented advantages.

## Verification and reproduction

The 1475-command transcript replays identically. Save/reload and one-day continuation are identical. Aggregate world/source mass comparison reports 0; this includes planetary inventory and **is not a claim of zero local floating-point error**. The actual landing manifest is independently weighed and its exact quantities are preserved in the commands. Failed transactions preserve their before/after state hashes.

The strategy run took 53.3 seconds on this machine, excluding the second full replay. Counts are aggregated; the 25-year observation was not a wait for a stalled real-time server.

```sh
npx vite-node tools/mass_payoff_playthroughs/mars-online.ts
npx vite-node tools/mass_payoff_playthroughs/mars-online-report.ts
npm test
npm run build
```

`--stop-on-error` stops after the attempted strategy rather than observing the full horizon; `--defer-replay` preserves a result before doing replay. Neither grants game resources. The obsolete online-shipping attempt is preserved under [online-seed-rejected](online-seed-rejected/result.json) as a strategy diagnostic, not a second successful campaign.

Artifacts: [result](result.json), [commands](commands.json), [save](save.json), [summary](summary.json), [startup catalog audit](bootstrap-audit.json). The save is an actual played world, not a provisioned settlement fixture.

Validation for this follow-up: **276 tests / 41 files pass**, and the production build passes (existing Vite large-bundle warning). No browser check was needed for the campaign runner; no gameplay rules or UI controls changed.

Old-save migration is explicitly **out of scope**, not a blocker or future requirement. No commit, push or server was started.
