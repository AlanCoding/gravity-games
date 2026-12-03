# Research changelog

The [current study](../README.md) contains the present configuration, figures, and findings. This log records how that configuration was selected.

## Release/replacement angular-budget theory

Added a controlled outer-end release and co-moving replacement after half an actual revolution. Analytical small-disturbance equations and finite-length numerical checks connect payload ratio to peak radial tilt, including the following orbit. The article distinguishes this isolated-cycle constraint and nominal-capacity payoff envelope from a demonstrated sustainable schedule. Three SVG/PNG figures show the cycle, residual motion, and angular-budget/payoff relation. Raw diagnostic telemetry remains ignored.

## Publication figures, scaling, and theory

Added mass-payoff accounting, Earth similarity scaling, and conditional nominal-flight capacity bounds to the current study. Algebraic checks distinguish a zero-impulse mass-handling disturbance from a direct velocity-mismatch spin kick. Four conceptual figures now accompany the article, each in SVG and PNG. Their captions distinguish illustrations from measured telemetry and untested payload limits. No additional long simulation was run for these additions.

Raw runs, checkpoints, historical output, and numeric exports stay Git-ignored. The public study retains its narrative, compact figures, and reproduction scripts.

## Publication presentation and tidal alignment

Release velocities are now signed corrections relative to each route's exact ideal velocity, including the 16.80217996 m/s Civic Prime reference. The duplicate raw-release figure was removed, leaving three figures. Velocity events use markers to avoid implying an alternating trajectory pattern between mixed routes.

Existing angular diagnostics bound every tether's final radial departure by 1.53° and the largest recorded departure by 5.17°. The article distinguishes that observed alignment from a continuous tidal-locking proof, which the once-per-orbit samples cannot provide. No new simulation or raw-data change was needed.

## 2026-12-01 — Capped dispatch becomes the primary experiment

The current study applies a 1 m/s excess-release cap from the initial state and uses a fresh 2,000-orbit run. The cap is checked during planning and at release; expensive passes are deferred. The figures use that same capped dataset. Earlier exploratory documents have been consolidated into this log; detailed local records remain in the Git-ignored `output/` directory.

## Timing-window diagnosis

An uncapped 100:1 run first produced a large kick at orbit 1,237.926. An exact rerun matched all 5,787 preceding events. The chosen release was at the upper boundary of a narrow heuristic search window. A valid transfer just 0.482 seconds later, still within the original deadline, reduced release correction from 7.306 to 0.00443 m/s and catch mismatch from 14.149 to 0.485 m/s.

The costly trajectory was a near-radial fall, not an extra revolution. A 1 m/s capped continuation through orbit 1,300 completed the same 13 deliveries and 13 disposals as the uncapped interval. Maximum release correction fell from 10.037 to 0.378 m/s, with substantially less orbital drift. This short continuation motivated the fresh capped long run; it was not evidence of indefinite stability.

## Balanced feeding and the uncapped baseline

Balancing cumulative source admissions reduced drift in exploratory runs. The selected configuration was 100:1 total dry tether mass to payload mass, balanced feeding, and RK4 steps of 0.1 seconds. Short runs at 0.2 and 0.1 seconds agreed closely at this mass ratio.

The subsequent uncapped 2,000-orbit run completed 3,367 transfers, including 421 deliveries and 420 disposals. Large corrections and substantial orbital drift appeared after roughly orbit 1,200. Those figures describe the superseded dispatcher and are not the current results.

## Initial calibration and controls

The research runner uses terminal-matched initial geometry, analytical projectile propagation, fractional release times, and research-only RK4 tether integration. A held-geometry control verified numerical-zero ideal transfer residuals. Independent directional mass ledgers confirmed that a planet disposal completes a downmass journey once, without changing source admissions.

## Historical reproduction

The general `research:beanstalk` runner remains available for the old uncapped experiments. `beanstalk_kick_checkpoint.ts`, `beanstalk_kick_audit.ts`, and `beanstalk_kick_capped.ts` reproduce the timing-window investigation using the historical `output/long-run.json`. `beanstalk_kick_report.py` writes its detailed audit to ignored local output, rather than creating another publication document.
