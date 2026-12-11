/** One inventory per location. Every entry is a physical form, irrespective of origin. */
export type InventoryKg = Record<string,number>;
/** A processor/transport debit, not an extraction into a second inventory. Caller posts outputs atomically. */
export function consumeInventory(stock:InventoryKg, inputs:InventoryKg):InventoryKg {
  const remaining={...stock};
  for(const [id,kg] of Object.entries(inputs)) {
    if(kg<0 || (remaining[id]??0)<kg)throw new Error(`Insufficient inventory: ${id}`);
    remaining[id]=(remaining[id]??0)-kg;
  }
  return remaining;
}
