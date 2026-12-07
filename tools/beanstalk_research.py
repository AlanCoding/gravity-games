#!/usr/bin/env python3
"""Numba-accelerated Python port of the capped orbital-ladder research runner.

Install tools/beanstalk_python/requirements.txt in a virtual environment first.
Output defaults to /tmp; the publication telemetry is never overwritten implicitly.
"""

import argparse
import hashlib
import json
import platform
import time
from pathlib import Path

import numba
import numpy as np
from beanstalk_python import physics as p
from beanstalk_python.geometry import terminal_matched
from beanstalk_python.simulation import run


def warmup():
    b, _ = terminal_matched()
    b[0, 10] = 12.0
    shifted = p.shift(b[0], 1, 0, 12.0)
    detached, payload = p.detach(shifted, 0, 0, 12.0, np.zeros(2))
    p.attach(detached, 0, 0, 12.0, payload)
    run(
        dict(
            ratio=100.0,
            orbits=0.001,
            dt=0.1,
            control="live",
            feedPolicy="balanced",
            releaseCap=1.0,
            wallSeconds=300.0,
            binOrbits=1.0,
        )
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ratio", type=float, default=100.0)
    parser.add_argument("--orbits", type=float, default=100.0)
    parser.add_argument("--dt", type=float, default=0.1)
    parser.add_argument(
        "--control", choices=["live", "frozen", "unloaded"], default="live"
    )
    parser.add_argument(
        "--feed-policy", choices=["balanced", "fallback"], default="balanced"
    )
    parser.add_argument("--policy", choices=["delta-v", "wobble"], default="delta-v")
    parser.add_argument("--wobble-band-degrees", type=float, default=0.2)
    parser.add_argument("--release-cap", type=float, default=1.0)
    parser.add_argument("--wall-seconds", type=float, default=3600.0)
    parser.add_argument("--bin-orbits", type=float, default=1.0)
    parser.add_argument(
        "--out", type=Path, default=Path("/tmp/beanstalk-python-research.json")
    )
    args = parser.parse_args()
    if (
        any(
            not np.isfinite(x) or x <= 0
            for x in [
                args.wobble_band_degrees,
                args.ratio,
                args.orbits,
                args.dt,
                args.wall_seconds,
                args.bin_orbits,
            ]
        )
        or not np.isfinite(args.release_cap)
        or args.release_cap < 0
    ):
        parser.error(
            "Durations, ratio and timestep must be positive and finite; cap must be finite and nonnegative."
        )
    config = dict(
        policy=args.policy,
        wobbleBandDegrees=args.wobble_band_degrees,
        ratio=args.ratio,
        orbits=args.orbits,
        dt=args.dt,
        control=args.control,
        feedPolicy=args.feed_policy,
        releaseCap=args.release_cap,
        wallSeconds=args.wall_seconds,
        binOrbits=args.bin_orbits,
    )
    start = time.perf_counter()
    warmup()
    warm = time.perf_counter() - start
    print(
        json.dumps(dict(event="start", config=config, warmupSeconds=warm)), flush=True
    )
    cpu = time.process_time()
    result = run(
        config,
        lambda orbit, completed: print(
            json.dumps(dict(event="progress", orbit=orbit, completed=completed)),
            flush=True,
        ),
    )
    result["cpuSeconds"] = time.process_time() - cpu
    result["warmupSeconds"] = warm
    sources = sorted(
        Path(__file__).parent.joinpath("beanstalk_python").glob("*.py")
    ) + [Path(__file__)]
    digest = hashlib.sha256()
    for path in sources:
        digest.update(path.name.encode())
        digest.update(path.read_bytes())
    result.update(
        schemaVersion=1,
        implementation="python-numba",
        pythonVersion=platform.python_version(),
        numbaVersion=numba.__version__,
        numpyVersion=np.__version__,
        sourceSha256=digest.hexdigest(),
    )
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(result, indent=2, allow_nan=False) + "\n")
    print(
        json.dumps(
            dict(
                event="finished",
                output=str(args.out),
                endReason=result["endReason"],
                orbits=result["finalTime"] / result["outerPeriod"],
                wallSeconds=result["elapsedWallSeconds"],
                cpuSeconds=result["cpuSeconds"],
                warmupSeconds=warm,
            )
        ),
        flush=True,
    )


if __name__ == "__main__":
    main()
