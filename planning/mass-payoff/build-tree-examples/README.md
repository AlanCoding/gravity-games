# Mass Payoff — four example build trees

Shareable snapshots of the implemented automatic construction model, December 6, 2026.

**Open [index.html](index.html)** for the illustrated gallery. It embeds all diagrams and works offline as a single file. Use the print button for a four-page landscape handout. For chat, slides or email, share an individual PNG; SVG stays sharp at any size. Each Markdown file includes a text tree, recipe order, starting fixture, assisting machinery and exact material ledger.

| Example | What it demonstrates | Simulated time | Files |
|---|---|---:|---|
| 1. A robot, starting with Moon rock | The builder follows the mineral chain automatically and keeps every surplus and coproduct. | 1.6 days | [Markdown](01-lunar-robot.md) · [SVG](01-lunar-robot.svg) · [PNG](01-lunar-robot.png) |
| 2. No factory? Build that first. | Assisting assets can be built inside the solution. They remain on site after the target is finished. | 11 days | [Markdown](02-build-the-factory.md) · [SVG](02-build-the-factory.svg) · [PNG](02-build-the-factory.png) |
| 3. Frostfire, one component at a time | Provide any finished component you already own; the builder only expands the missing branches. | 10 days | [Markdown](03-frostfire.md) · [SVG](03-frostfire.svg) · [PNG](03-frostfire.png) |
| 4. Sol Invictus carries its own power | Installed spacecraft power is part of the construction formula. Local MW cannot replace those components. | 13 days | [Markdown](04-sol-invictus.md) · [SVG](04-sol-invictus.svg) · [PNG](04-sol-invictus.png) |

## Reading these trees

- Read ingredients from right to left toward the finished Item.
- Solid branches are consumed ingredients. Dashed branches build machinery that is reused.
- Leaves are already supplied stock, not a claim that an Item has no deeper manufacturing recipe.
- “Natural at this location” is a location annotation, independent of whether a recipe consumes or reuses an Item. The same recipes use mined, manufactured or delivered stock. Lunar anorthite starts in the ordinary inventory; other fixture additions are disclosed.
- Each spacecraft is dry. Empty propulsion tanks and fixed onboard systems belong to its formula; journey fuel is separate.
- Working site tools, builders, power and cooling are listed separately. They do not become spacecraft components.
- The automatic builder tries valid local alternatives; these are four concrete solutions, not a unique or universally optimal tree.

## Verification and regeneration

Run from the repository root:

```sh
npx vite-node tools/mass_payoff_build_trees.ts
python tools/mass_payoff_build_tree_exports.py
```

This derives all quantities from the current catalog and actual construction solver, runs each ordered queue to completion, verifies the expected output, checks exact whole-world and construction-ledger mass conservation, and validates loading the resulting save. It regenerates the Markdown, SVG, HTML and [machine-readable example data](examples.json). The Python export command uses ImageMagick to render PNGs from the SVGs and package the complete ZIP. Run both commands after changes.

All four examples completed with **0 micrograms of mass error**. Diagram values may be rounded (non-terminating material quantities are marked ≈); the Markdown ledger and JSON retain exact decimal quantities. Recipe times and component budgets are provisional game content. The example fixtures do not demonstrate a complete campaign from starting funds.

The single HTML file is the easiest self-contained share. The ZIP bundle includes every diagram and detailed Markdown file.
