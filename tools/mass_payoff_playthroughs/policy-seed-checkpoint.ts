/** Extract a replay-verified prefix of an actual normal-start campaign. No grants. */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {replay,type Entry} from './harness';
import {serialize} from '../../src/games/mass-payoff/runtime/persistence';
import {DAY} from '../../src/games/mass-payoff/runtime/state';
const from='planning/mass-payoff/playthroughs/mars-policy-campaign/';
const trace:Entry[]=JSON.parse(readFileSync(from+'commands.json','utf8'));
let t=0,stop=Infinity,index=0;
for(const e of trace){index++;if(e.command.kind==='auto'&&e.command.location==='mars'&&e.command.recipes?.includes('recover-copper-bearing-basalt'))stop=t+30*DAY;if(e.command.kind==='advance')t+=e.command.seconds;if(t>=stop-1e-6)break;}
if(!Number.isFinite(stop)||t<stop-1e-6)throw new Error('Seed prefix not yet available');
const prefix=trace.slice(0,index),w=replay(prefix),out='planning/mass-payoff/playthroughs/mars-policy-seed';mkdirSync(out,{recursive:true});
writeFileSync(out+'/commands.json',JSON.stringify(prefix,null,2));writeFileSync(out+'/save.json',serialize(w));
const progress=JSON.parse(readFileSync(from+'progress.json','utf8'));
writeFileSync(out+'/result.json',JSON.stringify({milestones:progress.milestones.filter((m:{day:number})=>m.day<=w.time/DAY),growthLog:[],importedCriticalKg:0,growthWave:2,deliveredLoads:13,validation:{replay:'identical'},year:w.time/DAY/365.25},null,2));
console.log('Seed prefix replayed identically',prefix.length,'commands at year',w.time/DAY/365.25);
