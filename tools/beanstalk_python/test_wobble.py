"""Tests for the phase-sensitive gate, including exact-event replay."""

import math
import unittest

import numpy as np

from . import physics as p
from .geometry import terminal_matched
from .simulation import run
from .wobble import allowed, amplitude


class WobbleTests(unittest.TestCase):
    def test_radial_frame_and_turning_point(self):
        ref, _ = terminal_matched()
        bar = ref[0].copy()
        self.assertAlmostEqual(amplitude(bar, ref[0]), 0, places=12)
        bar[4] += math.radians(0.3)
        self.assertAlmostEqual(math.degrees(amplitude(bar, ref[0])), 0.3)
        bar[4] -= math.radians(0.3)
        bar[5] += math.sqrt(3) * ref[0, 5] * math.radians(0.3)
        self.assertAlmostEqual(math.degrees(amplitude(bar, ref[0])), 0.3)

    def test_gate_band_damping_and_overshoot(self):
        band = math.radians(0.2)
        self.assertTrue(allowed(0, band, band))
        self.assertFalse(allowed(band, band + 1e-6, band))
        self.assertTrue(allowed(2 * band, 1.5 * band, band))
        self.assertFalse(allowed(2 * band, 2 * band, band))
        # An opposing kick can overshoot: magnitude, not just sign, matters.
        self.assertFalse(allowed(2 * band, 3 * band, band))

    def test_release_torque_depends_on_endpoint(self):
        ref, _ = terminal_matched()
        changes = []
        for end in (0, 1):
            bar = ref[0].copy()
            bar[8 + 2 * end] = 12
            src = p.endpoint(bar, end)
            positive, _ = p.detach(bar, end, 0, 12, p.tangent(src, 0) * 0.1)
            negative, _ = p.detach(bar, end, 0, 12, p.tangent(src, 0) * -0.1)
            changes.append(positive[5] - negative[5])
        self.assertLess(np.prod(changes), 0)

    def test_live_admission_and_accounting(self):
        result = run(
            dict(
                ratio=100,
                orbits=20,
                dt=0.1,
                control="live",
                feedPolicy="balanced",
                releaseCap=1,
                wallSeconds=120,
                policy="wobble",
                wobbleBandDegrees=0.2,
            )
        )
        self.assertEqual(result["endReason"], "time limit")
        self.assertGreater(result["snapshots"][-1]["completed"], 20)
        self.assertGreater(result["wobbleGate"]["rejected"], 0)
        for event in result["events"]:
            if (
                event["event"] in ("launch", "catch")
                and event.get("wobbleBefore") is not None
            ):
                self.assertTrue(
                    allowed(
                        event["wobbleBefore"], event["wobbleAfter"], math.radians(0.2)
                    ),
                    event,
                )
        self.assertTrue(all(s["massBalanceError"] == 0 for s in result["snapshots"]))
