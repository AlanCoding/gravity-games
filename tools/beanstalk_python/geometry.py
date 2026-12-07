"""Same terminal-matched geometry construction as physics/idealLadder.ts."""

import math

import numpy as np

from .physics import FLEET, MU, RADIUS


def equilibrium(inner, outer):
    return math.sqrt(MU * (1 / inner**2 + 1 / outer**2) / (inner + outer))


def apsis(peri, apo):
    h = math.sqrt(2 * MU * peri * apo / (peri + apo))
    return dict(
        departureSpeed=h / peri,
        arrivalSpeed=h / apo,
        flightSeconds=math.pi * math.sqrt(((peri + apo) / 2) ** 3 / MU),
    )


def ideal(inner, outer):
    phase = 0.0
    release = 0.0
    bodies = []
    links = []
    for i in range(3):
        omega = equilibrium(inner, outer)
        r = (inner + outer) / 2
        bodies.append(
            [
                math.cos(phase) * r,
                math.sin(phase) * r,
                -math.sin(phase) * omega * r,
                math.cos(phase) * omega * r,
                phase,
                omega,
                outer - inner,
                80.0,
                0.0,
                0.0,
                0.0,
                0.0,
            ]
        )
        if i == 2:
            break
        q = omega**2 * outer**3 / MU
        if not 1 < q < 2:
            raise ValueError("Unbound geometry")
        ni = outer * q / (2 - q)
        tr = apsis(outer, ni)
        no = omega * outer**2 / ni**2
        lo = ni
        hi = ni * 2
        while equilibrium(ni, hi) > no:
            hi *= 2
        for _ in range(80):
            mid = (lo + hi) / 2
            if equilibrium(ni, mid) > no:
                lo = mid
            else:
                hi = mid
        links.append(dict(flightSeconds=tr["flightSeconds"], releaseAt=release))
        phase = phase + omega * release + math.pi - no * (release + tr["flightSeconds"])
        release += tr["flightSeconds"]
        inner = ni
        outer = (lo + hi) / 2
    return np.array(bodies), links


def terminal_matched(ratio=100.0):
    def at(inner):
        omega = apsis(RADIUS, inner)["arrivalSpeed"] / inner
        lo = inner
        hi = inner * 2
        while equilibrium(inner, hi) > omega:
            hi *= 2
        for _ in range(80):
            mid = (lo + hi) / 2
            if equilibrium(inner, mid) > omega:
                lo = mid
            else:
                hi = mid
        outer = (lo + hi) / 2
        center = (inner + outer) / 2
        length = outer - inner
        try:
            b, links = ideal(center - length / 2, center + length / 2)
            r = math.hypot(b[2, 0], b[2, 1]) + b[2, 6] / 2
            q = b[2, 5] ** 2 * r**3 / MU
            return b, links, r * q / (2 - q) if q < 2 else math.inf
        except ValueError:
            return None, None, math.inf

    lo = RADIUS * (1 + 1e-6)
    hi = FLEET
    for _ in range(80):
        mid = (lo + hi) / 2
        if at(mid)[2] < FLEET:
            lo = mid
        else:
            hi = mid
    b, links, _ = at((lo + hi) / 2)
    surface = apsis(RADIUS, math.hypot(b[0, 0], b[0, 1]) - b[0, 6] / 2)
    for bar in b:
        r = math.hypot(bar[0], bar[1])
        bar[4] += math.pi - bar[5] * surface["flightSeconds"]
        c = math.cos(bar[4])
        s = math.sin(bar[4])
        bar[:4] = [c * r, s * r, -s * bar[5] * r, c * bar[5] * r]
        bar[7] = ratio * 12 / 2
    for link in links:
        link["releaseAt"] += surface["flightSeconds"]
    transfer = apsis(math.hypot(b[2, 0], b[2, 1]) + b[2, 6] / 2, FLEET)
    circular = math.sqrt(MU / FLEET) - transfer["arrivalSpeed"]
    return b, dict(
        surface=surface,
        links=links,
        fleetTransfer=transfer,
        nominalFleetCircularization=circular,
    )
