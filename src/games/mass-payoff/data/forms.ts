/** Elements describe composition; these IDs identify physical inventory forms. */
export const defaultElementForms: Record<string,string> = {
  Ar:'argon-gas', H:'hydrogen-gas', He:'helium-gas', Na:'sodium-metal', C:'graphite',
  N:'nitrogen-gas', O:'oxygen-gas', Si:'silicon-solid', Al:'aluminum-metal',
  Fe:'native-iron', Mg:'magnesium-metal', Ca:'calcium-metal', Ti:'titanium-metal',
  Ni:'native-nickel', Cu:'native-copper', P:'red-phosphorus', S:'native-sulfur',
};
/** Hot elemental species: a shared mass-accounting endpoint for ablation and plasma. */
export const vaporElementForms:Record<string,string>={
  ...defaultElementForms,Na:'sodium-vapor',C:'carbon-vapor',Si:'silicon-vapor',Al:'aluminum-vapor',
  Fe:'iron-vapor',Mg:'magnesium-vapor',Ca:'calcium-vapor',Ti:'titanium-vapor',
  Ni:'nickel-vapor',Cu:'copper-vapor',P:'phosphorus-vapor',S:'sulfur-vapor',
};
/** Integrated plasma separation/cooling returns these concrete forms. */
export const recoveredElementForms:Record<string,string>={...defaultElementForms,Al:'aluminum-slag',C:'amorphous-carbon'};
export const materialId = (id:string):string => defaultElementForms[id] ?? id;
export const physicalStock = (stock:Record<string,number>):Record<string,number> =>
  Object.fromEntries(Object.entries(stock).map(([id,q])=>[materialId(id),q]));
