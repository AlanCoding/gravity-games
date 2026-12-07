# Python research runner

This is a standalone Python/Numba port of the orbital-ladder research simulation,
not the browser game. The equations, terminal-matched geometry, RK4 timestep,
Kepler propagator, transfer search, reservations, and release-error cap follow
`src/games/beanstalk-conductor/research/` and its physics dependencies.

The retired TypeScript CLI (`tools/beanstalk_research.ts`) has been removed.
The TypeScript research modules remain as independent test/reference code for
this port and as dependencies of the historical kick and libration audits.

## Run

From the repository root, with [uv](https://docs.astral.sh/uv/):

```sh
uv run --no-project --with-requirements tools/beanstalk_python/requirements.txt python tools/beanstalk_research.py --orbits 100 --out /tmp/beanstalk-python-100.json
```

`npm run research:beanstalk -- --orbits 100` invokes the same runner through uv.
`npm run research:beanstalk-long` runs 2,000 orbits and the unloaded control,
writing separately named Python outputs without overwriting the publication baseline.

Use `--orbits 2000` for the publication-length experiment. Defaults are the
publication's balanced feeds, ratio 100 (1,200-ton dry barbell / 12-ton payload),
`--dt 0.1`, and `--release-cap 1`. `--control frozen` and `--control unloaded`
provide the held-geometry and no-cargo controls; `--feed-policy fallback` disables
feed balancing. `--wall-seconds` limits execution after warm-up. A wall-clock stop
is a censored run, not completion of the requested orbit count.

The first invocation compiles numerical kernels. Compilation and warm-up are
reported separately from simulation wall time and CPU time. Numba caches compiled
code under ignored `__pycache__/` directories. Tested with Python 3.14; pinned
NumPy/Numba dependencies are in `requirements.txt`.

The output retains the TypeScript research event/snapshot schema, adding runtime
and implementation metadata. Raw output defaults to `/tmp`; publication output
folders are already ignored. **Do not replace the published baseline implicitly.**

## Experimental wobble gate

`--policy delta-v` (the default) preserves the original controller. Use
`--policy wobble --wobble-band-degrees 0.2` for the phase-sensitive experiment.
It gates the exact source-release and destination-capture state changes before
minimizing the existing combined release/catch residual. Outside the band, each
barbell's local amplitude proxy must decrease; inside, either direction is allowed
provided the post-event value remains inside. The gate is rechecked at launch.
The proxy combines radial tilt and radial-relative angular rate using a fixed
small-angle libration frequency. It is **not a guaranteed future peak tilt**.
Cross-tether shifts remain instantaneous and ungated in both policies.

The gate uses 49 coarse timing samples rather than 13, followed by the same local
refinement. Rejected regions can hide very narrow feasible windows; this is not
an exhaustive search or optimal controller. `wobbleGate` output counts candidate
checks/rejections (not unique physical opportunities). Launch/catch/shift events
record before/after amplitudes in radians, and snapshots record each stage's proxy.

Run `PYTHONPATH=tools python -m unittest beanstalk_python.test_wobble -v` for gate,
endpoint torque-sign, and live accepted-event/accounting tests. The comparison
and plots live in the existing sustainability README; generate them with
`tools/beanstalk_wobble_report.py` (requires Matplotlib). Keep raw data in `/tmp`
or the already ignored sustainability `output/` directory.

## What makes it faster

- Numba compiles RK4, Kepler propagation, and the complete intercept solver.
- RK4 uses scalar force calculations instead of allocating nested objects or
  temporary arrays for each endpoint and integration stage.
- Intercept trials integrate only the destination tether's fractional step.
  Tethers do not gravitationally interact in this model, so this uses the same
  forces and timestep as integrating all three.
- Whole intervals between events are advanced in compiled loops, retaining
  committed-flight overrides and per-step collision checks.

`fastmath` is disabled. The port does not coarsen the timestep, loosen the
intercept tolerance, omit reservations, or extend the one-orbit arrival deadline.

## Validate against TypeScript

```sh
npx vite-node tools/beanstalk_python_reference.ts /tmp/beanstalk-python-reference.json
PYTHONPATH=tools uv run --no-project --with-requirements tools/beanstalk_python/requirements.txt python -m unittest beanstalk_python.test_reference -v
```

Set `BEANSTALK_REFERENCE` to use a different fixture path. The fixture generator
runs the independent TypeScript implementation and exports geometry, integration,
release/catch/shift operations, Kepler samples, seeded intercepts, and short live
and frozen runs. The test intentionally fails if the reference is missing.

This is **not a bitwise replay of the TypeScript run**. Near-tangent intercepts
are ill-conditioned in arrival time; tiny differences in floating-point functions
can alter catch times and feed back through subsequent mass exchanges. Physics
operations are compared at tight numerical tolerances; identical-state intercepts
are checked separately from closed-loop runs. The short live controller test
requires the same event sequence, sub-timestep timing agreement, and close orbital
diagnostics. Long-run trajectories and throughput may diverge. A full timestep
convergence study remains necessary for publication claims about late behavior.

## Measured performance

On this development machine, a fresh comparison of the current TypeScript and
Python runners at publication settings gave:

| Duration | TypeScript wall time | Python wall time | Speedup |
| --- | ---: | ---: | ---: |
| 20 outer-tether orbits | 20.89 s | 1.64 s | 12.8× |

Both 20-orbit runs made 305 planning attempts and completed 33 transfers. CPU time
was 25.35 s versus 1.63 s; the TypeScript process can use additional runtime
threads. Python startup/warm-up added 0.42 s to this cached invocation.

A separate Python 100-orbit run took 8.54 s plus 3.51 s warm-up. It completed 171
transfers; the saved TypeScript 100-orbit run completed 167. These timings establish
substantial acceleration, but do not establish identical long-run realizations.

The full **2,000-orbit Python run completed in 147.08 s (2 min 27 s)**, plus
0.47 s cached warm-up. The original saved TypeScript publication run took
1,816.63 s (30 min 17 s). The Python realization completed 3,348 transfers
(419 deliveries and 418 disposals), versus 3,319 in the published realization.
Cargo accounting errors remained zero, the maximum catch miss was approximately
1.02e-8 model distance units, and every release stayed below the configured cap.
The largest sampled tilt was 6.98°, versus 5.17° in the published run: retain
these as distinct numerical realizations, not interchangeable publication data.
Raw benchmarks and reference fixtures were written to `/tmp`, not committed.
