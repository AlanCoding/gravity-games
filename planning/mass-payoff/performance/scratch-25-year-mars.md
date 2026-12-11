# Disposable sizing notes: production ticks and 25-year Mars

December 7, 2026. This is a small catalog calculation, not a completion run, implementation commitment or proposed new acceptance deadline. No game rules or recipe values were changed.

## Production direction from the user

Use a configurable production interval, tentatively one game hour. At each boundary, release due output, then admit new work in priority order using the actual available local inventory. Withdraw every admitted batch's full inputs immediately and retain them as work in progress. Its outputs become available after the process delay. A blocked batch queues nothing. Later deliveries are eligible at a later production boundary; no prediction or adaptive subdivision is needed for this model.

Separate **throughput** from **processing delay**. A continuous line taking one tonne/hour with a two-week delay can have up to 336 tonnes in process at sustained rated throughput. A whole-item construction project still completes whole Items, with unfinished work retained until completion. Machine, power and construction limits remain finite.

Use the same tick mechanism for an hour or a day. Quantities and energy scale with elapsed game time using exact carries; a different tick may introduce a different wait at a boundary, but must not silently change rated throughput. UI inventory updates follow production boundaries; browser frame rate does not determine production. One shared available-stock/capacity view per site per tick, updated after each allocation, is enough for a first implementation. No general dependency-notification framework is required to begin.

Actual catalog examples:

| Recipe | Current definition | Equivalent nominal rate |
| --- | --- | --- |
| Steel | 1 kg / 8.64 s | 10,000 kg/day |
| Polymer | 1 kg / 8.64 s | 10,000 kg/day |
| Electronics | 1 kg / 86.4 s | 1,000 kg/day |
| Power electronics | 1 kg / 86.4 s | 1,000 kg/day |

These tiny mass batches currently encode throughput as a batch duration. They should not become one kilogram per hour when changing scheduler cadence. Nor do these definitions establish a physically researched residence time; that is a separate catalog assumption. Current production rounds durations to whole seconds, so converting to exact nominal rates would also remove that small existing throughput penalty.

The user's example fits directly: if stock supports two days of hourly admissions, admit 48 hourly batches and then block. With a two-week processing delay, those batches deliver later in order. Do not attempt a five-day predictive lump or borrow future outputs.

## Mars arithmetic from current content

Assume, only for sizing, a functioning 1,000-resident settlement by year 3 and a million-resident target by year 25. The current runner does not achieve that starting assumption. The remaining 22 years allow about **ten doublings**, averaging **2.21 years per doubling**. This is a required growth curve, not a measured industrial replication rate.

Calling the current `supportBlueprint('mars', group)` and summing its physical stock gives:

| Current template | Tonnes per 1,000 residents | Million-resident stock, million tonnes | Average net stock addition over 22 years, tonnes/day |
| --- | ---: | ---: | ---: |
| True believers | 63,838.418 | 63.838 | 7,944.5 |
| Ordinary residents | 74,517.160 | 74.517 | 9,273.5 |

The stock-addition average is not a manufacturing throughput forecast: it excludes ore processing, intermediate work, extra growth industry, losses and replacements. Conversely, a better shared support installation may need less stock than multiplying today's template.

Largest entries in one true-believer template:

| Stock | Tonnes |
| --- | ---: |
| Empty industrial vessels (filled vessels are additional) | 15,000 |
| Solar arrays | 10,836.738 |
| Steel buffer | 4,891.072 |
| Filled hydrogen vessels, shells plus contents | 4,234.440 |
| Four chip fabs | 4,000 |
| Filled oxygen vessels, shells plus contents | 3,053.700 |
| Civil service complexes | 3,000 |
| Minimal habitats | 2,676 |

**Gameplay concern:** multiplying conservative whole-plant spares, storage and buffers for every 1,000 residents creates much of this obligation. These are implementation/template choices, not established physical lower bounds. Making the player build thousands of redundant plants to satisfy a certificate risks turning growth into bookkeeping. Shared capacity and appropriately sized equipment deserve inspection before adjusting physical laws or the objective.

A supported transit berth currently weighs **1,097 kg**, including its person, chamber, solar and radiator. Using the previous Mars cargo envelope of approximately 49.091 tonnes only as a sizing assumption yields **44 people per load**, or **22,728 passenger loads** for a million people. Roughly ten 780-day windows fit in 22 years: about **2,273 passenger loads per window**, plus the fuel and industrial logistics. These are arithmetic loads, not compiled passenger manifests; route qualification, actual fuel, Earth lift, landing, reuse and any changes of spacecraft design remain untested. Passenger preparation and arrival machinery are also required.

This highlights the scale mismatch with the old controller's one or two cargo loads per expedition. Parallel industrial growth and grouped fleet orders would need to be ordinary gameplay, not thousands of manual actions.

## What this establishes

The old Mars runner is an incomplete bootstrap experiment, not a failed 25-year winning strategy. It reaches first local refining around year 37, abandons expansion after the next failed robot tree, and never implements full support construction plus population transport.

The useful disposable follow-up is to check one complete industrial seed's replication time and resource closure. If it cannot expand at the required pace, identify the particular plant size, recipe rate or missing local feed that stops it. There is no basis here to claim a 25-year win, a physical impossibility, or that a large new planning subsystem is needed.

Sources in this checkout: [recipe definitions](../../../src/games/mass-payoff/data/catalog.ts), [support blueprint](../../../src/games/mass-payoff/runtime/support.ts), [conservative startup bounds](../../../src/games/mass-payoff/runtime/support-startup.ts), [transit berth](../../../src/games/mass-payoff/runtime/content.ts), [old Mars controller](../../../tools/mass_payoff_playthroughs/growth-century.ts).
