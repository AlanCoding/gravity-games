# Gameplay and UX

## Main game navigation

**Transport · Processors · Inventories / Locations · Blueprints · Endings**

Use a compact, text-based workbench. Proposed default: open the selected location on **Activities**, showing owned Items with intrinsic actions, including equipment already assigned to schedules. Keep **All inventory** and **Composition** beside it. Transport and Processors remain global views of the same instructions. See [Item-first transport](transport-flow.md). Date, pause, speed buttons and save status remain persistent. Show global cash until EarthEconomy is retired; then remove the money counter. No progress-achievement system in the MVP. Multiple ending records remain separate from optional future progress achievements.

## Transport: the principal early-game interaction

The player selects a transport craft at its actual location, then creates an excursion or a named service from a preset or custom itinerary. The global New service entry first asks for that same origin and equipment. A service is a control mechanism, not a physical object. Creating, editing or deleting its definition neither buys nor creates nor destroys inventory. Selecting a desired fleet count is configuration; actual vehicle allocation happens at dispatch.

Each row shows service name, origin/destination, craft type, requested count, payload instructions, one progress bar, a **Fly once** button, and a **Manual / Automatic** switch. Expand a row for individual flights when several are underway. Manual flight and automatic flight use the same dispatch/validation function. An auto service repeats when craft, fuel, payload, departure window and destination capture are ready; it never bypasses constraints.

```text
2027-02-03     [Pause] [1×] [10×] [100×]       $4.8B    Saved
Transport  |  Processors  |  Inventories  |  Blueprints  |  Endings

[New service]
Commercial launch      Earth → LEO → Earth       StarBarge ×1
[████████░░░░░░░░]  Returning · 2.1 days remaining
[Fly once]  [Automatic: off]  [Details]  [Delete]

Satellite deployment   Earth → LEO → Earth       StarBarge ×1
[░░░░░░░░░░░░░░░░]  Ready · 100 satellites
[Fly once]  [Automatic: on]   [Details]  [Delete]
```

Ready and waiting are explicit states rather than pretend progress. Show the current flight phase: loading, outbound transit, unloading/capture, return, refurbishment. The bar represents elapsed simulated time in the current planned cycle; name the phase and remaining time. When parallel flights differ, use a compact aggregate bar with “3 underway; next arrival in …” and expandable flight rows.

Initial route presets: commercial customer launch, satellite deployment, lunar freight. Later presets: polar supply, nitrogen/oxygen pickup, mass-driver delivery to a selected orbital store. A preset fills instructions; it does not grant equipment, unlock destinations, or guarantee physical feasibility. Every dispatch must pass physical mission validation. Cargo and propellant are solved together; a fixed launch-envelope preset and a variable-load transfer model expose the same journey preview.

### Dispatch and deletion contract

1. Editing a definition changes no physical state. It affects future flights only.
2. Dispatch validates the itinerary, both propellants separately, actual fleet availability, payload, arrival/capture and environmental compatibility. It requires fuel for the complete segment to the next explicit refueling stop, and identifies any later legs waiting on destination supply. It then atomically reserves/debits stock and creates an independent mission manifest.
3. Missions own in-transit inventory; service definitions never own it. Multiple services compete for the same available physical fleet using the ordinary priority rules.
4. Deleting a service prevents new dispatches. Already launched flights complete their committed itinerary, including return/refurbishment. They remain visible in an **Unassigned flights** section and in inventories. A missing service ID must never destroy a mission or its payload.
5. Completed craft and cargo remain at their actual locations even after deletion. No refund, teleportation, vehicle despawn or cancellation of physical travel.
6. Saving preserves service configuration and independent missions. UI selection and collapsed rows are separate presentation state.

An **Excursion** sends one craft to a destination without creating a persistent service row. It uses the same loading, propulsion, arrival and inventory rules. Its active flight survives the temporary control definition and leaves the craft at the destination.

**NASA contracts** pay once for fixed exploration deliveries or operating lunar-base capabilities. Payloads can ride alongside other cargo, then use separately supplied transfer and capture hardware. Payment occurs only at the specified final state. See [excursions and contracts](excursions-and-contracts.md).

## Processors: a second, similar screen

Processor rows correspond to real installed smelters, separators, factories and other equipment. They normally run continuously when inputs, power and output instructions permit. No repeated push-to-process button. Show equipment count, selected recipe, utilization, output/day, priority, pause and the immediate limiting factor. A processor has an equipment-limited rate and consumes local feed; when the feed runs out, production stops. There is no maintain-stock target control.

A processor row cannot manufacture equipment by merely being added to the screen. The equipment must already exist. Pausing or removing a processing instruction leaves the physical plant and its materials intact. Parallel processing must not allocate the same plant throughput twice.

Early game exposes this tab but is primarily transport. Lunar industry later makes these rows central: moving a slider or changing a priority reallocates actual equipment, input minerals and power, not an abstract income multiplier.

## Inventories and locations

Use location selection and inventory tables. Show available/reserved/in-process/in-transit/damaged states, mass and net rates. A satellite is a whole integer unit. Its recipe defines its components and its operational model is self-contained; installed satellites do not expose loose arrays/electronics or draw those capabilities again from a location bus. Only explicit scrapping/recycling turns it into other stocks.

At each location, show one inventory containing starting minerals, delivered equipment, process intermediates, products and waste. Processors consume its entries directly. Filters may group material forms for readability, but do not create separate stocks or mining-transfer steps. Display pure-element recipe requirements with the eligible forms and quantities available; each form remains its own item. Every body can be fully depleted. Earth starts with existing landfill, people, EarthEconomy and company equipment; its natural mineral mass is unavailable. Purchases come through EarthEconomy's exceptional source rule. Atmospheric harvesting is a conserved transfer from the finite, non-travel Earth-atmosphere location.

Orbital destinations include LLO, Earth–Moon L1, L4, L5, and LEO. Permit enormous accumulating inventories; no arbitrary destination-storage cap or requirement that exports match local consumption. Cryogenic storage, flight capture, stationkeeping and transport throughput still have physical requirements. Display delivered cargo only after insertion/capture succeeds, not when the trajectory merely crosses the destination region.

## Expected progression

1. **Operate flights:** deliver commercial satellite Items or deploy fixed-recipe satellites; reuse craft and watch cycle progress. Manual action transitions naturally to automated services.
2. **Buy seed industry:** import machines to the Moon or Mars, then let processors transform the minerals already there. Show the supply chain in physical units.
3. **Replace imports:** aluminum/oxygen cannot supply every component. Polar hydrogen and carbonaceous resources become valuable because of actual manufacturing requirements. This is the core expansion mechanism.
4. **Scale lunar export:** a driver may initially be underfed by *lunar* production, but the player may stockpile any delivered mass in target orbits. A driver doesn't require a local customer or immediate downstream use.
5. **Add nitrogen supply:** the scoop is an expected midgame project. Nitrogen is its strategic distinguishing output; oxygen remains a useful coproduct. Lunar oxygen export is not an equivalent nitrogen source. The existing approximate output split is not a detailed selective-harvesting model.
6. **Expand when useful:** no need to make Mars or every asteroid compelling early. Let resource composition, available transport, eventual shortages and chosen endings motivate expansion. Progress achievements can come later, outside MVP.

## Cash, launch supply and refurbishment

Cash purchases shortcut most production recipes, especially the initial company bootstrap and NASA exploration and lunar-base contracts. The output is still physical inventory at its delivery location. Early income can appear to be the main objective, while the long-run game becomes equipment producing more equipment until solar-system material stocks are consumed.

Earth launch operations use local methane and LOX first. A schedule can enable **Buy missing input if available** for either material; an excursion shows the same one-time quote. The purchase occurs only for a feasible departure and an actual local offer. No regular Earth payment or free tank refill is required. Higher launch rates come from more physical fleet/pad/refurbishment capacity and available inputs. Gas storage uses empty/full/partial tank Items; see [containers and input purchases](containers-and-inputs.md).

StarBarge refurbishment is one aggregate service/recipe for a whole craft. Initially it can be bought on Earth; local equipment eventually performs it in space. No heat-tile or subcomponent maintenance screens. An Earth-only initial refurbishment phase is provisional.

## Calendar, power and records

Start January 1, 2027. Use realistic modeled construction, replication and transportation rates to produce roughly achievable ending dates. Speed controls shorten wall-clock waiting only. Solar power uses averaged illumination; do not add day/night scheduling gameplay. Dedicated answer satellites can compute the Answer to the Ultimate Question of Life, the Universe, and Everything anywhere, including a solar swarm or nuclear-powered outer-system sites. Their progress belongs only to 42, not a research tree.

Records belong to the overall Gravity Games integration. Do not add a Mass Payoff erase-all-records action.

## Equipment development

Capabilities come from inventory. AI satellites earn money from commercial workloads; answer satellites advance 42; their purposes cannot be toggled. Use whole-unit rows and show internal materials only through construction/recovery details.

Selected speculative hardware can expose a compact prototype program in its blueprint inspector: A/B/C/D designs, their physical parameters, and required predecessor tests. Early units may be functional but extremely heavy and inefficient; the final unit can be cheaper and lighter. Tests operate actual inventory. A completed test is knowledge, not material consumed by the successor recipe. This is not a progress-achievement ladder or a separate research-tree screen. See [prototype programs](prototype-programs.md) for minimal and later-phase scope.

## Inventory art and location portraits

Use small consistent item illustrations beside names and numeric columns, with larger art in the inspector and location header. Keep quantity, status, formulas and progress as text/vector UI, never baked into the SVG. Related forms and damaged states can share base art with clear badges. The simulation remains scalar and location-based; an illustration does not imply spatial placement. See [the asset plan](assets.md).

## Service designer and loading preview

```text
Route: Earth → LEO → Earth       Craft: StarBarge × 1
Launch: [When full | Every 1 day]       Mode: [Manual | Automatic]
Payload Items                       Priority       Per-flight cap
Commercial customer satellite       100            unlimited
Internet satellite                   10            unlimited

Available → Load: commercial 3 → 3; internet 120 → 40
Cargo: 100 / 100 tonnes              [Fly once]
```

This example assumes a validated 100-tonne payload allowance, a provisional 20-tonne commercial Item and a 1-tonne player satellite. Higher-priority cargo loads first; the remaining capacity fills with lower-priority selected Items. The inventory table, not an abstract order counter, supplies both quantities. Never split a whole satellite. A factory can outpace launch and leave a growing backlog at Earth.

The service's separate scheduling priority arbitrates shared craft and fuel. A per-flight cap limits a selected Item on that flight; it is not a maintained stock target. Preview the actual load before dispatch and show what remains waiting. “When full” and missed interval departures need the narrow decisions in [questions](questions.md).

The Answer ending stays hidden until completion, including its entry and art in the ending gallery. Ordinary computer-satellite blueprints can be reviewed without printing the eventual answer. EarthEconomy has an Item inspector showing support output, terrestrial waste/emissions and replacement coverage; no replacement slider or separate economic-management screen is required. Its retirement reveals the scrap in Earth inventory and removes money.

## Composition and linked Item exploration

Every location has Item-based and elemental mass pie charts. Click a slice or Hide to exclude it from the current view, expose trace components, and restore it from the page ignore list. Show visible/full/hidden mass; never mutate inventory. Avatars open Item inspectors with all producing/consuming/supporting processes, local material shortfalls, processor bottlenecks and transport schedules. Filled tank rows include contents and shell mass, with exact fill shown in the inspector. See [the composition explorer](composition-explorer.md). Human-support floors appear as protected quantities, not adjustable player targets.
