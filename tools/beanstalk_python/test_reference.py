"""Independent TypeScript oracle checks. Generate fixture with beanstalk_python_reference.ts."""

import json
import os
import unittest
from pathlib import Path

import numpy as np

from . import physics as p
from .geometry import terminal_matched
from .simulation import Forecast, Target, nominal_throw, run


def bar(b):
    return np.array(
        [
            b["center"]["x"],
            b["center"]["y"],
            b["velocity"]["x"],
            b["velocity"]["y"],
            b["angleRad"],
            b["angularVelocityRadPerSecond"],
            b["length"],
            b["dryMassTons"],
            b["inner"]["upmassTons"],
            b["inner"]["downmassTons"],
            b["outer"]["upmassTons"],
            b["outer"]["downmassTons"],
        ]
    )


def bodies(s):
    return np.array([bar(b) for b in s["barbells"]])


def orbital(s):
    return np.array(
        [s["position"]["x"], s["position"]["y"], s["velocity"]["x"], s["velocity"]["y"]]
    )


class ReferenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        path = Path(
            os.environ.get(
                "BEANSTALK_REFERENCE", "/tmp/beanstalk-python-reference.json"
            )
        )
        if not path.exists():
            raise RuntimeError(
                "Generate TypeScript oracle first: npx vite-node tools/beanstalk_python_reference.ts"
            )
        cls.ref = json.loads(path.read_text())
        cls.b = bodies(cls.ref["loaded"])
        cls.initial = bodies(cls.ref["nominal"]["state"])

    def close(self, a, b):
        np.testing.assert_allclose(a, b, rtol=1e-11, atol=1e-10)

    def test_geometry(self):
        b, n = terminal_matched()
        self.close(b, self.initial)
        self.close(
            n["surface"]["departureSpeed"],
            self.ref["nominal"]["surface"]["departureSpeed"],
        )

    def test_rk4_and_fractional_forecast(self):
        self.close(p.rk4(self.b, 0.1), bodies(self.ref["rk4"]))
        f = Forecast(self.b, 0.0, 5.0, 0.1, self.initial)
        for entry in self.ref["samples"]:
            self.close(f.sample(entry["time"]), bodies(entry["state"]))

    def test_handoffs_and_shift(self):
        self.close(p.endpoint(self.b[0], 1), orbital(self.ref["endpoint"]))
        b, payload = p.detach(self.b[0], 1, 0, 12.0, np.array([0.03, -0.02]))
        self.close(b, bar(self.ref["detached"]["barbell"]))
        self.close(payload, orbital(self.ref["detached"]["payload"]))
        self.close(p.attach(b, 1, 0, 12.0, payload), bar(self.ref["attached"]))
        self.close(p.shift(self.b[0], 1, 0, 12.0), bar(self.ref["shifted"]))
        old_m = p.mass(self.b[0])
        self.close(b[2:4] * p.mass(b) + payload[2:] * 12, self.b[0, 2:4] * old_m)

    def test_kepler(self):
        start = np.array(
            [48.0, 0.0, 0.0, self.ref["nominal"]["surface"]["departureSpeed"]]
        )
        for entry in self.ref["kepler"]:
            self.close(p.kepler(start, float(entry["time"])), orbital(entry["state"]))

    def test_live_controller(self):
        baseline = self.ref["run"]
        result = run(baseline["config"])
        self.assertEqual(result["endReason"], "time limit")
        self.assertEqual(len(result["events"]), len(baseline["events"]))
        for a, b in zip(result["events"], baseline["events"]):
            for key in ["event", "route", "kind", "id", "destination"]:
                self.assertEqual(a.get(key), b.get(key))
            for key in [
                "time",
                "releaseResidual",
                "rawRelease",
                "catchResidual",
                "rawCatch",
                "flightSeconds",
            ]:
                if key in b:
                    # Near-tangent catches amplify libm roundoff; do not require
                    # identical event times after feedback through mass exchange.
                    tolerance = (
                        0.05
                        if key in ("time", "flightSeconds")
                        else 0.01
                        if key in ("catchResidual", "rawCatch")
                        else 1e-4
                    )
                    self.assertAlmostEqual(
                        a[key], b[key], delta=tolerance, msg=f"{key} in {a}"
                    )
        for row in result["snapshots"]:
            self.assertEqual(row["massBalanceError"], 0.0)
            self.assertLessEqual(abs(row["netAdmittedTons"]), 12.0)
        for a, b in zip(result["snapshots"], baseline["snapshots"]):
            np.testing.assert_allclose(
                [v["value"] for v in a["semiMajorAxes"]],
                [v["value"] for v in b["semiMajorAxes"]],
                rtol=1e-6,
                atol=1e-6,
            )

    def test_intercepts_from_identical_typescript_states(self):
        _, nominal = terminal_matched()

        def index(name):
            if name.startswith("stage-"):
                return int(name[-1]) - 1
            return (
                -1
                if name == "civic-prime-space-gun"
                else -3
                if name == "civic-prime-disposal"
                else -2
            )

        for fixture in self.ref["intercepts"]:
            t = fixture["target"]
            b = bodies(fixture["state"])
            time = fixture["state"]["timeSeconds"]
            target = Target(
                index(t["sourceBarbellId"]),
                int(t["sourceEndpoint"] == "outer"),
                index(t["targetBarbellId"]),
                int(t["targetEndpoint"] == "outer"),
                int(t["kind"] == "downmass"),
                t["massTons"],
                t["mode"],
                t["label"],
            )
            f = Forecast(b, time, fixture["horizon"], 0.1, self.initial)
            seed = fixture["seed"]
            expected = fixture["solved"]
            solved = f.solve(
                b,
                time,
                target,
                np.array([seed["scalarCorrection"], seed["catchElapsedSeconds"]]),
                fixture["horizon"],
                abs(nominal_throw(target, nominal)) + 1,
            )
            self.assertTrue(solved[3])
            self.assertLessEqual(solved[2], 1e-8)
            self.assertAlmostEqual(solved[0], expected["scalarCorrection"], delta=1e-7)
            self.assertAlmostEqual(
                solved[1], expected["catchElapsedSeconds"], delta=1e-3
            )

    def test_unloaded_control(self):
        config = dict(self.ref["run"]["config"], control="unloaded", orbits=2.0)
        result = run(config)
        last = result["snapshots"][-1]
        self.assertEqual(result["endReason"], "time limit")
        self.assertEqual(last["completed"], 0)
        self.assertIsNone(last["periodRms"])
        self.assertLess(last["maxEndpointVelocityDrift"], 0.001)
        self.assertEqual(last["massBalanceError"], 0.0)

    def test_frozen_controller(self):
        result = run(self.ref["frozen"]["config"])
        self.assertEqual(result["endReason"], "time limit")
        self.assertEqual(
            result["snapshots"][-1]["completed"],
            self.ref["frozen"]["snapshots"][-1]["completed"],
        )
        for e in result["events"]:
            if e["event"] == "catch":
                self.assertLess(e["releaseResidual"], 1e-6)
                self.assertLess(e["catchResidual"], 1e-6)


if __name__ == "__main__":
    unittest.main()
