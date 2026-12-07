"""Phase-sensitive event gate, using the exact mass/impulse maps of the simulation.

The fixed-frequency amplitude is a local small-angle diagnostic, not a bound on
future forced motion. Angles/rates are measured relative to the CM radial line.
"""

import math

from . import physics as p


def amplitude(bar, reference):
    tilt = math.atan2(
        math.sin(bar[4] - math.atan2(bar[1], bar[0])),
        math.cos(bar[4] - math.atan2(bar[1], bar[0])),
    )
    rate = bar[5] - p.cross(bar[:2], bar[2:4]) / p.norm(bar[:2]) ** 2
    frequency = math.sqrt(3) * reference[5]
    return math.hypot(tilt, rate / frequency)


def allowed(before, after, band):
    # A real decrease outside the band; do not accept numerical zero as damping.
    return after <= band or after < before - 1e-10


def handoff(b, arrival_b, time, target, solution, reference, band):
    src = p.source(b, time, target.src, target.se)
    dv = p.tangent(src, target.src) * solution[0]
    payload = src.copy()
    payload[2:] += dv
    admissible = True
    if target.src >= 0:
        before = b[target.src]
        after, payload = p.detach(before, target.se, target.kind, target.mass, dv)
        admissible &= allowed(
            amplitude(before, reference[target.src]),
            amplitude(after, reference[target.src]),
            band,
        )
    if target.dst >= 0:
        before = arrival_b[target.dst]
        caught = p.kepler(payload, solution[1])
        after = p.attach(before, target.de, target.kind, target.mass, caught)
        admissible &= allowed(
            amplitude(before, reference[target.dst]),
            amplitude(after, reference[target.dst]),
            band,
        )
    return bool(admissible)
