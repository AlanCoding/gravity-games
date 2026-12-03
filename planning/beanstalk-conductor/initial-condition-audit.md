# Ideal ladder calibration and disturbance audit

## Requirement

An undisturbed intermediate transfer should have zero release impulse **and** zero relative velocity at catch. Endpoint heights, angular rates, and phases must be solved together. A zero release impulse alone does not establish this. Nonzero readings should become evidence of operational disturbance only after geometry, integration, and solver errors have been separated.

The tools and fixtures in this change are an audit, not a new live-game configuration. `initialState.ts`, the live integrator, terminal physics/accounting, and the default auto-play policy remain unchanged. The planner has optional forecast/tolerance inputs so the same policy can be tested against a controlled reference.

## What the live initialization does

The current CM radii are 88, 165, 225; lengths are 20, 28, 36; phases are 0, pi/2, 0. These are constants, not outputs of a transfer matching calculation. `createCircularTidallyLockedBarbell` uses sqrt(mu/R^3), but `computeBarbellDerivative` uses gravity at both endpoints. Those are inconsistent for an extended barbell. Stage 1 starts with a 0.06135 acceleration residual even with no payloads.

A passive departure from stage 1's outer radius 98 has apogee 218.699; the receiving inner endpoint is at 151. Stage 2's passive apogee is 315.991, versus the next receiver at 207. Neither pair is an ideal apsis-to-apsis matched transfer. The old concept note explicitly accepted a nonzero ideal catch speed; this audit supersedes that assumption.

## Deriving a reference

For equal endpoint masses at radii a and b, with CM radius R=(a+b)/2, radial equilibrium requires:

    omega^2 = mu * (1/a^2 + 1/b^2) / (a+b)

The tether supplies the difference between each endpoint's gravity and its required centripetal acceleration. The endpoints are not independently free circular satellites. This is consistent with the existing constrained rigid-body force model.

For a transfer ellipse with periapsis p and apoapsis q:

    h^2 = 2*mu*p*q/(p+q)
    v_departure = h/p
    v_arrival = h/q
    flight_time = pi*sqrt(((p+q)/2)^3/mu)

Thus an outgoing endpoint must have omega_source*p = h/p, and the receiving endpoint must have omega_target*q = h/q. Arrival phase must also be opposite the release position after that flight time. The reverse-direction transfer uses the same ellipse at a different release window. Ordinary circular satellites need impulses at these apsides; tether endpoints can supply those velocities through the rigid constraint. See [NASA/JPL orbital mechanics, Hohmann transfers](https://spsweb.fltops.jpl.nasa.gov/portaldataops/mpg/MPG_Docs/MPG%20Book/Release/Chapter7-OrbitalMechanics.pdf).

`createIdealLadder` derives a family of intermediate-stage references. Its default keeps first CM radius 88 and chooses first length 8, then derives subsequent radii/lengths; those choices are calibration parameters, not unique physical constants. `sampleIdealLadder` evolves only this explicitly undisturbed reference analytically.

`createTerminalMatchedLadder` additionally solves the lower geometry against the surface radius 48 and the outgoing upper transfer against the existing Fleet radius 316.25. It phases the first upward chain, including a surface launch at t=0. The across-tether moves in that reference chain do not change the infrastructure; actual cargo handling must still use live dynamics.

| Stage | Inner radius | Outer radius | CM radius | Length |
| --- | ---: | ---: | ---: | ---: |
| 1 | 62.250165 | 68.419557 | 65.334861 | 6.169392 |
| 2 | 93.739406 | 105.328805 | 99.534105 | 11.589399 |
| 3 | 157.054489 | 182.862277 | 169.958383 | 25.807788 |

These are planet-centered radii; subtract 48 for surface altitudes. Fleet's phase is derived as well, not retained at pi/3.

## What the tests establish

Run `npm run test:beanstalk-calibration` for the JSON audit and `npm test` for regressions.

1. **Analytical control:** repeated windows in both directions on both intermediate links match position below 1e-8 and velocity below 1e-9. The reference deliberately suppresses cargo disturbance.
2. **Actual auto-play planner on ideal inputs:** with release windows aligned to the sampling origin and a tighter position tolerance (1e-10), all four directions find essentially zero added impulse and catch speed about 2.4e-6 to 4.1e-6 m/s. These legitimately display 0.00. This does not establish continuous autonomous operation from arbitrary phases.
3. **Root tolerance:** at the default 0.001 position tolerance, the ideal stage-2-to-stage-1 solution still reports 0.01045 m/s catch speed. Equal-velocity tangency makes the position root ill-conditioned: position convergence alone is a weak velocity guarantee.
4. **Integrator-only control:** for the default calibration's first exact passive arc, dt=0.05 gives a 0.79557 position miss and 0.02880 m/s relative velocity after 32.28 seconds. Halving dt gives 0.39820 and 0.01444; quartering gives 0.19920 and 0.00723. This is systematic integration error before any cargo event.
5. **Planner with live integration:** solving around that drift yields approximately 0.29–0.43 m/s catches on the calibrated routes, even though added release corrections are below 0.01 m/s. Minimizing release correction alone is not the required ideal objective.
6. **Off-grid window:** a reference passive window 0.013 s after the sampling origin cannot be represented by the 0.05 s launch grid. The current policy can skip that ideal tether opportunity and select a new source feed instead. Fractional/event-aligned releases are required to promise the same baseline from arbitrary start phases. A window outside the current forecast must be waited for; it is not permission to extend an individual flight beyond its deadline.
7. **Mass disturbance:** passive detachment preserves endpoint velocity instantaneously, then alters subsequent motion because the CM/mass distribution changes. The audit compares disturbed and undisturbed systems at the same dt, rather than comparing a disturbed integration directly to an exact orbit.

For symmetric preload followed by detaching one 12-ton payload, the outer-end velocity departure from the no-release control after 20 seconds is:

| Total dry barbell / payload mass | Velocity difference (m/s) |
| ---: | ---: |
| 10 | 0.81936 |
| 13.333 (current 160/12) | 0.62516 |
| 100 | 0.08727 |
| 1000 | 0.00878 |

This measures one disturbance response, not sustainable operation or an optimum mass ratio. The symmetric preload adds one payload at each end so the initial geometry remains balanced. A real sequence must include loading, across-tether motion, releases, catches, and timing constraints. The mass-ratio experiment uses the generic reference geometry, not the terminal-constrained variant above.

## Terminal presentation

Use separate quantities for **nominal infrastructure maneuver**, **excess correction relative to that nominal vector**, and **raw physical velocity/relative catch speed**. Do not silently overwrite physical velocities with zero.

For the terminal-constrained example, the nominal surface launch is 16.80218 m/s and its payload matches the bottom tether at 12.95586 m/s. The top tether passively launches at 9.11926 m/s and arrives at Fleet at 5.27295 m/s. Fleet circular speed is 6.15992 m/s, requiring nominal circularization of 0.88698 m/s. The downward terminal transfer needs the opposite nominal departure maneuver; surface arrival needs nominal braking/impact handling. These are legitimate terminal exceptions. Their *excess correction* can read zero while those nominal operations and raw velocities remain explicit.

No nominal terminal impulse has been added to live capture dynamics in this audit. Decide where the infrastructure applies it before changing displayed catch metrics or the momentum exchanged with a tether.

## Next implementation sequence

- Use the matched geometry/phase constructor for the initial live state once the desired terminal convention is integrated.
- Upgrade and convergence-test tether integration so no-load drift is well below the displayed/physical tolerance. Do not clamp tethers to ideal circles during gameplay.
- Find velocity-matched encounters, including fractional release times and appropriately strict root convergence. Optimize both release and capture residuals. A 5 m/s catch gate is not an ideal-transfer criterion.
- Keep raw and nominal-relative terminal accounting separate; use frozen initial nominal references so disturbances cannot redefine themselves away.
- Run full up/down schedules, vary total dry-mass/payload ratio, compare against no-event controls and smaller timesteps, and report drift/throughput over many cycles. Do not label a ratio sustainable based on a single successful transfer.
