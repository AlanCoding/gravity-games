# Growth recovery: filling and route controls

December 10, 2026. Two narrow runtime changes support a new normal-start growth-first campaign. No changes to mineral yields, construction bills, robot productivity, income, spacecraft performance, or starting inventory.

## Automatic filling

`SupplyPolicy` remains the existing purchase/fill instruction. A filling admission now additionally limits kg to `min(available power, available cooling, workshops × 100 kW) × cadence / (1 MJ/kg)`. The workshop claim is sized to that admitted quantity. Inputs are still consumed at admission; contained outputs appear at completion. A low-power site can do less work without locking dozens of workshops for years. Hourly and daily scheduling preserve physical throughput and energy use.

The regression fixture reproduces 1.8 kW available with 90 workshops: a daily admission is 155.52 kg and claims one workshop, rather than admitting 777.6 tonnes and claiming 90 workshops for 13.69 years. Normal full-power fills are also limited to their cadence. Explicit manual fill orders retain their existing semantics.

## Departure control

`Schedule.minimumPayloadCapacityKg` is an optional nonnegative number, default zero. Automatic dispatch waits until the physical route envelope can carry at least this mass. It does not alter delta-v, elapsed journey time, fuel accounting, cargo selection, or the smooth departure penalty. It is a threshold on available payload capacity, not a claim that the actual manifest is full.

The Mars-service prefill sets 80,000 kg on LEO–Mars freight; other legs remain unchanged. The route-list Settings panel exposes this as “Minimum available payload (kg)”. Explicit “Fly once” bypasses this automatic preference but retains all physical checks. The number persists and is validated on load. This replaces the prior controller's repeated enable/disable actions, without a second route scheduler.

## Growth-first strategy

The robot seed is first in the editable starter form. Mars industrial Grow remains enabled. The first 100-person human-preparation request waits for both year 20 and 20,000 working robots. Subsequent requests require actual arrival of the previous population and at least 20 working robots per newly requested resident. There is no calendar fallback to prepare a large city on a stalled industrial base. The 20-robots-per-requested-resident threshold is a controller choice, not a new game admission rule. Industrial output ratios are unchanged.

The prior fast campaign waited until year 15 and 5,000 robots for its first 100-person request; the failed later controller used escalating calendar stages even when growth had failed. The new campaign uses later and more conservative staging, keeping the underlying industrial composition unchanged. The controller also matches the earlier campaign's year-17 stop to further Earth AI-satellite construction-target growth, while retaining the deployed business. This is one recorded action. It was added at the year-15.49 checkpoint before that trigger; no stock or game rules changed on resume.

## Deferred containment correction

The larger-support-target admission bug is not fixed here. A proposed cap on retained ventable output failed the existing Mars return-propellant regression: oxygen occupied shared gas tanks and methane production lost refund containment. That proposal was withdrawn. Existing tank accounting and retention behavior remain in place. A future correction must consider completion and cancellation capacity across all species before changing retention; do not simply weaken the physical guard or the refueling test.

See [the campaign](playthroughs/mars-growth-restored/README.md) for measured results, actions, doubling times and remaining blockers. No old-save migration, commit, push or server.

## Route-preview allocation

Route compilation uses a disposable inventory reservation to quote fuel and verify services. That preview no longer copies equipment age cohorts, which are irrelevant to those checks. Actual launch still detaches and transfers the real cohorts. On the same year-16.56 snapshot, a seven-day continuation produced a byte-identical serialized World before and after this change; elapsed time was 24.94 versus 21.37 seconds while the main campaign also ran. This is an indicative paired sample, not an isolated benchmark. All 441 tests and the build passed afterward. The campaign resumed with the optimization at its recorded checkpoint; see `context.json` and `quote-optimization.json`.

Origin-only transfers now clone only origin age cohorts; remote cohorts remain read-only. The generic transaction still fully isolates ages when no origin scope is supplied. Tests cover local rollback, nested maintenance credits, remote-age preservation and equivalence to full transactions. The same seven-day save remained byte-identical with both allocation optimizations, at 18.96 seconds versus 24.94 before them. All 442 tests in 62 files and build pass.

## Updated migration direction

While the campaign ran, the user requested a review of one large late migration, potentially two conjunctions for fleet reuse, rather than small escalating passenger stages. The campaign continues industry-only through year 25 and preserves earlier checkpoints. The 100-person ladder was a diagnostic strategy, not an established economic optimum. No tank-model redesign is authorized: retain full/empty/remainder Items while considering a clearer site-storage presentation. Future migration work should stage freight/fuel first and allow the two passenger legs to overlap, rather than requiring the entire population to gather in LEO before onward departures.
