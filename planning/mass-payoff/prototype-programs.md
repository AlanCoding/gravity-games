# Inventory capabilities and physical prototype programs

## Design rule

Capabilities come from inventory. There is no research tree, generic science currency, skill-point purchase or civilization-level unlock schedule. Physical construction costs, equipment scale, inputs and operating requirements provide the ordinary progression constraints.

The one explicit exception is knowledge obtained by building and testing particular hardware. This is a small, local development program tied to that hardware family. It does not turn arbitrary computation, cash or elapsed time into transferable research points.

## Computing has dedicated purposes

- **AI satellites** perform commercial Earth-serving work, such as making memes, and earn money from finite markets.
- **Answer satellites** compute the **Answer to the Ultimate Question of Life, the Universe, and Everything** for the 42 ending.
- **Neural hardware**, in the corresponding later ending, supports manufactured biological minds.

These are distinct inventory identities and recipes, even if the player sees simple generic satellite rows. The purpose is fixed at construction. There is no mode switch between earning money and answering the Question. Reclaiming materials and manufacturing a different design is a physical conversion, not a capability toggle.

The 42 progress counter measures completed work on that one calculation. It is not a bank of science points and cannot buy designs, qualify prototypes, or accelerate fusion development. Answer satellites may contribute from different locations with the necessary physical power/cooling. Their aggregate output is credited to the same ending.

## Example: fusion designs A → B → C → D

All designs are visible from the start. A can be built when its physical requirements can be met. To construct B, the company must have completed A's specified test; C requires B's test; D requires C's test. A stage can require several physical units or operating trials if its engineering program warrants them. A/B/C/D are illustrative design identities, not settled numerical fusion designs.

Each design has its own construction bill, minimum unit mass, build duration, fuel, electrical requirements, useful output, heat rejection, maintenance and operating limits. Early prototypes may work yet have terrible specific performance, high operating costs, or huge construction mass. They are not merely tokens whose only function is to disappear into a progress bar.

D may be substantially **smaller, cheaper in mass, and more effective** than its predecessors. Do not impose increasing construction cost with design number. The capital barrier is the ability to commit sufficient machinery, material, power and time to development. It is not principally an amount of cash.

A completed C test is a knowledge prerequisite for constructing D; C is not a material ingredient in D. The built C unit remains physical inventory: operating, damaged, stored or recyclable. Record this distinction explicitly so conservation never silently consumes an entire reactor as “research.” Recovered C material can help build D through ordinary recipes, subject to recovery losses and processing costs.

## Minimal prototype program

Use a deterministic, short sequence for a hardware family that actually needs a development program. Do not require every equipment recipe to have prototype stages. Fusion is the motivating example; detailed fusion content depends on its engineering work.

1. Build the prerequisite design using the ordinary construction system.
2. Run a named qualification operation on one or more actual units. It consumes specified fuel, power and time and produces accounted exhaust/waste/damage, plus a persistent qualification record.
3. Allow the next design's construction recipe when its prerequisite qualification is present and its ordinary inputs/capacities are available.

Proposed minimal test criteria are operating duration and useful output under a defined load, expressed in physical units rather than “research points.” No random failure, abstract research lab, scientist assignment or prototype mini-game is required for the first form. Test values must be tied to the model rather than arbitrary waiting to force an ending date.

StarBarge begins as an established operational design in January 2027. Do not make the player repeat its development program. Initial company qualifications may represent already-completed development, while new speculative hardware families require their own tests.

## Qualification and conservation

- `PrototypeProgram`: ordered design IDs, test definitions and predecessor qualifications. Separate from the material recipe table.
- `QualificationTest`: applicable design, unit count, location/environment restrictions, operating requirements, completion criteria, and material/waste effects.
- `TestRun`: units reserved for the test, local inputs, accumulated operating time/output, and damage state. Units assigned to a test cannot simultaneously be assigned elsewhere unless their declared operating mode explicitly permits a shared output.
- `QualificationRecord`: program/design/test ID, completion date and evidence summary. Nonphysical metadata, not an item with invented mass. Repeated tests do not award spendable currency.
- `ConstructionRecipe.qualificationRequirements`: optional IDs checked alongside material/equipment prerequisites. A predecessor unit is not debited unless separately included as a genuine recyclable material input.

Default implementation proposal: qualifications are known company-wide and remain valid after a prototype is scrapped. Tests must actually be run; cash purchase of an untested prototype does not award knowledge. Cash can shortcut construction of a test unit where a corresponding Earth offer exists, but it cannot bypass a knowledge prerequisite or directly buy a qualification. These rules prevent the cash shortcut from erasing the physical development program.

## UI

Keep the prototype program in the equipment/blueprint inspector, beside recipe and operating parameters. Show “Requires: C load test completed” separately from “Materials missing.” A compact A/B/C/D comparison shows mass, output, efficiency, operating inputs and test state. Running tests appear as physical equipment operations with progress, not a research-tree screen.

The main screens remain Transport, Processors, Inventories, Blueprints and Endings. Prototype qualifications are neither endgame goals nor progress achievements. They are construction prerequisites with an engineering explanation.

## Later phases

Extend only where it adds useful physical decisions: test-unit fleets, alternative prototypes, destructive tests, measured reliability, design improvements and competing test budgets. Every failure leaves accounted hardware, debris, consumed fuel and waste. Reserve these features for later phases; avoid speculative statistical machinery in the minimal version.


## Nuclear salt-water propulsion: substantial physical development

The full-library NSWR concept requires a longer program than the minimal fusion example: **four stages with four distinct physical prototypes each** before mature construction is qualified. Stage A explores non-reacting feed/flow equipment, B subscale propulsion, C integrated thermal/propulsion hardware, and D full-duty vehicles. Completing a stage requires all four units' specified tests, then enables construction of the next stage's designs. Operating one unit repeatedly cannot satisfy a four-unit requirement.

Every unit has its own eventual composition, construction mass, operating inputs, output, wear and recovery. Units remain inventory after qualification; damage remains accounted. A cohort counter can represent identical test units at enormous scale, but qualification must track how many distinct units completed the specified duty. The mature design can be lighter and less expensive than its prototypes.

This is a concrete program outline in `data/library.ts`, not a runtime qualification system or a claim of real-world feasibility. Numerical loads, exposure durations, fuel/exhaust forms, prototype BOMs and performance are still missing and appear in the catalog audit. Prototype count is a provisional design proposal, not an engineering forecast. Other speculative families have named program placeholders; neither cash nor ordinary computing can bypass their eventual physical tests.
