import { materialId } from './forms';
/** Rounded atomic masses define a consistent stoichiometric model, not measured ore assays. */
const atomicMass: Record<string,number> = {H:1,He:4,C:12,N:14,O:16,Na:23,Mg:24,Al:27,Si:28,P:31,S:32,Ca:40,Ti:48,Fe:56,Ni:59,Cu:64};
export interface Mineral { id:string; name:string; formula:string; composition:Record<string,number>; phase:'mineral'|'ice'|'gas' }
function mineral(id:string,name:string,formula:string,atoms:Record<string,number>,phase:Mineral['phase']='mineral'):Mineral {
  const mass=Object.entries(atoms).reduce((n,[el,count])=>n+atomicMass[el]*count,0);
  return {id:materialId(id),name,formula,phase,composition:Object.fromEntries(Object.entries(atoms).map(([el,count])=>[el,atomicMass[el]*count/mass]))};
}
export const minerals:Mineral[] = [
  mineral('anorthite','Anorthite','CaAl2Si2O8',{Ca:1,Al:2,Si:2,O:8}),
  mineral('olivine','Forsterite (Mg olivine endmember)','Mg2SiO4',{Mg:2,Si:1,O:4}),
  mineral('fayalite','Fayalite (Fe olivine endmember)','Fe2SiO4',{Fe:2,Si:1,O:4}),
  mineral('pyroxene','Enstatite (Mg pyroxene endmember)','MgSiO3',{Mg:1,Si:1,O:3}),
  mineral('ferrosilite','Ferrosilite (Fe pyroxene endmember)','FeSiO3',{Fe:1,Si:1,O:3}),
  mineral('ilmenite','Ilmenite','FeTiO3',{Fe:1,Ti:1,O:3}),
  mineral('silica','Quartz','SiO2',{Si:1,O:2}),
  mineral('iron-oxide','Hematite','Fe2O3',{Fe:2,O:3}),
  mineral('magnetite','Magnetite','Fe3O4',{Fe:3,O:4}),
  mineral('serpentine','Serpentine (Mg endmember)','Mg3Si2O5(OH)4',{Mg:3,Si:2,O:9,H:4}),
  mineral('troilite','Troilite','FeS',{Fe:1,S:1}),
  mineral('albite','Albite','NaAlSi3O8',{Na:1,Al:1,Si:3,O:8}),
  mineral('hydroxylapatite','Hydroxylapatite','Ca5(PO4)3OH',{Ca:5,P:3,O:13,H:1}),
  mineral('Fe','Native iron','Fe',{Fe:1}),mineral('Ni','Native nickel','Ni',{Ni:1}),
  mineral('Cu','Native copper','Cu',{Cu:1}),mineral('C','Graphite','C',{C:1}),
  mineral('S','Native sulfur','S',{S:1}),
  mineral('water','Water ice','H2O',{H:2,O:1},'ice'),
  mineral('ammonia','Ammonia ice','NH3',{N:1,H:3},'ice'),
  mineral('co2','Carbon dioxide','CO2',{C:1,O:2},'gas'),
  mineral('N','Nitrogen gas','N2',{N:2},'gas'),mineral('H','Hydrogen gas','H2',{H:2},'gas'),mineral('He','Helium gas','He',{He:1},'gas'),
];
