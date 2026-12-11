# Normal-start Mars service — 25-year audit

Planet B completed: **no**. Elapsed: **25 years**. Mars population: **0**. Mars robot family: **1,843**, including busy and uncharged robots.

Cash: **$15.48 trillion**. Final orbital business receipts: **$743.28 billion/year**.

## Strategy

Normal starting inventory and cash. First deploy paid AI satellites, then expand Earth power, factories, refurbishment and launch capacity. An ordinary standing satellite instruction and Starhauler schedule continue operating during Mars work. Twelve Starhaulers and eight boosters are initially available after purchases; four online pads and eight refurbishment bays support them. The campaign reserves workers by limiting satellite production to 24 concurrent lanes.

One Mars service submission applies the code-defined starter prefill, compiling three existing route schedules and source supply policies. Interplanetary transfers use real modeled propellant and departure windows. Cargo contains 350 tonnes of electronics as a standing destination target, plus construction stock and equipment. Landing departures wait for full loads. Repair-bot seed production is finite. No free inventory, edited clock or synthetic ending is used.

On Mars the controller commissions power, cooling, factories, refining and repair, then attempts workforce doubling and a fab. It commits complete local construction solutions and waits for each before attempting the next target. This is still a conservative sequential controller, not evidence of the fastest possible strategy. Its first large commissioning batch was power-limited to one worker: starting with only 100 commissioned array units delayed the output of the much larger next batch. Several growing commissioning tranches would avoid that delay.

## Actions

**117 submitted actions**, 117 successful and 0 failed. Counts exclude clock advances, automatic executions, navigation and individual form field edits. Repeated script submissions count separately. This is a lower bound on UI effort for this particular strategy, not a proven minimum.

| Command | Submissions |
|---|---:|
| supply | 20 |
| auto | 1 |
| commercial-schedule | 1 |
| produce | 64 |
| route | 1 |
| processor | 1 |
| mars-service | 1 |
| gas-policy | 1 |
| solution | 27 |

## Recorded growth checkpoints

The imported 100-robot seed is not local exponential growth. Checkpoints use total robot-family inventory rather than only currently free/charged robots. This run recorded thresholds of 20 × powers of two, so these are growth checkpoints rather than exact doublings of the 100-robot seed. The runner now starts its threshold at 200 for subsequent runs; this changes instrumentation only. The third seed doubling was reached by the observed 931-robot checkpoint at year 23.04, but its exact crossing time was not captured. A batch may cross several thresholds together. Factory/fab checkpoint counts are free actors, so busy machines are excluded; the final save contains total installed quantities.

| Year | Robots | Free factories | Free fabs | Recent reported limits |
|---:|---:|---:|---:|---|
| 2.87 | 100 | 0 | 0 | No rejected plan recorded; freight or accepted construction was in progress. |
| 11.51 | 200 | 10 | 0 | Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete Power electronics and motor drives with local materials and working equipment; Cannot complete Construction robot with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete refinery with local materials and working equipment; Cannot complete online refinery with local materials and working equipment; Cannot complete plasma arc plant with local materials and working equipment; Cannot complete online plasma arc plant with local materials and working equipment; Cannot complete Native copper with local materials and working equipment; Cannot complete online chip fab with local materials and working equipment; Needs 1 available online refinery; Needs 1 available online separator |
| 12.37 | 400 | 20 | 0 | Needs 1 available online separator; Missing 213.69523089966242 kg maintenance residue; build-battery; make-power-electronics; build-robot; Working seed or material required: steel; Cannot complete make steel unit with local materials and working equipment; Cannot complete online make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete chip fab with local materials and working equipment; Cannot complete online chip fab with local materials and working equipment; Needs 1 available online separator |
| 17.9 | 742 | 40 | 0 | Cannot complete aluminum metal with local materials and working equipment; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete battery with local materials and working equipment; Cannot complete robot repair factory with local materials and working equipment; Cannot complete online robot repair factory with local materials and working equipment; Cannot complete Construction robot with local materials and working equipment; Cannot complete maintenance residue with local materials and working equipment; No local building solution for Albite; Cannot complete aluminum metal with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment; Cannot complete online make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete chip fab with local materials and working equipment; Cannot complete online chip fab with local materials and working equipment; Needs 1 available online separator; Cannot complete maintenance residue with local materials and working equipment; No local building solution for Quartz; No local building solution for Serpentine (Mg endmember); No local building solution for Albite; Cannot complete silicon solid with local materials and working equipment; No local source for pure Si; Cannot complete solar array with local materials and working equipment; Cannot complete online solar array with local materials and working equipment |
| 24.51 | 1,862 | 94 | 0 | Needs 1 available online separator; Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete solar array with local materials and working equipment; Cannot complete online solar array with local materials and working equipment; Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete radiator with local materials and working equipment; Cannot complete online radiator with local materials and working equipment; Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete refinery with local materials and working equipment; Cannot complete online refinery with local materials and working equipment |

## Final blockers

- Starhauler → leo: Waiting for selected cargo to fill capacity or satisfy every cap
- Starhauler → leo: Waiting for selected cargo to fill capacity or satisfy every cap
- Mars supply · leg 1: No available Starhauler here
- Mars supply · leg 2: Next departure window in 228 days
- Mars supply · leg 3: Missing 47361.82957914288 kg liquid oxygen

Recent construction/processing rejections:

- Year 24.19, robot: Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete battery with local materials and working equipment; Cannot complete robot repair factory with local materials and working equipment; Cannot complete online robot repair factory with local materials and working equipment; Cannot complete Construction robot with local materials and working equipment
- Year 24.19, online-chip-fab: Working seed or material required: steel; Cannot complete make steel unit with local materials and working equipment; Cannot complete online make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete chip fab with local materials and working equipment; Cannot complete online chip fab with local materials and working equipment
- Year 24.19, recover-phosphate-bearing-basalt: Needs 1 available online separator
- Year 24.44, online-solar-array: Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete solar array with local materials and working equipment; Cannot complete online solar array with local materials and working equipment
- Year 24.44, online-radiator: Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete radiator with local materials and working equipment; Cannot complete online radiator with local materials and working equipment
- Year 24.44, online-refinery: Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete refinery with local materials and working equipment; Cannot complete online refinery with local materials and working equipment
- Year 24.51, online-chip-fab: Cannot complete maintenance residue with local materials and working equipment; No local building solution for Albite; Cannot complete aluminum metal with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment; Cannot complete online make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete chip fab with local materials and working equipment; Cannot complete online chip fab with local materials and working equipment
- Year 24.51, recover-phosphate-bearing-basalt: Needs 1 available online separator
- Year 24.75, online-solar-array: Cannot complete make steel unit with local materials and working equipment; Cannot complete online make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete chip fab with local materials and working equipment; Cannot complete online chip fab with local materials and working equipment; Cannot complete electronics with local materials and working equipment; Cannot complete solar array with local materials and working equipment; Cannot complete online solar array with local materials and working equipment
- Year 24.75, online-radiator: Cannot complete maintenance residue with local materials and working equipment; No local building solution for Albite; Cannot complete aluminum metal with local materials and working equipment; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete radiator with local materials and working equipment; Cannot complete online radiator with local materials and working equipment
- Year 24.75, online-factory: Cannot complete maintenance residue with local materials and working equipment; No local building solution for Albite; Cannot complete aluminum metal with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment; Cannot complete online make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete factory with local materials and working equipment; Cannot complete online factory with local materials and working equipment
- Year 24.75, online-refinery: Cannot complete maintenance residue with local materials and working equipment; No local building solution for Albite; Cannot complete aluminum metal with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment; Cannot complete online make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete refinery with local materials and working equipment; Cannot complete online refinery with local materials and working equipment
- Year 24.76, robot: Cannot complete aluminum metal with local materials and working equipment; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete broken robot with local materials and working equipment; Cannot complete robot repair factory with local materials and working equipment; Cannot complete online robot repair factory with local materials and working equipment; Cannot complete Construction robot with local materials and working equipment
- Year 24.76, online-chip-fab: Cannot complete maintenance residue with local materials and working equipment; No local building solution for Albite; Cannot complete aluminum metal with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment; Cannot complete online make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete chip fab with local materials and working equipment; Cannot complete online chip fab with local materials and working equipment
- Year 24.76, recover-phosphate-bearing-basalt: Needs 1 available online separator

Missing inventory for the first independent resident in the final state:

| Item | Quantity | Tonnes |
|---|---:|---:|
| online civil services complex | 1 | 1,030 |
| online chip fab | 1 | 1,030 |
| online solar array | 536,776 | 552.88 |
| online minimal habitat | 2 | 229.69 |
| online food bioreactor | 1 | 41.2 |
| online recover water unit | 1 | 20.6 |
| online melt water unit | 1 | 20.6 |
| online make polymer unit | 1 | 20.6 |
| online make steel unit | 1 | 20.6 |
| online make water unit | 1 | 20.6 |
| online information hub | 1 | 16.48 |
| online service robot | 11 | 5.67 |

## Scope and validation

The controller sizes provisional support after industrial expansion, but does not yet execute a complete passenger deployment. Zero residents therefore cannot by itself prove that imported settlement is impossible. Full Planet B still requires one million independently supported residents; this run does not demonstrate that result.

The fresh-site [support reference](support-reference.json) is about 1,800 t for one provisional resident (no local fab) versus 3,836 t for independent support (one fab). These are conservative catalog/planner requirements, not physical minimum claims. Do not compare them directly with an older saved-state shortfall.

Save/reload: **identical**. One-day continuation after reload: **identical**. Full command replay: **not run**. Reported whole-world mass relative error: 0. Separate regression tests cover local packet/refund mass and tank pooling; the planetary mass total alone is an insensitive error detector.

- [Final save](save.json)
- [Commands and state hashes](commands.json)
- [Result and all blockers](result.json)
- [Progress/checkpoints](progress.json)

Reproduce with `npx vite-node tools/mass_payoff_playthroughs/mars-integrated.ts`. Add `--replay` to independently rerun every saved command. Generate this report with `npx vite-node tools/mass_payoff_playthroughs/integrated-report.ts`.

## Implementation validation

All 323 tests in 48 files pass. The final scoped-map test run passes 10 tests. The production build passes. No dev/preview server or commit was created; the new Play navigation still needs visual browser playtesting.

See [remaining implementation constraints](../../shared-storage-and-mars-service.md#remaining-constraints-exposed-by-the-campaign) for the specific gas-output, oversized-refinery and automatic-recycling issues. The [annual log](annual-log.txt) preserves the yearly observations. Final installed industry includes 94 factories and eight refineries, with 24 broken robots awaiting repair in addition to the 1,843 robot-family count.
