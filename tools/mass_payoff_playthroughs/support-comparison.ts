/** Read-only requirement report; does not supply a campaign with any inventory. */
import '../../src/games/mass-payoff/runtime/register';
import {writeFileSync} from 'node:fs';
import {humanProgram} from '../../src/games/mass-payoff/runtime/human-capacity';
import {ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
const rows=[false,true].map(independent=>{
 const p=humanProgram('mars',{'person-true-believer':1},undefined,independent);
 return {mode:independent?'Independent':'Provisional',stockKg:ledgerMass(p.stock),installation:p.installation,stock:p.stock};
});
writeFileSync('planning/mass-payoff/playthroughs/mars-integrated/support-reference.json',JSON.stringify(rows,null,2)+'\n');
console.log(rows.map(r=>({mode:r.mode,stockTonnes:r.stockKg/1000,fabs:r.installation['chip-fab']??0}))); 
