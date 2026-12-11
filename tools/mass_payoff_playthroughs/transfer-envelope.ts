/** Reproducible timing/payload samples for the provisional fixed-time envelope. */
import '../../src/games/mass-payoff/runtime/register';
import {writeFileSync} from 'node:fs';
import {cargoAllowance,journeyPropellant,departureEnvelope} from '../../src/games/mass-payoff/runtime/transport';
import {DAY} from '../../src/games/mass-payoff/runtime/state';
const plan={origin:'leo',destination:'mars',craft:'starbarge',returnToOrigin:false,cargo:{},buyInputs:false};
const rows=[0,30,30+1/DAY,31,60,90,120,140,180,390,750,779,780].map(day=>{
 const payloadKg=cargoAllowance(plan,day*DAY);let propellantKg:number|null=null;
 try{propellantKg=Object.values(journeyPropellant(plan,payloadKg,day*DAY)).reduce((a,b)=>a+b,0);}catch{/* Even an empty craft cannot fly. */}
 return {day,extraDvMps:departureEnvelope(plan,day*DAY).extraDv,travelDays:260.3,payloadKg,propellantKg};
});
const result={model:'Authored smooth game envelope, fixed 260.3-day travel; not ephemerides or a Lambert solution',formula:'extra delta-v = 12000 * sin(pi * phaseDays / 780)^2 m/s',rows};
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
