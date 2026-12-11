import {assetBinding,sourceIds,type ArtBinding,type SvgOverlay,type SvgSourceId} from './plan';
const files=import.meta.glob('./svg/*.svg',{query:'?raw',import:'default',eager:true}) as Record<string,string>;
export const svgSources=Object.fromEntries(sourceIds.map(id=>{const source=files[`./svg/${id}.svg`];if(!source)throw new Error(`Missing SVG ${id}`);return [id,source];})) as Record<SvgSourceId,string>;
/** Palette slots are exact colors, replaced in one pass (no cascading substitutions). */
const standard={primary:['#79bec0'],light:['#c1ebe1'],dark:['#326777'],accent:['#dfbc75']};
const custom:Partial<Record<SvgSourceId,typeof standard>>={
  'nitrogen-gas':{primary:['#62aba9','#8bc9c9'],light:['#95d3cb','#c1ebe1'],dark:['#326777','#2e6171'],accent:['#dfbc75']},
  anorthite:{primary:['#b7c9cc','#c7d6d4','#c0d0ce'],light:['#f1e7cd','#dce2d6','#e1e5d7'],dark:['#8fa6ae','#8eabb5','#9bb5bd'],accent:['#d4d8c9']},
  'internet-satellite':{primary:['#c39755'],light:['#f0d697','#f4ddaa'],dark:['#8e683f'],accent:['#e4c582']},
  'solar-array':{primary:['#4385a9'],light:['#8fcbd8'],dark:['#214760'],accent:[]},
};
const overlays:Record<SvgOverlay,string>={
  broken:'<circle cx="104" cy="104" r="19" fill="#203f50"/><path d="m96 96 16 16m0-16-16 16" stroke="#ed987f" stroke-width="6" stroke-linecap="round"/>',
  occupied:'<circle cx="64" cy="49" r="10" fill="#dfbc75"/><path d="M51 88V73q0-12 13-12t13 12v15Z" fill="#c1ebe1"/>',
  orbit:'<ellipse cx="64" cy="64" rx="59" ry="22" transform="rotate(-25 64 64)" fill="none" stroke="#dfbc75" stroke-width="3"/><circle cx="112" cy="33" r="6" fill="#c1ebe1"/>',
  atmosphere:'<circle cx="64" cy="64" r="57" fill="none" stroke="#8adbe4" stroke-width="3" stroke-dasharray="6 4"/><path d="M90 105h25m-25 7h25m-25 7h25" stroke="#c1ebe1" stroke-width="3"/>',
  interior:'<path d="M64 15v49l35 35a49 49 0 0 0-35-84Z" fill="#203f50"/><path d="M68 33q30 4 31 33m-31-15q12 3 14 15" fill="none" stroke="#dfbc75" stroke-width="4"/>',
  polar:'<path d="M44 106q20-15 40 0l-20 8Z" fill="#d0ebef"/>',
  rings:'<ellipse cx="64" cy="64" rx="60" ry="19" transform="rotate(-25 64 64)" fill="none" stroke="#e5ce9c" stroke-width="7"/>',
};
const esc=(value:string)=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function renderSvg(binding:ArtBinding):string {
  const colors=new Map<string,string>();
  for(const [slot,originals] of Object.entries(custom[binding.artworkId]??standard)){
    const color=binding.palette[slot as keyof typeof binding.palette];
    if(!/^#[0-9a-f]{6}$/i.test(color))throw new Error(`Invalid SVG color ${color}`);
    for(const original of originals)colors.set(original,color);
  }
  return svgSources[binding.artworkId].replace(/#[\da-f]{6}/gi,color=>colors.get(color.toLowerCase())??color)
    .replace(/<title(?:\s[^>]*)?>.*?<\/title>/s,`<title id="title">${esc(binding.label)}</title>`)
    .replace('</svg>',binding.overlays.map(id=>overlays[id]).join('')+'</svg>');
}
const urls=new Map<string,string>();
export function assetUrl(entity:ArtBinding['entity'],id:string,completedEndings:ReadonlySet<string>=new Set()):string|null {
  const binding=assetBinding(entity,id);
  if(binding.hiddenUntilEnding&&!completedEndings.has(binding.hiddenUntilEnding))return null;
  // Labels are outside the decorative image; equal styles share the actual URL/cache entry.
  const key=JSON.stringify([binding.artworkId,binding.palette,binding.overlays]);
  if(!urls.has(key))urls.set(key,`data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderSvg({...binding,label:binding.artworkId}))}`);
  return urls.get(key)!;
}
