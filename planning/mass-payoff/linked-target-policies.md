# Linked Target policies and flexible departure dates

Implemented December 9, 2026. No separate Policy class, private inventory, or nested route simulation. Ordinary Items, Location inventories, ProcessBatches and Flights remain the physical owners.

## Target configuration

`Target.mode` supports:

- `Once { scale }`: complete the specified quantities, then activate `nextTargetId`. Route credit occurs on arrival, not departure. Completed targets remain in history and leave scheduling.
- `Reserve { scale, releaseAt }`: a Location target protecting its composition until an absolute simulation time. It claims available stock as deliveries arrive; it does not buy or manufacture missing stock.
- `Maintain { scale }` and `Grow`: unchanged continuing objectives. Merely meeting today's stock target does not finish either mode.

`linkTargets` makes the successor dormant. Chains are finite and acyclic, with one predecessor per target. Location and Route targets may link across their owners. The engine schedules release times as events, independently of the production cadence.

A reserve excludes stock through the same `available()` path used for production, construction, filling, fuel, manifests and venting. Living processes also use this path: provision the layover separately. Already-consumed inputs and occupied workers cannot be claimed again. Hardware wear is not prevented by a stock reservation.

At release, only the stock actually obtained is handed over. The successor inherits its exclusive claim, including while blocked on another input or a spacecraft. Stable reservation priority survives the handoff; another waiting reserve cannot jump ahead just because the successor belongs to a Route. Successful admission reduces the inherited claim as inputs become ordinary batch/flight contents. Missing quantities are never fabricated. Without a successor, the stock becomes generally available. Explicit policy cancellation releases unused claims and does not cancel already-running batches or flights.

Gas requests select whole full/remainder tanks and protect their shells. Empty shells retain their actual Item ID. This may hold slightly more gas than requested, because a physical tank cannot be fractionally assigned. No free transfers, new partial-state fields, or changes to the one-remainder pooling model are introduced.

Controls: the Processes page's target section includes a policy sequence, successor selection, cancellation, and an expandable reserve form with Location, quantities and release delay. Human-support templates and route editors retain target identity when edited. No browser/server playtest has been performed.

## Passenger prefill

`configurePassengerService` still creates two ordinary routes. It adds a LEO reserve and links:

`LEO Reserve → Earth–LEO Once → LEO–Mars Once`

The reserve is active while ordinary freight stages onward supplies. By default it releases at the next nominal Mars opportunity with at least 30 days' setup notice; its absolute release time can be supplied explicitly. The first leg carries 30 days of provisions, covering its short flight and a modest layover. The onward leg carries a 400-day kit, against a nominal 260.3-day flight. A full spacecraft fuel load and one transfer craft are also requested by the reserve; additional flights use the same ordinary local fueling stocks. Unfilled reservation requests are visible requirements, not guarantees.

Earth–LEO arrival passes the protected LEO stock to the onward route. Mars's permanent-support Maintain target remains separate. The existing freight route, paid purchases, and filling policies stock LEO; the reserve supplies no free material. Very long layovers still require the maintained local support program.

Human preparation now activates its catalog support recipes when configured. Previously a site could own a bioreactor and have a food target, yet have no selected food recipe until humans arrived. That circular startup failure is fixed without creating another support subsystem.

## No conjunction cliff

The hard rejection after day 30 is removed. The existing provisional Mars transport envelope now uses a smooth periodic departure surcharge:

`extra delta-v = 12,000 × sin(π × phaseDays / 780)² m/s`

Travel time remains 260.3 days for LEO–Mars surface. This deliberately chooses the fuel/payload side of the tradeoff, so a delay never silently spends a passenger's contingency food on a longer journey. The usual rocket equation, fixed tank species capacities, rated payload and thrust checks determine whether/how much can launch. Automatic manifests use the current departure time; whole passenger bundles shrink together, preserving each passenger's full provision kit. Return fuel quotes also evaluate the return departure date.

The curve and its coefficient are **authored MVP tuning, not a calibrated trajectory calculation**. NASA's [Trajectory Browser guide](https://trajbrowser.arc.nasa.gov/user_guide.php) describes actual launch-date/duration/delta-v solution spaces; this implementation does not solve those trajectories. Existing entry/capture envelopes remain provisional. Precision ephemerides, adjustable flight time and changing heat-shield limits are deferred.

Examples for Starhauler LEO–Mars: day 0 carries 100 t with about 540 t propellant; day 31 still carries 100 t with about 580 t propellant. Existing tank headroom absorbs small timing slips before payload must shrink. Farther from the optimum, payload drops and eventually even an empty craft cannot fly. There is no arbitrary calendar rejection. Reproduce samples with `npx vite-node tools/mass_payoff_playthroughs/transfer-envelope.ts`.

## Related correctness fixes

- Filled and empty shells both count toward a maintained vessel target. Loading only retains the remaining empty-shell shortfall, rather than requiring the whole shell target to be empty.
- Construction requests replacement feed when its apparent inventory is reserved elsewhere. It no longer declares an input present merely because it exists in the total Location inventory.
- Living-supply warnings count available provisions, excluding reserved trip stock.
- Daily filling aggregates the existing hourly allowance without increasing kg/day throughput or reducing energy/workshop requirements.

## Evidence and limits

`runtime/target-policies.test.ts` covers timed release, partial arrivals, exclusive handoff, competing reservations, saved active claims, cancellation, gas/shell accounting, off-window launches, actual construction from inherited inputs, and a complete awake Earth–LEO–Mars delivery followed by 30 days alive on Mars. Its infrastructure is an explicit test fixture; it is not normal-start evidence.

The checkpoint experiment and its documented interruptions are in `playthroughs/mars-passenger-linked*`. Those use the genuine year-15 city, paid supply and recorded configuration actions. They must not be described as a fresh 25-year replay or Planet B completion. See the final experiment README for measured results and remaining blockers.

Latest measured result: [100 passengers delivered and alive after 40 days](playthroughs/mars-passenger-linked-arrival/README.md). Full validation: 439 tests / 61 files and production build pass.
