import {assetUrl} from '../assets/render';
import type {ArtBinding} from '../assets/plan';
export function catalogAvatar(entity:ArtBinding['entity'],id:string):string {
  const url=assetUrl(entity,id);
  return url?`<span class="mp-avatar mp-avatar-art"><img src="${url.replace(/'/g,'%27')}" width="128" height="128" alt="" aria-hidden="true" draggable="false"></span>`:'';
}
export const itemAvatar=(id:string)=>catalogAvatar('item',id);
export const locationAvatar=(id:string)=>catalogAvatar('location',id);
