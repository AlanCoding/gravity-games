#!/usr/bin/env python3
"""Compact interpretation of the fixed pre-kick audit and capped continuation."""
import json
import math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]/'planning/beanstalk-conductor/sustainability'
load=lambda name:json.loads((ROOT/'output'/name).read_text())
audit, capped, baseline=load('kick-audit.json'),load('kick-capped.json'),load('long-run.json')
start=audit['first']['time']; stop=capped['finalTime']; period=baseline['outerPeriod']
original=audit['original']
fmt=lambda n:'—' if n is None else f'{n:.6g}'
rows=[]
def row(label,c):
 if c is None:
  rows.append(f'| {label} | No root found | — | — | — | — |');return
 rows.append(f'| {label} | {c["waitSeconds"]:.4f} | {c["release"]:.6f} | {c["catch"]:.6f} | {c["flightSeconds"]:.4f} | {c["revolutions"]:.4f} |')
row('Recorded kick',original)
row('Other seeds at the same release time',audit['alternatives'][0]['bestAtExactTime'])
row('Cap 1 m/s at the same release time',audit['alternatives'][0]['cappedAtExactTime'])
for case in audit['alternatives']:
 row('Cap 1 m/s; '+('remaining original horizon' if case['pass']==0 else f'wait {case["pass"]} outer orbit(s), then search'),case['cappedBest'])
def metrics(events):
 ls=[e for e in events if e['event']=='launch'];cs=[e for e in events if e['event']=='catch']
 rms=lambda es,k: math.sqrt(sum(e[k]**2 for e in es)/len(es)) if es else None
 return dict(launches=len(ls),catches=len(cs),max_release=max((e['releaseResidual'] for e in ls),default=None),release_rms=rms(ls,'releaseResidual'),catch_rms=rms(cs,'catchResidual'),max_catch=max((e['catchResidual'] for e in cs),default=None),up=sum(e.get('destination')=='fleet-central' for e in cs),down=sum(e.get('destination')=='planet-disposal' for e in cs))
before=metrics([e for e in baseline['events'] if start<=e['time']<=stop+1e-8]);after=metrics(capped['events'])
comparison=[]
for key,label in [('launches','Launches'),('catches','Completed transfers'),('up','Fleet deliveries'),('down','Planet disposals'),('max_release','Maximum release correction (m/s)'),('release_rms','Release correction RMS (m/s)'),('catch_rms','Catch residual RMS (m/s)'),('max_catch','Maximum catch residual (m/s)')]:comparison.append(f'| {label} | {fmt(before[key])} | {fmt(after[key])} |')
end_base=min(baseline['snapshots'],key=lambda s:abs(s['time']-stop))
assert abs(end_base['time']-stop)<1e-6
axes=[]
for i,b in enumerate(capped['snapshots'][0]['semiMajorAxes']):
 axes.append(f'| {b["id"]} | {b["value"]:.6f} | {end_base["semiMajorAxes"][i]["value"]:.6f} | {capped["snapshots"][-1]["semiMajorAxes"][i]["value"]:.6f} |')
first_cheaper=next((c['cappedBest'] for c in audit['alternatives'] if c['cappedBest']),None)
answer=('A valid lower-kick alternative exists: the scan found a release correction of '
 f'**{first_cheaper["release"]:.6f} m/s**, catch residual **{first_cheaper["catch"]:.6f} m/s**, '
 f'after **{first_cheaper["waitSeconds"]:.4f} seconds** of waiting. The recorded {original["release"]:.3f} m/s kick was therefore not necessary under the modeled constraints.' if first_cheaper else 'This finite scan found no solution under the cap. That does not prove one is impossible.')
text=f'''# Historical audit: the uncapped orbit-1,200 transition

{answer}

## Exact starting conditions

The first release correction above 1 m/s occurred at orbit **{start/period:.6f}**, on **{audit['first']['route']}**. The checkpoint was produced by rerunning the original dispatcher and verifying all **{audit['verifiedEvents']} preceding events exactly**, not by approximately replaying launches. There were no flights outstanding at this checkpoint. Both the broad search and capped continuation use that same loaded state and the original 100:1 mass ratio / 0.1-second timestep.

## Was it an extra loop?

The recorded flight lasted **{original['flightSeconds']:.6f} seconds**, compared with a projectile orbital period of **{original['projectilePeriod']:.6f} seconds**. Its measured angular travel was **{original['revolutions']:.6f} revolutions**. The solver rejects arrival after a complete projectile revolution and rejects trajectories crossing the planet before catch. The recorded kick almost cancels tangential motion and produces a near-radial fall. Its osculating perigee is {original['apsides']['perigeeRadius']:.3f} game units, inside the planet, but the target catches it before surface impact. It is a valid high-correction intercept under the existing rules, not an extra full loop.

## Why the search missed it

The dispatcher only searches a narrow interval around its estimated alignment, with half-width `min(nominal flight time / 3, forecast horizon / 8)`. It returns the best candidate in that interval even when the result is expensive and lies at the interval boundary.

Reconstructing the short, event-free coast back to plan creation puts the original interval at **{audit['searchWindow']['relativeLow']:.6f} to {audit['searchWindow']['relativeHigh']:.6f} seconds relative to the recorded release**. The selected kick is at the upper edge. The cheap solution at +0.4816 s is just outside that artificial cutoff, while still arriving about **{audit['alternatives'][0]['horizon']-audit['alternatives'][0]['cappedBest']['waitSeconds']-audit['alternatives'][0]['cappedBest']['flightSeconds']:.3f} seconds before the original deadline**. The reverse/forward coast reconstruction's maximum CM position error was {audit['searchWindow']['roundTripPositionError']:.3g} game units.

This is a release-time search-window failure, rather than evidence that this payload needs a multi-m/s impulse. The finite same-time root probes did not find a cheap solution at precisely the old release instant; moving the release time slightly is enough. A cap is a useful guard against accepting this boundary fallback. Broadening the search when its best candidate is expensive and on the boundary would be a more targeted search improvement, but the continuation below tests the simpler cap-and-retry policy.

## Search and waiting comparison

| Case | Wait from checkpoint (s) | Release correction (m/s) | Catch residual (m/s) | Flight (s) | Angular revolutions |
| --- | ---: | ---: | ---: | ---: | ---: |
{chr(10).join(rows)}

The search samples release times across the available forecast and tries several flight-time seeds, rather than only the dispatcher's narrow estimated alignment window. The capped scan explicitly restricts the root solver to ±1 m/s for this inter-tether transfer. All accepted trajectories are bound, obey the original solver's surface/revolution checks, and arrive within the applicable one-orbit horizon. This is evidence of alternatives, not a proof of the global minimum.

For the first row of capped search, the original launch deadline is retained. For later rows, the ladder evolves with cargo held in place for one, two, or three outer orbits; a fresh one-orbit forecast is then created. Waiting before a launch does not grant a projectile multiple orbits of flight. These isolated waiting probes hold all cargo assignments fixed; the continuation below restores ordinary traffic and mass disturbances.

## Capped traffic continuation

The research dispatcher now supports an optional excess-release cap. This experiment sets it to **1 m/s**, checks it both during planning and again at actual release, and otherwise keeps the same loaded-cargo priority and feed-balancing rules. An infeasible pass is skipped; no payload is launched on a rejected solution. The nominal surface/Fleet impulse is subtracted before applying the cap. Catch velocity is measured but not capped.

Continued from orbit {start/period:.6f} through **{stop/period:.6f}**, ending with **{'requested horizon reached' if capped['endReason']=='time limit' else capped['endReason']}**. The uncapped column uses the same time interval of the original run.

| Metric | Original policy | 1 m/s cap |
| --- | ---: | ---: |
{chr(10).join(comparison)}

| Tether | Semi-major axis at checkpoint | Original at end | Capped at end |
| --- | ---: | ---: | ---: |
{chr(10).join(axes)}

These are instantaneous loaded-CM osculating semi-major axes in game units. Different cargo occupancy contributes to their differences. The capped continuation preserves source admissions, completed-journey totals, cargo masses, and feed preference from the checkpoint. All directional mass-balance, reservation, catch-miss, and horizon checks remain active. This short counterfactual does not establish that a cap alone is sustainable indefinitely or that every future pass can be salvaged.

## Reproduce

```bash
npx vite-node tools/beanstalk_kick_checkpoint.ts
npx vite-node tools/beanstalk_kick_audit.ts
npx vite-node tools/beanstalk_kick_capped.ts
python tools/beanstalk_kick_report.py
```

The first command requires the existing fixed long-run raw log and repeats its prefix. All checkpoint, scan, and continuation telemetry is written to the Git-ignored `output/` directory. The browser game's dispatcher is unchanged; this is a research-policy comparison.

This is a historical audit of the uncapped baseline. The [current study](../README.md) and its figures use the capped-from-initialization experiment.
'''
(ROOT/'output/kick-audit-detail.md').write_text(text)
print(ROOT/'output/kick-audit-detail.md')
