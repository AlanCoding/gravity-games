# Mars with simplified stationary industry

**25 years; Planet B incomplete.** Stop reason: 25-year horizon. This is a normal-start campaign using player commands, with no granted inventory, cash or fabricated ending. It uses the new catalog; the prior save is preserved as historical evidence, not migrated.

| Measure | Previous run | This run |
|---|---:|---:|
| Robots | 825 | 80 |
| Factories | 56 | 1 |
| Refineries | 12 | 1 |
| Chip fabs | 0 | 0 |
| Residents | 0 | 0 |
| Submitted actions | 154 | 51 |
| Cash ($T) | 15.47 | 15.55 |
| Orbital income ($B/year) | 743.28 | 754.24 |

## What changed

Stationary factories are single durable Items with installation costs included. Broken robots use the existing repair factory's ordered repair/scrap defaults. Biological recovery returns existing food feedstocks. Local self-sufficiency allows accumulating solid waste, accounts for replacement-input production, and does not require a plasma plant on Mars. Refineries can separate maintenance parts while leaving damaged electronics as residue. [Exact recipes and model boundaries](../../simplified-industry.md).

## Strategy

Earth buys/builds launch infrastructure, runs repeating AI-satellite production and ordinary revenue/freight routes. Mars imports a 100-robot seed, builds its oversized refinery locally, commissions an initial cooling reserve, then attempts to expand power, cooling, robot repair, refining, factories and dedicated chemistry. Stock targets increase at workforce milestones through the existing three-leg service. Power and cooling targets cover the rated refinery lanes, capture plant and robot load with a 15% margin. Grossly stalled construction (over two years remaining) is cancelled as a whole solution and re-planned through player commands. Imports bridge component/material deficits. The strategy contains four repeating finite refinery production groups, but their four-refinery threshold was not reached in this campaign; they were not configured on Mars. Dedicated process units run their defaults. Existing queued trees prevent competing new construction commitments; running independent final steps can overlap. The script checks the growing site every 30–90 days. It does not silently construct a plasma plant for intermediates.

At 200 robots the script adds provisional habitation targets to its investment loop; those targets still compete with the existing industrial build order. That threshold was not reached. If actual admission capacity is available, it prepares a passenger, places the berth on the existing service and attempts reanimation. Preparing/transporting passengers is not bypassed or assumed complete. This run submitted **0 passenger-preparation actions** and **0 reanimation actions**.

## Recorded strategy adjustment

At year 9.01, the controller resumed the exact saved checkpoint (188 preceding commands; hash 7287b3a9df98cf0531768597b35f64314f40731c8b7371ebe13638e972112bde) and changed the existing route priorities to replenish the starter installation materials ahead of bulk panels. It also began commissioning locally affordable panel/radiator tranches. The preceding years remain in the trace and final elapsed time. No inventory, cash, time or simulation rules were changed. The checkpoint is preserved in checkpoint-before-priority-adjustment/.

## Actions

**51 submitted intents; 51 succeeded, 0 failed.** Batch quantities do not multiply the action count. Automatic executions and 345 simulation advances are excluded; navigation, field edits and previews are also excluded. This measures the controller's submitted intents, not literal browser clicks or a theoretical minimum. The lower count reflects stalled growth and many rejected previews, not demonstrated ease of play.

| Action | Count |
|---|---:|
| supply | 17 |
| auto | 4 |
| commercial-schedule | 1 |
| produce | 11 |
| route | 1 |
| processor | 1 |
| mars-service | 3 |
| gas-policy | 3 |
| solution | 10 |

## Growth

Counts include charged, uncharged and partially charged robots, including busy workers; broken robots and converted repair bots are excluded. Imported seed robots are not claimed as local exponential growth. Crossings are sampled at command boundaries.

| Threshold | Year | Observed robots | Years since preceding crossing/seed |
|---:|---:|---:|---:|


| Year | Robots | Factories | Refineries | Fabs |
|---:|---:|---:|---:|---:|
| 0 | 0 | 0 | 0 | 0 |
| 1.03 | 0 | 0 | 0 | 0 |
| 2.02 | 0 | 0 | 0 | 0 |
| 3.02 | 100 | 1 | 0 | 0 |
| 4.04 | 97 | 1 | 1 | 0 |
| 5.03 | 97 | 1 | 1 | 0 |
| 6.01 | 97 | 1 | 1 | 0 |
| 7.08 | 97 | 1 | 1 | 0 |
| 8.03 | 99 | 1 | 1 | 0 |
| 9.01 | 99 | 1 | 1 | 0 |
| 10.02 | 99 | 1 | 1 | 0 |
| 11.01 | 99 | 1 | 1 | 0 |
| 12.07 | 99 | 1 | 1 | 0 |
| 13.06 | 99 | 1 | 1 | 0 |
| 14.05 | 99 | 1 | 1 | 0 |
| 15.03 | 98 | 1 | 1 | 0 |
| 16.02 | 98 | 1 | 1 | 0 |
| 17.01 | 96 | 1 | 1 | 0 |
| 18.08 | 80 | 1 | 1 | 0 |
| 19.06 | 80 | 1 | 1 | 0 |
| 20.05 | 80 | 1 | 1 | 0 |
| 21.04 | 80 | 1 | 1 | 0 |
| 22.02 | 80 | 1 | 1 | 0 |
| 23.01 | 80 | 1 | 1 | 0 |
| 24.07 | 80 | 1 | 1 | 0 |
| 25 | 80 | 1 | 1 | 0 |

## Actual ending blockers

This campaign regressed relative to the previous one. It did not reach its first workforce doubling. Initial bulk power targets delayed material supply; the year-9 adjustment commissioned available tranches but did not restore reliable freight. At the end, roughly 349.5 t electronics remain in LEO and Mars has none. The landing route lacks another 45.63 t liquid oxygen for its selected manifest. This leaves local material production and construction under-supplied despite ample cash. The fixed investment order also failed to establish the upstream production chain early. The robot repair factory was built and enabled; the biological recovery facility and passenger branch were not reached. Nutrient recovery is validated by tests, not by this normal-start campaign.

Queued construction status below is not a complete blocker list: most later construction requests failed their read-only preview and were never queued.

Queued construction:

- No blocked queued construction.

Route status:

- Starhauler → leo: Waiting for selected cargo to fill capacity or satisfy every cap
- Starhauler → leo: Concurrent fleet limit reached
- Mars supply · leg 1: Waiting for selected cargo to fill capacity or satisfy every cap
- Mars supply · leg 2: Next departure window in 228 days
- Mars supply · leg 3: Missing 45627.725759142864 kg liquid oxygen

Critical freight inventory at the end (kg, including contained fluid contents):

| Location | Steel | Electronics | Polymer | Liquid oxygen | Liquid hydrogen |
|---|---:|---:|---:|---:|---:|
| earth | 609,985.77 | 359,995.26 | 89,997.63 | 0 | 3,663,600 |
| leo | 541,832.49 | 349,508.67 | 70,500.09 | 998,171.43 | 3,598,128.57 |
| mars-orbit | 58,030.77 | 491.33 | 0 | 46,302.19 | 63,137.03 |
| mars | 2,001.52 | 0 | 9,785 | 0 | 0 |

Repeating production status:

- build-ai-satellite: Ready/running
- build-cinderburn-lox-tank: Ready/running
- make-power-electronics: Ready/running
- make-precision-parts: Ready/running
- build-repair-bot: Ready/running

Latest rejected previews and observed waits (alternative-recipe diagnostics are not proof that an element is absent):

- Year 24.9 — online-repair-bot: Working seed or material required: electronics; Cannot complete Construction robot with local materials and working equipment; Cannot complete chip fab with local materials and working equipment; Cannot complete electronics with local materials and working equipment; Cannot complete precision parts with local materials and working equipment; Cannot complete repair bot with local materials and working equipment; Cannot complete online repair bot with local materials and working equipment
- Year 24.9 — refinery: Working seed or material required: steel; Cannot complete precision parts with local materials and working equipment; Cannot complete repair bot with local materials and working equipment; Cannot complete online repair bot with local materials and working equipment; Cannot complete maintenance residue with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete refinery with local materials and working equipment
- Year 24.9 — factory: Working seed or material required: steel; Cannot complete precision parts with local materials and working equipment; Cannot complete repair bot with local materials and working equipment; Cannot complete online repair bot with local materials and working equipment; Cannot complete maintenance residue with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete factory with local materials and working equipment
- Year 24.9 — chemical-plant: Working seed or material required: steel; Cannot complete precision parts with local materials and working equipment; Cannot complete repair bot with local materials and working equipment; Cannot complete online repair bot with local materials and working equipment; Cannot complete maintenance residue with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete chemical plant with local materials and working equipment
- Year 24.9 — electrolyze-co2-unit: Working seed or material required: steel; Cannot complete precision parts with local materials and working equipment; Cannot complete repair bot with local materials and working equipment; Cannot complete online repair bot with local materials and working equipment; Cannot complete maintenance residue with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete electrolyze co2 unit with local materials and working equipment
- Year 24.9 — electrolyze-water-unit: Working seed or material required: steel; Cannot complete precision parts with local materials and working equipment; Cannot complete repair bot with local materials and working equipment; Cannot complete online repair bot with local materials and working equipment; Cannot complete maintenance residue with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete electrolyze water unit with local materials and working equipment
- Year 24.9 — make-steel-unit: Working seed or material required: steel; Cannot complete precision parts with local materials and working equipment; Cannot complete repair bot with local materials and working equipment; Cannot complete online repair bot with local materials and working equipment; Cannot complete maintenance residue with local materials and working equipment; Working seed or material required: make steel unit; Cannot complete steel with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment
- Year 24.9 — make-polymer-unit: Working seed or material required: steel; Cannot complete precision parts with local materials and working equipment; Cannot complete repair bot with local materials and working equipment; Cannot complete online repair bot with local materials and working equipment; Cannot complete maintenance residue with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete make polymer unit with local materials and working equipment
- Year 24.9 — gas-vessel: Working seed or material required: steel; Cannot complete precision parts with local materials and working equipment; Cannot complete repair bot with local materials and working equipment; Cannot complete online repair bot with local materials and working equipment; Cannot complete maintenance residue with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete gas vessel with local materials and working equipment
- Year 24.9 — industrial-vessel: Working seed or material required: steel; Cannot complete precision parts with local materials and working equipment; Cannot complete repair bot with local materials and working equipment; Cannot complete online repair bot with local materials and working equipment; Cannot complete maintenance residue with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete industrial vessel with local materials and working equipment
- Year 24.9 — robot: Working seed or material required: steel; Cannot complete precision parts with local materials and working equipment; Cannot complete repair bot with local materials and working equipment; Cannot complete online repair bot with local materials and working equipment; Cannot complete maintenance residue with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete Construction robot with local materials and working equipment
- Year 24.9 — chip-fab: Working seed or material required: steel; Cannot complete precision parts with local materials and working equipment; Cannot complete repair bot with local materials and working equipment; Cannot complete online repair bot with local materials and working equipment; Cannot complete maintenance residue with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete chip fab with local materials and working equipment

Largest final deficits for one independently supported true believer:

| Item | Quantity | Tonnes |
|---|---:|---:|
| civil services complex | 1 | 1,030 |
| chip fab | 1 | 1,030 |
| online solar array | 867,257 | 893.27 |
| online minimal habitat | 3 | 344.54 |
| gas vessel · empty | 1,520 | 152 |
| refinery | 1 | 51.5 |
| food bioreactor | 1 | 41.2 |
| recover water unit | 1 | 20.6 |
| nutrient recovery unit | 1 | 20.6 |
| electrolyze water unit | 1 | 20.6 |

[Population capacity reference](support-reference.json) distinguishes provisional supply from local independent production for 1, 1,000 and 1,000,000 people. It is a capacity calculation, not a normal-start success. Finite natural deposits and capture throughput remain constraints.

## Validation and limits

Save/reload: identical. One-day continuation: identical. Full independent command replay: not run. Whole-world relative mass error: 0; local component/recovery tests are the more sensitive conservation checks.

A failed 25-year campaign is not a physical lower bound on completion. This controller still uses a fixed investment order, conservative bulk commitments, and a small initial passenger tranche; its blocker's time history is recorded but not causally apportioned into an optimal schedule. The action trace and saved world document the actual outcome.

- [Result](result.json)
- [Final save](save.json)
- [Commands and hashes](commands.json)
- [Growth checkpoints and full blocker history](progress.json)

Run the final strategy from a fresh start: `npx vite-node tools/mass_payoff_playthroughs/mars-simplified.ts`. The recorded campaign includes the dated adaptation above, so its commands.json is the authoritative reproduction trace; a fresh run of the corrected strategy can differ. Use `--resume` only with a matching recorded checkpoint and command prefix. Generate report: `npx vite-node tools/mass_payoff_playthroughs/simplified-report.ts`.
