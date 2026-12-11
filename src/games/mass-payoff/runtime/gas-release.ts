/** Gas released at a planetary surface joins that finite atmosphere inventory. */
import {locations} from '../data/catalog';
import {atmospheres} from '../data/atmospheres';
import {add} from './exact';
import type {World} from './state';
export const ventableGas=(id:string)=>id.endsWith('-gas')||id==='co2';
export function releaseGas(w:World,location:string,material:string,kg:number){
 if(!ventableGas(material)||!Number.isFinite(kg)||kg<0)throw new Error('Invalid gas release');
 const site=locations.find(l=>l.id===location);
 if(!site||site.kind==='accounting')throw new Error('Select a physical location');
 const atmosphere=!site.vacuum&&atmospheres.find(a=>a.planetId===location);
 add(atmosphere?w.inventories[atmosphere.locationId]:w.exhaust,material,kg);
}
