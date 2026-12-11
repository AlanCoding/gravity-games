# Shared human capacity — implementation and evidence

> Historical version-2 evidence. The [version-3 online infrastructure report](../online-infrastructure/README.md) supersedes these costs, maintenance rules and save compatibility.

**Subsequent accepted refactor, not yet implemented:** [the consolidated ProcessBatch/online infrastructure plan](../process-model-implementation-plan.md) replaces direct use of stored equipment with commissioned online Items and supplied preventive maintenance. This document describes the existing implementation/evidence; its material costs and maintenance behavior are not yet validated for the new design.

Implemented December 7, 2026. The runtime computes one support program from the people and ordinary inventory of each Location. Admissions do not create settlement blocks, private equipment, stock floors or extra matter. The screen calls this **Convergent instrumentality**, with a plain “Verified human capacity” description.

## Mars support requirements

These are fully provisioned local installations plus startup feed and containment, excluding residents, transport craft, propulsion and the extra construction industry used to build them. They use unchanged material formulas, person demands and ending targets. The old comparison rounds admissions to its mandatory 1,000-person blocks. Current counts are arbitrary whole people.

| Residents / type | Former block model | Shared model | Reduction |
|---|---:|---:|---:|
| 1,000 ordinary | 74,517 t | 52,293 t | 29.8% |
| 10,000 ordinary | 745,172 t | 293,960 t | 60.6% |
| 1,000,000 ordinary | 74,517,160 t | 27,132,277 t | 63.6% |
| 1,000 true believers | 63,838 t | 41,705 t | 34.7% |
| 10,000 true believers | 638,384 t | 243,933 t | 61.8% |
| 1,000,000 true believers | 63,838,418 t | 22,607,522 t | 64.6% |

[Exact sizing and equipment counts](sizing.json) also include one-person and 100,000-person cases. The savings come from summing shared demand before rounding hosts/spares, scaling downtime cover, and separating continuous throughput from residence time. No infinite-speed construction or improved biology was granted. At one million true believers the requirement is still about **22.6 million tonnes**. Small colonies still inherit expensive, oversized civil-service and industrial equipment; this refactor does not solve that content/balance problem.

## What changed

- `human-capacity.ts` compiles mixed resident demand against compatible local housing, service/biological volume, actual host throughput, robot duty, power, repair downtime and a conservative startup pipeline. One deterministic recipe policy keeps the calculation explainable. Additional-capacity queries hold existing residents and incoming passengers fixed; different resident-type answers are alternatives, not additive entitlements.
- `humanSupport[location]` stores only local timing/work progress and Earth's independence pledge. People outside the legacy Earth economy come directly from the inventory. `batches` owns actual transformed material until its due time. Pending equipment remains whole. Occupied machinery remains in ordinary local stock.
- Production defaults to hourly admissions. Continuous rates consume full batch inputs now and produce only after the optional delay; sub-hour mass-rate formulas settle on the tick. Missing recycling input queues nothing and forfeits that flow time slot; it never banks a later speed boost. Whole assemblies retain real construction time and cannot exceed their rated speed. Daily ticks use the same rules and are a developer configuration, not yet a UI setting.
- Short ordinary jobs may borrow shared spares if they return before maintenance needs them. Materials remain committed to paused jobs, and their robots remain reusable. Quotes, player commits, automated instructions and departures check human safety. Critical withdrawals fail without spending money or changing stock; actual surplus remains usable.
- Safety uses working capacity, replacement deadlines, actual receiving space for pending gas plus a day of throughput, an elemental circulation budget and a local bridge of direct life-support feeds. It does not require the ongoing loop to revert to pristine startup stock. The elemental comparison permits 0.01 ppm numerical tolerance (minimum 1 g) for floating catalog compositions; physical inventory and total mass remain exact bigint quantities.
- Preparing passengers counts their Mars promise once through preparation, inventory, flight and waking. Mars has no certification button. Earth supports any whole count; retiring EarthEconomy still requires every actual resident to be covered and creates exactly conserved scrap.
- New saves are world version 2. Old certificates are validated, their floors discarded without crediting inventory, pending output/due times retained, and saved maintenance progress migrated. Legacy passive stock drains through finite cohorts instead of gaining fresh lifetime. The old reader/reference compiler remains in `legacy-support.ts`; `supports` stays empty in new play.

## Executed checks

- **Normal start:** [result](normal-start/result.json), [1,074 player commands](normal-start/commands.json), [importable save](normal-start/save.json). Real commercial income and ordinary construction build Earth support for 1,000 true believers by day **820.229** (about 2.25 years), then operate for another year. Replay, reload and one-day continuation are identical; mass error is zero. The strategy expands the workshop, builds shared hosts before housing, and acquires final clean feeds after manufacturing. No startup waste or fixture stock is granted.
- **Mars hourly:** [1,000-resident reference](mars-3600-7601.json), [save](mars-3600-7601-save.json): **7,602 days**, zero micrograms of mass error, identical reload continuation, including startup and the 20-year replacement transition.
- **Mars daily:** [1,000 residents](mars-86400-7601.json) and [1,000,000 residents](mars-86400-7601-1000000.json), each **7,602 days**, exact mass/reload checks. The million-resident fixture also satisfies Planet B's occupancy condition; this is a provisioned fixture, not a normal-start victory.
- **Earth:** [daily 20-year reference](earth-86400-7601.json) and [hourly first year](earth-3600-365.json), with exact mass and reload continuation.
- [Migration checks and preserved source hashes](migration.json): historical Earth/Mars century saves and the paused-project recovery save load under the new model, reload idempotently and continue another 30 days with exact mass. Their original files/transcripts are preserved. The reproduction tool is `tools/mass_payoff_playthroughs/shared-migration.ts`. Old command hashes are historical and are not claimed to replay under these changed rules.
- **281 tests in 40 files pass**, production build passes (existing large bundle warning), and the new/revised tools pass strict TypeScript checking. Browser checks use intercepted production files without a server: arbitrary resident entry, failed admission, imported 20-year Mars state, stable button hover, 390 px layout and no page errors.

The long references exposed bugs that startup tests missed: borrowing a refinery across its replacement deadline, starving a large replacement of robots, treating a single service-robot spare as sufficient at city scale, and failing to scale biological/service space. Those cases now use the same pooled capacity calculation and actual scheduled work.

## Performance

Three measured ten-day samples after a warmup, using atomic daily commands over provisioned Mars inventory. [Raw results and host details](performance.json):

| Residents | Hourly batches, ms/day | Daily batches, ms/day |
|---|---:|---:|
| 1,000 | 34.9 | 1.5 |
| 100,000 | 37.9 | 1.8 |
| 1,000,000 | 48.9 | 2.4 |

Increasing resident quantities does not create per-person objects or a program for each admission. Hourly ticks still cost more than daily ticks and retain more pending groups. Pure element-form choices and recipe equations are cached; availability caches accumulated batch reservations. This is not a general automation/performance rewrite, and high time acceleration with many ordinary instructions remains a profiling target. Short-run timings are host-dependent, not a frame-rate promise.

## Limits and next work

The displayed capacity is a conservative verified result for the selected recipe policy, not a globally optimal solution across every possible machine/recipe substitution. The generic production panel still uses finite jobs; the configurable continuous-batch executor currently serves shared support. Admission safety is a bounded engineering policy backed by long reference runs, not a proof for every arbitrary future schedule. Legacy saves did not record individual machine ages or recipe/host identities for aggregated pending outputs; migration preserves their finite progress and promised completion rather than inventing that lost detail.

The 25-year Mars construction/transport campaign remains unproven. The new masses reduce the burden substantially, but the enormous fixed service plant, heavy conservative gas storage, construction throughput and passenger logistics still need playtesting. Closed human ecosystems, perfect recovery and hibernation remain explicit game abstractions. Habitat designs are still provisional and reuse broad qualification rules.

[Naming/storyboards and habitat/art TODO](../instrumentality-and-habitats.md) records Convergent Instrumentality, Genesis Protocol, Terminal Garden and the future location-dependent habitat catalog. Mars gets a dedicated design pass; Moon/Ceres/Mercury reuse is a question to investigate, not an assumed universal habitat.

## Reproduction

```sh
npm test
npm run build
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/shared-support.ts --sizing-only
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/shared-support.ts --location mars --step 3600 --days 7601
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/shared-support.ts --location mars --step 86400 --days 7601 --residents 1000000
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/shared-support.ts --location earth --step 86400 --days 7601
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/shared-growth.ts
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/shared-performance.ts
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/shared-migration.ts
```

Reference saves explicitly grant the computed inventory for physical validation. `shared-growth.ts` uses public commands from the ordinary initial state. Nothing in this work commits, pushes, starts a development server or changes ending thresholds.
