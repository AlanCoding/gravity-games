import {locations} from '../data/catalog';
/** Location metadata only; neither Item classification nor per-kg provenance. */
export function isNatural(location:string,item:string):boolean {
  return locations.find(l=>l.id===location)?.naturalItems.includes(item)??false;
}
export function naturalBadge(location:string,item:string):string {
  return isNatural(location,item)?'<span class="mp-natural" title="Occurs naturally at this location. The shared inventory can also contain delivered or manufactured material of the same type.">✦ Natural here</span>':'';
}
