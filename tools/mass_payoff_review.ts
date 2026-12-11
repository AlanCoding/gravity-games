import {operatingUses} from '../src/games/mass-payoff/data/construction-power';
import '../src/games/mass-payoff/runtime/register';
import { atmospheres } from '../src/games/mass-payoff/data/atmospheres';
import { writeFileSync } from 'node:fs';
import { items,recipes } from '../src/games/mass-payoff/data/catalog';
import { bodies } from '../src/games/mass-payoff/data/bodies';
import { minerals } from '../src/games/mass-payoff/data/minerals';
const root=new URL('../planning/mass-payoff/',import.meta.url);
const number=(n:number)=>Number(n.toPrecision(6)).toLocaleString('en-US',{maximumFractionDigits:6});
const label=(id:string)=>items[id]?.name??id.replace(/-/g,' ');
const stock=(s:Record<string,number>)=>Object.entries(s).map(([id,q])=>`${number(q)} ${items[id].discrete?'units':'kg'} ${label(id)}`).join('; ');
const uses=(r:typeof recipes[number])=>operatingUses(r).map(use=>use.kind==='use-item'?`${number(use.quantity)} ${items[use.item].discrete?'units':'kg'} ${label(use.item)} (in use)`:`${use.function}: ${number(use.amount)} ${use.unit}`).join('; ')||'none';
let recipeText=`# Recipe reference

Each row describes one batch. Rates scale with installed equipment and available feed, power and cooling. Discrete outputs complete as whole units. Element requirements accept any pure form, including combinations; material outputs name a specific physical form; function outputs supply a flow or occupied capacity only while operating. Exact-form inputs remain exact. Equipment in use stays in inventory but is unavailable to other jobs while allocated. Functional capacity can come from any eligible local provider; listed rates apply throughout the batch. Figures are provisional engineering estimates. Gas quantities denote material contents: non-atmospheric storage and process execution must resolve them through [empty/full/partial tank variants](containers-and-inputs.md), retaining shell mass. Start with [recipes, functions and equipment in use](recipe-functions.md), then [the mineral and processor walkthrough](minerals-and-processors.md).

- [Mineral and chemical processing](#mineral-and-chemical-processing)
- [Living systems and services](#living-systems-and-services)
- [Equipment construction](#equipment-construction)
- [Material recovery](#material-recovery)
`;
const living=(r:typeof recipes[number])=>!!r.subjectItem||r.emits.length>0||/^(grow-|hibernate-|reanimate-)/.test(r.id);
for(const [heading,group] of [
  ['Mineral and chemical processing',recipes.filter(r=>!r.id.startsWith('build-')&&!r.id.startsWith('recycle-')&&!r.id.startsWith('repair-')&&!r.id.startsWith('plasma-arc-')&&!living(r))],
  ['Living systems and services',recipes.filter(living)],
  ['Equipment construction',recipes.filter(r=>r.id.startsWith('build-'))],
  ['Material recovery',recipes.filter(r=>r.id.startsWith('recycle-')||r.id.startsWith('repair-')||r.id.startsWith('plasma-arc-'))],
] as const){
  recipeText+=`
## ${heading}

| Recipe | Inputs | Outputs | Items in use and required functions | Batch time |
|---|---|---|---|---|
`;
  for(const r of group)recipeText+=`| ${r.id}${r.subjectItem?` (per ${label(r.subjectItem)})`:''} | ${[stock(r.inputs),...Object.entries(r.elementInputs).map(([el,kg])=>`${number(kg)} kg ${el} (any pure form)`)].filter(Boolean).join('; ')} | ${[stock(r.outputs),...r.emits.map(e=>`${e.function}: ${number(e.amount)} ${e.unit} while operating`)].filter(Boolean).join('; ')} | ${uses(r)} | ${number(r.durationSeconds/3600)} h |\n`;
}
writeFileSync(new URL('recipe-reference.md',root),recipeText);
let bodyText=`# Body mineral inventories

Every modeled extraterrestrial body has one finite initial mass divided among named minerals, native elements, ices or atmospheric species. The entire inventory can be depleted. Each location has one inventory containing both its starting minerals and any later arrivals or products. Processors consume these entries directly. Earth is excluded from whole-body initialization. The Moon retains its two explicit locations: its solids are provisionally divided equally between equator and pole, with water ice assigned to the pole; no mass is shared or duplicated.

Body masses use published estimates or GM-derived estimates at the stated precision. Mineral proportions below are **provisional whole-body models, not measured mineral censuses**. Exact kilogram totals are accounting precision, not observational certainty. Gas and ice inventories are identified as such rather than mislabeled as minerals. All species have elemental compositions.

## Bodies

| Body | Full initial mass (kg) | Mass provenance |
|---|---|---|
`;
for(const b of bodies)bodyText+=`| ${b.name} | ${b.initialMassKg.toLocaleString('en-US')} | [Source](${b.massSource}); ${b.massNote} |\n`;
bodyText+='\n## Mineral and volatile definitions\n\n| Species | Formula | Phase | Elemental mass fractions |\n|---|---|---|---|\n';
for(const m of minerals)bodyText+=`| ${m.name} | ${m.formula} | ${m.phase} | ${Object.entries(m.composition).map(([el,f])=>`${el}: ${number(f*100)}%`).join('; ')} |\n`;
for(const b of bodies){
 bodyText+=`\n## ${b.name}\n\n| Location | Material form | Initial mass (kg) | Fraction of body |\n|---|---|---|---|\n`;
 for(const [locationId,stock] of Object.entries(b.initialInventoryByLocation))for(const [id,kg] of Object.entries(stock))bodyText+=`| ${locationId} | ${label(id)} | ${kg.toLocaleString('en-US')} | ${(Number(kg)/Number(b.initialMassKg)*100).toPrecision(6)}% |\n`;
}
bodyText+='\n## Planetary atmospheres\n\nAll eight planets have finite gas accounts. See [atmospheric inventories](atmospheres.md) for composition, mass provenance and scoop assumptions. For bodies listed above, atmospheric mass is already included in the total, not added again.\n';
writeFileSync(new URL('body-inventories.md',root),bodyText);
console.log(`Wrote ${recipes.length} recipe rows and ${bodies.length} complete body inventories.`);

let atmosphereText=`# Planetary atmospheres

Each of the eight planets has a finite atmospheric inventory at an accounting location. These are not spacecraft destinations. Scoop operations transfer each captured species into compatible tank Items at the collecting craft's location; source gas is debited once and shell mass is retained. Aerostat missions are post-MVP. Earth surface has no mineable natural minerals; its landfill and retired industrial scrap are ordinary recyclable Items.

The gas mixtures are representative scoop-layer proxies. Exact operating altitudes, ionization/dissociation, density profiles, collection efficiencies and mission hardware remain engineering inputs. No bulk composition table is claimed to be a validated scoop-altitude measurement. Atmospheric mass and collection rate are separate quantities.

For each non-Earth planet, atmosphere plus remaining planetary inventory sums exactly to the published full body mass. Gas-giant envelope fractions and deep interior compositions are explicitly rough scenario models, not measured mass budgets. Earth has only the atmospheric account; no mineable interior is initialized.

| Planet | Atmospheric budget (kg) | Budget status | Mass/composition reference |
|---|---|---|---|
`;
for(const a of atmospheres)atmosphereText+=`| ${a.label} | ${a.initialMassKg.toLocaleString('en-US')} | ${a.massStatus} | [Source](${a.source}) |\n`;
for(const a of atmospheres){
 atmosphereText+=`\n## ${a.label}\n\n${a.note} ${a.compositionBasis}\n\n| Gas | Initial mass (kg) | Mass fraction |\n|---|---|---|\n`;
 for(const [id,kg] of Object.entries(a.initialInventoryKg))atmosphereText+=`| ${label(id)} | ${kg.toLocaleString('en-US')} | ${number(Number(kg)/Number(a.initialMassKg)*100)}% |\n`;
}
atmosphereText+='\n## Depletion and later missions\n\nThere is no automatic atmospheric refill. EarthEconomy can explicitly emit CO2 into the existing Earth gas account through its unique terrestrial-source exception; realistic net trends additionally need atmospheric sinks and oxygen/carbon bookkeeping. Depleting a species constrains collection; source transfers and any returned gas must be recorded explicitly. A remaining interior inventory is not a second copy of the atmospheric gas and does not silently replenish it. Density and composition changes require updated scoop performance. Mercury is an extremely tenuous exosphere, not a useful Earth-like atmosphere. Aerostat missions may later add actual operating locations and transfer routes without copying these gas stocks.\n';
writeFileSync(new URL('atmospheres.md',root),atmosphereText);
