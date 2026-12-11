# Construction robots: components, battery and working power

Updated December 7, 2026; [charged-robot implementation and evidence](robot-charge/README.md). The construction robot remains one discrete **500 kg Item**, rated at **100 kg/day of assembly**. Its battery and drive package are now explicit inputs; the finished robot does not expose them as separately spendable inventory.

## Fixed formula

| Input | Mass | Role |
|---|---:|---|
| Aluminum | 180 kg | Structure, chassis and tooling |
| Steel | 100 kg | Load-bearing structure and tooling |
| Control electronics | 25 kg | Computing, sensing and control |
| Polymer | 15 kg | Insulation, seals and body parts |
| Batteries | 120 kg | Onboard energy storage |
| Power electronics and motor drives | 60 kg | Drives, small motors, wiring and housings |
| **Total** | **500 kg** | One construction robot |

The power-electronics package is a distinct mass-valued Item. Its recipe consumes, per kilogram, 0.45 kg steel, 0.15 kg aluminum, 0.30 kg electronics, 0.05 kg copper and 0.05 kg polymer. Its small motors are included without an additional motor-part inventory. A factory makes it in 1 kg batches with a provisional 50 kW process load and equal cooling, over 86.4 catalog seconds (87 whole scheduler seconds).

The automatic builder accepts either intermediate already present or expands its manufacturing branch. The existing battery recipe makes 1,000 kg per batch; making a robot from scratch can therefore leave 880 kg of battery stock. That surplus is conserved and available for later robots. The [shareable lunar example](build-tree-examples/01-lunar-robot.md) supplies the batteries and drives explicitly, while deriving its aluminum from local anorthite.

## Eight hours between charges

| Quantity | Model value |
|---|---:|
| Battery specific energy | 150 Wh/kg, the existing battery Item rating |
| Nominal onboard energy | 120 kg × 150 Wh/kg = **18 kWh** |
| Usable fraction | 80% |
| Usable energy | **14.4 kWh** |
| Average working load at the robot | **1.8 kW** |
| Working duration per usable charge | 14.4 kWh ÷ 1.8 kW = **8 hours** |
| Charging efficiency | 90% |
| Average site electricity per working robot | 1.8 kW ÷ 0.90 = **2 kW** |
| Robot cooling | Integral; no external site-cooling claim for robot motion |
| Idle, fully charged robot electricity | **0 W** |

These are moderate mobile assembly duties, not excavation or continuous high-power welding. The recipe's process energy is additional. A one-day robot assembly uses five working construction robots, adding **10 kW** to the process's approximately **41.667 kW**, for approximately **51.667 kW total**. Ten assigned builders add 20 kW; 100 idle robots add nothing.

`Robot` is fully charged and directly usable after delivery. `UnchargedRobot` and immutable `robot-charge|joules` types preserve the same 500 kg body and construction capability. There is at most one partial robot (quantity one) per Location. Energy is derived from these Item quantities; no mutable per-robot charge field, site energy ledger, extra battery Item or energy-storage service exists. Redistribution among the fleet is an intentional game abstraction, including pooled charger capacity.

Working robots use grid power first. Battery discharge covers only their own missing working power, never a factory's process power or human support. Spare grid power automatically recharges all empty/partial robots, at 90% efficiency and up to 2 kW times fleet count. Charging is opportunistic, so new work takes precedence. The small remainder can receive redistributed charge from the whole fleet; this is part of the explicitly accepted pooling fiction. Cancelled construction refunds its committed materials but does not refund energy already spent by borrowed workers. Full/partial/empty changes do not release counted busy claims.

Finite work must have sufficient current charge for its conservative projected robot-power deficit. If it cannot, the compiler tries a slower grid-supplied rate; if that also fails, deploy a smaller first wave or let existing power recharge the robots. Startup does not presume tomorrow's solar delivery.

## Basis and limits

The selected mass split, 80% usable capacity, 90% charging efficiency and 1.8 kW working draw are **game engineering assumptions**. Manufacturer data provide scale checks:

- Universal Robots specifies about **500 W** for a typical UR20 program and a **64 kg** arm. Two manipulators plus a mobile chassis, controls and intermittent tooling motivate a low-single-kilowatt average allowance; this is an inference, not a measured duty cycle for our robot. [UR20 technical specifications](https://www.universal-robots.com/manuals/EN/HTML/SW5_23/Content/prod-usr-man/complianceUR20/H_g5_sections/appendix_g5/tech_spec_UR20.htm).
- Boston Dynamics' published Spot sheet lists **605 Wh**, **4.2 kg** battery mass and about **90 minutes** runtime. That older pack is approximately 144 Wh/kg, placing the game's existing 150 Wh/kg assumption in a recognizable pack-level range. Spot is a much smaller, different machine; these figures do not establish a lunar construction robot's endurance. [Published Spot specification sheet](https://bostondynamics.com/wp-content/uploads/2020/05/spot-spec-sheet.pdf).
- NASA's power-subsystems survey distinguishes cell chemistry, complete batteries and power-distribution hardware. The game still uses its pre-existing simplified battery material mixture: its mass and energy rating are modeled, but lithium chemistry, electrolyte and cell manufacture are not resolved. [NASA power-subsystems survey](https://www.nasa.gov/smallsat-institute/sst-soa/power-subsystems/).

The 60 kg drive package includes mechanical motor mass; it is not 60 kg of semiconductor converters. Detailed payload, slope, acceleration, peak-tool duty, vacuum thermal design and battery cycle aging remain unqualified. Service robots retain their existing design and behavior; this change concerns construction robots.

## Execution and saved games

Production previews count actual whole working robots. Parallel groups share construction capacity; sequential groups reuse their team. Work and energy cannot fall below the formula. Completion or cancellation releases workers. Power loss can drain batteries; exhaustion stops unsupported work and refunds inputs. There is no production pause state. Mobile robots do not require commissioning and can ship at any charge level; online repair bots remain separate installed machinery.

Construction search, dependency graphs, processor quotes and support sizing include robot electrical demand. Current saves are version 4; incompatible saves are rejected and preserved. No old-save conversion is planned. Regression coverage includes mobile deployment, stored energy, automatic recharge, counted worker claims, cancellation, immutable remainders, transport wear, construction trees and quadrillion-count pools.

## Runtime throttling

The recipe is a maximum construction rate. Available whole robots and process/charging power can reduce that rate and lengthen completion time, preserving the complete bill and process energy. Additional capacity cannot shorten a job below its authored duration. Ten robots assemble the same 50 t refinery in fifty days with 83.33 kW process power plus 20 kW robot power. Whole batches may use a chosen number of simultaneous lanes, holding all inputs and releasing outputs at group completion. Other production processes retain their operating requirements. See [startup and growth](startup-and-growth.md).

## Cancellation releases the crew

Production has no pause/resume state. Whole cancellation refunds the batch's committed inputs and releases its worker counts. Energy already spent by borrowed robots remains spent. Turning a LocationItem's Auto switch off prevents new batches without cancelling current work.
