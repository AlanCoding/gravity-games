# New navigation

Start in Backstory, or skip to Play. Music is opt-in. Play opens a solar/system map; click through to a location to see present objects. Natural deposits are hidden by default. Routes and Processes are global tables with location columns; Library contains the complete catalog and build dependencies. See [navigation scope and limitations](ui-navigation.md).

# Playing Mass Payoff

Open the existing Gravity Games app at `#mass-payoff` (normally `/gravity-games/#mass-payoff`). A new game starts on January 1, 2027. Entering Play starts the clock automatically; Pause is available at any time. Use the usual repository launch/build workflow yourself; the implementation session did not start a server.

## Finding your way

Play opens on **Map**. Select a system and a location to open its scene and inventory. Routes and Processes remain global lists; choose the origin/location only inside a creation form. The chart shows executable maneuver budgets, including capture. Earth launch is labeled **Staged** because its fixed two-stage envelope is not a single delta-v burn. Directional Mars descent/ascent values are different. Scroll the chart horizontally on a phone; location links in list columns also open the corresponding site.

Active ships move along the chart while playing. Click a ship (or its roster entry below the map) for cargo, current destination, progress and time remaining. Return legs reverse direction; completed delivery details remain visible until dismissed. Motion follows simulated time, including pause, and is schematic rather than an orbital trajectory. **Natural here** marks resources that occur at that location; delivered material shares the same inventory and uses the same recipes. The scene also identifies the location as **Vacuum** or **Non-vacuum**.

**Plot the next leg** opens the transport planner for that departure. It is a draft: review cargo, craft and fuel before launching. The chart shows principal connections; direct combined Moon/Mars transfers also appear in the departure list. The expandable atlas includes unmodeled destinations and accounting inventories, explicitly labeled.

Item, craft, recipe and location choices now open a **picture catalog**. Type to filter, select a tile, or use arrow keys and Enter. Escape closes it without changing the selection. Earth, lunar, Martian and orbital scenes provide visual context; their decorative buildings are not extra inventory.

## Following a production chain

Open **Production graph** and choose a target process and additional output quantity. Ingredients flow toward the output on the left. Green nodes are covered by local stock or a preceding step, blue nodes need manufacturing, and orange nodes need sourcing. Dashed links show assisting equipment and containers. Two levels are visible at once; select a node and **Explore upstream ingredients** to follow a deeper branch. Zoom controls and scrolling keep large solutions readable.

The inspector shows free local stock, the amount assigned to that branch, required hosts and functions, and whether one batch can start. Equivalent pure-element forms count where the recipe permits them, including contained gases. **Review processor** opens its normal quote; **Set up automation** leads to the processor controls and **Add to Auto list**. **Build automatically** validates and queues the entire finite local solution: intermediates, missing assisting equipment, output containers and final assembly. It tries alternate recipes and uses existing components first. The button is enabled only when a complete path is found. The queue runs sequentially. Automatic consumers respect its derived input priority; missing capacity, explicit player actions or wear can still make a later step wait. An incomplete outline explains shortages but is not an executable plan.

For an ingredient shortfall, **Elsewhere in your universe** lists actual unassigned remote stock. **Ready to ship** means the first load passes the real departure compiler now; **Stage en route** means further legs need their own craft, fuel and windows; **Needs setup** shows the current blocker. Unsupported routes and oversized whole items stay unavailable. Fluid cargo includes its owned shell. Large bulk needs are split into a first load that fits every proposed leg.

**Plan supply schedule** (or **Plan first leg**) opens a capped manual schedule draft. Review and create it, then use **Fly once** or choose the appropriate automatic trigger. For a staged route, arrange subsequent legs explicitly. These suggestions do not procure missing craft, automatically refuel at intermediate stops, or promise an entire logistics network is ready.

## First flight

1. Open **Routes → One-time excursion** and select Earth as the origin and Starhauler as the craft.
2. Add five customer satellites to the manifest, exactly 100 tonnes. Select **LEO**, **Include empty return**, and **Buy missing propulsion input if offered** selected.
3. Choose **Next: departure options**, review the propellant and purchase quote, then **Launch exact excursion**.
4. The clock already runs by default. `1d/s` makes the first seven-day cycle easy to watch; `10d/s` and `100d/s` are available for industry. You can pause at any time.
5. The satellites pay when delivered. The craft returns as **needs refurbishment**. Choose **Refurbish**, review the input quote, then **Start one group**. Fourteen days later the whole craft is available again.

To automate, create a **when-full schedule** with commercial satellites at high priority and a finite cap of five. Use **Add to Auto list** on refurbishment with its input-purchase checkbox if you want automatic turnaround. Customer supply is capped at ten waiting satellites and replenishes about ten per year; income is finite. A missing cargo does not count as a full manifest.

## The next step is yours

NASA already supplied three distinct science packages at Earth. The local **Payoff missions** panel states each reward and objective; **Plan package delivery** selects its real supplied cargo. Carry the lunar packages to LEO, then transfer them using actual craft and propellant. The Saturn package is present, but its route is still unavailable.

The Moon and Mars are alternatives. Both start with physical mineral inventories. A useful seed needs a factory, construction robots, refinery, chemical plant, solar arrays, radiators, tanks, and imported batteries, power electronics and structural materials. The Mars starter prefill fills the route form. Its refinery is assembled locally from shipped inputs because the whole refinery exceeds the transfer payload limit. Mars requires more solar-array mass for the same power.

Use **Inventory → Fill and reuse vessels** to move propellant from ground storage into transport-sized cryogenic vessels. Buy empty shells first. A filled vessel travels with its shell; refueling withdraws contents and leaves the shell where it was. Ship a Frostfire and fuel to LEO. Its journey preview includes lunar or Mars capture/landing. For larger Mars payloads, use LEO → Mars orbit, deliver/refuel there, then Mars orbit → Mars. There is no free supply at the destination.

Spacecraft formulas now show named empty tanks, engine/structure modules and guidance. You can provide those parts or let the automatic builder make them. A spacecraft is always dry in inventory; the journey planner acquires its exact fuel. Onboard power and tank capacities belong to the fixed design. Tank consumption produces discrete **remainder** Item types with exact fill amounts; empty/full shells and contents are never counted twice.

**Processes** lists active/queued batches and automatic instructions globally, with locations and statuses. **Create process** opens a finite or repeating group form. Open an Item’s own page to toggle Auto, enable recipes, reorder them or reset defaults. Missing inputs simply block a new start. **Production graph** shows the intermediary dependencies, uses components already present, and queues the missing steps. Power, builders and feed are still required. Committed work can be cancelled individually, for the remaining construction solution, or for the whole location. This returns committed inputs; completed components stay in inventory. Auto settings remain unchanged.

A **Chamberless photovoltaic fabricator** can make solar arrays only at a vacuum location such as the Moon or an orbit. It can be constructed on Earth and shipped out; its inspector states the operating restriction. Choose `build solar array vacuum` for that process, or ordinary `build solar array` for factory fabrication. Automatic construction searches the legal local alternatives. The output panels work at either kind of site.

Inspect a **Construction robot** to see its fixed component formula and battery budget: 120 kg batteries, 18 kWh nominal, about eight working hours per charge. Each active robot draws an averaged 2 kW from the site; the processor quote includes the team plus process power. Spare robots draw nothing. There is no process pause. Whole cancellation returns its materials and releases its crew. A power failure cancels affected optional work rather than granting free completion. The battery charging cycle is averaged.

**Composition** can hide large slices to expose trace material. This never changes stock. Item and elemental views count filled-tank shells and contents once.

## Residents and endings

**Current progression evidence:** the [shared-capacity run](shared-capacity/README.md) builds support for 1,000 residents from the ordinary start and operates another year. It uses one shared local inventory and accepts arbitrary whole resident counts. The older century campaigns remain historical strategy evidence; no normal-start endgame win has been demonstrated.

Open **Processors → Convergent instrumentality**. The panel shows supported residents, incoming passengers, extra room for the selected resident type and the next limit. Enter any positive whole number in **Additional residents**, inspect missing Items or export the list. Earth has a **Support these residents** action; Mars capacity is checked by actual passenger preparation and arrival. Factories, habitats, storage and circulating materials are shared. Short ordinary work may use spare capacity; unsafe exports and jobs are blocked before commitment. Nothing becomes a private settlement kit.

Requirements are still substantial and conservative: [measured Mars costs, physical references and limitations](shared-capacity/README.md). The first cycle starts with clean feeds and generates its own waste. Current habitat designs remain provisional; [future habitat/art and naming notes](instrumentality-and-habitats.md) describe the next content pass.

Prepare Mars support first. On Earth, prepare supported transit berths with actual people, hibernation chambers, medical supplies, power, radiators and service robots. Carry the berths as cargo. At Mars, reanimate them using a real reanimation chamber, medical supplies and service robot. Their incoming population already counts in the destination capacity query. Hibernation is fictional scenario technology.

Planet B records a million independently supported Mars residents. Money Retired requires independent support for every conserved population group. Dedicated Question satellites pursue a separate hidden completion. Endings record their dates once, and play continues afterward.

## Useful playtest feedback

The commercial loop, growing workshops and first Earth support installation work from the normal start. The revised Mars strategy lands a construction seed, accumulates components, assembles operating power and refines a real local mineral batch; its next local construction tree still fails. The [three century attempts](playthroughs/growth-century/README.md) include strategy summaries, exact commands and importable saves. Useful feedback includes confusing shortages, repetitive cargo preparation, an unhelpful construction tree, unexpectedly slow replication, or dates/costs that feel implausible. Backstory currently lives in short company-log messages and can grow without changing the simulation.

No progress is earned while the game is hidden or closed. Saves use browser cookies; export a JSON backup before changing browsers or clearing site data. Failed cookie writes keep the previous complete save. There is no Mass Payoff erase-all button.


## Construction slowdown and clean startup

Select `build-refinery` in Processors, enable input purchases, and inspect the normal starter team's quote. Fewer builders lengthen the work; extra builders cannot exceed the one-day rated design speed. Use **Total batches** and **At a time** to run a finite group in waves. The quote includes the actual duration and working robot power. **Max robots** can leave a spare team available for maintenance while a large build runs.

Ordinary habitat/service operations are available in the process catalog before independent support exists. Their output is live capacity; consumers require providers covering the complete batch. Closed support's required inventory no longer includes imported wastewater, biological residue or service trash. See [the explanation and evidence](startup-and-growth.md).

## Commissioning, maintenance and saves

Stored equipment is a component, not an operating installation. Inspect it and choose **Commission with connection materials**, or request its online construction solution. Commissioning consumes the offline Item and the listed connection metals/electronics. Online equipment then supplies site services. **Return to storage** recovers the hardware and accounted integration material, subject to shared human safety. Stored hardware does not age, and already-used hardware keeps its prior wear when recommissioned.

Online repair bots automatically consume maintenance parts and power and prevent scheduled failures while supplied. Their residue can feed the plasma plant's ordered recovery list. Humans remain biologically online and their life-support flows cannot be switched off. Avoid treating empty spare arrays as site power: only online arrays generate.

New games use save version 4. Older saves are preserved but cannot currently be imported; use a separate browser profile for a fresh playtest if old cookies are present. Importable, deliberately provisioned Mars test saves and current support measurements are in [online infrastructure](online-infrastructure/README.md). These are physical references rather than earned campaigns.

## Battery-powered remote startup

Deliver normal `Robot` Items; there is no robot commissioning step. Ten charged robots can commission a first group of 100 solar arrays without an existing power source. Include the recipe's steel, copper and electronics. Then expand in smaller waves: the robots recharge automatically from spare power. The robot inspector shows pooled kWh, while inventory shows full, empty and at most one partial robot. No manual charging orders are needed.

Tanks also normalize to full/empty/one remainder per design and species. Do not rely on keeping several separate partial tanks in one pool. The [Mars campaign](playthroughs/mars-robot-charge/README.md) uses full Cinderburn oxygen modules for descent-fuel cargo and bulk cryogenic vessels for departure fuel. Exact manifests still select real whole Items.

## Funding expansion

The global header shows current orbital-business receipts. The Earth suppliers panel breaks out AI and internet fleets and their daily income. Deploy the whole satellites to a qualified operating orbit; keeping them in Earth inventory earns nothing. There is no shared income ceiling. Use proceeds to grow factories, robots, ships, boosters, pads and refurbishment capacity, and replace satellites before their five-year retirement. Income rates are provisional MVP assumptions; costs are separate.

For the current 7-day flight/14-day refurbishment cycle, three ships need about two refurbishment bays to sustain their full rate. More launch pads alone cannot remove a workshop bottleneck.

## Play navigation revision (December 8)

- Open Play → Map: solar delta-v overview links to the Earth and Mars system maps. The cislunar chart must not contain Mars. Other systems remain available under All systems; unmodeled transfers have no invented delta-v.
- Open Earth surface: landfill trash is hidden with other natural/background stock. Toggle natural inventory to show it.
- Click a stocked Item: this navigates to its own detail page. The back button returns to the location inventory. Automatic process ordering belongs here.
- Routes initially lists schedules and flights, including empty states. Create route asks priority cargo versus destination stock targets. Only then fill cargo; then choose departure behavior. One-time excursion is separate. The code-defined Mars prefill copies values into the destination-target form.
- Processes initially lists work and standing instructions. Create process opens a form. Equipment and dependency-graph shortcuts also open the appropriate form directly.
- Confirm periodic simulation updates retain button hover/focus and open details.

These flows have compile/static regression coverage; visual browser playtesting remains required. No development server was started by the implementation agent.

## Global-list and mission checks

- Routes and Processes show entries from multiple locations in table columns, with no working-location selector. Select a location only after opening a creation form.
- Processes distinguishes queued/in-progress batches from automatic recipes and standing instructions; confirm waiting reasons and disabled-future-batch status. Configure opens the actor at the correct location.
- A fresh Play session runs automatically. Pause manually, visit Library and return: the manual pause should remain. Run, visit Library and return: active play should resume without earning time while outside Play or hidden.
- Earth has supplied NASA packages with explicit dollar rewards and delivery destinations. Mars orbit initially has no matching missions. Moving a real package there makes its mission relevant locally.
- Gas retained for a reserve or queued feed needs storage; vented surplus does not. Surface releases join the finite atmosphere inventory.
