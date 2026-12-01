# Rolling forecast and solved throws

Implemented November 30, 2026. This supersedes the angular-crossing and repeated trial-integration design in `scalar-transfer-refactor.md`.

## Time and state

The world forecast is a fixed-step ring buffer, with 0.05 simulation seconds between states. Its duration is the greater of the departure and destination barbell CM osculating orbital periods. Fleet Central contributes its prescribed circular period; surface infrastructure contributes no period. An unbound CM has no usable orbital horizon. The duration stays fixed until a selection change or physical event resets the forecast.

Ordinary ticks consume a saved state and append one newly simulated state at the far end. The renderer interpolates saved states. A release detaches mass, applies recoil, and rebuilds the full forecast. Capture and cross-tether shifts also invalidate it. Independent transfers can now overlap; see `playability-polish.md` for tether reservations and event handling.

Barbells retain the custom rigid-body gravity model with deterministic semi-implicit steps. Projectiles use universal-variable Kepler propagation, including elliptic, parabolic and hyperbolic trajectories, evaluated directly from their launch conditions and elapsed time. Solving orbital anomaly is not time integration.

## Firing solutions

The two unknowns are tangential correction and flight duration. A damped two-variable Newton solve drives the two Cartesian position errors to zero against the stored destination endpoint trajectory. The position tolerance is 0.001 simulation units. All destination catches, including incoming Fleet Central cargo, target the endpoint rather than the CM.

A successful neighboring solution seeds the next release time, in either temporal direction. A deterministic multi-start search handles cold starts and broken branches; among roots found on a cold start, prefer the smallest correction magnitude. A failed bounded numerical search is an unavailable window, not proof that no mathematical root exists. The correction limit remains 80 simulation velocity units, with source-specific prograde constraints.

Arrival must lie inside the available forecast and flight duration must not exceed its horizon. A future release gets only the remaining buffer. A projectile cannot make a complete revolution before arrival, and a trajectory passing through the planet before its destination is rejected. There is no longer an automatic 20-times-duration simulation or multi-orbit rescue.

Disposal solves a minimum retrograde correction for a surface-touching perigee, then explicitly computes the first surface encounter inside the same horizon. Perigee alone does not authorize a successful disposal.

The preview shows the whole conic (one revolution for a bound orbit), the flown arc, release/catch markers, throw strength, flight duration, and relative catch speed. Release commits that exact prediction. Playback evaluates the projectile from its launch epoch and resolves at the solved arrival time, validating positional agreement within 0.01 units. It never accepts an arbitrary angular crossing. Destination attachment conserves momentum, including source-origin cargo; source infrastructure remains prescribed and source transfers remain uncharged.

## Validation and diagnostics

- `npm test`: orbital invariants and time reversal, ring wraparound, longer-period selection, forward/backward continuation, horizon rejection, stale-preview rejection, false-catch rejection, endpoint catches independent of playback frame size, and existing mass/momentum/game rules.
- `npm run test:beanstalk-sweep`: 24 release phases each for surface launch, adjacent up/down, fleet in/out, and disposal; checks prediction/playback agreement and reports solve/rebuild timings. Also executes a full surface-to-Fleet delivery with infrastructure collision checks throughout each flight.
- `npm run build`: TypeScript and production bundle.

The sweep found 14/24 surface, 14/24 adjacent-up, 8/24 adjacent-down, 18/24 fleet-in, 11/24 fleet-out, and 24/24 disposal windows in the initial fixtures. These are fixture coverage numbers, not guaranteed success rates for a disturbed ladder. Largest accepted position miss was below 0.001. A complete upmass route delivered at approximately t=458 simulation seconds; waiting between releases does not extend any individual flight horizon.

Full rebuilds measured roughly 4–52 ms in local Node sweeps, with fleet horizons the slowest. Browser testing after the playability polish measured a fleet release at approximately 33 ms. Full rebuilds remain in place. The canvas `data-release-milliseconds` attribute records commit/rebuild latency without cluttering the game UI. No local server was started automatically, per AGENTS.md.
