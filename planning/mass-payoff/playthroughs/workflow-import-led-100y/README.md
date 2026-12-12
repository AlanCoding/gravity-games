# Import-led Mars workflow, 100 years

**Planet B was not reached.** Mars ends with 100,027 robot-pool items, 3,909 factories, 4,337 refineries, 98 fabs and zero residents. No game over occurred. This is a normal-start campaign continuation, not a fresh final-code replay.

## Configuration and lineage

The first 50 years reuse the [automatic-reservation campaign](../workflow-automatic-reservations-50y/README.md). At year 50, one freight adjustment prioritizes upstream cargo over ship ferrying, maintains 64 LEO Starhaulers, supplies departure propellant alongside critical materials, and requires full 100-tonne Mars loads. Mineral recipes and industrial composition are unchanged.

**Two successful configuration submissions** expand to **26 Targets (13 route-owned), 14 Routes and 29 purchasing/filling policies**. They are not two authored decisions. There were 1,218 clock advances; those are not player configuration actions. See the complete [workflow and configuration](CONFIGURATION.md).

At year 77.0226, a reproducible allocation bug was corrected: Maintain compared a whole-location reserve against one process's allotted input share. Counting the remaining site stock toward that reserve immediately admitted a 38-tonne electronics batch. The campaign resumed from its checkpoint; the model revision is recorded in the local diagnostics. No inventory was granted.

## Growth

| Year | Robots | Factories | Refineries | Fabs |
|---:|---:|---:|---:|---:|
| 50 | 12,196 | 824 | 117 | 9 |
| 55.01 | 32,927 | 1,452 | 241 | 14 |
| 60.02 | 49,527 | 2,315 | 377 | 21 |
| 65.03 | 82,513 | 3,648 | 577 | 30 |
| 70.04 | 100,022 | 3,909 | 624 | 35 |
| 80.06 | 100,023 | 3,909 | 1,351 | 51 |
| 90.00 | 100,025 | 3,909 | 2,086 | 77 |
| 100 | 100,027 | 3,909 | 4,337 | 98 |

Robot doubling takes **3.50 years over 50–55**, **8.51 over 55–60**, and **6.80 over 60–65**. At year **68.84**, the 100,000-robot gate activates the higher-priority million-person support target. Industrial Grow remains enabled, but robot growth effectively stops while support construction consumes investment. The late plateau is not a measurement of unconstrained industrial doubling.

![Growth, fabs and spare power](growth.png)

![Critical material inventory](materials.png)

Dashed grey marks the freight adjustment; dotted purple marks the allocation correction. Material inventory includes contained and reserved stock, so these charts do not imply all plotted stock is available to every process.

## Actual remaining blockers

### Game/template defects

- **Online support targets omit their stored components.** Human preparation demands online habitats and online service robots, but does not demand the corresponding stored habitat and service-robot outputs. With direct-output Targets and no hidden dependency requests, commissioning cannot invent those components. Both remain absent. Fix the authored composition to include the actual construction/commissioning chain.
- **The biological seed is missing.** GrowBiomatter requires one unit of existing biomatter; Mars has zero. Food and biomatter production therefore cannot bootstrap merely from CO2 and minerals. Include a purchased biological seed in a real freight Target, with its operating support. No new abiogenesis recipe is needed.
- **Whole-unit accumulation currently applies only to Grow.** Human preparation is Maintain, so it cannot use the same automatic reservations to fund a large discrete unit. Civil-services construction is waiting for inputs for a whole admissible batch. Extend and test that existing reservation mechanism for eligible Maintain demand, preserving repair precedence; do not restore a fab-specific ladder or hidden upstream planner.

These are concrete reasons why waiting longer is not a sufficient solution. They were identified in final diagnostics and remain unimplemented in this bounded iteration.

### Strategy and capacity

The authored million-person target still lacks **6.270 million tonnes** of equipment/material stock. The largest deficits are 21,064 online habitats (2.419 Mt), online solar infrastructure (2.354 Mt), 1,000 civil-services complexes (1.030 Mt), and 6,962 refineries (0.359 Mt). These are game bills, not claims of physically necessary minimum settlement mass. Committing the entire million-person support demand at 100,000 robots diverts growth too early for this composition.

Earth has 4,840 worn Starhaulers and no working ones at the final snapshot. Repair is enabled and active, but all 22 refurbishment bays and all available construction robots are occupied. Thus the remaining issue is repair/production capacity allocation, not an absent repair instruction. Final date-dependent Mars route quotes also cannot accommodate the required load/return fuel; those snapshots alone do not mean the routes are permanently impossible.

Money is not the final limit: Earth holds **$172.98 trillion**, with 10,000 AI satellites producing **$5 billion/day**. Mars has **2.944 GW spare power** at the final snapshot; that does not eliminate individual input, actor or template blockers.

## Runtime and validation

Accepted simulation runtime totals **84.43 minutes**, including the previous 33.80-minute first half; this continuation adds about **50.63 minutes**. This excludes discarded partial progress around the checkpoint restart and separate verification/report generation. The final save is 835,319 bytes. Small saved state does not imply a cheap scheduler: repeated admission, reservation and availability work remains a performance concern. No new profiler-based speedup claim is made here.

Mass relative error is zero; save/reload and a one-day continuation match exactly. A full independent 100-year replay was not run. **524 tests across 72 files pass; production build passes**, with the existing large-chunk warning. No new browser playtest, commit, push or server start. Raw saves and diagnostics remain local and ignored.

See [implemented services, ships, UI and objective options](../../beyond-mars-services-and-workflows.md) and the [separate scientific-workflow smoke run](../scientific-workflow-smoke/README.md).
