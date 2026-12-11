# Equipment specification audit

One row per working equipment identity. Broken forms inherit physical composition but provide no working capacity. Build and operating recipes execute through the runtime where supported. Numerical engineering remains provisional. See [runtime references](runtime-reference.md) and [current implementation](AGENT-START.md); passing a game reference is not real-world hardware validation.

| Item | Scope | Stock unit | Build process | Hosted processes | External profile | Remaining specification |
|---|---|---|---|---:|---|---|
| battery | beginner | kg | yes | 0 | — | Storage/discharge rating only; charge/discharge process, efficiencies and dispatch not defined. |
| robot | beginner | 500 kg/unit | yes | 0 | — | Fixed 500 kg BOM includes 120 kg batteries and 60 kg power electronics/motors. Eight-hour usable battery; 2 kW average charging demand per active robot. Active-use wear/repair execute; battery chemistry, cycle aging and detailed duty remain provisional. |
| service-robot | beginner | 500 kg/unit | yes | 0 | — | Protected support and reanimation allocate real units; active-use wear/repair execute. Service productivity remains provisional. |
| factory | beginner | 10,000 kg/unit | yes | 66 | — | Construction rules present; validate rates and occupancy across differently sized batches. |
| excavator | beginner | 5,000 kg/unit | yes | 0 | — | Handling and haul descriptor only; avoid adding an extraction inventory. Specify physical hauling duty. |
| separator | beginner | 10,000 kg/unit | yes | 0 | — | Rated capability but no hosted separation process. Specify an actual useful operation or remove the equipment. |
| refinery | beginner | 50,000 kg/unit | yes | 146 | — | Generic 90% recovery and mineral splitting are balanced placeholders, not validated chemistry/energy. |
| chemical-plant | beginner | 20,000 kg/unit | yes | 13 | — | Stoichiometric operations present; phase changes, feed grade, energy and reaction rates need calibration. |
| chip-fab | beginner | 1,000,000 kg/unit | yes | 1 | — | Single electronics mixture omits real fabrication chain; choose documented abstraction and plausible throughput. |
| solar-array | beginner | kg | yes | 0 | — | Averaged sunlight, calendar wear and support replacement execute. No eclipse/battery dispatch simulation. |
| vacuum-pv-fabricator | mvp | 8,000 kg/unit | yes | 1 | — | Vacuum-only chamberless PV process executes with an 8 t fixed BOM. Enclosure omission, fabrication chain, rate and energy remain provisional game engineering. |
| radiator | beginner | kg | yes | 0 | — | Fixed W/kg ignores temperature/environment envelope; heat rejection must be valid at the installation. |
| robot-repair-factory | beginner | 10,000 kg/unit | yes | 2 | — | Robot repair executes; support references cover startup, reserves and replacement through 7,601 days. |
| repair-unit | beginner | 10,000 kg/unit | yes | 9 | — | Executes tank transfers and whole-Starhauler refurbishment; generic arbitrary-equipment repair is not automatic. |
| depot | beginner | 100,000 kg/unit | yes | 0 | — | Legacy depot descriptor retained. Real gas storage now uses counted tank designs; thermal loss remains deferred. |
| exploration-probe | beginner | 1,000 kg/unit | yes | 0 | — | Three supplied NASA packages retain provenance. Lunar deliveries execute; Saturn trajectory remains unavailable. |
| internet-satellite | beginner | 1,000 kg/unit | yes | 1 | — | Whole LEO unit earns capped modeled information revenue; lifetime and broken forms execute. |
| ai-compute | mvp | kg | yes | 0 | — | Construction/recovery component only. Whole fixed-purpose ai-satellite operates in qualified orbits. |
| scientific-compute | mvp | kg | yes | 0 | — | Construction/recovery component only. Whole question-satellite accumulates dedicated work. |
| information-hub | beginner | 16,000 kg/unit | yes | 1 | — | Local operation exists; useful delivered information, consumers and range semantics need definition. |
| mass-driver | mvp | 10,000,000 kg/unit | yes | 0 | — | Moon-equator → LLO executes with launch energy, acceleration, package mass and insertion fuel. Other targets unavailable. |
| launch-pad | beginner | 10,000,000 kg/unit | yes | 0 | — | Shared pad cadence, booster/ship loading and 7-day recovery envelope execute; launch envelope remains provisional. |
| flight-computer | mvp | 350 kg/unit | yes | 0 | — | Discrete spacecraft component with explicit construction/recovery. Component allocation preserves the parent dry mass and composition; detailed performance, assembly labor and reliability remain provisional. |
| starhauler-lox-tank | mvp | 20,000 kg/unit | yes | 0 | — | Discrete empty propulsion tank module; fixed species capacity and shell composition. Allocated from the parent dry-mass budget; structure and thermal control remain first-pass assumptions. |
| starhauler-methane-tank | mvp | 12,000 kg/unit | yes | 0 | — | Discrete empty propulsion tank module; fixed species capacity and shell composition. Allocated from the parent dry-mass budget; structure and thermal control remain first-pass assumptions. |
| starhauler-engine-cluster | mvp | 21,500 kg/unit | yes | 0 | — | Discrete spacecraft component with explicit construction/recovery. Component allocation preserves the parent dry mass and composition; detailed performance, assembly labor and reliability remain provisional. |
| starhauler-airframe | mvp | 63,000 kg/unit | yes | 0 | — | Discrete spacecraft component with explicit construction/recovery. Component allocation preserves the parent dry mass and composition; detailed performance, assembly labor and reliability remain provisional. |
| starbarge | beginner | 120,000 kg/unit | yes | 0 | craft | Displayed as Starhauler. Exact manifests, launch/return, quotes and 14-day whole-craft refurbishment execute. |
| booster-lox-tank | mvp | 35,000 kg/unit | yes | 0 | — | Discrete empty propulsion tank module; fixed species capacity and shell composition. Allocated from the parent dry-mass budget; structure and thermal control remain first-pass assumptions. |
| booster-methane-tank | mvp | 20,000 kg/unit | yes | 0 | — | Discrete empty propulsion tank module; fixed species capacity and shell composition. Allocated from the parent dry-mass budget; structure and thermal control remain first-pass assumptions. |
| booster-engine-cluster | mvp | 49,000 kg/unit | yes | 0 | — | Discrete spacecraft component with explicit construction/recovery. Component allocation preserves the parent dry mass and composition; detailed performance, assembly labor and reliability remain provisional. |
| booster-airframe | mvp | 92,500 kg/unit | yes | 0 | — | Discrete spacecraft component with explicit construction/recovery. Component allocation preserves the parent dry mass and composition; detailed performance, assembly labor and reliability remain provisional. |
| booster | beginner | 200,000 kg/unit | yes | 0 | — | Retained physical booster occupies the committed launch/recovery cycle; profile is a fixed staged envelope. |
| cinderburn-lox-tank | mvp | 300 kg/unit | yes | 0 | — | Discrete empty propulsion tank module; fixed species capacity and shell composition. Allocated from the parent dry-mass budget; structure and thermal control remain first-pass assumptions. |
| cinderburn-metal-hopper | mvp | 200 kg/unit | yes | 0 | — | Discrete spacecraft component with explicit construction/recovery. Component allocation preserves the parent dry mass and composition; detailed performance, assembly labor and reliability remain provisional. |
| cinderburn-thruster | mvp | 200 kg/unit | yes | 0 | — | Discrete spacecraft component with explicit construction/recovery. Component allocation preserves the parent dry mass and composition; detailed performance, assembly labor and reliability remain provisional. |
| cinderburn-guidance | mvp | 300 kg/unit | yes | 0 | — | Discrete spacecraft component with explicit construction/recovery. Component allocation preserves the parent dry mass and composition; detailed performance, assembly labor and reliability remain provisional. |
| cinderburn | beginner | 1,000 kg/unit | yes | 0 | craft | Driver package carries Al/LOX insertion fuel; spent stage remains broken hardware at LLO. |
| frostfire-lox-tank | mvp | 2,000 kg/unit | yes | 0 | — | Discrete empty propulsion tank module; fixed species capacity and shell composition. Allocated from the parent dry-mass budget; structure and thermal control remain first-pass assumptions. |
| frostfire-hydrogen-tank | mvp | 4,000 kg/unit | yes | 0 | — | Discrete empty propulsion tank module; fixed species capacity and shell composition. Allocated from the parent dry-mass budget; structure and thermal control remain first-pass assumptions. |
| frostfire-engine | mvp | 5,500 kg/unit | yes | 0 | — | Discrete spacecraft component with explicit construction/recovery. Component allocation preserves the parent dry mass and composition; detailed performance, assembly labor and reliability remain provisional. |
| frostfire-airframe | mvp | 6,750 kg/unit | yes | 0 | — | Discrete spacecraft component with explicit construction/recovery. Component allocation preserves the parent dry mass and composition; detailed performance, assembly labor and reliability remain provisional. |
| frostfire | beginner | 20,000 kg/unit | yes | 0 | craft | Coupled chemical routes, explicit capture/landing, tanks and thrust checks execute. Long-duration thermal losses and detailed turnaround need refinement. |
| sol-invictus-lox-tank | mvp | 5,000 kg/unit | yes | 0 | — | Discrete empty propulsion tank module; fixed species capacity and shell composition. Allocated from the parent dry-mass budget; structure and thermal control remain first-pass assumptions. |
| sol-invictus-electric-drive | mvp | 10,000 kg/unit | yes | 0 | — | Discrete spacecraft component with explicit construction/recovery. Component allocation preserves the parent dry mass and composition; detailed performance, assembly labor and reliability remain provisional. |
| sol-invictus-airframe | mvp | 5,000 kg/unit | yes | 0 | — | Discrete spacecraft component with explicit construction/recovery. Component allocation preserves the parent dry mass and composition; detailed performance, assembly labor and reliability remain provisional. |
| sol-invictus | mvp | 40,000 kg/unit | yes | 0 | craft | Electric profile exists; validate low-thrust trajectories and power after illumination/distance. |
| scoop-diver | mvp | 2,435,910 kg/unit | yes | 0 | — | Finite selective capture executes. Output is derated against integrated solar/cooling; orbit-density evolution remains unmodeled. |
| food-bioreactor | beginner | 40,000 kg/unit | yes | 2 | — | Balanced integrated growth; biological seed support and food/rate/energy calibration required. |
| hibernation-chamber | beginner | 1,000 kg/unit | yes | 6 | — | Supported whole transit berths retain people, power and cooling. Hibernation is explicitly fictional. |
| reanimation-chamber | beginner | 2,000 kg/unit | yes | 3 | — | Actual Mars admission is reserved before embarkation; reanimation uses hardware, medical inputs and time. |
| plasma-arc-plant | beginner | 50,000 kg/unit | yes | 100 | — | Balanced ideal recovery; energy/separation, hot forms and realistic complete recovery cycle unresolved. |
| civil-services-complex | beginner | 1,000,000 kg/unit | yes | 1 | — | Closed support executes material circulation and replacement; service basket and perfect recovery remain abstractions. |
| minimal-habitat | beginner | 111,500 kg/unit | yes | 1 | — | Quality/volume rules retained; ordinary reference uses standard habitats. No independent minimalist installation preset. |
| standard-habitat | beginner | 557,500 kg/unit | yes | 1 | — | Contained support with startup reserves and maintenance executes at Earth/Mars; conservative reference, not a settlement optimization. |
| palace-habitat | mvp | 5,575,000 kg/unit | yes | 1 | — | Preference-preserving Earth support compiler includes palace demand and replacement. |
| gas-vessel | mvp | 100 kg/unit | yes | 0 | — | Counted 1 m³ shell, exact species/fill variants. Pressure/temperature/capacity are explicit first-pass estimates. |
| cryo-vessel | mvp | 1,000 kg/unit | yes | 0 | — | Counted 100 m³ transport shell and exact fills. Cryogenic losses are deferred rather than emitted as loose gas. |
| industrial-vessel | mvp | 100,000 kg/unit | yes | 1 | — | 10,000 m³ modular shell, closure includes gas throughput, empty reserves and shell replacement. |
| reservoir | mvp | 50,000,000,000 kg/unit | yes | 0 | — | 1 km low-pressure reservoir with 50 Mt shell. Physical pressure-rig qualification is required; real engineering remains speculative. |
| refurbishment-bay | mvp | 100,000 kg/unit | yes | 1 | — | One whole craft, 120 kg replaced material and equal residue, 14 days, shared power and construction occupancy. |
| ai-satellite | mvp | 10,000 kg/unit | yes | 0 | — | 10 t fixed-purpose whole unit, internal 201 kW demand, arrays/radiators, finite commercial market and lifetime. |
| question-satellite | mvp | 10,000 kg/unit | yes | 0 | — | 10 t fixed-purpose whole unit; 10^15 useful ops/s within the specified solar envelope. Workload is fictional. |
| worn-starbarge | mvp | 120,000 kg/unit | no | 0 | — | Same dry mass and composition as Starhauler; unavailable for flight until the whole-craft operation completes. |
