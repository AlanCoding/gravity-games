import '../../src/games/mass-payoff/runtime/register';
import {items,recipes,endingSeeds} from '../../src/games/mass-payoff/data/catalog';
import {initialWorld, YEAR} from '../../src/games/mass-payoff/runtime/state';
import {runtimeOffers,satelliteModel,tankInfo} from '../../src/games/mass-payoff/runtime/content';
import {supportBlueprint} from '../../src/games/mass-payoff/runtime/support';
import {ledgerMass} from '../../src/games/mass-payoff/runtime/materials';
import {decimal} from '../../src/games/mass-payoff/runtime/exact';

/** Checks the current bootstrap graph; older generated reports record the old gate.
 * These items have no initial stock, seller or non-certificate recipe anywhere.
 * Transport, capture, tank transfers, crew operations and wear cannot create them.
 */
export function supportBootstrapAudit(){
  const w=initialWorld();
  const records=['wastewater','biological-residue','service-trash'].map(item=>{
    const producers=recipes.filter(r=>(r.outputs[item]??0)>0);
    const initial=Object.values(w.inventories).reduce((n,s)=>n+(s[item]??0),0);
    const wearSources=Object.values(items).filter(i=>i.endOfLife?.brokenItem===item||i.wear?.brokenItem===item).map(i=>i.id);
    const gates=producers.map(r=>({recipe:r.id,subject:r.subjectItem??null,emits:r.emits.map(e=>e.function),certificateOnly:false}));
    const required=Object.fromEntries(['earth','mars'].map(loc=>[loc,decimal(supportBlueprint(loc).stock[item]??0)]));
    return {item,initialQuantity:decimal(initial),offered:!!runtimeOffers[item],wearSources,requiredKgPer1000:required,producers:gates,unreachableBeforeFirstCertificate:initial===0&&!runtimeOffers[item]&&!wearSources.length&&gates.length>0&&gates.every(g=>g.certificateOnly)};
  });
  return {blocked:records.some(r=>r.unreachableBeforeFirstCertificate),records};
}
export function objectiveReferences(){
  const earth=supportBlueprint('earth'),mars=supportBlueprint('mars');
  // The runtime literal, not the catalog's floating-point approximation.
  const exactTarget=10**34;
  return {
    implemented:['planet-b','money-retired','42'],
    unimplemented:endingSeeds.filter(e=>!['planet-b','money-retired','42'].includes(String(e.id))).map(e=>({id:e.id,label:e.label})),
    support:{earthKgPer1000:decimal(ledgerMass(earth.stock)),marsKgPer1000:decimal(ledgerMass(mars.stock)),marsKgForMillion:decimal(ledgerMass(mars.stock)*1000),earthVesselsPer1000:Object.entries(earth.stock).reduce((n,[id,q])=>n+(tankInfo(id)?.design.id==='industrial-vessel'?Number(q):0),0)},
    computation:{runtimeTargetOperations:exactTarget.toString(),operationsPerSatelliteSecond:satelliteModel.questionOpsPerSecond.toString(),satelliteYears:Number(exactTarget)/Number(satelliteModel.questionOpsPerSecond*YEAR),lifetimeDays:items['question-satellite'].lifetimeDays},
  };
}
