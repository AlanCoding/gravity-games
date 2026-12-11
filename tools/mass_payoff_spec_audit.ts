import '../src/games/mass-payoff/runtime/register';
import {writeFileSync} from 'node:fs';
import {runtimeOffers} from '../src/games/mass-payoff/runtime/content';
import {items,recipes,locations,spacecraft,spacecraftBills,spacecraftTankSpecs,earthBootstrap} from '../src/games/mass-payoff/data/catalog';
import {validateCatalog} from '../src/games/mass-payoff/data/analysis';
import {itemProcesses,processHosts} from '../src/games/mass-payoff/data/process-index';
import {libraryConcepts,itemTier,inCatalogFilter} from '../src/games/mass-payoff/data/library';
const root=new URL('../planning/mass-payoff/',import.meta.url);
const working=Object.values(items).filter(i=>i.kind==='equipment'&&!i.id.startsWith('broken-'));
const construction=recipes.filter(r=>r.id.startsWith('build-'));
const recovery=recipes.filter(r=>/^(recycle-|recover-broken-|plasma-arc-)/.test(r.id));
const hostless=recipes.filter(r=>!processHosts(r).length);
const errors=validateCatalog();if(errors.length)throw new Error(errors.join('\n'));
const gaps:Record<string,string>={
  robot:'Active-use wear/repair defined; construction allocation and actual elapsed-use ledger pending.',
  'service-robot':'Work-function and repair defined; real concurrent service allocation pending.',
  factory:'Construction rules present; validate rates and occupancy across differently sized batches.',
  'vacuum-pv-fabricator':'Vacuum-only chamberless PV process executes with an 8 t fixed BOM. Enclosure omission, fabrication chain, rate and energy remain provisional game engineering.',
  excavator:'Handling and haul descriptor only; avoid adding an extraction inventory. Specify physical hauling duty.',
  separator:'Rated capability but no hosted separation process. Specify an actual useful operation or remove the equipment.',
  refinery:'Generic 90% recovery and mineral splitting are balanced placeholders, not validated chemistry/energy.',
  'chemical-plant':'Stoichiometric operations present; phase changes, feed grade, energy and reaction rates need calibration.',
  'chip-fab':'Single electronics mixture omits real fabrication chain; choose documented abstraction and plausible throughput.',
  'solar-array':'Peak/averaged output defined; lifetime/replacement and support reserves need runtime integration.',
  radiator:'Fixed W/kg ignores temperature/environment envelope; heat rejection must be valid at the installation.',
  battery:'Storage/discharge rating only; charge/discharge process, efficiencies and dispatch not defined.',
  'robot-repair-factory':'Balanced robot repairs exist; confirm utilization and startup spares.',
  'repair-unit':'Generic repair descriptor not a complete per-subject process. Reconcile with whole-craft refurbishment.',
  depot:'Capacity and load descriptor only; storage admission, cooling, boil-off and tank material forms pending.',
  'exploration-probe':'Whole payload exists; assign mission-specific package/capture requirements and communications duty.',
  'internet-satellite':'Whole unit with internal power/cooling; reconcile delivered information and market use without double-credit.',
  'ai-compute':'Component only; complete whole fixed-purpose AI satellite and operating process.',
  'scientific-compute':'Component only; complete whole dedicated computation satellite; no interchangeable purpose.',
  'information-hub':'Local operation exists; useful delivered information, consumers and range semantics need definition.',
  'mass-driver':'Launch descriptor exists; destination-specific capture, package, acceleration and throughput must close.',
  'launch-pad':'Launch cadence descriptor only; compile physical booster/ship turnaround and propellant occupancy.',
  starbarge:'Craft profile exists; launch stages, return, whole-craft refurbishment and receipt cases are incomplete.',
  booster:'Construction exists; separate flight profile, recovery and integrated launch timing missing.',
  cinderburn:'Craft profile exists; validate aluminum/LOX mixture, exhaust forms, insertion and retained spent stage.',
  frostfire:'Craft profile exists; validate cryogenic storage, landing/capture and reusable turnaround.',
  'sol-invictus':'Electric profile exists; validate low-thrust trajectories and power after illumination/distance.',
  'scoop-diver':'Reference mass/payoff exists; reconcile integrated power BOM, species capture and density depletion.',
  'food-bioreactor':'Balanced integrated growth; biological seed support and food/rate/energy calibration required.',
  'hibernation-chamber':'Conversion/preservation defined; validate occupied capacity and safe transport support.',
  'reanimation-chamber':'Conversion defined; preflight destination admission and support reservations missing.',
  'plasma-arc-plant':'Balanced ideal recovery; energy/separation, hot forms and realistic complete recovery cycle unresolved.',
  'civil-services-complex':'Balanced retained waste and service outputs; richness/rates and replacement demand provisional.',
  'minimal-habitat':'Volume/grade/operation defined; closed-support startup/reserve certificate pending.',
  'standard-habitat':'Volume/grade/operation defined; closed-support startup/reserve certificate pending.',
  'palace-habitat':'Volume/grade/operation defined; closed-support startup/reserve certificate pending.',
};
Object.assign(gaps,{
 robot:'Fixed 500 kg BOM includes 120 kg batteries and 60 kg power electronics/motors. Eight-hour usable battery; 2 kW average charging demand per active robot. Active-use wear/repair execute; battery chemistry, cycle aging and detailed duty remain provisional.',
 'service-robot':'Protected support and reanimation allocate real units; active-use wear/repair execute. Service productivity remains provisional.',
 'solar-array':'Averaged sunlight, calendar wear and support replacement execute. No eclipse/battery dispatch simulation.',
 'robot-repair-factory':'Robot repair executes; support references cover startup, reserves and replacement through 7,601 days.',
 'repair-unit':'Executes tank transfers and whole-Starhauler refurbishment; generic arbitrary-equipment repair is not automatic.',
 depot:'Legacy depot descriptor retained. Real gas storage now uses counted tank designs; thermal loss remains deferred.',
 'exploration-probe':'Three supplied NASA packages retain provenance. Lunar deliveries execute; Saturn trajectory remains unavailable.',
 'internet-satellite':'Whole LEO unit earns capped modeled information revenue; lifetime and broken forms execute.',
 'ai-compute':'Construction/recovery component only. Whole fixed-purpose ai-satellite operates in qualified orbits.',
 'scientific-compute':'Construction/recovery component only. Whole question-satellite accumulates dedicated work.',
 'mass-driver':'Moon-equator → LLO executes with launch energy, acceleration, package mass and insertion fuel. Other targets unavailable.',
 'launch-pad':'Shared pad cadence, booster/ship loading and 7-day recovery envelope execute; launch envelope remains provisional.',
 starbarge:'Displayed as Starhauler. Exact manifests, launch/return, quotes and 14-day whole-craft refurbishment execute.',
 booster:'Retained physical booster occupies the committed launch/recovery cycle; profile is a fixed staged envelope.',
 cinderburn:'Driver package carries Al/LOX insertion fuel; spent stage remains broken hardware at LLO.',
 frostfire:'Coupled chemical routes, explicit capture/landing, tanks and thrust checks execute. Long-duration thermal losses and detailed turnaround need refinement.',
 'scoop-diver':'Finite selective capture executes. Output is derated against integrated solar/cooling; orbit-density evolution remains unmodeled.',
 'hibernation-chamber':'Supported whole transit berths retain people, power and cooling. Hibernation is explicitly fictional.',
 'reanimation-chamber':'Actual Mars admission is reserved before embarkation; reanimation uses hardware, medical inputs and time.',
 'civil-services-complex':'Closed support executes material circulation and replacement; service basket and perfect recovery remain abstractions.',
 'minimal-habitat':'Quality/volume rules retained; ordinary reference uses standard habitats. No independent minimalist installation preset.',
 'standard-habitat':'Contained support with startup reserves and maintenance executes at Earth/Mars; conservative reference, not a settlement optimization.',
 'palace-habitat':'Preference-preserving Earth support compiler includes palace demand and replacement.',
 'gas-vessel':'Counted 1 m³ shell, exact species/fill variants. Pressure/temperature/capacity are explicit first-pass estimates.',
 'cryo-vessel':'Counted 100 m³ transport shell and exact fills. Cryogenic losses are deferred rather than emitted as loose gas.',
 'industrial-vessel':'10,000 m³ modular shell, closure includes gas throughput, empty reserves and shell replacement.',
 reservoir:'1 km low-pressure reservoir with 50 Mt shell. Physical pressure-rig qualification is required; real engineering remains speculative.',
 'refurbishment-bay':'One whole craft, 120 kg replaced material and equal residue, 14 days, shared power and construction occupancy.',
 'ai-satellite':'10 t fixed-purpose whole unit, internal 201 kW demand, arrays/radiators, finite commercial market and lifetime.',
 'question-satellite':'10 t fixed-purpose whole unit; 10^15 useful ops/s within the specified solar envelope. Workload is fictional.',
 'worn-starbarge':'Same dry mass and composition as Starhauler; unavailable for flight until the whole-craft operation completes.',
});
for(const id of new Set(Object.values(spacecraftBills).flatMap(bom=>Object.keys(bom))))if(!gaps[id])gaps[id]=spacecraftTankSpecs.some(t=>t.id===id)
  ?'Discrete empty propulsion tank module; fixed species capacity and shell composition. Allocated from the parent dry-mass budget; structure and thermal control remain first-pass assumptions.'
  :'Discrete spacecraft component with explicit construction/recovery. Component allocation preserves the parent dry mass and composition; detailed performance, assembly labor and reliability remain provisional.';
let equipment='# Equipment specification audit\n\nOne row per working equipment identity. Broken forms inherit physical composition but provide no working capacity. Build and operating recipes execute through the runtime where supported. Numerical engineering remains provisional. See [runtime references](runtime-reference.md) and [current implementation](AGENT-START.md); passing a game reference is not real-world hardware validation.\n\n| Item | Scope | Stock unit | Build process | Hosted processes | External profile | Remaining specification |\n|---|---|---|---|---:|---|---|\n';
for(const i of working){if(!gaps[i.id])throw new Error(`Equipment needs an assessment: ${i.id}`);equipment+=`| ${i.id} | ${itemTier(i.id)} | ${i.discrete?`${i.kgPerUnit.toLocaleString()} kg/unit`:'kg'} | ${recipes.some(r=>r.id===`build-${i.id}`)?'yes':'no'} | ${itemProcesses(i.id).length} | ${spacecraft.some(s=>s.id===i.id)?'craft':'—'} | ${gaps[i.id]} |\n`;}
writeFileSync(new URL('equipment-audit.md',root),equipment);
let processes='# Process specification audit\n\nEvery existing transformation is listed. Hosts are the Items occupied by, or supported by, an operation. Function-only construction can use substitutable construction providers. All current process evidence is provisional; a balanced equation is not validation of energy, rate or feasibility. Inputs, quantities and outputs are in [the detailed process reference](recipe-reference.md).\n\n| Process | Physical host / subject | Seconds per batch | Evidence |\n|---|---|---:|---|\n';
for(const r of recipes)processes+=`| ${r.id} | ${processHosts(r).join(', ')||'construction-function providers'} | ${r.durationSeconds} | ${r.evidence.status} |\n`;
writeFileSync(new URL('process-audit.md',root),processes);
let designations='# Catalog designations\n\nBeginner ⊂ MVP ⊂ Full library. Scope is an editorial filter, never a gate. Beginner covers directly relevant lunar/Mars equipment, supplies and retained waste. It is a reading shortlist, not a promise that every dependency is included. Inspector links can cross the filter, and the full local inventory/composition remains visible. Existing Items have provisional physical definitions; concepts cannot be bought, built or placed in inventory until their missing fields are supplied.\n\n| Entry | Scope | Definition |\n|---|---|---|\n';
for(const i of Object.values(items))designations+=`| ${i.id} | ${itemTier(i.id)} | physical Item |\n`;
for(const c of libraryConcepts)designations+=`| ${c.id} | ${c.tier} | concept: ${c.purpose} |\n`;
writeFileSync(new URL('catalog-designations.md',root),designations);
const stats={items:Object.keys(items).length,workingEquipment:working.length,brokenEquipment:Object.values(items).filter(i=>i.id.startsWith('broken-')).length,processes:recipes.length,construction:construction.length,recovery:recovery.length,otherProcesses:recipes.length-construction.length-recovery.length,locations:locations.length,craftProfiles:spacecraft.length,cashOffers:Object.keys(runtimeOffers).length,concepts:libraryConcepts.length,beginnerItems:Object.keys(items).filter(id=>inCatalogFilter(itemTier(id),'beginner')).length,beginnerConcepts:libraryConcepts.filter(c=>inCatalogFilter(c.tier,'beginner')).length,mvpConcepts:libraryConcepts.filter(c=>inCatalogFilter(c.tier,'mvp')).length,unhosted:hostless.map(r=>r.id),allProcessesHaveProvisionalEvidence:recipes.every(r=>r.evidence.status==='assumption'),catalogValidationErrors:errors.length,earthFuelSupplyMode:earthBootstrap.supply.status};
writeFileSync(new URL('catalog-audit.json',root),JSON.stringify(stats,null,2)+'\n');console.log(stats);
