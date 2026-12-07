# Can an Orbital Railway Save Itself from Derailment?

*Wobble, balanced traffic, and mass payoff in a tidally locked tether ladder.*

## Study

Can an orbital ladder keep transferring cargo cheaply as loading disturbs it? We test three calibrated tethers, balanced cargo feeds, and a **1 m/s release-error cap**. Useful operation requires throughput as well as small errors.

### How can cargo change orbits without a throw or a collision?

An orbiting object continually falls around its planet. Releasing cargo from an ordinary spacecraft initially leaves it on the same orbit.

A **barbell** joins two masses with a rigid tether. Its center circles the planet while the tether points radially. Both ends orbit in the same time, so the outer end moves faster. Tether forces hold each end on a path it would not follow freely.

The lower tether's **outer end moves faster than circular-orbit speed at its altitude**. Released cargo therefore coasts outward along an ellipse and slows down. The higher tether is sized and timed so its **inner end meets the cargo at exactly the same velocity**.

[![Two moments of an ideal transfer: release at the lower tether's outer end and catch at the higher tether's inner end, with circular tether-center orbits and an elliptical cargo path](figures/ideal-handoff.svg)](figures/ideal-handoff.png)

*Two moments of one flight: circles trace tether centers; cargo follows the upper half of the gold ellipse. Acceleration in the insets is due to the tether; gravity still acts in free flight. Inset arrows use local inward/outward directions. This enlarged two-stage example is analytically matched, not the study geometry. Click any SVG for its PNG.*

**Zero relative velocity means no push at release and no impact at catch—not stationary cargo.** Position, timing, speed, and direction must match. Cargo handling still exchanges energy with the tether; zero mismatch does not imply energy-free transport.

[![Tangential velocity mismatch: release adds a push; capture measures the incoming cargo velocity relative to the receiving tether tip](figures/nonideal-delta-v.svg)](figures/nonideal-delta-v.png)

*Two illustrative encounters, not one calculated flight. At release, the solver adds a signed tangential velocity correction; its magnitude is the release Δv. At capture, Δv is the magnitude of the incoming cargo velocity minus the tip velocity immediately before attachment. The example shows only tangential mismatch; the calculation includes radial mismatch too. Attachment shares momentum and changes the tether's motion. These are tether-to-tether examples; the terminal maneuvers use the ideal-baseline subtraction described below.*

### Why the perfect geometry does not stay perfect

Passive release changes the remaining mass distribution and gravitational balance. Endpoint velocities remain continuous, but later motion can depart from the circular reference and drive angular wobble.

[![Before and after an outer-end release: the circular reference and an exaggerated noncircular path for the remaining tether](figures/release-disturbance.svg)](figures/release-disturbance.png)

*Orange shows exaggerated noncircularity, not a computed path. The circle is the ideal reference; a loaded tether may already deviate before release. Catching and moving cargo also disturb the geometry.*

[![At opposition on the lower orbit, the barbell center has traveled 180 degrees but the barbell remains under-rotated; a close-up shows the remaining rotation to radial alignment](figures/opposition-lag.svg)](figures/opposition-lag.png)

*Counterclockwise motion. The contracting orbit carries the center around faster, while the tether's orientation lags. At opposition its outer end still points above-left; it reaches horizontal later. The orbit and tilt are exaggerated illustrations, not measured values.*

### Experiment setup

| Parameter | Fixed value |
| --- | --- |
| Dry barbell / payload mass | 100:1; 1,200 tons per barbell, 12 tons per payload |
| Integration | RK4, 0.1 s steps, fractional event times |
| Requested duration | 2,000 initial outer-tether periods (125.9924 s each) |
| Dispatch | Existing cargo first; balance cumulative source admissions |
| Release limit | 1 m/s beyond the nominal transfer maneuver |
| Arrival deadline | One forecast horizon: larger departure/destination orbital period |

Tethers use rigid-barbell gravity and torque; projectiles follow analytical Kepler orbits. A local search minimizes release and catch errors. Tethers touching a flight stay reserved until catch; unrelated flights may overlap. Above-cap releases wait. There is no stationkeeping or deliberate multi-orbit wobble scheduling.

## Scale and construction

The game-scale planet has **radius 48 distance units**, **μ = 12,000 distance-unit³/s²**, and Fleet radius **316.25**. Labels of m/s imply metres: literally a 48 m planet with surface gravity 5.2083 m/s². These are toy dimensions. Payload gravity and the central body’s reaction are omitted.

| Tether | Initial inner radius | Initial CM radius | Initial outer radius | Length | Period (s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 62.2502 | 65.3349 | 68.4196 | 6.1694 | 30.1894 |
| 2 | 93.7394 | 99.5341 | 105.3288 | 11.5894 | 56.6680 |
| 3 | 157.0545 | 169.9584 | 182.8623 | 25.8078 | 125.9924 |

Radii are planet-centered, not altitudes. These center-of-mass (CM) radii differ from the orbital-size diagnostic below. Research geometry comes from `createTerminalMatchedLadder()`, not the browser game’s visual layout.

Chosen inputs are planet radius/gravity, Fleet radius, three stages, equal dry endpoint masses, and payload mass ratio. **Endpoint altitudes are solved.** Force balance requires `ω² = μ(1/r_inner² + 1/r_outer²)/(r_inner + r_outer)`. Each outer-end speed defines an ellipse whose apogee fixes the next inner radius; velocity matching and force balance fix the next length. The bottom geometry is solved to connect both terminals. Surface launch and Fleet circularization retain nominal maneuvers.

Initial phases align the first upward chain, assuming instantaneous cargo shifts. Loads and libration start at zero. Relative phases affect encounters; overall orientation is arbitrary. Terminal matching constrains the first stage’s radius and length. Different stage counts or mass asymmetry require recalibration. Payload ratio, dispatch policy, release cap, and timestep remain independent choices.

Scaling lengths by λ and times by τ requires μ to scale by λ³/τ², velocities and the release cap by λ/τ, and timestep by τ. Masses can share an independent multiplier if their ratios stay fixed. Strength, distributed cable mass, and energy accounting are outside this model.

## Mass throughput and payoff

The dry ladder is **3,600 tons**: three 1,200-ton barbells, each with two 600-ton endpoints. This excludes cargo, terminals, energy equipment, and separately engineered cable mass.

**Mass payoff = completed end-to-end cargo mass / dry ladder mass.** Count each journey once. These are measured first threshold crossings, including startup and waits:

| Cargo credited toward one system mass (3,600 tons; 300 payloads) | Initial outer orbits | Simulation hours |
| --- | ---: | ---: |
| Upward deliveries only | 1440.98 | 50.43 |
| Downward disposals only | 1443.91 | 50.53 |
| Both directions, each completed journey once | 715.10 | 25.03 |

In **70.00 hours**, the ladder completed 4,980 tons upward and 4,968 downward: **1.383 system masses upward**, **2.763 combined**. Average rates were 71.15 and 142.12 tons/hour respectively. This is throughput, not energy or economic payback; upward-only accounting avoids crediting disposal as useful service.

## Earth-scaled geometry and mass payoff

For a spherical Earth analogue, use a mean radius of **6,371 km** and gravitational parameter **3.986004418 × 10¹⁴ m³/s²** ([NASA Earth fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html), [NASA gravitational parameter](https://ntrs.nasa.gov/api/citations/20150001264/downloads/9-10-25%2020150001264.pdf)). Keeping the same dimensionless geometry gives a length multiplier λ = 132,729.16667 and a time multiplier `τ = sqrt(λ³ μ_model / μ_Earth)` = **265.32079**. The following are similarity-scaled results from the existing run, not a new Earth simulation.

| Tether | End-to-end length (km) | Center altitude above Earth (km) | Initial period (hours) |
| --- | ---: | ---: | ---: |
| Stage 1 | 819 | 2,301 | 2.225 |
| Stage 2 | 1,538 | 6,840 | 4.176 |
| Stage 3 | 3,425 | 16,187 | 9.286 |

Fleet's orbital altitude becomes **35,605 km**. The velocity multiplier is **500.26**, making the ideal surface launch **8.405 km/s**. Critically, the simulated **1 m/s excess-release cap scales to 500 m/s**. A literal 1 m/s Earth cap would define a stricter experiment and would not inherit these payoff times. A corresponding integration step would be 26.53 s.

**A single payload is 12 tons**, each barbell is 1,200 tons, and the whole dry ladder is 3,600 tons. Thus mass payoff = 1 means **300 completed payload journeys**. The 100:1 ratio describes one barbell versus one payload; the whole system versus one payload is 300:1. Intermediate transfers do not multiply the credited cargo mass.

| Cargo credited toward mass payoff = 1 | Initial outer-tether orbits | Initial inner-tether orbits | Earth-scaled elapsed days |
| --- | ---: | ---: | ---: |
| Both directions combined | 715.10 | 2,984 | 276.7 |
| Upward deliveries only | 1,440.98 | 6,014 | 557.5 |
| Downward disposals only | 1,443.91 | 6,026 | 558.7 |

“Inner orbits” counts the innermost tether’s initial period. All period counts use fixed initial clocks. **715 outer periods = 2,984 inner periods ≈ 277 Earth days**; upward-only payoff takes about **558 days**, including waits.

Masses may stay at 12 tons per payload and 3,600 tons total under similarity scaling. This does not establish structural feasibility. The scaled model still omits cable mass, Earth rotation, atmosphere, oblateness, and material limits.

### Possible throughput–libration trade

Larger payloads reduce the journey count needed for payoff but increase disturbance per event. More frequent transfers can raise throughput. Timing may excite or damp wobble; excessive disturbance may instead force longer waits.

This run measures one operating point, not an optimum or a payoff–wobble curve. Better scheduling might improve both. We make no publication-priority claim; the related-literature section below identifies precedents and the narrower question this experiment explores.

## Why an ideal transfer can still excite wobble

Let θ be the tether's inertial angle, f its center-of-mass polar angle, and δ = θ − f its departure from radial. For a short rigid dumbbell near a circular orbit, gravity-gradient torque gives

`δ̈ + 3(μ/r³)δ ≈ −f̈`.

For circular motion and fixed mass distribution, the small-angle libration frequency is approximately √3 times orbital frequency. Gravity-gradient torque restores orientation but does not damp it ([NASA reference](https://ntrs.nasa.gov/api/citations/19880004741/downloads/19880004741.pdf)). Our integrator uses exact endpoint forces; this short-tether equation illustrates the mechanism.

A perfect inner-end catch leaves spin unchanged but changes gravitational balance. Algebra checks give inward acceleration mismatches of **0.140%, 0.173%, and 0.225%** of required centripetal acceleration. Noncircular motion varies orbital rate and forces libration. For a prescribed weakly eccentric Kepler orbit, the approximation gives `δ ≈ e sin(nt)` plus free libration—not a fit to the measured angular excursions.

Consider an instantaneous **catch → move outward → release** cycle with zero handoff impulses. Start with an unloaded symmetric barbell of mass M, length L, radius r, and spin ω; transfer payload m. The code’s momentum-conserving map gives:

`r_after = r_before − mL/(M+m)`, `v_after = ω r_after`, `ω_after = ω_before`.

[![Cargo moves from the inner end to the outer end; the dry body shifts inward and its changed orbit can drive later wobble](figures/cargo-shift.svg)](figures/cargo-shift.png)

*Exaggerated displacement. Bottom is toward the planet. The isolated shift preserves spin; changed orbital motion can drive wobble later. Finite-time winch dynamics are not modeled.*

A downward cycle has the opposite displacement. With M = 1,200 tons and m = 12 tons, the displacement is L/101:

| Tether | Upward-cycle inward displacement (model units) | Fraction of initial CM radius | Earth-scaled displacement (km) |
| --- | ---: | ---: | ---: |
| Stage 1 | 0.06108 | 0.0935% | 8.11 |
| Stage 2 | 0.11475 | 0.1153% | 15.23 |
| Stage 3 | 0.25552 | 0.1503% | 33.92 |

This instantaneous model represents net momentum exchange, not literal instantaneous travel. The dry tether retains its old spin at a new radius. For small `d = mL/(M+m)`, a short-tether approximation gives `Δa/a ≈ −4d/r` and eccentricity excitation of order `3d/r`: local estimates, not cumulative drift predictions.

**An isolated payload swapping ends does not change the pair’s moment of inertia or spin.** Its orbital disturbance can still drive later wobble. Unequal/multiple loads can change inertia; tangential handoff error adds a direct spin kick, approximately `|Δω| ≈ 2(m/M)|Δv_t|/L` for a light payload.

[![The same cargo ellipse reaches an ideal receiving endpoint, but a disturbed receiving tether can be elsewhere at arrival](figures/disturbed-encounter.svg)](figures/disturbed-encounter.png)

*Exaggerated hypothetical miss, not a recorded failure. Wrong position causes a miss; wrong velocity can cause impact. Reservations prevent new mass handling during committed flights. Later transfers use the disturbed state.*

Opposite mass flows can cancel an instantaneous inverse pair, but events at different phases need not cancel. Their oscillator responses may reinforce or oppose one another. This motivates waiting for favorable phases; tonnage balance alone cannot explain the observed migration.

[![Equal angular-rate kicks reinforce after a full oscillator cycle and cancel after half a cycle](figures/phase-timing.svg)](figures/phase-timing.png)

*Illustrative oscillator: equal kicks reinforce after a full cycle and cancel after half a cycle. Cargo handling changes more than angular rate; phase-aware dispatch remains future work.*

## An optimistic payoff bound for nominal transfers

For a lower bound, fix the ideal geometry, 12-ton payloads, nominal transfer arcs, initially empty tethers, and whole-tether reservations. Ignore alignment waits and disturbances, and let cargo shifts take zero time. The four flight legs last **11.738, 20.938, 43.094, 113.061 model seconds**.

[![Stage 3 is reserved for 3.18 plus 8.33 Earth-scaled hours per journey; 300 journeys require at least about 144 days](figures/payoff-bound.svg)](figures/payoff-bound.png)

*Upward journey shown; downward journeys use the same two legs in reverse. Instantaneous cargo shifts and no alignment waits make this optimistic. The bound counts occupied time; it does not follow from wobble amplitude.*

A tether is occupied for the sum of its two adjacent leg durations per completed journey. Its reserved intervals cannot overlap:

| Reserved resource | Required time per completed journey (model s) | Earth-scaled hours |
| --- | ---: | ---: |
| Stage 1 | 32.675 | 2.408 |
| Stage 2 | 64.032 | 4.719 |
| Stage 3 | 156.155 | 11.509 |

Stage 3 is the bottleneck: **`T ≥ N × 156.154862 s`** for N completed journeys. At N = 300, the bound is **143.86 Earth days**, versus **276.68 measured**. Attaining it is not demonstrated: windows, startup, queues, and disturbances add constraints.

Sustained balanced traffic devotes half its completed journeys to upward cargo. Its upward-only payoff timescale therefore has a **287.72-day** capacity bound, versus **557.52 measured**. This is a steady-throughput bound, not an exact finite startup threshold because cargo remains in transit.

**These bounds apply to nominal flights, not every solution of the capped optimizer.** Nonzero impulses change flight duration. Different payload sizes, geometry, propulsion, or reservation rules change the problem; no universal optimum is established.

Writing ε = m/M, payoff requires `N = 3/ε` journeys. Thus `T_pay ≥ 3B/ε`, where B is the top tether’s service time, while individual disturbances scale as `εL/r`. Larger payloads improve the nominal capacity bound but strengthen each disturbance. Phase cancellation prevents interpreting this as an unavoidable bound on accumulated wobble.

Run `npx vite-node tools/beanstalk_theory.ts` to check the momentum identities and nominal capacity calculations without another trajectory simulation.

## From an angular limit to a payload limit

The preceding 144-day bound fixes a 12-ton payload and counts occupied flight time. It does not constrain payload mass. To connect mass ratio to angular motion, consider a separate, controlled **release → half revolution → replacement** experiment.

Keep each stage's endpoint radii and dry mass M = 1,200 tons. Begin in exact radial, circular equilibrium with payload m on the outer end. Release it passively. After the remaining CM advances **180° around the planet**, replace m at that same endpoint, exactly co-moving. Then follow the restored tether for one reference orbit, with no further cargo operations. This synthetic catch is supplied by assumption; an incoming transfer is not solved.

[![Release, replacement, and later swing: restoring the payload mass does not reset the tether's angle](figures/replacement-cycle.svg)](figures/replacement-cycle.png)

*Local radial frames from the 120-ton test case. Actual angles are labeled; drawn angles are magnified sixfold. Restoring the masses does not restore the original position, velocity, tilt, or angular rate.*

### The forcing can be derived

Write ε = m/M, ℓ = L/r, where r is the dry barbell's geometric midpoint radius. Initially the endpoint masses are M/2 and M/2+m, at `r₋ = r−L/2` and `r₊ = r+L/2`. The circular equilibrium is recalculated for that loaded state:

`ω_loaded² = μ [(M/2)/r₋² + (M/2+m)/r₊²] / [(M/2)r₋ + (M/2+m)r₊]`.

After release, the dry barbell retains this angular rate, which is too low for its own circular equilibrium at r. In the short-tether approximation, the resulting eccentricity scale is

**`e ≈ (3/2) [ε/(1+ε)] ℓ`**.

Let n be the circular orbital rate of the dry reference, s = nt, and δ the tether angle relative to radial. Linearizing orbital motion and gravity-gradient torque gives, before replacement,

`δ/e = −sin(s) + sin(√3 s)/√3`.

The initial tilt and relative angular rate are both zero. The orbit first contracts; its angular motion accelerates, and the tether lags. The largest pre-catch tilt is **1.17644 e**, reached before the half-revolution point. At replacement, to first order,

**`δ_catch ≈ −0.430608 e`**, **`δ̇_catch ≈ 1.66613 e n`**.

Thus the angle at catch seriously understates the remaining disturbance. The co-moving catch preserves tether spin, rather than supplying a corrective torque.

After replacement, the first-order orbital eccentricity is approximately **2e**: restoring masses did not restore the original circular state. With u measured from replacement in units of 1/n, the angular response is

`δ/e = 2 sin(u) − 0.430608 cos(√3 u) − 0.192759 sin(√3 u)`.

Its largest magnitude over the following reference orbit is **2.37522 e**. For the linear approximation with no further events, the all-time amplitude envelope is at most **2.47178 e**. These formulas assume small ℓ and small disturbance; the finite-length checks below use the full endpoint-force equations instead.

[![Signed radial tilt for 12-ton and 120-ton payload cycles, showing continued growth after replacement](figures/replacement-response.svg)](figures/replacement-response.png)

*Stage 3, one isolated cycle. At the existing 12-ton payload size, peak tilt is 0.153° before replacement and 0.300° during the following orbit. The original 2,000-orbit run's larger swings include repeated events and different timing.*

### Angular budget → mass ratio → payoff

Define the angular budget as the **largest absolute radial tilt from release through one reference orbit after replacement**, across all three stage geometries. For small disturbances, the derived response implies

`δ_peak ≈ 3.56282 [ε/(1+ε)] ℓ`.

Hence a trial budget θ in radians gives `ε ≲ θ/(3.56282 ℓ−θ)` when the denominator is positive. This is an asymptotic estimate, not a sharp nonlinear limit. We instead root-find the full isolated-cycle response on its increasing branch, checking all three stages. **Stage 3 limits every row below.**

**The measured result: the 12-ton-payload simulation moved one dry system mass in 276.7 Earth-scaled days counting both directions, or 557.5 days counting upward deliveries alone.** Here mass payoff means the time to complete 3,600 tons of end-to-end cargo transport.

| Actual simulation: 12-ton payloads | Whole completed journeys | Mass payoff (Earth days) |
| --- | ---: | ---: |
| Both directions combined | 300 | **276.68** |
| Upward deliveries only | 300 upward | **557.52** |
| Downward disposals only | 300 downward | **558.65** |

The run automatically releases when its policy finds an acceptable transfer, including its alignment waits, reservations, and release cap. It is not a separate “release at every pass” experiment. Compare those measured times directly with the optimistic angular-budget estimates below:

| Allowed peak tilt | Payload (tons) | Payload / one dry endpoint | Dry barbell / payload | Whole journeys for payoff | Mass payoff (Earth days) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0.25° | 9.997 | 1.67% | 120.03:1 | 361 | 173.11 |
| 0.300° (12-ton case) | 12.000 | 2.00% | 100.00:1 | 300 | 143.86 |
| 0.5° | 20.093 | 3.35% | 59.72:1 | 180 | 86.31 |
| 1° | 40.581 | 6.76% | 29.57:1 | 89 | 42.68 |
| 2° | 82.746 | 13.79% | 14.50:1 | 44 | 21.10 |
| 5° | 218.883 | 36.48% | 5.48:1 | 17 | 8.15 |
| 10° | 478.108 | 79.68% | 2.51:1 | 8 | 3.84 |

**At the same 12-ton payload, the isolated-cycle peak is 0.300° and the nominal-capacity mass payoff is 143.86 days; the measured combined payoff is 276.68 days—1.92 times longer.** The added row evaluates the actual payload, rather than rounding it to the nearby 0.25° or 0.5° limits. Its angle is an isolated-cycle result, **not** the full run's sampled 5.17° maximum.

Each endpoint is 600 tons. Total dry system mass remains 3,600 tons, so payoff needs **`ceil(3,600/m)` complete journeys**. Multiplying that count by the original ideal stage-3 service time, **11.51 Earth-scaled hours**, gives the last column. Both directions count. Sustained balanced upward-only traffic has half that total throughput; its payoff timescale is approximately twice as long, subject to startup inventory.

[![Conditional payoff envelope for angular limits from one quarter of a degree to ten degrees](figures/angular-payoff.svg)](figures/angular-payoff.png)

**This is a conditional design envelope, not a proved minimum sustainable payoff.** It adds a physically derived payload constraint to the earlier capacity calculation, but retains nominal flight durations rather than recalibrating a complete loaded ladder for each mass ratio. The synthetic replacement has no demonstrated incoming trajectory. Initial circular equilibrium is prepared separately for each test, and no stationkeeping reset is allowed after release. Repeated cycles inherit residual motion; favorable or unfavorable phase correlations can change the allowable ratio. Even an isolated cycle may exceed its tested peak later than our one-orbit observation window.

The numerical check uses event-located half-revolution catches and RK4 steps of 1/1,600 of the empty-reference period, repeated at 1/3,200. The largest threshold change is **5.2e-06°**. An unloaded case stays radial to about 10⁻¹¹ rad, and a small-payload, short-tether check agrees with the analytical response within **0.006%**. This validates the isolated calculation, not long-term dispatch stability. The 5° and 10° rows use nonlinear integration; they should not be justified by the small-angle formula alone.

Reproduce with `npx vite-node tools/beanstalk_libration_cycle.ts`, then `python tools/beanstalk_libration_figures.py`. Raw cycle telemetry stays in ignored `output/libration-cycle.json`. This is a short theoretical diagnostic, not a rerun of the long sustainability experiment.

## Findings

The capped simulation reached **2,000 orbits**, completing **3,319 transfers**, including **415 deliveries and 414 disposals**. End condition: **requested horizon reached**. At the cutoff, 1 payload(s) remained in flight and 12 tons on tethers.

Every accepted release respected the cap; the largest excess correction was **0.9579 m/s**. Catch velocity was not capped; its largest residual was **3.4587 m/s**. Low accepted release velocities alone do not establish sustainability, since the policy may wait or reduce throughput.

| Completed-transfer metric | First 200 orbits | Last 200 orbits |
| --- | ---: | ---: |
| Transfers completed | 341 | 328 |
| Release correction RMS (m/s) | 0.037044 | 0.08933 |
| Catch residual RMS (m/s) | 0.17598 | 0.35825 |

Late-window release and catch RMS corrections were both higher than in the initial window. Final orbital offsets reached 1.52%. Cargo transport continued over the measured horizon; whether those offsets level off remains unresolved.

![Release and catch error magnitudes; zero is ideal for every route](long-run-corrections.png)

**Every series is zero for an ideal transfer.** Blue/orange show the size of the release correction for upward/downward cargo; green shows catch error. All values are nonnegative magnitudes: correction direction is omitted. The dashed 1 m/s cap applies only to releases. Terminal reference maneuvers are already subtracted—Civic Prime’s 16.80217996 m/s launch is **zero error**, not a spike. The signed/raw values remain in the source data. These axes use the original model’s m/s; Earth-scaled errors are 500.26 times larger.

Orbital evolution is measured by the loaded center of mass's instantaneous point-mass equivalent, `a = 1 / (2/r − v²/μ)`. Extended tethers are not Keplerian particles; changing loads and rotation can change this diagnostic. Semi-major axes in the table use model distance units. Values are sampled once per outer orbit, so faster wobble is not resolved.

![Changes in the three tether semi-major axes under capped dispatch](long-run-orbits.png)

| Tether | Initial a | Final a | Final change | Sampled range |
| --- | ---: | ---: | ---: | ---: |
| stage-1 | 65.7764 | 64.7830 | -1.510% | 64.5122–65.7764 |
| stage-2 | 100.5624 | 99.0294 | -1.524% | 98.7864–100.7186 |
| stage-3 | 172.9787 | 175.4322 | +1.418% | 171.8738–176.6023 |

### Tidal alignment and angular swing

At the final sample, **every tether is within 1.53° of the radial direction**. The largest recorded departure across any tether during the full run is **5.17°**; over the final 200 orbits it is **4.65°**. These are sampled absolute angular departures, not peak-to-peak amplitudes.

The diagnostic is `max_i |wrap(θ_i − atan2(y_i,x_i))|`: the largest radial misalignment among all three tethers. Sampling once per outer orbit establishes near-radial alignment at saved times, **not uninterrupted locking or true peak-to-peak swing**.

Source admissions totaled **↑ 4992 t / ↓ 4980 t**; completed journeys totaled **↑ 4980 t / ↓ 4968 t**. Admissions remained within one payload of balance. Each direction independently satisfied `admitted = completed + queued + in-flight`. A planet disposal counts once on impact, never as another source admission. Equal tonnage does not imply balanced energy or angular momentum.

![Cumulative admission and completed-journey imbalance under capped dispatch](long-run-flow.png)

The three data plots share **966 points** (limit 1,000), preserving bucket extrema and endpoints. Statistics use all events. Empty intervals do not mean zero-error transfers; aggregate RMS also depends on route mix.

## Numerical and physical limits

An unloaded reference at the same timestep ran for 2,000 orbits. Its largest sampled semi-major-axis change was 0.000575481%, but endpoint velocity deviation including accumulated phase error reached 3.2782 m/s. Small orbital-size error does not prove converged encounter timing. A full-duration timestep convergence study remains necessary before attributing every late feature to physical dynamics.

This is one deterministic initial phase and dispatcher, not proof of indefinite stability. The model assumes instantaneous cross-tether mass redistribution and omits winch travel/work, elasticity, and strength limits. The research uses calibrated geometry and RK4 forecasts; it is separate from the browser game's integrator. The [research changelog](blog/CHANGELOG.md) records earlier experiments and why the release cap was adopted.

## Related literature and terminology

This is a **staged, gravity-gradient-stabilized momentum-exchange tether system with zero-relative-velocity handoffs**. Neither tether transport nor payload-induced disturbance is a new idea. The question here is how repeated operations change a passive ladder, and what that means for payload size, angular swing, and mass payoff.

### Names and search terms

These terms overlap; they are not interchangeable names for precisely the same design. The more evocative names are useful search terms too, but their original architectures matter:

- **Trans Cislunar Railroad**: Hop David's name for the tether transport concept closest to this study. His [2016 post](https://hopsblog-hop.blogspot.com/2016/08/tran-cislunar-railroad.html) is headed “Tran Cislunar Railroad”; he also uses “Trans Cislunar Railroad” when linking to it. This is the most directly relevant named precedent for our ladder.
- **Jacob's ladder / Jacob's ladders**: an established space-transport name, but not a specific synonym for this ladder. Paul Birch's [*Orbital Ring Systems and Jacob's Ladders—I* (1982)](https://nss.org/wp-content/uploads/Orbital-Rings.pdf) uses it for cables suspended from orbital-ring-supported stations down to Earth's surface. Technion also called a [Moon-anchored space-elevator project “Jacob's Ladder”](https://aerospace.technion.ac.il/he/projects/lunar-space-elevator-jacobs-ladder/). Neither is a chain of freely orbiting barbells.
- **Beanstalk**: a familiar imaginative name for a space elevator, used in technical writing as well as fiction—for example, [Bradley Edwards's NIAC report](https://nss.org/wp-content/uploads/2000-Space-Elevator-NIAC-phase1.pdf). It usually suggests a continuous surface-to-space cable; our separated stages are a different construction.
- **Heavenly funicular**: a historical name associated with Artsutanov's space-elevator concept, discussed by Birch in the [same 1982 paper](https://nss.org/wp-content/uploads/Orbital-Rings.pdf). Another useful search term for the broader family, rather than an exact description of our free-flying stages.
- **Space-Clock Elevator**: Kazanskii's name for a [staged rotating-tether network linked by elliptical transfers](https://arxiv.org/abs/2604.11221v2). A close architectural relative, but its spinning and synchronization scheme differs from our tidally locked reference.
- **Lunavator**: a lunar rotating tether that catches or delivers cargo, described in [Hoyt's Cislunar Tether Transport System report, Appendix B](https://www.niac.usra.edu/files/studies/final_report/7Hoyt.pdf). Relevant to a lunar terminal, rather than a name for the whole radial ladder.

More technical descriptions and related search terms:

- **Orbital tether ladder**, **staged tether transport**, **tether-to-tether transfer network**: descriptive names for the overall architecture.
- **Momentum-exchange tether (MET)**: the broad transport family.
- **Gravity-gradient-stabilized tether**, **tidally locked tether**, **radial tether**, **dumbbell/barbell satellite**: the closest descriptions of our reference dynamics.
- **Hanging tether**, **nonrotating tether**: “nonrotating” here means relative to the local orbital frame; the tether still turns once per orbit in inertial space.
- **Zero Relative Velocity Transfer Orbit (ZRVTO)**: Hop David's name for the matched free-flight connection, rather than the whole ladder.
- **Partial space elevator**, **orbital space elevator**: related free-flying tether architectures, often studied with moving climbers.
- **Skyhook**, **bolo**, **rotovator**, **rotating tether**: useful neighboring concepts, especially designs that spin relative to the local radial direction.
- **Motorised momentum-exchange tether (MMET)** and **momentum-exchange electrodynamic reboost (MXER)**: actively driven or replenished variants, not the passive model tested here.
- **Momentum capacitor**, **momentum bank**: explanatory analogies for storing and exchanging orbital momentum.

The blog explanations and technical sources below provide entry points into this vocabulary.

### Blog explanations

- **Hop David, [Orbital Tethers as Momentum Capacitors](https://hopsblog-hop.blogspot.com/2023/06/orbital-tethers-as-momentum-capacitors.html) (2023)**, and [Trans Cislunar Railroad](https://hopsblog-hop.blogspot.com/2016/08/tran-cislunar-railroad.html) (2016). The closest conceptual match: chains of tidally locked tethers joined by ZRVTOs. David explicitly warns that insufficient anchor mass lets payload handling disrupt the anchor's orbit. This is conceptual precedent, not a demonstration of long-term stability.
- **Matterbeam, [Space Tethers: Stringing up the Solar System](https://toughsf.blogspot.com/2020/07/tethers-all-way.html) (2020), ToughSF.** An illustrated introduction to tether transport and networks, including the role of return cargo in replenishing momentum. Many examples use spinning tethers, so their geometry differs from this ladder.
- **Kirk Sorensen, [A Tether Technology Anniversary](https://selenianboondocks.com/2010/02/a-tether-technology-anniversary/) (2010), Selenian Boondocks.** Explains the rendezvous challenge: the payload and tether tip can match position and velocity at an instant while having different accelerations. Useful context for why an ideal zero-speed catch is possible but mechanically demanding.

### Have papers addressed the non-ideal behavior?

**Yes.** Payload-loss asymmetry, cargo-induced libration, and changes in angular speed after capture/release have all received attention. The following are relevant starting points, with their differences from this experiment made explicit:

- **Cartmell and Downie (2021), [A numerical study of orbit correction for an asymmetrical motorised momentum exchange tether](https://strathprints.strath.ac.uk/78783/), AIAA ASCEND.** Models partial/full payload loss, angular displacement, translation, and correction of the resulting asymmetry. This directly addresses the mass-imbalance problem, but for a motorised tether with corrective thrust rather than our passive release/replacement cycle.
- **Shi, Zhu, and Zhu (2018), [Stable orbital transfer of partial space elevator by tether deployment and retrieval](https://doi.org/10.1016/j.actaastro.2018.09.013), Acta Astronautica.** Studies moving-cargo-induced libration and controls climber motion through tether deployment/retrieval. That is relevant to a real payload crossing a barbell; our instantaneous redistribution omits these finite-time climber dynamics.
- **Afonso and Cartmell (2025), [Application of Symmetrical Motorised Momentum Exchange Tethers for Two-Way Earth–Mars Transportation](https://doi.org/10.34133/space.0325), Space: Science & Technology.** Proposes balanced two-way operations and explicitly discusses restoring angular speed after capture/release. Detailed angular-speed control is outside its scope; it does not establish passive stability for this ladder.
- **Kazanskii (2026), [Space-Clock Elevator: Multi-Stage Orbital Transport via Rotating Tethers and Elliptical Nodes](https://arxiv.org/abs/2604.11221v2), arXiv preprint.** A close architectural relative using staged rotating tethers, elliptical transfers, and bidirectional mass exchange. Section 4.6 recognizes that endpoint loading can disturb a tether even without an impulse. Its nominal model assumes circular center-of-mass motion and leaves detailed exchange-induced elastic transients outside scope. It is not a validation of the orbital drift measured here.
- **NASA, [Tethers in Space Handbook, Third Edition](https://ntrs.nasa.gov/api/citations/19980018321/downloads/19980018321.pdf).** A foundational technical reference for gravity-gradient dynamics and libration. Section 5.4.5 treats orbit changes from release/capture, including dependence on mass ratio and libration; those mechanisms predate this study.

This is a focused reading list, not an exhaustive review. The distinctions above identify what each source supports, not a claim that the wider literature lacks an answer.

**A question for readers familiar with the literature:** Are there papers that follow repeated zero-relative-velocity handoffs between free-flying, tidally locked tethers, including the orbital and angular disturbances caused by changing payload mass, and quantify a payload-mass/allowable-tilt limit together with throughput or system-mass payoff? In particular, has anyone tested whether balanced traffic bounds those disturbances without resetting the tethers to ideal orbits? Please point us to those results. That is the comparison this experiment most needs.

## Reproduce this study

```bash
npm run research:beanstalk-long
npx vite-node tools/beanstalk_libration_cycle.ts
python tools/beanstalk_long_report.py
python tools/beanstalk_publication_diagrams.py
python tools/beanstalk_libration_figures.py
```

The first command now runs the accelerated Python experiment and unloaded reference, writing separate `output/python-run.json` and `output/python-unloaded-reference.json` files. These are new numerical realizations, not exact replays of this article’s data. The original TypeScript runner is preserved in Git history at `ea1d646`; the retained TypeScript modules also provide independent validation fixtures. See [Python runner instructions](../../../tools/beanstalk_python/README.md) for dependencies, tests, and measured performance.

The remaining commands run the isolated cycle checks and regenerate the article, plots, and SVG/PNG illustrations from the saved original `output/current-run.json` and `output/unloaded-reference.json`. Python plotting requires Matplotlib. Uncapped/restarted input is rejected. Raw telemetry stays in Git-ignored `output/`.

Source SHA-256: `59d64579ebc74253e7fa5390ca144c018a8d72a6afba6cfd225921c37e318ff8`. Node: `v22.13.0`. Compute time: 30.28 minutes. The one-hour wall guard is a computational limit, not a physical failure criterion; a run stopped by it must be reported as partial.


<!-- wobble-policy:start -->
## Wobble-aware controller experiment

**Result: less late-run wobble, at a cost.** In this 2,000-orbit realization, the gate reduces the largest sampled tilt from 6.98° to 5.06° while retaining 88.3% of completed end-to-end mass. Catch-error RMS rises by 3.84×. This is a useful wobble/throughput/correction tradeoff, not an improvement in every objective or proof of indefinite stability.

This is a new Python comparison, not a replacement of the original publication run above. Both policies use the same initial geometry, 12-ton cargo, 1,200-ton dry barbells, balanced source feeds, 0.1-second RK4 step, 1 m/s release-error cap, and one-orbit flight deadline. Across-tether shifts and reservations are unchanged.

The original controller minimizes **√(release error² + catch error²)** by varying release time. The experimental policy first gates both barbell events independently, then minimizes the same objective among admissible candidates. It measures radial tilt δ and relative angular rate δ̇, with **A = √(δ² + (δ̇/ν)²)** and fixed ν = √3 × initial stage angular frequency. An event is admissible if its post-event A is at most **0.2°**, or if it decreases A by more than 10⁻¹⁰ radians. Source recoil, receiver momentum, and mass redistribution use the actual physics maps. Terminal bodies have no wobble gate.

**The band is a local amplitude diagnostic, not a bound on future tilt.** Eccentric orbital motion and temporary cargo imbalance can drive subsequent wobble. Instantaneous cross-tether shifts are logged separately and are not gated. The new search samples 49 release times rather than the baseline’s 13 before refining up to three minima, to find feasible regions separated by the gate; this is a finite local search, not a proof that no admissible trajectory exists.

| Duration (outer orbits) | Policy | Completed handoffs | Up / down end-to-end tons | Largest sampled tilt | Release RMS | Catch RMS |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 100 | Δv-only | 171 | 252 / 252 | 1.261° | 0.0254 | 0.1668 |
| 100 | Wobble gate (0.2°) | 158 | 228 / 228 | 1.449° | 0.0909 | 0.6654 |
| 100 | Δv-only, dense search | 171 | 252 / 252 | 1.261° | 0.0254 | 0.1653 |
| 2000 | Δv-only | 3348 | 5028 / 5016 | 6.985° | 0.0732 | 0.2899 |
| 2000 | Wobble gate (0.2°) | 2957 | 4440 / 4428 | 5.064° | 0.1383 | 1.1136 |
| 2000 | Δv-only, dense search | 3366 | 5052 / 5040 | 6.619° | 0.1116 | 0.4311 |

| Policy | RMS of largest sampled tilt, orbits 1,500–2,000 |
| --- | ---: |
| Δv-only | 3.773° |
| Wobble gate (0.2°) | 1.049° |
| Δv-only, dense search | 3.393° |

At equal transported mass (8868 tons), the original controller had already reached 6.18° sampled tilt, versus 5.06° in the gated run. The benefit is therefore not explained solely by fewer completed journeys; timing and coast duration also differ.

RMS values are in model m/s, weighted equally over completed handoffs; terminal ideal velocities are subtracted. Different route mixes can change the aggregate. Tilt is sampled once per outer orbit, so reported maxima are lower bounds on continuous peaks. Plot compression keeps the largest sampled tilt in each block and limits each series to 1,000 points. Velocity plots use 20-orbit bins; empty bins are gaps.

| Policy | Combined mass payoff (outer orbits) | Earth-scaled payoff (days) | Wall seconds |
| --- | ---: | ---: | ---: |
| Δv-only | 709.97 | 274.7 | 127.7 |
| Wobble gate (0.2°) | 799.45 | 309.3 | 429.2 |
| Δv-only, dense search | 704.27 | 272.5 | 284.6 |

Payoff credits each completed end-to-end journey once, in either direction, against the 3,600-ton dry ladder. Earth times use the same similarity scaling described above; this is not a new Earth simulation.


### Where the wobble changes

For an unforced oscillator with constant frequency, A² would stay constant during the coast. This ladder does not satisfy that assumption: orbital motion, temporary mass imbalance, and cargo handling change the forcing. The table sums the exact jumps in ΣA² at logged events and attributes the remaining net change to evolution between events (including numerical evolution). A² is a diagnostic in degrees², not physical energy. Negative event sums mean local damping, not guaranteed future stability.

| Policy | Release jumps | Catch jumps | Cross-tether shifts | Between events | Final ΣA² |
| --- | ---: | ---: | ---: | ---: | ---: |
| Δv-only | 170.937 | -188.664 | -0.592 | 74.988 | 56.668 |
| Wobble gate (0.2°) | -45.408 | -81.534 | -0.815 | 131.108 | 3.351 |
| Δv-only, dense search | 163.480 | -145.242 | -0.798 | 10.634 | 28.074 |

### Short sensitivity checks (100 outer orbits)

These checks are diagnostic, not a parameter sweep used to select a winner. The effectively disabled gate (10⁹-degree band) retains the new search density without rejecting events.

| Policy / band | RK4 step | End-to-end tons | Largest sampled tilt | Release RMS | Catch RMS |
| --- | ---: | ---: | ---: | ---: | ---: |
| delta-v | 0.1 s | 504 | 1.261° | 0.0254 | 0.1668 |
| wobble / 0.2° | 0.1 s | 456 | 1.449° | 0.0909 | 0.6654 |
| wobble / 1e+09° | 0.1 s | 504 | 1.261° | 0.0254 | 0.1653 |
| delta-v | 0.05 s | 516 | 1.447° | 0.0323 | 0.1709 |
| wobble / 0.2° | 0.05 s | 456 | 1.181° | 0.1407 | 1.0111 |
| wobble / 0.3° | 0.1 s | 468 | 1.756° | 0.1105 | 0.8677 |

Halving the timestep reverses the 100-orbit tilt ranking. Both resolutions show lower throughput and larger corrections with the 0.2° gate. The denser ungated search closely matches the original 100-orbit result. These short checks do not establish timestep convergence of the long-run ranking or a precise peak-tilt limit.


The full-duration dense-search control uses the same 49-point search as the wobble policy with an effectively disabled (10⁹-degree) band. It rejects no candidates, isolating search density from the gate. All three runs are shown in the plots.

![Does the wobble gate reduce tilt?](figures/wobble-policy-tilt.svg)
![Completed cargo, counted once per journey](figures/wobble-policy-mass.svg)
![Release error relative to ideal](figures/wobble-policy-releaseResidual.svg)
![Catch error relative to ideal](figures/wobble-policy-catchResidual.svg)

### Reproduce this comparison

```sh
npm run research:beanstalk -- --orbits 2000 --policy delta-v --out /tmp/baseline-2000.json
npm run research:beanstalk -- --orbits 2000 --policy wobble --out /tmp/wobble-2000.json
python tools/beanstalk_wobble_report.py /tmp/baseline-2000.json /tmp/wobble-2000.json
```

The report renderer requires Matplotlib. Locally retained telemetry is in Git-ignored `output/wobble-control/`. These are deterministic matched runs, not a statistical ensemble or timestep-convergence proof.

- Δv-only source SHA-256: `5679c5ad8e7ded7194c2d1b7de063de8881561147532a90bec5fa2aabaf69fd7`; completed requested horizon; gate counters `{'candidates': 0, 'rejected': 0, 'launchRejections': 0}`.
- Wobble gate (0.2°) source SHA-256: `5679c5ad8e7ded7194c2d1b7de063de8881561147532a90bec5fa2aabaf69fd7`; completed requested horizon; gate counters `{'candidates': 501851, 'rejected': 162921, 'launchRejections': 0}`.
- Δv-only, dense search source SHA-256: `5679c5ad8e7ded7194c2d1b7de063de8881561147532a90bec5fa2aabaf69fd7`; completed requested horizon; gate counters `{'candidates': 438913, 'rejected': 0, 'launchRejections': 0}`.

Dense-search control:

```sh
npm run research:beanstalk -- --orbits 2000 --policy wobble --wobble-band-degrees 1000000000 --out /tmp/dense-2000.json
python tools/beanstalk_wobble_report.py /tmp/baseline-2000.json /tmp/wobble-2000.json --dense /tmp/dense-2000.json
```

<details><summary>Reproduce the short sensitivity checks and the complete report</summary>

```sh
npm run research:beanstalk -- --orbits 100 --policy delta-v --dt 0.1 --wobble-band-degrees 0.2 --out /tmp/baseline-100.json
npm run research:beanstalk -- --orbits 100 --policy wobble --dt 0.1 --wobble-band-degrees 0.2 --out /tmp/wobble-100.json
npm run research:beanstalk -- --orbits 100 --policy wobble --dt 0.1 --wobble-band-degrees 1e+09 --out /tmp/dense-100.json
npm run research:beanstalk -- --orbits 100 --policy delta-v --dt 0.05 --wobble-band-degrees 0.2 --out /tmp/baseline-fine-100.json
npm run research:beanstalk -- --orbits 100 --policy wobble --dt 0.05 --wobble-band-degrees 0.2 --out /tmp/wobble-fine-100.json
npm run research:beanstalk -- --orbits 100 --policy wobble --dt 0.1 --wobble-band-degrees 0.3 --out /tmp/wobble-band03-100.json
python tools/beanstalk_wobble_report.py /tmp/baseline-2000.json /tmp/wobble-2000.json --dense /tmp/dense-2000.json --checks /tmp/baseline-100.json /tmp/wobble-100.json /tmp/dense-100.json /tmp/baseline-fine-100.json /tmp/wobble-fine-100.json /tmp/wobble-band03-100.json
```

</details>
<!-- wobble-policy:end -->
