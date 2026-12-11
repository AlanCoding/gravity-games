import '../../src/games/mass-payoff/runtime/register';
import {writeFileSync,mkdirSync} from 'node:fs';
import {humanProgram} from '../../src/games/mass-payoff/runtime/human-capacity';
import {ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
import {defaultElementForms} from '../../src/games/mass-payoff/data/forms';
const result=[];
for(const n of [1,1000,1000000])for(const independent of [false,true]){
 const p=humanProgram('mars',{'person-true-believer':n},undefined,independent),net:Record<string,number>={};
 const add=(id:string,q:number)=>{net[id]=(net[id]??0)+q;};
 for(const [id,rate] of Object.entries(p.rates)){const r=p.processes[id];if(!r.sourceAtmosphere)for(const [i,q] of Object.entries(r.inputs))add(i,-q*rate);for(const [e,q] of Object.entries(r.elementInputs))add(defaultElementForms[e],-q*rate);for(const [i,q] of Object.entries(r.outputs))add(i,q*rate);}
 result.push({population:n,independent,totalSupportKg:ledgerMass(p.stock),installation:p.installation,functions:p.functions,rates:p.rates,netItemsPerDay:net,pipelineDays:p.pipelineDays});
}
const out='planning/mass-payoff/playthroughs/mars-simplified-industry';mkdirSync(out,{recursive:true});writeFileSync(out+'/support-reference.json',JSON.stringify(result,null,2)+'\n');console.log(result.map(r=>({population:r.population,independent:r.independent,tonnes:r.totalSupportKg/1000,MW:r.functions['electric-power']/1e6,plasma:r.installation['plasma-arc-plant']??0})));
