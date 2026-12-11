# Linked policies: stronger normal-start Mars campaign, 25 years

Completed December 9, 2026. **Planet B was not reached.** Mars has 0 residents; LEO has 100. No game over. This is a normal-start lineage with all commands retained, not a prebuilt-city fixture. The [unmodified starter comparison](../mars-linked-normal/README.md) also failed.

| Year | Working robots | Factories | Refineries | Chip fabs |
| --- | ---: | ---: | ---: | ---: |
| 5 | 1,000 | 4 | 1 | 0 |
| 10 | 1,000 | 4 | 1 | 0 |
| 15 | 169 | 4 | 1 | 0 |
| 20 | 966 | 43 | 18 | 1 |
| 25 | 887 | 59 | 29 | 1 |

Robot counts include the working charge-state family, excluding broken robots. Recovery of broken robots is not new construction or evidence of exponential growth. Five-year snapshots show no sustained workforce doubling; `doubling-times.json` records each measured interval and uses null when the metric is flat or falling. Over years 20–25, factories have an effective doubling time of **10.96 years**, refineries **7.27 years**, and online solar mass **2.49 years**. Robots decline from 966 to 887. The apparent 1.99-year robot doubling during years 15–20 largely recovers a depleted working workforce and must not be presented as sustained expansion. Imported seed threshold crossings are also not local industrial doubling. Industry Grow stays enabled, but this does not guarantee it receives enough resources to grow.

## Strategy and provenance

The [five-year seed experiment](../mars-linked-seed-probe/README.md) started from `initialWorld()` with the usual four configurations. Within the Mars starter form, it moved the 1,000-robot seed to priority 116, ahead of bulk material buffers. The controller checks the ordinary LEO–Mars freight leg every 15 days and toggles it off below 80 tonnes of feasible payload. These are recorded manual configuration actions; no minimum-payload policy was added to the game. No inventory grants, free propellant, edited time or modified game rules.

That exact year-5 save and command prefix continued to year 25. Human-preparation stages request 100, 1,000, 10,000, 100,000 and 1,000,000 people, with linked Reserve → Earth–LEO Once → LEO–Mars Once services and 400-day onward provisions. Because the robot threshold was not reached, the first stage begins at year 15. The first stage also adjusts Earth freight sulfur/ship rows and disables Earth oxygen-consuming electrolysis/liquefaction. `stages.json` records each rejection. The history field `prepared` is the **requested** stage population, not certified capacity or even a successfully submitted target.

**37 attempted configuration actions: 33 successful, 4 rejected.** This includes every route toggle, every target edit and each attempted wave. 610 clock advances are excluded. It is a lower bound on UI effort for this controller, not a claim these actions are all unavoidable. Configuration failures leave the world unchanged; their hashes remain in `commands.json`.

## Actual blockers

1. **Earth's oxygen packing stalls on a tiny power allocation.** At year 2.5900 a fill admitted 777,600 kg LOX and claimed 90 transfer workshops while receiving only 1,800.135 W, instead of their nominal 9 MW. Its fixed completion time was year 16.2782: 13.69 years. The fill policy prevents another batch of its own kind meanwhile. Earth still held roughly 75 million kg bulk LOX at year 10, but LEO held only about 30.7 tonnes LOX, against 26.2 million kg methane. Buying more bulk oxygen cannot fix this. `filling-samples.json` preserves the original batch. The policy sizes its quantity from workshop count; `fillVessels` then accepts whatever positive power remains and fixes the duration. Batch quantity must also respect actual available power, and claimed workshop capacity should match that admitted work.

2. **Departure flexibility needs a loading policy.** In the baseline, an observed departure carried 318.56 kg steel with 1,200 tonnes propellant. Physical feasibility does not imply useful freight. Guarding for 80-tonne payload improves seed delivery but currently costs repeated manual toggles. Keep the smooth physical envelope; expose a minimum useful freight payload or equivalent existing-route setting, rather than restoring a hard date cliff. The curve remains an authored approximation, not a trajectory solver.

3. **A larger requested support target can fail before building toward it.** The year-20 request for 100,000 people fails on 7,966.04 kg CO₂ containment. An isolated detached-save diagnostic proves the target definition itself succeeds and existing human safety passes; atomic shared-containment validation rejects it on Mars. Raising the reserve changes retention requirements for existing batches immediately. It must be possible to request a future inventory target without pretending its tanks already exist. Existing batches still need safe completion/refund handling. This is a core admission/containment issue, not proof Mars cannot supply those people. The year-22 request also fails on oxygen containment. The effective Mars target remains 10,000.

4. **Wave staging is too aggressive for the delayed base.** Grow remains enabled, but the controller asks for permanent support of 10,000 at year 18 while industry is recovering from the oxygen delay. That high-priority Maintain target competes with industry. The 9,900-person service is then rejected by the existing LEO food-safety check. Only the first 100 passengers reach LEO; later requested waves are not successful passenger orders. Stage growth by demonstrated completed capacity/throughput and a small achievable support increment, not the calendar fallback. Do not count nominal target edits as successful settlement.

5. **Local support construction still lacks basic feed.** At year 20, even first-resident admission lacks three installed habitats and 1,452.6 kg available steel. The steelmaker reports missing carbon; the habitat build needs steel and aluminum. The sampled refinery is occupied with aluminum processing. These are observed shortages, not evidence that another speculative biosphere mechanic is required. This investigation did not prove whether a ratio change alone resolves the remaining shared-input scheduling problem.

Final first-resident blockers: ["online-minimal-habitat: 2 more required for this population", "steel: 1452.6 more required for this population"].

## Validation, timing and limits

All **439 tests in 61 files passed**, and the production build passed (existing bundle-size warning). Every campaign command passed mass-accounting checks. Final relative mass error: 0. Save/reload and one-day continuation are identical. Trace continuity is audited separately; an independent full-command replay was not performed. No browser playtest, game-rule changes, commit or server in this investigation.

Total measured simulation time for this lineage was approximately **1200 seconds (20.0 minutes)**: 49.8 seconds for the five-year prefix plus 1150.6 for continuation. The other 25-year campaign took about 461 seconds. These runs shared the machine with analysis and tests, so this is elapsed campaign time, not a controlled benchmark. Production and human support already use daily cadence. Event boundaries still include actual completions, arrivals and launch-pad availability.

The old 71,106-robot result is from an earlier implementation campaign with checkpoint fixes. These fresh current-rule results do not reproduce that growth. Neither this failed strategy nor the earlier checkpoint arrival proves a universal 25-year impossibility.

## Evidence and reproduction

Read `result.json`, `action-counts.json`, `commands.json`, `stages.json`, `five-year.json`, `doubling-times.json`, `final-audit.json`, `configuration-diagnostic.json`, `analysis.json`, and immutable `year-*-save.json` checkpoints. Five-year observations are reconstructed from their saves to avoid later target edits changing historical metadata.

```sh
npx vite-node tools/mass_payoff_playthroughs/mars-linked-normal.ts RUN_DIRECTORY --guard --seed-first
npx vite-node tools/mass_payoff_playthroughs/mars-linked-analysis.ts RUN_DIRECTORY
npx vite-node tools/mass_payoff_playthroughs/mars-linked-blockers.ts RUN_DIRECTORY
```
