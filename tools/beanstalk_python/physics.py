"""Compiled float64 port of the TypeScript research physics (no fast-math)."""

import math

import numpy as np
from numba import njit

MU = 12000.0
RADIUS = 48.0
FLEET = 316.25
# Barbell columns: x,y,vx,vy,angle,omega,length,dry-end-mass,inner-up,inner-down,outer-up,outer-down.


@njit(cache=True)
def norm(v):
    return math.hypot(v[0], v[1])


@njit(cache=True)
def dot(a, b):
    return a[0] * b[0] + a[1] * b[1]


@njit(cache=True)
def cross(a, b):
    return a[0] * b[1] - a[1] * b[0]


@njit(cache=True)
def endpoint(b, e):
    mi = b[7] + b[8] + b[9]
    mo = b[7] + b[10] + b[11]
    d = -b[6] * mo / (mi + mo) if e == 0 else b[6] * mi / (mi + mo)
    x = math.cos(b[4]) * d
    y = math.sin(b[4]) * d
    return np.array([b[0] + x, b[1] + y, b[2] - y * b[5], b[3] + x * b[5]])


@njit(cache=True)
def inertia(b):
    mi = b[7] + b[8] + b[9]
    mo = b[7] + b[10] + b[11]
    di = -b[6] * mo / (mi + mo)
    do = b[6] * mi / (mi + mo)
    c = math.cos(b[4])
    s = math.sin(b[4])
    return mi * ((c * di) ** 2 + (s * di) ** 2) + mo * ((c * do) ** 2 + (s * do) ** 2)


@njit(cache=True)
def mass(b):
    return 2 * b[7] + b[8] + b[9] + b[10] + b[11]


@njit(cache=True)
def angular_momentum(b, origin):
    total = 0.0
    for e in range(2):
        p = endpoint(b, e)
        m = b[7] + b[8 + 2 * e] + b[9 + 2 * e]
        total += cross(p[:2] - origin, p[2:] * m)
    return total


@njit(cache=True)
def shift(b, e, kind, m):
    out = b.copy()
    out[8 + 2 * e + kind] -= m
    out[8 + 2 * (1 - e) + kind] += m
    out[5] = angular_momentum(b, b[:2]) / inertia(out)
    return out


@njit(cache=True)
def detach(b, e, kind, m, dv):
    p = endpoint(b, e)
    p[2:] += dv
    out = b.copy()
    out[8 + 2 * e + kind] -= m
    old = mass(b)
    new = old - m
    out[:2] = (b[:2] * old - p[:2] * m) / new
    out[2:4] = (b[2:4] * old - p[2:] * m) / new
    out[5] = (
        angular_momentum(b, b[:2])
        - cross(p[:2] - b[:2], p[2:] * m)
        - cross(out[:2] - b[:2], out[2:4] * new)
    ) / inertia(out)
    return out, p


@njit(cache=True)
def attach(b, e, kind, m, p):
    out = b.copy()
    old = mass(b)
    new = old + m
    out[:2] = (b[:2] * old + p[:2] * m) / new
    out[2:4] = (b[2:4] * old + p[2:] * m) / new
    out[8 + 2 * e + kind] += m
    out[5] = (
        angular_momentum(b, out[:2]) + cross(p[:2] - out[:2], p[2:] * m)
    ) / inertia(out)
    return out


@njit(cache=True)
def acceleration(x, y, angle, mi, mo, length):
    c = math.cos(angle)
    s = math.sin(angle)
    total = mi + mo
    di = -length * mo / total
    do = length * mi / total
    ix = c * di
    iy = s * di
    ox = c * do
    oy = s * do
    ipx = x + ix
    ipy = y + iy
    opx = x + ox
    opy = y + oy
    ir2 = max(ipx * ipx + ipy * ipy, 0.000001)
    orr2 = max(opx * opx + opy * opy, 0.000001)
    ig = -MU / (ir2 * math.sqrt(ir2))
    og = -MU / (orr2 * math.sqrt(orr2))
    ifx = ipx * ig * mi
    ify = ipy * ig * mi
    ofx = opx * og * mo
    ofy = opy * og * mo
    torque = ((ipx - x) * ify - (ipy - y) * ifx) + ((opx - x) * ofy - (opy - y) * ofx)
    inertia = mi * (ix * ix + iy * iy) + mo * (ox * ox + oy * oy)
    return (ifx + ofx) * (1 / total), (ify + ofy) * (1 / total), torque / inertia


@njit(cache=True)
def rk4(b, dt):
    out = b.copy()
    half = dt / 2
    sixth = dt / 6
    for i in range(len(b)):
        x, y, vx, vy, a, w = b[i, :6]
        mi = b[i, 7] + b[i, 8] + b[i, 9]
        mo = b[i, 7] + b[i, 10] + b[i, 11]
        length = b[i, 6]
        ax1, ay1, aw1 = acceleration(x, y, a, mi, mo, length)
        vx2 = vx + ax1 * half
        vy2 = vy + ay1 * half
        w2 = w + aw1 * half
        ax2, ay2, aw2 = acceleration(
            x + vx * half, y + vy * half, a + w * half, mi, mo, length
        )
        vx3 = vx + ax2 * half
        vy3 = vy + ay2 * half
        w3 = w + aw2 * half
        ax3, ay3, aw3 = acceleration(
            x + vx2 * half, y + vy2 * half, a + w2 * half, mi, mo, length
        )
        vx4 = vx + ax3 * dt
        vy4 = vy + ay3 * dt
        w4 = w + aw3 * dt
        ax4, ay4, aw4 = acceleration(
            x + vx3 * dt, y + vy3 * dt, a + w3 * dt, mi, mo, length
        )
        out[i, 0] = x + sixth * (vx + 2 * vx2 + 2 * vx3 + vx4)
        out[i, 1] = y + sixth * (vy + 2 * vy2 + 2 * vy3 + vy4)
        out[i, 2] = vx + sixth * (ax1 + 2 * ax2 + 2 * ax3 + ax4)
        out[i, 3] = vy + sixth * (ay1 + 2 * ay2 + 2 * ay3 + ay4)
        out[i, 4] = a + sixth * (w + 2 * w2 + 2 * w3 + w4)
        out[i, 5] = w + sixth * (aw1 + 2 * aw2 + 2 * aw3 + aw4)
    return out


@njit(cache=True)
def fleet(time):
    omega = math.sqrt(MU / (FLEET * FLEET * FLEET))
    a = math.pi / 3 + omega * time
    return np.array(
        [
            math.cos(a) * FLEET,
            math.sin(a) * FLEET,
            -math.sin(a) * omega * FLEET,
            math.cos(a) * omega * FLEET,
        ]
    )


@njit(cache=True)
def source(b, time, i, e):
    if i == -1:
        return np.array([RADIUS, 0.0, 0.0, 0.0])
    if i == -2:
        return fleet(time)
    return endpoint(b[i], e)


@njit(cache=True)
def tangent(p, src):
    if src == -2:
        return p[2:] / norm(p[2:])
    return np.array([-p[1], p[0]]) / norm(p[:2])


@njit(cache=True)
def period(p):
    alpha = 2 / norm(p[:2]) - dot(p[2:], p[2:]) / MU
    return 2 * math.pi / math.sqrt(MU * alpha**3) if alpha > 0 else math.inf


@njit(cache=True)
def apsides(p):
    r = norm(p[:2])
    h = cross(p[:2], p[2:])
    if abs(h) < 1e-9:
        return 0.0, math.inf, math.inf, 1.0
    energy = dot(p[2:], p[2:]) / 2 - MU / r
    ecc = math.sqrt(max(0.0, 1 + 2 * energy * h * h / (MU * MU)))
    a = -MU / (2 * energy) if energy < 0 else math.inf
    return (h * h / MU) / (1 + ecc), a * (1 + ecc), a, ecc


@njit(cache=True)
def stumpff(z):
    if abs(z) < 1e-6:
        return 0.5 - z / 24 + z * z / 720, 1 / 6 - z / 120 + z * z / 5040
    if z > 0:
        x = math.sqrt(z)
        return (1 - math.cos(x)) / z, (x - math.sin(x)) / x**3
    x = math.sqrt(-z)
    return (math.cosh(x) - 1) / (-z), (math.sinh(x) - x) / x**3


@njit(cache=True)
def anomaly(x, alpha, rv, r0, dt):
    c, s = stumpff(alpha * x * x)
    return (
        c,
        s,
        rv * x * x * c + (1 - alpha * r0) * x**3 * s + r0 * x - math.sqrt(MU) * dt,
    )


@njit(cache=True)
def kepler(p, seconds):
    if seconds == 0:
        return p.copy()
    r0 = norm(p[:2])
    sm = math.sqrt(MU)
    rv = dot(p[:2], p[2:]) / sm
    alpha = 2 / r0 - dot(p[2:], p[2:]) / MU
    per = 2 * math.pi / math.sqrt(MU * alpha**3) if alpha > 0 else math.inf
    dt = np.fmod(seconds, per) if math.isfinite(per) else seconds
    lo = -1.0 if dt < 0 else 0.0
    hi = 0.0 if dt < 0 else 1.0
    for _ in range(80):
        if anomaly(lo, alpha, rv, r0, dt)[2] <= 0:
            break
        lo *= 2
    for _ in range(80):
        if anomaly(hi, alpha, rv, r0, dt)[2] >= 0:
            break
        hi *= 2
    x = (lo + hi) / 2
    for _ in range(70):
        c, s, f = anomaly(x, alpha, rv, r0, dt)
        if abs(f) < 1e-10:
            break
        if f > 0:
            hi = x
        else:
            lo = x
        d = rv * x * (1 - alpha * x * x * s) + (1 - alpha * r0) * x * x * c + r0
        nex = x - f / d
        x = nex if math.isfinite(nex) and nex > lo and nex < hi else (lo + hi) / 2
    c, s, _ = anomaly(x, alpha, rv, r0, dt)
    f = 1 - x * x * c / r0
    g = dt - x**3 * s / sm
    out = np.empty(4)
    out[:2] = p[:2] * f + p[2:] * g
    r = norm(out[:2])
    fd = sm * (alpha * x**3 * s - x) / (r * r0)
    gd = 1 - x * x * c / r
    out[2:] = p[:2] * fd + p[2:] * gd
    return out


@njit(cache=True)
def surface_encounter(p, max_time):
    peri, apo, a, e = apsides(p)
    if peri > RADIUS + 1e-7:
        return math.nan
    per = period(p)
    end = max_time
    if math.isfinite(per) and e > 1e-9:
        E = math.atan2(
            dot(p[:2], p[2:]) / (math.sqrt(MU * a) * e), (1 - norm(p[:2]) / a) / e
        )
        M = E - e * math.sin(E)
        if M < 0:
            M += 2 * math.pi
        to = (2 * math.pi - M) * per / (2 * math.pi)
        if to < 1e-7:
            to = per
        end = min(max_time, to)
    left = 0.0
    for i in range(1, 65):
        right = end * i / 64
        if norm(kepler(p, right)[:2]) - RADIUS <= 1e-7:
            lo = left
            hi = right
            for _ in range(45):
                mid = (lo + hi) / 2
                if norm(kepler(p, mid)[:2]) > RADIUS:
                    lo = mid
                else:
                    hi = mid
            return hi
        left = right
    return math.nan


@njit(cache=True)
def frozen(reference, b, time):
    out = b.copy()
    for i in range(len(b)):
        ref = reference[i].copy()
        a = ref[5] * time
        c = math.cos(a)
        s = math.sin(a)
        ref[0] = reference[i, 0] * c - reference[i, 1] * s
        ref[1] = reference[i, 0] * s + reference[i, 1] * c
        ref[2] = reference[i, 2] * c - reference[i, 3] * s
        ref[3] = reference[i, 2] * s + reference[i, 3] * c
        ref[4] += a
        x = endpoint(ref, 0)
        z = endpoint(ref, 1)
        mi = b[i, 7] + b[i, 8] + b[i, 9]
        mo = b[i, 7] + b[i, 10] + b[i, 11]
        out[i, :4] = (x * mi + z * mo) / (mi + mo)
        out[i, 4:6] = ref[4:6]
    return out


@njit(cache=True)
def forecast(b, time, horizon, dt):
    count = math.ceil(horizon / dt) + 1
    values = np.empty((count + 1, len(b), 12))
    times = np.empty(count + 1)
    values[0] = b
    times[0] = time
    for i in range(1, count + 1):
        values[i] = rk4(values[i - 1], dt)
        times[i] = times[i - 1] + dt
    return values, times


@njit(cache=True)
def sample(values, times, dt, time, reference, held):
    if held:
        return frozen(reference, values[0], time)
    idx = min(len(values) - 1, int(math.floor(max(0.0, time - times[0]) / dt)))
    remainder = max(0.0, time - times[idx])
    return values[idx].copy() if remainder < 1e-10 else rk4(values[idx], remainder)


@njit(cache=True)
def destination(b, time, i, e):
    return fleet(time) if i == -2 else endpoint(b[i], e)


@njit(cache=True)
def intercept_error(p, tan, u, t, release, values, times, dt, reference, held, dst, de):
    launch = p.copy()
    launch[2:] += tan * u
    payload = kepler(launch, t)
    if dst == -2:
        dest = fleet(release + t)
    elif held:
        dest = destination(
            frozen(reference, values[0], release + t), release + t, dst, de
        )
    else:
        # Tethers do not gravitationally interact: only the destination body is
        # needed for an intercept trial. Preserve the same RK4 step and forces.
        idx = min(
            len(values) - 1, int(math.floor(max(0.0, release + t - times[0]) / dt))
        )
        remainder = max(0.0, release + t - times[idx])
        body = values[idx, dst : dst + 1]
        dest = endpoint(body[0] if remainder < 1e-10 else rk4(body, remainder)[0], de)
    return payload[:2] - dest[:2], payload, dest


@njit(cache=True)
def attempt(
    p, tan, u, t, lo, hi, max_time, release, values, times, dt, reference, held, dst, de
):
    u = max(lo, min(hi, u))
    t = max(0.05, min(max_time, t))
    for _ in range(40):
        err, pay, dest = intercept_error(
            p, tan, u, t, release, values, times, dt, reference, held, dst, de
        )
        miss = norm(err)
        if not math.isfinite(miss):
            break
        if miss <= 1e-8:
            launch = p.copy()
            launch[2:] += tan * u
            if t >= period(launch) - 1e-6 or not math.isnan(
                surface_encounter(launch, t)
            ):
                break
            return np.array([u, t, miss, 1.0])
        eu, _, _ = intercept_error(
            p, tan, u + 0.0001, t, release, values, times, dt, reference, held, dst, de
        )
        ju = (eu - err) * (1 / 0.0001)
        jt = pay[2:] - dest[2:]
        det = cross(ju, jt)
        if abs(det) < 1e-10:
            break
        cu = -cross(err, jt) / det
        ct = -cross(ju, err) / det
        accepted = False
        fraction = 1.0
        for _ in range(8):
            nu = u + cu * fraction
            nt = t + ct * fraction
            fraction /= 2
            if nu < lo or nu > hi or nt < 0.05 or nt > max_time:
                continue
            ee, _, _ = intercept_error(
                p, tan, nu, nt, release, values, times, dt, reference, held, dst, de
            )
            if norm(ee) < miss:
                u = nu
                t = nt
                accepted = True
                break
        if not accepted:
            break
    return np.array([0.0, 0.0, math.inf, 0.0])


@njit(cache=True)
def solve(
    b,
    release,
    src,
    se,
    dst,
    de,
    values,
    times,
    dt,
    horizon,
    reference,
    held,
    max_time,
    limit,
    seed_u,
    seed_t,
):
    p = source(b, release, src, se)
    tan = tangent(p, src)
    max_time = min(max_time, horizon, times[0] + horizon - release)
    fail = np.array([0.0, 0.0, math.inf, 0.0])
    if dst == -3:
        u = 0.0
        if apsides(p)[0] > RADIUS:
            low = -min(limit, max(0.0, dot(p[2:], tan) - 1e-6))
            high = 0.0
            launch = p.copy()
            launch[2:] += tan * low
            if apsides(launch)[0] > RADIUS:
                return fail
            for _ in range(60):
                mid = (low + high) / 2
                launch = p.copy()
                launch[2:] += tan * mid
                if apsides(launch)[0] > RADIUS:
                    high = mid
                else:
                    low = mid
            u = low
        launch = p.copy()
        launch[2:] += tan * u
        t = surface_encounter(launch, max_time)
        return fail if math.isnan(t) else np.array([u, t, 0.0, 1.0])
    bound = -cross(p[:2], p[2:]) / cross(p[:2], tan) + 1e-7
    lo = max(
        -limit,
        0.0 if src == -1 else -limit,
        bound,
        -norm(p[2:]) + 1e-6 if src == -2 else -limit,
    )
    hi = min(limit, norm(p[2:]) if src == -2 else limit)
    if max_time <= 0.05 or lo > hi:
        return fail
    result = attempt(
        p,
        tan,
        seed_u,
        seed_t,
        lo,
        hi,
        max_time,
        release,
        values,
        times,
        dt,
        reference,
        held,
        dst,
        de,
    )
    if result[3]:
        return result
    rs = norm(p[:2])
    rt = norm(destination(b, release, dst, de)[:2])
    preferred = math.sqrt(MU * (2 / rs - 2 / (rs + rt))) - dot(p[2:], tan)
    seeds = np.array(
        [
            0.0,
            preferred,
            preferred - 1,
            preferred + 1,
            lo + (hi - lo) * 0.1,
            lo + (hi - lo) * 0.3,
            lo + (hi - lo) * 0.6,
        ]
    )
    chosen = fail
    for u in seeds:
        for i in range(1, 13):
            r = attempt(
                p,
                tan,
                u,
                max_time * i / 12,
                lo,
                hi,
                max_time,
                release,
                values,
                times,
                dt,
                reference,
                held,
                dst,
                de,
            )
            if r[3] and (not chosen[3] or abs(r[0]) < abs(chosen[0])):
                chosen = r
    return chosen


@njit(cache=True)
def collision(b, time):
    station = fleet(time)
    for i in range(len(b)):
        a = endpoint(b[i], 0)[:2]
        z = endpoint(b[i], 1)[:2]
        seg = z - a
        den = dot(seg, seg)
        for j in range(2):
            point = np.zeros(2) if j == 0 else station[:2]
            f = max(0.0, min(1.0, dot(point - a, seg) / den)) if den > 0 else 0.0
            if norm(point - (a + seg * f)) <= (RADIUS if j == 0 else 10.0):
                return i * 2 + j
    return -1
