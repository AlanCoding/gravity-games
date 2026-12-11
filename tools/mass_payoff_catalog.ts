import '../src/games/mass-payoff/runtime/register';
import { referenceCases, validateCatalog } from '../src/games/mass-payoff/data/analysis';
const errors=validateCatalog();
if(errors.length)throw new Error(errors.join('\n'));
console.log(JSON.stringify(referenceCases(),null,2));
