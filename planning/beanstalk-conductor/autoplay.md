# Auto-play baseline

The Auto-play toggle dispatches cargo through the normal launch, forecast, and catch paths. Manual selection or release takes control back. Existing cargo is prioritized, cross-tether moves happen immediately, and fresh feeds are balanced by cumulative mass admitted from the two sources. If one direction is ahead, only the other may feed more cargo; when tied, the existing preferred-direction ordering breaks the tie. Reservations still permit unrelated concurrent flights.

For the first acceptable ranked route, search release times across the fixed forecast on the existing 0.05 s grid. Use about 65 coarse samples, periodically restart the multistart solver to discover other branches, refine every sampled local minimum, and bisect signed correction crossings toward passive release. The forecast horizon remains the larger departure/destination orbital period; a solution must arrive within this fixed forecast. Revalidate against the actual state at launch, and discard plans when catches change the system or reservations invalidate the route.

Auto-play waits instead of accepting tether release corrections above 0.01 m/s. For non-disposal transfers it also rejects unbound projectile paths and relative catch speeds above 5 m/s. These are automatic-mode policy limits, not changes to manual physics. They are checked again at actual launch. Source feeds require nonzero impulse and are minimized subject to the bound-orbit/catch constraints. Disposal remains exempt from the catch-speed limit because impact is intentional.

This is a stricter bounded search, not a proof of a global minimum or orbital stability. Fractional release-time optimization remains deferred. Zero added delta-v is passive release; it does not mean zero inertial speed or zero relative catch speed. Surface launches and fixed circular Fleet departures should not be expected to reach zero added delta-v.

Stage A/B selectors share a bordered group. Status and notifications appear below the controls in reserved-height areas so changing messages cannot shift the selectors. The sticky readout preserves the last launch and latest catch independently until pointer movement or manual selection. Each includes the committed release correction and orbital speed; the catch adds measured receiver-relative speed (planet-relative impact speed for disposal).

End run freezes simulation and shows a transfer ledger, completion counts, delivered/disposed tonnage, financial totals, and release/catch statistics. Natural collision or escape uses the same scoreboard. In-flight cargo remains unfinished with no invented catch speed or revenue. New run resets the ledger and returns to manual mode.

## Validation and next research

- Unit tests cover deterministic fixed-grid planning, reservation-aware candidate choice, feed preference, and launch/catch accounting including duplicate completion protection and empty runs.
- `npm run test:beanstalk-auto -- 1200` runs the real planner and traffic loop without rendering. A baseline run completed 16 of 17 launches, delivered 12 tons, disposed 12 tons, and earned net 5691 vBucks. One stage-1 to stage-2 release used about 0.00118 m/s added delta-v.
- Browser play at 32x completed 23 of 24 launches, delivered 24 tons and disposed 12 tons before stage 1 intersected Civic Prime around t=1829 s. Sticky launch/catch readings, natural-ending scoreboard, manual End run, and New run were verified; no browser console errors were reported. This is a dispatcher baseline, not an indefinitely sustainable idle policy.
- Planning took up to roughly 271 ms in the headless baseline. It currently runs synchronously; measure browser responsiveness before optimizing. Canvas data attributes expose planning and release durations.
- Next: compare grid minima with fractional release optimization while retaining analytical projectile propagation and the fixed arrival deadline. Separately investigate throughput, catch cost, feed balance, and orbital stability; minimizing release correction alone does not solve those objectives.

## Stricter release policy validation

The initial broad-search 600-second run completed nine of ten launches. Its three tether transfers used 0.00118, 0.00290, and 0.00354 m/s added delta-v (mean 0.00254 m/s). No delivery/disposal completed by that cutoff: waiting for quality trades throughput for near-passive releases. Tests exercise rejection of high catch speed, unbound trajectories, and above-limit release corrections, including launch-time enforcement. The browser confirmed the grouped controls, moved readouts, and a planned 0.0012 m/s tether release without console errors.

Periodic branch restarts retained the same 600-second transfer results while reducing worst measured planning time from about 1.92 s to 1.26 s. Planning is still synchronous and can briefly pause rendering; moving this search off the rendering thread remains a performance follow-up.

## Basic mass-flow balance

The dispatch panel and final scoreboard show two cumulative flows:

- **Admitted:** source launches (including payloads still flying), with upmass, downmass, and their signed net.
- **Completed journeys:** Fleet deliveries versus surface disposals. Intermediate catches and across-tether moves do not count again.

Auto-play uses admitted mass to prevent additional oversupply immediately at release. Existing cargo remains free to move under the same reservations. Manual play can create an imbalance; turning auto-play on then permits only the under-supplied source until the totals catch up. From a balanced start with 12-ton source payloads, the difference never exceeds one payload. Reset clears the run ledger and both flows.

The research runner exposes the same source filter as `--feed-policy balanced` (now the CLI default), retaining `--feed-policy fallback` for historical comparison. The numerical integration, trajectory objective, commitment rules, and local timing search are otherwise unchanged in that comparison. See the sustainability study’s changelog for the historical comparison. Earlier measurements in this document predate the balanced-admissions rule.

Measured follow-up: [balanced feeding](sustainability/blog/CHANGELOG.md).
