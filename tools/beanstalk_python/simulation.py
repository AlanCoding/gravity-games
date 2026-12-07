"""Headless research controller; policy mirrors research/experiment.ts and policy.ts."""

import math
import time as clock
from dataclasses import dataclass

import numpy as np

from . import physics as p
from .geometry import terminal_matched
from .wobble import amplitude, handoff


@dataclass(frozen=True)
class Target:
    src: int
    se: int
    dst: int
    de: int
    kind: int
    mass: float
    mode: str
    label: str

    @property
    def reserved(self):
        return {i for i in (self.src, self.dst) if i >= 0}

    @property
    def destination(self):
        return {-2: "fleet-central", -3: "planet-disposal"}.get(self.dst)

    @property
    def name(self):
        return "upmass" if self.kind == 0 else "downmass"


class Forecast:
    def __init__(self, b, t, horizon, dt, reference, held=False):
        self.t = t
        self.horizon = horizon
        self.dt = dt
        self.reference = reference
        self.held = held
        if held:
            self.values = b[None, :, :].copy()
            self.times = np.array([t])
        else:
            self.values, self.times = p.forecast(b, t, horizon, dt)

    def sample(self, t):
        if t < self.t - 1e-7 or t > self.t + self.horizon + 1e-7:
            raise ValueError("Outside committed forecast")
        return p.sample(self.values, self.times, self.dt, t, self.reference, self.held)

    def solve(self, b, t, target, seed, max_time, limit):
        return p.solve(
            b,
            t,
            target.src,
            target.se,
            target.dst,
            target.de,
            self.values,
            self.times,
            self.dt,
            self.horizon,
            self.reference,
            self.held,
            max_time,
            limit,
            seed[0],
            seed[1],
        )


@dataclass
class Flight:
    id: int
    target: Target
    payload: np.ndarray
    forecast: Forecast
    release: float
    arrival: float
    deadline: float
    residual: float
    raw: float
    predicted: float


@dataclass
class Plan:
    target: Target
    time: float
    deadline: float
    solution: np.ndarray | None = None
    objective: float = 0.0
    samples: int = 0


def available(b, flights):
    ordered = sorted(range(len(b)), key=lambda i: p.norm(b[i, :2]))
    ends = {
        i: sorted((0, 1), key=lambda e: p.norm(p.endpoint(b[i], e)[:2]))
        for i in ordered
    }
    targets = []

    def add(src, se, dst, de, kind, m, mode, label):
        targets.append(Target(src, se, dst, de, kind, float(m), mode, label))

    first = ordered[0]
    last = ordered[-1]
    low = ends[first][0]
    high = ends[last][1]
    if b[first, 8 + 2 * low] <= 0:
        add(
            -1,
            1,
            first,
            low,
            0,
            12,
            "source-load",
            "launch 12-ton upmass from Civic Prime",
        )
    if b[last, 9 + 2 * high] <= 0:
        add(
            -2,
            0,
            last,
            high,
            1,
            12,
            "source-load",
            "launch 12-ton downmass from Fleet Central",
        )
    for j, i in enumerate(ordered):
        lo, hi = ends[i]
        name = f"stage-{i + 1}"
        up = b[i, 8 + 2 * hi]
        down = b[i, 9 + 2 * lo]
        if j < len(ordered) - 1 and up > 0:
            dest = ordered[j + 1]
            e = ends[dest][0]
            if b[dest, 8 + 2 * e] <= 0:
                add(
                    i,
                    hi,
                    dest,
                    e,
                    0,
                    up,
                    "transfer",
                    f"{name} upmass to stage-{dest + 1}",
                )
        if j == len(ordered) - 1 and up > 0:
            add(i, hi, -2, 0, 0, up, "transfer", f"{name} upmass to Fleet Central")
        if b[i, 8 + 2 * lo] > 0 and up <= 0:
            add(
                i,
                lo,
                i,
                hi,
                0,
                b[i, 8 + 2 * lo],
                "cross-tether",
                f"{name} upmass across tether",
            )
        if j > 0 and down > 0:
            dest = ordered[j - 1]
            e = ends[dest][1]
            if b[dest, 9 + 2 * e] <= 0:
                add(
                    i,
                    lo,
                    dest,
                    e,
                    1,
                    down,
                    "transfer",
                    f"{name} downmass to stage-{dest + 1}",
                )
        if j == 0 and down > 0:
            add(
                i,
                lo,
                -3,
                1,
                1,
                down,
                "transfer",
                f"{name} downmass disposal to Civic Prime",
            )
        if b[i, 9 + 2 * hi] > 0 and down <= 0:
            add(
                i,
                hi,
                i,
                lo,
                1,
                b[i, 9 + 2 * hi],
                "cross-tether",
                f"{name} downmass across tether",
            )
    targets.sort(
        key=lambda x: (
            p.RADIUS
            if x.src == -1
            else p.FLEET
            if x.src == -2
            else p.norm(p.endpoint(b[x.src], x.se)[:2])
        )
    )
    reserved = set().union(*(f.target.reserved for f in flights))
    return [x for x in targets if not x.reserved & reserved]


def nominal_throw(t, n):
    return (
        n["surface"]["departureSpeed"]
        if t.src == -1
        else -n["nominalFleetCircularization"]
        if t.src == -2
        else 0.0
    )


def nominal_duration(t, n):
    if t.src == -1 or t.dst == -3:
        return n["surface"]["flightSeconds"]
    if t.src == -2 or t.dst == -2:
        return n["fleetTransfer"]["flightSeconds"]
    return n["links"][min(t.src, t.dst)]["flightSeconds"]


def horizon(b, t):
    return max(
        p.period(b[i, :4]) if i >= 0 else p.period(p.fleet(0.0)) if i == -2 else 0.0
        for i in (t.src, t.dst)
    )


def catch_residual(b, time, t, payload, n):
    tan = np.array([-payload[1], payload[0]]) / p.norm(payload[:2])
    if t.dst == -3:
        return p.norm(payload[2:] - tan * n["surface"]["departureSpeed"]), p.norm(
            payload[2:]
        )
    relative = payload[2:] - p.destination(b, time, t.dst, t.de)[2:]
    return (
        (p.norm(relative - tan * (-n["nominalFleetCircularization"])), p.norm(relative))
        if t.dst == -2
        else (p.norm(relative), p.norm(relative))
    )


def next_window(b, time, t, n):
    if t.dst == -3:
        return 0.0
    src = p.source(b, time, t.src, t.se)
    dst = p.destination(b, time, t.dst, t.de)
    ns = p.cross(src[:2], src[2:]) / p.norm(src[:2]) ** 2
    nt = p.cross(dst[:2], dst[2:]) / p.norm(dst[:2]) ** 2
    diff = nt - ns
    if abs(diff) < 1e-10:
        return math.inf
    period = 2 * math.pi / abs(diff)
    delay = (
        math.pi
        + math.atan2(src[1], src[0])
        - math.atan2(dst[1], dst[0])
        - nt * nominal_duration(t, n)
    ) / diff
    delay = (math.fmod(delay, period) + period) % period
    return 0.0 if period - delay < 1e-6 or delay < 1e-6 else delay


def plan_research(
    b,
    time,
    flights,
    reference,
    n,
    preferred,
    dt,
    held,
    net,
    cap,
    wobble_band=None,
    stats=None,
):
    targets = [
        t
        for t in available(b, flights)
        if t.mode != "source-load"
        or net is None
        or abs(net) < 1e-9
        or t.kind == (1 if net > 0 else 0)
    ]
    for t in targets:
        if t.mode == "cross-tether":
            return Plan(t, time, time)
    targets.sort(
        key=lambda t: 0 if t.mode != "source-load" else 1 if t.kind == preferred else 2
    )
    for t in targets:
        h = horizon(b, t)
        duration = nominal_duration(t, n)
        if not math.isfinite(h) or h <= 0 or h > 10000:
            continue
        window = next_window(b, time, t, n)
        if not math.isfinite(window) or window + duration > h:
            continue
        forecast = Forecast(b, time, h, dt, reference, held)
        width = min(duration / 3, h / 8)
        lo = max(0.0, window - width)
        hi = min(h - duration * 0.5, window + width)
        best = None
        continuation = None
        evaluated = {}

        def evaluate(delay):
            nonlocal best, continuation
            delay = max(lo, min(hi, delay))
            if delay in evaluated:
                return evaluated[delay][0]
            future = forecast.sample(time + delay)
            u = nominal_throw(t, n)
            seed = np.array([u, duration])
            chosen = None
            score = math.inf
            for guess in [seed, continuation] if continuation is not None else [seed]:
                solved = forecast.solve(
                    future,
                    time + delay,
                    t,
                    guess,
                    h - delay,
                    abs(u) + cap if math.isfinite(cap) else 80.0,
                )
                if not solved[3] or not math.isfinite(solved[1]):
                    continue
                payload = p.source(future, time + delay, t.src, t.se)
                payload[2:] += p.tangent(payload, t.src) * solved[0]
                if not math.isfinite(p.apsides(payload)[1]):
                    continue
                arrival = time + delay + solved[1]
                caught = p.kepler(payload, solved[1])
                release = abs(solved[0] - u)
                catch = catch_residual(forecast.sample(arrival), arrival, t, caught, n)[
                    0
                ]
                if release > cap + 1e-9:
                    continue
                if wobble_band is not None:
                    if stats is not None:
                        stats["candidates"] += 1
                    if not handoff(
                        future,
                        forecast.sample(arrival),
                        time + delay,
                        t,
                        solved,
                        reference,
                        wobble_band,
                    ):
                        if stats is not None:
                            stats["rejected"] += 1
                        continue
                objective = math.hypot(release, catch)
                if objective < score:
                    score = objective
                    chosen = solved
            evaluated[delay] = (score, chosen)
            if chosen is not None:
                continuation = chosen
                if (
                    best is None
                    or score < best.objective - 1e-8
                    or (
                        abs(score - best.objective) <= 1e-8 and delay < best.time - time
                    )
                ):
                    best = Plan(
                        t, time + delay, time + h, chosen, score, len(evaluated)
                    )
            return score

        if evaluate(window) > 1e-4:
            # The gate can split a smooth minimum into separate feasible windows.
            divisions = 48 if wobble_band is not None else 12
            grid = [lo + (hi - lo) * i / divisions for i in range(divisions + 1)]
            for point in grid:
                evaluate(point)

            def score_at(x):
                return evaluated.get(x, (math.inf, None))[0]

            minima = sorted(
                (
                    i
                    for i, x in enumerate(grid)
                    if math.isfinite(score_at(x))
                    and score_at(x) <= score_at(grid[max(0, i - 1)])
                    and score_at(x) <= score_at(grid[min(divisions, i + 1)])
                ),
                key=lambda i: score_at(grid[i]),
            )[:3]
            for i in minima:
                left = grid[max(0, i - 1)]
                right = grid[min(divisions, i + 1)]
                for _ in range(18):
                    if right - left <= 1e-4:
                        break
                    a = left + (right - left) / 3
                    z = right - (right - left) / 3
                    if evaluate(a) < evaluate(z):
                        right = z
                    else:
                        left = a
                evaluate((left + right) / 2)
        if best is not None:
            best.samples = len(evaluated)
            return best
    return None


# Integrate whole event intervals in compiled code, including committed tether overrides.
# The list of forecasts is small; padded arrays keep this boundary independent of Python objects.
from numba import njit


@njit(cache=True)
def advance_interval(b, time, end, dt, reference, held, values, times, counts, owners):
    collision = -1
    checks = 0
    while time < end - 1e-9:
        nex = min(end, time + dt)
        b = p.frozen(reference, b, nex) if held else p.rk4(b, nex - time)
        for f in range(len(counts)):
            committed = p.sample(
                values[f, : counts[f]], times[f, : counts[f]], dt, nex, reference, held
            )
            for i in range(3):
                if owners[f, i]:
                    b[i] = committed[i]
                    checks += 1
        time = nex
        collision = p.collision(b, time)
        if collision >= 0 or not np.isfinite(b).all():
            break
    return b, time, collision, checks


def run(config, progress=None):
    reference, nominal = terminal_matched(config["ratio"])
    b = reference.copy()
    time = 0.0
    flights = []
    plan = None
    dt = config["dt"]
    held = config["control"] == "frozen"
    unloaded = config["control"] == "unloaded"
    cap = config.get("releaseCap", math.inf)
    wobble_band = (
        math.radians(config.get("wobbleBandDegrees", 0.2))
        if config.get("policy", "delta-v") == "wobble"
        else None
    )
    gate_stats = dict(candidates=0, rejected=0, launchRejections=0)
    outer = 2 * math.pi / reference[2, 5]
    end = config["orbits"] * outer
    bin_size = config.get("binOrbits", 1) * outer
    next_snapshot = bin_size
    next_search = 0.0
    preferred = 0
    ident = 0
    attempts = 0
    empty = 0
    max_planning = 0.0
    checks = 0
    admitted = [0.0, 0.0]
    completed_mass = [0.0, 0.0]
    last_completion = None
    last_bin = 0
    events = []
    snapshots = []
    reason = "time limit"
    started = clock.perf_counter()

    def snapshot():
        nonlocal last_bin
        catches = [e for e in events if e["event"] == "catch"]
        recent = catches[last_bin:]
        last_bin = len(catches)
        ref = p.frozen(reference, reference, time)
        outstanding = [
            float(b[:, 8 + k].sum() + b[:, 10 + k].sum())
            + sum(f.target.mass for f in flights if f.target.kind == k)
            for k in (0, 1)
        ]
        errors = [admitted[k] - completed_mass[k] - outstanding[k] for k in (0, 1)]
        if max(map(abs, errors)) > 1e-7:
            raise RuntimeError("Cargo accounting failed")

        def rms(xs):
            return math.sqrt(sum(x * x for x in xs) / len(xs)) if xs else None

        radii = []
        velocities = []
        tilts = []
        axes = []
        for i, bar in enumerate(b):
            a = p.endpoint(bar, 0)
            z = p.endpoint(bar, 1)
            radii.append(abs(p.norm((a[:2] + z[:2]) * 0.5) - p.norm(ref[i, :2])))
            velocities.extend(
                p.norm(p.endpoint(bar, e)[2:] - p.endpoint(ref[i], e)[2:])
                for e in (0, 1)
            )
            angle = bar[4] - math.atan2(bar[1], bar[0])
            tilts.append(abs(math.atan2(math.sin(angle), math.cos(angle))))
            inv = 2 / p.norm(bar[:2]) - np.dot(bar[2:4], bar[2:4]) / p.MU
            axes.append(
                dict(
                    id=f"stage-{i + 1}",
                    value=float(1 / inv) if abs(inv) >= 1e-15 else None,
                )
            )
        snapshots.append(
            dict(
                time=time,
                outerOrbits=time / outer,
                completed=len(catches),
                launches=ident,
                deliveredTons=completed_mass[0],
                disposedTons=completed_mass[1],
                inFlight=len(flights),
                queuedTons=float(b[:, 8:].sum()),
                maxRadiusDrift=max(radii),
                maxEndpointVelocityDrift=max(velocities),
                maxTiltRad=max(tilts),
                wobbleAmplitudeRad=[
                    amplitude(bar, reference[i]) for i, bar in enumerate(b)
                ],
                periodRms=rms(
                    [
                        math.hypot(e["releaseResidual"], e["catchResidual"])
                        for e in recent
                    ]
                ),
                periodReleaseRms=rms([e["releaseResidual"] for e in recent]),
                periodCatchRms=rms([e["catchResidual"] for e in recent]),
                periodCompleted=len(recent),
                maxCatchMiss=max([0.0] + [e["miss"] for e in recent]),
                massBalanceError=sum(errors),
                admittedUpTons=admitted[0],
                admittedDownTons=admitted[1],
                netAdmittedTons=admitted[0] - admitted[1],
                upmassBalanceError=errors[0],
                downmassBalanceError=errors[1],
                semiMajorAxes=axes,
            )
        )
        if progress:
            progress(time / outer, len(catches))

    snapshot()
    while time < end - 1e-8:
        if clock.perf_counter() - started > config["wallSeconds"]:
            reason = "wall-clock budget"
            break
        if plan is None and time >= next_search - 1e-8 and not unloaded:
            before = clock.perf_counter()
            attempts += 1
            plan = plan_research(
                b,
                time,
                flights,
                reference,
                nominal,
                preferred,
                dt,
                held,
                admitted[0] - admitted[1]
                if config["feedPolicy"] == "balanced"
                else None,
                cap,
                wobble_band,
                gate_stats,
            )
            max_planning = max(max_planning, clock.perf_counter() - before)
            if plan is None:
                empty += 1
            next_search = time + min(5.0, outer / 20)
        if plan is not None and plan.time <= time + 1e-7:
            t = plan.target
            if t not in available(b, flights):
                raise RuntimeError("Reservation changed before release")
            if t.mode == "cross-tether":
                before_a = amplitude(b[t.src], reference[t.src])
                b[t.src] = p.shift(b[t.src], t.se, t.kind, t.mass)
                events.append(
                    dict(
                        time=time,
                        event="shift",
                        route=t.label,
                        kind=t.name,
                        wobbleBefore=before_a,
                        wobbleAfter=amplitude(b[t.src], reference[t.src]),
                    )
                )
                if held:
                    b = p.frozen(reference, b, time)
            else:
                remaining = plan.deadline - time
                if remaining <= 0:
                    raise RuntimeError("Expired release")
                prediction = Forecast(b, time, remaining, dt, reference, held)
                u = nominal_throw(t, nominal)
                solution = prediction.solve(
                    b,
                    time,
                    t,
                    plan.solution,
                    remaining,
                    abs(u) + cap if math.isfinite(cap) else 80.0,
                )
                gate_ok = True
                if solution[3] and wobble_band is not None:
                    gate_ok = handoff(
                        b,
                        prediction.sample(time + solution[1]),
                        time,
                        t,
                        solution,
                        reference,
                        wobble_band,
                    )
                    if not gate_ok:
                        gate_stats["launchRejections"] += 1
                if solution[3] and abs(solution[0] - u) <= cap + 1e-9 and gate_ok:
                    ident += 1
                    src = p.source(b, time, t.src, t.se)
                    dv = p.tangent(src, t.src) * solution[0]
                    before_a = (
                        amplitude(b[t.src], reference[t.src]) if t.src >= 0 else None
                    )
                    if t.src >= 0:
                        b[t.src], payload = p.detach(b[t.src], t.se, t.kind, t.mass, dv)
                    else:
                        payload = src.copy()
                        payload[2:] += dv
                        admitted[t.kind] += t.mass
                        preferred = 1 - t.kind
                        if (
                            config["feedPolicy"] == "balanced"
                            and abs(admitted[0] - admitted[1]) > 12 + 1e-7
                        ):
                            raise RuntimeError("Unbalanced source admissions")
                    if held:
                        b = p.frozen(reference, b, time)
                    residual = abs(solution[0] - u)
                    forecast = Forecast(b, time, remaining, dt, reference, held)
                    arrival = time + solution[1]
                    landing = p.kepler(payload, solution[1])
                    predicted = catch_residual(
                        forecast.sample(arrival), arrival, t, landing, nominal
                    )[0]
                    flights.append(
                        Flight(
                            ident,
                            t,
                            payload,
                            forecast,
                            time,
                            arrival,
                            plan.deadline,
                            residual,
                            solution[0],
                            predicted,
                        )
                    )
                    events.append(
                        dict(
                            time=time,
                            event="launch",
                            id=ident,
                            route=t.label,
                            kind=t.name,
                            wobbleBefore=before_a,
                            wobbleAfter=amplitude(b[t.src], reference[t.src])
                            if t.src >= 0
                            else None,
                            releaseResidual=residual,
                            rawRelease=solution[0],
                            flightSeconds=solution[1],
                            deadline=plan.deadline,
                            samples=plan.samples,
                            sourceOrigin=t.src < 0,
                            massTons=t.mass,
                        )
                    )
                else:
                    empty += 1
                    next_search = time + 1
            plan = None
            if next_search > time + 1:
                next_search = time
            continue
        next_catch = min([math.inf] + [f.arrival for f in flights])
        nex = min(
            end,
            next_snapshot,
            next_catch,
            plan.time if plan is not None else end if unloaded else next_search,
        )
        if nex <= time + 1e-9:
            raise RuntimeError("Research clock failed to advance")
        counts = np.array([len(f.forecast.values) for f in flights], dtype=np.int64)
        size = max([1] + list(counts))
        values = np.empty((len(flights), size, 3, 12))
        times = np.empty((len(flights), size))
        owners = np.zeros((len(flights), 3), dtype=np.bool_)
        for i, f in enumerate(flights):
            values[i, : counts[i]] = f.forecast.values
            times[i, : counts[i]] = f.forecast.times
            for j in f.target.reserved:
                if owners[:, j].any():
                    raise RuntimeError("Committed flights share tether")
                owners[i, j] = True
        b, time, hit, nchecks = advance_interval(
            b, time, nex, dt, reference, held, values, times, counts, owners
        )
        checks += nchecks
        if hit >= 0:
            reason = f"stage-{hit // 2 + 1} hit " + (
                "planet" if hit % 2 == 0 else "fleet-central"
            )
            break
        if not np.isfinite(b).all():
            reason = "nonfinite state"
            break
        due = [f for f in flights if f.arrival <= time + 1e-7]
        for f in due:
            t = f.target
            payload = p.kepler(f.payload, f.arrival - f.release)
            miss = (
                abs(p.norm(payload[:2]) - p.RADIUS)
                if t.dst == -3
                else p.norm(payload[:2] - p.destination(b, time, t.dst, t.de)[:2])
            )
            if miss > 0.001:
                reason = f"committed catch missed ({miss})"
                break
            if f.arrival > f.deadline + 1e-7:
                raise RuntimeError("Flight exceeded one-orbit deadline")
            residual, raw = catch_residual(b, time, t, payload, nominal)
            if abs(residual - f.predicted) > 1e-6:
                raise RuntimeError("Committed catch velocity changed")
            event = dict(
                time=time,
                event="catch",
                id=f.id,
                route=t.label,
                kind=t.name,
                releaseResidual=f.residual,
                rawRelease=f.raw,
                catchResidual=residual,
                rawCatch=raw,
                miss=miss,
                massTons=t.mass,
            )
            if t.destination:
                event["destination"] = t.destination
            events.append(event)
            if t.dst == -2:
                completed_mass[0] += t.mass
            elif t.dst == -3:
                completed_mass[1] += t.mass
            else:
                event["wobbleBefore"] = amplitude(b[t.dst], reference[t.dst])
                b[t.dst] = p.attach(b[t.dst], t.de, t.kind, t.mass, payload)
                event["wobbleAfter"] = amplitude(b[t.dst], reference[t.dst])
            flights = [other for other in flights if other.id != f.id]
            last_completion = time
            if held:
                b = p.frozen(reference, b, time)
        if reason != "time limit":
            break
        if due:
            plan = None
            next_search = time
        if time >= next_snapshot - 1e-7:
            snapshot()
            next_snapshot += bin_size
    if abs(snapshots[-1]["time"] - time) > 1e-8:
        snapshot()
    return dict(
        config=config,
        outerPeriod=outer,
        endReason=reason,
        elapsedWallSeconds=clock.perf_counter() - started,
        events=events,
        snapshots=snapshots,
        wobbleGate=gate_stats,
        attempts=attempts,
        emptySearches=empty,
        maximumPlanningSeconds=max_planning,
        lastCompletionTime=last_completion,
        finalTime=time,
        reservationsChecked=checks,
    )
