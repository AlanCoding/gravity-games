import { locations } from '../data/catalog';
import { available, type World } from '../runtime/state';
import { locationAvatar } from './avatars';
import { esc } from './format';
import { display } from '../runtime/exact';

function sceneKind(id:string) {
  if(id==='earth')return 'earth';
  if(id==='moon-equator'||id==='moon-pole')return 'moon';
  if(id==='mars')return 'mars';
  return 'space';
}
const stars=Array.from({length:58},(_,i)=>`<circle cx="${(i*193+41)%1440}" cy="${(i*71+13)%260}" r="${i%5===0?1.4:.7}" opacity="${.15+i%4*.12}"/>`).join('');
export function locationScene(w:World,id:string):string {
  const place=locations.find(l=>l.id===id)!,kind=sceneKind(id),free=available(w,id);
  const jobs=w.batches.filter(j=>j.location===id&&(j.status==='running'||j.status==='queued')).length,craft=['starbarge','frostfire'].reduce((q,k)=>q+(free[k]??0),0);
  const copy:Record<string,string>={earth:'Home. Launchpad. Extremely large inbox.',moon:'A quiet place to make very loud plans.',mars:'A new world, awaiting a very specific packing list.',space:'Everything you brought is everything you have.'};
  const skyline=kind==='earth'?`<path d="M770 215v-35h35v35h30v-55h60v55h22v-20h70v20h35v-40h56v40h200v70H770Z" fill="#102b36"/><path d="M1040 216V78h42v138M1040 92h42m-42 31h42m-42 31h42m-42 31h42m-42 31 42-31m-42 0 42-31m-42 0 42-31" fill="none" stroke="#5c9291" stroke-width="3"/><path d="M1093 213V121q0-34 12-46 12 12 12 46v92Z" fill="#b5cdca"/><path d="m1093 182-10 26h10m24-26 10 26h-10" fill="#84aaa9"/><rect x="1088" y="213" width="35" height="7" fill="#d8b77b"/>`:
    kind==='moon'||kind==='mars'?`<path d="M450 230 600 156 685 195 780 120 825 140 932 212 1025 172 1170 208 1320 133 1440 192V320H450Z" fill="${kind==='moon'?'#495b69':'#724b45'}"/><path d="m450 230 150-74 85 39 95-75-38 80-57-5-91-18Z" fill="${kind==='moon'?'#657985':'#9e6754'}"/><path d="M500 258 720 219 860 240 1040 212 1200 248 1440 221V320H500Z" fill="${kind==='moon'?'#263e50':'#49383b'}"/><ellipse cx="1040" cy="265" rx="70" ry="13" fill="${kind==='moon'?'#1b3142':'#342c33'}"/><path d="M1180 249v-16h36v16m-32-16q14-25 28 0" fill="#d1baa0" opacity=".75"/>`:'';
  return `<section class="mp-location-scene mp-scene-${kind}" aria-label="${esc(place.label)} overview">
    <svg class="mp-scenery" viewBox="0 0 1440 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="mp-sky" x2="0" y2="1"><stop stop-color="${kind==='earth'?'#163d57':kind==='mars'?'#372c3c':'#0a182e'}"/><stop offset="1" stop-color="${kind==='earth'?'#4e7e7d':kind==='mars'?'#a56853':'#203b50'}"/></linearGradient><radialGradient id="mp-sun"><stop stop-color="#f2c983" stop-opacity=".35"/><stop offset="1" stop-color="#f2c983" stop-opacity="0"/></radialGradient></defs><path fill="url(#mp-sky)" d="M0 0h1440v300H0Z"/><g fill="#d6e8e3">${stars}</g>${kind==='earth'||kind==='mars'?'<circle cx="1130" cy="112" r="150" fill="url(#mp-sun)"/><circle cx="1130" cy="112" r="27" fill="#e7b982" opacity=".8"/>':''}${kind==='earth'?'<path d="M0 230q350-40 650 6t790-12v76H0Z" fill="#183d44"/><path d="M650 258h790M780 240h540" stroke="#588581" opacity=".45"/>':''}${kind==='space'?'<ellipse cx="1140" cy="440" rx="530" ry="300" fill="#254d64" stroke="#63a7b4" stroke-width="3"/><ellipse cx="1110" cy="480" rx="540" ry="320" fill="#143045"/><path d="M720 265q280-140 660 5" fill="none" stroke="#82bcbf" stroke-dasharray="4 12" opacity=".5"/>':''}${skyline}</svg>
    ${kind==='moon'?`<div class="mp-distant-world">${locationAvatar('earth')}</div>`:kind==='space'?`<div class="mp-orbit-world">${locationAvatar(id)}</div>`:''}
    <div class="mp-scene-copy"><p class="mp-eyebrow">${place.travelAllowed===false?'PLANETARY ACCOUNTS':place.kind==='orbit'?'ORBITAL OPERATIONS':'SURFACE OPERATIONS'}</p><h2>${esc(place.label.replace(' — placeholder',''))}</h2><p>${copy[kind]}</p><div class="mp-scene-stats"><span><b>${place.vacuum?'Vacuum':'Non-vacuum'}</b></span><span><b>${place.gravityMps2.toLocaleString()}</b> m/s² gravity</span><span><b>${place.solarDistanceAu}</b> AU from Sol</span><span><b>${jobs}</b> jobs · <b>${display(craft)}</b> free craft</span></div></div>
    <button data-tab="map" class="mp-scene-map">⌖ Flight map</button>
  </section>`;
}
