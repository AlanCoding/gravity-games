#!/usr/bin/env python3
"""Compare two saved policy runs; update one section in the existing research README.

Requires Matplotlib for compact SVG/PNG plots. Raw telemetry stays out of Git.
"""

import argparse
import json
import math
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt


def rms(values):
    return math.sqrt(sum(x * x for x in values) / len(values)) if values else math.nan


def summary(run, stop=None):
    period = run["outerPeriod"]
    stop = run["finalTime"] if stop is None else stop * period
    snapshots = [s for s in run["snapshots"] if s["time"] <= stop + 1e-7]
    events = [e for e in run["events"] if e["time"] <= stop + 1e-7]
    catches = [e for e in events if e["event"] == "catch"]
    delivered = sum(
        e["massTons"] for e in catches if e.get("destination") == "fleet-central"
    )
    disposed = sum(
        e["massTons"] for e in catches if e.get("destination") == "planet-disposal"
    )
    total = 0
    payoff = None
    for e in catches:
        if e.get("destination"):
            total += e["massTons"]
            if total >= 3600 and payoff is None:
                payoff = e["time"] / period
    return dict(
        tilt=math.degrees(max(s["maxTiltRad"] for s in snapshots)),
        amplitude=math.degrees(max(max(s["wobbleAmplitudeRad"]) for s in snapshots)),
        delivered=delivered,
        disposed=disposed,
        completed=len(catches),
        payoff=payoff,
        release=rms([e["releaseResidual"] for e in catches]),
        catch=rms([e["catchResidual"] for e in catches]),
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("baseline", type=Path)
    parser.add_argument("wobble", type=Path)
    parser.add_argument(
        "--document",
        type=Path,
        default=Path("planning/beanstalk-conductor/sustainability/README.md"),
    )
    parser.add_argument("--dense", type=Path)
    parser.add_argument("--checks", nargs="*", type=Path, default=[])
    args = parser.parse_args()
    runs = [json.loads(p.read_text()) for p in (args.baseline, args.wobble)]
    for key in (
        "ratio",
        "orbits",
        "dt",
        "control",
        "feedPolicy",
        "releaseCap",
        "binOrbits",
    ):
        if runs[0]["config"][key] != runs[1]["config"][key]:
            raise ValueError(f"Unmatched configurations: {key}")
    if any(r["endReason"] != "time limit" for r in runs):
        raise ValueError("Comparison run did not complete")
    if (
        runs[0]["config"].get("policy") != "delta-v"
        or runs[1]["config"].get("policy") != "wobble"
    ):
        raise ValueError("Expected delta-v baseline then wobble experiment")
    if (
        runs[0]["config"]["ratio"] != 100
        or runs[1]["config"]["wobbleBandDegrees"] != 0.2
    ):
        raise ValueError(
            "This publication comparison expects ratio 100 and a 0.2-degree gate"
        )
    labels = ["Δv-only", "Wobble gate (0.2°)"]
    colors = ["#a94926", "#2365a2"]
    if args.dense:
        dense = json.loads(args.dense.read_text())
        for key in (
            "ratio",
            "orbits",
            "dt",
            "control",
            "feedPolicy",
            "releaseCap",
            "binOrbits",
        ):
            if dense["config"][key] != runs[0]["config"][key]:
                raise ValueError(f"Unmatched dense control: {key}")
        if dense["endReason"] != "time limit" or dense["wobbleGate"]["rejected"] != 0:
            raise ValueError(
                "Dense control must finish without rejecting any candidate"
            )
        runs.append(dense)
        labels.append("Δv-only, dense search")
        colors.append("#777777")
    out = args.document.parent / "figures"
    out.mkdir(parents=True, exist_ok=True)
    images = []
    for metric, title, ylabel in (
        (
            "tilt",
            "Does the wobble gate reduce tilt?",
            "Largest absolute tether tilt (degrees)",
        ),
        (
            "mass",
            "Completed cargo, counted once per journey",
            "Delivered + disposed cargo / dry ladder mass",
        ),
        (
            "releaseResidual",
            "Release error relative to ideal",
            "Release error RMS (model m/s)",
        ),
        (
            "catchResidual",
            "Catch error relative to ideal",
            "Catch error RMS (model m/s)",
        ),
    ):
        fig, ax = plt.subplots(figsize=(9, 4.5), layout="constrained")
        for run, label, color in zip(runs, labels, colors):
            snaps = run["snapshots"]
            period = run["outerPeriod"]
            xs, ys = [], []
            if metric in ("tilt", "mass"):
                stride = max(1, math.ceil(len(snaps) / 1000))
                for i in range(0, len(snaps), stride):
                    group = snaps[i : i + stride]
                    xs.append(group[-1]["outerOrbits"])
                    ys.append(
                        math.degrees(max(s["maxTiltRad"] for s in group))
                        if metric == "tilt"
                        else (group[-1]["deliveredTons"] + group[-1]["disposedTons"])
                        / 3600
                    )
            else:
                catches = [e for e in run["events"] if e["event"] == "catch"]
                for start in range(0, math.ceil(run["config"]["orbits"]), 20):
                    group = [
                        e[metric]
                        for e in catches
                        if start < e["time"] / period <= start + 20
                    ]
                    xs.append(start + 10)
                    ys.append(rms(group))
            ax.plot(
                xs,
                ys,
                label=label,
                color=color,
                linewidth=1.5,
                linestyle="--" if "dense" in label else "-",
            )
        if metric == "mass":
            ax.axhline(1, color="#777777", linestyle=":", linewidth=1)
        ax.set(
            xlabel="Initial outer-tether orbital periods",
            ylabel=ylabel,
            title=title,
            ylim=(0, None),
        )
        ax.grid(alpha=0.2)
        ax.legend()
        name = "wobble-policy-" + metric
        svg = out / (name + ".svg")
        fig.savefig(svg)
        svg.write_text(
            "\n".join(line.rstrip() for line in svg.read_text().splitlines()) + "\n"
        )
        fig.savefig(out / (name + ".png"), dpi=140)
        plt.close(fig)
        images.append(f"![{title}](figures/{name}.svg)")
    lines = [
        "## Wobble-aware controller experiment",
        "",
        "This is a new Python comparison, not a replacement of the original publication run above. Both policies use the same initial geometry, 12-ton cargo, 1,200-ton dry barbells, balanced source feeds, 0.1-second RK4 step, 1 m/s release-error cap, and one-orbit flight deadline. Across-tether shifts and reservations are unchanged.",
        "",
        "The original controller minimizes **√(release error² + catch error²)** by varying release time. The experimental policy first gates both barbell events independently, then minimizes the same objective among admissible candidates. It measures radial tilt δ and relative angular rate δ̇, with **A = √(δ² + (δ̇/ν)²)** and fixed ν = √3 × initial stage angular frequency. An event is admissible if its post-event A is at most **0.2°**, or if it decreases A by more than 10⁻¹⁰ radians. Source recoil, receiver momentum, and mass redistribution use the actual physics maps. Terminal bodies have no wobble gate.",
        "",
        "**The band is a local amplitude diagnostic, not a bound on future tilt.** Eccentric orbital motion and temporary cargo imbalance can drive subsequent wobble. Instantaneous cross-tether shifts are logged separately and are not gated. The new search samples 49 release times rather than the baseline’s 13 before refining up to three minima, to find feasible regions separated by the gate; this is a finite local search, not a proof that no admissible trajectory exists.",
        "",
        "| Duration (outer orbits) | Policy | Completed handoffs | Up / down end-to-end tons | Largest sampled tilt | Release RMS | Catch RMS |",
        "| ---: | --- | ---: | ---: | ---: | ---: | ---: |",
    ]
    base, gated = summary(runs[0]), summary(runs[1])
    retention = (
        100
        * (gated["delivered"] + gated["disposed"])
        / (base["delivered"] + base["disposed"])
    )
    lines[2:2] = [
        f"**Result: less late-run wobble, at a cost.** In this 2,000-orbit realization, the gate reduces the largest sampled tilt from {base['tilt']:.2f}° to {gated['tilt']:.2f}° while retaining {retention:.1f}% of completed end-to-end mass. Catch-error RMS rises by {gated['catch'] / base['catch']:.2f}×. This is a useful wobble/throughput/correction tradeoff, not an improvement in every objective or proof of indefinite stability.",
        "",
    ]
    for stop in (100, runs[0]["config"]["orbits"]):
        for run, label in zip(runs, labels):
            s = summary(run, stop)
            lines.append(
                f"| {stop:g} | {label} | {s['completed']} | {s['delivered']:g} / {s['disposed']:g} | {s['tilt']:.3f}° | {s['release']:.4f} | {s['catch']:.4f} |"
            )
    lines += [
        "",
        "| Policy | RMS of largest sampled tilt, orbits 1,500–2,000 |",
        "| --- | ---: |",
    ]
    for run, label in zip(runs, labels):
        late = [
            math.degrees(s["maxTiltRad"])
            for s in run["snapshots"]
            if s["outerOrbits"] >= 1500 - 1e-8
        ]
        lines.append(f"| {label} | {rms(late):.3f}° |")
    target_mass = gated["delivered"] + gated["disposed"]
    credited = 0
    for event in runs[0]["events"]:
        if event["event"] == "catch" and event.get("destination"):
            credited += event["massTons"]
            if credited >= target_mass:
                same_mass_peak = math.degrees(
                    max(
                        row["maxTiltRad"]
                        for row in runs[0]["snapshots"]
                        if row["time"] <= event["time"]
                    )
                )
                lines += [
                    "",
                    f"At equal transported mass ({target_mass:g} tons), the original controller had already reached {same_mass_peak:.2f}° sampled tilt, versus {gated['tilt']:.2f}° in the gated run. The benefit is therefore not explained solely by fewer completed journeys; timing and coast duration also differ.",
                ]
                break
    lines += [
        "",
        "RMS values are in model m/s, weighted equally over completed handoffs; terminal ideal velocities are subtracted. Different route mixes can change the aggregate. Tilt is sampled once per outer orbit, so reported maxima are lower bounds on continuous peaks. Plot compression keeps the largest sampled tilt in each block and limits each series to 1,000 points. Velocity plots use 20-orbit bins; empty bins are gaps.",
        "",
        "| Policy | Combined mass payoff (outer orbits) | Earth-scaled payoff (days) | Wall seconds |",
        "| --- | ---: | ---: | ---: |",
    ]
    for run, label in zip(runs, labels):
        payoff = summary(run)["payoff"]
        orbit_text = f"{payoff:.2f}" if payoff is not None else "Not reached"
        day_text = (
            f"{payoff * run['outerPeriod'] * 265.32079 / 86400:.1f}"
            if payoff is not None
            else "Not reached"
        )
        lines.append(
            f"| {label} | {orbit_text} | {day_text} | {run['elapsedWallSeconds']:.1f} |"
        )
    lines += [
        "",
        "Payoff credits each completed end-to-end journey once, in either direction, against the 3,600-ton dry ladder. Earth times use the same similarity scaling described above; this is not a new Earth simulation.",
        "",
    ]
    lines += [
        "",
        "### Where the wobble changes",
        "",
        "For an unforced oscillator with constant frequency, A² would stay constant during the coast. This ladder does not satisfy that assumption: orbital motion, temporary mass imbalance, and cargo handling change the forcing. The table sums the exact jumps in ΣA² at logged events and attributes the remaining net change to evolution between events (including numerical evolution). A² is a diagnostic in degrees², not physical energy. Negative event sums mean local damping, not guaranteed future stability.",
        "",
        "| Policy | Release jumps | Catch jumps | Cross-tether shifts | Between events | Final ΣA² |",
        "| --- | ---: | ---: | ---: | ---: | ---: |",
    ]
    for run, label in zip(runs, labels):
        factor = (180 / math.pi) ** 2
        jumps = [
            sum(
                (e["wobbleAfter"] ** 2 - e["wobbleBefore"] ** 2) * factor
                for e in run["events"]
                if e["event"] == kind and e.get("wobbleBefore") is not None
            )
            for kind in ("launch", "catch", "shift")
        ]
        initial = sum(a * a * factor for a in run["snapshots"][0]["wobbleAmplitudeRad"])
        final = sum(a * a * factor for a in run["snapshots"][-1]["wobbleAmplitudeRad"])
        coast = final - initial - sum(jumps)
        lines.append(
            f"| {label} | {jumps[0]:.3f} | {jumps[1]:.3f} | {jumps[2]:.3f} | {coast:.3f} | {final:.3f} |"
        )
    if args.checks:
        lines += [
            "",
            "### Short sensitivity checks (100 outer orbits)",
            "",
            "These checks are diagnostic, not a parameter sweep used to select a winner. The effectively disabled gate (10⁹-degree band) retains the new search density without rejecting events.",
            "",
            "| Policy / band | RK4 step | End-to-end tons | Largest sampled tilt | Release RMS | Catch RMS |",
            "| --- | ---: | ---: | ---: | ---: | ---: |",
        ]
        for path in args.checks:
            check = json.loads(path.read_text())
            row = summary(check)
            c = check["config"]
            label = c["policy"] + (
                f" / {c['wobbleBandDegrees']:g}°" if c["policy"] == "wobble" else ""
            )
            lines.append(
                f"| {label} | {c['dt']:g} s | {row['delivered'] + row['disposed']:g} | {row['tilt']:.3f}° | {row['release']:.4f} | {row['catch']:.4f} |"
            )
        lines += [
            "",
            "Halving the timestep reverses the 100-orbit tilt ranking. Both resolutions show lower throughput and larger corrections with the 0.2° gate. The denser ungated search closely matches the original 100-orbit result. These short checks do not establish timestep convergence of the long-run ranking or a precise peak-tilt limit.",
            "",
        ]
    if args.dense:
        lines += [
            "",
            "The full-duration dense-search control uses the same 49-point search as the wobble policy with an effectively disabled (10⁹-degree) band. It rejects no candidates, isolating search density from the gate. All three runs are shown in the plots.",
            "",
        ]
    lines += images
    lines += [
        "",
        "### Reproduce this comparison",
        "",
        "```sh",
        "npm run research:beanstalk -- --orbits 2000 --policy delta-v --out /tmp/baseline-2000.json",
        "npm run research:beanstalk -- --orbits 2000 --policy wobble --out /tmp/wobble-2000.json",
        "python tools/beanstalk_wobble_report.py /tmp/baseline-2000.json /tmp/wobble-2000.json",
        "```",
        "",
        "The report renderer requires Matplotlib. Locally retained telemetry is in Git-ignored `output/wobble-control/`. These are deterministic matched runs, not a statistical ensemble or timestep-convergence proof.",
        "",
    ]
    for run, label in zip(runs, labels):
        lines.append(
            f"- {label} source SHA-256: `{run['sourceSha256']}`; completed requested horizon; gate counters `{run['wobbleGate']}`."
        )
    if args.dense:
        lines += [
            "",
            "Dense-search control:",
            "",
            "```sh",
            "npm run research:beanstalk -- --orbits 2000 --policy wobble --wobble-band-degrees 1000000000 --out /tmp/dense-2000.json",
            "python tools/beanstalk_wobble_report.py /tmp/baseline-2000.json /tmp/wobble-2000.json --dense /tmp/dense-2000.json",
            "```",
        ]
    if args.checks:
        lines += [
            "",
            "<details><summary>Reproduce the short sensitivity checks and the complete report</summary>",
            "",
            "```sh",
        ]
        for path in args.checks:
            c = json.loads(path.read_text())["config"]
            lines.append(
                f"npm run research:beanstalk -- --orbits {c['orbits']:g} --policy {c['policy']} --dt {c['dt']:g} --wobble-band-degrees {c['wobbleBandDegrees']:g} --out /tmp/{path.name}"
            )
        command = "python tools/beanstalk_wobble_report.py /tmp/baseline-2000.json /tmp/wobble-2000.json"
        if args.dense:
            command += " --dense /tmp/dense-2000.json"
        command += " --checks " + " ".join("/tmp/" + path.name for path in args.checks)
        lines += [command, "```", "", "</details>"]
    begin, end = "<!-- wobble-policy:start -->", "<!-- wobble-policy:end -->"
    block = begin + "\n" + "\n".join(lines) + "\n" + end
    text = args.document.read_text()
    if begin in text:
        text = text[: text.index(begin)] + block + text[text.index(end) + len(end) :]
    else:
        text += "\n\n" + block + "\n"
    args.document.write_text(text)


if __name__ == "__main__":
    main()
