# Support repair continuation

Running from the normal-start lineage's year-100 checkpoint; no inventory or money grants. The previous [100-year report](../workflow-import-led-100y/README.md) remains unchanged.

## Implemented changes

- The human-support Maintain template includes stored commissioning components. Its explicit construction buffer is 1% of installed demand, rounded up to at least one for discrete Items. This is ordinary stock that other production consumes; it is not a recursive dependency planner or additional human admission requirement.
- Automatic whole-unit reservations now also serve Maintain. They retain the existing visible ownership, persistence, repair precedence and release behavior. A test funds a whole fab across deliveries while robot repairs keep running.
- An ordinary paid Once Route delivers 1,000 kg biomatter and 10,000 kg food Earth → LEO. A dependent Once Route delivers it LEO → Mars. The seed reached Mars by year 101.07.
- A new 500,000-robot Gate delays human preparation. The completed historical 100,000-robot Gate remains in the graph; unfinished support branches now depend on the new Gate. Work already running finishes. Industrial Grow remains enabled without its former stop threshold.
- The human preparation Target includes explicit stored habitat/service-robot outputs, not only their online versions. The final permanent-support readiness gate uses the revised composition.

The continuation applies one authored configuration update (`later-settlement`), beyond the two submissions in its source lineage. That preset expands into multiple actual target/route changes; this is not a claim that the strategy takes only three individual form edits to author. Raw configuration, commands, snapshots and saves remain local/ignored. The runner stops if Planet B or Game Over occurs, otherwise at its requested horizon.

## Reproduction

Copy `save.json`, `commands.json`, `growth.json`, `events.json`, and `status.json` from `workflow-import-led-100y` into a new output folder, then run:

```sh
npx vite-node tools/mass_payoff_playthroughs/workflow-planet-b.ts planning/mass-payoff/playthroughs/workflow-support-repaired 130 --resume --later-settlement
```

Subsequent resumes omit `--later-settlement`. This is not an old-save migration or an independently replayed fresh campaign.

At year 103.039, a second configuration action adds a standing Earth purchase floor of 10,000 robots (`--earth-robots`). Earth had 1,000 robots, all occupied by repairs, while its existing Grow target wanted 1,392 robots and 42 refurbishment bays but had only 22 bays. The paid purchase policy supplies enough workers for both repair and expansion; it does not create free machines or alter repair recipes. This is four configuration submissions including the inherited two.

At year 110.021, an additional configuration action (`--orbital-gas-supply`) supplies finite gas-filling orders for the later Earth → LEO habitat/provision shipment. The existing manifest included nitrogen but had no corresponding fill policy. Route auto-buying only purchases nonfluid cargo; these ordinary supply orders are necessary. They wait for orbital staging, preserve gas-shell accounting, and admit only the specified finite quantities. This is five configuration submissions including the source lineage.

The expanded-industrial gate completed at year **118.03696**. By year 119.055, the campaign had built 105 online minimal habitats, four civil-services complexes and 4,811 online service robots, and reached its food buffer. Whole-unit Maintain reservations are funding these actual builds. A reload check found and fixed an empty-spacecraft-tank reservation validation bug at the year-119 checkpoint; physical quantities and strategy were unchanged. A regression test now covers this case.

## Verification and runtime investigation

At the year-120 checkpoint, a ten-day paired benchmark produced identical complete-save SHA-256 hashes (`2a8b6279002e1b25be14c9cc4eb101ecd553a3935a178a4bd8a4fbce781c60dc`) before and after removing redundant target calculations. Timings were 6.21 and 5.95 seconds: a small difference, not a substantial demonstrated speedup. The optimization retains per-admission stock/projection invalidation while reusing unchanged target amounts, and avoids inspecting irrelevant Reduce inputs or accumulating unrelated output quantities.

A separate five-day CPU profile showed availability, reservation and target bookkeeping plus garbage collection among the leading costs. It ran alongside the campaign and is not an isolated timing benchmark. No coarser time step or physical shortcut was introduced.

All **529 tests / 72 files pass**, and the production build passes with its existing large-chunk warning. These results include Maintain funding with repairs and empty spacecraft tank reservation reloads. No commit, push, browser/server start or old-save migration.

At year **126.03696**, the sixth configuration submission applies **Earth freight capacity**, a reusable preset available under Automations → Templates & conditions. It adds one Maintain Target for 50 million kg online solar arrays, 20 million kg online radiators, stored construction buffers, 250 refurbishment bays, 400 transfer/repair units, 20,000 robots and 100 launch pads. Six ordinary purchase policies supply those buffers/capital items with a $1B cash floor; existing propellant fills receive a 400-lane limit. The upstream route fleet cap becomes 128 and the existing LEO spacecraft Maintain target becomes 256. No Item bill, throughput formula, vehicle performance, inventory or cash is granted or changed by this configuration.

The measured reason: between years 118.07 and 125.05, Mars received 13.77 million kg electronics through its freight service, about 1.97 million kg/year, while Earth held $218T at the latter checkpoint. Expanding paid Earth logistics is a strategy change using existing capabilities, not a claim that the local support defects are still unresolved. Purchase policies count physical stock, committed outputs and away spacecraft; busy equipment still counts toward the purchase floor.

At year **127.84394**, corrected a robot-primary admission-budget bug: a commissioning recipe received inputs for one recipe lane per robot instead of its defined construction kg/s. A regression test previously installed 1,000 kg rather than the available 10,000 kg; it now installs 10,000 kg in one day with 100 robots. Physical recipe speed, service checks and material accounting are unchanged. This is a model correction, not an additional player action. Earth online solar rose from roughly 16 million to 44 million kg by year 128.01.

The diagnostic horizon was shortened from 160 to **130** after identifying the remaining large support-equipment gap. This is a 30-year checkpoint continuation, not a claim to have tested completion at year 160.

## Year-130 result

**Planet B is not complete. No residents have arrived and no Game Over occurred.** All simulation and monitoring processes are stopped.

Mars has **487,831 robots**, **14,887 factories**, **7,950 refineries** and **170 fabs**. The final snapshot has 486,021 free robots; a shortage of construction workers is not its immediate bottleneck.

| Support Item | Installed / present | Maintain target |
|---|---:|---:|
| online-minimal-habitat | 2,064 | 21,064 |
| civil-services-complex | 82 | 1,000 |
| information-hub | 6,683 | 10,100 |
| refinery | 7,950 | 11,299 |
| chip-fab | 170 | 98 |
| online-service-robot | 10,001 | 10,001 |
| online-solar-array | 3,252,746,279 | 3,244,096,807 |
| online-radiator | 419,066,739 | 419,030,009 |
| biomatter | 1,000 | 621 |

Continuous solar/radiator/biomatter quantities are kg; other rows are Item counts. This is the authored one-million-resident permanent-support target, not an independently established real-world minimum.

### Actual blockers

- The support template omissions are fixed: habitats and civil-services complexes now accumulate, service robots meet their target, and biological seed is physically on Mars. Whole-unit Maintain reservations demonstrably start construction.
- Copper-fed electronics throughput remains limiting. At year 129.49 the catalog allows at most 14.18 t/day copper from all 7,878 refineries, enough for 70.9 t/day electronics. The 170 fabs could process 170 t/day if supplied. Preventive maintenance alone calls for 46.83 t/day electronics at that checkpoint. These are capacity bounds and calculated upkeep requirements, not measured time-integrated production. Other refinery jobs and construction also compete for copper.
- Habitats and civil-services complexes still require hundreds of thousands of tonnes of electronics in their current direct recipes. This residual bill excludes their other inputs and upkeep; simply adding fabs cannot supply missing copper. Additional imports can help, but the existing two-leg service has limited propellant/repair throughput and a large stock of freight in LEO.
- Continued industrial Grow is enabled, but higher-priority permanent-support investment absorbs resources after the gate. Workforce size flattens; preserving a Grow node does not guarantee continued exponential growth. Robot doubling measured **5.33 years** over 103.04–110.02 and **8.10 years** over 110.02–118.07; it does not double during preparation.
- The downstream readiness gate has not released passengers. This run does not validate the full million-person transfer or occupied permanent-support cycle. No more model/content changes were made to force a victory.

### Actions, runtime and checks

**Six successful configuration submissions** across the complete lineage; **30 Targets (15 route-owned), 16 routes and 34 standing supply policies**. These preset submissions are a lower bound on UI effort, not six individual authored decisions. See [expanded workflow and all compositions](CONFIGURATION.md).

The 100→130 continuation took **72.68 minutes** of accepted runner time, about **145.4 seconds per simulated year**. Total accepted lineage runtime is 157.10 minutes. Abandoned partial months, diagnostics and tests are not included. The model is still too slow for comfortable long strategy experiments; the small cache cleanup did not solve that.

**529 tests / 72 files pass; production build passes** with the existing chunk-size warning. Final save/reload and one-day continuation are identical. Relative mass-accounting error: **2.07e-16**. No independent full replay under the final model, browser playtest, old-save migration, commit, push or server. Raw 3.94 MB save and traces remain ignored.

[Play/Library changes](../../play-ui-and-library.md) remove duplicate reference panels and obsolete per-robot setup. Future Item import/export is documented only.

![Support progress](support.png)

[Full growth and spare-power chart](growth.png) · [Material inventories](materials.png)
