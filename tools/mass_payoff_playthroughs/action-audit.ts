/** Count historical submitted player intents; this does not replay old worlds. */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {actionCounts,type Entry} from './harness';
const files=process.argv.slice(2);
const paths=files.length?files:['mars-long-run','mars-strategies/local-growth','mars-strategies/critical-imports'];
const reports=paths.map(name=>{
 const path=`planning/mass-payoff/playthroughs/${name}/commands.json`;
 const entries=JSON.parse(readFileSync(path,'utf8')) as Entry[];
 return {name,...actionCounts(entries)};
});
const out='planning/mass-payoff/playthroughs/action-audit';mkdirSync(out,{recursive:true});
writeFileSync(`${out}/result.json`,JSON.stringify(reports,null,2)+'\n');
console.log(JSON.stringify(reports,null,2));
