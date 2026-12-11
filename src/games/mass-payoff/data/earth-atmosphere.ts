/** Finite gas inventory, accounting-only location. No spacecraft can travel to this location. */
export const earthAtmosphereMassKg=5_148_000_000_000_000_000;
const waterVaporKg=12_700_000_000_000_000;
// Approximate dry-air mole proportions; weighted by rounded molecular masses, then normalized.
const weights:Record<string,number>={'nitrogen-gas':78084*28,'oxygen-gas':20946*32,'argon-gas':934*40,co2:42*44};
const denominator=Object.values(weights).reduce((a,b)=>a+b,0);
const initial:Record<string,number>={'water-vapor':waterVaporKg};let assigned=0;
Object.entries(weights).forEach(([id,weight],i)=>{
  const amount=i===Object.keys(weights).length-1?earthAtmosphereMassKg-waterVaporKg-assigned:(earthAtmosphereMassKg-waterVaporKg)*weight/denominator;
  initial[id]=amount;assigned+=amount;
});
export const earthAtmosphere={
  locationId:'earth-atmosphere',initialInventoryKg:initial,
  source:'https://staff.cgd.ucar.edu/trenbert/trenberth.papers/massERA40JC.pdf',
  compositionSource:'https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html',
  note:'Mean mass estimate; fixed simplified gas partition, not a 2027 atmosphere forecast. Trace gases folded into modeled species. No automatic replenishment.',
} as const;
const capturedForm:Record<string,string>={'hydrogen-gas':'liquid-hydrogen','helium-gas':'helium-gas',methane:'methane','ammonia-gas':'ammonia-gas','sodium-vapor':'sodium-metal','magnesium-vapor':'magnesium-metal','nitrogen-gas':'liquid-nitrogen','oxygen-gas':'liquid-oxygen','argon-gas':'argon-gas',co2:'co2','water-vapor':'water-vapor'};
/** Generic across planetary gases. Caller supplies validated scoop throughput for the elapsed interval. Debit and credit are atomic. */
export function scoopGas(atmosphere:Record<string,number>,scoopInventory:Record<string,number>,requested:Record<string,number>,capacityKg:number) {
  const remainingAtmosphere={...atmosphere},inventory={...scoopInventory};let total=0;
  if(capacityKg<0)throw new Error('Invalid scoop capacity');
  for(const [gas,kg] of Object.entries(requested)) {
    if(!capturedForm[gas]||kg<0||(remainingAtmosphere[gas]??0)<kg)throw new Error('Unavailable atmospheric gas');
    total+=kg;
    if(total>capacityKg)throw new Error('Scoop throughput exceeded');
    remainingAtmosphere[gas]-=kg;
    const output=capturedForm[gas];inventory[output]=(inventory[output]??0)+kg;
  }
  return {remainingAtmosphere,inventory,harvestedKg:total};
}
