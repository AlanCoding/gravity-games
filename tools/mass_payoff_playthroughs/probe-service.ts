import '../../../gravity-games/src/games/mass-payoff/runtime/register';
import {cargoAllowance} from '../../src/games/mass-payoff/runtime/transport';
import {humanProgram} from '../../src/games/mass-payoff/runtime/human-capacity';
import {initialWorld} from '../../src/games/mass-payoff/runtime/state';
import {ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
initialWorld();for(const craft of ['starbarge','frostfire'])for(const origin of ['leo','mars-orbit'])console.log(craft,origin,cargoAllowance({origin,destination:'mars',craft,returnToOrigin:false,cargo:{},buyInputs:false}));
for(const independent of [true,false]){const p=humanProgram('mars',{'person-true-believer':1},undefined,independent);console.log('support',independent,ledgerMass(p.stock),p.installation);}
