/** Compiled from an accepted support configuration. Values use the runtime ledger's
 * quantity unit for each Item. Working and broken forms have different Item IDs.
 * This metadata reserves part of one location inventory; it is not another stock.
 */
export interface LocationSupportCache {
  configurationRevision:string;
  protectedQuantities:Record<string,number>;
  protectedRecipeIds:readonly string[];
}
/** Fast guard for discretionary debits only. Approved support consumption/repair
 * updates its own protected allocation through the scheduler's atomic transaction.
 * Reconfiguration requires recompilation; a stale cache never grants permission.
 */
export function checkSupportDebit(cache:LocationSupportCache,currentRevision:string,usable:Record<string,number>,debits:Record<string,number>) {
  if(cache.configurationRevision!==currentRevision)return {allowed:false,reason:'revalidate' as const,blockedItems:[] as string[]};
  const blockedItems:string[]=[];
  for(const [id,quantity] of Object.entries(debits)) {
    if(quantity<0||(usable[id]??0)<0||(cache.protectedQuantities[id]??0)<0)throw new Error('Invalid ledger quantity');
    if((usable[id]??0)-quantity<(cache.protectedQuantities[id]??0))blockedItems.push(id);
  }
  return {allowed:blockedItems.length===0,reason:blockedItems.length?'protected-support' as const:'available' as const,blockedItems};
}
