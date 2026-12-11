/** Non-destructive migration and continuation checks for real recorded saves. */
import './harness';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {deserialize,serialize} from '../../src/games/mass-payoff/runtime/persistence';
import {advance} from '../../src/games/mass-payoff/runtime/engine';
import {DAY,totalMass,sourceMass,type World} from '../../src/games/mass-payoff/runtime/state';
const paths=['planning/mass-payoff/playthroughs/growth-century/money-retired/save.json','planning/mass-payoff/playthroughs/growth-century/planet-b/save.json','planning/mass-payoff/performance/recovery/save.json'];
const rows=[];
for(const path of paths){
 const original=readFileSync(path,'utf8'),raw=JSON.parse(original,(_k,v)=>typeof v==='string'&&/^~-?\d+$/.test(v)?Number(v.slice(1)):v) as World;
 const mass=totalMass(raw)-sourceMass(raw),w=deserialize(original),saved=serialize(w);
 if(totalMass(w)-sourceMass(w)!==mass)throw new Error(`Migration changed mass: ${path}`);
 if(serialize(deserialize(saved))!==saved)throw new Error(`Migration not idempotent: ${path}`);
 let left=30*DAY;while(left)left=advance(w,left);
 if(totalMass(w)-sourceMass(w)!==mass)throw new Error(`Continuation changed mass: ${path}`);
 deserialize(serialize(w));if(readFileSync(path,'utf8')!==original)throw new Error('Source save changed');
 rows.push({path,sourceSha256:createHash('sha256').update(original).digest('hex'),versionBefore:raw.version,versionAfter:w.version,localPrograms:Object.keys(w.humanSupport),continuedDays:30,massRelativeError:'0',idempotent:true,sourceUnchanged:true});
}
writeFileSync('planning/mass-payoff/shared-capacity/migration.json',JSON.stringify(rows,null,2));console.log(rows);
