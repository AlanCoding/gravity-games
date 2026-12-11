import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {runStrategy,type Input} from './strategies';
import {objectiveReferences,supportBootstrapAudit} from './audit';
import {encode,decode,replay,hash} from './harness';
import {decimal,Q} from '../../src/games/mass-payoff/runtime/exact';
import {serialize} from '../../src/games/mass-payoff/runtime/persistence';
import {satelliteModel} from '../../src/games/mass-payoff/runtime/content';
import {YEAR} from '../../src/games/mass-payoff/runtime/state';

const root=resolve('planning/mass-payoff/playthroughs');
const args=process.argv.slice(2);
function option(name:string){const i=args.indexOf(name);if(i<0)return undefined;if(!args[i+1]||args[i+1].startsWith('--'))throw new Error(`${name} needs a value`);return args[i+1];}
const replayFile=option('--replay');
if(replayFile){
  const trace=decode(readFileSync(replayFile,'utf8'));
  const w=replay(trace);
  console.log(`Replayed ${trace.length} commands from initialWorld(); final SHA-256 ${hash(w)}`);
}else{
  const selected=option('--only'),custom=option('--input');
  if(selected&&!['planet-b','money-retired','42'].includes(selected))throw new Error('Unknown ending');
  const out=resolve(option('--out')??root);
  mkdirSync(out,{recursive:true});
  const inputs:Input[]=custom?[JSON.parse(readFileSync(custom,'utf8'))]:(selected?[selected]:['money-retired','planet-b','42']).map(id=>JSON.parse(readFileSync(resolve(root,'inputs',`${id}.json`),'utf8')));
  const summaries=[];
  for(const input of inputs){
    console.log(`Running ${input.id} from the normal starting state…`);
    const {campaign:c,outcome}=runStrategy(input),w=c.world;
    console.log(`${input.id}: ${outcome.status} at day ${(Number(w.time)/86400).toFixed(3)}; verifying full replay and save continuation…`);
    const validation=c.verify();
    const working=satelliteModel.operatingLocations.reduce((n,loc)=>n+(w.inventories[loc]['question-satellite']??0),0)/Q;
    const broken=satelliteModel.operatingLocations.reduce((n,loc)=>n+(w.inventories[loc]['broken-question-satellite']??0),0)/Q;
    const supported=w.supports.reduce((n,s)=>n+Object.values(s.population).reduce((a,b)=>a+b,0),0)/Q;
    const report={input,outcome,elapsedDays:Number(w.time)/86400,cashUsd:w.cash===null?null:decimal(w.cash),recordedEndings:w.endings,supportedResidents:supported.toString(),question:{operations:w.questionWork.toString(),target:(10**34).toString(),fraction:Number(w.questionWork)/1e34,workingSatellites:working.toString(),brokenSatellites:broken.toString(),yearsAtCurrentFleetIgnoringReplacement:working?Number(10**34-w.questionWork)/Number(working*satelliteModel.questionOpsPerSecond*YEAR):null},customerDeliveries:Object.values(w.inventories).reduce((n,s)=>n+(s['delivered-commercial']??0),0)/Q,manufactured:c.built,purchasedExplicitly:c.purchased,manualShipments:c.shipped,milestones:c.milestones,validation};
    const dir=resolve(out,input.id);mkdirSync(dir,{recursive:true});
    mkdirSync(resolve(out,'inputs'),{recursive:true});
    writeFileSync(resolve(out,'inputs',`${input.id}.json`),JSON.stringify(input,null,2)+'\n');
    writeFileSync(resolve(dir,'result.json'),encode(report));
    writeFileSync(resolve(dir,'commands.json'),encode(c.trace));
    writeFileSync(resolve(dir,'save.json'),serialize(w));
    writeFileSync(resolve(dir,'README.md'),render(report));
    summaries.push({id:input.id,title:input.title,status:outcome.status,days:report.elapsedDays,cashUsd:report.cashUsd,reason:outcome.reason});
    console.log(`${input.id}: ${validation.commands} commands; replay, reload, continuation and exact mass passed.`);
  }
  writeFileSync(resolve(out,'objective-reference.json'),encode({references:objectiveReferences(),supportStartup:supportBootstrapAudit()}));
  if(!selected&&!custom)writeFileSync(resolve(out,'summary.json'),encode(summaries));
}

function render(r:any){
  const fmt=(n:number)=>n.toLocaleString('en-US',{maximumFractionDigits:3});
  const strategy=r.input.id==='planet-b'?
    `1. Earn the opening customer payments and automate whole-ship refurbishment. Build eight extra factories and an automatic tree of 100 additional robots.\n2. Purchase four empty Frostfires and an explicit imported Mars seed. Lift the craft, seed and every cryogenic cargo vessel to LEO on actual Starhaulers.\n3. Keep descent fuel separate from departure fuel. The tank-draining rule consumes smaller fills first, so use 42 t departure-oxygen vessels and preserve the 43 t cargo vessels. This is a working but awkward manual workaround.\n4. Wait for the 780-day transfer window. Send two oxygen freighters, one hydrogen freighter and the seed freighter to Mars orbit. All four perform propulsive capture.\n5. Refuel from the delivered tanks, land the 30.5 t seed, and let its local building solution assemble one more robot.\n6. Attempt certification before migration. The first support certificate fails; passenger preparation is also refused.`:
    r.input.id==='money-retired'?
    `1. Deliver the ten supplied customer satellites with a full-load schedule, and enable recurring refurbishment with operation input purchases.\n2. Manufacture eight factories from bought feedstock. Buy batteries and the exact metal/electronic inputs, then queue the game's own robot building solution. It makes power electronics and 100 robots.\n3. Manufacture ten 100 t vessels in parallel. Their factories, robots, power, steel and 100-day construction time are real.\n4. Attempt one 1,000-resident closed-support block before scaling to billions. Inspect the failed certificate and try each producer of the inaccessible startup wastes.\n5. Stop when every one of those producers requires the certificate that is not yet obtainable. The retirement command correctly refuses unsupported residents.`:
    `1. Fund the opening with actual customer deliveries and set up standing refurbishment. Expand factories and robots through real construction.\n2. For each load, manufacture scientific computers, additional solar arrays and radiators, then assemble whole Question satellites. Buying basic recipe inputs is enabled; no complete satellites are bought.\n3. A greedy algorithm picks the largest parallel batch that the production compiler accepts, up to the configured cap. It waits for completion before the next group.\n4. Launch up to ten satellites per reusable Starhauler, using exact normal fuel and service quotes. Maintain the customer schedule in parallel.\n5. Continue until the configured deployment count or time horizon, then observe the fleet through the horizon. Calendar failures remain enabled. This first policy leaves expired satellites in orbit and does not repair them.`;
  return `# ${r.input.title}\n\n**Result: ${r.outcome.status}. ${r.outcome.reason}**\n\nThis is an executed strategy attempt from the normal $5B start, not an injected endgame fixture. No ending was awarded unless it appears in the runtime's ending ledger.\n\n## What the player had to do\n\n${strategy}\n\n## Executed result\n\n- Simulated time: **${fmt(r.elapsedDays)} days**.\n- Cash remaining: **$${fmt(Number(r.cashUsd))}**.\n- Customer payloads actually delivered: **${r.customerDeliveries}**.\n- Independently supported residents: **${r.supportedResidents}**.\n- Runtime ending timestamps: **${Object.keys(r.recordedEndings).join(', ')||'none'}**.\n${r.input.id==='42'?`- Question satellites: **${r.outcome.deployed} delivered, ${r.question.workingSatellites} working, ${r.question.brokenSatellites} broken**.\n- Useful computation: **${r.question.operations} / ${r.question.target} operations** (${(r.question.fraction*100).toExponential(4)}%).\n- At the final working fleet's rate, ignoring replacement and future growth, the remaining workload would take **${fmt(r.question.yearsAtCurrentFleetIgnoringReplacement)} years**. This is a rate comparison, not an executed completion forecast.\n`:''}\n## Milestones\n\n| Day | Date | Milestone | What happened |\n| ---: | --- | --- | --- |\n${r.milestones.map((m:any)=>`| ${fmt(m.day)} | ${m.date} | ${m.label} | ${m.detail} |`).join('\n')}\n\n${r.outcome.blockers.length?`## Actual rejected commands\n\n${r.outcome.blockers.map((b:any)=>`- **${b.operation}:** ${b.error}`).join('\n')}\n\nThe first certificate needs wastewater, biological residue and service trash. No initial location stocks or cash offers provide them. Their only producing recipes are certificate-only operations. The catalog-wide producer audit is in [objective-reference.json](../objective-reference.json); this is a first-certificate deadlock, not merely a missing factory or a failed search heuristic.\n`:''}\n## Reproduce or inspect\n\nFrom the repository root:\n\n\`\`\`sh\n./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts --only ${r.input.id}\n./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts --replay planning/mass-payoff/playthroughs/${r.input.id}/commands.json\n\`\`\`\n\n[Strategy input](../inputs/${r.input.id}.json) · [Full result](result.json) · [Replayable commands](commands.json) · [Importable game save](save.json)\n\nValidation: **${r.validation.commands} recorded commands**, replayed from a new normal world to the identical SHA-256; all command boundaries conserve exact mass with **zero micrograms of error**; rejected commands leave state unchanged; save/reload and an additional one-day continuation agree exactly. There is no browser-interaction claim.\n\nFinal save SHA-256: \`${r.validation.finalSha256}\`.\n`;
}
