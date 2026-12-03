#!/usr/bin/env python3
"""Aggregate raw research runs into reproducible Markdown; optional Matplotlib figure."""
import argparse
import json
import math
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('inputs', nargs='+', type=Path)
parser.add_argument('--out', required=True, type=Path)
parser.add_argument('--bin-orbits', type=float, default=5)
args = parser.parse_args()
if args.bin_orbits <= 0:
    parser.error('--bin-orbits must be positive')
runs = [(p, json.loads(p.read_text())) for p in args.inputs]
rms = lambda values: math.sqrt(sum(v*v for v in values)/len(values)) if values else None
fmt = lambda x: '—' if x is None else f'{x:.5g}'

def label(run):
    c = run['config']
    return f"{c['control']}, {c.get('feedPolicy', 'fallback')}, M/m={c['ratio']:.4g}, dt={c['dt']:g}, {run['finalTime']/run['outerPeriod']:.3g} orbits"

def bins(run):
    width = args.bin_orbits*run['outerPeriod']
    catches = [e for e in run['events'] if e['event'] == 'catch']
    result = []
    for i in range(math.ceil(run['finalTime']/width - 1e-10)):
        start, stop = i*width, min((i+1)*width, run['finalTime'])
        events = [e for e in catches if start < e['time'] <= stop+1e-8]
        release, capture = [e['releaseResidual'] for e in events], [e['catchResidual'] for e in events]
        result.append(dict(start=start/run['outerPeriod'], stop=stop/run['outerPeriod'], n=len(events),
            release=rms(release), catch=rms(capture), fom=rms([math.hypot(a,b) for a,b in zip(release,capture)]),
            delivered=sum(e.get('destination') == 'fleet-central' for e in events), disposed=sum(e.get('destination') == 'planet-disposal' for e in events)))
    return result

lines = ['# Ladder sustainability experiments', '',
    'Generated from the linked raw JSON files. These are deterministic, finite-horizon experiments under the game’s rigid-barbell mass-handling model; survival is not proof of indefinite sustainability.', '',
    '## Method', '',
    '- Initial geometry: the terminal-matched analytical ladder; no payloads initially. One reference outer-tether orbit is about 125.99 simulated seconds.',
    '- M/m is **total dry barbell mass / one 12-ton payload**, not the mass of one endpoint. Each of the two endpoints receives half the dry mass.',
    '- Research-only RK4 integrates the existing endpoint force and torque equations. Projectiles use the existing analytical Kepler propagator and intercept solver.',
    '- The dispatcher handles loaded cargo first and moves cargo across a tether immediately when available. `fallback` prefers alternating fresh feeds but permits whichever is feasible; `balanced` only admits the under-supplied direction when cumulative source admissions differ. Existing cargo is not blocked by feed balance.',
    '- Timing search considers the next local alignment, samples a bounded neighborhood, and refines continuous release times to minimize sqrt(release residual² + catch residual²). It does not schedule multi-orbit wobble cancellations. If the next nominal encounter does not fit the current forecast, it waits for the forecast to advance.',
    '- Every flight must arrive by its original forecast deadline (the larger departure/destination orbital period). Source and destination **whole tethers** are reserved until catch; unrelated flights may overlap. The runner checks reservation exclusivity, committed catch position/velocity, deadlines, and cargo mass balance.',
    '- No 0.01 m/s release cutoff or 5 m/s catch cutoff censors the research results. Unbound or through-planet projectile arcs remain invalid. Waiting periods have **no observation**, not zero error.',
    '- Terminal residuals subtract fixed nominal maneuvers: the surface launch/braking and Fleet departure/circularization. Raw physical velocities/relative catch speeds are retained in the event log. No corrective stationkeeping is applied to live tethers.',
    '- `frozen` is an externally held geometry control including cargo traffic; `unloaded` integrates the empty ladder without traffic; `live` includes the actual game’s detach, attach, and across-tether mass changes.', '',
    '## Figure of merit', '',
    '`J = sqrt(mean(release_residual² + catch_residual²))`, in m/s, over completed transfers in each time window. Release and catch RMS are also shown separately. Events are assigned by catch time. Every payload is 12 tons, so equal-transfer weighting is also equal-mass weighting. Route mix affects an aggregate: terminal delivery/disposal counts and per-route totals are provided.', '',
    '## Run summary', '',
    '| Run | End reason | Completed transfers | Fleet deliveries / disposals | Time since last catch (orbits) | Max radius drift | Wall seconds |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: |']
for path, run in runs:
    last = run['snapshots'][-1]
    inactivity = (run['finalTime']-(run['lastCompletionTime'] or 0))/run['outerPeriod']
    lines.append(f"| {label(run)} | {run['endReason']} | {last['completed']} | {last['deliveredTons']/12:g} / {last['disposedTons']/12:g} | {inactivity:.3f} | {max(s['maxRadiusDrift'] for s in run['snapshots']):.5g} | {run['elapsedWallSeconds']:.2f} |")
lines += ['', 'Radius drift is the maximum deviation of a tether’s geometric-midpoint radius from its initial reference, in game distance units. It is not the center-of-mass shift caused solely by loading one end. Endpoint velocity deviation includes orbital phase drift and should not be interpreted as catch speed.', '']

try:
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    fig, axes = plt.subplots(3, 1, figsize=(10, 10), sharex=True)
    for path, run in runs:
        if run['config']['control'] != 'live':
            continue
        rows = bins(run)
        axes[0].plot([r['stop'] for r in rows], [math.nan if r['fom'] is None else r['fom'] for r in rows], marker='o', markersize=3, label=label(run))
        axes[1].plot([r['stop'] for r in rows], [r['n']/(r['stop']-r['start']) for r in rows], marker='o', markersize=3)
        axes[2].plot([s['outerOrbits'] for s in run['snapshots']], [s['maxRadiusDrift'] for s in run['snapshots']])
    axes[0].set_ylabel('Transfer RMS J (m/s)')
    axes[0].legend(fontsize=7)
    axes[1].set_ylabel('Transfers per outer orbit')
    axes[2].set_ylabel('Max midpoint radius drift')
    axes[2].set_xlabel('Initial outer-tether orbital periods')
    for ax in axes:
        ax.grid(alpha=.25)
    fig.suptitle('Dumb local dispatch: transfer error, throughput, and structural drift')
    fig.tight_layout()
    image_path = args.out.with_suffix('.png')
    image_path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(image_path, dpi=160)
    plt.close(fig)
    lines += [f'![Evolution of transfer error, throughput, and radius drift]({image_path.name})', '']
except ImportError:
    pass

for path, run in runs:
    lines += [f'## {label(run)}', '', f'Raw data: [{path.name}]({__import__("os").path.relpath(path,args.out.parent)})', '',
        f"Source SHA-256: `{run['sourceSha256']}`. Searches: {run['attempts']}; searches with no plan: {run['emptySearches']}; reservation checks: {run['reservationsChecked']}.", '',
        '| Outer orbits | Transfers | Release RMS (m/s) | Catch RMS (m/s) | J (m/s) | Fleet / disposal completions |',
        '| --- | ---: | ---: | ---: | ---: | ---: |']
    for row in bins(run):
        lines.append(f"| {row['start']:g}–{row['stop']:.4g} | {row['n']} | {fmt(row['release'])} | {fmt(row['catch'])} | {fmt(row['fom'])} | {row['delivered']} / {row['disposed']} |")
    admitted = {kind: sum(12 for e in run['events'] if e['event']=='launch' and e['kind']==kind and e['route'].startswith('launch ')) for kind in ('upmass','downmass')}
    lines += ['', f"Source admissions: ↑ {admitted['upmass']} t / ↓ {admitted['downmass']} t; net ↑−↓ = {admitted['upmass']-admitted['downmass']:+g} t.", '']
    routes = {}
    for event in run['events']:
        if event['event'] == 'catch':
            routes.setdefault(event['route'], []).append(event)
    if routes:
        lines += ['', '| Route | Completions | Release RMS | Catch RMS |', '| --- | ---: | ---: | ---: |']
        for route, events in sorted(routes.items()):
            lines.append(f"| {route} | {len(events)} | {fmt(rms([e['releaseResidual'] for e in events]))} | {fmt(rms([e['catchResidual'] for e in events]))} |")
    lines += ['', f"Maximum catch position miss: {max((s['maxCatchMiss'] for s in run['snapshots']),default=0):.5g}. Maximum cargo mass-balance error: {max(abs(s['massBalanceError']) for s in run['snapshots']):.5g} tons.", '']
lines += ['## Limits on interpretation', '',
    '- Flat recent averages are evidence only for the sampled window and policy. Continued cargo throughput, absence of secular orbit drift, and longer runs are all necessary checks.',
    '- A run ending at the wall-clock budget is censored, not a successful full-duration run. A collision is a failure under this policy, not proof that no better control policy exists.',
    '- These are single deterministic starting phases and local optima, not an exhaustive policy search or a statistical ensemble. Long sequences may diverge when dt changes because decisions change.',
    '- Across-tether motion uses the game’s instantaneous redistribution and angular-momentum bookkeeping. Winch work, tether elasticity, strength limits, and actuator scheduling are not modeled. Sustainable operation here would be conditional on that model.',
    '- A larger mass ratio reduces the impulse disturbance but does not establish a universal stability threshold. The report does not fit an asymptote or extrapolate to infinite time.', '']
args.out.parent.mkdir(parents=True, exist_ok=True)
args.out.write_text('\n'.join(lines))
print(args.out)
