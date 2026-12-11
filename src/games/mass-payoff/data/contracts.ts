/** Fictional fixed rewards. Transport-only reference costs exclude the customer-supplied $5M packages; actual quotes depend on the itinerary. */
export interface ExplorationContract {
  id:string; label:string; payloadItem:string; payloadUnits:number; destination:string;
  condition:'captured-orbit'|'landed'|'operational-base';
  referenceCostUsd:number; rewardUsd:number;
  requiredEquipment?:Record<string,number>;
}
export const explorationContracts:ExplorationContract[] = [
  {id:'nasa-lunar-orbiter',label:'Lunar orbital science package',payloadItem:'exploration-probe',payloadUnits:1,destination:'llo',condition:'captured-orbit',referenceCostUsd:10e6,rewardUsd:45e6},
  {id:'nasa-saturn-orbiter',label:'One tonne to Saturn orbit',payloadItem:'exploration-probe',payloadUnits:1,destination:'saturn-orbit',condition:'captured-orbit',referenceCostUsd:145e6,rewardUsd:450e6},
  {id:'nasa-lunar-station',label:'Lunar research station',payloadItem:'exploration-probe',payloadUnits:1,destination:'moon-equator',condition:'landed',referenceCostUsd:35e6,rewardUsd:120e6},
  {id:'nasa-lunar-industry',label:'Operating lunar industrial base',payloadItem:'exploration-probe',payloadUnits:0,destination:'moon-equator',condition:'operational-base',requiredEquipment:{factory:1,refinery:1,robot:1},referenceCostUsd:300e6,rewardUsd:900e6},
];
/** Customer-supplied initial cargo: provenance references, not a second physical inventory.
 * Seed initialContractStock once at Earth. Runtime allocation must reserve these exact
 * quantities for their contracts rather than treating them as untagged company probes.
 */
export const initialContractPayloads=explorationContracts.filter(c=>c.payloadUnits>0).map(c=>({
  contractId:c.id,location:'earth',payloadItem:c.payloadItem,units:c.payloadUnits,
}));
export const initialContractStock:Record<string,number>={};
for(const cargo of initialContractPayloads)initialContractStock[cargo.payloadItem]=(initialContractStock[cargo.payloadItem]??0)+cargo.units;

/** Emitted by physical arrival/base-validation code, never by a player's claim button alone. */
export interface ContractReceipt {
  contractId:string; destination:string; condition:ExplorationContract['condition'];
  payloadItem:string; payloadUnits:number; receiptId:string;
  operationalEquipment?:Record<string,number>;
}
export interface ContractLedger { paidContractIds:string[]; usedReceiptIds:string[] }
export function settleContract(ledger:ContractLedger,receipt:ContractReceipt) {
  const c=explorationContracts.find(c=>c.id===receipt.contractId);
  if(!c || ledger.paidContractIds.includes(c.id)||ledger.usedReceiptIds.includes(receipt.receiptId)||!receipt.receiptId)throw new Error('Unavailable contract or reused receipt');
  if(receipt.destination!==c.destination||receipt.condition!==c.condition||receipt.payloadItem!==c.payloadItem||receipt.payloadUnits!==c.payloadUnits)throw new Error('Contract delivery incomplete');
  for(const [id,count] of Object.entries(c.requiredEquipment??{})){
    const actual=receipt.operationalEquipment?.[id]??0;
    if(!Number.isFinite(actual)||actual<count)throw new Error('Base equipment not operational');
  }
  return {rewardUsd:c.rewardUsd,ledger:{paidContractIds:[...ledger.paidContractIds,c.id],usedReceiptIds:[...ledger.usedReceiptIds,receipt.receiptId]}};
}
