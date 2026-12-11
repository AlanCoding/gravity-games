import '../src/games/mass-payoff/runtime/register';
import { writeFileSync } from 'node:fs';
import { referenceSupportPlan } from '../src/games/mass-payoff/data/support-reference';
import { auditSupportRates } from '../src/games/mass-payoff/data/closed-support';
import { massKg } from '../src/games/mass-payoff/data/analysis';
const results=['earth','mars'].map(location=>{
 const plan=referenceSupportPlan(location),audit=auditSupportRates(plan);
 return {location,installedMassKg:massKg(plan.installation),plan,audit};
});
writeFileSync(new URL('../planning/mass-payoff/support-reference.json',import.meta.url),JSON.stringify(results,null,2)+'\n');
for(const result of results)console.log(JSON.stringify({location:result.location,massKg:result.installedMassKg,installation:result.plan.installation,issues:result.audit.issues,functions:result.audit.functionMargin}));
if(results.some(result=>!result.audit.rateFeasible))process.exitCode=1;
let review=`# Closed support reference calculations\n\nThese are steady-state rate solutions for 1,000 ordinary people plus 10 kg of working biomatter. Both use the same catalog and contain no EarthEconomy, mining, cash purchases, imported feed or legacy support. Initial equipment and circulating material must still be acquired. Parameters are provisional; neither rate solution is a compiled buffer/reserve admission certificate.\n\nSee [the support requirement](closed-support.md) for the remaining startup-buffer and downtime checks.\n\n| Location | Installed mass, including people and biomass | Electrical demand | Array mass | Construction robots |\n|---|---:|---:|---:|---:|\n`;
for(const r of results)review+=`| ${r.location} | ${(r.installedMassKg/1000).toFixed(1)} t | ${(r.audit.requiredFunctions['electric-power']/1e6).toFixed(2)} MW | ${(r.plan.installation['solar-array']/1000).toFixed(1)} t | ${r.plan.installation.robot} |\n`;
review+='\nInstalled mass excludes startup feed buffers. Extra machinery and 25% rate headroom are conservative reference choices, not new gameplay requirements. Calendar wear charges all equipment; robot wear assumes full use even for standby units, so this plan overstates maintenance demand.\n';
for(const r of results) {
 review+=`\n## ${r.location}\n\nRate audit: **${r.audit.rateFeasible?'passes':'fails'}**. Operational admission: **not yet certified**.\n\n| Item | Installed quantity |\n|---|---:|\n`;
 for(const [id,q] of Object.entries(r.plan.installation))review+=`| ${id} | ${q.toLocaleString('en-US')} |\n`;
 review+='\n| Recipe | Batches per day |\n|---|---:|\n';
 for(const [id,q] of Object.entries(r.plan.batchesPerDay).sort(([a],[b])=>a.localeCompare(b)))review+=`| ${id} | ${q.toPrecision(7)} |\n`;
}
review+='\nThe audit requires zero net material consumption and zero unprocessed accumulation after flexible pure-form matching, including the replacement of worn capital. Whole factories/satellites remain integer inventory even though their long-run production rate is fractional. Full-precision rate results and residuals are in [the calculation data](support-reference.json).\n';
writeFileSync(new URL('../planning/mass-payoff/support-reference.md',import.meta.url),review);
