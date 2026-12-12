import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {Campaign} from './harness';
import {DAY,YEAR,available} from '../../src/games/mass-payoff/runtime/state';
import {serialize,deserialize} from '../../src/games/mass-payoff/runtime/persistence';
import {functionBudget,powerExportBudget} from '../../src/games/mass-payoff/runtime/production';
import {allocatePowerLinks} from '../../src/games/mass-payoff/runtime/service-links';
const out=process.argv[2]??'planning/mass-payoff/playthroughs/lunar-baseline',years=Number(process.argv[3]??5);
mkdirSync(out,{recursive:true});const c=new Campaign(years*365.25),start=performance.now(),resume=process.argv[4];
let samples:any[]=[];
if(resume){
 c.world=deserialize(readFileSync(`${resume}/save.json`,'utf8'));c.trace.push(...JSON.parse(readFileSync(`${resume}/commands.json`,'utf8')));samples=JSON.parse(readFileSync(`${resume}/samples.json`,'utf8'));
 const s=c.world.schedules.find(s=>s.name==='Lunar · LEO ships')!;
 if(s.priority<105)c.act({kind:'route',id:s.id,plan:s.plan,rules:s.rules,fleetLimit:s.fleetLimit,priority:105,trigger:s.trigger,interval:s.interval});
 const minimums:Record<string,number>={'Lunar · staged seed and consumables':50000,'Lunar · seed':10000,'Lunar · critical feed':50000,'Lunar · orbital power kit':1000,'Lunar · finance':1000};
 for(const route of c.world.schedules)if(minimums[route.name]!==undefined&&(route.minimumPayloadKg??0)<minimums[route.name])c.act({kind:'route',id:route.id,plan:route.plan,rules:route.rules,fleetLimit:route.fleetLimit,priority:route.priority,trigger:route.trigger,interval:route.interval,minimumPayloadKg:minimums[route.name]});
 const growth=c.world.locationPlans!['moon-equator'].targets.find(t=>t.mode.kind==='Grow')!;
 if(growth.composition['oxygen-gas']>1000)c.act({kind:'target-composition',location:'moon-equator',id:growth.id,composition:{...growth.composition,'oxygen-gas':1000}});
 const hardware=c.world.locationPlans!.earth.targets.find(t=>t.name==='Lunar · seed hardware')!;
 if(hardware.mode.kind==='Maintain')c.act({kind:'target-composition',location:'earth',id:hardware.id,composition:hardware.composition,mode:{kind:'Once',scale:1}});
 for(const name of ['Lunar · orbital power kit','Lunar · staged seed and consumables']){
  const route=c.world.schedules.find(s=>s.name===name)!,t=route.target!;
  if((t.composition['aluminum-metal']??0)<300000)c.act({kind:'target-composition',location:route.plan.origin,id:t.id,composition:{...t.composition,'aluminum-metal':300000,electronics:Math.max(80000,t.composition.electronics??0)}});
 }
}else c.act({kind:'lunar-workflow'});
const w=c.world,startYear=w.time/YEAR;
writeFileSync(`${out}/configuration.json`,JSON.stringify({resume,startYear,locationPlans:w.locationPlans,routes:w.schedules,supplies:w.supplyPolicies,serviceLinks:w.serviceLinks},null,2));
const sample=()=>({year:w.time/YEAR,inventory:w.inventories['moon-equator'],free:available(w,'moon-equator'),services:functionBudget(w,'moon-equator'),llo:w.inventories.llo,flows:allocatePowerLinks(w,loc=>powerExportBudget(w,loc)).flows,routes:w.schedules.map(s=>({name:s.name,blocker:s.blocker,progress:s.target?.progress})),blockers:w.locationItems['moon-equator|robot']?.blockers});
const json=(name:string,v:unknown)=>writeFileSync(`${out}/${name}.json`,JSON.stringify(v,null,2));
while(w.time<years*YEAR&&!w.gameOver){c.wait(Math.min(90*DAY,years*YEAR-w.time));samples.push(structuredClone(sample()));json('samples',samples);json('commands',c.trace);writeFileSync(`${out}/save.json`,serialize(w));console.log(JSON.stringify({year:w.time/YEAR,robots:w.inventories['moon-equator'].robot??0,solar:w.inventories['moon-equator']['online-lunar-solar-array']??0}));}
json('result',{...sample(),startYear,resume,wallSeconds:(performance.now()-start)/1000,validation:c.verify(false)});
