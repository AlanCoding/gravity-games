#!/usr/bin/env python3
"""One fixed long-run report. Requires Matplotlib; raw telemetry stays gitignored."""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / 'planning/beanstalk-conductor/sustainability'
INPUT = REPORT / 'output/current-run.json'
LIMIT = 1000


def thin(points, limit=LIMIT):
    """Keep endpoints and time-ordered min/max in equal-count buckets, <= limit.

    Preserve short excursions instead of taking every Nth sample and possibly
    hiding a failure spike. This is rendering only; statistics use all data.
    """
    if limit < 4:
        raise ValueError('limit must be at least four')
    if len(points) <= limit:
        return points
    result = [points[0]]
    interior = points[1:-1]
    buckets = (limit-2)//2
    for i in range(buckets):
        lo, hi = i*len(interior)//buckets, (i+1)*len(interior)//buckets
        indices = range(lo, hi)
        extrema = {min(indices, key=lambda j: interior[j][1]), max(indices, key=lambda j: interior[j][1])}
        result.extend(interior[j] for j in sorted(extrema))
    return result + [points[-1]]


def validate_publication_run(run):
    """Prevent old uncapped data or a stitched continuation from becoming current figures."""
    c=run['config']
    assert c['ratio']==100 and c['dt']==.1 and c['control']=='live' and c['feedPolicy']=='balanced' and c.get('releaseCap')==1 and c['orbits']==2000, 'Use the capped, fixed long-run preset.'
    assert run['snapshots'][0]['time']==0, 'Publication figures require the cap from initialization.'
    assert all(e['releaseResidual']<=1+1e-9 for e in run['events'] if e['event']=='launch'), 'Release cap violated.'


def release_baselines(launches):
    """Recover fixed terminal references from the existing raw/residual ledger.

    Each launch must satisfy residual = abs(raw - nominal). Use all events to
    disambiguate the two signs; never round the surface reference to 16.80.
    """
    result={}
    for kind in ('upmass','downmass'):
        events=[e for e in launches if e['sourceOrigin'] and e['kind']==kind]
        if not events:
            continue
        first=events[0]
        candidates=[first['rawRelease']-first['releaseResidual'],first['rawRelease']+first['releaseResidual']]
        error=lambda nominal:max(abs(abs(e['rawRelease']-nominal)-e['releaseResidual']) for e in events)
        chosen=min(candidates,key=error)
        assert error(chosen)<1e-10, 'Terminal nominal reference is not constant.'
        result[kind]=chosen
    return result


def signed_release(event, baselines):
    value=event['rawRelease']-(baselines[event['kind']] if event['sourceOrigin'] else 0)
    assert abs(abs(value)-event['releaseResidual'])<1e-10
    return value


def main():
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    run = json.loads(INPUT.read_text())
    validate_publication_run(run)
    c = run['config']
    snapshots, events = run['snapshots'], run['events']
    launches = [e for e in events if e['event'] == 'launch']
    catches = [e for e in events if e['event'] == 'catch']
    baselines=release_baselines(launches)
    period = run['outerPeriod']
    last = snapshots[-1]
    end_label = 'requested horizon reached' if run['endReason'] == 'time limit' and last['outerOrbits'] >= c['orbits']-1e-6 else run['endReason']
    reference = json.loads((REPORT/'output/unloaded-reference.json').read_text())
    assert reference['config']['ratio'] == c['ratio'] and reference['config']['dt'] == c['dt'] and reference['config']['control'] == 'unloaded'
    reference_drift = max(abs(s['semiMajorAxes'][i]['value']/b['value']-1)*100 for i,b in enumerate(reference['snapshots'][0]['semiMajorAxes']) for s in reference['snapshots'])
    reference_last = reference['snapshots'][-1]
    # Independently reconstruct both boundary flows. Disposal is a completion,
    # never a new admission or a second subtraction from admitted downmass.
    up = down = delivered = disposed = 0
    for e in events:
        if e['event'] == 'launch' and e['sourceOrigin']:
            if e['kind'] == 'upmass': up += e['massTons']
            else: down += e['massTons']
            assert abs(up-down) <= 12
        if e['event'] == 'catch':
            if e.get('destination') == 'fleet-central': delivered += e['massTons']
            if e.get('destination') == 'planet-disposal': disposed += e['massTons']
    assert (up,down,delivered,disposed) == (last['admittedUpTons'],last['admittedDownTons'],last['deliveredTons'],last['disposedTons'])
    assert all(abs(s[k]) < 1e-7 for s in snapshots for k in ('massBalanceError','upmassBalanceError','downmassBalanceError'))
    system_mass = 3 * c['ratio'] * 12
    payoff = {}
    for name, destinations in [('both', ('fleet-central', 'planet-disposal')), ('up', ('fleet-central',)), ('down', ('planet-disposal',))]:
        moved = 0
        for event in catches:
            if event.get('destination') in destinations:
                moved += event['massTons']
                if moved >= system_mass:
                    payoff[name] = event['time']
                    break
    assert len(payoff) == 3, 'Current report expects all three payoff thresholds to be reached.'
    # Similarity transform only: no new Earth-scale trajectory integration.
    earth_length_scale = 6_371_000 / 48
    earth_time_scale = math.sqrt(earth_length_scale**3 * 12_000 / 3.986004418e14)
    earth_speed_scale = earth_length_scale / earth_time_scale
    inner_period = 30.1893676373939
    geometry = [
        (1, 6.169391877672062, 65.33486117411121, inner_period),
        (2, 11.589398679800013, 99.53410537884493, 56.66800109861037),
        (3, 25.807787816506163, 169.9583833456219, period),
    ]
    endpoints = [(radius-length/2, radius+length/2) for _,length,radius,_ in geometry]
    gaps = [(48, endpoints[0][0]), (endpoints[0][1], endpoints[1][0]), (endpoints[1][1], endpoints[2][0]), (endpoints[2][1], 316.25)]
    nominal_flights = [math.pi * math.sqrt(((a+b)/2)**3 / 12000) for a,b in gaps]
    service = [nominal_flights[i]+nominal_flights[i+1] for i in range(3)]
    capacity_days = system_mass/12 * max(service) * earth_time_scale/86400
    capacity_rows = [f'| Stage {i+1} | {seconds:.3f} | {seconds*earth_time_scale/3600:.3f} |' for i,seconds in enumerate(service)]
    cycle_rows = [f'| Stage {stage} | {length/101:.5f} | {100*length/(101*radius):.4f}% | {length/101*earth_length_scale/1000:.2f} |' for stage,length,radius,_ in geometry]
    earth_geometry_rows = [f'| Stage {stage} | {length*earth_length_scale/1000:,.0f} | {(radius-48)*earth_length_scale/1000:,.0f} | {orbital_period*earth_time_scale/3600:.3f} |' for stage, length, radius, orbital_period in geometry]
    earth_payoff_rows = [f'| {label} | {payoff[key]/period:,.2f} | {payoff[key]/inner_period:,.0f} | {payoff[key]*earth_time_scale/86400:,.1f} |' for key, label in [('both', 'Both directions combined'), ('up', 'Upward deliveries only'), ('down', 'Downward disposals only')]]
    plt.rcParams.update({'font.size': 16, 'axes.titlesize': 20, 'axes.labelsize': 18, 'xtick.labelsize': 16, 'ytick.labelsize': 16})
    cycle = json.loads((REPORT/'output/libration-cycle.json').read_text())
    actual_cycle=next(example for example in cycle['examples'] if example['epsilon']==.01)
    actual_cycle_peak=math.degrees(max(actual_cycle['maxBefore'],actual_cycle['maxAfter']))
    comparison_rows=[dict(row) for row in cycle['rows']]
    comparison_rows.append(dict(limitDegrees=actual_cycle_peak,payloadTons=12,payloadToEndpointRatio=.02,dryBarbellToPayload=100,payoffJourneys=300,optimisticEarthDays=capacity_days,actualPayload=True))
    comparison_rows.sort(key=lambda row:row['limitDegrees'])
    angular_rows=[]
    for row in comparison_rows:
        label=f"{row['limitDegrees']:.3f}° (12-ton case)" if row.get('actualPayload') else f"{row['limitDegrees']:g}°"
        values=f"| {label} | {row['payloadTons']:.3f} | {100*row['payloadToEndpointRatio']:.2f}% | {row['dryBarbellToPayload']:.2f}:1 | {row['payoffJourneys']} | {row['optimisticEarthDays']:.2f} |"
        angular_rows.append(values)
    cycle_check=max(row['convergenceDegrees'] for row in cycle['rows'])
    figures_axes = [plt.subplots(figsize=(12, 6.5)) for _ in range(3)]
    axes = [ax for _, ax in figures_axes]
    plotted = []
    def line(ax, points, label, **kwargs):
        points = thin(points, LIMIT//8)  # Eight series share the figures’ 1,000-point budget.
        assert len(points) <= LIMIT//8
        plotted.append((label,len(points)))
        ax.plot([p[0] for p in points], [p[1] for p in points], label=label, linewidth=1, **kwargs)
    for kind,color in [('upmass','#146b9e'),('downmass','#bd681c')]:
        line(axes[0],[(e['time']/period,abs(signed_release(e,baselines))) for e in launches if e['kind']==kind],'Release error (' + ('up' if kind=='upmass' else 'down') + ')',color=color,linestyle='none',marker='.',markersize=4)
    line(axes[0], [(e['time']/period,e['catchResidual']) for e in catches], 'Catch error', color='#5a7a32',linestyle='none',marker='.',markersize=4,alpha=.7)
    axes[0].set_ylabel('Error magnitude (m/s)')
    axes[0].set_title('Transfer errors · 0 = ideal')
    axes[0].axhline(0,color='#193448',linewidth=1.5)
    axes[0].axhline(1,color='#657984',linewidth=1,linestyle='--')
    axes[0].text(30,1.06,'Release cap',fontsize=15,color='#657984')
    for i, body in enumerate(snapshots[0]['semiMajorAxes']):
        line(axes[1], [(s['outerOrbits'], 100*(s['semiMajorAxes'][i]['value']/body['value']-1) if s['semiMajorAxes'][i]['value'] is not None else math.nan) for s in snapshots], body['id'])
    axes[1].set_ylabel('Orbital-size change (%)')
    axes[1].set_title('Tether orbital size')
    line(axes[2], [(s['outerOrbits'],s['netAdmittedTons']) for s in snapshots], 'Admitted ↑ − ↓', color='#146b9e', drawstyle='steps-post')
    line(axes[2], [(s['outerOrbits'],s['deliveredTons']-s['disposedTons']) for s in snapshots], 'Completed ↑ − ↓', color='#bd681c', drawstyle='steps-post')
    axes[2].set_ylabel('Net mass (tons)')
    axes[2].set_xlabel('Outer-tether orbits')
    axes[2].set_title('Upward minus downward cargo')
    for ax in axes:
        ax.grid(alpha=.22)
        ax.legend(loc='upper left', fontsize=16)
    assert sum(n for _,n in plotted) <= LIMIT
    for (fig, ax), name in zip(figures_axes, ['corrections', 'orbits', 'flow']):
        ax.set_xlabel('Outer-tether orbits')
        fig.suptitle('Balanced ladder · 2,000 orbits', fontsize=22)
        fig.subplots_adjust(left=.12, right=.98, bottom=.15, top=.82)
        fig.savefig(REPORT/f'long-run-{name}.png', dpi=150, bbox_inches='tight', pad_inches=.2)
        plt.close(fig)
    rms = lambda es,k: math.sqrt(sum(e[k]**2 for e in es)/len(es)) if es else None
    fmt = lambda v: '—' if v is None else f'{v:.5g}'
    early=[e for e in catches if e['time']/period<=min(200,last['outerOrbits'])]
    late=[e for e in catches if e['time']/period>max(0,last['outerOrbits']-200)]
    max_release=max((e['releaseResidual'] for e in launches),default=0)
    max_catch=max((e['catchResidual'] for e in catches),default=0)
    axes_rows=[]
    for i,b in enumerate(snapshots[0]['semiMajorAxes']):
        values=[s['semiMajorAxes'][i]['value'] for s in snapshots if s['semiMajorAxes'][i]['value'] is not None]
        final=last['semiMajorAxes'][i]['value']
        axes_rows.append(f'| {b["id"]} | {b["value"]:.4f} | {final:.4f} | {100*(final/b["value"]-1):+.3f}% | {min(values):.4f}–{max(values):.4f} |')
    tilt_final=math.degrees(last['maxTiltRad'])
    tilt_max=max(math.degrees(s['maxTiltRad']) for s in snapshots)
    tilt_late=max(math.degrees(s['maxTiltRad']) for s in snapshots if s['outerOrbits']>=last['outerOrbits']-200)
    duration=last['outerOrbits']
    max_final_shift=max(abs(last['semiMajorAxes'][i]['value']/b['value']-1)*100 for i,b in enumerate(snapshots[0]['semiMajorAxes']))
    costs_rose=bool(early and late and rms(late,'releaseResidual')>rms(early,'releaseResidual') and rms(late,'catchResidual')>rms(early,'catchResidual'))
    interpretation=('Late-window release and catch RMS corrections were both higher than in the initial window. ' if costs_rose else '')+f'Final orbital offsets reached {max_final_shift:.2f}%. Cargo transport continued over the measured horizon; whether those offsets level off remains unresolved.'
    text=f'''# Can an Orbital Railway Save Itself from Derailment?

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
| Requested duration | 2,000 initial outer-tether periods ({period:.4f} s each) |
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

The dry ladder is **{system_mass:,.0f} tons**: three 1,200-ton barbells, each with two 600-ton endpoints. This excludes cargo, terminals, energy equipment, and separately engineered cable mass.

**Mass payoff = completed end-to-end cargo mass / dry ladder mass.** Count each journey once. These are measured first threshold crossings, including startup and waits:

| Cargo credited toward one system mass (3,600 tons; 300 payloads) | Initial outer orbits | Simulation hours |
| --- | ---: | ---: |
| Upward deliveries only | {payoff['up']/period:.2f} | {payoff['up']/3600:.2f} |
| Downward disposals only | {payoff['down']/period:.2f} | {payoff['down']/3600:.2f} |
| Both directions, each completed journey once | {payoff['both']/period:.2f} | {payoff['both']/3600:.2f} |

In **{run["finalTime"]/3600:.2f} hours**, the ladder completed {delivered:,.0f} tons upward and {disposed:,.0f} downward: **{delivered/system_mass:.3f} system masses upward**, **{(delivered+disposed)/system_mass:.3f} combined**. Average rates were {delivered/(run["finalTime"]/3600):.2f} and {(delivered+disposed)/(run["finalTime"]/3600):.2f} tons/hour respectively. This is throughput, not energy or economic payback; upward-only accounting avoids crediting disposal as useful service.

## Earth-scaled geometry and mass payoff

For a spherical Earth analogue, use a mean radius of **6,371 km** and gravitational parameter **3.986004418 × 10¹⁴ m³/s²** ([NASA Earth fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html), [NASA gravitational parameter](https://ntrs.nasa.gov/api/citations/20150001264/downloads/9-10-25%2020150001264.pdf)). Keeping the same dimensionless geometry gives a length multiplier λ = {earth_length_scale:,.5f} and a time multiplier `τ = sqrt(λ³ μ_model / μ_Earth)` = **{earth_time_scale:.5f}**. The following are similarity-scaled results from the existing run, not a new Earth simulation.

| Tether | End-to-end length (km) | Center altitude above Earth (km) | Initial period (hours) |
| --- | ---: | ---: | ---: |
{chr(10).join(earth_geometry_rows)}

Fleet's orbital altitude becomes **{(316.25-48)*earth_length_scale/1000:,.0f} km**. The velocity multiplier is **{earth_speed_scale:.2f}**, making the ideal surface launch **{baselines['upmass']*earth_speed_scale/1000:.3f} km/s**. Critically, the simulated **1 m/s excess-release cap scales to {earth_speed_scale:.0f} m/s**. A literal 1 m/s Earth cap would define a stricter experiment and would not inherit these payoff times. A corresponding integration step would be {c['dt']*earth_time_scale:.2f} s.

**A single payload is 12 tons**, each barbell is 1,200 tons, and the whole dry ladder is 3,600 tons. Thus mass payoff = 1 means **300 completed payload journeys**. The 100:1 ratio describes one barbell versus one payload; the whole system versus one payload is 300:1. Intermediate transfers do not multiply the credited cargo mass.

| Cargo credited toward mass payoff = 1 | Initial outer-tether orbits | Initial inner-tether orbits | Earth-scaled elapsed days |
| --- | ---: | ---: | ---: |
{chr(10).join(earth_payoff_rows)}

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
{chr(10).join(cycle_rows)}

This instantaneous model represents net momentum exchange, not literal instantaneous travel. The dry tether retains its old spin at a new radius. For small `d = mL/(M+m)`, a short-tether approximation gives `Δa/a ≈ −4d/r` and eccentricity excitation of order `3d/r`: local estimates, not cumulative drift predictions.

**An isolated payload swapping ends does not change the pair’s moment of inertia or spin.** Its orbital disturbance can still drive later wobble. Unequal/multiple loads can change inertia; tangential handoff error adds a direct spin kick, approximately `|Δω| ≈ 2(m/M)|Δv_t|/L` for a light payload.

[![The same cargo ellipse reaches an ideal receiving endpoint, but a disturbed receiving tether can be elsewhere at arrival](figures/disturbed-encounter.svg)](figures/disturbed-encounter.png)

*Exaggerated hypothetical miss, not a recorded failure. Wrong position causes a miss; wrong velocity can cause impact. Reservations prevent new mass handling during committed flights. Later transfers use the disturbed state.*

Opposite mass flows can cancel an instantaneous inverse pair, but events at different phases need not cancel. Their oscillator responses may reinforce or oppose one another. This motivates waiting for favorable phases; tonnage balance alone cannot explain the observed migration.

[![Equal angular-rate kicks reinforce after a full oscillator cycle and cancel after half a cycle](figures/phase-timing.svg)](figures/phase-timing.png)

*Illustrative oscillator: equal kicks reinforce after a full cycle and cancel after half a cycle. Cargo handling changes more than angular rate; phase-aware dispatch remains future work.*

## An optimistic payoff bound for nominal transfers

For a lower bound, fix the ideal geometry, 12-ton payloads, nominal transfer arcs, initially empty tethers, and whole-tether reservations. Ignore alignment waits and disturbances, and let cargo shifts take zero time. The four flight legs last **{", ".join(f"{t:.3f}" for t in nominal_flights)} model seconds**.

[![Stage 3 is reserved for 3.18 plus 8.33 Earth-scaled hours per journey; 300 journeys require at least about 144 days](figures/payoff-bound.svg)](figures/payoff-bound.png)

*Upward journey shown; downward journeys use the same two legs in reverse. Instantaneous cargo shifts and no alignment waits make this optimistic. The bound counts occupied time; it does not follow from wobble amplitude.*

A tether is occupied for the sum of its two adjacent leg durations per completed journey. Its reserved intervals cannot overlap:

| Reserved resource | Required time per completed journey (model s) | Earth-scaled hours |
| --- | ---: | ---: |
{chr(10).join(capacity_rows)}

Stage 3 is the bottleneck: **`T ≥ N × {max(service):.6f} s`** for N completed journeys. At N = 300, the bound is **{capacity_days:.2f} Earth days**, versus **{payoff["both"]*earth_time_scale/86400:.2f} measured**. Attaining it is not demonstrated: windows, startup, queues, and disturbances add constraints.

Sustained balanced traffic devotes half its completed journeys to upward cargo. Its upward-only payoff timescale therefore has a **{2*capacity_days:.2f}-day** capacity bound, versus **{payoff["up"]*earth_time_scale/86400:.2f} measured**. This is a steady-throughput bound, not an exact finite startup threshold because cargo remains in transit.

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

**The measured result: the 12-ton-payload simulation moved one dry system mass in {payoff['both']*earth_time_scale/86400:.1f} Earth-scaled days counting both directions, or {payoff['up']*earth_time_scale/86400:.1f} days counting upward deliveries alone.** Here mass payoff means the time to complete 3,600 tons of end-to-end cargo transport.

| Actual simulation: 12-ton payloads | Whole completed journeys | Mass payoff (Earth days) |
| --- | ---: | ---: |
| Both directions combined | 300 | **{payoff['both']*earth_time_scale/86400:.2f}** |
| Upward deliveries only | 300 upward | **{payoff['up']*earth_time_scale/86400:.2f}** |
| Downward disposals only | 300 downward | **{payoff['down']*earth_time_scale/86400:.2f}** |

The run automatically releases when its policy finds an acceptable transfer, including its alignment waits, reservations, and release cap. It is not a separate “release at every pass” experiment. Compare those measured times directly with the optimistic angular-budget estimates below:

| Allowed peak tilt | Payload (tons) | Payload / one dry endpoint | Dry barbell / payload | Whole journeys for payoff | Mass payoff (Earth days) |
| --- | ---: | ---: | ---: | ---: | ---: |
{chr(10).join(angular_rows)}

**At the same 12-ton payload, the isolated-cycle peak is {actual_cycle_peak:.3f}° and the nominal-capacity mass payoff is {capacity_days:.2f} days; the measured combined payoff is {payoff['both']*earth_time_scale/86400:.2f} days—{payoff['both']*earth_time_scale/86400/capacity_days:.2f} times longer.** The added row evaluates the actual payload, rather than rounding it to the nearby 0.25° or 0.5° limits. Its angle is an isolated-cycle result, **not** the full run's sampled {tilt_max:.2f}° maximum.

Each endpoint is 600 tons. Total dry system mass remains 3,600 tons, so payoff needs **`ceil(3,600/m)` complete journeys**. Multiplying that count by the original ideal stage-3 service time, **11.51 Earth-scaled hours**, gives the last column. Both directions count. Sustained balanced upward-only traffic has half that total throughput; its payoff timescale is approximately twice as long, subject to startup inventory.

[![Conditional payoff envelope for angular limits from one quarter of a degree to ten degrees](figures/angular-payoff.svg)](figures/angular-payoff.png)

**This is a conditional design envelope, not a proved minimum sustainable payoff.** It adds a physically derived payload constraint to the earlier capacity calculation, but retains nominal flight durations rather than recalibrating a complete loaded ladder for each mass ratio. The synthetic replacement has no demonstrated incoming trajectory. Initial circular equilibrium is prepared separately for each test, and no stationkeeping reset is allowed after release. Repeated cycles inherit residual motion; favorable or unfavorable phase correlations can change the allowable ratio. Even an isolated cycle may exceed its tested peak later than our one-orbit observation window.

The numerical check uses event-located half-revolution catches and RK4 steps of 1/1,600 of the empty-reference period, repeated at 1/3,200. The largest threshold change is **{cycle_check:.2g}°**. An unloaded case stays radial to about 10⁻¹¹ rad, and a small-payload, short-tether check agrees with the analytical response within **{abs(cycle['checks']['shortLimitRelativeError'])*100:.3f}%**. This validates the isolated calculation, not long-term dispatch stability. The 5° and 10° rows use nonlinear integration; they should not be justified by the small-angle formula alone.

Reproduce with `npx vite-node tools/beanstalk_libration_cycle.ts`, then `python tools/beanstalk_libration_figures.py`. Raw cycle telemetry stays in ignored `output/libration-cycle.json`. This is a short theoretical diagnostic, not a rerun of the long sustainability experiment.

## Findings

The capped simulation reached **{duration:,.0f} orbits**, completing **{len(catches):,} transfers**, including **{delivered/12:g} deliveries and {disposed/12:g} disposals**. End condition: **{end_label}**. At the cutoff, {last['inFlight']} payload(s) remained in flight and {last['queuedTons']:g} tons on tethers.

Every accepted release respected the cap; the largest excess correction was **{max_release:.4f} m/s**. Catch velocity was not capped; its largest residual was **{max_catch:.4f} m/s**. Low accepted release velocities alone do not establish sustainability, since the policy may wait or reduce throughput.

| Completed-transfer metric | First {min(200,duration):g} orbits | Last {min(200,duration):g} orbits |
| --- | ---: | ---: |
| Transfers completed | {len(early)} | {len(late)} |
| Release correction RMS (m/s) | {fmt(rms(early,'releaseResidual'))} | {fmt(rms(late,'releaseResidual'))} |
| Catch residual RMS (m/s) | {fmt(rms(early,'catchResidual'))} | {fmt(rms(late,'catchResidual'))} |

{interpretation}

![Release and catch error magnitudes; zero is ideal for every route](long-run-corrections.png)

**Every series is zero for an ideal transfer.** Blue/orange show the size of the release correction for upward/downward cargo; green shows catch error. All values are nonnegative magnitudes: correction direction is omitted. The dashed 1 m/s cap applies only to releases. Terminal reference maneuvers are already subtracted—Civic Prime’s {baselines['upmass']:.8f} m/s launch is **zero error**, not a spike. The signed/raw values remain in the source data. These axes use the original model’s m/s; Earth-scaled errors are {earth_speed_scale:.2f} times larger.

Orbital evolution is measured by the loaded center of mass's instantaneous point-mass equivalent, `a = 1 / (2/r − v²/μ)`. Extended tethers are not Keplerian particles; changing loads and rotation can change this diagnostic. Semi-major axes in the table use model distance units. Values are sampled once per outer orbit, so faster wobble is not resolved.

![Changes in the three tether semi-major axes under capped dispatch](long-run-orbits.png)

| Tether | Initial a | Final a | Final change | Sampled range |
| --- | ---: | ---: | ---: | ---: |
{chr(10).join(axes_rows)}

### Tidal alignment and angular swing

At the final sample, **every tether is within {tilt_final:.2f}° of the radial direction**. The largest recorded departure across any tether during the full run is **{tilt_max:.2f}°**; over the final 200 orbits it is **{tilt_late:.2f}°**. These are sampled absolute angular departures, not peak-to-peak amplitudes.

The diagnostic is `max_i |wrap(θ_i − atan2(y_i,x_i))|`: the largest radial misalignment among all three tethers. Sampling once per outer orbit establishes near-radial alignment at saved times, **not uninterrupted locking or true peak-to-peak swing**.

Source admissions totaled **↑ {up:g} t / ↓ {down:g} t**; completed journeys totaled **↑ {delivered:g} t / ↓ {disposed:g} t**. Admissions remained within one payload of balance. Each direction independently satisfied `admitted = completed + queued + in-flight`. A planet disposal counts once on impact, never as another source admission. Equal tonnage does not imply balanced energy or angular momentum.

![Cumulative admission and completed-journey imbalance under capped dispatch](long-run-flow.png)

The three data plots share **{sum(n for _,n in plotted)} points** (limit 1,000), preserving bucket extrema and endpoints. Statistics use all events. Empty intervals do not mean zero-error transfers; aggregate RMS also depends on route mix.

## Numerical and physical limits

An unloaded reference at the same timestep ran for {reference_last['outerOrbits']:,.0f} orbits. Its largest sampled semi-major-axis change was {reference_drift:.6g}%, but endpoint velocity deviation including accumulated phase error reached {reference_last['maxEndpointVelocityDrift']:.4f} m/s. Small orbital-size error does not prove converged encounter timing. A full-duration timestep convergence study remains necessary before attributing every late feature to physical dynamics.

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

Source SHA-256: `{run['sourceSha256']}`. Node: `{run['nodeVersion']}`. Compute time: {run['elapsedWallSeconds']/60:.2f} minutes. The one-hour wall guard is a computational limit, not a physical failure criterion; a run stopped by it must be reported as partial.
'''
    # The controller comparison has independent Python telemetry and renderer.
    # Regenerating the historical article must not discard that newer section.
    document = REPORT / 'README.md'
    if document.exists():
        existing = document.read_text()
        begin, end = '<!-- wobble-policy:start -->', '<!-- wobble-policy:end -->'
        if (begin in existing) != (end in existing):
            raise ValueError('Incomplete wobble-policy section; refusing to overwrite it')
        if begin in existing:
            text += '\n\n' + existing[existing.index(begin):existing.index(end) + len(end)] + '\n'
    document.write_text(text)
    # Superseded generated figure; its numerical source remains untouched.
    (REPORT/'long-run-release.png').unlink(missing_ok=True)
    print(REPORT/'README.md')

if __name__ == '__main__':
    main()
