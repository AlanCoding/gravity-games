# Online infrastructure: implementation and Mars references

December 7, 2026. This is the current version-3 report. [Design specification](../process-model-implementation-plan.md), [play guide](../PLAYTEST.md), [runtime model](../runtime-model.md).

## What changed

Stored hardware, commissioned online hardware and broken hardware are ordinary Item types. Commissioning adds the integration bill once; a factory does not need new connection metals when another power source fails. Stored equipment supplies nothing and does not age. Removing/recommissioning equipment preserves its remaining life. Healthy offline mechanical scrapping takes ten times assembly work/energy and returns the canonical one-level component bill, with age retained on recovered equipment. Broken online hardware requires a paid, timed repair; disassembly cannot turn it into fresh parts.

A LocationItem owns its ordered Auto configuration. A ProcessBatch owns immediately debited inputs, scheduled outputs and counted machinery claims. Linked construction batches retain the chosen tree and the reason for each step. Whole cancellation refunds owned inputs and frees equipment, without changing Auto. Completed intermediate Items remain shared stock. Delayed gas work reserves physical return/output containers; no refund invents a tank or creates loose gas. There is no paused-work lifecycle.

Hourly admission is the default. A saved `productionStep` can be a divisor of a day between 3,600 and 86,400 seconds. The UI clock speed is separate from this physical batching interval. Continuous throughput and residence delay remain separate. Identical machines contribute to one batch per recipe/tick; delayed batches share one pipeline duty allocation. Discrete work can occupy a machine across several hourly ticks. No missed production is banked. Construction can slow down when workers or power are scarce, but cannot exceed the recipe's rated speed.

Online repair bots process actual maintenance parts and displace the same mass into recoverable residue. Supplied prevention extends covered wear deadlines; uncovered equipment can fail. Shared human capacity requires the online habitat/biology/service/maintenance graph and actual feed circulation, rather than privately assigning equipment to population blocks. Human material flows remain active while humans work. Specialized chemical steps are independently buildable equipment. Plasma default order starts with maintenance, biological and service residues before optional landfill processing.

## Mars sizing

Mass includes commissioned equipment, shared maintenance/production capacity, startup feed and containment, excluding the residents' own body mass. Previous values are from the former [shared-capacity model](../shared-capacity/sizing.json). This is provisioned local stock, not an Earth purchase bill or shipping budget. The calculation conservatively rounds machinery and circulation vessels.

| Resident type | Count | Previous provision (t) | Online provision (t) | Change | Maintenance parts (kg/day) |
|---|---:|---:|---:|---:|---:|
| Ordinary | 1 | 28,552.4 | 22,839.8 | -20.0% | 373.3 |
| Ordinary | 1,000 | 52,293.3 | 30,431.4 | -41.8% | 739.9 |
| Ordinary | 1,000,000 | 27,132,276.7 | 9,598,724.4 | -64.6% | 479,376.2 |
| True believers | 1 | 21,781.2 | 22,150.0 | +1.7% | 335.5 |
| True believers | 1,000 | 41,705.3 | 25,988.2 | -37.7% | 502.3 |
| True believers | 1,000,000 | 22,607,522.1 | 5,918,666.0 | -73.8% | 278,498.0 |

For 1,000 ordinary residents the installation needs 9 online repair bots and 168 industrial vessels; for 1,000 true believers, 7 bots and 167 vessels. Maintenance throughput is a **circulating parts flow**, not an ongoing external import requirement in these perfectly recovering fixtures. The larger savings at scale come from maintaining existing hardware instead of repeatedly manufacturing entire replacements, together with the revised dedicated chemistry and shared capacity sizing. Connection materials still have real mass.

The small-settlement result is not uniformly better: one true believer costs slightly more. Conservative 100-tonne industrial vessels dominate the fixed floor (160 vessels even for a single resident). Smaller compatible vessels and less conservative circulation sizing are plausible next content/solver improvements; they were not silently assumed in this comparison.

Content assumptions: integration kit = 2% base mass steel + 0.5% copper + 0.5% electronics; preventive parts = 2% online mass/year; one repair bot handles 100 kg parts/day and draws 2 kW while working. Parts are 60% steel, 20% electronics, 10% polymer, 10% copper. These are declared game coefficients, not researched engineering lifetime predictions. Humans/biology, perfect recovery and averaged sunlight remain deliberate simplifications.

Full equations, installation inventories, process rates and power requirements: [sizing.json](sizing.json).

## Physical endurance

The tool removes Mars's planetary reserve inventory before provisioning, transfers conserved people from Earth, then advances the actual runtime. No natural mineral feed, new settlers, imported material or replacement donations are added during these runs. Local mass includes inventory plus live batch-owned inputs; planetary mass cannot conceal an error. Each save is reloaded and both copies advance another day identically.

| Residents | Admission | Duration (days) | Maximum live batches | Max local mass error (kg) | Wall time (s) |
|---|---|---:|---:|---:|---:|
| 1,000 ordinary | Daily | 14,611 | 6 | 1.12e-07 | 80.5 |
| 1,000 true believers | Hourly | 366 | 123 | 1.49e-08 | 46.8 |
| 1,000 true believers | Daily | 14,611 | 6 | 1.01e-07 | 93.5 |
| 1,000,000 true believers | Daily | 14,611 | 6 | 9.54e-07 | 81.9 |

All four runs pass, maintain food inventory, report no broken online stock, and reproduce continuation after reload. The 14,611-day cases span 40 years and multiple old hardware lifetime boundaries. The million-person fixture records Planet B immediately from its supplied starting population; **this does not prove a funded normal-start ending or a 25-year Mars campaign**. A subsequent [normal-start 25-year campaign](../playthroughs/mars-online/README.md) reaches Mars with stored hardware but exposes an empty-site commissioning deadlock; these supplied-online endurance fixtures do not test that startup. Existing transport, paid customer-service replay, local-mineral construction and supported passenger acceptance tests still execute.

Daily runs took roughly 5–6 ms per simulated day on this machine, with nearly unchanged record counts and time between 1,000 and one million people. The hourly 366-day case took about 47 seconds (~128 ms/day) and retained up to 123 delayed batches instead of six. This is a real cost of the finer admission horizon, not a per-person loop. Measurements include the surrounding Earth world and per-day mass checks; they are not browser frame-rate predictions. Benchmark timings are single-run observations.

[Scale benchmark](scale.json) admits, serializes/reloads and cancels one group of 1,000, one million, and one quadrillion robots. Each uses one live batch, saves remain under 9 KB, and all per-Item refunds match. The warmed million/quadrillion admissions were below 1 ms in this run. Discrete values beyond JavaScript's safe-integer range are rejected. A number cannot retain unit resolution inside a 10³⁶-kg stock; local conservation checks and small independent ledgers do not pretend otherwise.

## Reproduce

```sh
npm test
npm run build
npx vite-node tools/mass_payoff_playthroughs/online-infrastructure.ts
npx vite-node tools/mass_payoff_playthroughs/online-scale.ts
```

The optional browser check is `node tools/mass_payoff_playthroughs/online-browser.mjs` with Playwright available. Set `PLAYWRIGHT_MODULE` to an installed Playwright module path and `CHROME_PATH` if Chrome is not `/usr/bin/google-chrome`. It intercepts all test-origin requests, starts no server, and rewrites the screenshots here. `browser-fixture-save.json` is a disclosed starter-world fixture with one extra online plasma plant and ten robots’ component inputs, all recorded as exceptional source stock.

The endurance tool supports `--sizing-only` and `--case 0` through `--case 3`. It rewrites only this report folder's generated JSON. `*-save.json` files are deliberately provisioned, importable version-3 fixtures. No development/preview server is needed for these checks.

## Validation and remaining limitations

**275 tests / 41 files pass**, and `npm run build` succeeds. Headless Chrome checks pass against production files fulfilled directly from disk: fresh launch and moving/clickable cargo, Auto toggle/order/reset, whole-batch and solution cancellation, saved solution display, Mars save import, 390px layout without overflow, stable hover across live refresh, and cookie save/reload. No page errors. [Online repair controls](mars-browser.png), [saved construction display](construction-browser.png), [mobile controls](mobile-browser.png). Catalog equations include new commissioning, repair, scrapping and maintenance entries. Lifecycle tests cover refunds, linked cancellation, working-power limits, discrete admission, delayed pipeline aggregation, storage age, maintained/failing equipment, fresh-page save registration and shared human startup/reload. Browser tests fulfill production-build requests from disk without a server and exercise actual UI controls.

- Old version-1/2 saves are preserved but explicitly rejected. Old-save migration is explicitly out of scope by subsequent user direction; no converter is planned. No added connection materials, free specialized chemical plants or rewritten old working stock are fabricated.
- The subsequent [normal-start campaign](../playthroughs/mars-online/README.md) proves an empty-site commissioning deadlock and reports a separate cash-funded passenger-launch budget mismatch. Maintained support works once supplied online, but that does not establish a reachable new site.
- The stable human support policy remains specialized and conservative. Invalidating essential services can reject a command/clock advance rather than injure residents. This remains a clicker/idle abstraction, not a survival simulation.
- Missing-input automatic rows retry on their admission boundary; revision-based blocked-row caching remains a future performance optimization. Large counts are cheap, but more types, different recipes and long residence horizons cost more.
- Existing internal `Job` aliases and old instruction helpers remain for special-operation/tool integration. New player construction records use ProcessBatch; new recurring player controls use LocationItem. Flights retain their separate irreversible lifecycle. There is no separate ConstructionProject.
- Commissioning/maintenance coefficients, habitat catalog/art, thermal losses and supported trajectory breadth remain provisional. Waiting projects, passenger layovers and the optional Auto-restart notice remain deferred.

No commit, push or server was started. The production build retains Vite's existing large-bundle warning.
