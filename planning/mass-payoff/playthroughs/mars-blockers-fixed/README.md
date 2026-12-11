# Mars after the three blocker fixes

Normal start; **25 years** simulated. Planet B: **incomplete**. Residents: **0**.

| Measure | Previous run | Corrected run |
|---|---:|---:|
| Robot family | 1,843 | 825 |
| Factories | 94 | 56 |
| Refineries | 8 | 12 |
| Chip fabs | 0 | 0 |
| Submitted actions | 117 | 154 |
| Cash ($ trillions) | 15.48 | 15.47 |
| Annual orbital revenue ($ billions) | 743.28 | 743.28 |

Both campaigns start from the normal inventory and $5B. Initial hashes match. No inventory grants, cash grants, edited clocks or fabricated ending are used. The comparison includes the strategy changes below as well as the runtime fixes.

## Implemented corrections

- Vented production output bypasses tanks and joins the finite local atmosphere. Only retained reserves and concrete queued feed need storage; cancellation inputs remain refundable. The same rule applies to the solver, finite batches and automatic production.
- The 50 t whole refinery has been removed from the supply preset. Its early construction inputs are shipped through the existing three-leg service and assembled locally. First local refinery commissioned at **year 4.25**.
- Derived queued-input floors prevent recurring consumers from taking feed while a construction step waits. Earlier steps' outputs offset later requirements. The rule does not reserve idle robots or add a new inventory. Surplus venting also retains intermediate gas needed by queued work.

[Implementation and regression details](../../mars-blocker-fixes.md). The same explicit capture operation can now collect finite Mars atmospheric gas from orbit. Its rate still uses the provisional scoop hardware reference with solar-distance derating, not a solved Mars altitude profile.

## Strategy and actions

Standing Earth purchases, fills, AI-satellite production and ordinary Starhauler schedules continue during Mars work. The fixed starter prefill configures existing route policies. Mars commissions arrays in growing seed tranches (100, 1,000, 6,000), builds its first refinery before expanding factories, then attempts bulk power/cooling, refining, factory, repair, workforce and fab growth. Targets count busy installed equipment as owned.

**154 submitted actions; 154 succeeded, 0 failed.** Read-only construction previews, field edits, navigation, automatic executions and 426 clock advances are excluded. This is a lower bound on UI effort for this strategy, not a minimum or a literal click count. Repeated manual ore runs remain counted.

| Action | Count |
|---|---:|
| supply | 20 |
| auto | 1 |
| commercial-schedule | 1 |
| produce | 98 |
| route | 1 |
| processor | 1 |
| mars-service | 1 |
| gas-policy | 1 |
| solution | 30 |

## Doubling checkpoints

The seed of 100 imported robots is not local growth. Counts include busy and uncharged robots, exclude broken robots and converted repair bots, and are sampled at command boundaries no more than 30 simulated days apart. Crossing times are therefore observed upper bounds.

| Threshold | Observed year | Actual robot count | Years since previous recorded crossing | Observed constraints near crossing |
|---:|---:|---:|---:|---|
| 200 | 7.44 | 200 | 4.57 | online-chip-fab: Working seed or material required: steel; Cannot complete make steel unit with local materials and working equipment; Cannot complete online make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete plasma arc plant with local materials and working equipment; Cannot complete online plasma arc plant with local materials and working equipment; Cannot complete Native copper with local materials and working equipment; Cannot complete online chip fab with local materials and working equipment; recover-phosphate-bearing-basalt: Needs 1 available online separator; online-factory: Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment; Cannot complete online make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete factory with local materials and working equipment; Cannot complete online factory with local materials and working equipment; robot: Cannot complete online plasma arc plant with local materials and working equipment; Cannot complete aluminum metal with local materials and working equipment; Cannot complete make steel unit with local materials and working equipment; Cannot complete online make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete Power electronics and motor drives with local materials and working equipment; Cannot complete battery with local materials and working equipment; Cannot complete Construction robot with local materials and working equipment; online-chip-fab: Working seed or material required: steel; Cannot complete make steel unit with local materials and working equipment; Cannot complete online make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete plasma arc plant with local materials and working equipment; Cannot complete online plasma arc plant with local materials and working equipment; Cannot complete Native copper with local materials and working equipment; Cannot complete online chip fab with local materials and working equipment; recover-phosphate-bearing-basalt: Needs 1 available online separator |
| 400 | 11.92 | 400 | 4.48 | robot: Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete Construction robot with local materials and working equipment; online-chip-fab: Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete chip fab with local materials and working equipment; Cannot complete online chip fab with local materials and working equipment; recover-phosphate-bearing-basalt: Needs 1 available online separator; robot: Needs 1 available online plasma arc plant; build-battery; make-power-electronics; build-robot; online-chip-fab: Working seed or material required: steel; Cannot complete make steel unit with local materials and working equipment; Cannot complete online make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete chip fab with local materials and working equipment; Cannot complete online chip fab with local materials and working equipment; recover-phosphate-bearing-basalt: Needs 1 available online separator |
| 800 | 22.42 | 1,114 | 10.5 | robot: Cannot complete aluminum metal with local materials and working equipment; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete broken robot with local materials and working equipment; Cannot complete robot repair factory with local materials and working equipment; Cannot complete online robot repair factory with local materials and working equipment; Cannot complete Construction robot with local materials and working equipment; online-chip-fab: Cannot complete maintenance residue with local materials and working equipment; No local building solution for Albite; Cannot complete aluminum metal with local materials and working equipment; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete chip fab with local materials and working equipment; Cannot complete online chip fab with local materials and working equipment; recover-phosphate-bearing-basalt: Needs 1 available online separator; robot: Need compatible empty tanks for hydrogen-gas (42.79309043070475 kg); build-battery; make-power-electronics; build-robot; online-chip-fab: Working seed or material required: steel; Cannot complete make steel unit with local materials and working equipment; Cannot complete online make steel unit with local materials and working equipment; Cannot complete steel with local materials and working equipment; Cannot complete chip fab with local materials and working equipment; Cannot complete online chip fab with local materials and working equipment; recover-phosphate-bearing-basalt: Needs 1 available online separator |

## Annual state

| Year | Robots | Factories | Refineries | Fabs |
|---:|---:|---:|---:|---:|
| 0 | 0 | 0 | 0 | 0 |
| 1.06 | 0 | 0 | 0 | 0 |
| 2.05 | 0 | 0 | 0 | 0 |
| 3.05 | 100 | 1 | 0 | 0 |
| 4.04 | 100 | 1 | 0 | 0 |
| 5.05 | 100 | 1 | 1 | 0 |
| 6.03 | 100 | 1 | 2 | 0 |
| 7.01 | 100 | 1 | 2 | 0 |
| 8.01 | 200 | 10 | 2 | 0 |
| 9.08 | 200 | 10 | 2 | 0 |
| 10.03 | 200 | 10 | 2 | 0 |
| 11.01 | 200 | 10 | 2 | 0 |
| 12 | 400 | 20 | 4 | 0 |
| 13.02 | 396 | 20 | 4 | 0 |
| 14.05 | 396 | 20 | 4 | 0 |
| 15.04 | 592 | 20 | 4 | 0 |
| 16.01 | 592 | 20 | 12 | 0 |
| 17.08 | 560 | 20 | 12 | 0 |
| 18.06 | 560 | 20 | 12 | 0 |
| 19.05 | 560 | 20 | 12 | 0 |
| 20.03 | 557 | 20 | 12 | 0 |
| 21.08 | 557 | 20 | 12 | 0 |
| 22.06 | 557 | 20 | 12 | 0 |
| 23.08 | 1,025 | 56 | 12 | 0 |
| 24.07 | 825 | 56 | 12 | 0 |
| 25 | 825 | 56 | 12 | 0 |

## Final blockers

Queued construction in the final save:

- plasma-arc-maintenance-residue: Needs 1 available online plasma arc plant
- recover-broken-frostfire: Need compatible empty tanks for hydrogen-gas (727.9706230658959 kg)

Route status:

- Starhauler → leo: Waiting for selected cargo to fill capacity or satisfy every cap
- Starhauler → leo: Waiting for selected cargo to fill capacity or satisfy every cap
- Mars supply · leg 1: Waiting for selected cargo
- Mars supply · leg 2: Next departure window in 228 days
- Mars supply · leg 3: Waiting for selected cargo to fill capacity or satisfy every cap

Recent rejected construction/processing previews:

- Year 24.75, online-factory: Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete factory with local materials and working equipment; Cannot complete online factory with local materials and working equipment
- Year 24.75, robot: Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete broken robot with local materials and working equipment; Cannot complete robot repair factory with local materials and working equipment; Cannot complete online robot repair factory with local materials and working equipment; Cannot complete Construction robot with local materials and working equipment
- Year 24.75, online-chip-fab: Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete chip fab with local materials and working equipment; Cannot complete online chip fab with local materials and working equipment
- Year 24.75, recover-phosphate-bearing-basalt: Needs 1 available online separator
- Year 25, online-solar-array: Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete solar array with local materials and working equipment; Cannot complete online solar array with local materials and working equipment
- Year 25, online-refinery: Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete refinery with local materials and working equipment; Cannot complete online refinery with local materials and working equipment
- Year 25, online-factory: Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete factory with local materials and working equipment; Cannot complete online factory with local materials and working equipment
- Year 25, robot: Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete broken robot with local materials and working equipment; Cannot complete robot repair factory with local materials and working equipment; Cannot complete online robot repair factory with local materials and working equipment; Cannot complete Construction robot with local materials and working equipment
- Year 25, online-chip-fab: Working seed or material required: polymer; Cannot complete make polymer unit with local materials and working equipment; Cannot complete online make polymer unit with local materials and working equipment; Cannot complete polymer with local materials and working equipment; Cannot complete chip fab with local materials and working equipment; Cannot complete online chip fab with local materials and working equipment
- Year 25, recover-phosphate-bearing-basalt: Needs 1 available online separator

Largest missing quantities for one independent resident in the final inventory:

| Item | Quantity | Tonnes |
|---|---:|---:|
| online civil services complex | 1 | 1,030 |
| online chip fab | 1 | 1,030 |
| online minimal habitat | 2 | 229.69 |
| online plasma arc plant | 1 | 51.5 |
| online food bioreactor | 1 | 41.2 |
| online recover water unit | 1 | 20.6 |
| online melt water unit | 1 | 20.6 |
| online make polymer unit | 1 | 20.6 |
| online make steel unit | 1 | 20.6 |
| online make water unit | 1 | 20.6 |

## Limits and validation

The run repeatedly waited for a plasma plant occupied by overlapping automatic batches, as well as storage for hydrogen retained for subsequent construction. Growth resumed by year 23, so these observations do not establish a permanent deadlock. The input-protection fix does not explicitly drain competing automatic machine pipelines; this remains a scheduling limitation. Hydrogen needed later in the construction tree cannot be treated as vented waste.

This controller waits for each construction solution before trying the next target, and leaves blocked trees queued. It still does not execute the full passenger-deployment branch. Zero residents is therefore not proof that imported settlement is impossible, and a failed alternative recipe in a solver diagnostic is not proof that Mars lacks the element. The trace establishes this strategy's outcome, not a fastest achievable completion date.

Save/reload: **identical**. One-day continuation: **identical**. Full independent command replay: **not run**. Reported whole-world mass relative error: 0. Local regressions separately check gas output/refunds; the large planetary total is not a sensitive standalone error detector.

- [Final save](save.json)
- [Commands and per-command hashes](commands.json)
- [Results and all blockers](result.json)
- [Annual data and growth checkpoints](progress.json)

Run: `npx vite-node tools/mass_payoff_playthroughs/mars-integrated.ts`; optional `--replay` independently replays all commands. Report: `npx vite-node tools/mass_payoff_playthroughs/blockers-report.ts`.
